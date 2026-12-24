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
