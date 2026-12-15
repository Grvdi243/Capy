-- ============================================================
--  Migration 003 : duel en temps réel. ADDITIVE (aucune donnée effacée) :
--  à lancer UNE fois dans Supabase → SQL Editor, sur la base existante.
--  Relançable sans danger (if not exists / create or replace / drop policy if exists).
--
--  Règles : mise 10/15/20 débitée aux DEUX à l'acceptation ; 3 s de compte à rebours
--  puis 60 s ; 1 point par phrase, au plus 1 point par seconde et par joueur ;
--  le gagnant prend 2 × mise, égalité = remboursement. Invitation valable 30 s.
--  Règlement paresseux dans get_state (sans cron).
--  ⚠️ Après exécution : Realtime → Settings → désactiver « Allow public access ».
-- ============================================================

create table if not exists public.duels (
  id               uuid primary key default gen_random_uuid(),
  pair_id          uuid not null references public.pairs (id) on delete cascade,
  challenger_id    uuid not null references public.profiles (user_id) on delete cascade,
  opponent_id      uuid not null references public.profiles (user_id) on delete cascade,
  stake            int  not null check (stake in (10, 15, 20)),
  status           text not null default 'pending' check (status in ('pending', 'live', 'done', 'declined', 'expired')),
  created_at       timestamptz not null default now(),
  starts_at        timestamptz,
  ends_at          timestamptz,
  challenger_score int not null default 0,
  opponent_score   int not null default 0,
  challenger_last  timestamptz,
  opponent_last    timestamptz,
  winner_id        uuid
);
-- Un seul duel en attente ou en cours par paire (même avec deux onglets)
create unique index if not exists duels_one_active_idx on public.duels (pair_id) where status in ('pending', 'live');
create index if not exists duels_pair_idx on public.duels (pair_id, created_at desc);
alter table public.duels enable row level security;
revoke all on public.duels from anon, authenticated;

-- Le duel vu par l'appelant (null s'il n'y participe pas)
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
    'server_now', now()
  )
  from public.duels d
  where d.id = p_id and auth.uid() in (d.challenger_id, d.opponent_id);
$$;

-- Clôture idempotente : verse le pot une seule fois (le FOR UPDATE + status='live' protège des appels concurrents)
create or replace function public._close_duel(p_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare d public.duels; w uuid;
begin
  select * into d from public.duels where id = p_id and status = 'live' and now() > ends_at for update;
  if not found then return; end if;
  w := case when d.challenger_score > d.opponent_score then d.challenger_id
            when d.opponent_score > d.challenger_score then d.opponent_id end;
  if w is null then
    update public.profiles set coins = coins + d.stake where user_id in (d.challenger_id, d.opponent_id);
  else
    update public.profiles set coins = coins + 2 * d.stake where user_id = w;
  end if;
  update public.duels set status = 'done', winner_id = w where id = d.id;
end $$;

-- Règlement paresseux : invitations expirées, duels terminés
create or replace function public._settle_duels(p_pair uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare did uuid;
begin
  update public.duels set status = 'expired'
   where pair_id = p_pair and status = 'pending' and created_at < now() - interval '30 seconds';
  for did in select id from public.duels where pair_id = p_pair and status = 'live' and now() > ends_at loop
    perform public._close_duel(did);
  end loop;
end $$;

create or replace function public.create_duel(p_stake int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; did uuid;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or me.pair_id is null then raise exception 'pas encore relié'; end if;
  select * into partner from public.profiles where pair_id = me.pair_id and user_id <> me.user_id;
  if partner.user_id is null then raise exception 'pas encore relié'; end if;
  if p_stake is null or p_stake not in (10, 15, 20) then raise exception 'mise invalide'; end if;
  if me.coins < p_stake or partner.coins < p_stake then raise exception 'pas assez de pièces'; end if;
  perform public._settle_duels(me.pair_id);
  if exists (select 1 from public.duels where pair_id = me.pair_id and status in ('pending', 'live')) then
    raise exception 'un duel est déjà en cours';
  end if;
  insert into public.duels (pair_id, challenger_id, opponent_id, stake)
  values (me.pair_id, me.user_id, partner.user_id, p_stake)
  returning id into did;
  return public._duel_json(did);
end $$;

create or replace function public.accept_duel(p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare d public.duels; n int;
begin
  select * into d from public.duels where id = p_id for update;
  if not found or d.opponent_id <> auth.uid() then raise exception 'duel introuvable'; end if;
  if d.status <> 'pending' or d.created_at < now() - interval '30 seconds' then raise exception 'invitation expirée'; end if;
  -- Débit atomique des deux mises : si l'un n'a plus assez, l'exception annule tout
  update public.profiles set coins = coins - d.stake
   where user_id in (d.challenger_id, d.opponent_id) and coins >= d.stake;
  get diagnostics n = row_count;
  if n <> 2 then raise exception 'pas assez de pièces'; end if;
  update public.duels
     set status = 'live', starts_at = now() + interval '3 seconds', ends_at = now() + interval '63 seconds'
   where id = p_id;
  return public._duel_json(p_id);
end $$;

-- Refus (adversaire) ou annulation (lanceur) d'une invitation : rien n'a été débité
create or replace function public.decline_duel(p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.duels set status = 'declined'
   where id = p_id and status = 'pending' and auth.uid() in (challenger_id, opponent_id);
  return public._duel_json(p_id);
end $$;

create or replace function public.duel_point(p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare d public.duels; ch boolean;
begin
  select * into d from public.duels where id = p_id and status = 'live' for update;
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

create or replace function public.finish_duel(p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  if not exists (select 1 from public.duels where id = p_id and auth.uid() in (challenger_id, opponent_id)) then
    raise exception 'duel introuvable';
  end if;
  perform public._close_duel(p_id); -- sans effet si pas encore fini ou déjà réglé
  return public._duel_json(p_id);
end $$;

-- get_state : identique à schema.sql + règlement des duels + duel_topic / duel_max_stake / duel
create or replace function public.get_state() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; pr public.pairs; last_duel uuid;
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
    'duel', case when last_duel is null then null else public._duel_json(last_duel) end
  );
end $$;

-- ---------- Realtime : canal privé « duel:<pair_id> », réservé aux deux membres ----------
create or replace function public._in_duel_topic(p_topic text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
     where user_id = auth.uid() and pair_id is not null and p_topic = 'duel:' || pair_id::text
  );
$$;

drop policy if exists "paire : recevoir le duel" on realtime.messages;
create policy "paire : recevoir le duel" on realtime.messages for select to authenticated
  using (public._in_duel_topic((select realtime.topic())) and realtime.messages.extension in ('broadcast', 'presence'));

drop policy if exists "paire : envoyer au duel" on realtime.messages;
create policy "paire : envoyer au duel" on realtime.messages for insert to authenticated
  with check (public._in_duel_topic((select realtime.topic())) and realtime.messages.extension in ('broadcast', 'presence'));

-- ---------- Droits ----------
revoke all on function public._duel_json(uuid), public._close_duel(uuid), public._settle_duels(uuid),
  public._in_duel_topic(text), public.create_duel(int), public.accept_duel(uuid), public.decline_duel(uuid),
  public.duel_point(uuid), public.finish_duel(uuid) from public, anon;
grant execute on function public.create_duel(int), public.accept_duel(uuid), public.decline_duel(uuid),
  public.duel_point(uuid), public.finish_duel(uuid), public._in_duel_topic(text) to authenticated;

-- Les fonctions internes ne sont appelées que par les RPC (security definer) : Supabase accorde
-- EXECUTE à authenticated par défaut, on le retire (y compris pour _pet_json / _decay, d'avant le duel).
revoke all on function public._duel_json(uuid), public._close_duel(uuid), public._settle_duels(uuid),
  public._pet_json(uuid), public._decay(real, timestamptz, real) from authenticated;
