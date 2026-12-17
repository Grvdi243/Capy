-- ============================================================
--  012 : notifications (Web Push), étape 1 : l'abonnement de chaque appareil.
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
