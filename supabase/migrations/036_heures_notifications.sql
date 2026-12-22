-- ============================================================
--  036 : les notifications se taisent de 0 h à 7 h (avant : de 22 h à 8 h), à l'heure de chacun.
--  Demande de Glady, 22/12/2026. Rappels (claim_pushes) et farces (claim_prank) suivent la même règle,
--  écrite à un seul endroit : pour changer les heures, redéfinir _push_night.
--  Le reste de ces deux fonctions ne change pas depuis 032. Ne touche pas à la nuit de la santé (024).
--  Additif et relançable. À appliquer après 032 (ne pas recoller 032 ensuite, ou recoller 036 après).
-- ============================================================

-- Vrai quand on n'envoie rien. p_local : l'heure locale de la personne.
create or replace function public._push_night(p_local timestamp) returns boolean
language sql immutable set search_path = public as $$ select extract(hour from p_local) < 7 $$;

create or replace function public.claim_prank(p_user uuid, p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; pet public.pets; pr public.pranks;
begin
  select * into me from public.profiles where user_id = p_user;
  if not found or not exists (select 1 from public.push_subscriptions where user_id = p_user) then return null; end if;
  if public._push_night(p_now at time zone coalesce(nullif(me.tz, ''), 'Europe/Brussels')) then return null; end if;
  -- app ouverte (elle se signale toutes les 5 min) : la farce se voit à l'écran
  if me.active_at > p_now - interval '6 minutes' then return null; end if;

  select * into pr from public.pranks where to_id = p_user and resolved_at is null and not seen_to
   order by created_at desc limit 1;
  if not found then return null; end if;
  insert into public.push_log (user_id, kind, ref, sent_at) values (p_user, 'prank', pr.id::text, p_now)
  on conflict do nothing;
  if not found then return null; end if; -- déjà annoncée

  select * into pet from public.pets where owner_id = p_user;
  return json_build_object('user_id', p_user, 'kind', 'prank', 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                           'partner', (select name from public.profiles where user_id = pr.from_id));
end $$;

create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events; ill public.pet_illnesses;
  lt timestamp; today date; hunger real; love real;
  k text; r text; farce json; out json[] := '{}';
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
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences et maladies créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_illness(u.user_id);
    perform public._spawn_event(u.user_id);
    select * into pet from public.pets where owner_id = u.user_id;
    select * into ill from public.pet_illnesses where owner_id = u.user_id and cured_at is null;

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    continue when public._push_night(lt);
    -- une farce pas encore annoncée (envoi immédiat raté, nuit, app ouverte) : hors limites, seule à ce passage
    farce := public.claim_prank(u.user_id, p_now);
    if farce is not null then
      out := out || farce;
      continue;
    end if;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence et farce : 3 par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= 3
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   ill.id::text),
          (2, 'note',   (select n.id::text from public.notes n where n.to_id = u.user_id and n.opened_at is null
                          order by n.created_at desc limit 1)),
          (4, 'hungry', case when ill.id is null and hunger < 35 then pet.hunger_at::text end),
          (5, 'lonely', case when ill.id is null and love < 35 then pet.love_at::text end),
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
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end,
                                    'illness', case when k = 'sick' then ill.kind end);
  end loop;
  return array_to_json(out);
end $$;

revoke all on function public._push_night(timestamp), public.claim_prank(uuid, timestamptz), public.claim_pushes(timestamptz)
  from public, anon, authenticated;
grant execute on function public.claim_prank(uuid, timestamptz), public.claim_pushes(timestamptz) to service_role;
