-- ============================================================
--  013 : Urgences (docs/superpowers/specs/2026-12-18-urgences-design.md)
--  Au plus une urgence par jour et par animal (environ 2 jours sur 3), à une heure tirée entre 8 h et 21 h
--  à l'heure de son propriétaire. Créée paresseusement par get_state (sans cron), comme les farces.
--  3 h pour agir ; vue tard : au moins 30 min. Sauvée : +10 amour. Ratée : -5 si jamais vue, -25 si vue.
--  Relançable. À appliquer après 012.
-- ============================================================

-- Le fuseau de chacun (l'heure de l'urgence est celle du propriétaire de l'animal)
alter table public.profiles add column if not exists tz text not null default 'Europe/Brussels'
  check (char_length(tz) between 1 and 64);

create table if not exists public.pet_events (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles (user_id) on delete cascade,
  kind        text not null check (kind in ('rain', 'croc', 'river_toy', 'curtain', 'yarn', 'sofa_toy',
                                            'wasps', 'escape', 'buried_toy')),
  day         date not null,                -- date locale du propriétaire
  started_at  timestamptz not null,
  deadline    timestamptz not null,
  seen_at     timestamptz,                  -- le propriétaire l'a reçue dans get_state
  resolved_at timestamptz,
  outcome     text check (outcome in ('saved', 'missed')),
  penalty     smallint not null default 0,
  seen_news   boolean not null default false, -- ratée : vue dans « Pendant ton absence »
  unique (owner_id, day)
);
alter table public.pet_events enable row level security;
revoke all on public.pet_events from anon, authenticated;

-- ---------- Réglages ----------
create or replace function public._event_chance() returns real
language sql immutable as $$ select 0.67::real $$;

-- Hasard à graine : le même pour un propriétaire, un jour et un usage, quel que soit celui qui lit
create or replace function public._event_rand(p_owner uuid, p_day date, p_salt text) returns double precision
language sql immutable as $$
  select (abs(hashtext(p_owner::text || p_day::text || p_salt)::bigint) % 1000000) / 1000000.0
$$;

-- L'heure de l'urgence du jour : entre 8 h et 21 h, heure locale
create or replace function public._event_slot(p_owner uuid, p_day date, p_tz text) returns timestamptz
language sql stable as $$
  select (p_day::timestamp + time '08:00'
          + make_interval(mins => floor(public._event_rand(p_owner, p_day, 'slot') * 780)::int)) at time zone p_tz
$$;

-- Les urgences possibles pour une espèce. Seules celles déjà mises en scène dans l'app sont proposées
-- (une migration suivante redéfinit cette fonction quand une nouvelle urgence est prête).
create or replace function public._event_kinds(p_species text, p_has_toy boolean, p_lessons int) returns text[]
language sql immutable as $$
  select case p_species
    when 'capybara' then array['rain']
    when 'chat'     then array['curtain']
    when 'chien'    then array['wasps']
    else array[]::text[] end
$$;

-- Crée l'urgence du jour si son heure est passée (rien si déjà créée, jour sans, ou animal arrivé après)
create or replace function public._spawn_event(p_owner uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare tz text; sp text; born timestamptz; today date; slot timestamptz; kinds text[]; toy boolean;
begin
  select pr.tz, p.species, p.born_at into tz, sp, born
    from public.profiles pr join public.pets p on p.owner_id = pr.user_id where pr.user_id = p_owner;
  if not found then return; end if;
  today := (now() at time zone tz)::date;
  if exists (select 1 from public.pet_events where owner_id = p_owner and day = today) then return; end if;
  if public._event_rand(p_owner, today, 'day') >= public._event_chance() then return; end if;
  slot := public._event_slot(p_owner, today, tz);
  if now() < slot or born > slot then return; end if;
  toy := exists (select 1 from public.inventory i join public.shop_items s on s.id = i.item_id
                  where i.user_id = p_owner and i.qty > 0 and s.kind = 'toy');
  kinds := public._event_kinds(sp, toy, public._lessons_passed(p_owner));
  if coalesce(array_length(kinds, 1), 0) = 0 then return; end if;
  insert into public.pet_events (owner_id, kind, day, started_at, deadline)
  values (p_owner, kinds[1 + floor(public._event_rand(p_owner, today, 'kind') * array_length(kinds, 1))::int],
          today, slot, slot + interval '3 hours')
  on conflict (owner_id, day) do nothing;
end $$;

-- Règle les urgences dont le temps est écoulé : -5 si jamais vue, -25 si vue (une seule fois, même en concurrence)
create or replace function public._settle_events(p_owner uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  with m as (
    update public.pet_events
       set resolved_at = now(), outcome = 'missed', penalty = case when seen_at is null then 5 else 25 end
     where owner_id = p_owner and resolved_at is null and deadline < now()
    returning penalty
  )
  update public.pets
     set love = greatest(0, public._decay(love, love_at, public._love_per_hour()) - (select sum(penalty) from m)),
         love_at = now()
   where owner_id = p_owner and exists (select 1 from m);
end $$;

-- ---------- API ----------
-- Le fuseau de l'appareil (envoyé à chaque ouverture)
create or replace function public.set_tz(p_tz text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_tz is null or not exists (select 1 from pg_timezone_names where name = p_tz) then return; end if;
  update public.profiles set tz = p_tz where user_id = auth.uid() and tz <> p_tz;
end $$;

-- Urgence réglée (geste, adresse ou exercice validés par l'app) : +10 amour, une seule fois
create or replace function public.resolve_event(p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare k uuid;
begin
  update public.pet_events set resolved_at = now(), outcome = 'saved'
   where id = p_id and owner_id = auth.uid() and resolved_at is null and now() <= deadline
  returning id into k;
  if k is not null then
    update public.pets
       set love = least(100, public._decay(love, love_at, public._love_per_hour()) + 10), love_at = now()
     where owner_id = auth.uid();
  elsif not exists (select 1 from public.pet_events where id = p_id and owner_id = auth.uid() and outcome = 'saved') then
    raise exception 'urgence terminée';
  end if;
  return public.get_state();
end $$;

-- Nouvelles vues : en plus des farces et cadeaux (010), les urgences ratées
create or replace function public.mark_seen() returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.pranks set seen_to = true where to_id = auth.uid() and not seen_to;
  update public.pranks set seen_from = true where from_id = auth.uid() and resolved_at is not null and not seen_from;
  update public.gifts set seen = true where to_id = auth.uid() and not seen;
  update public.pet_events set seen_news = true where owner_id = auth.uid() and outcome = 'missed' and not seen_news;
  return public.get_state();
end $$;

-- ---------- Ce que voit chacun (010 + urgences) ----------
create or replace function public.get_state() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; pr public.pairs; last_duel uuid; sp text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into me from public.profiles where user_id = auth.uid();
  if not found then return json_build_object('me', null); end if;

  if me.pair_id is not null then
    perform public._settle_duels(me.pair_id);                          -- peut verser un pot
    perform public._expire_pranks(me.pair_id);
    select * into me from public.profiles where user_id = auth.uid();  -- solde à jour
    select * into pr from public.pairs where id = me.pair_id;
    select * into partner from public.profiles where pair_id = me.pair_id and user_id <> me.user_id;
    select id into last_duel from public.duels
     where pair_id = me.pair_id
       and (status in ('pending', 'live') or (status = 'done' and ends_at > now() - interval '10 minutes'))
     order by created_at desc limit 1;
  end if;
  select species into sp from public.pets where owner_id = me.user_id;

  -- Urgences : création, règlement (avant le « vu » : une urgence jamais vue à temps reste ratée), puis vue
  perform public._spawn_event(me.user_id);
  perform public._settle_events(me.user_id);
  update public.pet_events set seen_at = now(), deadline = greatest(deadline, now() + interval '30 minutes')
   where owner_id = me.user_id and resolved_at is null and seen_at is null;
  if partner.user_id is not null then
    perform public._spawn_event(partner.user_id);
    perform public._settle_events(partner.user_id);
  end if;

  return json_build_object(
    'me', json_build_object('name', me.name, 'learning', me.learning, 'coins', me.coins),
    'pair', case when me.pair_id is null then null else json_build_object(
      'code', case when pr.code_expires_at > now() then pr.code end,
      'code_expires_at', pr.code_expires_at) end,
    'partner', case when partner.user_id is null then null
               else json_build_object('name', partner.name, 'learning', partner.learning) end,
    'my_pet', public._pet_json(me.user_id),
    'partner_pet', case when partner.user_id is null then null else public._pet_json(partner.user_id) end,
    'events', (
      select coalesce(json_agg(e), '[]'::json) from (
        select pf.name, ev.kind, ev.species, ev.created_at, (ev.actor_id = me.user_id) as mine
        from public.events ev join public.profiles pf on pf.user_id = ev.actor_id
        where ev.pair_id = me.pair_id
        order by ev.created_at desc limit 6
      ) e
    ),
    'duel_topic', case when partner.user_id is null then null else 'duel:' || me.pair_id::text end,
    'duel_max_stake', case when partner.user_id is null then 0 else least(me.coins, partner.coins) end,
    'duel', case when last_duel is null then null else public._duel_json(last_duel) end,
    'lessons_passed', public._lessons_passed(me.user_id),
    'inventory', (
      select coalesce(json_agg(json_build_object('id', item_id, 'qty', qty, 'x', pos_x, 'z', pos_z, 'rot', rot) order by acquired_at), '[]'::json)
        from public.inventory where user_id = me.user_id and qty > 0
    ),
    'partner_items', case when partner.user_id is null then '[]'::json else (
      select coalesce(json_agg(json_build_object('id', i.item_id, 'x', i.pos_x, 'z', i.pos_z, 'rot', i.rot) order by i.acquired_at), '[]'::json)
        from public.inventory i join public.shop_items s on s.id = i.item_id
       where i.user_id = partner.user_id and i.qty > 0 and s.kind in ('toy', 'decor')
    ) end,
    'shop', case when sp is null then '[]'::json else (
      select coalesce(json_agg(json_build_object('id', id, 'kind', kind, 'price', price,
               'need_lessons', need_lessons, 'max_qty', max_qty) order by sort, id), '[]'::json)
        from public.shop_items where species is null or species = sp
    ) end,
    'social', case when partner.user_id is null then null else public._social_json(me.user_id, partner.user_id) end,
    -- Mon urgence en cours, et celle de l'autre (vue en espionnant)
    'event', (select json_build_object('id', id, 'kind', kind, 'started_at', started_at, 'deadline', deadline)
                from public.pet_events where owner_id = me.user_id and resolved_at is null),
    'partner_event', case when partner.user_id is null then null else (
      select json_build_object('kind', kind, 'deadline', deadline)
        from public.pet_events where owner_id = partner.user_id and resolved_at is null) end,
    -- Urgences ratées pas encore vues (« Pendant ton absence » ; à part de social.news,
    -- que l'app d'avant 013 ne saurait pas afficher)
    'event_news', (
      select coalesce(json_agg(json_build_object('kind', kind, 'penalty', penalty, 'at', resolved_at) order by resolved_at), '[]'::json)
        from public.pet_events where owner_id = me.user_id and outcome = 'missed' and not seen_news)
  );
end $$;

-- ---------- Droits ----------
revoke all on function public.set_tz(text), public.resolve_event(uuid) from public, anon;
grant execute on function public.set_tz(text), public.resolve_event(uuid) to authenticated;
-- Fonctions internes : appelées seulement par les RPC (Supabase accorde EXECUTE par défaut)
revoke all on function public._event_chance(), public._event_rand(uuid, date, text), public._event_slot(uuid, date, text),
  public._event_kinds(text, boolean, int), public._spawn_event(uuid), public._settle_events(uuid)
  from public, anon, authenticated;
