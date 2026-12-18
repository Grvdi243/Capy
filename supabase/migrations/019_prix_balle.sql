-- ============================================================
--  019 : jouets et déco deux fois moins chers ; la balle du capybara remplace ses pierres à empiler.
--  Additif et relançable (prix écrits en clair, pas « divisés par 2 » à chaque passage).
--  À appliquer après 018. La nourriture ne change pas (10 pièces la portion).
-- ============================================================

-- 1. La balle du capybara (un peu moins chère que les pierres, même déblocage)
insert into public.shop_items (id, species, kind, price, need_lessons, max_qty, sort)
values ('capybara-balle', 'capybara', 'toy', 10, 1, 1, 10)
on conflict (id) do update set price = excluded.price, need_lessons = excluded.need_lessons, sort = excluded.sort;

-- 2. Qui avait les pierres reçoit la balle (place dans la pièce comprise), puis les pierres disparaissent
insert into public.inventory (user_id, item_id, qty, pos_x, pos_z, rot)
select user_id, 'capybara-balle', qty, pos_x, pos_z, rot from public.inventory where item_id = 'capybara-pierres'
on conflict (user_id, item_id) do nothing;
delete from public.inventory where item_id = 'capybara-pierres';
delete from public.shop_items where id = 'capybara-pierres';

-- 3. Les nouveaux prix (moitié des anciens)
update public.shop_items s set price = v.price
  from (values
    ('capybara-pasteque', 25), ('capybara-ballon-pagne', 40), ('capybara-bateau', 150),
    ('chat-balle-grelot', 15), ('chat-poisson', 25), ('chat-ressort', 40), ('chat-tunnel', 150),
    ('chien-baton', 15), ('chien-mandarine', 25), ('chien-ballon-pagne', 40), ('chien-poulet', 150),
    ('chat-gamelles-pagne', 20), ('chat-plante-grasse', 20), ('chat-panier-pagne', 40), ('chat-gamelles-plateau', 30),
    ('chat-grande-plante', 35), ('chat-panier-osier', 60), ('chat-arbre-a-chat', 100), ('chat-arbre-maison', 200),
    ('chien-gamelles', 20), ('chien-hibiscus', 20), ('chien-coussin-pagne', 40), ('chien-gamelles-bois', 30),
    ('chien-tournesols', 35), ('chien-lit-toile', 60), ('chien-niche-rouge', 125), ('chien-niche-bois', 200),
    ('capybara-mangeoire', 20), ('capybara-panier-fruits', 25), ('capybara-parasol', 40), ('capybara-bain-yuzu', 60),
    ('capybara-hamac', 75), ('capybara-hutte-paille', 100), ('capybara-bassin-pierres', 175), ('capybara-hutte-bambou', 200)
  ) as v(id, price)
 where s.id = v.id;
