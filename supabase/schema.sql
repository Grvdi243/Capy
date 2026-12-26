-- ============================================================
--  Mboté Hola v2 : un animal par personne, choisi par l'autre
--  À coller dans Supabase → SQL Editor → Run.
--  ⚠️ Repart de zéro : supprime les tables de la V1 si elles existent.
--
--  Sécurité :
--  - Les rôles anon/authenticated n'ont AUCUN droit direct sur les tables.
--  - Tout passe par des fonctions (RPC) "security definer" qui vérifient auth.uid().
--  - Heure du SERVEUR pour les jauges (pas de triche en changeant l'heure du téléphone).
--  - Code de liaison : usage unique, expire en 15 min ; une paire = 2 personnes max
--    (garanti par la contrainte unique (pair_id, slot)).
--  Règles du jeu : ventre −12/h, amour −20/h (017, réglables dans _hunger_per_hour / _love_per_hour), +2 pièces par bonne réponse (l'animal mange ce qu'on achète, 004),
--  plafond 100 pièces/jour, caresse +4 amour (+2 s'il a faim).
--  Leçons : sur une base EXISTANTE, lancer plutôt supabase/migrations/002_lessons.sql
--  (ce fichier-ci efface tout, y compris la progression des leçons).
-- ============================================================

-- ---------- Nettoyage (V1 et réinstallation) ----------
drop function if exists public.get_capybara(), public.feed(int), public.pet(), public.is_member(),
  public.register(text, text), public.create_pair(), public.join_pair(text), public.choose_pet(text),
  public.get_state(), public._pet_json(uuid), public._decay(real, timestamptz, real),
  public.get_progress(), public.complete_lesson(text, int, int), public.note_lessons(json),
  public._duel_json(uuid), public._close_duel(uuid), public._settle_duels(uuid), public._in_duel_topic(text),
  public.create_duel(int), public.accept_duel(uuid), public.decline_duel(uuid),
  public.create_duel(int, text), public.accept_duel(uuid, text), public.bomb_answer(uuid, int, boolean), public.bomb_state(uuid), public.bomb_quit(uuid),
  public._bomb_fuse(int, int), public._bomb_next(uuid, boolean, text), public._bomb_lock(uuid),
  public.duel_point(uuid), public.finish_duel(uuid),
  public._lessons_passed(uuid), public.buy_item(text), public.eat(), public.eat(text), public.place_item(text, real, real, real),
  public._hunger_per_hour(), public._love_per_hour(), public._reward_cooldown(), public._duel_reward(uuid),
  public.name_pet(text), public._note_text(text), public._expire_pranks(uuid), public._social_json(uuid, uuid),
  public._mess_price(int), public.prank_mess(int), public.repair_mess(text, uuid),
  public.prank_mess(), public.repair_mess(text), public.gift_food(), public.send_note(text, text),
  public.open_note(uuid), public.answer_note(uuid, text), public.send_letter(uuid, text), public.my_letters(), public.mark_seen(),
  public._event_chance(), public._event_rand(uuid, date, text), public._event_slot(uuid, date, text),
  public._event_kinds(text, boolean, int), public._spawn_event(uuid), public._settle_events(uuid),
  public.set_tz(text), public.resolve_event(uuid), public.leave_pair(),
  public.my_usage(), public.set_usage(boolean), public.save_visit(uuid, int, int, jsonb),
  public.usage_accords(), public.reponds_lieu(boolean), public.claim_lieu(), public.mon_depart(), public.pose_depart(text) cascade;
drop table if exists public.app_visits, public.phrase_memory, public.app_stops, public.speech_tries, public.pet_illnesses, public.pet_events, public.push_subscriptions, public.notes, public.gifts, public.pranks, public.inventory, public.shop_items, public.duel_bombs, public.duels, public.lesson_progress, public.events, public.capybara, public.members, public.pets, public.profiles, public.pairs cascade;

-- ---------- Tables ----------
create table public.pairs (
  id              uuid primary key default gen_random_uuid(),
  code            text unique,
  code_expires_at timestamptz,
  created_at      timestamptz not null default now()
);

create table public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 20),
  learning   text not null check (learning in ('lingala', 'espagnol', 'anglais')),
  pair_id    uuid references public.pairs (id) on delete set null,
  slot       smallint check (slot in (1, 2)),
  coins      int not null default 0,
  created_at timestamptz not null default now(),
  unique (pair_id, slot)                 -- une 3e personne ne peut pas rejoindre
);

create table public.pets (
  owner_id  uuid primary key references public.profiles (user_id) on delete cascade,
  species   text not null check (species in ('capybara', 'chat', 'chien')),
  hunger    real not null default 70,
  hunger_at timestamptz not null default now(),
  love      real not null default 70,
  love_at   timestamptz not null default now(),
  xp        int not null default 0,
  born_at   timestamptz not null default now()
);

create table public.events (
  id         bigint generated always as identity primary key,
  pair_id    uuid not null references public.pairs (id) on delete cascade,
  actor_id   uuid not null references public.profiles (user_id) on delete cascade,
  kind       text not null check (kind in ('feed', 'pet', 'choose', 'join')),
  amount     real not null default 0,
  species    text,
  created_at timestamptz not null default now()
);
create index events_actor_kind_idx on public.events (actor_id, kind, created_at desc);
create index events_pair_idx on public.events (pair_id, created_at desc);

-- Aucun accès direct : RLS activée sans policy + droits retirés
alter table public.pairs    enable row level security;
alter table public.profiles enable row level security;
alter table public.pets     enable row level security;
alter table public.events   enable row level security;
revoke all on public.pairs, public.profiles, public.pets, public.events from anon, authenticated;

-- ---------- Fonctions internes ----------
create function public._decay(v real, at timestamptz, per_hour real) returns real
language sql stable as $$
  select greatest(0, least(100, v - per_hour * extract(epoch from (now() - at)) / 3600))::real;
$$;

-- État calculé d'un animal (null s'il n'a pas encore été choisi)
create function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets;
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  return json_build_object(
    'species', p.species,
    'hunger',  public._decay(p.hunger, p.hunger_at, 2),
    'love',    public._decay(p.love,   p.love_at,   3),
    'xp',      p.xp,
    -- malade = ventre OU amour sous 20 depuis plus de 6 h (calculé, sans tâche planifiée)
    'sick', (
      p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / 2 * 3600) + interval '6 hours' < now()
      or p.love_at + make_interval(secs => greatest(0, p.love - 20) / 3 * 3600) + interval '6 hours' < now()
    )
  );
end $$;

-- ---------- API ----------
-- (remplacée plus bas, section Duel, par la version qui règle les duels)
create function public.get_state() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; pr public.pairs;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into me from public.profiles where user_id = auth.uid();
  if not found then return json_build_object('me', null); end if;

  if me.pair_id is not null then
    select * into pr from public.pairs where id = me.pair_id;
    select * into partner from public.profiles where pair_id = me.pair_id and user_id <> me.user_id;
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
    )
  );
end $$;

create function public.register(p_name text, p_learning text) returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.profiles (user_id, name, learning)
  values (auth.uid(), left(trim(p_name), 20), p_learning)
  on conflict (user_id) do update set name = excluded.name, learning = excluded.learning;
  return public.get_state();
end $$;

create function public.create_pair() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; new_pair uuid; new_code text; alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; i int;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if me.pair_id is not null and exists (
    select 1 from public.profiles where pair_id = me.pair_id and user_id <> me.user_id
  ) then raise exception 'déjà relié'; end if;

  loop
    new_code := '';
    for i in 1..6 loop
      new_code := new_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.pairs where code = new_code);
  end loop;

  if me.pair_id is null then
    insert into public.pairs (code, code_expires_at) values (new_code, now() + interval '15 minutes')
    returning id into new_pair;
    update public.profiles set pair_id = new_pair, slot = 1 where user_id = me.user_id;
  else
    -- déjà une paire en attente : on renouvelle juste le code
    update public.pairs set code = new_code, code_expires_at = now() + interval '15 minutes' where id = me.pair_id;
  end if;
  return public.get_state();
end $$;

create function public.join_pair(p_code text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; pr public.pairs; old_pair uuid;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;

  select * into pr from public.pairs
   where code = upper(trim(p_code)) and code_expires_at > now()
   for update;
  if not found then raise exception 'code invalide ou expiré'; end if;
  if pr.id = me.pair_id then raise exception 'c''est ton propre code'; end if;

  if me.pair_id is not null then
    if exists (select 1 from public.profiles where pair_id = me.pair_id and user_id <> me.user_id) then
      raise exception 'déjà relié';
    end if;
    old_pair := me.pair_id; -- on quitte sa propre paire vide
  end if;

  update public.profiles set pair_id = pr.id, slot = 2 where user_id = me.user_id; -- unique(pair_id, slot) bloque une 3e personne
  update public.pairs set code = null, code_expires_at = null where id = pr.id;      -- code à usage unique
  if old_pair is not null then delete from public.pairs where id = old_pair; end if;
  insert into public.events (pair_id, actor_id, kind) values (pr.id, me.user_id, 'join');
  return public.get_state();
end $$;

create function public.choose_pet(p_species text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner_id uuid;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if me.pair_id is null then raise exception 'pas encore relié'; end if;
  select user_id into partner_id from public.profiles where pair_id = me.pair_id and user_id <> me.user_id;
  if partner_id is null then raise exception 'pas encore relié'; end if;
  if exists (select 1 from public.pets where owner_id = partner_id) then raise exception 'déjà choisi'; end if;

  insert into public.pets (owner_id, species) values (partner_id, p_species);
  insert into public.events (pair_id, actor_id, kind, species) values (me.pair_id, me.user_id, 'choose', p_species);
  return public.get_state();
end $$;

create function public.feed(correct int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; n int := greatest(0, least(coalesce(correct, 0), 20)); earned_today int; gain int;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  -- anti-spam : un repas toutes les 20 s
  if n > 0 and not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'feed' and created_at > now() - interval '20 seconds'
  ) then
    update public.pets
       set hunger = least(100, public._decay(hunger, hunger_at, 2) + 5 * n), hunger_at = now(), xp = xp + n
     where owner_id = me.user_id;
    -- pièces : 2 par bonne réponse, plafond 100 par jour
    select coalesce(sum(amount), 0)::int * 2 into earned_today from public.events
     where actor_id = me.user_id and kind = 'feed' and created_at > date_trunc('day', now());
    gain := greatest(0, least(2 * n, 100 - earned_today));
    update public.profiles set coins = coins + gain where user_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'feed', n);
  end if;
  return public.get_state();
end $$;

create function public.pet() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'pet' and created_at > now() - interval '4 seconds'
  ) then
    select public._decay(hunger, hunger_at, 2) into h from public.pets where owner_id = me.user_id;
    update public.pets
       set love = least(100, public._decay(love, love_at, 3) + case when h < 30 then 2 else 4 end), love_at = now()
     where owner_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'pet', 1);
  end if;
  return public.get_state();
end $$;

-- ---------- Leçons (identique à migrations/002_lessons.sql) ----------
create table if not exists public.lesson_progress (
  user_id    uuid not null references public.profiles (user_id) on delete cascade,
  lesson_id  text not null check (lesson_id ~ '^[a-z]{2,3}-[a-z0-9-]{1,40}$'),
  best       smallint not null default 0 check (best between 0 and 10),
  passed_at  timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
alter table public.lesson_progress enable row level security;
revoke all on public.lesson_progress from anon, authenticated;

create or replace function public.get_progress() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('lesson_id', lesson_id, 'best', best, 'passed', passed_at is not null)), '[]'::json)
    from public.lesson_progress where user_id = auth.uid();
$$;

create or replace function public.complete_lesson(p_lesson text, p_good int, p_total int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  n int := greatest(1, least(coalesce(p_total, 10), 20));
  g int := greatest(0, least(coalesce(p_good, 0), n));
  score smallint := round(10.0 * g / n);
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'pas de profil'; end if;
  insert into public.lesson_progress as lp (user_id, lesson_id, best, passed_at)
  values (auth.uid(), p_lesson, score, case when score >= 8 then now() end)
  on conflict (user_id, lesson_id) do update
    set best = greatest(lp.best, excluded.best),
        passed_at = coalesce(lp.passed_at, excluded.passed_at),
        updated_at = now();
  return public.get_progress();
end $$;

revoke all on function public.get_progress(), public.complete_lesson(text, int, int) from public, anon;
grant execute on function public.get_progress(), public.complete_lesson(text, int, int) to authenticated;

-- ---------- Droits d'exécution : utilisateurs connectés seulement ----------
revoke all on function public._decay(real, timestamptz, real), public._pet_json(uuid),
  public.get_state(), public.register(text, text), public.create_pair(), public.join_pair(text),
  public.choose_pet(text), public.feed(int), public.pet() from public, anon;
grant execute on function public.get_state(), public.register(text, text), public.create_pair(),
  public.join_pair(text), public.choose_pet(text), public.feed(int), public.pet() to authenticated;

-- ---------- Duel (identique à migrations/003_duel.sql) ----------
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

-- ---------- Boutique et nourriture achetée (identique à migrations/004_shop.sql) ----------

-- ---------- Catalogue (les prix ne viennent jamais du client) ----------
-- Noms, images et modèles 3D : js/catalog.js (même id ; tests/shop.test.mjs vérifie la correspondance)
create table if not exists public.shop_items (
  id           text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  species      text check (species in ('capybara', 'chat', 'chien')), -- null = pour tous
  kind         text not null check (kind in ('food', 'toy')),
  price        int  not null check (price > 0),
  need_lessons int  not null default 0 check (need_lessons >= 0),      -- leçons réussies pour l'ouvrir
  max_qty      int  not null default 1 check (max_qty >= 1),           -- 1 = objet unique
  sort         int  not null default 0
);
alter table public.shop_items enable row level security;
revoke all on public.shop_items from anon, authenticated;

insert into public.shop_items (id, species, kind, price, need_lessons, max_qty, sort) values
  ('croquettes',             null,       'food', 10,  0, 10, 0),
  ('capybara-pierres',       'capybara', 'toy',  30,  1, 1, 10),
  ('capybara-pasteque',      'capybara', 'toy',  50,  2, 1, 20),
  ('capybara-ballon-pagne',  'capybara', 'toy',  80,  4, 1, 30),
  ('capybara-bateau',        'capybara', 'toy', 300,  6, 1, 40),
  ('chat-balle-grelot',      'chat',     'toy',  30,  1, 1, 10),
  ('chat-poisson',           'chat',     'toy',  50,  2, 1, 20),
  ('chat-ressort',           'chat',     'toy',  80,  4, 1, 30),
  ('chat-tunnel',            'chat',     'toy', 300,  6, 1, 40),
  ('chien-baton',            'chien',    'toy',  30,  1, 1, 10),
  ('chien-mandarine',        'chien',    'toy',  50,  2, 1, 20),
  ('chien-ballon-pagne',     'chien',    'toy',  80,  4, 1, 30),
  ('chien-poulet',           'chien',    'toy', 300,  6, 1, 40)
on conflict (id) do update set species = excluded.species, kind = excluded.kind, price = excluded.price,
  need_lessons = excluded.need_lessons, max_qty = excluded.max_qty, sort = excluded.sort;

-- ---------- Ce que chacun possède ----------
create table if not exists public.inventory (
  user_id     uuid not null references public.profiles (user_id) on delete cascade,
  item_id     text not null references public.shop_items (id) on delete cascade,
  qty         int  not null default 0 check (qty >= 0),
  acquired_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
alter table public.inventory enable row level security;
revoke all on public.inventory from anon, authenticated;

-- Sac de départ pour les animaux déjà là (une seule fois : on ne touche pas à un stock existant)
insert into public.inventory (user_id, item_id, qty)
select owner_id, 'croquettes', 3 from public.pets
on conflict (user_id, item_id) do nothing;

-- Nouveaux types d'événements : achat et repas
alter table public.events drop constraint if exists events_kind_check;
alter table public.events add constraint events_kind_check check (kind in ('feed', 'pet', 'choose', 'join', 'buy', 'eat'));

-- ---------- Fonctions internes ----------
create or replace function public._lessons_passed(p_user uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.lesson_progress where user_id = p_user and passed_at is not null;
$$;

-- ---------- API ----------
-- Une bonne réponse : xp + pièces, plus de ventre (l'animal mange ce qu'on achète)
create or replace function public.feed(correct int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; n int := greatest(0, least(coalesce(correct, 0), 20)); earned_today int; gain int;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  -- anti-spam : une récompense toutes les 20 s
  if n > 0 and not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'feed' and created_at > now() - interval '20 seconds'
  ) then
    update public.pets set xp = xp + n where owner_id = me.user_id;
    -- pièces : 2 par bonne réponse, plafond 100 par jour
    select coalesce(sum(amount), 0)::int * 2 into earned_today from public.events
     where actor_id = me.user_id and kind = 'feed' and created_at > date_trunc('day', now());
    gain := greatest(0, least(2 * n, 100 - earned_today));
    update public.profiles set coins = coins + gain where user_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'feed', n);
  end if;
  return public.get_state();
end $$;

-- Acheter un objet : ouvert (leçons), pour mon espèce, pas au maximum, assez de pièces
create or replace function public.buy_item(p_item text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; it public.shop_items; sp text; have int; n int;
begin
  select * into me from public.profiles where user_id = auth.uid();
  select species into sp from public.pets where owner_id = me.user_id;
  if sp is null then raise exception 'pas encore d''animal'; end if;
  select * into it from public.shop_items where id = p_item;
  if not found or (it.species is not null and it.species <> sp) then raise exception 'objet introuvable'; end if;
  if public._lessons_passed(me.user_id) < it.need_lessons then raise exception 'objet pas encore débloqué'; end if;
  select coalesce((select qty from public.inventory where user_id = me.user_id and item_id = it.id), 0) into have;
  if have >= it.max_qty then raise exception 'tu en as déjà assez'; end if;
  -- Débit atomique : rien n'est acheté si le solde ne suffit pas
  update public.profiles set coins = coins - it.price where user_id = me.user_id and coins >= it.price;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'pas assez de pièces'; end if;
  insert into public.inventory as inv (user_id, item_id, qty) values (me.user_id, it.id, 1)
  on conflict (user_id, item_id) do update set qty = inv.qty + 1;
  insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'buy', it.price);
  return public.get_state();
end $$;

-- Donner une portion de croquettes : +25 ventre (refusé s'il n'a plus faim ou s'il n'y en a plus)
create or replace function public.eat() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; n int;
begin
  select * into me from public.profiles where user_id = auth.uid();
  select public._decay(hunger, hunger_at, 2) into h from public.pets where owner_id = me.user_id;
  if h is null then raise exception 'pas encore d''animal'; end if;
  if h >= 90 then raise exception 'il n''a plus faim'; end if;
  update public.inventory set qty = qty - 1 where user_id = me.user_id and item_id = 'croquettes' and qty > 0;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'plus de croquettes'; end if;
  update public.pets set hunger = least(100, h + 25), hunger_at = now() where owner_id = me.user_id;
  insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'eat', 25);
  return public.get_state();
end $$;

-- Choisir l'animal de l'autre : il arrive avec son petit sac de croquettes
create or replace function public.choose_pet(p_species text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner_id uuid;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if me.pair_id is null then raise exception 'pas encore relié'; end if;
  select user_id into partner_id from public.profiles where pair_id = me.pair_id and user_id <> me.user_id;
  if partner_id is null then raise exception 'pas encore relié'; end if;
  if exists (select 1 from public.pets where owner_id = partner_id) then raise exception 'déjà choisi'; end if;

  insert into public.pets (owner_id, species) values (partner_id, p_species);
  insert into public.inventory (user_id, item_id, qty) values (partner_id, 'croquettes', 3)
  on conflict (user_id, item_id) do nothing;
  insert into public.events (pair_id, actor_id, kind, species) values (me.pair_id, me.user_id, 'choose', p_species);
  return public.get_state();
end $$;

-- get_state : identique à 003 + inventaire, catalogue de mon espèce, leçons réussies, jouets de l'autre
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
    'partner_toys', case when partner.user_id is null then '[]'::json else (
      select coalesce(json_agg(i.item_id order by i.acquired_at), '[]'::json)
        from public.inventory i join public.shop_items s on s.id = i.item_id
       where i.user_id = partner.user_id and i.qty > 0 and s.kind = 'toy'
    ) end,
    'shop', case when sp is null then '[]'::json else (
      select coalesce(json_agg(json_build_object('id', id, 'kind', kind, 'price', price,
               'need_lessons', need_lessons, 'max_qty', max_qty) order by sort, id), '[]'::json)
        from public.shop_items where species is null or species = sp
    ) end
  );
end $$;

-- ---------- Droits ----------
revoke all on function public._lessons_passed(uuid), public.buy_item(text), public.eat() from public, anon;
grant execute on function public.buy_item(text), public.eat() to authenticated;
-- Fonction interne : Supabase accorde EXECUTE à authenticated par défaut, on le retire
revoke all on function public._lessons_passed(uuid) from authenticated;

-- ---------- Déco des lieux de vie (identique à migrations/005_deco.sql) ----------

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

-- ---------- Déplacer sa déco (006_layout.sql, zone agrandie par 026_deco_lieux.sql) ----------

alter table public.inventory add column if not exists pos_x real;
alter table public.inventory add column if not exists pos_z real;
alter table public.inventory add column if not exists rot real;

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


-- ---------- Baisse des jauges (identique à migrations/007_decay.sql, sans le figeage) ----------

-- 2. Les taux
create or replace function public._hunger_per_hour() returns real
language sql immutable as $$ select 12::real $$;

create or replace function public._love_per_hour() returns real
language sql immutable as $$ select 20::real $$;

-- Malade = ventre ou amour sous 20 depuis plus de 10 h (017 ; avant : 6 h)
create or replace function public._sick_after() returns interval
language sql immutable as $$ select interval '10 hours' $$;
revoke all on function public._sick_after() from public, anon, authenticated;

-- 3. État calculé d'un animal (identique à schema.sql, avec les taux ci-dessus)
create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  return json_build_object(
    'species', p.species,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    -- malade = ventre OU amour sous 20 depuis plus de 6 h (calculé, sans tâche planifiée)
    'sick', (
      p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / hr * 3600) + interval '6 hours' < now()
      or p.love_at + make_interval(secs => greatest(0, p.love - 20) / lr * 3600) + interval '6 hours' < now()
    )
  );
end $$;

-- 4. Caresse : +4 amour (+2 si ventre < 30), une toutes les 4 s
create or replace function public.pet() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'pet' and created_at > now() - interval '4 seconds'
  ) then
    select public._decay(hunger, hunger_at, public._hunger_per_hour()) into h from public.pets where owner_id = me.user_id;
    update public.pets
       set love = least(100, public._decay(love, love_at, public._love_per_hour()) + case when h < 30 then 2 else 4 end),
           love_at = now()
     where owner_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'pet', 1);
  end if;
  return public.get_state();
end $$;

-- 5. Une portion : +25 ventre (identique à 004, avec le taux ci-dessus)
create or replace function public.eat() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; n int;
begin
  select * into me from public.profiles where user_id = auth.uid();
  select public._decay(hunger, hunger_at, public._hunger_per_hour()) into h from public.pets where owner_id = me.user_id;
  if h is null then raise exception 'pas encore d''animal'; end if;
  if h >= 90 then raise exception 'il n''a plus faim'; end if;
  update public.inventory set qty = qty - 1 where user_id = me.user_id and item_id = 'croquettes' and qty > 0;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'plus de croquettes'; end if;
  update public.pets set hunger = least(100, h + 25), hunger_at = now() where owner_id = me.user_id;
  insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'eat', 25);
  return public.get_state();
end $$;

-- Fonctions internes : pas d'accès direct (Supabase donne EXECUTE à authenticated par défaut)
revoke all on function public._hunger_per_hour(), public._love_per_hour() from public, anon, authenticated;

-- ---------- Bonus du tir à la corde (identique à migrations/008_duel_rewards.sql) ----------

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

-- ---------- Nom de l'animal (identique à migrations/009_pet_name.sql) ----------

alter table public.pets add column if not exists name text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pets_name_check') then
    alter table public.pets add constraint pets_name_check
      check (name is null or (char_length(name) between 1 and 20 and name !~ '[[:cntrl:]]'));
  end if;
end $$;

-- Nommer (ou renommer) SON animal
create or replace function public.name_pet(p_name text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare n text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'); k int;
begin
  if char_length(n) < 1 or char_length(n) > 20 or n ~ '[[:cntrl:]]' then
    raise exception 'nom invalide';
  end if;
  update public.pets set name = n where owner_id = auth.uid();
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'pas encore d''animal'; end if;
  return public.get_state();
end $$;

revoke all on function public.name_pet(text) from public, anon;
grant execute on function public.name_pet(text) to authenticated;

-- État calculé d'un animal (identique à 007, avec son nom)
create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  return json_build_object(
    'species', p.species,
    'name',    p.name,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    -- malade = ventre OU amour sous 20 depuis plus de 6 h (calculé, sans tâche planifiée)
    'sick', (
      p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / hr * 3600) + public._sick_after() < now()
      or p.love_at + make_interval(secs => greatest(0, p.love - 20) / lr * 3600) + public._sick_after() < now()
    )
  );
end $$;

revoke all on function public._pet_json(uuid) from public, anon, authenticated;

-- ============================================================
--  Farces et gentillesses (migrations 010 et 027), depuis Espionner
--
--  Le but reste d'apprendre : on agit, on se protège et on répare grâce aux leçons.
--  - Jetons d'action : +1 par leçon réussie (8/10 ou plus, révisions comprises), au plus 1 par
--    leçon toutes les 12 h (sinon refaire 3 fois la leçon 1 remplirait la réserve), réserve de 3.
--    Les jetons ne sont plus dépensés pour les farces.
--  - Bouclier : une leçon réussie (qui a rapporté un jeton) dans les dernières 24 h protège de la
--    prochaine farce ; consommé quand il en bloque une, et l'auteur le voit.
--  - « Mettre le bazar » coûte 15, 25 ou 35 pièces selon le niveau, même si le bouclier bloque.
--    Une déco de l'autre est renversée si possible. Tant que c'est le bazar, ses
--    caresses donnent moitié moins d'amour (il boude). Au plus un bazar ouvert par personne
--    (index unique partiel) ; il disparaît tout seul après 48 h (règlement paresseux, sans cron).
--    Réparé par un mini-quiz (validé côté client, comme le duel) ou au même prix que le lancement.
--  - « Offrir à manger » : 10 pièces du donneur → 1 portion chez l'autre (réserve plafonnée), 3 par jour.
--  - « Mot doux » : une phrase dans la langue que l'autre apprend + son sens. L'autre la traduit,
--    puis découvre le sens voulu (caché jusque-là) ; 5 pièces pour l'effort, juste ou pas, une
--    fois par jour. L'auteur voit la traduction.
-- ============================================================

-- ---------- Jetons, bouclier ----------
alter table public.profiles add column if not exists action_tokens int not null default 0;
alter table public.profiles add column if not exists shield_at timestamptz; -- null : pas de bouclier
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_action_tokens_check') then
    alter table public.profiles add constraint profiles_action_tokens_check check (action_tokens between 0 and 3);
  end if;
end $$;
-- passed_at garde la PREMIÈRE réussite ; last_pass_at, la dernière qui a rapporté un jeton
alter table public.lesson_progress add column if not exists last_pass_at timestamptz;

-- ---------- Tables ----------
create table if not exists public.pranks (
  id          uuid primary key default gen_random_uuid(),
  pair_id     uuid not null references public.pairs (id) on delete cascade,
  from_id     uuid not null references public.profiles (user_id) on delete cascade,
  to_id       uuid not null references public.profiles (user_id) on delete cascade,
  kind        text not null check (kind in ('mess')),
  item        text,                       -- la déco renversée, si disponible
  level       integer not null default 1 check (level between 1 and 3),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  resolution  text check (resolution in ('shield', 'quiz', 'coins', 'expired')),
  seen_to     boolean not null default false, -- la victime a vu la nouvelle
  seen_from   boolean not null default false  -- l'auteur a vu la fin (bloqué, réparé, disparu)
);
create unique index if not exists pranks_one_open on public.pranks (to_id) where resolved_at is null;

create table if not exists public.gifts (
  id         bigint generated always as identity primary key,
  pair_id    uuid not null references public.pairs (id) on delete cascade,
  from_id    uuid not null references public.profiles (user_id) on delete cascade,
  to_id      uuid not null references public.profiles (user_id) on delete cascade,
  item       text not null,
  qty        int not null check (qty > 0),
  created_at timestamptz not null default now(),
  seen       boolean not null default false
);
create index if not exists gifts_from_day on public.gifts (from_id, created_at);

-- Texte d'une lettre : 1 à 200 caractères, retours à la ligne permis, pas d'autre caractère de contrôle
create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  pair_id     uuid not null references public.pairs (id) on delete cascade,
  from_id     uuid not null references public.profiles (user_id) on delete cascade,
  to_id       uuid not null references public.profiles (user_id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 200 and body !~ '[\x01-\x09\x0b-\x1f\x7f]'),
  meaning     text not null check (char_length(meaning) between 1 and 200 and meaning !~ '[\x01-\x09\x0b-\x1f\x7f]'),
  created_at  timestamptz not null default now(),
  opened_at   timestamptz,
  answer      text check (answer is null or (char_length(answer) between 1 and 200 and answer !~ '[\x01-\x09\x0b-\x1f\x7f]')),
  answered_at timestamptz,
  rewarded    boolean not null default false
);
create index if not exists notes_to on public.notes (to_id, created_at desc);

alter table public.pranks enable row level security;
alter table public.gifts enable row level security;
alter table public.notes enable row level security;
revoke all on public.pranks, public.gifts, public.notes from anon, authenticated;

-- ---------- Fonctions internes ----------
-- Nettoie un texte de lettre (espaces, retours à la ligne) ou refuse
create or replace function public._note_text(p text) returns text
language plpgsql immutable set search_path = public as $$
declare t text := regexp_replace(coalesce(p, ''), '\r\n?', E'\n', 'g');
begin
  t := regexp_replace(t, '[ \t]+', ' ', 'g');
  t := regexp_replace(t, E' ?\n ?', E'\n', 'g');
  t := regexp_replace(t, E'\n{3,}', E'\n\n', 'g');
  t := btrim(t, E' \n');
  if char_length(t) < 1 or char_length(t) > 200 or t ~ '[\x01-\x09\x0b-\x1f\x7f]' then
    raise exception 'texte invalide';
  end if;
  return t;
end $$;

-- Le bazar disparaît tout seul après 48 h (appelé par get_state, pet et les RPC de farce)
create or replace function public._expire_pranks(p_pair uuid) returns void
language sql volatile security definer set search_path = public as $$
  update public.pranks set resolved_at = created_at + interval '48 hours', resolution = 'expired'
   where pair_id = p_pair and resolved_at is null and created_at <= now() - interval '48 hours';
$$;

-- Le partenaire de me (qui doit être relié, l'autre doit avoir son animal), ligne verrouillée
create or replace function public._partner_of(me public.profiles) returns public.profiles
language plpgsql volatile security definer set search_path = public as $$
declare partner public.profiles;
begin
  if me.user_id is null or me.pair_id is null then raise exception 'pas encore de paire'; end if;
  select * into partner from public.profiles where pair_id = me.pair_id and user_id <> me.user_id for update;
  if not found then raise exception 'pas encore de paire'; end if;
  if not exists (select 1 from public.pets where owner_id = partner.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  return partner;
end $$;

-- ---------- Leçons : jetons et bouclier ----------
create or replace function public.complete_lesson(p_lesson text, p_good int, p_total int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  n int := greatest(1, least(coalesce(p_total, 10), 20));
  g int := greatest(0, least(coalesce(p_good, 0), n));
  score smallint := round(10.0 * g / n);
  k int;
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'pas de profil'; end if;
  insert into public.lesson_progress as lp (user_id, lesson_id, best, passed_at)
  values (auth.uid(), p_lesson, score, case when score >= 8 then now() end)
  on conflict (user_id, lesson_id) do update
    set best = greatest(lp.best, excluded.best),
        passed_at = coalesce(lp.passed_at, excluded.passed_at),
        updated_at = now();
  if score >= 8 then
    -- au plus un jeton (et un bouclier) par leçon toutes les 12 h
    update public.lesson_progress set last_pass_at = now()
     where user_id = auth.uid() and lesson_id = p_lesson
       and (last_pass_at is null or last_pass_at <= now() - interval '12 hours');
    get diagnostics k = row_count;
    if k = 1 then
      update public.profiles set action_tokens = least(3, action_tokens + 1), shield_at = now()
       where user_id = auth.uid();
    end if;
  end if;
  return public.get_progress();
end $$;

-- ---------- Farce : mettre le bazar ----------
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

-- ---------- Gentillesse : offrir à manger ----------
create or replace function public.gift_food() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; cap int; have int; k int;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
  if (select count(*) from public.gifts where from_id = me.user_id and created_at > date_trunc('day', now())) >= 3 then
    raise exception 'trois cadeaux par jour';
  end if;
  select max_qty into cap from public.shop_items where id = 'croquettes';
  select coalesce(max(qty), 0) into have from public.inventory where user_id = partner.user_id and item_id = 'croquettes';
  if have >= cap then raise exception 'sa réserve est pleine'; end if;
  update public.profiles set coins = coins - 10 where user_id = me.user_id and coins >= 10;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'pas assez de pièces'; end if;
  insert into public.inventory (user_id, item_id, qty) values (partner.user_id, 'croquettes', 1)
  on conflict (user_id, item_id) do update set qty = public.inventory.qty + 1;
  insert into public.gifts (pair_id, from_id, to_id, item, qty) values (me.pair_id, me.user_id, partner.user_id, 'croquettes', 1);
  return public.get_state();
end $$;

-- ---------- Gentillesse : mot doux ----------
create or replace function public.send_note(p_body text, p_meaning text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; b text := public._note_text(p_body); m text := public._note_text(p_meaning);
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
  if (select count(*) from public.notes where from_id = me.user_id and answered_at is null) >= 3 then
    raise exception 'attends qu''il réponde à tes lettres';
  end if;
  if exists (select 1 from public.notes where from_id = me.user_id and created_at > now() - interval '30 seconds') then
    raise exception 'une lettre à la fois';
  end if;
  insert into public.notes (pair_id, from_id, to_id, body, meaning) values (me.pair_id, me.user_id, partner.user_id, b, m);
  return public.get_state();
end $$;

-- Ouvrir l'enveloppe (une fois : l'animation d'ouverture ne se rejoue pas)
create or replace function public.open_note(p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.notes set opened_at = coalesce(opened_at, now()) where id = p_id and to_id = auth.uid();
  return public.get_state();
end $$;

-- Répondre : sa traduction. Le sens voulu devient visible ; 5 pièces une fois par jour
create or replace function public.answer_note(p_id uuid, p_answer text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare a text := public._note_text(p_answer); k int; paid boolean;
begin
  paid := exists (select 1 from public.notes where to_id = auth.uid() and rewarded and answered_at > date_trunc('day', now()));
  update public.notes
     set answer = a, answered_at = now(), opened_at = coalesce(opened_at, now()), rewarded = not paid
   where id = p_id and to_id = auth.uid() and answered_at is null;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'lettre introuvable'; end if;
  if not paid then update public.profiles set coins = coins + 5 where user_id = auth.uid(); end if;
  return public.get_state();
end $$;

-- Les nouvelles ont été vues (feuille « Pendant ton absence » refermée)
create or replace function public.mark_seen() returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.pranks set seen_to = true where to_id = auth.uid() and not seen_to;
  update public.pranks set seen_from = true where from_id = auth.uid() and resolved_at is not null and not seen_from;
  update public.gifts set seen = true where to_id = auth.uid() and not seen;
  return public.get_state();
end $$;

-- ---------- Caresse : moitié moins d'amour tant que c'est le bazar (identique à 007 sinon) ----------
create or replace function public.pet() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; sulk boolean;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'pet' and created_at > now() - interval '4 seconds'
  ) then
    sulk := exists (select 1 from public.pranks where to_id = me.user_id and resolved_at is null
                     and created_at > now() - interval '48 hours');
    select public._decay(hunger, hunger_at, public._hunger_per_hour()) into h from public.pets where owner_id = me.user_id;
    update public.pets
       set love = least(100, public._decay(love, love_at, public._love_per_hour())
                  + (case when h < 30 then 2 else 4 end) * (case when sulk then 0.5 else 1 end)),
           love_at = now()
     where owner_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'pet', 1);
  end if;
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

-- get_state : identique à 006, plus « social » (et l'expiration paresseuse du bazar)
create or replace function public.get_state() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; pr public.pairs; last_duel uuid; sp text;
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
    ) end,
    'social', case when partner.user_id is null then null else public._social_json(me.user_id, partner.user_id) end
  );
end $$;

-- ---------- Droits ----------
revoke all on function public.prank_mess(integer), public.repair_mess(text, uuid), public.gift_food(),
  public.send_note(text, text), public.open_note(uuid), public.answer_note(uuid, text), public.mark_seen()
  from public, anon;
grant execute on function public.prank_mess(integer), public.repair_mess(text, uuid), public.gift_food(),
  public.send_note(text, text), public.open_note(uuid), public.answer_note(uuid, text), public.mark_seen()
  to authenticated;
-- Fonctions internes : appelées seulement par les RPC (Supabase accorde EXECUTE par défaut)
revoke all on function public._note_text(text), public._expire_pranks(uuid), public._partner_of(public.profiles),
  public._mess_price(integer), public._social_json(uuid, uuid) from public, anon, authenticated;

-- ============================================================
--  Notifications (identique à migrations/012_push.sql) (Web Push), étape 1 : l'abonnement de chaque appareil.
--  Additif et relançable. L'envoi est fait par l'Edge Function `notify` (supabase/functions/notify),
--  qui lit cette table avec la clé secrète (jamais exposée au navigateur).
-- ============================================================
create table if not exists public.push_subscriptions (
  endpoint   text primary key check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  user_id    uuid not null references public.profiles (user_id) on delete cascade,
  p256dh     text not null check (char_length(p256dh) between 1 and 200),
  auth       text not null check (char_length(auth) between 1 and 100),
  lang       text not null default 'fr' check (lang in ('fr', 'es')),
  tz         text not null default 'Europe/Brussels' check (char_length(tz) between 1 and 64),
  updated_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to service_role;

-- Enregistre (ou rafraîchit) l'abonnement de cet appareil. Un endpoint appartient à un seul compte :
-- s'il change de compte sur le même téléphone, il passe au nouveau. Au plus 5 appareils par personne.
create or replace function public.save_push(p_endpoint text, p_p256dh text, p_auth text, p_lang text, p_tz text)
returns void language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null or not exists (select 1 from public.profiles where user_id = me) then raise exception 'pas connecté'; end if;
  if p_tz is null or not exists (select 1 from pg_timezone_names where name = p_tz) then p_tz := 'Europe/Brussels'; end if;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth, lang, tz, updated_at)
  values (p_endpoint, me, p_p256dh, p_auth, coalesce(nullif(p_lang, ''), 'fr'), p_tz, now())
  on conflict (endpoint) do update
    set user_id = me, p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang, tz = excluded.tz, updated_at = now();
  delete from public.push_subscriptions
   where user_id = me and endpoint not in (
     select endpoint from public.push_subscriptions where user_id = me order by updated_at desc limit 5);
end $$;

create or replace function public.delete_push(p_endpoint text)
returns void language sql volatile security definer set search_path = public as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
$$;

revoke all on function public.save_push(text, text, text, text, text), public.delete_push(text) from public, anon;
grant execute on function public.save_push(text, text, text, text, text), public.delete_push(text) to authenticated;

-- ============================================================
--  Urgences (identique à migrations/013_urgences.sql) (docs/superpowers/specs/2026-12-18-urgences-design.md)
--  Au plus une urgence par jour et par animal (environ 2 jours sur 3), à une heure tirée entre 8 h et 21 h
--  à l'heure de son propriétaire. Créée paresseusement par get_state (sans cron), comme les farces.
--  3 h pour agir ; vue tard : au moins 30 min. Sauvée : +10 amour. Ratée : -5 si jamais vue, -25 si vue.
--  Relançable. À appliquer après 012.
-- ============================================================

-- Le fuseau de chacun (l'heure de l'urgence est celle du propriétaire de l'animal)
alter table public.profiles add column if not exists tz text not null default 'Europe/Brussels'
  check (char_length(tz) between 1 and 64);

create table if not exists public.pet_events (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles (user_id) on delete cascade,
  kind        text not null check (kind in ('rain', 'croc', 'river_toy', 'curtain', 'yarn', 'sofa_toy',
                                            'wasps', 'escape', 'buried_toy')),
  day         date not null,                -- date locale du propriétaire
  started_at  timestamptz not null,
  deadline    timestamptz not null,
  seen_at     timestamptz,                  -- le propriétaire l'a reçue dans get_state
  resolved_at timestamptz,
  outcome     text check (outcome in ('saved', 'missed')),
  penalty     smallint not null default 0,
  seen_news   boolean not null default false, -- ratée : vue dans « Pendant ton absence »
  unique (owner_id, day)
);
alter table public.pet_events enable row level security;
revoke all on public.pet_events from anon, authenticated;

-- ---------- Réglages ----------
create or replace function public._event_chance() returns real
language sql immutable as $$ select 0.67::real $$;

-- Hasard à graine : le même pour un propriétaire, un jour et un usage, quel que soit celui qui lit
create or replace function public._event_rand(p_owner uuid, p_day date, p_salt text) returns double precision
language sql immutable as $$
  select (abs(hashtext(p_owner::text || p_day::text || p_salt)::bigint) % 1000000) / 1000000.0
$$;

-- L'heure de l'urgence du jour : entre 8 h et 21 h, heure locale
create or replace function public._event_slot(p_owner uuid, p_day date, p_tz text) returns timestamptz
language sql stable as $$
  select (p_day::timestamp + time '08:00'
          + make_interval(mins => floor(public._event_rand(p_owner, p_day, 'slot') * 780)::int)) at time zone p_tz
$$;

-- Les urgences possibles pour une espèce. Seules celles déjà mises en scène dans l'app sont proposées :
-- aucune pour l'instant (sinon l'urgence serait vue sans pouvoir être réglée : -25). Une migration
-- suivante redéfinit cette fonction quand une urgence est prête (014 : l'averse du capybara…).
create or replace function public._event_kinds(p_species text, p_has_toy boolean, p_lessons int) returns text[]
language sql immutable as $$ select array[]::text[] $$;

-- Crée l'urgence du jour si son heure est passée (rien si déjà créée, jour sans, ou animal arrivé après)
create or replace function public._spawn_event(p_owner uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare tz text; sp text; born timestamptz; today date; slot timestamptz; kinds text[]; toy boolean;
begin
  select pr.tz, p.species, p.born_at into tz, sp, born
    from public.profiles pr join public.pets p on p.owner_id = pr.user_id where pr.user_id = p_owner;
  if not found then return; end if;
  today := (now() at time zone tz)::date;
  if exists (select 1 from public.pet_events where owner_id = p_owner and day = today) then return; end if;
  if public._event_rand(p_owner, today, 'day') >= public._event_chance() then return; end if;
  slot := public._event_slot(p_owner, today, tz);
  if now() < slot or born > slot then return; end if;
  toy := exists (select 1 from public.inventory i join public.shop_items s on s.id = i.item_id
                  where i.user_id = p_owner and i.qty > 0 and s.kind = 'toy');
  kinds := public._event_kinds(sp, toy, public._lessons_passed(p_owner));
  if coalesce(array_length(kinds, 1), 0) = 0 then return; end if;
  insert into public.pet_events (owner_id, kind, day, started_at, deadline)
  values (p_owner, kinds[1 + floor(public._event_rand(p_owner, today, 'kind') * array_length(kinds, 1))::int],
          today, slot, slot + interval '3 hours')
  on conflict (owner_id, day) do nothing;
end $$;

-- Règle les urgences dont le temps est écoulé : -5 si jamais vue, -25 si vue (une seule fois, même en concurrence)
create or replace function public._settle_events(p_owner uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  with m as (
    update public.pet_events
       set resolved_at = now(), outcome = 'missed', penalty = case when seen_at is null then 5 else 25 end
     where owner_id = p_owner and resolved_at is null and deadline < now()
    returning penalty
  )
  update public.pets
     set love = greatest(0, public._decay(love, love_at, public._love_per_hour()) - (select sum(penalty) from m)),
         love_at = now()
   where owner_id = p_owner and exists (select 1 from m);
end $$;

-- ---------- API ----------
-- Le fuseau de l'appareil (envoyé à chaque ouverture)
create or replace function public.set_tz(p_tz text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_tz is null or not exists (select 1 from pg_timezone_names where name = p_tz) then return; end if;
  update public.profiles set tz = p_tz where user_id = auth.uid() and tz <> p_tz;
end $$;

-- Urgence réglée (geste, adresse ou exercice validés par l'app) : +10 amour, une seule fois
create or replace function public.resolve_event(p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare k uuid;
begin
  update public.pet_events set resolved_at = now(), outcome = 'saved'
   where id = p_id and owner_id = auth.uid() and resolved_at is null and now() <= deadline
  returning id into k;
  if k is not null then
    update public.pets
       set love = least(100, public._decay(love, love_at, public._love_per_hour()) + 10), love_at = now()
     where owner_id = auth.uid();
  elsif not exists (select 1 from public.pet_events where id = p_id and owner_id = auth.uid() and outcome = 'saved') then
    raise exception 'urgence terminée';
  end if;
  return public.get_state();
end $$;

-- Nouvelles vues : en plus des farces et cadeaux (010), les urgences ratées
create or replace function public.mark_seen() returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.pranks set seen_to = true where to_id = auth.uid() and not seen_to;
  update public.pranks set seen_from = true where from_id = auth.uid() and resolved_at is not null and not seen_from;
  update public.gifts set seen = true where to_id = auth.uid() and not seen;
  update public.pet_events set seen_news = true where owner_id = auth.uid() and outcome = 'missed' and not seen_news;
  return public.get_state();
end $$;

-- ---------- Ce que voit chacun (010 + urgences) ----------
create or replace function public.get_state() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; pr public.pairs; last_duel uuid; sp text;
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
  select species into sp from public.pets where owner_id = me.user_id;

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

-- ---------- Droits ----------
revoke all on function public.set_tz(text), public.resolve_event(uuid) from public, anon;
grant execute on function public.set_tz(text), public.resolve_event(uuid) to authenticated;
-- Fonctions internes : appelées seulement par les RPC (Supabase accorde EXECUTE par défaut)
revoke all on function public._event_chance(), public._event_rand(uuid, date, text), public._event_slot(uuid, date, text),
  public._event_kinds(text, boolean, int), public._spawn_event(uuid), public._settle_events(uuid)
  from public, anon, authenticated;

-- ============================================================
--  L'averse (identique à migrations/014_urgence_averse.sql) (capybara) est mise en scène dans l'app : elle peut être tirée.
--  Redéfinit _event_kinds (013). Relançable. À appliquer après 013, une fois l'app à jour en ligne.
-- ============================================================
create or replace function public._event_kinds(p_species text, p_has_toy boolean, p_lessons int) returns text[]
language sql immutable as $$
  select case p_species
    when 'capybara' then array['rain']
    else array[]::text[] end
$$;
revoke all on function public._event_kinds(text, boolean, int) from public, anon, authenticated;

-- ============================================================
--  Le rideau (identique à migrations/015_urgence_rideau.sql) : le chat coincé en haut du rideau est mis en scène dans l'app : il peut être tiré.
--  Redéfinit _event_kinds (013, 014). Relançable. À appliquer une fois l'app à jour en ligne.
-- ============================================================
create or replace function public._event_kinds(p_species text, p_has_toy boolean, p_lessons int) returns text[]
language sql immutable as $$
  select case p_species
    when 'capybara' then array['rain']
    when 'chat'     then array['curtain']
    else array[]::text[] end
$$;
revoke all on function public._event_kinds(text, boolean, int) from public, anon, authenticated;

-- ============================================================
--  Les guêpes (identique à migrations/016_urgence_guepes.sql) : les guêpes autour du chien sont mises en scène dans l'app : elles peuvent être tirées.
--  Redéfinit _event_kinds (013 à 015) : une urgence par espèce. Relançable.
--  À appliquer une fois l'app à jour en ligne.
-- ============================================================
create or replace function public._event_kinds(p_species text, p_has_toy boolean, p_lessons int) returns text[]
language sql immutable as $$
  select case p_species
    when 'capybara' then array['rain']
    when 'chat'     then array['curtain']
    when 'chien'    then array['wasps']
    else array[]::text[] end
$$;
revoke all on function public._event_kinds(text, boolean, int) from public, anon, authenticated;

-- ============================================================
--  Les rappels (identique à migrations/018_push_reminders.sql)
--  018 : notifications, étape 3 : l'animal (et l'autre) donnent envie de revenir.
--  Toutes les 15 min, pg_cron appelle l'Edge Function `notify` (`{ kind: "tick" }`, voir
--  supabase/cron/notify_tick.sql), qui appelle claim_pushes() avec la clé secrète puis envoie.
--  claim_pushes choisit AU PLUS UNE notification par personne et par passage, et la note dans push_log.
--  Additif et relançable. À appliquer après 017.
--
--  Ordre de priorité :
--    urgent (urgence du jour en cours) > sick > note (lettre pas ouverte) > prank (bazar chez moi)
--    > hungry (ventre < 35) > lonely (amour < 35) > gift (l'autre a offert à manger)
--    > partner_lesson (l'autre vient de réussir une leçon) > lesson (18 h – 21 h, pas de leçon aujourd'hui)
--  Règles (heure locale du destinataire, profiles.tz) :
--    - rien de 22 h à 8 h, rien si l'app a été ouverte il y a moins de 30 min (profiles.active_at) ;
--    - hors urgence : 3 par jour au plus et 2 h entre deux ;
--    - chaque chose une seule fois : (user_id, kind, ref) unique. ref = id de l'urgence / lettre / farce /
--      cadeau, date du jour pour la leçon, et pour la faim / l'amour / malade l'heure du dernier repas ou
--      de la dernière caresse (un nouvel « épisode » après qu'on s'en est occupé).
--  Les urgences du jour sont créées et réglées ici aussi : elles arrivent même app fermée.
-- ============================================================

-- Dernière activité dans l'app (mise à jour par set_tz, appelé à l'ouverture, au retour au premier plan
-- et toutes les 5 min)
alter table public.profiles add column if not exists active_at timestamptz;

create or replace function public.set_tz(p_tz text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_tz is not null and exists (select 1 from pg_timezone_names where name = p_tz) then
    update public.profiles set tz = p_tz, active_at = now() where user_id = auth.uid();
  else
    update public.profiles set active_at = now() where user_id = auth.uid();
  end if;
end $$;
revoke all on function public.set_tz(text) from public, anon;
grant execute on function public.set_tz(text) to authenticated;

create table if not exists public.push_log (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  kind    text not null check (kind in ('urgent', 'sick', 'note', 'prank', 'hungry', 'lonely', 'gift',
                                        'partner_lesson', 'lesson')),
  ref     text not null default '',
  sent_at timestamptz not null default now(),
  primary key (user_id, kind, ref)
);
create index if not exists push_log_user_sent on public.push_log (user_id, sent_at desc);
alter table public.push_log enable row level security;
revoke all on public.push_log from anon, authenticated;

-- Les notifications à envoyer maintenant : [{ user_id, kind, pet, species, partner, event }]
-- Réservée à la clé secrète (Edge Function). p_now : pour les tests.
create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events;
  lt timestamp; today date; hunger real; love real; sick boolean;
  k text; r text; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select * into pet from public.pets where owner_id = u.user_id;
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_event(u.user_id);

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    continue when extract(hour from lt) < 8 or extract(hour from lt) >= 22;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence : 3 par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind <> 'urgent'
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= 3
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind <> 'urgent'
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);
      sick := pet.hunger_at + make_interval(secs => greatest(0, pet.hunger - 20) / hr * 3600) + public._sick_after() < p_now
           or pet.love_at + make_interval(secs => greatest(0, pet.love - 20) / lr * 3600) + public._sick_after() < p_now;

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   case when sick then greatest(pet.hunger_at, pet.love_at)::text end),
          (2, 'note',   (select n.id::text from public.notes n where n.to_id = u.user_id and n.opened_at is null
                          order by n.created_at desc limit 1)),
          (3, 'prank',  (select x.id::text from public.pranks x where x.to_id = u.user_id and x.resolved_at is null
                          and not x.seen_to limit 1)),
          (4, 'hungry', case when hunger < 35 then pet.hunger_at::text end),
          (5, 'lonely', case when love < 35 then pet.love_at::text end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end);
  end loop;
  return array_to_json(out);
end $$;

revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;
grant select, insert, delete on public.push_log to service_role;

-- ============================================================
--  Prix et balle du capybara (identique à migrations/019_prix_balle.sql)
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

-- 026 : objets des lieux de vie. Ajout au catalogue uniquement, sans attribution automatique.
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

-- ============================================================
--  Mode solo et se délier (identique à migrations/020_solo.sql)
-- ============================================================
-- 1. Le journal ne dépend plus du lien : un compte seul peut gagner des pièces, caresser, acheter, manger ;
--    et une paire supprimée n'efface plus le journal qui sert au plafond de pièces et à l'anti-spam.
alter table public.events alter column pair_id drop not null;
alter table public.events drop constraint if exists events_pair_id_fkey;
alter table public.events add constraint events_pair_id_fkey
  foreign key (pair_id) references public.pairs (id) on delete set null;

-- 2. Chacun choisit son propre animal (seul ou lié) ; il arrive avec son petit sac de croquettes
create or replace function public.choose_pet(p_species text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if exists (select 1 from public.pets where owner_id = me.user_id) then raise exception 'déjà choisi'; end if;

  insert into public.pets (owner_id, species) values (me.user_id, p_species);
  insert into public.inventory (user_id, item_id, qty) values (me.user_id, 'croquettes', 3)
  on conflict (user_id, item_id) do nothing;
  insert into public.events (pair_id, actor_id, kind, species) values (me.pair_id, me.user_id, 'choose', p_species);
  return public.get_state();
end $$;

-- 3. Se délier : la paire est dissoute, les deux redeviennent seuls. Chacun garde animal, pièces, leçons, objets.
--    Duels, farces, cadeaux, lettres partent avec la paire (cascade) ; le journal reste (set null).
create or replace function public.leave_pair() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; d public.duels;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found or me.pair_id is null then raise exception 'pas encore relié'; end if;

  perform public._settle_duels(me.pair_id);                 -- un duel fini mais pas réglé verse son pot
  for d in select * from public.duels where pair_id = me.pair_id and status = 'live' for update loop
    update public.profiles set coins = coins + d.stake where user_id in (d.challenger_id, d.opponent_id);
  end loop;                                                  -- un duel en cours rend sa mise à chacun

  update public.profiles set pair_id = null, slot = null where pair_id = me.pair_id;
  delete from public.pairs where id = me.pair_id;
  return public.get_state();
end $$;

revoke all on function public.leave_pair() from public, anon;
grant execute on function public.leave_pair() to authenticated;

-- ============================================================
--  021 (identique à migrations/021_revisions_payees.sql) : plus de plafond de pièces par jour,
--  20 pièces au plus par leçon ou révision, jauges verrouillables (pets.gauges_locked).
-- ============================================================

-- 1. Une session notée (leçon ou révision) : +1 xp et +2 pièces par bonne réponse sur 10, donc 20 pièces au plus.
--    Plus de plafond de 100 pièces par jour. L'anti-spam reste : une récompense toutes les 20 s.
create or replace function public.feed(correct int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; n int := greatest(0, least(coalesce(correct, 0), 10));
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if n > 0 and not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'feed' and created_at > now() - interval '20 seconds'
  ) then
    update public.pets set xp = xp + n where owner_id = me.user_id;
    update public.profiles set coins = coins + 2 * n where user_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'feed', n);
  end if;
  return public.get_state();
end $$;

-- 2. Jauges verrouillées : ventre et amour restent à 100 quoi qu'il arrive (caresse, repas, urgence ratée…).
--    Les dates sont repoussées très loin : _decay renvoie 100 (borné), jamais « malade », pas de rappel faim / amour.
--    Déverrouiller (gauges_locked = false) repart de 100 maintenant.
alter table public.pets add column if not exists gauges_locked boolean not null default false;

create or replace function public._pets_lock() returns trigger
language plpgsql as $$
begin
  if new.gauges_locked then
    new.hunger := 100; new.love := 100;
    new.hunger_at := '2999-01-01'; new.love_at := '2999-01-01';
  elsif tg_op = 'UPDATE' and old.gauges_locked then
    new.hunger := 100; new.love := 100;
    new.hunger_at := now(); new.love_at := now();
  end if;
  return new;
end $$;

drop trigger if exists pets_lock on public.pets;
create trigger pets_lock before insert or update on public.pets
  for each row execute function public._pets_lock();

revoke all on function public._pets_lock() from public, anon, authenticated;

-- ============================================================
--  022 : prononciation notée (carte « À toi de dire ») : décompte des essais envoyés à ElevenLabs Scribe.
--  L'Edge Function `speech` appelle claim_speech() avec le jeton de l'utilisateur AVANT Scribe :
--  non connecté → erreur ; quota personnel (80 / jour UTC : on peut répéter chaque carte « Nouveau ») ou disjoncteur global (500 / jour UTC,
--  l'inscription étant libre) atteint → { ok: false }. Rien d'autre n'est gardé (ni audio, ni texte, ni note).
--  Additive et relançable. À coller dans Supabase (SQL Editor) ; l'app d'avant reste compatible.
-- ============================================================

create table if not exists public.speech_tries (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  n       int  not null default 0,
  primary key (user_id, day)
);
alter table public.speech_tries enable row level security;
revoke all on public.speech_tries from public, anon, authenticated;

-- Les plafonds : redéfinir ces deux fonctions pour les changer
create or replace function public._speech_per_day() returns int language sql immutable as $$ select 80 $$;
create or replace function public._speech_global_per_day() returns int language sql immutable as $$ select 500 $$;

create or replace function public.claim_speech() returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  today date := (now() at time zone 'utc')::date; -- UTC : le fuseau du profil se change à volonté
  mine int; total int;
begin
  if me is null then raise exception 'non connecté'; end if;
  -- Un seul passage à la fois pour le décompte global (sinon deux appels simultanés le dépasseraient)
  perform pg_advisory_xact_lock(hashtext('capy_speech'));
  select coalesce(sum(n), 0) into total from public.speech_tries where day = today;
  select coalesce(n, 0) into mine from public.speech_tries where user_id = me and day = today;
  mine := coalesce(mine, 0);
  if mine >= public._speech_per_day() then
    return json_build_object('ok', false, 'left', 0, 'reason', 'mine');
  end if;
  if total >= public._speech_global_per_day() then
    return json_build_object('ok', false, 'left', 0, 'reason', 'all');
  end if;
  insert into public.speech_tries (user_id, day, n) values (me, today, 1)
    on conflict (user_id, day) do update set n = public.speech_tries.n + 1;
  return json_build_object('ok', true, 'left', public._speech_per_day() - mine - 1);
end $$;

revoke all on function public.claim_speech() from public, anon;
grant execute on function public.claim_speech() to authenticated;
revoke all on function public._speech_per_day() from public, anon, authenticated;
revoke all on function public._speech_global_per_day() from public, anon, authenticated;

-- ============================================================
--  023 (identique à migrations/023_caresses.sql) : caresses plus fortes (demande de Glady, 21/12/2026 : « l'amour met trop de temps à se remplir »)
--
--  Avant : +4 d'amour, une caresse comptée toutes les 4 s → ~100 s de caresses pour passer de 0 à 100.
--  Maintenant : +20, une caresse comptée toutes les 2 s → 0 à 100 en 5 caresses, ~10 s.
--  Inchangé : moitié moins s'il a faim (ventre < 30, le « fossé émotionnel »), moitié moins tant que
--  c'est le bazar (il boude, migration 010). Côté app : PET_COOLDOWN_MS = 2000 (src/lib/supabase.ts).
--  Relançable.
-- ============================================================

create or replace function public.pet() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; sulk boolean;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'pet' and created_at > now() - interval '2 seconds'
  ) then
    sulk := exists (select 1 from public.pranks where to_id = me.user_id and resolved_at is null
                     and created_at > now() - interval '48 hours');
    select public._decay(hunger, hunger_at, public._hunger_per_hour()) into h from public.pets where owner_id = me.user_id;
    update public.pets
       set love = least(100, public._decay(love, love_at, public._love_per_hour())
                  + (case when h < 30 then 10 else 20 end) * (case when sulk then 0.5 else 1 end)),
           love_at = now()
     where owner_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'pet', 1);
  end if;
  return public.get_state();
end $$;

revoke all on function public.pet() from public, anon;
grant execute on function public.pet() to authenticated;

-- ============================================================
--  024 : santé et maladies, étape 1 (spec : docs/superpowers/specs/2026-12-21-sante-maladies-design.md)
--
--  La jauge Santé (0 à 100, la « résistance ») : −9/h pendant la négligence (ventre ou amour sous 20),
--  sauf la nuit (22 h – 8 h, heure du propriétaire : profiles.tz) ; +6/h quand ventre et amour sont à 50
--  ou plus et qu'il n'est pas malade ; ailleurs, elle ne bouge pas. Calcul paresseux exact (_health),
--  figé par un déclencheur chaque fois que ventre, amour, santé ou l'état malade changent.
--  Animal verrouillé (gauges_locked) : santé 100, jamais malade.
--
--  Additive et relançable. À coller dans Supabase (SQL Editor) ; l'app d'avant reste compatible.
--  ⚠️ Ne pas recoller 024 après 025 : elle remettrait _illness_kinds à vide.
--  ⚠️ Recoller 021 après 024 retirerait la santé du verrou (_pets_lock) : recoller 024 ensuite (puis 025).
--  Pendant la maladie : pas d'urgence ce jour-là (_spawn_event), pas de bazar (prank_mess) ; claim_pushes
--  crée la maladie app fermée et la notifie une fois (ref = id de la maladie).
-- ============================================================

-- 1. Colonnes : santé stockée + date du dernier figeage ; ill_since = malade depuis (null : va bien)
alter table public.pets add column if not exists health real not null default 100;
alter table public.pets add column if not exists health_at timestamptz not null default now();
alter table public.pets add column if not exists ill_since timestamptz;

-- 2. Les taux (par heure)
create or replace function public._health_down_per_hour() returns real
language sql immutable as $$ select 9::real $$;

create or replace function public._health_up_per_hour() returns real
language sql immutable as $$ select 6::real $$;

-- 3. Santé d'un animal à l'instant p_at (fuseau p_tz du propriétaire).
--    Ventre et amour baissent en ligne droite depuis hunger_at / love_at : on connaît l'heure où chacun
--    passe sous 50 (fin du bien-être, w) et sous 20 (début de la négligence, n ; toujours n >= w).
--    Sur [health_at, p_at] : +6/h jusqu'à w (pas s'il est malade), −9/h après n, seulement entre
--    8 h et 22 h locales. La remontée vient avant la baisse : plafond 100 puis plancher 0.
create or replace function public._health(p public.pets, p_at timestamptz, p_tz text) returns real
language plpgsql stable set search_path = public as $$
declare
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
  z text := coalesce(p_tz, 'Europe/Brussels');
  w timestamptz; n timestamptz; s timestamptz;
  up real := 0; down_h real := 0;
begin
  if p.gauges_locked then return 100; end if;
  if p_at <= p.health_at then return p.health; end if;

  w := least(p.hunger_at + make_interval(secs => greatest(0, p.hunger - 50) / hr * 3600),
             p.love_at   + make_interval(secs => greatest(0, p.love - 50) / lr * 3600));
  n := least(p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / hr * 3600),
             p.love_at   + make_interval(secs => greatest(0, p.love - 20) / lr * 3600));

  if p.ill_since is null then
    up := public._health_up_per_hour() * greatest(0, extract(epoch from (least(p_at, w) - p.health_at))) / 3600;
  end if;

  s := greatest(p.health_at, n);
  if p_at > s then
    select coalesce(sum(greatest(0, extract(epoch from (least(p_at, d_end) - greatest(s, d_start))))), 0) / 3600
      into down_h
      from (select (d::date + time '08:00') at time zone z as d_start,
                   (d::date + time '22:00') at time zone z as d_end
              from generate_series((s at time zone z)::date, (p_at at time zone z)::date, interval '1 day') d) j;
  end if;

  return greatest(0, least(100, p.health + up) - public._health_down_per_hour() * down_h)::real;
end $$;

-- 4. Déclencheur : fige la santé (recalculée à partir des anciennes valeurs, datée de maintenant)
--    quand ventre, amour, santé ou l'état malade changent, puis ajoute l'écart demandé par l'update
--    (un −30 ou un +40 écrit en même temps n'est pas écrasé).
--    Nommé pets_health pour passer avant pets_lock (ordre alphabétique des déclencheurs).
create or replace function public._pets_health() returns trigger
language plpgsql security definer set search_path = public as $$
declare z text;
begin
  if new.hunger_at is distinct from old.hunger_at or new.love_at is distinct from old.love_at
     or new.hunger is distinct from old.hunger or new.love is distinct from old.love
     or new.ill_since is distinct from old.ill_since or new.health is distinct from old.health then
    select tz into z from public.profiles where user_id = old.owner_id;
    new.health := greatest(0, least(100, public._health(old, now(), z) + (new.health - old.health)));
    new.health_at := now();
  end if;
  return new;
end $$;

drop trigger if exists pets_health on public.pets;
create trigger pets_health before update on public.pets
  for each row execute function public._pets_health();

-- 5. Jauges verrouillées (021) : la santé aussi reste à 100, jamais malade. Une maladie ouverte est close
--    (guérie maintenant, sans surprise) : sinon, déverrouillé, il ne pourrait plus jamais tomber malade et
--    l'app verrait une maladie fantôme. Le répit de 3 jours part de là.
create or replace function public._pets_lock() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.gauges_locked then
    new.hunger := 100; new.love := 100;
    new.hunger_at := '2999-01-01'; new.love_at := '2999-01-01';
    new.health := 100; new.health_at := now(); new.ill_since := null;
    if tg_op = 'UPDATE' then
      update public.pet_illnesses set cured_at = now() where owner_id = new.owner_id and cured_at is null;
    end if;
  elsif tg_op = 'UPDATE' and old.gauges_locked then
    new.hunger := 100; new.love := 100;
    new.hunger_at := now(); new.love_at := now();
    new.health := 100; new.health_at := now();
  end if;
  return new;
end $$;

drop trigger if exists pets_lock on public.pets;
create trigger pets_lock before insert or update on public.pets
  for each row execute function public._pets_lock();

-- Fonctions internes : Supabase accorde EXECUTE par défaut, revoke … from public ne suffit pas
revoke all on function public._health_down_per_hour(), public._health_up_per_hour(),
  public._health(public.pets, timestamptz, text), public._pets_health(), public._pets_lock()
  from public, anon, authenticated;

-- ============================================================
--  Les maladies (au plus une ouverte par animal). Seules celles mises en scène dans l'app sont
--  tirées (_illness_kinds, vide ici : aucune maladie, l'app d'avant reste compatible ; 025 ouvre
--  la fièvre une fois l'app à jour en ligne, comme 014 à 016 pour les urgences).
-- ============================================================
create table if not exists public.pet_illnesses (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.profiles (user_id) on delete cascade,
  kind       text not null check (kind in ('fever', 'paw', 'cold', 'sting', 'plant', 'hairball',
                                           'swallowed', 'thorn', 'river_water', 'sunburn')),
  cause      text not null check (cause in ('neglect', 'urgency', 'random')),
  started_at timestamptz not null default now(),
  cured_at   timestamptz,
  cured_by   text check (cured_by in ('owner', 'partner')), -- celui qui a fourni le soin
  reward     int not null default 0,                         -- surprise de la guérison (pièces)
  seen_at    timestamptz,                                    -- le propriétaire l'a reçue
  seen_news  boolean not null default false                  -- vue dans « Pendant ton absence »
);
create unique index if not exists pet_illnesses_one_open on public.pet_illnesses (owner_id) where cured_at is null;
alter table public.pet_illnesses enable row level security;
revoke all on public.pet_illnesses from anon, authenticated;

-- Les maladies prêtes dans l'app, par espèce et par cause : aucune pour l'instant
create or replace function public._illness_kinds(p_species text, p_cause text) returns text[]
language sql immutable as $$ select array[]::text[] $$;

-- Crée la maladie due (paresseux, sans cron). Rien s'il est verrouillé, déjà malade, ou guéri il y a
-- moins de 3 jours (le répit). Négligence : santé (calculée maintenant) sous 30 → fièvre, datée de
-- l'heure exacte du passage sous 30 (la santé monte puis baisse : recherche par dichotomie).
-- Deux appels en même temps : l'index unique partiel n'en laisse passer qu'une.
create or replace function public._spawn_illness(p_owner uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare p public.pets; z text; rest timestamptz; lo timestamptz; hi timestamptz; mid timestamptz; k uuid;
  w timestamptz;
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found or p.gauges_locked or p.ill_since is not null then return; end if;
  if exists (select 1 from public.pet_illnesses where owner_id = p_owner and cured_at is null) then return; end if;
  select max(cured_at) + interval '3 days' into rest from public.pet_illnesses where owner_id = p_owner;
  if rest > now() then return; end if;
  if not coalesce('fever' = any(public._illness_kinds(p.species, 'neglect')), false) then return; end if;

  select tz into z from public.profiles where user_id = p_owner;
  hi := now();
  if public._health(p, hi, z) >= 30 then return; end if;
  lo := greatest(p.health_at, coalesce(rest, p.health_at));
  -- La santé monte jusqu'à w (ventre ou amour passe sous 50) puis ne fait plus que baisser : la recherche
  -- part du pic, sinon une santé déjà sous 30 au départ ferait dater la maladie trop tôt.
  w := least(p.hunger_at + make_interval(secs => greatest(0, p.hunger - 50) / public._hunger_per_hour() * 3600),
             p.love_at   + make_interval(secs => greatest(0, p.love - 50) / public._love_per_hour() * 3600));
  lo := greatest(lo, least(w, hi));
  if public._health(p, lo, z) < 30 then
    hi := lo;
  else
    for i in 1..20 loop
      mid := lo + (hi - lo) / 2;
      if public._health(p, mid, z) < 30 then hi := mid; else lo := mid; end if;
    end loop;
  end if;

  insert into public.pet_illnesses (owner_id, kind, cause, started_at)
  values (p_owner, 'fever', 'neglect', hi)
  on conflict do nothing
  returning id into k;
  if k is not null then
    update public.pets set ill_since = now() where owner_id = p_owner;
  end if;
end $$;

-- État calculé d'un animal (identique à 017, avec la santé et la maladie) : sick = une maladie ouverte
-- (remplace l'ancienne règle « sous 20 depuis 10 h » ; champ gardé pour l'app d'avant)
create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
        z text; ill public.pet_illnesses; done public.pet_illnesses;
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  select tz into z from public.profiles where user_id = p_owner;
  select * into ill from public.pet_illnesses where owner_id = p_owner and cured_at is null;
  select * into done from public.pet_illnesses
   where owner_id = p_owner and cured_at > now() - interval '20 minutes' order by cured_at desc limit 1;
  return json_build_object(
    'species', p.species,
    'name',    p.name,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    'health',  round(public._health(p, now(), z))::int,
    'sick',    p.ill_since is not null,
    'illness', case when ill.id is null then null else json_build_object(
                 'id', ill.id, 'kind', ill.kind, 'cause', ill.cause, 'started_at', ill.started_at) end,
    -- la convalescence : guérie depuis moins de 20 min (le signe reste visible)
    'healed',  case when done.id is null then null else json_build_object(
                 'kind', done.kind, 'cured_at', done.cured_at, 'reward', done.reward) end
  );
end $$;

-- Une portion : +25 ventre (identique à 007), refusée s'il est malade (la portion reste)
create or replace function public.eat() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; n int; ill timestamptz;
begin
  select * into me from public.profiles where user_id = auth.uid();
  -- Sinon un repas passerait alors qu'il devrait être malade. Le refus annule aussi cette création :
  -- le get_state suivant la refait, à l'identique (started_at = heure du passage sous 30).
  perform public._spawn_illness(me.user_id);
  select public._decay(hunger, hunger_at, public._hunger_per_hour()), ill_since into h, ill
    from public.pets where owner_id = me.user_id;
  if h is null then raise exception 'pas encore d''animal'; end if;
  if ill is not null then raise exception 'il est malade'; end if;
  if h >= 90 then raise exception 'il n''a plus faim'; end if;
  update public.inventory set qty = qty - 1 where user_id = me.user_id and item_id = 'croquettes' and qty > 0;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'plus de croquettes'; end if;
  update public.pets set hunger = least(100, h + 25), hunger_at = now() where owner_id = me.user_id;
  insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'eat', 25);
  return public.get_state();
end $$;

-- Caresse (identique à 023) : malade, elle est comptée (anti-spam inchangé) mais ne donne pas d'amour
create or replace function public.pet() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; sulk boolean;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  perform public._spawn_illness(me.user_id);
  if not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'pet' and created_at > now() - interval '2 seconds'
  ) then
    if not exists (select 1 from public.pets where owner_id = me.user_id and ill_since is not null) then
      sulk := exists (select 1 from public.pranks where to_id = me.user_id and resolved_at is null
                       and created_at > now() - interval '48 hours');
      select public._decay(hunger, hunger_at, public._hunger_per_hour()) into h from public.pets where owner_id = me.user_id;
      update public.pets
         set love = least(100, public._decay(love, love_at, public._love_per_hour())
                    + (case when h < 30 then 10 else 20 end) * (case when sulk then 0.5 else 1 end)),
             love_at = now()
       where owner_id = me.user_id;
    end if;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'pet', 1);
  end if;
  return public.get_state();
end $$;

-- Ce que voit chacun (identique à 013, plus la création des maladies)
create or replace function public.get_state() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; pr public.pairs; last_duel uuid; sp text;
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
  select species into sp from public.pets where owner_id = me.user_id;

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

-- Droits : les RPC pour les connectés seulement ; les fonctions internes pour personne
revoke all on function public.eat(), public.pet(), public.get_state() from public, anon;
grant execute on function public.eat(), public.pet(), public.get_state() to authenticated;
revoke all on function public._illness_kinds(text, text), public._spawn_illness(uuid), public._pet_json(uuid)
  from public, anon, authenticated;

-- ============================================================
--  Soigner : la trousse de soins (boutique, 15 pièces, 3 au plus) et cure()
-- ============================================================
alter table public.shop_items drop constraint if exists shop_items_kind_check;
alter table public.shop_items add constraint shop_items_kind_check check (kind in ('food', 'toy', 'decor', 'care'));

insert into public.shop_items (id, species, kind, price, need_lessons, max_qty, sort)
values ('trousse', null, 'care', 15, 0, 3, 1)
on conflict (id) do nothing;

-- Une trousse offerte à chaque animal déjà là (relançable : pas de doublon, et n'écrase rien)
insert into public.inventory (user_id, item_id, qty)
select owner_id, 'trousse', 1 from public.pets
on conflict (user_id, item_id) do nothing;

-- Choisir son animal (identique à 020) : 3 portions et 1 trousse offertes
create or replace function public.choose_pet(p_species text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if exists (select 1 from public.pets where owner_id = me.user_id) then raise exception 'déjà choisi'; end if;

  insert into public.pets (owner_id, species) values (me.user_id, p_species);
  insert into public.inventory (user_id, item_id, qty) values (me.user_id, 'croquettes', 3)
  on conflict (user_id, item_id) do nothing;
  insert into public.inventory (user_id, item_id, qty) values (me.user_id, 'trousse', 1)
  on conflict (user_id, item_id) do nothing;
  insert into public.events (pair_id, actor_id, kind, species) values (me.pair_id, me.user_id, 'choose', p_species);
  return public.get_state();
end $$;

-- Soigner : une trousse, la maladie est guérie ; santé = max(santé + 40, 60), +10 amour, ventre à 50 au moins ;
-- une fois sur trois une surprise de 5, 10 ou 15 pièces. Rejouée sur une maladie déjà guérie : rien de plus.
-- Un seul update de l'animal : le déclencheur recalcule la santé depuis les anciennes valeurs puis ajoute
-- l'écart demandé (cible − santé du moment), il ne l'écrase pas.
create or replace function public.cure(p_illness uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; ill public.pet_illnesses; p public.pets; z text;
        h_now real; target real; r int; n int;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found then raise exception 'not authenticated'; end if;
  select * into ill from public.pet_illnesses where id = p_illness and owner_id = me.user_id for update;
  if not found then raise exception 'maladie introuvable'; end if;
  if ill.cured_at is not null then return public.get_state(); end if;

  update public.inventory set qty = qty - 1 where user_id = me.user_id and item_id = 'trousse' and qty > 0;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'pas de trousse'; end if;

  select * into p from public.pets where owner_id = me.user_id;
  select tz into z from public.profiles where user_id = me.user_id;
  h_now := public._health(p, now(), z);
  target := least(100, greatest(h_now + 40, 60));
  update public.pets
     set health = health + (target - h_now),
         love = least(100, public._decay(love, love_at, public._love_per_hour()) + 10), love_at = now(),
         hunger = greatest(public._decay(hunger, hunger_at, public._hunger_per_hour()), 50), hunger_at = now(),
         ill_since = null
   where owner_id = me.user_id;

  r := case when random() < 1 / 3.0 then (5 * (1 + floor(random() * 3)))::int else 0 end;
  update public.pet_illnesses set cured_at = now(), cured_by = 'owner', reward = r where id = ill.id;
  if r > 0 then update public.profiles set coins = coins + r where user_id = me.user_id; end if;
  return public.get_state();
end $$;

revoke all on function public.choose_pet(text), public.cure(uuid) from public, anon;
grant execute on function public.choose_pet(text), public.cure(uuid) to authenticated;

-- ============================================================
--  Pendant la maladie, le reste du jeu : pas d'urgence, pas de bazar ; et la notification par maladie
-- ============================================================

-- L'urgence du jour (identique à 013) : rien s'il est malade, ni s'il l'était à l'heure de l'urgence
-- (« le jour est sauté » : guéri l'après-midi, il ne reçoit pas une urgence du matin déjà ratée).
-- Un chat fiévreux ne grimpe pas au rideau.
create or replace function public._spawn_event(p_owner uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare tz text; sp text; born timestamptz; ill timestamptz; today date; slot timestamptz; kinds text[]; toy boolean;
begin
  select pr.tz, p.species, p.born_at, p.ill_since into tz, sp, born, ill
    from public.profiles pr join public.pets p on p.owner_id = pr.user_id where pr.user_id = p_owner;
  if not found then return; end if;
  if ill is not null then return; end if;
  today := (now() at time zone tz)::date;
  if exists (select 1 from public.pet_events where owner_id = p_owner and day = today) then return; end if;
  if public._event_rand(p_owner, today, 'day') >= public._event_chance() then return; end if;
  slot := public._event_slot(p_owner, today, tz);
  if now() < slot or born > slot then return; end if;
  if exists (select 1 from public.pet_illnesses where owner_id = p_owner and started_at <= slot
              and (cured_at is null or cured_at > slot)) then return; end if;
  toy := exists (select 1 from public.inventory i join public.shop_items s on s.id = i.item_id
                  where i.user_id = p_owner and i.qty > 0 and s.kind = 'toy');
  kinds := public._event_kinds(sp, toy, public._lessons_passed(p_owner));
  if coalesce(array_length(kinds, 1), 0) = 0 then return; end if;
  insert into public.pet_events (owner_id, kind, day, started_at, deadline)
  values (p_owner, kinds[1 + floor(public._event_rand(p_owner, today, 'kind') * array_length(kinds, 1))::int],
          today, slot, slot + interval '3 hours')
  on conflict (owner_id, day) do nothing;
end $$;

-- Mettre le bazar chez l'autre (identique à 010) : refusé s'il est malade, avant de toucher au jeton
-- (« il est malade, laisse-le tranquille »). Sa maladie due est créée d'abord (annulée avec le refus,
-- recréée à l'identique au get_state suivant).
create or replace function public.prank_mess() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; deco text;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
  perform public._spawn_illness(partner.user_id);
  if exists (select 1 from public.pets where owner_id = partner.user_id and ill_since is not null) then
    raise exception 'il est malade';
  end if;
  if me.action_tokens < 1 then raise exception 'pas de jeton : réussis une leçon'; end if;
  perform public._expire_pranks(me.pair_id);
  if exists (select 1 from public.pranks where to_id = partner.user_id and resolved_at is null) then
    raise exception 'c''est déjà le bazar chez l''autre';
  end if;
  update public.profiles set action_tokens = action_tokens - 1 where user_id = me.user_id;
  if partner.shield_at > now() - interval '24 hours' then
    -- Bloqué : le bouclier tombe, le jeton est perdu, les deux le voient
    update public.profiles set shield_at = null where user_id = partner.user_id;
    insert into public.pranks (pair_id, from_id, to_id, kind, resolved_at, resolution, seen_from)
    values (me.pair_id, me.user_id, partner.user_id, 'mess', now(), 'shield', true);
  else
    select i.item_id into deco
      from public.inventory i join public.shop_items s on s.id = i.item_id
     where i.user_id = partner.user_id and i.qty > 0 and s.kind = 'decor'
     order by random() limit 1;
    insert into public.pranks (pair_id, from_id, to_id, kind, item)
    values (me.pair_id, me.user_id, partner.user_id, 'mess', deco);
  end if;
  return public.get_state();
end $$;

-- Les notifications à envoyer maintenant (identique à 018), avec les maladies : créées ici aussi (app
-- fermée), après le règlement des urgences et avant la création de celle du jour (un animal malade n'en
-- reçoit pas) ; l'animal est relu ensuite. « malade » = une maladie ouverte (plus la règle « sous 20
-- depuis 10 h » de 017), ref = l'id de la maladie : une seule notification par maladie. Ni « faim » ni
-- « câlin » tant qu'elle est ouverte : eat refuse, la caresse ne donne rien (et même tag : ils la remplaceraient).
-- Sortie : [{ user_id, kind, pet, species, partner, event, illness }] (illness = sa sorte, pour le texte).
create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events; ill public.pet_illnesses;
  lt timestamp; today date; hunger real; love real;
  k text; r text; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences et maladies créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_illness(u.user_id);
    perform public._spawn_event(u.user_id);
    select * into pet from public.pets where owner_id = u.user_id;
    select * into ill from public.pet_illnesses where owner_id = u.user_id and cured_at is null;

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    continue when extract(hour from lt) < 8 or extract(hour from lt) >= 22;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence : 3 par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind <> 'urgent'
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= 3
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind <> 'urgent'
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   ill.id::text),
          (2, 'note',   (select n.id::text from public.notes n where n.to_id = u.user_id and n.opened_at is null
                          order by n.created_at desc limit 1)),
          (3, 'prank',  (select x.id::text from public.pranks x where x.to_id = u.user_id and x.resolved_at is null
                          and not x.seen_to limit 1)),
          (4, 'hungry', case when ill.id is null and hunger < 35 then pet.hunger_at::text end),
          (5, 'lonely', case when ill.id is null and love < 35 then pet.love_at::text end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end,
                                    'illness', case when k = 'sick' then ill.kind end);
  end loop;
  return array_to_json(out);
end $$;

revoke all on function public._spawn_event(uuid) from public, anon, authenticated;
revoke all on function public.prank_mess() from public, anon;
grant execute on function public.prank_mess() to authenticated;
revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;

-- ============================================================
--  025 : la fièvre est mise en scène dans l'app (jauge, bouton Soigner, animal malade) : elle peut être tirée.
--  Redéfinit _illness_kinds (024, vide) : la fièvre, pour la négligence, toutes espèces. Relançable.
--  ⚠️ À coller seulement une fois l'app à jour en ligne (sinon l'app d'avant refuserait les repas sans
--  savoir soigner). Ne pas recoller 024 après : elle remettrait _illness_kinds à vide.
-- ============================================================
create or replace function public._illness_kinds(p_species text, p_cause text) returns text[]
language sql immutable as $$
  select case p_cause
    when 'neglect' then array['fever']
    else array[]::text[] end
$$;
revoke all on function public._illness_kinds(text, text) from public, anon, authenticated;

-- ============================================================
--  028 : les compagnons (docs/superpowers/specs/2026-12-22-compagnons-design.md)
--  Un animal garde son lieu (pets.species : boutique, jouets, urgences, farces) et reçoit une apparence
--  (pets.look, js/compagnons.js). look null = ancien animal : l'app propose alors d'en choisir une,
--  parmi celles de son lieu (choose_look) ; nom, xp, pièces et objets ne bougent pas.
--  Additive et relançable. À coller dans Supabase AVANT de mettre l'app en ligne (l'ancienne app continue de marcher).
-- ============================================================

alter table public.pets add column if not exists look text;
alter table public.pets drop constraint if exists pets_look_check;
alter table public.pets add constraint pets_look_check check (look is null or (species, look) in (
  ('chat', 'chat-blanc'), ('chat', 'chat-gris'),
  ('chien', 'renard-vanille'), ('chien', 'renard-roux'),
  ('chien', 'alpaga-beige'), ('chien', 'alpaga-noir'),
  ('chien', 'lemur-cendre'), ('chien', 'lemur-roux'),
  ('capybara', 'cygne'), ('capybara', 'caneton')));

-- L'apparence part avec l'animal (la sienne et celle de l'autre)
create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  return json_build_object(
    'species', p.species,
    'look',    p.look,
    'name',    p.name,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    -- malade = ventre OU amour sous 20 depuis plus de 6 h (calculé, sans tâche planifiée)
    'sick', (
      p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / hr * 3600) + public._sick_after() < now()
      or p.love_at + make_interval(secs => greatest(0, p.love - 20) / lr * 3600) + public._sick_after() < now()
    )
  );
end $$;

revoke all on function public._pet_json(uuid) from public, anon, authenticated;

-- Choisir son animal : le lieu et l'apparence (p_look facultatif : l'ancienne app n'en envoie pas)
drop function if exists public.choose_pet(text);
create or replace function public.choose_pet(p_species text, p_look text default null) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if exists (select 1 from public.pets where owner_id = me.user_id) then raise exception 'déjà choisi'; end if;

  insert into public.pets (owner_id, species, look) values (me.user_id, p_species, p_look);
  insert into public.inventory (user_id, item_id, qty) values (me.user_id, 'croquettes', 3)
  on conflict (user_id, item_id) do nothing;
  insert into public.events (pair_id, actor_id, kind, species) values (me.pair_id, me.user_id, 'choose', p_species);
  return public.get_state();
end $$;

-- Un animal d'avant les compagnons choisit sa nouvelle apparence, une seule fois, sans changer de lieu
create or replace function public.choose_look(p_look text) returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_look is null then raise exception 'apparence manquante'; end if;
  update public.pets set look = p_look where owner_id = auth.uid() and look is null;
  if not found then raise exception 'déjà choisi'; end if;
  return public.get_state();
end $$;

revoke all on function public.choose_pet(text, text), public.choose_look(text) from public, anon;
grant execute on function public.choose_pet(text, text), public.choose_look(text) to authenticated;

-- Les notifications connaissent l'apparence (« Ton renard » pour un animal sans nom)
create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events;
  lt timestamp; today date; hunger real; love real; sick boolean;
  k text; r text; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select * into pet from public.pets where owner_id = u.user_id;
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_event(u.user_id);

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    continue when extract(hour from lt) < 8 or extract(hour from lt) >= 22;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence : 3 par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind <> 'urgent'
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= 3
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind <> 'urgent'
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);
      sick := pet.hunger_at + make_interval(secs => greatest(0, pet.hunger - 20) / hr * 3600) + public._sick_after() < p_now
           or pet.love_at + make_interval(secs => greatest(0, pet.love - 20) / lr * 3600) + public._sick_after() < p_now;

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   case when sick then greatest(pet.hunger_at, pet.love_at)::text end),
          (2, 'note',   (select n.id::text from public.notes n where n.to_id = u.user_id and n.opened_at is null
                          order by n.created_at desc limit 1)),
          (3, 'prank',  (select x.id::text from public.pranks x where x.to_id = u.user_id and x.resolved_at is null
                          and not x.seen_to limit 1)),
          (4, 'hungry', case when hunger < 35 then pet.hunger_at::text end),
          (5, 'lonely', case when love < 35 then pet.love_at::text end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end);
  end loop;
  return array_to_json(out);
end $$;

revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;

-- ============================================================
--  029 : les couleurs du salon (js/matieres.js AMBIANCES_SALON), choisies dans Aménager. Gratuit.
--  Additive et relançable. À coller dans Supabase APRÈS la 028 (elle redéfinit _pet_json, look compris).
-- ============================================================

alter table public.pets add column if not exists salon text not null default 'naturel';
alter table public.pets drop constraint if exists pets_salon_check;
alter table public.pets add constraint pets_salon_check check (salon in ('naturel', 'nuit', 'foret', 'corail', 'lilas'));

-- Les couleurs partent avec l'animal : l'autre les voit dans Espionner
create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  return json_build_object(
    'species', p.species,
    'look',    p.look,
    'salon',   p.salon,
    'name',    p.name,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    -- malade = ventre OU amour sous 20 depuis plus de 6 h (calculé, sans tâche planifiée)
    'sick', (
      p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / hr * 3600) + public._sick_after() < now()
      or p.love_at + make_interval(secs => greatest(0, p.love - 20) / lr * 3600) + public._sick_after() < now()
    )
  );
end $$;

revoke all on function public._pet_json(uuid) from public, anon, authenticated;

create or replace function public.set_salon(p_salon text) returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_salon is null then raise exception 'couleurs manquantes'; end if;
  update public.pets set salon = p_salon where owner_id = auth.uid() and species = 'chat';
  if not found then raise exception 'pas de salon'; end if;
  return public.get_state();
end $$;

revoke all on function public.set_salon(text) from public, anon;
grant execute on function public.set_salon(text) to authenticated;

-- 030 : les modèles 3D des compagnons, protégés (licence BlendKit : ni ouvrables, ni séparables de l'app)
-- Un espace de fichiers privé, lisible seulement connecté, et la clé qui les déchiffre, donnée seulement connecté.
-- Additive, relançable. Les fichiers et la clé : node tools/proteger_modeles.mjs --envoyer

-- L'espace de fichiers « modeles » et son droit de lecture : seulement dans migrations/030_modeles_proteges.sql
-- (hors du schéma public : schema.sql ne l'efface pas)

-- Secrets de l'app : aucun accès direct, comme les autres tables
create table if not exists public.app_secrets (id text primary key, value text not null);
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from public, anon, authenticated;

create or replace function public.model_key() returns text
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  return (select value from public.app_secrets where id = 'modeles');
end $$;
revoke all on function public.model_key() from public, anon;
grant execute on function public.model_key() to authenticated;

-- ============================================================
--  031 : réunir la santé (024, 025) avec les compagnons (028), les couleurs du salon (029) et les farces payantes (027).
--  Collées après 024, ces migrations avaient réécrit quatre fonctions sans la santé : la base rendait un animal
--  malade (et refusait de le nourrir) sans que l'app le sache. Ici, chacune garde les deux côtés.
--  Additive et relançable. Ne recoller ni 024, ni 027, ni 028, ni 029 après elle (ou recoller 031 ensuite).
-- ============================================================
drop function if exists public.prank_mess(), public.choose_pet(text); -- anciennes signatures, si 024 a été recollée

-- La fiche de l'animal : apparence et salon, santé et maladie
create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
        z text; ill public.pet_illnesses; done public.pet_illnesses;
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  select tz into z from public.profiles where user_id = p_owner;
  select * into ill from public.pet_illnesses where owner_id = p_owner and cured_at is null;
  select * into done from public.pet_illnesses
   where owner_id = p_owner and cured_at > now() - interval '20 minutes' order by cured_at desc limit 1;
  return json_build_object(
    'species', p.species,
    'look',    p.look,
    'salon',   p.salon,
    'name',    p.name,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    'health',  round(public._health(p, now(), z))::int,
    'sick',    p.ill_since is not null,
    'illness', case when ill.id is null then null else json_build_object(
                 'id', ill.id, 'kind', ill.kind, 'cause', ill.cause, 'started_at', ill.started_at) end,
    -- la convalescence : guérie depuis moins de 20 min (le signe reste visible)
    'healed',  case when done.id is null then null else json_build_object(
                 'kind', done.kind, 'cured_at', done.cured_at, 'reward', done.reward) end
  );
end $$;

-- Un animal arrive avec son apparence, 3 portions et une trousse de soins
create or replace function public.choose_pet(p_species text, p_look text default null) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if exists (select 1 from public.pets where owner_id = me.user_id) then raise exception 'déjà choisi'; end if;

  insert into public.pets (owner_id, species, look) values (me.user_id, p_species, p_look);
  insert into public.inventory (user_id, item_id, qty) values (me.user_id, 'croquettes', 3)
  on conflict (user_id, item_id) do nothing;
  insert into public.inventory (user_id, item_id, qty) values (me.user_id, 'trousse', 1)
  on conflict (user_id, item_id) do nothing;
  insert into public.events (pair_id, actor_id, kind, species) values (me.pair_id, me.user_id, 'choose', p_species);
  return public.get_state();
end $$;

-- Une farce : au prix du niveau, jamais à un animal malade
create or replace function public.prank_mess(p_level integer) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; deco text; price int := public._mess_price(p_level);
begin
  if price is null then raise exception 'niveau invalide'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
  -- malade, on le laisse tranquille : refusé avant de payer
  perform public._spawn_illness(partner.user_id);
  if exists (select 1 from public.pets where owner_id = partner.user_id and ill_since is not null) then
    raise exception 'il est malade';
  end if;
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

-- Les notifications : la maladie en cours (une fois), et l'apparence pour un animal sans nom
create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events; ill public.pet_illnesses;
  lt timestamp; today date; hunger real; love real;
  k text; r text; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences et maladies créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_illness(u.user_id);
    perform public._spawn_event(u.user_id);
    select * into pet from public.pets where owner_id = u.user_id;
    select * into ill from public.pet_illnesses where owner_id = u.user_id and cured_at is null;

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    continue when extract(hour from lt) < 8 or extract(hour from lt) >= 22;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence : 3 par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind <> 'urgent'
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= 3
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind <> 'urgent'
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   ill.id::text),
          (2, 'note',   (select n.id::text from public.notes n where n.to_id = u.user_id and n.opened_at is null
                          order by n.created_at desc limit 1)),
          (3, 'prank',  (select x.id::text from public.pranks x where x.to_id = u.user_id and x.resolved_at is null
                          and not x.seen_to limit 1)),
          (4, 'hungry', case when ill.id is null and hunger < 35 then pet.hunger_at::text end),
          (5, 'lonely', case when ill.id is null and love < 35 then pet.love_at::text end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end,
                                    'illness', case when k = 'sick' then ill.kind end);
  end loop;
  return array_to_json(out);
end $$;

-- Adoptés entre 028 et ici : leur trousse de bienvenue
insert into public.inventory (user_id, item_id, qty) select owner_id, 'trousse', 1 from public.pets
on conflict (user_id, item_id) do nothing;

revoke all on function public._pet_json(uuid) from public, anon, authenticated;
revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;
revoke all on function public.choose_pet(text, text), public.prank_mess(integer) from public, anon;
grant execute on function public.choose_pet(text, text), public.prank_mess(integer) to authenticated;

-- ============================================================
--  032 : une notification à CHAQUE farce, tout de suite.
--  Avant : la farce passait par les rappels (018), donc derrière les lettres, avec 2 h entre deux
--  notifications et 3 par jour ; presque aucune ne partait.
--  Maintenant : dès qu'une farce arrive (déclencheur sur pranks), la base appelle l'Edge Function `notify`
--  ({ kind: "prank", user_id }), qui demande le message à claim_prank() et l'envoie. Le passage des 15 min
--  rattrape ce qui n'a pas pu partir. Règles : pas de 22 h à 8 h (elle attend 8 h), pas pendant que l'app est
--  ouverte, rien si elle est déjà vue, rangée ou bloquée par le bouclier ; elle ne compte pas dans les limites.
--  Mêmes secrets du Vault que supabase/cron/notify_tick.sql. Additif et relançable. À appliquer après 031.
-- ============================================================

-- La farce à annoncer maintenant à p_user, ou null ; notée dans push_log (une seule fois par farce).
-- Réservée à la clé secrète (Edge Function). p_now : pour les tests.
create or replace function public.claim_prank(p_user uuid, p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; pet public.pets; pr public.pranks; h int;
begin
  select * into me from public.profiles where user_id = p_user;
  if not found or not exists (select 1 from public.push_subscriptions where user_id = p_user) then return null; end if;
  h := extract(hour from p_now at time zone coalesce(nullif(me.tz, ''), 'Europe/Brussels'));
  if h < 8 or h >= 22 then return null; end if;
  -- app ouverte (elle se signale toutes les 5 min) : la farce se voit à l'écran
  if me.active_at > p_now - interval '6 minutes' then return null; end if;

  select * into pr from public.pranks where to_id = p_user and resolved_at is null and not seen_to
   order by created_at desc limit 1;
  if not found then return null; end if;
  insert into public.push_log (user_id, kind, ref, sent_at) values (p_user, 'prank', pr.id::text, p_now)
  on conflict do nothing;
  if not found then return null; end if; -- déjà annoncée

  select * into pet from public.pets where owner_id = p_user;
  return json_build_object('user_id', p_user, 'kind', 'prank', 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                           'partner', (select name from public.profiles where user_id = pr.from_id));
end $$;

-- Prévient l'Edge Function. pg_net n'envoie qu'une fois la farce enregistrée, sans faire attendre le farceur ;
-- un échec ici n'empêche jamais la farce (le passage des 15 min rattrape).
create or replace function public._push_prank() returns trigger
language plpgsql volatile security definer set search_path = public as $$
begin
  if exists (select 1 from public.push_subscriptions where user_id = new.to_id) then
    perform net.http_post(
      url     := (select decrypted_secret from vault.decrypted_secrets where name = 'capy_project_url') || '/functions/v1/notify',
      headers := jsonb_build_object('Content-Type', 'application/json',
                   'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'capy_cron_secret')),
      body    := jsonb_build_object('kind', 'prank', 'user_id', new.to_id),
      timeout_milliseconds := 30000
    );
  end if;
  return new;
exception when others then
  raise log 'notification de farce non demandée : %', sqlerrm;
  return new;
end $$;

drop trigger if exists pranks_push on public.pranks;
create trigger pranks_push after insert on public.pranks
  for each row when (new.resolved_at is null) execute function public._push_prank();

-- Les rappels : la farce sort de la liste des priorités et des limites (le reste ne change pas depuis 031)
create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events; ill public.pet_illnesses;
  lt timestamp; today date; hunger real; love real;
  k text; r text; farce json; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences et maladies créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_illness(u.user_id);
    perform public._spawn_event(u.user_id);
    select * into pet from public.pets where owner_id = u.user_id;
    select * into ill from public.pet_illnesses where owner_id = u.user_id and cured_at is null;

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    continue when extract(hour from lt) < 8 or extract(hour from lt) >= 22;
    -- une farce pas encore annoncée (envoi immédiat raté, nuit, app ouverte) : hors limites, seule à ce passage
    farce := public.claim_prank(u.user_id, p_now);
    if farce is not null then
      out := out || farce;
      continue;
    end if;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence et farce : 3 par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= 3
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   ill.id::text),
          (2, 'note',   (select n.id::text from public.notes n where n.to_id = u.user_id and n.opened_at is null
                          order by n.created_at desc limit 1)),
          (4, 'hungry', case when ill.id is null and hunger < 35 then pet.hunger_at::text end),
          (5, 'lonely', case when ill.id is null and love < 35 then pet.love_at::text end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end,
                                    'illness', case when k = 'sick' then ill.kind end);
  end loop;
  return array_to_json(out);
end $$;

revoke all on function public.claim_prank(uuid, timestamptz), public._push_prank(), public.claim_pushes(timestamptz)
  from public, anon, authenticated;
grant execute on function public.claim_prank(uuid, timestamptz), public.claim_pushes(timestamptz) to service_role;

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

-- 034 : les 200 objets de la garde-robe. Écrite par tools/garde_robe_sql.mjs (js/garde-robe.js) : ne pas la modifier à la main.
-- À coller APRÈS la 033 ET une fois l'app à jour en ligne : l'app d'avant ne connaît ni leurs noms ni leurs modèles.
-- Relançable : remet les prix et les emplacements, ne touche pas à ce que chacun possède.
insert into public.shop_items (id, species, kind, price, need_lessons, max_qty, sort, look, slot) values
  ('chat-blanc-pelote', 'chat', 'toy', 15, 0, 1, 200, 'chat-blanc', null),
  ('chat-blanc-souris-velours', 'chat', 'toy', 110, 5, 1, 203, 'chat-blanc', null),
  ('chat-blanc-plumeau', 'chat', 'toy', 30, 1, 1, 201, 'chat-blanc', null),
  ('chat-blanc-ruban', 'chat', 'toy', 60, 3, 1, 202, 'chat-blanc', null),
  ('chat-blanc-boite-musique', 'chat', 'toy', 180, 8, 1, 204, 'chat-blanc', null),
  ('chat-blanc-fauteuil', 'chat', 'decor', 160, 7, 1, 213, 'chat-blanc', null),
  ('chat-blanc-coiffeuse', 'chat', 'decor', 90, 4, 1, 212, 'chat-blanc', null),
  ('chat-blanc-lampadaire', 'chat', 'decor', 50, 2, 1, 211, 'chat-blanc', null),
  ('chat-blanc-cactus', 'chat', 'decor', 25, 0, 1, 210, 'chat-blanc', null),
  ('chat-blanc-baldaquin', 'chat', 'decor', 280, 10, 1, 214, 'chat-blanc', null),
  ('chat-blanc-beret', 'chat', 'wear', 45, 1, 1, 221, 'chat-blanc', 'tete'),
  ('chat-blanc-cape', 'chat', 'wear', 240, 9, 1, 224, 'chat-blanc', 'corps'),
  ('chat-blanc-tutu', 'chat', 'wear', 140, 6, 1, 223, 'chat-blanc', 'corps'),
  ('chat-blanc-gilet', 'chat', 'wear', 80, 3, 1, 222, 'chat-blanc', 'corps'),
  ('chat-blanc-foulard', 'chat', 'wear', 20, 0, 1, 220, 'chat-blanc', 'cou'),
  ('chat-blanc-collier-perles', 'chat', 'jewel', 170, 7, 1, 233, 'chat-blanc', 'cou'),
  ('chat-blanc-diademe', 'chat', 'jewel', 300, 11, 1, 234, 'chat-blanc', 'tete'),
  ('chat-blanc-bracelet-breloques', 'chat', 'jewel', 25, 0, 1, 230, 'chat-blanc', 'pattes'),
  ('chat-blanc-broche-camelia', 'chat', 'jewel', 95, 4, 1, 232, 'chat-blanc', 'broche'),
  ('chat-blanc-boucles-rubis', 'chat', 'jewel', 50, 2, 1, 231, 'chat-blanc', 'oreilles'),
  ('chat-gris-souris-mecanique', 'chat', 'toy', 180, 8, 1, 204, 'chat-gris', null),
  ('chat-gris-avion', 'chat', 'toy', 30, 1, 1, 201, 'chat-gris', null),
  ('chat-gris-de', 'chat', 'toy', 60, 3, 1, 202, 'chat-gris', null),
  ('chat-gris-balle-corde', 'chat', 'toy', 15, 0, 1, 200, 'chat-gris', null),
  ('chat-gris-oiseau', 'chat', 'toy', 110, 5, 1, 203, 'chat-gris', null),
  ('chat-gris-fauteuil-club', 'chat', 'decor', 90, 4, 1, 212, 'chat-gris', null),
  ('chat-gris-gramophone', 'chat', 'decor', 160, 7, 1, 213, 'chat-gris', null),
  ('chat-gris-horloge', 'chat', 'decor', 280, 10, 1, 214, 'chat-gris', null),
  ('chat-gris-globe', 'chat', 'decor', 50, 2, 1, 211, 'chat-gris', null),
  ('chat-gris-tonneau', 'chat', 'decor', 25, 0, 1, 210, 'chat-gris', null),
  ('chat-gris-feutre', 'chat', 'wear', 140, 6, 1, 223, 'chat-gris', 'tete'),
  ('chat-gris-impermeable', 'chat', 'wear', 240, 9, 1, 224, 'chat-gris', 'corps'),
  ('chat-gris-noeud-papillon', 'chat', 'wear', 20, 0, 1, 220, 'chat-gris', 'cou'),
  ('chat-gris-gilet-tweed', 'chat', 'wear', 80, 3, 1, 222, 'chat-gris', 'corps'),
  ('chat-gris-pull-raye', 'chat', 'wear', 45, 1, 1, 221, 'chat-gris', 'corps'),
  ('chat-gris-montre', 'chat', 'jewel', 300, 11, 1, 234, 'chat-gris', 'cou'),
  ('chat-gris-chaine', 'chat', 'jewel', 170, 7, 1, 233, 'chat-gris', 'cou'),
  ('chat-gris-medaille', 'chat', 'jewel', 95, 4, 1, 232, 'chat-gris', 'cou'),
  ('chat-gris-anneau-queue', 'chat', 'jewel', 25, 0, 1, 230, 'chat-gris', 'queue'),
  ('chat-gris-broche-plume', 'chat', 'jewel', 50, 2, 1, 231, 'chat-gris', 'broche'),
  ('renard-vanille-pomme-pin', 'chien', 'toy', 30, 1, 1, 201, 'renard-vanille', null),
  ('renard-vanille-cerceau', 'chien', 'toy', 110, 5, 1, 203, 'renard-vanille', null),
  ('renard-vanille-papillon', 'chien', 'toy', 180, 8, 1, 204, 'renard-vanille', null),
  ('renard-vanille-marguerite', 'chien', 'toy', 15, 0, 1, 200, 'renard-vanille', null),
  ('renard-vanille-quilles', 'chien', 'toy', 60, 3, 1, 202, 'renard-vanille', null),
  ('renard-vanille-balancoire', 'chien', 'decor', 280, 10, 1, 214, 'renard-vanille', null),
  ('renard-vanille-brouette', 'chien', 'decor', 90, 4, 1, 212, 'renard-vanille', null),
  ('renard-vanille-lit-souche', 'chien', 'decor', 160, 7, 1, 213, 'renard-vanille', null),
  ('renard-vanille-carillon', 'chien', 'decor', 25, 0, 1, 210, 'renard-vanille', null),
  ('renard-vanille-ruche', 'chien', 'decor', 50, 2, 1, 211, 'renard-vanille', null),
  ('renard-vanille-chapeau-paille', 'chien', 'wear', 80, 3, 1, 222, 'renard-vanille', 'tete'),
  ('renard-vanille-robe', 'chien', 'wear', 240, 9, 1, 224, 'renard-vanille', 'corps'),
  ('renard-vanille-chale', 'chien', 'wear', 45, 1, 1, 221, 'renard-vanille', 'corps'),
  ('renard-vanille-couronne-fleurs', 'chien', 'wear', 140, 6, 1, 223, 'renard-vanille', 'tete'),
  ('renard-vanille-bottes', 'chien', 'wear', 20, 0, 1, 220, 'renard-vanille', 'pattes'),
  ('renard-vanille-goutte-ambre', 'chien', 'jewel', 300, 11, 1, 234, 'renard-vanille', 'cou'),
  ('renard-vanille-medaillon', 'chien', 'jewel', 170, 7, 1, 233, 'renard-vanille', 'cou'),
  ('renard-vanille-bracelet-tresse', 'chien', 'jewel', 25, 0, 1, 230, 'renard-vanille', 'pattes'),
  ('renard-vanille-barrette-abeille', 'chien', 'jewel', 95, 4, 1, 232, 'renard-vanille', 'tete'),
  ('renard-vanille-boucles-feuilles', 'chien', 'jewel', 50, 2, 1, 231, 'renard-vanille', 'oreilles'),
  ('renard-roux-boomerang', 'chien', 'toy', 110, 5, 1, 203, 'renard-roux', null),
  ('renard-roux-corde', 'chien', 'toy', 15, 0, 1, 200, 'renard-roux', null),
  ('renard-roux-gland', 'chien', 'toy', 60, 3, 1, 202, 'renard-roux', null),
  ('renard-roux-cerf-volant', 'chien', 'toy', 180, 8, 1, 204, 'renard-roux', null),
  ('renard-roux-disque', 'chien', 'toy', 30, 1, 1, 201, 'renard-roux', null),
  ('renard-roux-tente', 'chien', 'decor', 280, 10, 1, 214, 'renard-roux', null),
  ('renard-roux-feu', 'chien', 'decor', 90, 4, 1, 212, 'renard-roux', null),
  ('renard-roux-puits', 'chien', 'decor', 160, 7, 1, 213, 'renard-roux', null),
  ('renard-roux-panneau', 'chien', 'decor', 50, 2, 1, 211, 'renard-roux', null),
  ('renard-roux-banc', 'chien', 'decor', 25, 0, 1, 210, 'renard-roux', null),
  ('renard-roux-bandana', 'chien', 'wear', 20, 0, 1, 220, 'renard-roux', 'cou'),
  ('renard-roux-doudoune', 'chien', 'wear', 140, 6, 1, 223, 'renard-roux', 'corps'),
  ('renard-roux-chapeau-aventurier', 'chien', 'wear', 80, 3, 1, 222, 'renard-roux', 'tete'),
  ('renard-roux-sac-a-dos', 'chien', 'wear', 240, 9, 1, 224, 'renard-roux', 'dos'),
  ('renard-roux-echarpe', 'chien', 'wear', 45, 1, 1, 221, 'renard-roux', 'cou'),
  ('renard-roux-boussole', 'chien', 'jewel', 300, 11, 1, 234, 'renard-roux', 'cou'),
  ('renard-roux-croc', 'chien', 'jewel', 50, 2, 1, 231, 'renard-roux', 'cou'),
  ('renard-roux-bracelet-cuir', 'chien', 'jewel', 25, 0, 1, 230, 'renard-roux', 'pattes'),
  ('renard-roux-anneau-oreille', 'chien', 'jewel', 95, 4, 1, 232, 'renard-roux', 'oreilles'),
  ('renard-roux-medaille-montagne', 'chien', 'jewel', 170, 7, 1, 233, 'renard-roux', 'cou'),
  ('alpaga-beige-pompon', 'chien', 'toy', 15, 0, 1, 200, 'alpaga-beige', null),
  ('alpaga-beige-balle-tissee', 'chien', 'toy', 30, 1, 1, 201, 'alpaga-beige', null),
  ('alpaga-beige-toupie', 'chien', 'toy', 110, 5, 1, 203, 'alpaga-beige', null),
  ('alpaga-beige-poupee', 'chien', 'toy', 180, 8, 1, 204, 'alpaga-beige', null),
  ('alpaga-beige-grelots', 'chien', 'toy', 60, 3, 1, 202, 'alpaga-beige', null),
  ('alpaga-beige-tissages', 'chien', 'decor', 280, 10, 1, 214, 'alpaga-beige', null),
  ('alpaga-beige-nappe', 'chien', 'decor', 50, 2, 1, 211, 'alpaga-beige', null),
  ('alpaga-beige-jarre', 'chien', 'decor', 25, 0, 1, 210, 'alpaga-beige', null),
  ('alpaga-beige-lanterne', 'chien', 'decor', 90, 4, 1, 212, 'alpaga-beige', null),
  ('alpaga-beige-mangeoire', 'chien', 'decor', 160, 7, 1, 213, 'alpaga-beige', null),
  ('alpaga-beige-poncho', 'chien', 'wear', 240, 9, 1, 224, 'alpaga-beige', 'corps'),
  ('alpaga-beige-chullo', 'chien', 'wear', 80, 3, 1, 222, 'alpaga-beige', 'tete'),
  ('alpaga-beige-montecristi', 'chien', 'wear', 45, 1, 1, 221, 'alpaga-beige', 'tete'),
  ('alpaga-beige-couverture', 'chien', 'wear', 140, 6, 1, 223, 'alpaga-beige', 'dos'),
  ('alpaga-beige-jambieres', 'chien', 'wear', 20, 0, 1, 220, 'alpaga-beige', 'pattes'),
  ('alpaga-beige-pompons-oreilles', 'chien', 'jewel', 50, 2, 1, 231, 'alpaga-beige', 'oreilles'),
  ('alpaga-beige-collier-otavalo', 'chien', 'jewel', 300, 11, 1, 234, 'alpaga-beige', 'cou'),
  ('alpaga-beige-bracelet-soleil', 'chien', 'jewel', 25, 0, 1, 230, 'alpaga-beige', 'pattes'),
  ('alpaga-beige-epingle-soleil', 'chien', 'jewel', 95, 4, 1, 232, 'alpaga-beige', 'broche'),
  ('alpaga-beige-chaine-front', 'chien', 'jewel', 170, 7, 1, 233, 'alpaga-beige', 'tete'),
  ('alpaga-noir-lune', 'chien', 'toy', 110, 5, 1, 203, 'alpaga-noir', null),
  ('alpaga-noir-etoile', 'chien', 'toy', 15, 0, 1, 200, 'alpaga-noir', null),
  ('alpaga-noir-maracas', 'chien', 'toy', 30, 1, 1, 201, 'alpaga-noir', null),
  ('alpaga-noir-tambourin', 'chien', 'toy', 60, 3, 1, 202, 'alpaga-noir', null),
  ('alpaga-noir-fusee', 'chien', 'toy', 180, 8, 1, 204, 'alpaga-noir', null),
  ('alpaga-noir-longue-vue', 'chien', 'decor', 280, 10, 1, 214, 'alpaga-noir', null),
  ('alpaga-noir-guitare', 'chien', 'decor', 25, 0, 1, 210, 'alpaga-noir', null),
  ('alpaga-noir-lit-etoile', 'chien', 'decor', 160, 7, 1, 213, 'alpaga-noir', null),
  ('alpaga-noir-lampions', 'chien', 'decor', 50, 2, 1, 211, 'alpaga-noir', null),
  ('alpaga-noir-banc-lune', 'chien', 'decor', 90, 4, 1, 212, 'alpaga-noir', null),
  ('alpaga-noir-cape-etoilee', 'chien', 'wear', 240, 9, 1, 224, 'alpaga-noir', 'corps'),
  ('alpaga-noir-melon', 'chien', 'wear', 80, 3, 1, 222, 'alpaga-noir', 'tete'),
  ('alpaga-noir-pull-col', 'chien', 'wear', 45, 1, 1, 221, 'alpaga-noir', 'corps'),
  ('alpaga-noir-veste-brodee', 'chien', 'wear', 140, 6, 1, 223, 'alpaga-noir', 'corps'),
  ('alpaga-noir-echarpe-franges', 'chien', 'wear', 20, 0, 1, 220, 'alpaga-noir', 'cou'),
  ('alpaga-noir-croissant', 'chien', 'jewel', 300, 11, 1, 234, 'alpaga-noir', 'cou'),
  ('alpaga-noir-chaine-etoile', 'chien', 'jewel', 95, 4, 1, 232, 'alpaga-noir', 'cou'),
  ('alpaga-noir-boucle-etoile', 'chien', 'jewel', 50, 2, 1, 231, 'alpaga-noir', 'oreilles'),
  ('alpaga-noir-bracelet-onyx', 'chien', 'jewel', 25, 0, 1, 230, 'alpaga-noir', 'pattes'),
  ('alpaga-noir-broche-constellation', 'chien', 'jewel', 170, 7, 1, 233, 'alpaga-noir', 'broche'),
  ('lemur-cendre-balle-corde', 'chien', 'toy', 15, 0, 1, 200, 'lemur-cendre', null),
  ('lemur-cendre-mangue', 'chien', 'toy', 30, 1, 1, 201, 'lemur-cendre', null),
  ('lemur-cendre-hochet', 'chien', 'toy', 60, 3, 1, 202, 'lemur-cendre', null),
  ('lemur-cendre-toupie', 'chien', 'toy', 110, 5, 1, 203, 'lemur-cendre', null),
  ('lemur-cendre-cameleon', 'chien', 'toy', 180, 8, 1, 204, 'lemur-cendre', null),
  ('lemur-cendre-nid', 'chien', 'decor', 50, 2, 1, 211, 'lemur-cendre', null),
  ('lemur-cendre-arbre', 'chien', 'decor', 90, 4, 1, 212, 'lemur-cendre', null),
  ('lemur-cendre-etal', 'chien', 'decor', 160, 7, 1, 213, 'lemur-cendre', null),
  ('lemur-cendre-hibiscus', 'chien', 'decor', 25, 0, 1, 210, 'lemur-cendre', null),
  ('lemur-cendre-cabane', 'chien', 'decor', 280, 10, 1, 214, 'lemur-cendre', null),
  ('lemur-cendre-turban', 'chien', 'wear', 140, 6, 1, 223, 'lemur-cendre', 'tete'),
  ('lemur-cendre-boubou', 'chien', 'wear', 240, 9, 1, 224, 'lemur-cendre', 'corps'),
  ('lemur-cendre-jupe-raphia', 'chien', 'wear', 20, 0, 1, 220, 'lemur-cendre', 'corps'),
  ('lemur-cendre-lunettes-coeur', 'chien', 'wear', 45, 1, 1, 221, 'lemur-cendre', 'yeux'),
  ('lemur-cendre-etole', 'chien', 'wear', 80, 3, 1, 222, 'lemur-cendre', 'corps'),
  ('lemur-cendre-creoles', 'chien', 'jewel', 25, 0, 1, 230, 'lemur-cendre', 'oreilles'),
  ('lemur-cendre-collier-couleurs', 'chien', 'jewel', 95, 4, 1, 232, 'lemur-cendre', 'cou'),
  ('lemur-cendre-spirale-queue', 'chien', 'jewel', 50, 2, 1, 231, 'lemur-cendre', 'queue'),
  ('lemur-cendre-manchettes', 'chien', 'jewel', 170, 7, 1, 233, 'lemur-cendre', 'pattes'),
  ('lemur-cendre-diademe-hibiscus', 'chien', 'jewel', 300, 11, 1, 234, 'lemur-cendre', 'tete'),
  ('lemur-roux-trottinette', 'chien', 'toy', 180, 8, 1, 204, 'lemur-roux', null),
  ('lemur-roux-ballon', 'chien', 'toy', 15, 0, 1, 200, 'lemur-roux', null),
  ('lemur-roux-djembe', 'chien', 'toy', 110, 5, 1, 203, 'lemur-roux', null),
  ('lemur-roux-banane', 'chien', 'toy', 30, 1, 1, 201, 'lemur-roux', null),
  ('lemur-roux-corde-sauter', 'chien', 'toy', 60, 3, 1, 202, 'lemur-roux', null),
  ('lemur-roux-trampoline', 'chien', 'decor', 280, 10, 1, 214, 'lemur-roux', null),
  ('lemur-roux-balancoire-pneu', 'chien', 'decor', 160, 7, 1, 213, 'lemur-roux', null),
  ('lemur-roux-panier', 'chien', 'decor', 50, 2, 1, 211, 'lemur-roux', null),
  ('lemur-roux-bascule', 'chien', 'decor', 90, 4, 1, 212, 'lemur-roux', null),
  ('lemur-roux-rondins', 'chien', 'decor', 25, 0, 1, 210, 'lemur-roux', null),
  ('lemur-roux-casquette', 'chien', 'wear', 20, 0, 1, 220, 'lemur-roux', 'tete'),
  ('lemur-roux-sweat', 'chien', 'wear', 80, 3, 1, 222, 'lemur-roux', 'corps'),
  ('lemur-roux-blouson', 'chien', 'wear', 240, 9, 1, 224, 'lemur-roux', 'corps'),
  ('lemur-roux-casque-audio', 'chien', 'wear', 140, 6, 1, 223, 'lemur-roux', 'tete'),
  ('lemur-roux-bob', 'chien', 'wear', 45, 1, 1, 221, 'lemur-roux', 'tete'),
  ('lemur-roux-grosse-chaine', 'chien', 'jewel', 300, 11, 1, 234, 'lemur-roux', 'cou'),
  ('lemur-roux-note', 'chien', 'jewel', 95, 4, 1, 232, 'lemur-roux', 'cou'),
  ('lemur-roux-perles-bois', 'chien', 'jewel', 25, 0, 1, 230, 'lemur-roux', 'pattes'),
  ('lemur-roux-clou-oreille', 'chien', 'jewel', 50, 2, 1, 231, 'lemur-roux', 'oreilles'),
  ('lemur-roux-anneau-queue', 'chien', 'jewel', 170, 7, 1, 233, 'lemur-roux', 'queue'),
  ('cygne-bateau', 'capybara', 'toy', 15, 0, 1, 200, 'cygne', null),
  ('cygne-bulles', 'capybara', 'toy', 30, 1, 1, 201, 'cygne', null),
  ('cygne-coquillage', 'capybara', 'toy', 180, 8, 1, 204, 'cygne', null),
  ('cygne-balle-perles', 'capybara', 'toy', 60, 3, 1, 202, 'cygne', null),
  ('cygne-libellule', 'capybara', 'toy', 110, 5, 1, 203, 'cygne', null),
  ('cygne-lit-coquillage', 'capybara', 'decor', 280, 10, 1, 214, 'cygne', null),
  ('cygne-fontaine', 'capybara', 'decor', 160, 7, 1, 213, 'cygne', null),
  ('cygne-nenuphar', 'capybara', 'decor', 50, 2, 1, 211, 'cygne', null),
  ('cygne-paravent', 'capybara', 'decor', 25, 0, 1, 210, 'cygne', null),
  ('cygne-pont', 'capybara', 'decor', 90, 4, 1, 212, 'cygne', null),
  ('cygne-tutu-plumes', 'capybara', 'wear', 240, 9, 1, 224, 'cygne', 'corps'),
  ('cygne-cape-lilas', 'capybara', 'wear', 140, 6, 1, 223, 'cygne', 'corps'),
  ('cygne-chaussons', 'capybara', 'wear', 20, 0, 1, 220, 'cygne', 'pattes'),
  ('cygne-cache-coeur', 'capybara', 'wear', 80, 3, 1, 222, 'cygne', 'corps'),
  ('cygne-bonnet-bain', 'capybara', 'wear', 45, 1, 1, 221, 'cygne', 'tete'),
  ('cygne-couronne', 'capybara', 'jewel', 300, 11, 1, 234, 'cygne', 'tete'),
  ('cygne-perles-eau', 'capybara', 'jewel', 95, 4, 1, 232, 'cygne', 'cou'),
  ('cygne-anneau-patte', 'capybara', 'jewel', 25, 0, 1, 230, 'cygne', 'pattes'),
  ('cygne-broche-libellule', 'capybara', 'jewel', 170, 7, 1, 233, 'cygne', 'broche'),
  ('cygne-peigne', 'capybara', 'jewel', 50, 2, 1, 231, 'cygne', 'tete'),
  ('caneton-canard', 'capybara', 'toy', 15, 0, 1, 200, 'caneton', null),
  ('caneton-sous-marin', 'capybara', 'toy', 180, 8, 1, 204, 'caneton', null),
  ('caneton-seau', 'capybara', 'toy', 60, 3, 1, 202, 'caneton', null),
  ('caneton-canne', 'capybara', 'toy', 110, 5, 1, 203, 'caneton', null),
  ('caneton-ballon', 'capybara', 'toy', 30, 1, 1, 201, 'caneton', null),
  ('caneton-phare', 'capybara', 'decor', 160, 7, 1, 213, 'caneton', null),
  ('caneton-cabine', 'capybara', 'decor', 90, 4, 1, 212, 'caneton', null),
  ('caneton-barque', 'capybara', 'decor', 50, 2, 1, 211, 'caneton', null),
  ('caneton-coffre', 'capybara', 'decor', 280, 10, 1, 214, 'caneton', null),
  ('caneton-ancre', 'capybara', 'decor', 25, 0, 1, 210, 'caneton', null),
  ('caneton-cire', 'capybara', 'wear', 240, 9, 1, 224, 'caneton', 'corps'),
  ('caneton-bonnet-marin', 'capybara', 'wear', 140, 6, 1, 223, 'caneton', 'tete'),
  ('caneton-mariniere', 'capybara', 'wear', 80, 3, 1, 222, 'caneton', 'corps'),
  ('caneton-bottes-corail', 'capybara', 'wear', 45, 1, 1, 221, 'caneton', 'pattes'),
  ('caneton-foulard-marin', 'capybara', 'wear', 20, 0, 1, 220, 'caneton', 'cou'),
  ('caneton-pendentif-ancre', 'capybara', 'jewel', 300, 11, 1, 234, 'caneton', 'cou'),
  ('caneton-collier-coquillages', 'capybara', 'jewel', 50, 2, 1, 231, 'caneton', 'cou'),
  ('caneton-bracelet-marin', 'capybara', 'jewel', 25, 0, 1, 230, 'caneton', 'pattes'),
  ('caneton-medaille-gouvernail', 'capybara', 'jewel', 170, 7, 1, 233, 'caneton', 'broche'),
  ('caneton-anneau-pirate', 'capybara', 'jewel', 95, 4, 1, 232, 'caneton', 'oreilles')
on conflict (id) do update set species = excluded.species, kind = excluded.kind, price = excluded.price, need_lessons = excluded.need_lessons,
  max_qty = excluded.max_qty, sort = excluded.sort, look = excluded.look, slot = excluded.slot;

-- ============================================================
--  036 : les notifications se taisent de 0 h à 7 h (avant : de 22 h à 8 h), à l'heure de chacun.
--  Demande de Glady, 22/12/2026. Rappels (claim_pushes) et farces (claim_prank) suivent la même règle,
--  écrite à un seul endroit : pour changer les heures, redéfinir _push_night.
--  Le reste de ces deux fonctions ne change pas depuis 032. Ne touche pas à la nuit de la santé (024).
--  Additif et relançable. À appliquer après 032 (ne pas recoller 032 ensuite, ou recoller 036 après).
-- ============================================================

-- Vrai quand on n'envoie rien. p_local : l'heure locale de la personne.
create or replace function public._push_night(p_local timestamp) returns boolean
language sql immutable set search_path = public as $$ select extract(hour from p_local) < 7 $$;

create or replace function public.claim_prank(p_user uuid, p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; pet public.pets; pr public.pranks;
begin
  select * into me from public.profiles where user_id = p_user;
  if not found or not exists (select 1 from public.push_subscriptions where user_id = p_user) then return null; end if;
  if public._push_night(p_now at time zone coalesce(nullif(me.tz, ''), 'Europe/Brussels')) then return null; end if;
  -- app ouverte (elle se signale toutes les 5 min) : la farce se voit à l'écran
  if me.active_at > p_now - interval '6 minutes' then return null; end if;

  select * into pr from public.pranks where to_id = p_user and resolved_at is null and not seen_to
   order by created_at desc limit 1;
  if not found then return null; end if;
  insert into public.push_log (user_id, kind, ref, sent_at) values (p_user, 'prank', pr.id::text, p_now)
  on conflict do nothing;
  if not found then return null; end if; -- déjà annoncée

  select * into pet from public.pets where owner_id = p_user;
  return json_build_object('user_id', p_user, 'kind', 'prank', 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                           'partner', (select name from public.profiles where user_id = pr.from_id));
end $$;

create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events; ill public.pet_illnesses;
  lt timestamp; today date; hunger real; love real;
  k text; r text; farce json; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences et maladies créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_illness(u.user_id);
    perform public._spawn_event(u.user_id);
    select * into pet from public.pets where owner_id = u.user_id;
    select * into ill from public.pet_illnesses where owner_id = u.user_id and cured_at is null;

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    continue when public._push_night(lt);
    -- une farce pas encore annoncée (envoi immédiat raté, nuit, app ouverte) : hors limites, seule à ce passage
    farce := public.claim_prank(u.user_id, p_now);
    if farce is not null then
      out := out || farce;
      continue;
    end if;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence et farce : 3 par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= 3
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   ill.id::text),
          (2, 'note',   (select n.id::text from public.notes n where n.to_id = u.user_id and n.opened_at is null
                          order by n.created_at desc limit 1)),
          (4, 'hungry', case when ill.id is null and hunger < 35 then pet.hunger_at::text end),
          (5, 'lonely', case when ill.id is null and love < 35 then pet.love_at::text end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end,
                                    'illness', case when k = 'sick' then ill.kind end);
  end loop;
  return array_to_json(out);
end $$;

revoke all on function public._push_night(timestamp), public.claim_prank(uuid, timestamptz), public.claim_pushes(timestamptz)
  from public, anon, authenticated;
grant execute on function public.claim_prank(uuid, timestamptz), public.claim_pushes(timestamptz) to service_role;

-- ============================================================
--  037 : un ancien animal choisit parmi les cinq compagnons (demande de Glady, 22/12/2026).
--  La 028 le limitait à ceux de son lieu. S'il change de lieu, les jouets et la déco de l'ancien n'y ont plus
--  leur place : ils sont remboursés en pièces, au prix de la boutique. Nom, xp, jauges, pièces, trousses et
--  portions restent. Toujours une seule fois (look null).
--  Additive et relançable ; à appliquer AVANT l'app (l'ancienne app continue de marcher).
-- ============================================================

create or replace function public.choose_look(p_look text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); ancien text; lieu text; rendu int := 0;
begin
  if p_look is null then raise exception 'apparence manquante'; end if;
  lieu := case
    when p_look in ('chat-blanc', 'chat-gris') then 'chat'
    when p_look in ('renard-vanille', 'renard-roux', 'alpaga-beige', 'alpaga-noir', 'lemur-cendre', 'lemur-roux') then 'chien'
    when p_look in ('cygne', 'caneton') then 'capybara' end;
  if lieu is null then raise exception 'apparence inconnue'; end if;

  -- verrou : deux appels en même temps ne remboursent pas deux fois
  select species into ancien from public.pets where owner_id = me and look is null for update;
  if not found then raise exception 'déjà choisi'; end if;
  update public.pets set species = lieu, look = p_look where owner_id = me;

  if ancien <> lieu then
    with partis as (
      delete from public.inventory i using public.shop_items s
       where i.user_id = me and s.id = i.item_id and s.species = ancien
      returning i.qty * s.price as valeur)
    select coalesce(sum(valeur), 0)::int into rendu from partis;
    update public.profiles set coins = coins + rendu where user_id = me;
    -- une urgence ou une farce mise en scène dans l'ancien décor s'arrête là, sans pénalité
    update public.pet_events set resolved_at = now(), outcome = 'saved' where owner_id = me and resolved_at is null;
    update public.pranks set resolved_at = now(), resolution = 'expired', seen_to = true where to_id = me and resolved_at is null;
  end if;
  return public.get_state();
end $$;

revoke all on function public.choose_look(text) from public, anon;
grant execute on function public.choose_look(text) to authenticated;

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

-- ============================================================
--  039 : le carnet de bord. Quand l'iPhone arrête la page en pleine utilisation, l'app l'envoie à l'ouverture
--  suivante (js/carnet.js) : écran ouvert, coup de folie en cours, durées, modèle du navigateur. Rien de personnel.
--  Gardé 30 jours, 20 par personne et par jour au plus. Personne ne peut le lire depuis l'app.
--  Lire : select at, info from public.app_stops order by at desc;
--  Additif et relançable. À appliquer avant ou après l'app (sans elle, les arrêts attendent sur l'appareil).
-- ============================================================
create table if not exists public.app_stops (
  id      bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  at      timestamptz not null default now(),
  info    jsonb not null
);
create index if not exists app_stops_user_at on public.app_stops (user_id, at);
alter table public.app_stops enable row level security;
revoke all on public.app_stops from public, anon, authenticated;

create or replace function public.note_stop(p_info jsonb) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_info is null or jsonb_typeof(p_info) <> 'object' or length(p_info::text) > 2000 then raise exception 'carnet illisible'; end if;
  delete from public.app_stops where at < now() - interval '30 days';
  if (select count(*) from public.app_stops where user_id = auth.uid() and at > now() - interval '1 day') >= 20 then return; end if;
  insert into public.app_stops (user_id, info) values (auth.uid(), p_info);
end $$;
revoke all on function public.note_stop(jsonb) from public, anon;
grant execute on function public.note_stop(jsonb) to authenticated;

-- ============================================================
--  041 : les lettres en avion. Une lettre est un simple message : plus de sens caché ni de traduction à deviner.
--  Pas encore ouverte, elle attend par terre chez l'autre ; ouverte (open_note, 010), elle va dans sa boîte à lettres.
--  Additif et relançable. À appliquer AVANT l'app. Les anciennes fonctions (send_note, answer_note) restent
--  pour les apps pas encore à jour ; les anciens mots doux gardent leur sens, montré dans la boîte.
--  _social_json : identique à 027, plus letters, letters_read et letters_out. Ne plus rejouer 010 ni 027 ensuite.
-- ============================================================
alter table public.notes alter column meaning drop not null;
create index if not exists notes_from on public.notes (from_id, created_at desc);

-- p_id : choisi par l'app et gardé avec le brouillon. Réponse perdue en route, l'app renvoie : la lettre n'est pas doublée.
create or replace function public.send_letter(p_id uuid, p_body text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; b text := public._note_text(p_body);
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_id is null then raise exception 'lettre invalide'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  if exists (select 1 from public.notes where id = p_id and from_id = auth.uid()) then return public.get_state(); end if;
  partner := public._partner_of(me);
  -- Dix avions par terre au plus : la pièce de l'autre n'est pas une corbeille à papier
  if (select count(*) from public.notes where from_id = me.user_id and to_id = partner.user_id and opened_at is null) >= 10 then
    raise exception 'attends qu''il ouvre tes lettres';
  end if;
  if exists (select 1 from public.notes where from_id = me.user_id and created_at > now() - interval '10 seconds') then
    raise exception 'une lettre à la fois';
  end if;
  insert into public.notes (id, pair_id, from_id, to_id, body) values (p_id, me.pair_id, me.user_id, partner.user_id, b);
  return public.get_state();
end $$;

-- L'ancien mot doux : la nouvelle app ne traduit plus, compter les lettres sans réponse bloquerait une app pas à jour
create or replace function public.send_note(p_body text, p_meaning text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; b text := public._note_text(p_body); m text := public._note_text(p_meaning);
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
  if (select count(*) from public.notes where from_id = me.user_id and opened_at is null) >= 10 then
    raise exception 'attends qu''il réponde à tes lettres';
  end if;
  if exists (select 1 from public.notes where from_id = me.user_id and created_at > now() - interval '30 seconds') then
    raise exception 'une lettre à la fois';
  end if;
  insert into public.notes (pair_id, from_id, to_id, body, meaning) values (me.pair_id, me.user_id, partner.user_id, b, m);
  return public.get_state();
end $$;

-- La boîte à lettres : celles que j'ai ouvertes, de la plus récente à la plus ancienne (100 au plus)
create or replace function public.my_letters() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', id, 'body', body, 'meaning', meaning, 'created_at', created_at) order by created_at desc), '[]'::json)
    from (select * from public.notes where to_id = auth.uid() and opened_at is not null order by created_at desc limit 100) n;
$$;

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
    ),
    -- Lettres en avion (041) : toutes celles qui attendent par terre, de la plus ancienne à la plus récente ;
    -- le nombre de lues (la boîte à lettres) ; mes lettres que l'autre n'a pas encore ouvertes
    'letters', (
      select coalesce(json_agg(json_build_object('id', id, 'body', body, 'created_at', created_at) order by created_at), '[]'::json)
        from public.notes where to_id = p_me and opened_at is null
    ),
    'letters_read', (select count(*) from public.notes where to_id = p_me and opened_at is not null),
    'letters_out', (
      select coalesce(json_agg(json_build_object('id', id, 'body', body, 'created_at', created_at) order by created_at), '[]'::json)
        from public.notes where from_id = p_me and opened_at is null
    )
  ) from public.profiles me where me.user_id = p_me;
$$;

revoke all on function public.send_letter(uuid, text), public.my_letters() from public, anon;
grant execute on function public.send_letter(uuid, text), public.my_letters() to authenticated;
revoke all on function public._social_json(uuid, uuid) from public, anon, authenticated;

-- Pas de notification pour les lettres (Glady, 24/12/2026, « pour l'instant ») : claim_pushes identique à 036, sans la
-- ligne « note ». Pour les remettre : la rajouter après « sick » (elle est dans 036), et redéployer la fonction notify.
-- 041 est donc aussi la dernière version de claim_pushes.
create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events; ill public.pet_illnesses;
  lt timestamp; today date; hunger real; love real;
  k text; r text; farce json; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences et maladies créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_illness(u.user_id);
    perform public._spawn_event(u.user_id);
    select * into pet from public.pets where owner_id = u.user_id;
    select * into ill from public.pet_illnesses where owner_id = u.user_id and cured_at is null;

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    continue when public._push_night(lt);
    -- une farce pas encore annoncée (envoi immédiat raté, nuit, app ouverte) : hors limites, seule à ce passage
    farce := public.claim_prank(u.user_id, p_now);
    if farce is not null then
      out := out || farce;
      continue;
    end if;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence et farce : 3 par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= 3
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   ill.id::text),
          (4, 'hungry', case when ill.id is null and hunger < 35 then pet.hunger_at::text end),
          (5, 'lonely', case when ill.id is null and love < 35 then pet.love_at::text end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end,
                                    'illness', case when k = 'sick' then ill.kind end);
  end loop;
  return array_to_json(out);
end $$;
revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;

-- ============================================================
--  042 : la mémoire des phrases (spec 2026-12-24-apprendre). Une ligne par personne et par phrase : niveau 1 à 5,
--  à revoir le, vue le, erreurs. La règle est celle de applyNote (js/memoire.js), refaite à l'identique :
--  changer les deux ensemble (tools/sql_memoire_test.mjs les compare).
--  Additif et relançable. À appliquer AVANT l'app (sans elle, la mémoire reste sur l'appareil).
-- ============================================================
create table if not exists public.phrase_memory (
  user_id uuid        not null references public.profiles (user_id) on delete cascade,
  key     text        not null,                     -- <langue>:<phraseKey du texte>
  level   smallint    not null check (level between 1 and 5),
  due_at  timestamptz not null,
  seen_at timestamptz not null,
  misses  int         not null default 0,
  primary key (user_id, key)
);
alter table public.phrase_memory enable row level security;
revoke all on public.phrase_memory from public, anon, authenticated;

create or replace function public.get_memory() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'profil manquant'; end if;
  return (select coalesce(json_agg(json_build_object('k', key, 'l', level, 'due', due_at, 'seen', seen_at, 'm', misses) order by key), '[]'::json)
            from public.phrase_memory where user_id = auth.uid());
end $$;

-- p_notes : [{ k, ok, kind, at (ms), from? }], dans l'ordre des réponses. Une note illisible est sautée, pas le lot :
-- sinon une seule bloquerait pour toujours la file de l'appareil.
-- p_now : l'heure des tests, écoutée pour service_role seulement (sinon on avancerait ses échéances à volonté).
create or replace function public.note_phrases(p_notes json, p_now timestamptz default null) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  uid    uuid := auth.uid();
  -- « role » reste celui de la requête, même ici (security definer ne change que current_user)
  t_now  timestamptz := coalesce(case when current_setting('role', true) = 'service_role' then p_now end, now());
  motif  constant text := '^(lingala|espagnol|anglais):p[0-9a-f]{8}$';
  jours  constant int[] := array[1, 3, 7, 16, 35];  -- INTERVALS
  n      json;
  k      text;
  ancien text;
  sorte  text;
  dit    timestamptz;  -- l'heure de la réponse, telle qu'envoyée
  vu     timestamptz;  -- la même, bornée
  r      public.phrase_memory;
  niveau int;
  lignes int;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if p_notes is null or json_typeof(p_notes) <> 'array' then raise exception 'lot illisible'; end if;
  if json_array_length(p_notes) > 80 then raise exception 'lot illisible'; end if;
  -- Un lot à la fois par personne : le verrou est sur le profil, car deux appareils qui créent la même phrase
  -- n'ont encore aucune ligne à verrouiller
  perform 1 from public.profiles where user_id = uid for no key update;
  if not found then raise exception 'profil manquant'; end if;
  select count(*) into lignes from public.phrase_memory where user_id = uid;

  for n in select value from json_array_elements(p_notes) loop
    continue when json_typeof(n) <> 'object';
    k := n->>'k'; ancien := n->>'from'; sorte := n->>'kind';
    continue when (k ~ motif and (ancien is null or ancien ~ motif) and sorte in ('see', 'build', 'seed')
                   and json_typeof(n->'ok') = 'boolean' and json_typeof(n->'at') = 'number') is not true;
    -- 1e13 ms = l'an 2286 : une heure absurde ne doit pas faire échouer la conversion
    dit := to_timestamp(least(greatest((n->>'at')::numeric, 0), 1e13) / 1000);
    -- En heures : « 7 jours » suivrait le changement d'heure du fuseau, pas la règle JS
    vu := least(t_now, greatest(t_now - interval '168 hours', dit));

    -- Phrase corrigée : sa ligne passe sous la nouvelle clé, sauf si celle-ci existe déjà
    if ancien is not null then
      update public.phrase_memory set key = k
       where user_id = uid and key = ancien
         and not exists (select 1 from public.phrase_memory where user_id = uid and key = k);
    end if;
    select * into r from public.phrase_memory where user_id = uid and key = k;

    if not found then
      continue when lignes >= 3000;
      lignes := lignes + 1;
      insert into public.phrase_memory (user_id, key, level, due_at, seen_at, misses) values (uid, k, 1,
        case when sorte = 'seed' then t_now + make_interval(hours => 24 * (('x' || right(k, 4))::bit(16)::int % 14))  -- seedDay
             when (n->>'ok')::boolean then vu + make_interval(hours => 24 * jours[1])
             else vu end,
        vu, case when sorte <> 'seed' and not (n->>'ok')::boolean then 1 else 0 end);
      continue;
    end if;

    continue when sorte = 'seed';                 -- l'amorçage ne crée que les lignes absentes
    continue when least(dit, vu) <= r.seen_at;    -- rejouée ou dépassée : un envoi tardif ne la rajeunit pas
    if not (n->>'ok')::boolean then
      update public.phrase_memory set level = greatest(1, r.level - 2), due_at = vu, seen_at = vu, misses = r.misses + 1
       where user_id = uid and key = k;
    elsif r.due_at > vu then                      -- réussie trop tôt : pas de bachotage
      update public.phrase_memory set seen_at = vu where user_id = uid and key = k;
    else
      niveau := greatest(r.level, least(r.level + 1, case sorte when 'see' then 2 else 5 end));  -- CAPS
      update public.phrase_memory set level = niveau, due_at = vu + make_interval(hours => 24 * jours[niveau]), seen_at = vu
       where user_id = uid and key = k;
    end if;
  end loop;
  return public.get_memory();
end $$;
revoke all on function public.get_memory(), public.note_phrases(json, timestamptz) from public, anon;
grant execute on function public.get_memory(), public.note_phrases(json, timestamptz) to authenticated;

-- ============================================================
--  Capy : les animaux grandissent (js/croissance.js)
--  L'âge se calcule dans l'app depuis l'xp. Un animal déjà là garde sa taille du jour : on note son xp d'aujourd'hui
--  (xp_avant), il grandit à partir de là. Les animaux nés après ont null et commencent bébés.
--  Relançable : l'xp n'est notée qu'à la création de la colonne. À coller juste APRÈS la mise en ligne de l'app :
--  un animal adopté entre-temps avec l'ancienne app aurait null et rapetisserait à l'arrivée de la nouvelle.
--  Dernière version de _pet_json : ne plus rejouer 031 sans repasser celle-ci.
-- ============================================================
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'pets' and column_name = 'xp_avant') then
    alter table public.pets add column xp_avant int;
    update public.pets set xp_avant = xp;
  end if;
end $$;

create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
        z text; ill public.pet_illnesses; done public.pet_illnesses;
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  select tz into z from public.profiles where user_id = p_owner;
  select * into ill from public.pet_illnesses where owner_id = p_owner and cured_at is null;
  select * into done from public.pet_illnesses
   where owner_id = p_owner and cured_at > now() - interval '20 minutes' order by cured_at desc limit 1;
  return json_build_object(
    'species', p.species,
    'look',    p.look,
    'salon',   p.salon,
    'name',    p.name,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    'xp_avant', p.xp_avant,
    'health',  round(public._health(p, now(), z))::int,
    'sick',    p.ill_since is not null,
    'illness', case when ill.id is null then null else json_build_object(
                 'id', ill.id, 'kind', ill.kind, 'cause', ill.cause, 'started_at', ill.started_at) end,
    -- la convalescence : guérie depuis moins de 20 min (le signe reste visible)
    'healed',  case when done.id is null then null else json_build_object(
                 'kind', done.kind, 'cured_at', done.cured_at, 'reward', done.reward) end
  );
end $$;
revoke all on function public._pet_json(uuid) from public, anon, authenticated;

-- ============================================================
--  044 : 5 rappels par jour au lieu de 3, et la faim et l'ennui se répètent chaque jour.
--  Demande de Glady, 24/12/2026. Avant : un seul rappel par « épisode » (jusqu'au prochain repas ou à la prochaine
--  caresse) : qui le ratait n'entendait plus parler de son animal.
--  Maintenant : une fois par jour tant que personne ne vient ; plus rien de neuf 7 jours après la dernière
--  ouverture de l'app (on n'insiste pas auprès de quelqu'un qui est parti).
--  Le reste de claim_pushes ne change pas depuis 041 : 044 en est la dernière version (ne plus rejouer 041 seule).
--  Additif et relançable. À appliquer après 041 ; rien à redéployer.
-- ============================================================

-- Rappels par jour et par personne (hors urgences et farces) : le seul endroit où changer ce nombre
create or replace function public._push_per_day() returns int
language sql immutable set search_path = public as $$ select 5 $$;
revoke all on function public._push_per_day() from public, anon, authenticated;

create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events; ill public.pet_illnesses;
  lt timestamp; today date; jour text; hunger real; love real;
  k text; r text; farce json; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences et maladies créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_illness(u.user_id);
    perform public._spawn_event(u.user_id);
    select * into pet from public.pets where owner_id = u.user_id;
    select * into ill from public.pet_illnesses where owner_id = u.user_id and cured_at is null;

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    -- faim et ennui : de nouveau chaque jour tant que personne ne vient, 7 jours après la dernière ouverture au plus
    jour := ' ' || least(today, (u.active_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date + 7);
    continue when public._push_night(lt);
    -- une farce pas encore annoncée (envoi immédiat raté, nuit, app ouverte) : hors limites, seule à ce passage
    farce := public.claim_prank(u.user_id, p_now);
    if farce is not null then
      out := out || farce;
      continue;
    end if;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence et farce : _push_per_day() par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= public._push_per_day()
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   ill.id::text),
          (4, 'hungry', case when ill.id is null and hunger < 35 then pet.hunger_at || jour end),
          (5, 'lonely', case when ill.id is null and love < 35 then pet.love_at || jour end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end,
                                    'illness', case when k = 'sick' then ill.kind end);
  end loop;
  return array_to_json(out);
end $$;
revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;

-- ============================================================
--  045 : revoir ses erreurs rapporte 5 pièces en tout (demande de Glady, 24/12/2026).
--  L'app le propose une seule fois après chaque séance. 5 pièces dès une bonne réponse, et l'xp des bonnes réponses,
--  comme feed() ; même anti-spam : une récompense toutes les 20 s, toutes séances confondues.
--  À coller AVANT de mettre l'app en ligne. Additif et relançable.
-- ============================================================
create or replace function public.feed_errors(correct int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; n int := greatest(0, least(coalesce(correct, 0), 10));
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if n > 0 and not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'feed' and created_at > now() - interval '20 seconds'
  ) then
    update public.pets set xp = xp + n where owner_id = me.user_id;
    update public.profiles set coins = coins + 5 where user_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'feed', n);
  end if;
  return public.get_state();
end $$;
revoke all on function public.feed_errors(int) from public, anon;
grant execute on function public.feed_errors(int) to authenticated;

-- ============================================================
--  046 : le niveau d'une leçon, une note sur 15 qui monte et qui descend (règle de Glady, 24/12/2026 ;
--  spec 2026-12-24-notes-des-lecons). L'app calcule (js/notes.js), le serveur garde : par leçon, la plus récente gagne.
--  12 sur 15 réussit la leçon, comme 8 sur 10 ; une leçon réussie ne se referme jamais.
--  Additif et relançable. À appliquer AVANT l'app (sans elle, les notes restent sur l'appareil).
-- ============================================================
alter table public.lesson_progress
  add column if not exists note     smallint check (note between 0 and 15),
  add column if not exists misses   text[] not null default '{}',   -- erreurs pas encore rattrapées : « construire:p12ab34cd »
  add column if not exists exos     jsonb  not null default '{}',   -- exercices faits, par sorte
  add column if not exists noted_at timestamptz;

create or replace function public.get_progress() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('lesson_id', lesson_id, 'best', best, 'passed', passed_at is not null,
                                             'note', note, 'misses', misses, 'exos', exos, 'noted_at', noted_at)), '[]'::json)
    from public.lesson_progress where user_id = auth.uid();
$$;

-- p_notes : [{ lesson, n, e: [erreurs], t: { sorte: nombre }, at (ms) }]. Une note illisible est sautée, pas le lot :
-- sinon une seule bloquerait pour toujours celles de l'appareil.
create or replace function public.note_lessons(p_notes json) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  uid    uuid := auth.uid();
  forme  constant text := '^(sens|dire|construire|traduire|paires|grammaire|phrase):p[0-9a-f]{8}(,p[0-9a-f]{8}){0,4}$'; -- FORME de js/notes.js
  x      jsonb;
  vu     timestamptz;
  pts    int;
  lignes int;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if p_notes is null or json_typeof(p_notes) <> 'array' then raise exception 'lot illisible'; end if;
  if json_array_length(p_notes) > 60 then raise exception 'lot illisible'; end if;
  perform 1 from public.profiles where user_id = uid for no key update; -- un lot à la fois par personne
  if not found then raise exception 'profil manquant'; end if;
  select count(*) into lignes from public.lesson_progress where user_id = uid;

  for x in select value::jsonb from json_array_elements(p_notes) loop
    continue when jsonb_typeof(x) <> 'object';
    continue when ((x->>'lesson') ~ '^[a-z]{2,3}-[a-z0-9-]{1,40}$' and jsonb_typeof(x->'n') = 'number' and jsonb_typeof(x->'at') = 'number'
                   and jsonb_typeof(x->'e') = 'array' and jsonb_typeof(x->'t') = 'object') is not true;
    continue when (x->>'n') !~ '^[0-9]{1,2}$' or (x->>'n')::int > 15 or jsonb_array_length(x->'e') > 40;
    continue when exists (select 1 from jsonb_array_elements(x->'e') m where jsonb_typeof(m) <> 'string' or (m #>> '{}') !~ forme);
    continue when exists (select 1 from jsonb_each(x->'t') s where s.key not in ('sens', 'dire', 'construire', 'traduire', 'paires', 'grammaire')
                                                                or jsonb_typeof(s.value) <> 'number');
    pts := (x->>'n')::int;
    vu  := least(now(), to_timestamp(least(greatest((x->>'at')::numeric, 0), 1e13) / 1000)); -- 1e13 ms : l'an 2286
    if not exists (select 1 from public.lesson_progress where user_id = uid and lesson_id = x->>'lesson') then
      continue when lignes >= 300;
      lignes := lignes + 1;
    end if;
    insert into public.lesson_progress as lp (user_id, lesson_id, best, passed_at, note, misses, exos, noted_at)
    values (uid, x->>'lesson', round(pts / 1.5), case when pts >= 12 then now() end, pts,
            array(select jsonb_array_elements_text(x->'e')), x->'t', vu)
    on conflict (user_id, lesson_id) do update
      set best = greatest(lp.best, excluded.best), passed_at = coalesce(lp.passed_at, excluded.passed_at),
          note = excluded.note, misses = excluded.misses, exos = excluded.exos, noted_at = excluded.noted_at, updated_at = now()
      where lp.noted_at is null or excluded.noted_at > lp.noted_at;
  end loop;
  return public.get_progress();
end $$;
revoke all on function public.get_progress(), public.note_lessons(json) from public, anon;
grant execute on function public.get_progress(), public.note_lessons(json) to authenticated;

-- ============================================================
--  047 : la mémoire de chaque exercice (le coach, spec 2026-12-24-coach). Chaque phrase garde la trace de ses 12
--  dernières réponses : « <sorte><résultat>:<seconde> » (c2:1766600000), résultat 2 juste du premier coup, 1 au deuxième
--  essai, 0 ratée. Une trace se fusionne par sorte et seconde, le meilleur résultat gardé : un lot rejoué ne change rien.
--  Même règle que applyNote (js/memoire.js) : changer les deux ensemble (tools/sql_memoire_test.mjs les compare).
--  Additif et relançable. À appliquer AVANT l'app. Remplace note_phrases et get_memory de la 042 (ne plus rejouer 042 seule).
-- ============================================================
alter table public.phrase_memory add column if not exists hist text[] not null default '{}';

create or replace function public._hist_plus(p_hist text[], p_mot text) returns text[]
language sql immutable set search_path = public as $$
  with mots as (
    select distinct on (left(m, 1), split_part(m, ':', 2)) m, split_part(m, ':', 2)::bigint as sec
      from unnest(p_hist || p_mot) m
     order by left(m, 1), split_part(m, ':', 2), substr(m, 2, 1) desc
  ), derniers as (select m, sec from mots order by sec desc, m collate "C" desc limit 12)
  select array_agg(m order by sec, m collate "C") from derniers;
$$;
revoke all on function public._hist_plus(text[], text) from public, anon, authenticated;

create or replace function public.get_memory() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'profil manquant'; end if;
  return (select coalesce(json_agg(json_build_object('k', key, 'l', level, 'due', due_at, 'seen', seen_at, 'm', misses, 'h', hist) order by key), '[]'::json)
            from public.phrase_memory where user_id = auth.uid());
end $$;

-- p_notes : [{ k, ok, kind, at (ms), from?, x?, r? }], dans l'ordre des réponses ; x et r : la trace (sorte d'exercice, résultat). Une note illisible est sautée, pas le lot :
-- sinon une seule bloquerait pour toujours la file de l'appareil.
-- p_now : l'heure des tests, écoutée pour service_role seulement (sinon on avancerait ses échéances à volonté).
create or replace function public.note_phrases(p_notes json, p_now timestamptz default null) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  uid    uuid := auth.uid();
  -- « role » reste celui de la requête, même ici (security definer ne change que current_user)
  t_now  timestamptz := coalesce(case when current_setting('role', true) = 'service_role' then p_now end, now());
  motif  constant text := '^(lingala|espagnol|anglais):p[0-9a-f]{8}$';
  jours  constant int[] := array[1, 3, 7, 16, 35];  -- INTERVALS
  n      json;
  k      text;
  ancien text;
  sorte  text;
  dit    timestamptz;  -- l'heure de la réponse, telle qu'envoyée
  vu     timestamptz;  -- la même, bornée
  r      public.phrase_memory;
  mot    text;         -- la trace, « c2:1766600000 »
  niveau int;
  lignes int;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if p_notes is null or json_typeof(p_notes) <> 'array' then raise exception 'lot illisible'; end if;
  if json_array_length(p_notes) > 80 then raise exception 'lot illisible'; end if;
  -- Un lot à la fois par personne : le verrou est sur le profil, car deux appareils qui créent la même phrase
  -- n'ont encore aucune ligne à verrouiller
  perform 1 from public.profiles where user_id = uid for no key update;
  if not found then raise exception 'profil manquant'; end if;
  select count(*) into lignes from public.phrase_memory where user_id = uid;

  for n in select value from json_array_elements(p_notes) loop
    continue when json_typeof(n) <> 'object';
    k := n->>'k'; ancien := n->>'from'; sorte := n->>'kind';
    continue when (k ~ motif and (ancien is null or ancien ~ motif) and sorte in ('see', 'build', 'seed', 'fix')
                   and json_typeof(n->'ok') = 'boolean' and json_typeof(n->'at') = 'number') is not true;
    -- 1e13 ms = l'an 2286 : une heure absurde ne doit pas faire échouer la conversion
    dit := to_timestamp(least(greatest((n->>'at')::numeric, 0), 1e13) / 1000);
    -- En heures : « 7 jours » suivrait le changement d'heure du fuseau, pas la règle JS
    vu := least(t_now, greatest(t_now - interval '168 hours', dit));

    -- Phrase corrigée : sa ligne passe sous la nouvelle clé, sauf si celle-ci existe déjà
    if ancien is not null then
      update public.phrase_memory set key = k
       where user_id = uid and key = ancien
         and not exists (select 1 from public.phrase_memory where user_id = uid and key = k);
    end if;
    select * into r from public.phrase_memory where user_id = uid and key = k;
    mot := case when (n->>'x') ~ '^[sdctpg]$' and (n->>'r') ~ '^[012]$'
                then (n->>'x') || (n->>'r') || ':' || floor(extract(epoch from vu))::bigint end;

    if r.key is null then
      continue when lignes >= 3000 or sorte = 'fix';
      lignes := lignes + 1;
      insert into public.phrase_memory (user_id, key, level, due_at, seen_at, misses, hist) values (uid, k, 1,
        case when sorte = 'seed' then t_now + make_interval(hours => 24 * (('x' || right(k, 4))::bit(16)::int % 14))  -- seedDay
             when (n->>'ok')::boolean then vu + make_interval(hours => 24 * jours[1])
             else vu end,
        vu, case when sorte <> 'seed' and not (n->>'ok')::boolean then 1 else 0 end,
        case when mot is null then '{}' else array[mot] end);
      continue;
    end if;

    continue when sorte = 'seed';                 -- l'amorçage ne crée que les lignes absentes
    -- La trace d'abord : une réponse dépassée pour l'échéance compte quand même dans l'historique
    if mot is not null then
      update public.phrase_memory set hist = public._hist_plus(r.hist, mot) where user_id = uid and key = k;
    end if;
    continue when sorte = 'fix';                  -- réussie au deuxième essai : la trace seulement
    continue when least(dit, vu) <= r.seen_at;    -- rejouée ou dépassée : un envoi tardif ne la rajeunit pas
    if not (n->>'ok')::boolean then
      update public.phrase_memory set level = greatest(1, r.level - 2), due_at = vu, seen_at = vu, misses = r.misses + 1
       where user_id = uid and key = k;
    elsif r.due_at <= r.seen_at and vu - r.seen_at < interval '1 hour' then
      null;                                       -- on vient de lire la correction : la phrase reste à revoir
    elsif r.due_at > vu then                      -- réussie trop tôt : pas de bachotage
      update public.phrase_memory set seen_at = vu where user_id = uid and key = k;
    else
      niveau := greatest(r.level, least(r.level + 1, case sorte when 'see' then 2 else 5 end));  -- CAPS
      update public.phrase_memory set level = niveau, due_at = vu + make_interval(hours => 24 * jours[niveau]), seen_at = vu
       where user_id = uid and key = k;
    end if;
  end loop;
  return public.get_memory();
end $$;
revoke all on function public.get_memory(), public.note_phrases(json, timestamptz) from public, anon;
grant execute on function public.get_memory(), public.note_phrases(json, timestamptz) to authenticated;


-- ============================================================
--  048 : sécurité, avant de montrer Capy à des inconnus (audit du 24/12/2026).
--  1. Notifications : seules les adresses des vrais services de push (Apple, Google, Mozilla, Microsoft) sont
--     gardées. Avant, un inscrit pouvait donner n'importe quelle adresse web, que notre serveur allait appeler.
--  2. feed / feed_errors : une récompense à la fois (verrou sur le profil ; dix appels simultanés en donnaient jusqu'à neuf),
--     et 100 par 24 h au plus : personne n'apprend autant, un script s'arrête là.
--  3. complete_lesson : 300 leçons par personne au plus, comme note_lessons (sinon un script remplit la base).
--  4. Code d'invitation tiré par un hasard imprévisible (random() se devine).
--  5. Une nouvelle table ne donne plus aucun droit d'office aux visiteurs ni aux inscrits.
--  Rien ne change pour l'app en ligne : à coller avant ou après elle. Additif et relançable.
--  048 est la dernière version de feed, feed_errors, complete_lesson et create_pair.
-- ============================================================

-- 1. Le « / » juste après le nom compte : https://fcm.googleapis.com@pirate.com/ est refusé
alter table public.push_subscriptions drop constraint if exists push_subscriptions_service_check;
alter table public.push_subscriptions add constraint push_subscriptions_service_check check (
  endpoint ~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|jmt17\.google\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/');

-- 2.
create or replace function public._rewards_per_day() returns int language sql immutable set search_path = public as $$ select 100 $$;
revoke all on function public._rewards_per_day() from public, anon, authenticated;

-- Une récompense est due : aucune depuis 20 s, moins de 100 depuis 24 h. À appeler profil verrouillé.
create or replace function public._reward_due(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select count(*) < public._rewards_per_day() and coalesce(max(created_at), '-infinity'::timestamptz) <= now() - interval '20 seconds'
    from public.events where actor_id = p_user and kind = 'feed' and created_at > now() - interval '24 hours';
$$;
revoke all on function public._reward_due(uuid) from public, anon, authenticated;

create or replace function public.feed(correct int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; n int := greatest(0, least(coalesce(correct, 0), 10));
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if n > 0 and public._reward_due(me.user_id) then
    update public.pets set xp = xp + n where owner_id = me.user_id;
    update public.profiles set coins = coins + 2 * n where user_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'feed', n);
  end if;
  return public.get_state();
end $$;
revoke all on function public.feed(int) from public, anon;
grant execute on function public.feed(int) to authenticated;

create or replace function public.feed_errors(correct int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; n int := greatest(0, least(coalesce(correct, 0), 10));
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if n > 0 and public._reward_due(me.user_id) then
    update public.pets set xp = xp + n where owner_id = me.user_id;
    update public.profiles set coins = coins + 5 where user_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'feed', n);
  end if;
  return public.get_state();
end $$;
revoke all on function public.feed_errors(int) from public, anon;
grant execute on function public.feed_errors(int) to authenticated;

-- 3.
create or replace function public.complete_lesson(p_lesson text, p_good int, p_total int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  n int := greatest(1, least(coalesce(p_total, 10), 20));
  g int := greatest(0, least(coalesce(p_good, 0), n));
  score smallint := round(10.0 * g / n);
  k int;
begin
  perform 1 from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'pas de profil'; end if;
  if not exists (select 1 from public.lesson_progress where user_id = auth.uid() and lesson_id = p_lesson)
     and (select count(*) from public.lesson_progress where user_id = auth.uid()) >= 300 then
    raise exception 'trop de leçons';
  end if;
  insert into public.lesson_progress as lp (user_id, lesson_id, best, passed_at)
  values (auth.uid(), p_lesson, score, case when score >= 8 then now() end)
  on conflict (user_id, lesson_id) do update
    set best = greatest(lp.best, excluded.best),
        passed_at = coalesce(lp.passed_at, excluded.passed_at),
        updated_at = now();
  if score >= 8 then
    -- au plus un jeton (et un bouclier) par leçon toutes les 12 h
    update public.lesson_progress set last_pass_at = now()
     where user_id = auth.uid() and lesson_id = p_lesson
       and (last_pass_at is null or last_pass_at <= now() - interval '12 hours');
    get diagnostics k = row_count;
    if k = 1 then
      update public.profiles set action_tokens = least(3, action_tokens + 1), shield_at = now()
       where user_id = auth.uid();
    end if;
  end if;
  return public.get_progress();
end $$;
revoke all on function public.complete_lesson(text, int, int) from public, anon;
grant execute on function public.complete_lesson(text, int, int) to authenticated;

-- 4. gen_random_uuid() : tirage cryptographique ; ses 6 premiers octets sont entièrement au hasard
create or replace function public.create_pair() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; new_pair uuid; new_code text; hasard text; alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; i int;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if me.pair_id is not null and exists (
    select 1 from public.profiles where pair_id = me.pair_id and user_id <> me.user_id
  ) then raise exception 'déjà relié'; end if;
  loop
    new_code := '';
    hasard := replace(gen_random_uuid()::text, '-', '');
    for i in 1..6 loop
      new_code := new_code || substr(alphabet, 1 + ('x' || substr(hasard, 2 * i - 1, 2))::bit(8)::int % length(alphabet), 1);
    end loop;
    exit when not exists (select 1 from public.pairs where code = new_code);
  end loop;
  if me.pair_id is null then
    insert into public.pairs (code, code_expires_at) values (new_code, now() + interval '15 minutes')
    returning id into new_pair;
    update public.profiles set pair_id = new_pair, slot = 1 where user_id = me.user_id;
  else
    -- déjà une paire en attente : on renouvelle juste le code
    update public.pairs set code = new_code, code_expires_at = now() + interval '15 minutes' where id = me.pair_id;
  end if;
  return public.get_state();
end $$;
revoke all on function public.create_pair() from public, anon;
grant execute on function public.create_pair() to authenticated;

-- 5.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- ============================================================
--  049 : supprimer son compte (spec 2026-12-24-supprimer-compte). Immédiat et définitif.
--  Lié : la paire est d'abord dissoute comme « se délier » (leave_pair) : un duel en cours rend sa mise, l'autre garde tout.
--  Puis la ligne de auth.users est effacée, et toutes les tables suivent (on delete cascade) : une nouvelle table
--  rattachée à une personne doit faire pareil (tests/compte.test.mjs le vérifie).
--  Le mot de passe est redemandé par l'app (src/lib/compte.ts). Additif et relançable. À appliquer AVANT l'app.
-- ============================================================
create or replace function public.delete_account() returns void
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  perform 1 from public.profiles where user_id = uid for update; -- l'autre part au même instant : relire le lien une fois son départ fini
  if exists (select 1 from public.profiles where user_id = uid and pair_id is not null) then
    perform public.leave_pair();
  end if;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

-- ============================================================
--  050 : où passe leur temps (spec 2026-12-25-usage). Une ligne par visite de l'app : écrans ouverts, secondes
--  passées, exercices où l'on s'arrête (js/usage.js). Jamais de texte tapé, de lettre ni de voix.
--  Rien sans un oui (profiles.usage_ok : null pas demandé, true, false). Dire non efface tout, et une visite commencée
--  avant le dernier oui (usage_since) est refusée : une copie restée sur un téléphone ne fait pas revenir l'effacé.
--  Gardé 90 jours (aussi chaque nuit : supabase/cron/usage_purge.sql, à coller une fois).
--  Additif et relançable. À appliquer AVANT l'app (sans elle, l'app ne demande rien et ne note rien).
-- ============================================================
alter table public.profiles add column if not exists usage_ok boolean;
alter table public.profiles add column if not exists usage_since timestamptz;

create table if not exists public.app_visits (
  user_id uuid not null references auth.users (id) on delete cascade,
  id      uuid not null,                       -- choisi par l'app : une visite renvoyée se remplace
  at      timestamptz not null,                -- son début, à l'heure du serveur
  rev     int not null,                        -- une copie plus ancienne arrivée tard n'écrase pas la récente
  info    jsonb not null,
  primary key (user_id, id)
);
create index if not exists app_visits_at on public.app_visits (at);
alter table public.app_visits enable row level security;
revoke all on public.app_visits from public, anon, authenticated;

create or replace function public.my_usage() returns boolean
language sql stable security definer set search_path = public as $$
  select usage_ok from public.profiles where user_id = auth.uid()
$$;

create or replace function public.set_usage(p_ok boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_ok is null then raise exception 'réponse illisible'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update; -- une visite en route attend, puis se voit refusée
  if not found then raise exception 'profil manquant'; end if;
  if me.usage_ok is distinct from p_ok then
    update public.profiles set usage_ok = p_ok, usage_since = case when p_ok then now() end where user_id = me.user_id;
  end if;
  if not p_ok then delete from public.app_visits where user_id = me.user_id; end if;
  return p_ok;
end $$;

-- p_age : secondes depuis le début de la visite, comptées par l'appareil (son heure peut être fausse, pas sa durée).
-- false : pas d'accord, ou visite d'avant l'accord ; l'app oublie alors ce qu'elle gardait.
create or replace function public.save_visit(p_id uuid, p_rev int, p_age int, p_info jsonb) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; debut timestamptz;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_id is null or p_rev is null or p_info is null or jsonb_typeof(p_info) <> 'object' or length(p_info::text) > 60000 then
    raise exception 'visite illisible';
  end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found or me.usage_ok is not true then return false; end if;
  delete from public.app_visits where at < now() - interval '90 days';
  select at into debut from public.app_visits where user_id = me.user_id and id = p_id;
  if debut is null then
    debut := now() - make_interval(secs => least(greatest(coalesce(p_age, 0), 0), 7 * 86400));
    if debut < me.usage_since - interval '10 seconds' then return false; end if; -- la réponse au oui a pu tarder un peu
    if (select count(*) from public.app_visits where user_id = me.user_id and at > now() - interval '1 day') >= 100 then return true; end if;
  end if;
  insert into public.app_visits as v (user_id, id, at, rev, info) values (me.user_id, p_id, debut, p_rev, p_info)
  on conflict (user_id, id) do update set rev = excluded.rev, info = excluded.info where excluded.rev > v.rev;
  return true;
end $$;

revoke all on function public.my_usage(), public.set_usage(boolean), public.save_visit(uuid, int, int, jsonb) from public, anon;
grant execute on function public.my_usage(), public.set_usage(boolean), public.save_visit(uuid, int, int, jsonb) to authenticated;

-- ============================================================
--  051 : où, et sur quel appareil (spec 2026-12-25-ou-quand-quoi). Une visite peut porter en plus le lieu (pays, ville
--  estimée), la taille d'écran ou le modèle, et le fuseau. Le premier oui (050) ne le disait pas : profiles.usage_lieu
--  (null pas demandé, true, false) le note à part, et sans lui le serveur retire ces champs. Dire non au lieu ne coupe pas le reste.
--  L'adresse IP n'est jamais gardée : la fonction `lieu` la fait chercher, puis l'oublie.
--  Additif et relançable. À appliquer AVANT la fonction `lieu` et l'app. Ensuite, ne plus rejouer 050 seule
--  (elle remettrait un save_visit qui ne retire rien).
-- ============================================================
alter table public.profiles add column if not exists usage_lieu boolean;
alter table public.profiles add column if not exists lieu_at timestamptz; -- dernière recherche

create or replace function public.usage_accords() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('ok', usage_ok, 'lieu', usage_lieu) from public.profiles where user_id = auth.uid()
$$;

-- Les apps pas à jour : leur oui ne parle pas du lieu, leur non efface tout
create or replace function public.set_usage(p_ok boolean) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_ok is null then raise exception 'réponse illisible'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update; -- une visite en route attend, puis se voit refusée
  if not found then raise exception 'profil manquant'; end if;
  if me.usage_ok is distinct from p_ok then
    update public.profiles set usage_ok = p_ok, usage_since = case when p_ok then now() end, usage_lieu = null where user_id = me.user_id;
  end if;
  if not p_ok then delete from public.app_visits where user_id = me.user_id; end if;
  return p_ok;
end $$;

-- La réponse à la fiche qui parle du lieu. Oui : tout. Non : le lieu seulement si on avait déjà dit oui au reste, sinon rien du tout.
create or replace function public.reponds_lieu(p_ok boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_ok is null then raise exception 'réponse illisible'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if p_ok or me.usage_ok is not true then perform public.set_usage(p_ok); end if;
  update public.profiles set usage_lieu = p_ok where user_id = me.user_id;
  return public.usage_accords();
end $$;

-- Avant chaque recherche : l'accord, et une seule toutes les 2 minutes par personne
create or replace function public.claim_lieu() returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  update public.profiles set lieu_at = now()
   where user_id = auth.uid() and usage_ok and usage_lieu and (lieu_at is null or lieu_at < now() - interval '2 minutes');
  return found;
end $$;

create or replace function public.save_visit(p_id uuid, p_rev int, p_age int, p_info jsonb) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; debut timestamptz;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_id is null or p_rev is null or p_info is null or jsonb_typeof(p_info) <> 'object' or length(p_info::text) > 60000 then
    raise exception 'visite illisible';
  end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found or me.usage_ok is not true then return false; end if;
  delete from public.app_visits where at < now() - interval '90 days';
  select at into debut from public.app_visits where user_id = me.user_id and id = p_id;
  if debut is null then
    debut := now() - make_interval(secs => least(greatest(coalesce(p_age, 0), 0), 7 * 86400));
    if debut < me.usage_since - interval '10 seconds' then return false; end if; -- la réponse au oui a pu tarder un peu
    if (select count(*) from public.app_visits where user_id = me.user_id and at > now() - interval '1 day') >= 100 then return true; end if;
  end if;
  if me.usage_lieu is not true then p_info := p_info - '{lieu,ecran,modele,tz}'::text[]; end if;
  insert into public.app_visits as v (user_id, id, at, rev, info) values (me.user_id, p_id, debut, p_rev, p_info)
  on conflict (user_id, id) do update set rev = excluded.rev, info = excluded.info where excluded.rev > v.rev;
  return true;
end $$;

revoke all on function public.usage_accords(), public.set_usage(boolean), public.reponds_lieu(boolean), public.claim_lieu(), public.save_visit(uuid, int, int, jsonb) from public, anon;
grant execute on function public.usage_accords(), public.set_usage(boolean), public.reponds_lieu(boolean), public.claim_lieu(), public.save_visit(uuid, int, int, jsonb) to authenticated;

-- ============================================================
--  052 : une farce prévient toujours tout de suite, même app ouverte.
--  Avant (032) : rien si l'app avait donné signe de vie depuis moins de 6 min, « la farce se voit à l'écran ».
--  C'est faux pendant une leçon ou une révision, et l'app a pu être refermée juste après s'être signalée.
--  Constaté le 25/12/2026 : Christina, en pleine révision, n'a pas été prévenue de la farce de Glady ;
--  lui, app fermée, l'a été de la sienne dix minutes plus tard.
--  Restent : la nuit (0 h à 7 h, elle attend), une seule fois par farce, rien si elle est vue, finie ou bloquée.
--  Les autres rappels attendent toujours 30 min après la dernière ouverture (claim_pushes, 044, inchangée).
--  052 est la dernière version de claim_prank : ne plus rejouer 036 seule.
--  Additif et relançable. À appliquer après 036 ; rien à redéployer.
-- ============================================================
create or replace function public.claim_prank(p_user uuid, p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; pet public.pets; pr public.pranks;
begin
  select * into me from public.profiles where user_id = p_user;
  if not found or not exists (select 1 from public.push_subscriptions where user_id = p_user) then return null; end if;
  if public._push_night(p_now at time zone coalesce(nullif(me.tz, ''), 'Europe/Brussels')) then return null; end if;

  select * into pr from public.pranks where to_id = p_user and resolved_at is null and not seen_to
   order by created_at desc limit 1;
  if not found then return null; end if;
  insert into public.push_log (user_id, kind, ref, sent_at) values (p_user, 'prank', pr.id::text, p_now)
  on conflict do nothing;
  if not found then return null; end if; -- déjà annoncée

  select * into pet from public.pets where owner_id = p_user;
  return json_build_object('user_id', p_user, 'kind', 'prank', 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                           'partner', (select name from public.profiles where user_id = pr.from_id));
end $$;

revoke all on function public.claim_prank(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.claim_prank(uuid, timestamptz) to service_role;

-- ============================================================
--  053 : la leçon en deux moitiés (choix de Glady, 25/12/2026 ; spec 2026-12-25-lecon-deux-moities).
--  1. note_lessons accepte trois sortes d'exercice de plus dans les erreurs et les comptes : ecouter, completer, ecrire
--     (sans elle, la base sautait ces notes sans rien dire : elles étaient perdues). Repart de la 046.
--  2. claim_pushes : une moitié de leçon, payée à la pause par un repas (events kind = 'feed'), compte comme la leçon du
--     jour : pas de rappel le soir. Repart de la 044, rien d'autre ne change.
--  3. note_phrases accepte les lettres de trace e, m et w (écouter, compléter, écrire) : sans elle, la trace d'une dictée
--     n'était pas gardée et le coach ne la voyait pas. Repart de la 047.
--  053 est la dernière version de note_lessons, note_phrases et claim_pushes : ne plus rejouer 044, 046 ni 047 seules.
--  Additif et relançable. À appliquer AVANT l'app. Rien à redéployer.
-- ============================================================
-- p_notes : [{ lesson, n, e: [erreurs], t: { sorte: nombre }, at (ms) }]. Une note illisible est sautée, pas le lot :
-- sinon une seule bloquerait pour toujours celles de l'appareil.
create or replace function public.note_lessons(p_notes json) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  uid    uuid := auth.uid();
  forme  constant text := '^(sens|dire|construire|traduire|paires|grammaire|ecouter|completer|ecrire|phrase):p[0-9a-f]{8}(,p[0-9a-f]{8}){0,4}$'; -- FORME de js/notes.js
  x      jsonb;
  vu     timestamptz;
  pts    int;
  lignes int;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if p_notes is null or json_typeof(p_notes) <> 'array' then raise exception 'lot illisible'; end if;
  if json_array_length(p_notes) > 60 then raise exception 'lot illisible'; end if;
  perform 1 from public.profiles where user_id = uid for no key update; -- un lot à la fois par personne
  if not found then raise exception 'profil manquant'; end if;
  select count(*) into lignes from public.lesson_progress where user_id = uid;

  for x in select value::jsonb from json_array_elements(p_notes) loop
    continue when jsonb_typeof(x) <> 'object';
    continue when ((x->>'lesson') ~ '^[a-z]{2,3}-[a-z0-9-]{1,40}$' and jsonb_typeof(x->'n') = 'number' and jsonb_typeof(x->'at') = 'number'
                   and jsonb_typeof(x->'e') = 'array' and jsonb_typeof(x->'t') = 'object') is not true;
    continue when (x->>'n') !~ '^[0-9]{1,2}$' or (x->>'n')::int > 15 or jsonb_array_length(x->'e') > 40;
    continue when exists (select 1 from jsonb_array_elements(x->'e') m where jsonb_typeof(m) <> 'string' or (m #>> '{}') !~ forme);
    continue when exists (select 1 from jsonb_each(x->'t') s where s.key not in ('sens', 'dire', 'construire', 'traduire', 'paires', 'grammaire', 'ecouter', 'completer', 'ecrire')
                                                                or jsonb_typeof(s.value) <> 'number');
    pts := (x->>'n')::int;
    vu  := least(now(), to_timestamp(least(greatest((x->>'at')::numeric, 0), 1e13) / 1000)); -- 1e13 ms : l'an 2286
    if not exists (select 1 from public.lesson_progress where user_id = uid and lesson_id = x->>'lesson') then
      continue when lignes >= 300;
      lignes := lignes + 1;
    end if;
    insert into public.lesson_progress as lp (user_id, lesson_id, best, passed_at, note, misses, exos, noted_at)
    values (uid, x->>'lesson', round(pts / 1.5), case when pts >= 12 then now() end, pts,
            array(select jsonb_array_elements_text(x->'e')), x->'t', vu)
    on conflict (user_id, lesson_id) do update
      set best = greatest(lp.best, excluded.best), passed_at = coalesce(lp.passed_at, excluded.passed_at),
          note = excluded.note, misses = excluded.misses, exos = excluded.exos, noted_at = excluded.noted_at, updated_at = now()
      where lp.noted_at is null or excluded.noted_at > lp.noted_at;
  end loop;
  return public.get_progress();
end $$;
revoke all on function public.get_progress(), public.note_lessons(json) from public, anon;
grant execute on function public.get_progress(), public.note_lessons(json) to authenticated;

-- p_notes : [{ k, ok, kind, at (ms), from?, x?, r? }], dans l'ordre des réponses ; x et r : la trace (sorte d'exercice, résultat). Une note illisible est sautée, pas le lot :
-- sinon une seule bloquerait pour toujours la file de l'appareil.
-- p_now : l'heure des tests, écoutée pour service_role seulement (sinon on avancerait ses échéances à volonté).
create or replace function public.note_phrases(p_notes json, p_now timestamptz default null) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  uid    uuid := auth.uid();
  -- « role » reste celui de la requête, même ici (security definer ne change que current_user)
  t_now  timestamptz := coalesce(case when current_setting('role', true) = 'service_role' then p_now end, now());
  motif  constant text := '^(lingala|espagnol|anglais):p[0-9a-f]{8}$';
  jours  constant int[] := array[1, 3, 7, 16, 35];  -- INTERVALS
  n      json;
  k      text;
  ancien text;
  sorte  text;
  dit    timestamptz;  -- l'heure de la réponse, telle qu'envoyée
  vu     timestamptz;  -- la même, bornée
  r      public.phrase_memory;
  mot    text;         -- la trace, « c2:1766600000 »
  niveau int;
  lignes int;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if p_notes is null or json_typeof(p_notes) <> 'array' then raise exception 'lot illisible'; end if;
  if json_array_length(p_notes) > 80 then raise exception 'lot illisible'; end if;
  -- Un lot à la fois par personne : le verrou est sur le profil, car deux appareils qui créent la même phrase
  -- n'ont encore aucune ligne à verrouiller
  perform 1 from public.profiles where user_id = uid for no key update;
  if not found then raise exception 'profil manquant'; end if;
  select count(*) into lignes from public.phrase_memory where user_id = uid;

  for n in select value from json_array_elements(p_notes) loop
    continue when json_typeof(n) <> 'object';
    k := n->>'k'; ancien := n->>'from'; sorte := n->>'kind';
    continue when (k ~ motif and (ancien is null or ancien ~ motif) and sorte in ('see', 'build', 'seed', 'fix')
                   and json_typeof(n->'ok') = 'boolean' and json_typeof(n->'at') = 'number') is not true;
    -- 1e13 ms = l'an 2286 : une heure absurde ne doit pas faire échouer la conversion
    dit := to_timestamp(least(greatest((n->>'at')::numeric, 0), 1e13) / 1000);
    -- En heures : « 7 jours » suivrait le changement d'heure du fuseau, pas la règle JS
    vu := least(t_now, greatest(t_now - interval '168 hours', dit));

    -- Phrase corrigée : sa ligne passe sous la nouvelle clé, sauf si celle-ci existe déjà
    if ancien is not null then
      update public.phrase_memory set key = k
       where user_id = uid and key = ancien
         and not exists (select 1 from public.phrase_memory where user_id = uid and key = k);
    end if;
    select * into r from public.phrase_memory where user_id = uid and key = k;
    mot := case when (n->>'x') ~ '^[sdctpgemw]$' and (n->>'r') ~ '^[012]$'
                then (n->>'x') || (n->>'r') || ':' || floor(extract(epoch from vu))::bigint end;

    if r.key is null then
      continue when lignes >= 3000 or sorte = 'fix';
      lignes := lignes + 1;
      insert into public.phrase_memory (user_id, key, level, due_at, seen_at, misses, hist) values (uid, k, 1,
        case when sorte = 'seed' then t_now + make_interval(hours => 24 * (('x' || right(k, 4))::bit(16)::int % 14))  -- seedDay
             when (n->>'ok')::boolean then vu + make_interval(hours => 24 * jours[1])
             else vu end,
        vu, case when sorte <> 'seed' and not (n->>'ok')::boolean then 1 else 0 end,
        case when mot is null then '{}' else array[mot] end);
      continue;
    end if;

    continue when sorte = 'seed';                 -- l'amorçage ne crée que les lignes absentes
    -- La trace d'abord : une réponse dépassée pour l'échéance compte quand même dans l'historique
    if mot is not null then
      update public.phrase_memory set hist = public._hist_plus(r.hist, mot) where user_id = uid and key = k;
    end if;
    continue when sorte = 'fix';                  -- réussie au deuxième essai : la trace seulement
    continue when least(dit, vu) <= r.seen_at;    -- rejouée ou dépassée : un envoi tardif ne la rajeunit pas
    if not (n->>'ok')::boolean then
      update public.phrase_memory set level = greatest(1, r.level - 2), due_at = vu, seen_at = vu, misses = r.misses + 1
       where user_id = uid and key = k;
    elsif r.due_at <= r.seen_at and vu - r.seen_at < interval '1 hour' then
      null;                                       -- on vient de lire la correction : la phrase reste à revoir
    elsif r.due_at > vu then                      -- réussie trop tôt : pas de bachotage
      update public.phrase_memory set seen_at = vu where user_id = uid and key = k;
    else
      niveau := greatest(r.level, least(r.level + 1, case sorte when 'see' then 2 else 5 end));  -- CAPS
      update public.phrase_memory set level = niveau, due_at = vu + make_interval(hours => 24 * jours[niveau]), seen_at = vu
       where user_id = uid and key = k;
    end if;
  end loop;
  return public.get_memory();
end $$;
revoke all on function public.get_memory(), public.note_phrases(json, timestamptz) from public, anon;
grant execute on function public.get_memory(), public.note_phrases(json, timestamptz) to authenticated;

create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events; ill public.pet_illnesses;
  lt timestamp; today date; jour text; hunger real; love real;
  k text; r text; farce json; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences et maladies créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_illness(u.user_id);
    perform public._spawn_event(u.user_id);
    select * into pet from public.pets where owner_id = u.user_id;
    select * into ill from public.pet_illnesses where owner_id = u.user_id and cured_at is null;

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    -- faim et ennui : de nouveau chaque jour tant que personne ne vient, 7 jours après la dernière ouverture au plus
    jour := ' ' || least(today, (u.active_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date + 7);
    continue when public._push_night(lt);
    -- une farce pas encore annoncée (envoi immédiat raté, nuit, app ouverte) : hors limites, seule à ce passage
    farce := public.claim_prank(u.user_id, p_now);
    if farce is not null then
      out := out || farce;
      continue;
    end if;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence et farce : _push_per_day() par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= public._push_per_day()
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   ill.id::text),
          (4, 'hungry', case when ill.id is null and hunger < 35 then pet.hunger_at || jour end),
          (5, 'lonely', case when ill.id is null and love < 35 then pet.love_at || jour end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          -- une moitié de leçon, payée à la pause (un repas), compte aussi comme la leçon du jour (053)
                          and not exists (select 1 from public.events e where e.actor_id = u.user_id and e.kind = 'feed'
                            and (e.created_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end,
                                    'illness', case when k = 'sick' then ill.kind end);
  end loop;
  return array_to_json(out);
end $$;
revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;

-- ============================================================
--  054 : la leçon de départ (spec 2026-12-26-conversation-design). Le petit test de l'inscription dit où commencer ;
--  les leçons d'avant sont « déjà connues » (js/course.js connues), pas réussies : rien n'est donné ici.
--  Posée une fois, à l'inscription : refusée dès qu'une leçon est réussie (le même départ, renvoyé, passe).
--  Additif et relançable. À appliquer AVANT l'app (sans elle, tout le monde commence à la leçon 1).
-- ============================================================
alter table public.profiles add column if not exists depart text;

create or replace function public.mon_depart() returns text
language sql stable security definer set search_path = public as $$
  select depart from public.profiles where user_id = auth.uid()
$$;

create or replace function public.pose_depart(p_lesson text) returns text
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if (p_lesson ~ '^[a-z]{2,3}-[a-z0-9-]{1,40}$') is not true then raise exception 'leçon illisible'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if me.depart is not distinct from p_lesson then return p_lesson; end if;
  if exists (select 1 from public.lesson_progress where user_id = me.user_id and passed_at is not null) then raise exception 'déjà commencé'; end if;
  update public.profiles set depart = p_lesson where user_id = me.user_id;
  return p_lesson;
end $$;
revoke all on function public.mon_depart(), public.pose_depart(text) from public, anon;
grant execute on function public.mon_depart(), public.pose_depart(text) to authenticated;
