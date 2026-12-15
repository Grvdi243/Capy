-- ============================================================
--  Migration 005 : la déco des lieux de vie. ADDITIVE (aucune donnée effacée) :
--  à lancer UNE fois dans Supabase → SQL Editor, après 004. Relançable sans danger.
--
--  8 objets de déco par espèce (modèles 3D public/models/deco/<id>.glb), ouverts par les
--  leçons réussies puis achetés en pièces ; le plus cher (400) est l'objet rare.
--  L'autre voit nos jouets et notre déco quand il espionne (partner_items).
-- ============================================================

alter table public.shop_items drop constraint if exists shop_items_kind_check;
alter table public.shop_items add constraint shop_items_kind_check check (kind in ('food', 'toy', 'decor'));

insert into public.shop_items (id, species, kind, price, need_lessons, max_qty, sort) values
  ('chat-gamelles-pagne',       'chat',     'decor',  40,  0, 1, 110),
  ('chat-plante-grasse',        'chat',     'decor',  40,  1, 1, 120),
  ('chat-panier-pagne',         'chat',     'decor',  80,  2, 1, 130),
  ('chat-gamelles-plateau',     'chat',     'decor',  60,  3, 1, 140),
  ('chat-grande-plante',        'chat',     'decor',  70,  4, 1, 150),
  ('chat-panier-osier',         'chat',     'decor', 120,  5, 1, 160),
  ('chat-arbre-a-chat',         'chat',     'decor', 200,  7, 1, 170),
  ('chat-arbre-maison',         'chat',     'decor', 400,  9, 1, 180),
  ('chien-gamelles',            'chien',    'decor',  40,  0, 1, 110),
  ('chien-hibiscus',            'chien',    'decor',  40,  1, 1, 120),
  ('chien-coussin-pagne',       'chien',    'decor',  80,  2, 1, 130),
  ('chien-gamelles-bois',       'chien',    'decor',  60,  3, 1, 140),
  ('chien-tournesols',          'chien',    'decor',  70,  4, 1, 150),
  ('chien-lit-toile',           'chien',    'decor', 120,  5, 1, 160),
  ('chien-niche-rouge',         'chien',    'decor', 250,  7, 1, 170),
  ('chien-niche-bois',          'chien',    'decor', 400,  9, 1, 180),
  ('capybara-mangeoire',        'capybara', 'decor',  40,  0, 1, 110),
  ('capybara-panier-fruits',    'capybara', 'decor',  50,  1, 1, 120),
  ('capybara-parasol',          'capybara', 'decor',  80,  2, 1, 130),
  ('capybara-bain-yuzu',        'capybara', 'decor', 120,  3, 1, 140),
  ('capybara-hamac',            'capybara', 'decor', 150,  5, 1, 150),
  ('capybara-hutte-paille',     'capybara', 'decor', 200,  6, 1, 160),
  ('capybara-bassin-pierres',   'capybara', 'decor', 350,  8, 1, 170),
  ('capybara-hutte-bambou',     'capybara', 'decor', 400,  9, 1, 180)
on conflict (id) do update set species = excluded.species, kind = excluded.kind, price = excluded.price,
  need_lessons = excluded.need_lessons, max_qty = excluded.max_qty, sort = excluded.sort;

-- get_state : identique à 004, mais l'autre montre ses jouets ET sa déco (partner_items)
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
    'partner_items', case when partner.user_id is null then '[]'::json else (
      select coalesce(json_agg(i.item_id order by i.acquired_at), '[]'::json)
        from public.inventory i join public.shop_items s on s.id = i.item_id
       where i.user_id = partner.user_id and i.qty > 0 and s.kind in ('toy', 'decor')
    ) end,
    'shop', case when sp is null then '[]'::json else (
      select coalesce(json_agg(json_build_object('id', id, 'kind', kind, 'price', price,
               'need_lessons', need_lessons, 'max_qty', max_qty) order by sort, id), '[]'::json)
        from public.shop_items where species is null or species = sp
    ) end
  );
end $$;

