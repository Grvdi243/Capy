-- 027 : Bazar en trois niveaux. Relançable sur une base qui possède les farces (010).
-- Les farces existantes restent au tarif de rangement initial de 15 pièces.
alter table public.pranks add column if not exists level integer not null default 1 check (level between 1 and 3);

-- Les anciens clients ne confirment ni le niveau payant ni la farce à ranger.
drop function if exists public.prank_mess(), public.repair_mess(text);

-- Tarif commun au lancement, au rangement et aux deux vues du lieu.
create or replace function public._mess_price(p_level integer) returns integer
language sql immutable strict set search_path = public as $$
  select case p_level when 1 then 15 when 2 then 25 when 3 then 35 end;
$$;

create or replace function public.prank_mess(p_level integer) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; deco text; price int := public._mess_price(p_level);
begin
  if price is null then raise exception 'niveau invalide'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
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

-- La confirmation ou le quiz ne valent que pour la farce affichée.
create or replace function public.repair_mess(p_how text, p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; pr public.pranks; price int;
begin
  if p_how is null or p_how not in ('quiz', 'coins') then raise exception 'réparation inconnue'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found or me.pair_id is null then raise exception 'pas encore de paire'; end if;
  perform public._expire_pranks(me.pair_id);
  select * into pr from public.pranks where id = p_id and to_id = me.user_id and resolved_at is null for update;
  if not found then raise exception 'rien à réparer'; end if;
  if p_how = 'coins' then
    price := public._mess_price(pr.level);
    update public.profiles set coins = coins - price where user_id = me.user_id and coins >= price;
    if not found then raise exception 'pas assez de pièces'; end if;
  end if;
  update public.pranks set resolved_at = now(), resolution = p_how, seen_to = true where id = pr.id;
  return public.get_state();
end $$;

-- ---------- Ce que voit chacun ----------
create or replace function public._social_json(p_me uuid, p_partner uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'tokens', me.action_tokens,
    'shield', coalesce(me.shield_at > now() - interval '24 hours', false),
    -- Le bazar chez moi, et chez l'autre (vu en espionnant : « déjà en désordre »)
    'mess', (select json_build_object('id', id, 'item', item, 'created_at', created_at,
                                      'level', level, 'price', public._mess_price(level),
                                      'expires_at', created_at + interval '48 hours')
               from public.pranks where to_id = p_me and resolved_at is null),
    'partner_mess', (select json_build_object('id', id, 'item', item, 'created_at', created_at,
                                              'level', level, 'price', public._mess_price(level))
                       from public.pranks where to_id = p_partner and resolved_at is null),
    -- Pas encore vu : farces subies (ou bloquées), fin de mes farces, cadeaux reçus
    'news', (
      select coalesce(json_agg(x order by x.at), '[]'::json) from (
        select case when resolution = 'shield' then 'blocked' else 'mess' end as type,
               item, null::text as how, null::int as qty, created_at as at
          from public.pranks where to_id = p_me and not seen_to
        union all
        select 'mess_end', item, resolution, null, resolved_at
          from public.pranks where from_id = p_me and resolved_at is not null and not seen_from
        union all
        select 'gift', item, null, qty, created_at
          from public.gifts where to_id = p_me and not seen
      ) x
    ),
    -- Lettres reçues : le sens voulu reste caché tant qu'on n'a pas proposé sa traduction
    'notes_in', (
      select coalesce(json_agg(json_build_object('id', id, 'body', body, 'created_at', created_at,
               'opened', opened_at is not null, 'answer', answer,
               'meaning', case when answered_at is not null then meaning end) order by created_at desc), '[]'::json)
        from (select * from public.notes where to_id = p_me order by created_at desc limit 10) n
    ),
    'notes_out', (
      select coalesce(json_agg(json_build_object('id', id, 'body', body, 'meaning', meaning, 'created_at', created_at,
               'opened', opened_at is not null, 'answer', answer) order by created_at desc), '[]'::json)
        from (select * from public.notes where from_id = p_me order by created_at desc limit 5) n
    )
  ) from public.profiles me where me.user_id = p_me;
$$;

revoke all on function public._mess_price(integer), public._social_json(uuid, uuid) from public, anon, authenticated;
revoke all on function public.prank_mess(integer), public.repair_mess(text, uuid) from public, anon;
grant execute on function public.prank_mess(integer), public.repair_mess(text, uuid) to authenticated;
