-- ============================================================
--  Capy, migration 035 : les plats (additive, relançable ; après 031)
--  À appliquer une fois l'app à jour EN LIGNE : l'ancienne montrerait des noms bruts dans la boutique.
--  - 25 plats, 5 par animal (js/plats.js) : 3 simples (10 pièces, +25 ventre, réserve 10) et
--    2 plats de fête (20 pièces, +50, réserve 5). « species » = le lieu ; l'app montre à chacun les siens.
--  - eat(p_item) : ce qu'on lui donne ; sans rien, la portion ordinaire (« croquettes »), comme avant :
--    les portions déjà en réserve, offertes ou gagnées en duel restent valables.
-- ============================================================
alter table public.shop_items add column if not exists gain int not null default 25 check (gain between 1 and 100);

insert into public.shop_items (id, species, kind, price, need_lessons, max_qty, sort) values
  ('chat-croquettes',      'chat',     'food', 10, 0, 10, 201),
  ('chat-sardines',        'chat',     'food', 10, 0, 10, 202),
  ('chat-mousse',          'chat',     'food', 10, 0, 10, 203),
  ('chat-saumon',          'chat',     'food', 20, 0,  5, 204),
  ('chat-crevettes',       'chat',     'food', 20, 0,  5, 205),
  ('renard-baies',         'chien',    'food', 10, 0, 10, 206),
  ('renard-oeufs',         'chien',    'food', 10, 0, 10, 207),
  ('renard-champignons',   'chien',    'food', 10, 0, 10, 208),
  ('renard-poulet',        'chien',    'food', 20, 0,  5, 209),
  ('renard-truite',        'chien',    'food', 20, 0,  5, 210),
  ('alpaga-foin',          'chien',    'food', 10, 0, 10, 211),
  ('alpaga-carottes',      'chien',    'food', 10, 0, 10, 212),
  ('alpaga-pommes',        'chien',    'food', 10, 0, 10, 213),
  ('alpaga-mais',          'chien',    'food', 20, 0,  5, 214),
  ('alpaga-trefle',        'chien',    'food', 20, 0,  5, 215),
  ('lemur-bananes',        'chien',    'food', 10, 0, 10, 216),
  ('lemur-papaye',         'chien',    'food', 10, 0, 10, 217),
  ('lemur-figues',         'chien',    'food', 10, 0, 10, 218),
  ('lemur-mangue',         'chien',    'food', 20, 0,  5, 219),
  ('lemur-litchis',        'chien',    'food', 20, 0,  5, 220),
  ('canard-petits-pois',   'capybara', 'food', 10, 0, 10, 221),
  ('canard-laitue',        'capybara', 'food', 10, 0, 10, 222),
  ('canard-graines',       'capybara', 'food', 10, 0, 10, 223),
  ('canard-pasteque',      'capybara', 'food', 20, 0,  5, 224),
  ('canard-lentilles',     'capybara', 'food', 20, 0,  5, 225)
on conflict (id) do update set species = excluded.species, kind = excluded.kind, price = excluded.price,
  need_lessons = excluded.need_lessons, max_qty = excluded.max_qty, sort = excluded.sort;

update public.shop_items set gain = 50 where id in ('chat-saumon', 'chat-crevettes', 'renard-poulet', 'renard-truite', 'alpaga-mais', 'alpaga-trefle', 'lemur-mangue', 'lemur-litchis', 'canard-pasteque', 'canard-lentilles');

-- Donner à manger (identique à 024, avec le choix du plat). L'ancienne signature part : eat() sans
-- paramètre appelle celle-ci.
drop function if exists public.eat();
create or replace function public.eat(p_item text default 'croquettes') returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; n int; g int; ill timestamptz;
begin
  select * into me from public.profiles where user_id = auth.uid();
  perform public._spawn_illness(me.user_id);
  select public._decay(hunger, hunger_at, public._hunger_per_hour()), ill_since into h, ill
    from public.pets where owner_id = me.user_id;
  if h is null then raise exception 'pas encore d''animal'; end if;
  if ill is not null then raise exception 'il est malade'; end if;
  if h >= 90 then raise exception 'il n''a plus faim'; end if;
  select gain into g from public.shop_items where id = p_item and kind = 'food';
  if g is null then raise exception 'plat introuvable'; end if;
  update public.inventory set qty = qty - 1 where user_id = me.user_id and item_id = p_item and qty > 0;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'plus de portion'; end if;
  update public.pets set hunger = least(100, h + g), hunger_at = now() where owner_id = me.user_id;
  insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'eat', g);
  return public.get_state();
end $$;

revoke all on function public.eat(text) from public, anon;
grant execute on function public.eat(text) to authenticated;
