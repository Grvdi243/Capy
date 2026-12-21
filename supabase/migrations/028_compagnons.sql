-- ============================================================
--  028 : les compagnons (docs/superpowers/specs/2026-12-22-compagnons-design.md)
--  Un animal garde son lieu (pets.species : boutique, jouets, urgences, farces) et reçoit une apparence
--  (pets.look, js/compagnons.js). look null = ancien animal : l'app propose alors d'en choisir une,
--  parmi celles de son lieu (choose_look) ; nom, xp, pièces et objets ne bougent pas.
--  Additive et relançable. À coller dans Supabase AVANT de mettre l'app en ligne (l'ancienne app continue de marcher).
-- ============================================================

alter table public.pets add column if not exists look text;
alter table public.pets drop constraint if exists pets_look_check;
alter table public.pets add constraint pets_look_check check (look is null or (species, look) in (
  ('chat', 'chat-blanc'), ('chat', 'chat-gris'),
  ('chien', 'renard-vanille'), ('chien', 'renard-roux'),
  ('chien', 'alpaga-beige'), ('chien', 'alpaga-noir'),
  ('chien', 'agneau-rose'), ('chien', 'agneau-boucle'),
  ('capybara', 'cygne'), ('capybara', 'caneton')));

-- L'apparence part avec l'animal (la sienne et celle de l'autre)
create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  return json_build_object(
    'species', p.species,
    'look',    p.look,
    'name',    p.name,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    -- malade = ventre OU amour sous 20 depuis plus de 6 h (calculé, sans tâche planifiée)
    'sick', (
      p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / hr * 3600) + public._sick_after() < now()
      or p.love_at + make_interval(secs => greatest(0, p.love - 20) / lr * 3600) + public._sick_after() < now()
    )
  );
end $$;

revoke all on function public._pet_json(uuid) from public, anon, authenticated;

-- Choisir son animal : le lieu et l'apparence (p_look facultatif : l'ancienne app n'en envoie pas)
drop function if exists public.choose_pet(text);
create or replace function public.choose_pet(p_species text, p_look text default null) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if exists (select 1 from public.pets where owner_id = me.user_id) then raise exception 'déjà choisi'; end if;

  insert into public.pets (owner_id, species, look) values (me.user_id, p_species, p_look);
  insert into public.inventory (user_id, item_id, qty) values (me.user_id, 'croquettes', 3)
  on conflict (user_id, item_id) do nothing;
  insert into public.events (pair_id, actor_id, kind, species) values (me.pair_id, me.user_id, 'choose', p_species);
  return public.get_state();
end $$;

-- Un animal d'avant les compagnons choisit sa nouvelle apparence, une seule fois, sans changer de lieu
create or replace function public.choose_look(p_look text) returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_look is null then raise exception 'apparence manquante'; end if;
  update public.pets set look = p_look where owner_id = auth.uid() and look is null;
  if not found then raise exception 'déjà choisi'; end if;
  return public.get_state();
end $$;

revoke all on function public.choose_pet(text, text), public.choose_look(text) from public, anon;
grant execute on function public.choose_pet(text, text), public.choose_look(text) to authenticated;

-- Les notifications connaissent l'apparence (« Ton renard » pour un animal sans nom)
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
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end);
  end loop;
  return array_to_json(out);
end $$;

revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;
