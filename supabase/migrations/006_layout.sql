-- ============================================================
--  Migration 006 : déplacer sa déco. ADDITIVE (aucune donnée effacée) :
--  à lancer UNE fois dans Supabase → SQL Editor, après 005. Relançable sans danger.
--
--  Chaque objet de déco garde sa place dans la pièce (x, z au sol, rot en radians) ;
--  null = sa place par défaut (DECOR_SPOTS de js/catalog.js). L'autre voit notre aménagement.
--  Le serveur vérifie qu'on possède l'objet et qu'il reste dans la pièce ; les chevauchements
--  sont vérifiés par l'app (aucun enjeu de triche).
-- ============================================================

alter table public.inventory add column if not exists pos_x real;
alter table public.inventory add column if not exists pos_z real;
alter table public.inventory add column if not exists rot real;

create or replace function public.place_item(p_item text, p_x real, p_z real, p_rot real) returns json
language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  if p_x is null or p_z is null or p_rot is null or abs(p_x) > 6 or p_z < -5.5 or p_z > 3 or abs(p_rot) > 100 then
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

-- get_state : identique à 005, avec la place de chaque objet (x, z, rot) chez moi et chez l'autre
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
    ) end
  );
end $$;

