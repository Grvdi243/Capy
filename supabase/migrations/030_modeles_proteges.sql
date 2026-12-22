-- 030 : les modèles 3D des compagnons, protégés (licence BlendKit : ni ouvrables, ni séparables de l'app)
-- Un espace de fichiers privé, lisible seulement connecté, et la clé qui les déchiffre, donnée seulement connecté.
-- Additive, relançable. Les fichiers et la clé : node tools/proteger_modeles.mjs --envoyer

insert into storage.buckets (id, name, public) values ('modeles', 'modeles', false)
on conflict (id) do update set public = false;

drop policy if exists "modeles : lecture connecté" on storage.objects;
create policy "modeles : lecture connecté" on storage.objects
  for select to authenticated using (bucket_id = 'modeles');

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
