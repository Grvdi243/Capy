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
--  Règles du jeu : ventre −2/h, amour −3/h, +5 ventre et +2 pièces par bonne réponse,
--  plafond 100 pièces/jour, caresse +4 amour (+2 s'il a faim).
--  Leçons : sur une base EXISTANTE, lancer plutôt supabase/migrations/002_lessons.sql
--  (ce fichier-ci efface tout, y compris la progression des leçons).
-- ============================================================

-- ---------- Nettoyage (V1 et réinstallation) ----------
drop function if exists public.get_capybara(), public.feed(int), public.pet(), public.is_member(),
  public.register(text, text), public.create_pair(), public.join_pair(text), public.choose_pet(text),
  public.get_state(), public._pet_json(uuid), public._decay(real, timestamptz, real),
  public.get_progress(), public.complete_lesson(text, int, int) cascade;
drop table if exists public.lesson_progress, public.events, public.capybara, public.members, public.pets, public.profiles, public.pairs cascade;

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
  learning   text not null check (learning in ('lingala', 'espagnol')),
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
