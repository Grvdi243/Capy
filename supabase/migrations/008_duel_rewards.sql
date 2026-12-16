-- ============================================================
--  Migration 008 : tir à la corde, un bonus tiré au hasard pour le gagnant. ADDITIVE :
--  à lancer UNE fois dans Supabase → SQL Editor, après 007. Relançable sans danger.
--
--  En plus du pot (2 × mise), le gagnant reçoit un cadeau (égalité : rien), AU PLUS UN PAR 20 H
--  (fenêtre glissante : vous n'avez pas le même minuit) ; sans ça, se laisser gagner à tour de rôle
--  viderait la boutique sans leçon. Le cadeau :
--   - une chance sur deux : 2 portions de nourriture (réserve plafonnée à max_qty) ;
--   - sinon (ou si sa réserve est pleine) : un jouet ou un objet de déco de son espèce qu'il n'a
--     pas encore, MÊME pas encore débloqué par les leçons ; plus il est cher, plus il est rare
--     (probabilité ∝ 1/prix : un objet à 400 sort 10 fois moins qu'un objet à 40) ;
--   - s'il a déjà tout : 10 pièces de plus.
--  Le tirage se fait une seule fois, à la clôture (_close_duel, protégée par FOR UPDATE + status).
--  _duel_json renvoie 'reward' { item, qty, mine } aux deux joueurs (le perdant voit ce que l'autre a gagné).
--  Le délai entre deux cadeaux : _reward_cooldown().
-- ============================================================

alter table public.duels add column if not exists reward_item text; -- id de shop_items, ou 'coins'
alter table public.duels add column if not exists reward_qty int;

-- Délai entre deux cadeaux pour un même joueur
create or replace function public._reward_cooldown() returns interval
language sql immutable as $$ select interval '20 hours' $$;

-- Le bonus du gagnant : tire, verse, et renvoie (item, qty) ; (null, null) s'il en a déjà eu un récemment
create or replace function public._duel_reward(p_user uuid, out item text, out qty int)
language plpgsql volatile security definer set search_path = public as $$
declare sp text; have int; cap int;
begin
  if exists (select 1 from public.duels where winner_id = p_user and reward_item is not null
              and ends_at > now() - public._reward_cooldown()) then
    return;
  end if;
  select species into sp from public.pets where owner_id = p_user;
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
    -- Seulement jouets et déco de SON espèce (pas de nourriture, pas de futurs vêtements ; sans animal : rien)
    select s.id into item
      from public.shop_items s left join public.inventory i on i.item_id = s.id and i.user_id = p_user
     where s.kind in ('toy', 'decor') and s.species = sp and coalesce(i.qty, 0) < s.max_qty
     order by -ln(1 - random()) * s.price
     limit 1;
    if item is not null then qty := 1; end if;
  end if;
  if item is null then
    item := 'coins'; qty := 10;
    update public.profiles set coins = coins + 10 where user_id = p_user;
  else
    insert into public.inventory as inv (user_id, item_id, qty) values (p_user, item, qty)
    on conflict (user_id, item_id) do update set qty = inv.qty + excluded.qty;
  end if;
end $$;

-- Clôture idempotente (identique à 003, avec le bonus) : verse le pot et le bonus une seule fois
create or replace function public._close_duel(p_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare d public.duels; w uuid; r record;
begin
  select * into d from public.duels where id = p_id and status = 'live' and now() > ends_at for update;
  if not found then return; end if;
  w := case when d.challenger_score > d.opponent_score then d.challenger_id
            when d.opponent_score > d.challenger_score then d.opponent_id end;
  if w is null then
    update public.profiles set coins = coins + d.stake where user_id in (d.challenger_id, d.opponent_id);
    update public.duels set status = 'done', winner_id = null where id = d.id;
  else
    update public.profiles set coins = coins + 2 * d.stake where user_id = w;
    select * into r from public._duel_reward(w);
    update public.duels set status = 'done', winner_id = w, reward_item = r.item, reward_qty = r.qty where id = d.id;
  end if;
end $$;

-- Le duel vu par l'appelant (identique à 003, avec le bonus du gagnant)
create or replace function public._duel_json(p_id uuid) returns json
language sql volatile security definer set search_path = public as $$
  select json_build_object(
    'id', d.id, 'status', d.status, 'stake', d.stake,
    'challenger', d.challenger_id = auth.uid(),
    'my_score',    case when d.challenger_id = auth.uid() then d.challenger_score else d.opponent_score end,
    'their_score', case when d.challenger_id = auth.uid() then d.opponent_score else d.challenger_score end,
    'created_at', d.created_at, 'starts_at', d.starts_at, 'ends_at', d.ends_at,
    'result', case when d.status <> 'done' then null
                   when d.winner_id is null then 'draw'
                   when d.winner_id = auth.uid() then 'win' else 'lose' end,
    'reward', case when d.status = 'done' and d.reward_item is not null
                   then json_build_object('item', d.reward_item, 'qty', d.reward_qty, 'mine', d.winner_id = auth.uid()) end,
    'server_now', now()
  )
  from public.duels d
  where d.id = p_id and auth.uid() in (d.challenger_id, d.opponent_id);
$$;

-- Fonctions internes : pas d'accès direct (Supabase donne EXECUTE à authenticated par défaut)
revoke all on function public._reward_cooldown(), public._duel_reward(uuid), public._close_duel(uuid), public._duel_json(uuid)
  from public, anon, authenticated;
