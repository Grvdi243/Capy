-- ============================================================
--  Mboté Hola : schéma Supabase
--  À coller dans Supabase → SQL Editor → Run (une seule fois).
--
--  Sécurité :
--  - RLS activée partout : seuls les comptes listés dans "members" peuvent lire.
--  - Personne n'écrit directement dans les tables : tout passe par les fonctions
--    feed() / pet(), qui vérifient le membre et calculent avec l'heure du SERVEUR
--    (impossible de tricher en changeant l'heure du téléphone).
--  Règles du jeu : identiques à js/store.js (RULES).
-- ============================================================

-- ---------- Tables ----------
create table if not exists public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name    text not null,
  deck    text not null check (deck in ('lingala', 'espagnol'))
);

create table if not exists public.capybara (
  id        int primary key default 1 check (id = 1),  -- un seul capybara
  hunger    real not null default 70,
  hunger_at timestamptz not null default now(),
  love      real not null default 70,
  love_at   timestamptz not null default now(),
  xp        int  not null default 0,
  born_at   timestamptz not null default now()
);
insert into public.capybara (id) values (1) on conflict do nothing;

create table if not exists public.events (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.members (user_id) on delete cascade,
  kind       text not null check (kind in ('feed', 'pet')),
  amount     real not null,
  created_at timestamptz not null default now()
);
create index if not exists events_user_kind_idx on public.events (user_id, kind, created_at desc);

-- ---------- RLS ----------
alter table public.members  enable row level security;
alter table public.capybara enable row level security;
alter table public.events   enable row level security;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid());
$$;

drop policy if exists "members read members"  on public.members;
drop policy if exists "members read capybara" on public.capybara;
drop policy if exists "members read events"   on public.events;
create policy "members read members"  on public.members  for select to authenticated using (public.is_member());
create policy "members read capybara" on public.capybara for select to authenticated using (public.is_member());
create policy "members read events"   on public.events   for select to authenticated using (public.is_member());
-- Aucune policy insert/update/delete : les écritures passent uniquement par les fonctions ci-dessous.

-- ---------- Règles du jeu ----------
create or replace function public._decay(v real, at timestamptz, per_hour real) returns real
language sql stable as $$
  select greatest(0, least(100, v - per_hour * extract(epoch from (now() - at)) / 3600))::real;
$$;

-- volatile (et non stable) : appelée juste après un update dans feed()/pet(), elle doit voir la nouvelle valeur
create or replace function public.get_capybara() returns json
language plpgsql volatile security definer set search_path = public as $$
declare c public.capybara;
begin
  if not public.is_member() then raise exception 'not allowed'; end if;
  select * into c from public.capybara where id = 1;
  return json_build_object(
    'hunger', public._decay(c.hunger, c.hunger_at, 2),
    'love',   public._decay(c.love,   c.love_at,   3),
    'xp',     c.xp,
    'born_at', c.born_at,
    'events', (
      select coalesce(json_agg(e), '[]'::json) from (
        select m.name, ev.kind, ev.created_at
        from public.events ev join public.members m using (user_id)
        order by ev.created_at desc limit 5
      ) e
    )
  );
end $$;

create or replace function public.feed(correct int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare n int := greatest(0, least(coalesce(correct, 0), 20));
begin
  if not public.is_member() then raise exception 'not allowed'; end if;
  -- anti-spam : un repas toutes les 20 secondes par personne
  if not exists (
    select 1 from public.events
    where user_id = auth.uid() and kind = 'feed' and created_at > now() - interval '20 seconds'
  ) and n > 0 then
    update public.capybara
       set hunger = least(100, public._decay(hunger, hunger_at, 2) + 5 * n),
           hunger_at = now(),
           xp = xp + n
     where id = 1;
    insert into public.events (user_id, kind, amount) values (auth.uid(), 'feed', n);
  end if;
  return public.get_capybara();
end $$;

create or replace function public.pet() returns json
language plpgsql volatile security definer set search_path = public as $$
declare h real; gain real;
begin
  if not public.is_member() then raise exception 'not allowed'; end if;
  if not exists (
    select 1 from public.events
    where user_id = auth.uid() and kind = 'pet' and created_at > now() - interval '4 seconds'
  ) then
    select public._decay(hunger, hunger_at, 2) into h from public.capybara where id = 1;
    -- le "fossé émotionnel" : s'il a faim, les caresses comptent moitié moins
    gain := case when h < 30 then 2 else 4 end;
    update public.capybara
       set love = least(100, public._decay(love, love_at, 3) + gain),
           love_at = now()
     where id = 1;
    insert into public.events (user_id, kind, amount) values (auth.uid(), 'pet', gain);
  end if;
  return public.get_capybara();
end $$;

-- Seuls les utilisateurs connectés peuvent appeler les fonctions
revoke all on function public.get_capybara() from public, anon;
revoke all on function public.feed(int)      from public, anon;
revoke all on function public.pet()          from public, anon;
grant execute on function public.get_capybara() to authenticated;
grant execute on function public.feed(int)      to authenticated;
grant execute on function public.pet()          to authenticated;

-- ============================================================
--  APRÈS avoir créé vos 2 comptes (Authentication → Users → Add user),
--  exécute ceci en remplaçant les emails :
--
--  insert into public.members (user_id, name, deck)
--  select id, 'Glady', 'espagnol' from auth.users where email = 'TON_EMAIL';
--  insert into public.members (user_id, name, deck)
--  select id, 'SON_PRENOM', 'lingala' from auth.users where email = 'SON_EMAIL';
-- ============================================================
