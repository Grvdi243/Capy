-- ============================================================
--  050 : où passe leur temps (spec 2026-12-25-usage). Une ligne par visite de l'app : écrans ouverts, secondes
--  passées, exercices où l'on s'arrête (js/usage.js). Jamais de texte tapé, de lettre ni de voix.
--  Rien sans un oui (profiles.usage_ok : null pas demandé, true, false). Dire non efface tout, et une visite commencée
--  avant le dernier oui (usage_since) est refusée : une copie restée sur un téléphone ne fait pas revenir l'effacé.
--  Gardé 90 jours (aussi chaque nuit : supabase/cron/usage_purge.sql, à coller une fois). Lu par `npm run usage`.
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
