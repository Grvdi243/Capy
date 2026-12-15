-- ============================================================
--  Migration 004 : nourriture achetée + boutique. ADDITIVE (aucune donnée effacée) :
--  à lancer UNE fois dans Supabase → SQL Editor, sur la base existante (après 002 et 003).
--  Relançable sans danger.
--
--  Règles :
--  - Une bonne réponse ne nourrit plus l'animal : +1 xp et +2 pièces (plafond 100/jour, inchangé).
--  - L'animal ne mange que ce qu'on achète : une portion de croquettes = 10 pièces, +25 ventre.
--    Stock plafonné à 10 portions. On ne peut pas le nourrir au-delà de 90 de ventre.
--  - Un objet de la boutique s'ouvre après N leçons réussies, puis s'achète en pièces.
--  - Au départ : 3 portions de croquettes offertes (y compris aux animaux déjà là).
--  Conception : docs/superpowers/specs/2026-12-15-lieu-de-vie-boutique-design.md
-- ============================================================

-- ---------- Catalogue (les prix ne viennent jamais du client) ----------
-- Noms, images et modèles 3D : js/catalog.js (même id ; tests/shop.test.mjs vérifie la correspondance)
create table if not exists public.shop_items (
  id           text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  species      text check (species in ('capybara', 'chat', 'chien')), -- null = pour tous
  kind         text not null check (kind in ('food', 'toy')),
  price        int  not null check (price > 0),
  need_lessons int  not null default 0 check (need_lessons >= 0),      -- leçons réussies pour l'ouvrir
  max_qty      int  not null default 1 check (max_qty >= 1),           -- 1 = objet unique
  sort         int  not null default 0
);
alter table public.shop_items enable row level security;
revoke all on public.shop_items from anon, authenticated;

insert into public.shop_items (id, species, kind, price, need_lessons, max_qty, sort) values
  ('croquettes',             null,       'food', 10,  0, 10, 0),
  ('capybara-pierres',       'capybara', 'toy',  30,  1, 1, 10),
  ('capybara-pasteque',      'capybara', 'toy',  50,  2, 1, 20),
  ('capybara-ballon-pagne',  'capybara', 'toy',  80,  4, 1, 30),
  ('capybara-bateau',        'capybara', 'toy', 300,  6, 1, 40),
  ('chat-balle-grelot',      'chat',     'toy',  30,  1, 1, 10),
  ('chat-poisson',           'chat',     'toy',  50,  2, 1, 20),
  ('chat-ressort',           'chat',     'toy',  80,  4, 1, 30),
  ('chat-tunnel',            'chat',     'toy', 300,  6, 1, 40),
  ('chien-baton',            'chien',    'toy',  30,  1, 1, 10),
  ('chien-mandarine',        'chien',    'toy',  50,  2, 1, 20),
  ('chien-ballon-pagne',     'chien',    'toy',  80,  4, 1, 30),
  ('chien-poulet',           'chien',    'toy', 300,  6, 1, 40)
on conflict (id) do update set species = excluded.species, kind = excluded.kind, price = excluded.price,
  need_lessons = excluded.need_lessons, max_qty = excluded.max_qty, sort = excluded.sort;

-- ---------- Ce que chacun possède ----------
create table if not exists public.inventory (
  user_id     uuid not null references public.profiles (user_id) on delete cascade,
  item_id     text not null references public.shop_items (id) on delete cascade,
  qty         int  not null default 0 check (qty >= 0),
  acquired_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
alter table public.inventory enable row level security;
revoke all on public.inventory from anon, authenticated;

-- Sac de départ pour les animaux déjà là (une seule fois : on ne touche pas à un stock existant)
insert into public.inventory (user_id, item_id, qty)
select owner_id, 'croquettes', 3 from public.pets
on conflict (user_id, item_id) do nothing;

-- Nouveaux types d'événements : achat et repas
alter table public.events drop constraint if exists events_kind_check;
alter table public.events add constraint events_kind_check check (kind in ('feed', 'pet', 'choose', 'join', 'buy', 'eat'));

-- ---------- Fonctions internes ----------
create or replace function public._lessons_passed(p_user uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.lesson_progress where user_id = p_user and passed_at is not null;
$$;

-- ---------- API ----------
-- Une bonne réponse : xp + pièces, plus de ventre (l'animal mange ce qu'on achète)
create or replace function public.feed(correct int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; n int := greatest(0, least(coalesce(correct, 0), 20)); earned_today int; gain int;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  -- anti-spam : une récompense toutes les 20 s
  if n > 0 and not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'feed' and created_at > now() - interval '20 seconds'
  ) then
    update public.pets set xp = xp + n where owner_id = me.user_id;
    -- pièces : 2 par bonne réponse, plafond 100 par jour
    select coalesce(sum(amount), 0)::int * 2 into earned_today from public.events
     where actor_id = me.user_id and kind = 'feed' and created_at > date_trunc('day', now());
    gain := greatest(0, least(2 * n, 100 - earned_today));
    update public.profiles set coins = coins + gain where user_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'feed', n);
  end if;
  return public.get_state();
end $$;

-- Acheter un objet : ouvert (leçons), pour mon espèce, pas au maximum, assez de pièces
create or replace function public.buy_item(p_item text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; it public.shop_items; sp text; have int; n int;
begin
  select * into me from public.profiles where user_id = auth.uid();
  select species into sp from public.pets where owner_id = me.user_id;
  if sp is null then raise exception 'pas encore d''animal'; end if;
  select * into it from public.shop_items where id = p_item;
  if not found or (it.species is not null and it.species <> sp) then raise exception 'objet introuvable'; end if;
  if public._lessons_passed(me.user_id) < it.need_lessons then raise exception 'objet pas encore débloqué'; end if;
  select coalesce((select qty from public.inventory where user_id = me.user_id and item_id = it.id), 0) into have;
  if have >= it.max_qty then raise exception 'tu en as déjà assez'; end if;
  -- Débit atomique : rien n'est acheté si le solde ne suffit pas
  update public.profiles set coins = coins - it.price where user_id = me.user_id and coins >= it.price;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'pas assez de pièces'; end if;
  insert into public.inventory as inv (user_id, item_id, qty) values (me.user_id, it.id, 1)
  on conflict (user_id, item_id) do update set qty = inv.qty + 1;
  insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'buy', it.price);
  return public.get_state();
end $$;

-- Donner une portion de croquettes : +25 ventre (refusé s'il n'a plus faim ou s'il n'y en a plus)
create or replace function public.eat() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; n int;
begin
  select * into me from public.profiles where user_id = auth.uid();
  select public._decay(hunger, hunger_at, 2) into h from public.pets where owner_id = me.user_id;
  if h is null then raise exception 'pas encore d''animal'; end if;
  if h >= 90 then raise exception 'il n''a plus faim'; end if;
  update public.inventory set qty = qty - 1 where user_id = me.user_id and item_id = 'croquettes' and qty > 0;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'plus de croquettes'; end if;
  update public.pets set hunger = least(100, h + 25), hunger_at = now() where owner_id = me.user_id;
  insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'eat', 25);
  return public.get_state();
end $$;

-- Choisir l'animal de l'autre : il arrive avec son petit sac de croquettes
create or replace function public.choose_pet(p_species text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner_id uuid;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if me.pair_id is null then raise exception 'pas encore relié'; end if;
  select user_id into partner_id from public.profiles where pair_id = me.pair_id and user_id <> me.user_id;
  if partner_id is null then raise exception 'pas encore relié'; end if;
  if exists (select 1 from public.pets where owner_id = partner_id) then raise exception 'déjà choisi'; end if;

  insert into public.pets (owner_id, species) values (partner_id, p_species);
  insert into public.inventory (user_id, item_id, qty) values (partner_id, 'croquettes', 3)
  on conflict (user_id, item_id) do nothing;
  insert into public.events (pair_id, actor_id, kind, species) values (me.pair_id, me.user_id, 'choose', p_species);
  return public.get_state();
end $$;

-- get_state : identique à 003 + inventaire, catalogue de mon espèce, leçons réussies, jouets de l'autre
create or replace function public.get_state() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; pr public.pairs; last_duel uuid; sp text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into me from public.profiles where user_id = auth.uid();
  if not found then return json_build_object('me', null); end if;

  if me.pair_id is not null then
    perform public._settle_duels(me.pair_id);                          -- peut verser un pot
    select * into me from public.profiles where user_id = auth.uid();  -- solde à jour
    select * into pr from public.pairs where id = me.pair_id;
    select * into partner from public.profiles where pair_id = me.pair_id and user_id <> me.user_id;
    select id into last_duel from public.duels
     where pair_id = me.pair_id
       and (status in ('pending', 'live') or (status = 'done' and ends_at > now() - interval '10 minutes'))
     order by created_at desc limit 1;
  end if;
  select species into sp from public.pets where owner_id = me.user_id;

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
      select coalesce(json_agg(json_build_object('id', item_id, 'qty', qty) order by acquired_at), '[]'::json)
        from public.inventory where user_id = me.user_id and qty > 0
    ),
    'partner_toys', case when partner.user_id is null then '[]'::json else (
      select coalesce(json_agg(i.item_id order by i.acquired_at), '[]'::json)
        from public.inventory i join public.shop_items s on s.id = i.item_id
       where i.user_id = partner.user_id and i.qty > 0 and s.kind = 'toy'
    ) end,
    'shop', case when sp is null then '[]'::json else (
      select coalesce(json_agg(json_build_object('id', id, 'kind', kind, 'price', price,
               'need_lessons', need_lessons, 'max_qty', max_qty) order by sort, id), '[]'::json)
        from public.shop_items where species is null or species = sp
    ) end
  );
end $$;

-- ---------- Droits ----------
revoke all on function public._lessons_passed(uuid), public.buy_item(text), public.eat() from public, anon;
grant execute on function public.buy_item(text), public.eat() to authenticated;
-- Fonction interne : Supabase accorde EXECUTE à authenticated par défaut, on le retire
revoke all on function public._lessons_passed(uuid) from authenticated;
