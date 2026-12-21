-- 026 : objets des lieux de vie et agrandissement de la zone aménageable.
-- Relançable. Aucune attribution automatique ni modification des poses existantes.
insert into public.shop_items (id, species, kind, price, need_lessons, max_qty, sort) values
  ('chat-pot-fleuri',       'chat',     'decor', 20, 0, 1, 115),
  ('chat-tapis-tisse',      'chat',     'decor', 30, 1, 1, 125),
  ('chat-lampe',            'chat',     'decor', 30, 2, 1, 135),
  ('chat-bibliotheque',     'chat',     'decor', 60, 4, 1, 155),
  ('chien-boite-lettres',   'chien',    'decor', 25, 1, 1, 125),
  ('chien-arche-fleurie',   'chien',    'decor', 45, 3, 1, 145),
  ('chien-pommier',         'chien',    'decor', 75, 5, 1, 165),
  ('capybara-bouee',        'capybara', 'decor', 20, 0, 1, 115),
  ('capybara-nenuphars',    'capybara', 'decor', 35, 2, 1, 135),
  ('capybara-ponton',       'capybara', 'decor', 80, 5, 1, 155)
on conflict (id) do update set species = excluded.species, kind = excluded.kind, price = excluded.price,
  need_lessons = excluded.need_lessons, max_qty = excluded.max_qty, sort = excluded.sort;

create or replace function public.place_item(p_item text, p_x real, p_z real, p_rot real) returns json
language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  if p_x is null or p_z is null or p_rot is null or abs(p_x) > 8 or p_z < -6 or p_z > 4.5 or abs(p_rot) > 100 then
    raise exception 'place invalide';
  end if;
  update public.inventory i set pos_x = p_x, pos_z = p_z, rot = p_rot
    from public.shop_items s
   where s.id = i.item_id and s.kind = 'decor' and i.user_id = auth.uid() and i.item_id = p_item and i.qty > 0;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'objet introuvable'; end if;
  return public.get_state();
end $$;

revoke all on function public.place_item(text, real, real, real) from public, anon;
grant execute on function public.place_item(text, real, real, real) to authenticated;
