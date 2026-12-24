-- ============================================================
--  042 : la mémoire des phrases (spec 2026-12-24-apprendre). Une ligne par personne et par phrase : niveau 1 à 5,
--  à revoir le, vue le, erreurs. La règle est celle de applyNote (js/memoire.js), refaite à l'identique :
--  changer les deux ensemble (tools/sql_memoire_test.mjs les compare).
--  Additif et relançable. À appliquer AVANT l'app (sans elle, la mémoire reste sur l'appareil).
-- ============================================================
create table if not exists public.phrase_memory (
  user_id uuid        not null references public.profiles (user_id) on delete cascade,
  key     text        not null,                     -- <langue>:<phraseKey du texte>
  level   smallint    not null check (level between 1 and 5),
  due_at  timestamptz not null,
  seen_at timestamptz not null,
  misses  int         not null default 0,
  primary key (user_id, key)
);
alter table public.phrase_memory enable row level security;
revoke all on public.phrase_memory from public, anon, authenticated;

create or replace function public.get_memory() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'profil manquant'; end if;
  return (select coalesce(json_agg(json_build_object('k', key, 'l', level, 'due', due_at, 'seen', seen_at, 'm', misses) order by key), '[]'::json)
            from public.phrase_memory where user_id = auth.uid());
end $$;

-- p_notes : [{ k, ok, kind, at (ms), from? }], dans l'ordre des réponses. Une note illisible est sautée, pas le lot :
-- sinon une seule bloquerait pour toujours la file de l'appareil.
-- p_now : l'heure des tests, écoutée pour service_role seulement (sinon on avancerait ses échéances à volonté).
create or replace function public.note_phrases(p_notes json, p_now timestamptz default null) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  uid    uuid := auth.uid();
  -- « role » reste celui de la requête, même ici (security definer ne change que current_user)
  t_now  timestamptz := coalesce(case when current_setting('role', true) = 'service_role' then p_now end, now());
  motif  constant text := '^(lingala|espagnol|anglais):p[0-9a-f]{8}$';
  jours  constant int[] := array[1, 3, 7, 16, 35];  -- INTERVALS
  n      json;
  k      text;
  ancien text;
  sorte  text;
  dit    timestamptz;  -- l'heure de la réponse, telle qu'envoyée
  vu     timestamptz;  -- la même, bornée
  r      public.phrase_memory;
  niveau int;
  lignes int;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if p_notes is null or json_typeof(p_notes) <> 'array' then raise exception 'lot illisible'; end if;
  if json_array_length(p_notes) > 80 then raise exception 'lot illisible'; end if;
  -- Un lot à la fois par personne : le verrou est sur le profil, car deux appareils qui créent la même phrase
  -- n'ont encore aucune ligne à verrouiller
  perform 1 from public.profiles where user_id = uid for no key update;
  if not found then raise exception 'profil manquant'; end if;
  select count(*) into lignes from public.phrase_memory where user_id = uid;

  for n in select value from json_array_elements(p_notes) loop
    continue when json_typeof(n) <> 'object';
    k := n->>'k'; ancien := n->>'from'; sorte := n->>'kind';
    continue when (k ~ motif and (ancien is null or ancien ~ motif) and sorte in ('see', 'build', 'seed')
                   and json_typeof(n->'ok') = 'boolean' and json_typeof(n->'at') = 'number') is not true;
    -- 1e13 ms = l'an 2286 : une heure absurde ne doit pas faire échouer la conversion
    dit := to_timestamp(least(greatest((n->>'at')::numeric, 0), 1e13) / 1000);
    -- En heures : « 7 jours » suivrait le changement d'heure du fuseau, pas la règle JS
    vu := least(t_now, greatest(t_now - interval '168 hours', dit));

    -- Phrase corrigée : sa ligne passe sous la nouvelle clé, sauf si celle-ci existe déjà
    if ancien is not null then
      update public.phrase_memory set key = k
       where user_id = uid and key = ancien
         and not exists (select 1 from public.phrase_memory where user_id = uid and key = k);
    end if;
    select * into r from public.phrase_memory where user_id = uid and key = k;

    if not found then
      continue when lignes >= 3000;
      lignes := lignes + 1;
      insert into public.phrase_memory (user_id, key, level, due_at, seen_at, misses) values (uid, k, 1,
        case when sorte = 'seed' then t_now + make_interval(hours => 24 * (('x' || right(k, 4))::bit(16)::int % 14))  -- seedDay
             when (n->>'ok')::boolean then vu + make_interval(hours => 24 * jours[1])
             else vu end,
        vu, case when sorte <> 'seed' and not (n->>'ok')::boolean then 1 else 0 end);
      continue;
    end if;

    continue when sorte = 'seed';                 -- l'amorçage ne crée que les lignes absentes
    continue when least(dit, vu) <= r.seen_at;    -- rejouée ou dépassée : un envoi tardif ne la rajeunit pas
    if not (n->>'ok')::boolean then
      update public.phrase_memory set level = greatest(1, r.level - 2), due_at = vu, seen_at = vu, misses = r.misses + 1
       where user_id = uid and key = k;
    elsif r.due_at > vu then                      -- réussie trop tôt : pas de bachotage
      update public.phrase_memory set seen_at = vu where user_id = uid and key = k;
    else
      niveau := greatest(r.level, least(r.level + 1, case sorte when 'see' then 2 else 5 end));  -- CAPS
      update public.phrase_memory set level = niveau, due_at = vu + make_interval(hours => 24 * jours[niveau]), seen_at = vu
       where user_id = uid and key = k;
    end if;
  end loop;
  return public.get_memory();
end $$;
revoke all on function public.get_memory(), public.note_phrases(json, timestamptz) from public, anon;
grant execute on function public.get_memory(), public.note_phrases(json, timestamptz) to authenticated;
