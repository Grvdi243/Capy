-- ============================================================
--  Migration 038 : La Bombe, deuxième jeu de la page Duels. ADDITIVE :
--  à lancer UNE fois dans Supabase → SQL Editor, après 037. Relançable sans danger.
--  À appliquer AVANT l'app. Ne plus rejouer 003 ni 008 ensuite (003 recréerait create_duel(int) : appel ambigu).
--
--  Conception : docs/superpowers/specs/2026-12-23-la-bombe-design.md
--  Une bombe passe d'un joueur à l'autre. Bonne réponse : elle part chez l'autre. Mauvaise réponse ou mèche finie :
--  une vie en moins (3 au départ), mèche plus courte. À zéro vie : perdu, l'autre prend le pot.
--  Le serveur arbitre chaque tour ; le canal en direct ne fait que montrer. Vies = challenger_score / opponent_score.
--  VERROU, partout dans cet ordre : la ligne de duels (for update), PUIS duel_bombs dans une requête à part, PUIS le tour
--  et l'échéance. Sinon une même bombe pourrait coûter deux vies (réponse et explosion d'office au même instant).
-- ============================================================

alter table public.duels add column if not exists game text not null default 'tug';
alter table public.duels drop constraint if exists duels_game_check;
alter table public.duels add constraint duels_game_check check (game in ('tug', 'bomb'));

create table if not exists public.duel_bombs (
  duel_id     uuid primary key references public.duels (id) on delete cascade, -- se délier efface la paire et ses duels
  holder_id   uuid not null,                  -- qui a la bombe
  turn        int  not null default 1,
  turn_starts timestamptz not null,
  turn_ends   timestamptz not null,           -- fin de la mèche
  passes      int  not null default 0,
  last        text check (last in ('ok', 'wrong', 'time', 'quit')) -- comment le tour d'avant a fini
);
alter table public.duel_bombs enable row level security;
revoke all on public.duel_bombs from anon, authenticated;

-- La mèche, en secondes : 10 / 7 / 3 selon les vies ; dès le 7e tour, une de moins tous les deux tours ; jamais sous 2
-- (même calcul dans js/bombe.js : fuse)
create or replace function public._bomb_fuse(p_lives int, p_turn int) returns int
language sql immutable as $$
  select greatest(2, round(10.0 * p_lives / 3)::int - greatest(0, ceil((p_turn - 6) / 2.0)::int))
$$;

-- Le duel vu par l'appelant (008, avec le jeu et la bombe)
create or replace function public._duel_json(p_id uuid) returns json
language sql volatile security definer set search_path = public as $$
  select json_build_object(
    'id', d.id, 'status', d.status, 'stake', d.stake, 'game', d.game,
    'challenger', d.challenger_id = auth.uid(),
    'my_score',    case when d.challenger_id = auth.uid() then d.challenger_score else d.opponent_score end,
    'their_score', case when d.challenger_id = auth.uid() then d.opponent_score else d.challenger_score end,
    'created_at', d.created_at, 'starts_at', d.starts_at, 'ends_at', d.ends_at,
    'result', case when d.status <> 'done' then null
                   when d.winner_id is null then 'draw'
                   when d.winner_id = auth.uid() then 'win' else 'lose' end,
    'reward', case when d.status = 'done' and d.reward_item is not null
                   then json_build_object('item', d.reward_item, 'qty', d.reward_qty, 'mine', d.winner_id = auth.uid()) end,
    'bomb', case when b.duel_id is not null
                 then json_build_object('mine', b.holder_id = auth.uid(), 'turn', b.turn, 'starts', b.turn_starts,
                                        'ends', b.turn_ends, 'passes', b.passes, 'last', b.last) end,
    'server_now', now()
  )
  from public.duels d left join public.duel_bombs b on b.duel_id = d.id
  where d.id = p_id and auth.uid() in (d.challenger_id, d.opponent_id);
$$;

-- Fin d'un tour. L'appelant a DÉJÀ verrouillé la ligne de duels et vérifié le tour.
create or replace function public._bomb_next(p_id uuid, p_ok boolean, p_last text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare d public.duels; b public.duel_bombs; ch boolean; mine int; theirs int; s timestamptz;
begin
  select * into d from public.duels where id = p_id;
  select * into b from public.duel_bombs where duel_id = p_id;
  ch := b.holder_id = d.challenger_id;
  mine   := case when ch then d.challenger_score else d.opponent_score end;
  theirs := case when ch then d.opponent_score else d.challenger_score end;
  if not p_ok then
    mine := mine - 1;
    update public.duels set challenger_score = case when ch then mine else challenger_score end,
                            opponent_score   = case when ch then opponent_score else mine end where id = p_id;
  end if;
  if mine <= 0 then
    update public.duel_bombs set last = p_last, turn = turn + 1 where duel_id = p_id;
    -- _close_duel exige now() > ends_at (strictement) et donne le pot à qui a le plus de vies
    update public.duels set ends_at = now() - interval '1 millisecond' where id = p_id;
    perform public._close_duel(p_id);
    return;
  end if;
  -- Le temps de voir la bombe voler, ou l'explosion
  s := now() + case when p_ok then interval '0.7 seconds' else interval '4.2 seconds' end;
  update public.duel_bombs
     set holder_id = case when ch then d.opponent_id else d.challenger_id end,
         turn = b.turn + 1, last = p_last, passes = b.passes + case when p_ok then 1 else 0 end,
         turn_starts = s, turn_ends = s + make_interval(secs => public._bomb_fuse(theirs, b.turn + 1))
   where duel_id = p_id;
end $$;

-- Règlement paresseux (003), avec les bombes abandonnées par les deux joueurs
create or replace function public._settle_duels(p_pair uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare did uuid; d public.duels; b public.duel_bombs; vies int;
begin
  update public.duels set status = 'expired'
   where pair_id = p_pair and status = 'pending' and created_at < now() - interval '30 seconds';
  -- Personne n'a relu la partie depuis 30 s (sinon la bombe aurait explosé et l'échéance avancé) : mises rendues.
  -- Sauf si le porteur n'avait plus qu'une vie : fermer l'app au dernier moment ne sauve pas sa mise.
  for did in select x.id from public.duels x join public.duel_bombs y on y.duel_id = x.id
              where x.pair_id = p_pair and x.status = 'live' and y.turn_ends < now() - interval '30 seconds' loop
    select * into d from public.duels where id = did and status = 'live' for update;
    if not found then continue; end if;
    select * into b from public.duel_bombs where duel_id = did;
    if b.turn_ends >= now() - interval '30 seconds' then continue; end if;
    vies := case when b.holder_id = d.challenger_id then d.challenger_score else d.opponent_score end;
    if vies <= 1 then
      perform public._bomb_next(did, false, 'time');
    else
      update public.profiles set coins = coins + d.stake where user_id in (d.challenger_id, d.opponent_id);
      update public.duels set status = 'done', winner_id = null, ends_at = now() where id = did;
    end if;
  end loop;
  for did in select id from public.duels where pair_id = p_pair and status = 'live' and now() > ends_at loop
    perform public._close_duel(did);
  end loop;
end $$;

-- Défier : p_game en plus. L'app d'avant appelle toujours create_duel(p_stake), donc le tir à la corde.
drop function if exists public.create_duel(int);
create or replace function public.create_duel(p_stake int, p_game text default 'tug') returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; did uuid;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or me.pair_id is null then raise exception 'pas encore relié'; end if;
  select * into partner from public.profiles where pair_id = me.pair_id and user_id <> me.user_id;
  if partner.user_id is null then raise exception 'pas encore relié'; end if;
  if p_stake is null or p_stake not in (10, 15, 20) then raise exception 'mise invalide'; end if;
  if p_game is null or p_game not in ('tug', 'bomb') then raise exception 'jeu inconnu'; end if;
  if me.coins < p_stake or partner.coins < p_stake then raise exception 'pas assez de pièces'; end if;
  perform public._settle_duels(me.pair_id);
  if exists (select 1 from public.duels where pair_id = me.pair_id and status in ('pending', 'live')) then
    raise exception 'un duel est déjà en cours';
  end if;
  insert into public.duels (pair_id, challenger_id, opponent_id, stake, game)
  values (me.pair_id, me.user_id, partner.user_id, p_stake, p_game)
  returning id into did;
  return public._duel_json(did);
end $$;

-- Accepter : l'app dit quel jeu elle croit accepter. Une app d'avant ne peut pas accepter une bombe (elle y perdrait sa mise).
drop function if exists public.accept_duel(uuid);
create or replace function public.accept_duel(p_id uuid, p_game text default 'tug') returns json
language plpgsql volatile security definer set search_path = public as $$
declare d public.duels; n int; s timestamptz;
begin
  select * into d from public.duels where id = p_id for update;
  if not found or d.opponent_id <> auth.uid() then raise exception 'duel introuvable'; end if;
  if d.game is distinct from p_game then raise exception 'jeu différent : ferme puis rouvre l''app'; end if;
  if d.status <> 'pending' or d.created_at < now() - interval '30 seconds' then raise exception 'invitation expirée'; end if;
  -- Débit atomique des deux mises : si l'un n'a plus assez, l'exception annule tout
  update public.profiles set coins = coins - d.stake
   where user_id in (d.challenger_id, d.opponent_id) and coins >= d.stake;
  get diagnostics n = row_count;
  if n <> 2 then raise exception 'pas assez de pièces'; end if;
  if d.game = 'bomb' then
    s := now() + interval '8 seconds'; -- charger la scène, tirer au sort
    update public.duels set status = 'live', starts_at = s, ends_at = s + interval '10 minutes',
                            challenger_score = 3, opponent_score = 3 where id = p_id;
    insert into public.duel_bombs (duel_id, holder_id, turn_starts, turn_ends)
    values (p_id, case when random() < 0.5 then d.challenger_id else d.opponent_id end, s,
            s + make_interval(secs => public._bomb_fuse(3, 1)));
  else
    update public.duels
       set status = 'live', starts_at = now() + interval '3 seconds', ends_at = now() + interval '63 seconds'
     where id = p_id;
  end if;
  return public._duel_json(p_id);
end $$;

-- Un point au tir à la corde (003) : refusé pour une bombe, dont les scores sont des vies
create or replace function public.duel_point(p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare d public.duels; ch boolean;
begin
  select * into d from public.duels where id = p_id and status = 'live' and game = 'tug' for update;
  if not found or auth.uid() not in (d.challenger_id, d.opponent_id) then raise exception 'duel introuvable'; end if;
  ch := d.challenger_id = auth.uid();
  -- Dans le chrono, et au plus un point par seconde (le client attend 1 s après chaque bonne réponse)
  if now() between d.starts_at and d.ends_at
     and coalesce(case when ch then d.challenger_last else d.opponent_last end, '-infinity'::timestamptz)
         <= now() - interval '1 second' then
    if ch then
      update public.duels set challenger_score = challenger_score + 1, challenger_last = now() where id = p_id;
    else
      update public.duels set opponent_score = opponent_score + 1, opponent_last = now() where id = p_id;
    end if;
  end if;
  return public._duel_json(p_id);
end $$;

-- Verrouille une partie de bombe de l'appelant. Vrai si elle est en cours ; faux si elle est finie ; erreur si elle n'est pas à lui.
create or replace function public._bomb_lock(p_id uuid) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare d public.duels;
begin
  select * into d from public.duels where id = p_id and game = 'bomb' for update;
  if not found or auth.uid() not in (d.challenger_id, d.opponent_id) then raise exception 'duel introuvable'; end if;
  return d.status = 'live';
end $$;

-- Répondre : seulement le porteur, seulement ce tour (rejouée : sans effet). 1,5 s de tolérance pour le réseau.
create or replace function public.bomb_answer(p_id uuid, p_turn int, p_ok boolean) returns json
language plpgsql volatile security definer set search_path = public as $$
declare b public.duel_bombs; tard boolean;
begin
  if public._bomb_lock(p_id) then
    select * into b from public.duel_bombs where duel_id = p_id;
    if b.holder_id = auth.uid() and b.turn = p_turn and now() >= b.turn_starts - interval '1 second' then
      tard := now() > b.turn_ends + interval '1.5 seconds';
      perform public._bomb_next(p_id, coalesce(p_ok, false) and not tard,
                                case when tard then 'time' when p_ok then 'ok' else 'wrong' end);
    end if;
  end if;
  return public._duel_json(p_id);
end $$;

-- L'état de la partie, finie ou non. Mèche finie depuis plus de 2 s sans réponse : elle explose.
create or replace function public.bomb_state(p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare b public.duel_bombs;
begin
  -- Relue chaque seconde par celui qui attend : on ne verrouille que s'il y a quelque chose à faire
  if exists (select 1 from public.duels d join public.duel_bombs x on x.duel_id = d.id
              where d.id = p_id and d.status = 'live' and x.turn_ends < now() - interval '2 seconds')
     and public._bomb_lock(p_id) then
    select * into b from public.duel_bombs where duel_id = p_id;
    if b.turn_ends < now() - interval '2 seconds' then perform public._bomb_next(p_id, false, 'time'); end if;
  end if;
  return public._duel_json(p_id);
end $$;

-- Abandonner : perdu tout de suite, l'autre prend le pot
create or replace function public.bomb_quit(p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  if public._bomb_lock(p_id) then
    update public.duel_bombs set last = 'quit', turn = turn + 1 where duel_id = p_id;
    update public.duels
       set challenger_score = case when challenger_id = auth.uid() then 0 else greatest(1, challenger_score) end,
           opponent_score   = case when opponent_id   = auth.uid() then 0 else greatest(1, opponent_score) end,
           ends_at = now() - interval '1 millisecond'
     where id = p_id;
    perform public._close_duel(p_id);
  end if;
  return public._duel_json(p_id);
end $$;

-- ---------- Droits (Supabase donne EXECUTE à authenticated par défaut : on le retire aux fonctions internes) ----------
revoke all on function public._bomb_fuse(int, int), public._bomb_next(uuid, boolean, text), public._bomb_lock(uuid),
  public._settle_duels(uuid), public._duel_json(uuid) from public, anon, authenticated;
revoke all on function public.create_duel(int, text), public.accept_duel(uuid, text), public.duel_point(uuid),
  public.bomb_answer(uuid, int, boolean), public.bomb_state(uuid), public.bomb_quit(uuid) from public, anon;
grant execute on function public.create_duel(int, text), public.accept_duel(uuid, text), public.duel_point(uuid),
  public.bomb_answer(uuid, int, boolean), public.bomb_state(uuid), public.bomb_quit(uuid) to authenticated;
