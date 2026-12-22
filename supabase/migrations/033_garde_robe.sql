-- ============================================================
--  033 : la garde-robe, côté règles (les objets eux-mêmes : 034, une fois l'app à jour en ligne)
--  Un objet peut être réservé à un compagnon (shop_items.look) et se porter à un emplacement (shop_items.slot).
--  inventory.used : porté (vêtement, bijou) ou sorti (jouet, déco) ; faux = rangé, il ne se voit plus.
--  Additive et relançable. À coller AVANT de mettre l'app en ligne (l'app d'avant n'y voit aucune différence).
--  À coller après 024, 025 et 031 (santé) : get_state garde les maladies, le catalogue garde les soins.
--  Ensuite, ne plus relancer 005, 008, 010, 013 ni 024 : elles remettraient leurs anciennes versions.
-- ============================================================

alter table public.shop_items add column if not exists look text;
alter table public.shop_items add column if not exists slot text;
alter table public.shop_items drop constraint if exists shop_items_kind_check;
alter table public.shop_items add constraint shop_items_kind_check check (kind in ('food', 'toy', 'decor', 'care', 'wear', 'jewel'));
alter table public.shop_items drop constraint if exists shop_items_slot_check;
alter table public.shop_items add constraint shop_items_slot_check check (
  (kind in ('wear', 'jewel')) = (slot is not null)
  and (slot is null or slot in ('tete', 'yeux', 'oreilles', 'cou', 'corps', 'dos', 'broche', 'pattes', 'queue')));
alter table public.inventory add column if not exists used boolean not null default true;

-- Mettre ou enlever, sortir ou ranger. Un seul objet par emplacement : le mettre enlève l'autre, en une seule requête.
create or replace function public._use_item(p_user uuid, p_item text, p_on boolean) returns void
language sql volatile security definer set search_path = public as $$
  update public.inventory i set used = (p_on and i.item_id = p_item)
    from public.shop_items s, public.shop_items x
   where x.id = p_item and s.id = i.item_id and i.user_id = p_user and i.qty > 0
     and (i.item_id = p_item or (p_on and x.slot is not null and s.slot = x.slot));
$$;
revoke all on function public._use_item(uuid, text, boolean) from public, anon, authenticated;

create or replace function public.use_item(p_item text, p_on boolean) returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_on is null then raise exception 'choix manquant'; end if;
  perform 1 from public.profiles where user_id = auth.uid() for update; -- deux touchers à la fois : l'un après l'autre
  if not exists (select 1 from public.inventory i join public.shop_items s on s.id = i.item_id
                  where i.user_id = auth.uid() and i.item_id = p_item and i.qty > 0 and s.kind not in ('food', 'care')) then
    raise exception 'objet introuvable';
  end if;
  perform public._use_item(auth.uid(), p_item, p_on);
  return public.get_state();
end $$;
revoke all on function public.use_item(text, boolean) from public, anon;
grant execute on function public.use_item(text, boolean) to authenticated;

-- Acheter : aussi réservé à son compagnon ; un vêtement acheté est mis tout de suite. Le profil est verrouillé :
-- deux achats au même instant ne débitent plus deux fois.
create or replace function public.buy_item(p_item text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; it public.shop_items; pt public.pets; have int; n int;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  select * into pt from public.pets where owner_id = me.user_id;
  if pt.species is null then raise exception 'pas encore d''animal'; end if;
  select * into it from public.shop_items where id = p_item;
  if not found or (it.species is not null and it.species <> pt.species) or (it.look is not null and it.look is distinct from pt.look) then
    raise exception 'objet introuvable';
  end if;
  if public._lessons_passed(me.user_id) < it.need_lessons then raise exception 'objet pas encore débloqué'; end if;
  select coalesce((select qty from public.inventory where user_id = me.user_id and item_id = it.id), 0) into have;
  if have >= it.max_qty then raise exception 'tu en as déjà assez'; end if;
  update public.profiles set coins = coins - it.price where user_id = me.user_id and coins >= it.price;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'pas assez de pièces'; end if;
  insert into public.inventory as inv (user_id, item_id, qty) values (me.user_id, it.id, 1)
  on conflict (user_id, item_id) do update set qty = inv.qty + 1;
  if it.slot is not null then perform public._use_item(me.user_id, it.id, true); end if;
  insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'buy', it.price);
  return public.get_state();
end $$;

-- Le cadeau du duel (identique à 008, avec la garde-robe de son compagnon)
create or replace function public._duel_reward(p_user uuid, out item text, out qty int)
language plpgsql volatile security definer set search_path = public as $$
declare sp text; lk text; have int; cap int;
begin
  if exists (select 1 from public.duels where winner_id = p_user and reward_item is not null
              and ends_at > now() - public._reward_cooldown()) then
    return;
  end if;
  select species, look into sp, lk from public.pets where owner_id = p_user;
  if random() < 0.5 then
    select coalesce(i.qty, 0), s.max_qty into have, cap
      from public.shop_items s left join public.inventory i on i.item_id = s.id and i.user_id = p_user
     where s.id = 'croquettes';
    if have < cap then
      item := 'croquettes'; qty := least(2, cap - have);
    end if;
  end if;
  if item is null then
    -- Course exponentielle : -ln(u) × prix, le plus petit gagne → probabilité ∝ 1/prix (u dans ]0, 1])
    -- Jouets, déco, vêtements et bijoux de SON compagnon (ni nourriture ni soins ; sans animal : rien)
    select s.id into item
      from public.shop_items s left join public.inventory i on i.item_id = s.id and i.user_id = p_user
     where s.kind not in ('food', 'care') and s.species = sp and (s.look is null or s.look = lk) and coalesce(i.qty, 0) < s.max_qty
     order by -ln(1 - random()) * s.price
     limit 1;
    if item is not null then qty := 1; end if;
  end if;
  if item is null then
    item := 'coins'; qty := 10;
    update public.profiles set coins = coins + 10 where user_id = p_user;
  else
    -- Un vêtement gagné est mis si l'emplacement est libre, sinon il attend dans la garde-robe
    insert into public.inventory as inv (user_id, item_id, qty, used)
    select p_user, item, qty, not exists (select 1 from public.shop_items x join public.shop_items s on s.slot = x.slot
      join public.inventory i on i.item_id = s.id and i.user_id = p_user and i.used and i.qty > 0 where x.id = item)
    on conflict (user_id, item_id) do update set qty = inv.qty + excluded.qty;
  end if;
end $$;
revoke all on function public._duel_reward(uuid) from public, anon, authenticated;

-- L'état (identique à 024, maladies comprises) : boutique de son compagnon, objets rangés ou sortis
create or replace function public.get_state() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; pr public.pairs; last_duel uuid; sp text; lk text;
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
  select species, look into sp, lk from public.pets where owner_id = me.user_id;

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
      select coalesce(json_agg(json_build_object('id', item_id, 'qty', qty, 'x', pos_x, 'z', pos_z, 'rot', rot, 'used', used) order by acquired_at), '[]'::json)
        from public.inventory where user_id = me.user_id and qty > 0
    ),
    'partner_items', case when partner.user_id is null then '[]'::json else (
      select coalesce(json_agg(json_build_object('id', i.item_id, 'x', i.pos_x, 'z', i.pos_z, 'rot', i.rot) order by i.acquired_at), '[]'::json)
        from public.inventory i join public.shop_items s on s.id = i.item_id
       where i.user_id = partner.user_id and i.qty > 0 and i.used and s.kind not in ('food', 'care') -- rangé : l'autre ne le voit pas
    ) end,
    'shop', case when sp is null then '[]'::json else (
      select coalesce(json_agg(json_build_object('id', id, 'kind', kind, 'price', price,
               'need_lessons', need_lessons, 'max_qty', max_qty) order by sort, id), '[]'::json)
        from public.shop_items where (species is null or species = sp) and (look is null or look = lk)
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
