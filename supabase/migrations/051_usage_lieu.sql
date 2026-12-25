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
