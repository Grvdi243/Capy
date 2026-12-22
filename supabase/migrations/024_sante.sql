-- ============================================================
--  024 : santé et maladies, étape 1 (spec : docs/superpowers/specs/2026-12-21-sante-maladies-design.md)
--
--  La jauge Santé (0 à 100, la « résistance ») : −9/h pendant la négligence (ventre ou amour sous 20),
--  sauf la nuit (22 h – 8 h, heure du propriétaire : profiles.tz) ; +6/h quand ventre et amour sont à 50
--  ou plus et qu'il n'est pas malade ; ailleurs, elle ne bouge pas. Calcul paresseux exact (_health),
--  figé par un déclencheur chaque fois que ventre, amour, santé ou l'état malade changent.
--  Animal verrouillé (gauges_locked) : santé 100, jamais malade.
--
--  Additive et relançable. À coller dans Supabase (SQL Editor) ; l'app d'avant reste compatible.
--  ⚠️ Ne pas recoller 024 après 025 : elle remettrait _illness_kinds à vide.
--  ⚠️ Recoller 021 après 024 retirerait la santé du verrou (_pets_lock) : recoller 024 ensuite (puis 025).
--  Pendant la maladie : pas d'urgence ce jour-là (_spawn_event), pas de bazar (prank_mess) ; claim_pushes
--  crée la maladie app fermée et la notifie une fois (ref = id de la maladie).
-- ============================================================

-- 1. Colonnes : santé stockée + date du dernier figeage ; ill_since = malade depuis (null : va bien)
alter table public.pets add column if not exists health real not null default 100;
alter table public.pets add column if not exists health_at timestamptz not null default now();
alter table public.pets add column if not exists ill_since timestamptz;

-- 2. Les taux (par heure)
create or replace function public._health_down_per_hour() returns real
language sql immutable as $$ select 9::real $$;

create or replace function public._health_up_per_hour() returns real
language sql immutable as $$ select 6::real $$;

-- 3. Santé d'un animal à l'instant p_at (fuseau p_tz du propriétaire).
--    Ventre et amour baissent en ligne droite depuis hunger_at / love_at : on connaît l'heure où chacun
--    passe sous 50 (fin du bien-être, w) et sous 20 (début de la négligence, n ; toujours n >= w).
--    Sur [health_at, p_at] : +6/h jusqu'à w (pas s'il est malade), −9/h après n, seulement entre
--    8 h et 22 h locales. La remontée vient avant la baisse : plafond 100 puis plancher 0.
create or replace function public._health(p public.pets, p_at timestamptz, p_tz text) returns real
language plpgsql stable set search_path = public as $$
declare
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
  z text := coalesce(p_tz, 'Europe/Brussels');
  w timestamptz; n timestamptz; s timestamptz;
  up real := 0; down_h real := 0;
begin
  if p.gauges_locked then return 100; end if;
  if p_at <= p.health_at then return p.health; end if;

  w := least(p.hunger_at + make_interval(secs => greatest(0, p.hunger - 50) / hr * 3600),
             p.love_at   + make_interval(secs => greatest(0, p.love - 50) / lr * 3600));
  n := least(p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / hr * 3600),
             p.love_at   + make_interval(secs => greatest(0, p.love - 20) / lr * 3600));

  if p.ill_since is null then
    up := public._health_up_per_hour() * greatest(0, extract(epoch from (least(p_at, w) - p.health_at))) / 3600;
  end if;

  s := greatest(p.health_at, n);
  if p_at > s then
    select coalesce(sum(greatest(0, extract(epoch from (least(p_at, d_end) - greatest(s, d_start))))), 0) / 3600
      into down_h
      from (select (d::date + time '08:00') at time zone z as d_start,
                   (d::date + time '22:00') at time zone z as d_end
              from generate_series((s at time zone z)::date, (p_at at time zone z)::date, interval '1 day') d) j;
  end if;

  return greatest(0, least(100, p.health + up) - public._health_down_per_hour() * down_h)::real;
end $$;

-- 4. Déclencheur : fige la santé (recalculée à partir des anciennes valeurs, datée de maintenant)
--    quand ventre, amour, santé ou l'état malade changent, puis ajoute l'écart demandé par l'update
--    (un −30 ou un +40 écrit en même temps n'est pas écrasé).
--    Nommé pets_health pour passer avant pets_lock (ordre alphabétique des déclencheurs).
create or replace function public._pets_health() returns trigger
language plpgsql security definer set search_path = public as $$
declare z text;
begin
  if new.hunger_at is distinct from old.hunger_at or new.love_at is distinct from old.love_at
     or new.hunger is distinct from old.hunger or new.love is distinct from old.love
     or new.ill_since is distinct from old.ill_since or new.health is distinct from old.health then
    select tz into z from public.profiles where user_id = old.owner_id;
    new.health := greatest(0, least(100, public._health(old, now(), z) + (new.health - old.health)));
    new.health_at := now();
  end if;
  return new;
end $$;

drop trigger if exists pets_health on public.pets;
create trigger pets_health before update on public.pets
  for each row execute function public._pets_health();

-- 5. Jauges verrouillées (021) : la santé aussi reste à 100, jamais malade. Une maladie ouverte est close
--    (guérie maintenant, sans surprise) : sinon, déverrouillé, il ne pourrait plus jamais tomber malade et
--    l'app verrait une maladie fantôme. Le répit de 3 jours part de là.
create or replace function public._pets_lock() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.gauges_locked then
    new.hunger := 100; new.love := 100;
    new.hunger_at := '2999-01-01'; new.love_at := '2999-01-01';
    new.health := 100; new.health_at := now(); new.ill_since := null;
    if tg_op = 'UPDATE' then
      update public.pet_illnesses set cured_at = now() where owner_id = new.owner_id and cured_at is null;
    end if;
  elsif tg_op = 'UPDATE' and old.gauges_locked then
    new.hunger := 100; new.love := 100;
    new.hunger_at := now(); new.love_at := now();
    new.health := 100; new.health_at := now();
  end if;
  return new;
end $$;

drop trigger if exists pets_lock on public.pets;
create trigger pets_lock before insert or update on public.pets
  for each row execute function public._pets_lock();

-- Fonctions internes : Supabase accorde EXECUTE par défaut, revoke … from public ne suffit pas
revoke all on function public._health_down_per_hour(), public._health_up_per_hour(),
  public._health(public.pets, timestamptz, text), public._pets_health(), public._pets_lock()
  from public, anon, authenticated;

-- ============================================================
--  Les maladies (au plus une ouverte par animal). Seules celles mises en scène dans l'app sont
--  tirées (_illness_kinds, vide ici : aucune maladie, l'app d'avant reste compatible ; 025 ouvre
--  la fièvre une fois l'app à jour en ligne, comme 014 à 016 pour les urgences).
-- ============================================================
create table if not exists public.pet_illnesses (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.profiles (user_id) on delete cascade,
  kind       text not null check (kind in ('fever', 'paw', 'cold', 'sting', 'plant', 'hairball',
                                           'swallowed', 'thorn', 'river_water', 'sunburn')),
  cause      text not null check (cause in ('neglect', 'urgency', 'random')),
  started_at timestamptz not null default now(),
  cured_at   timestamptz,
  cured_by   text check (cured_by in ('owner', 'partner')), -- celui qui a fourni le soin
  reward     int not null default 0,                         -- surprise de la guérison (pièces)
  seen_at    timestamptz,                                    -- le propriétaire l'a reçue
  seen_news  boolean not null default false                  -- vue dans « Pendant ton absence »
);
create unique index if not exists pet_illnesses_one_open on public.pet_illnesses (owner_id) where cured_at is null;
alter table public.pet_illnesses enable row level security;
revoke all on public.pet_illnesses from anon, authenticated;

-- Les maladies prêtes dans l'app, par espèce et par cause : aucune pour l'instant
create or replace function public._illness_kinds(p_species text, p_cause text) returns text[]
language sql immutable as $$ select array[]::text[] $$;

-- Crée la maladie due (paresseux, sans cron). Rien s'il est verrouillé, déjà malade, ou guéri il y a
-- moins de 3 jours (le répit). Négligence : santé (calculée maintenant) sous 30 → fièvre, datée de
-- l'heure exacte du passage sous 30 (la santé monte puis baisse : recherche par dichotomie).
-- Deux appels en même temps : l'index unique partiel n'en laisse passer qu'une.
create or replace function public._spawn_illness(p_owner uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare p public.pets; z text; rest timestamptz; lo timestamptz; hi timestamptz; mid timestamptz; k uuid;
  w timestamptz;
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found or p.gauges_locked or p.ill_since is not null then return; end if;
  if exists (select 1 from public.pet_illnesses where owner_id = p_owner and cured_at is null) then return; end if;
  select max(cured_at) + interval '3 days' into rest from public.pet_illnesses where owner_id = p_owner;
  if rest > now() then return; end if;
  if not coalesce('fever' = any(public._illness_kinds(p.species, 'neglect')), false) then return; end if;

  select tz into z from public.profiles where user_id = p_owner;
  hi := now();
  if public._health(p, hi, z) >= 30 then return; end if;
  lo := greatest(p.health_at, coalesce(rest, p.health_at));
  -- La santé monte jusqu'à w (ventre ou amour passe sous 50) puis ne fait plus que baisser : la recherche
  -- part du pic, sinon une santé déjà sous 30 au départ ferait dater la maladie trop tôt.
  w := least(p.hunger_at + make_interval(secs => greatest(0, p.hunger - 50) / public._hunger_per_hour() * 3600),
             p.love_at   + make_interval(secs => greatest(0, p.love - 50) / public._love_per_hour() * 3600));
  lo := greatest(lo, least(w, hi));
  if public._health(p, lo, z) < 30 then
    hi := lo;
  else
    for i in 1..20 loop
      mid := lo + (hi - lo) / 2;
      if public._health(p, mid, z) < 30 then hi := mid; else lo := mid; end if;
    end loop;
  end if;

  insert into public.pet_illnesses (owner_id, kind, cause, started_at)
  values (p_owner, 'fever', 'neglect', hi)
  on conflict do nothing
  returning id into k;
  if k is not null then
    update public.pets set ill_since = now() where owner_id = p_owner;
  end if;
end $$;

-- État calculé d'un animal (identique à 017, avec la santé et la maladie) : sick = une maladie ouverte
-- (remplace l'ancienne règle « sous 20 depuis 10 h » ; champ gardé pour l'app d'avant)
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

-- Une portion : +25 ventre (identique à 007), refusée s'il est malade (la portion reste)
create or replace function public.eat() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; n int; ill timestamptz;
begin
  select * into me from public.profiles where user_id = auth.uid();
  -- Sinon un repas passerait alors qu'il devrait être malade. Le refus annule aussi cette création :
  -- le get_state suivant la refait, à l'identique (started_at = heure du passage sous 30).
  perform public._spawn_illness(me.user_id);
  select public._decay(hunger, hunger_at, public._hunger_per_hour()), ill_since into h, ill
    from public.pets where owner_id = me.user_id;
  if h is null then raise exception 'pas encore d''animal'; end if;
  if ill is not null then raise exception 'il est malade'; end if;
  if h >= 90 then raise exception 'il n''a plus faim'; end if;
  update public.inventory set qty = qty - 1 where user_id = me.user_id and item_id = 'croquettes' and qty > 0;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'plus de croquettes'; end if;
  update public.pets set hunger = least(100, h + 25), hunger_at = now() where owner_id = me.user_id;
  insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'eat', 25);
  return public.get_state();
end $$;

-- Caresse (identique à 023) : malade, elle est comptée (anti-spam inchangé) mais ne donne pas d'amour
create or replace function public.pet() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; sulk boolean;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  perform public._spawn_illness(me.user_id);
  if not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'pet' and created_at > now() - interval '2 seconds'
  ) then
    if not exists (select 1 from public.pets where owner_id = me.user_id and ill_since is not null) then
      sulk := exists (select 1 from public.pranks where to_id = me.user_id and resolved_at is null
                       and created_at > now() - interval '48 hours');
      select public._decay(hunger, hunger_at, public._hunger_per_hour()) into h from public.pets where owner_id = me.user_id;
      update public.pets
         set love = least(100, public._decay(love, love_at, public._love_per_hour())
                    + (case when h < 30 then 10 else 20 end) * (case when sulk then 0.5 else 1 end)),
             love_at = now()
       where owner_id = me.user_id;
    end if;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'pet', 1);
  end if;
  return public.get_state();
end $$;

-- Ce que voit chacun (identique à 013, plus la création des maladies)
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

  -- Maladies : la mienne, et celle de l'autre (vue en espionnant) ; avant les urgences
  perform public._spawn_illness(me.user_id);
  if partner.user_id is not null then
    perform public._spawn_illness(partner.user_id);
  end if;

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

-- Droits : les RPC pour les connectés seulement ; les fonctions internes pour personne
revoke all on function public.eat(), public.pet(), public.get_state() from public, anon;
grant execute on function public.eat(), public.pet(), public.get_state() to authenticated;
revoke all on function public._illness_kinds(text, text), public._spawn_illness(uuid), public._pet_json(uuid)
  from public, anon, authenticated;

-- ============================================================
--  Soigner : la trousse de soins (boutique, 15 pièces, 3 au plus) et cure()
-- ============================================================
alter table public.shop_items drop constraint if exists shop_items_kind_check;
alter table public.shop_items add constraint shop_items_kind_check check (kind in ('food', 'toy', 'decor', 'care'));

insert into public.shop_items (id, species, kind, price, need_lessons, max_qty, sort)
values ('trousse', null, 'care', 15, 0, 3, 1)
on conflict (id) do nothing;

-- Une trousse offerte à chaque animal déjà là (relançable : pas de doublon, et n'écrase rien)
insert into public.inventory (user_id, item_id, qty)
select owner_id, 'trousse', 1 from public.pets
on conflict (user_id, item_id) do nothing;

-- Choisir son animal (identique à 020) : 3 portions et 1 trousse offertes
create or replace function public.choose_pet(p_species text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if exists (select 1 from public.pets where owner_id = me.user_id) then raise exception 'déjà choisi'; end if;

  insert into public.pets (owner_id, species) values (me.user_id, p_species);
  insert into public.inventory (user_id, item_id, qty) values (me.user_id, 'croquettes', 3)
  on conflict (user_id, item_id) do nothing;
  insert into public.inventory (user_id, item_id, qty) values (me.user_id, 'trousse', 1)
  on conflict (user_id, item_id) do nothing;
  insert into public.events (pair_id, actor_id, kind, species) values (me.pair_id, me.user_id, 'choose', p_species);
  return public.get_state();
end $$;

-- Soigner : une trousse, la maladie est guérie ; santé = max(santé + 40, 60), +10 amour, ventre à 50 au moins ;
-- une fois sur trois une surprise de 5, 10 ou 15 pièces. Rejouée sur une maladie déjà guérie : rien de plus.
-- Un seul update de l'animal : le déclencheur recalcule la santé depuis les anciennes valeurs puis ajoute
-- l'écart demandé (cible − santé du moment), il ne l'écrase pas.
create or replace function public.cure(p_illness uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; ill public.pet_illnesses; p public.pets; z text;
        h_now real; target real; r int; n int;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found then raise exception 'not authenticated'; end if;
  select * into ill from public.pet_illnesses where id = p_illness and owner_id = me.user_id for update;
  if not found then raise exception 'maladie introuvable'; end if;
  if ill.cured_at is not null then return public.get_state(); end if;

  update public.inventory set qty = qty - 1 where user_id = me.user_id and item_id = 'trousse' and qty > 0;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'pas de trousse'; end if;

  select * into p from public.pets where owner_id = me.user_id;
  select tz into z from public.profiles where user_id = me.user_id;
  h_now := public._health(p, now(), z);
  target := least(100, greatest(h_now + 40, 60));
  update public.pets
     set health = health + (target - h_now),
         love = least(100, public._decay(love, love_at, public._love_per_hour()) + 10), love_at = now(),
         hunger = greatest(public._decay(hunger, hunger_at, public._hunger_per_hour()), 50), hunger_at = now(),
         ill_since = null
   where owner_id = me.user_id;

  r := case when random() < 1 / 3.0 then (5 * (1 + floor(random() * 3)))::int else 0 end;
  update public.pet_illnesses set cured_at = now(), cured_by = 'owner', reward = r where id = ill.id;
  if r > 0 then update public.profiles set coins = coins + r where user_id = me.user_id; end if;
  return public.get_state();
end $$;

revoke all on function public.choose_pet(text), public.cure(uuid) from public, anon;
grant execute on function public.choose_pet(text), public.cure(uuid) to authenticated;

-- ============================================================
--  Pendant la maladie, le reste du jeu : pas d'urgence, pas de bazar ; et la notification par maladie
-- ============================================================

-- L'urgence du jour (identique à 013) : rien s'il est malade, ni s'il l'était à l'heure de l'urgence
-- (« le jour est sauté » : guéri l'après-midi, il ne reçoit pas une urgence du matin déjà ratée).
-- Un chat fiévreux ne grimpe pas au rideau.
create or replace function public._spawn_event(p_owner uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare tz text; sp text; born timestamptz; ill timestamptz; today date; slot timestamptz; kinds text[]; toy boolean;
begin
  select pr.tz, p.species, p.born_at, p.ill_since into tz, sp, born, ill
    from public.profiles pr join public.pets p on p.owner_id = pr.user_id where pr.user_id = p_owner;
  if not found then return; end if;
  if ill is not null then return; end if;
  today := (now() at time zone tz)::date;
  if exists (select 1 from public.pet_events where owner_id = p_owner and day = today) then return; end if;
  if public._event_rand(p_owner, today, 'day') >= public._event_chance() then return; end if;
  slot := public._event_slot(p_owner, today, tz);
  if now() < slot or born > slot then return; end if;
  if exists (select 1 from public.pet_illnesses where owner_id = p_owner and started_at <= slot
              and (cured_at is null or cured_at > slot)) then return; end if;
  toy := exists (select 1 from public.inventory i join public.shop_items s on s.id = i.item_id
                  where i.user_id = p_owner and i.qty > 0 and s.kind = 'toy');
  kinds := public._event_kinds(sp, toy, public._lessons_passed(p_owner));
  if coalesce(array_length(kinds, 1), 0) = 0 then return; end if;
  insert into public.pet_events (owner_id, kind, day, started_at, deadline)
  values (p_owner, kinds[1 + floor(public._event_rand(p_owner, today, 'kind') * array_length(kinds, 1))::int],
          today, slot, slot + interval '3 hours')
  on conflict (owner_id, day) do nothing;
end $$;

-- Mettre le bazar chez l'autre (identique à 010) : refusé s'il est malade, avant de toucher au jeton
-- (« il est malade, laisse-le tranquille »). Sa maladie due est créée d'abord (annulée avec le refus,
-- recréée à l'identique au get_state suivant).
create or replace function public.prank_mess() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; deco text;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
  perform public._spawn_illness(partner.user_id);
  if exists (select 1 from public.pets where owner_id = partner.user_id and ill_since is not null) then
    raise exception 'il est malade';
  end if;
  if me.action_tokens < 1 then raise exception 'pas de jeton : réussis une leçon'; end if;
  perform public._expire_pranks(me.pair_id);
  if exists (select 1 from public.pranks where to_id = partner.user_id and resolved_at is null) then
    raise exception 'c''est déjà le bazar chez l''autre';
  end if;
  update public.profiles set action_tokens = action_tokens - 1 where user_id = me.user_id;
  if partner.shield_at > now() - interval '24 hours' then
    -- Bloqué : le bouclier tombe, le jeton est perdu, les deux le voient
    update public.profiles set shield_at = null where user_id = partner.user_id;
    insert into public.pranks (pair_id, from_id, to_id, kind, resolved_at, resolution, seen_from)
    values (me.pair_id, me.user_id, partner.user_id, 'mess', now(), 'shield', true);
  else
    select i.item_id into deco
      from public.inventory i join public.shop_items s on s.id = i.item_id
     where i.user_id = partner.user_id and i.qty > 0 and s.kind = 'decor'
     order by random() limit 1;
    insert into public.pranks (pair_id, from_id, to_id, kind, item)
    values (me.pair_id, me.user_id, partner.user_id, 'mess', deco);
  end if;
  return public.get_state();
end $$;

-- Les notifications à envoyer maintenant (identique à 018), avec les maladies : créées ici aussi (app
-- fermée), après le règlement des urgences et avant la création de celle du jour (un animal malade n'en
-- reçoit pas) ; l'animal est relu ensuite. « malade » = une maladie ouverte (plus la règle « sous 20
-- depuis 10 h » de 017), ref = l'id de la maladie : une seule notification par maladie. Ni « faim » ni
-- « câlin » tant qu'elle est ouverte : eat refuse, la caresse ne donne rien (et même tag : ils la remplaceraient).
-- Sortie : [{ user_id, kind, pet, species, partner, event, illness }] (illness = sa sorte, pour le texte).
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
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end,
                                    'illness', case when k = 'sick' then ill.kind end);
  end loop;
  return array_to_json(out);
end $$;

revoke all on function public._spawn_event(uuid) from public, anon, authenticated;
revoke all on function public.prank_mess() from public, anon;
grant execute on function public.prank_mess() to authenticated;
revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;
