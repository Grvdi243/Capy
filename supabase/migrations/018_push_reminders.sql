-- ============================================================
--  018 : notifications, étape 3 : l'animal (et l'autre) donnent envie de revenir.
--  Toutes les 15 min, pg_cron appelle l'Edge Function `notify` (`{ kind: "tick" }`, voir
--  supabase/cron/notify_tick.sql), qui appelle claim_pushes() avec la clé secrète puis envoie.
--  claim_pushes choisit AU PLUS UNE notification par personne et par passage, et la note dans push_log.
--  Additif et relançable. À appliquer après 017.
--
--  Ordre de priorité :
--    urgent (urgence du jour en cours) > sick > note (lettre pas ouverte) > prank (bazar chez moi)
--    > hungry (ventre < 35) > lonely (amour < 35) > gift (l'autre a offert à manger)
--    > partner_lesson (l'autre vient de réussir une leçon) > lesson (18 h – 21 h, pas de leçon aujourd'hui)
--  Règles (heure locale du destinataire, profiles.tz) :
--    - rien de 22 h à 8 h, rien si l'app a été ouverte il y a moins de 30 min (profiles.active_at) ;
--    - hors urgence : 3 par jour au plus et 2 h entre deux ;
--    - chaque chose une seule fois : (user_id, kind, ref) unique. ref = id de l'urgence / lettre / farce /
--      cadeau, date du jour pour la leçon, et pour la faim / l'amour / malade l'heure du dernier repas ou
--      de la dernière caresse (un nouvel « épisode » après qu'on s'en est occupé).
--  Les urgences du jour sont créées et réglées ici aussi : elles arrivent même app fermée.
-- ============================================================

-- Dernière activité dans l'app (mise à jour par set_tz, appelé à l'ouverture, au retour au premier plan
-- et toutes les 5 min)
alter table public.profiles add column if not exists active_at timestamptz;

create or replace function public.set_tz(p_tz text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_tz is not null and exists (select 1 from pg_timezone_names where name = p_tz) then
    update public.profiles set tz = p_tz, active_at = now() where user_id = auth.uid();
  else
    update public.profiles set active_at = now() where user_id = auth.uid();
  end if;
end $$;
revoke all on function public.set_tz(text) from public, anon;
grant execute on function public.set_tz(text) to authenticated;

create table if not exists public.push_log (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  kind    text not null check (kind in ('urgent', 'sick', 'note', 'prank', 'hungry', 'lonely', 'gift',
                                        'partner_lesson', 'lesson')),
  ref     text not null default '',
  sent_at timestamptz not null default now(),
  primary key (user_id, kind, ref)
);
create index if not exists push_log_user_sent on public.push_log (user_id, sent_at desc);
alter table public.push_log enable row level security;
revoke all on public.push_log from anon, authenticated;

-- Les notifications à envoyer maintenant : [{ user_id, kind, pet, species, partner, event }]
-- Réservée à la clé secrète (Edge Function). p_now : pour les tests.
create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events;
  lt timestamp; today date; hunger real; love real; sick boolean;
  k text; r text; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select * into pet from public.pets where owner_id = u.user_id;
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_event(u.user_id);

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    continue when extract(hour from lt) < 8 or extract(hour from lt) >= 22;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence : 3 par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind <> 'urgent'
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= 3
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind <> 'urgent'
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);
      sick := pet.hunger_at + make_interval(secs => greatest(0, pet.hunger - 20) / hr * 3600) + public._sick_after() < p_now
           or pet.love_at + make_interval(secs => greatest(0, pet.love - 20) / lr * 3600) + public._sick_after() < p_now;

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   case when sick then greatest(pet.hunger_at, pet.love_at)::text end),
          (2, 'note',   (select n.id::text from public.notes n where n.to_id = u.user_id and n.opened_at is null
                          order by n.created_at desc limit 1)),
          (3, 'prank',  (select x.id::text from public.pranks x where x.to_id = u.user_id and x.resolved_at is null
                          and not x.seen_to limit 1)),
          (4, 'hungry', case when hunger < 35 then pet.hunger_at::text end),
          (5, 'lonely', case when love < 35 then pet.love_at::text end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end);
  end loop;
  return array_to_json(out);
end $$;

revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;
grant select, insert, delete on public.push_log to service_role;
