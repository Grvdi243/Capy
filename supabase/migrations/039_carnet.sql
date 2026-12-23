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
