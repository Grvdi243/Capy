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
