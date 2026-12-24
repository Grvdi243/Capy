-- ============================================================
--  047 : la mémoire de chaque exercice (le coach, spec 2026-12-24-coach). Chaque phrase garde la trace de ses 12
--  dernières réponses : « <sorte><résultat>:<seconde> » (c2:1766600000), résultat 2 juste du premier coup, 1 au deuxième
--  essai, 0 ratée. Une trace se fusionne par sorte et seconde, le meilleur résultat gardé : un lot rejoué ne change rien.
--  Même règle que applyNote (js/memoire.js) : changer les deux ensemble (tools/sql_memoire_test.mjs les compare).
--  Additif et relançable. À appliquer AVANT l'app. Remplace note_phrases et get_memory de la 042 (ne plus rejouer 042 seule).
-- ============================================================
alter table public.phrase_memory add column if not exists hist text[] not null default '{}';

create or replace function public._hist_plus(p_hist text[], p_mot text) returns text[]
language sql immutable set search_path = public as $$
  with mots as (
    select distinct on (left(m, 1), split_part(m, ':', 2)) m, split_part(m, ':', 2)::bigint as sec
      from unnest(p_hist || p_mot) m
     order by left(m, 1), split_part(m, ':', 2), substr(m, 2, 1) desc
  ), derniers as (select m, sec from mots order by sec desc, m collate "C" desc limit 12)
  select array_agg(m order by sec, m collate "C") from derniers;
$$;
revoke all on function public._hist_plus(text[], text) from public, anon, authenticated;

create or replace function public.get_memory() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'profil manquant'; end if;
  return (select coalesce(json_agg(json_build_object('k', key, 'l', level, 'due', due_at, 'seen', seen_at, 'm', misses, 'h', hist) order by key), '[]'::json)
            from public.phrase_memory where user_id = auth.uid());
end $$;

-- p_notes : [{ k, ok, kind, at (ms), from?, x?, r? }], dans l'ordre des réponses ; x et r : la trace (sorte d'exercice, résultat). Une note illisible est sautée, pas le lot :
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
  mot    text;         -- la trace, « c2:1766600000 »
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
    continue when (k ~ motif and (ancien is null or ancien ~ motif) and sorte in ('see', 'build', 'seed', 'fix')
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
    mot := case when (n->>'x') ~ '^[sdctpg]$' and (n->>'r') ~ '^[012]$'
                then (n->>'x') || (n->>'r') || ':' || floor(extract(epoch from vu))::bigint end;

    if r.key is null then
      continue when lignes >= 3000 or sorte = 'fix';
      lignes := lignes + 1;
      insert into public.phrase_memory (user_id, key, level, due_at, seen_at, misses, hist) values (uid, k, 1,
        case when sorte = 'seed' then t_now + make_interval(hours => 24 * (('x' || right(k, 4))::bit(16)::int % 14))  -- seedDay
             when (n->>'ok')::boolean then vu + make_interval(hours => 24 * jours[1])
             else vu end,
        vu, case when sorte <> 'seed' and not (n->>'ok')::boolean then 1 else 0 end,
        case when mot is null then '{}' else array[mot] end);
      continue;
    end if;

    continue when sorte = 'seed';                 -- l'amorçage ne crée que les lignes absentes
    -- La trace d'abord : une réponse dépassée pour l'échéance compte quand même dans l'historique
    if mot is not null then
      update public.phrase_memory set hist = public._hist_plus(r.hist, mot) where user_id = uid and key = k;
    end if;
    continue when sorte = 'fix';                  -- réussie au deuxième essai : la trace seulement
    continue when least(dit, vu) <= r.seen_at;    -- rejouée ou dépassée : un envoi tardif ne la rajeunit pas
    if not (n->>'ok')::boolean then
      update public.phrase_memory set level = greatest(1, r.level - 2), due_at = vu, seen_at = vu, misses = r.misses + 1
       where user_id = uid and key = k;
    elsif r.due_at <= r.seen_at and vu - r.seen_at < interval '1 hour' then
      null;                                       -- on vient de lire la correction : la phrase reste à revoir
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
