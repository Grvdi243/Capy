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

-- 5. Jauges verrouillées (021) : la santé aussi reste à 100, jamais malade
create or replace function public._pets_lock() returns trigger
language plpgsql as $$
begin
  if new.gauges_locked then
    new.hunger := 100; new.love := 100;
    new.hunger_at := '2999-01-01'; new.love_at := '2999-01-01';
    new.health := 100; new.health_at := now(); new.ill_since := null;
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
