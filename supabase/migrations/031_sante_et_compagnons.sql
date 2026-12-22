-- ============================================================
--  031 : réunir la santé (024, 025) avec les compagnons (028), les couleurs du salon (029) et les farces payantes (027).
--  Collées après 024, ces migrations avaient réécrit quatre fonctions sans la santé : la base rendait un animal
--  malade (et refusait de le nourrir) sans que l'app le sache. Ici, chacune garde les deux côtés.
--  Additive et relançable. Ne recoller ni 024, ni 027, ni 028, ni 029 après elle (ou recoller 031 ensuite).
-- ============================================================
drop function if exists public.prank_mess(), public.choose_pet(text); -- anciennes signatures, si 024 a été recollée

-- La fiche de l'animal : apparence et salon, santé et maladie
create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
        z text; ill public.pet_illnesses; done public.pet_illnesses;
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  select tz into z from public.profiles where user_id = p_owner;
  select * into ill from public.pet_illnesses where owner_id = p_owner and cured_at is null;
  select * into done from public.pet_illnesses
   where owner_id = p_owner and cured_at > now() - interval '20 minutes' order by cured_at desc limit 1;
  return json_build_object(
    'species', p.species,
    'look',    p.look,
    'salon',   p.salon,
    'name',    p.name,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    'health',  round(public._health(p, now(), z))::int,
    'sick',    p.ill_since is not null,
    'illness', case when ill.id is null then null else json_build_object(
                 'id', ill.id, 'kind', ill.kind, 'cause', ill.cause, 'started_at', ill.started_at) end,
    -- la convalescence : guérie depuis moins de 20 min (le signe reste visible)
    'healed',  case when done.id is null then null else json_build_object(
                 'kind', done.kind, 'cured_at', done.cured_at, 'reward', done.reward) end
  );
end $$;

-- Un animal arrive avec son apparence, 3 portions et une trousse de soins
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
  insert into public.inventory (user_id, item_id, qty) values (me.user_id, 'trousse', 1)
  on conflict (user_id, item_id) do nothing;
  insert into public.events (pair_id, actor_id, kind, species) values (me.pair_id, me.user_id, 'choose', p_species);
  return public.get_state();
end $$;

-- Une farce : au prix du niveau, jamais à un animal malade
create or replace function public.prank_mess(p_level integer) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; deco text; price int := public._mess_price(p_level);
begin
  if price is null then raise exception 'niveau invalide'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
  -- malade, on le laisse tranquille : refusé avant de payer
  perform public._spawn_illness(partner.user_id);
  if exists (select 1 from public.pets where owner_id = partner.user_id and ill_since is not null) then
    raise exception 'il est malade';
  end if;
  perform public._expire_pranks(me.pair_id);
  if exists (select 1 from public.pranks where to_id = partner.user_id and resolved_at is null) then
    raise exception 'c''est déjà le bazar chez l''autre';
  end if;
  update public.profiles set coins = coins - price where user_id = me.user_id and coins >= price;
  if not found then raise exception 'pas assez de pièces'; end if;
  if partner.shield_at > now() - interval '24 hours' then
    -- Le bouclier absorbe la farce, le lancement reste payé.
    update public.profiles set shield_at = null where user_id = partner.user_id;
    insert into public.pranks (pair_id, from_id, to_id, kind, level, resolved_at, resolution, seen_from)
    values (me.pair_id, me.user_id, partner.user_id, 'mess', p_level, now(), 'shield', true);
  else
    select i.item_id into deco
      from public.inventory i join public.shop_items s on s.id = i.item_id
     where i.user_id = partner.user_id and i.qty > 0 and s.kind = 'decor'
     order by random() limit 1;
    insert into public.pranks (pair_id, from_id, to_id, kind, level, item)
    values (me.pair_id, me.user_id, partner.user_id, 'mess', p_level, deco);
  end if;
  return public.get_state();
end $$;

-- Les notifications : la maladie en cours (une fois), et l'apparence pour un animal sans nom
create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events; ill public.pet_illnesses;
  lt timestamp; today date; hunger real; love real;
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

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   ill.id::text),
          (2, 'note',   (select n.id::text from public.notes n where n.to_id = u.user_id and n.opened_at is null
                          order by n.created_at desc limit 1)),
          (3, 'prank',  (select x.id::text from public.pranks x where x.to_id = u.user_id and x.resolved_at is null
                          and not x.seen_to limit 1)),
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

-- Adoptés entre 028 et ici : leur trousse de bienvenue
insert into public.inventory (user_id, item_id, qty) select owner_id, 'trousse', 1 from public.pets
on conflict (user_id, item_id) do nothing;

revoke all on function public._pet_json(uuid) from public, anon, authenticated;
revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;
revoke all on function public.choose_pet(text, text), public.prank_mess(integer) from public, anon;
grant execute on function public.choose_pet(text, text), public.prank_mess(integer) to authenticated;
