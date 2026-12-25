-- ============================================================
--  053 : la leçon en deux moitiés (choix de Glady, 25/12/2026 ; spec 2026-12-25-lecon-deux-moities).
--  1. note_lessons accepte trois sortes d'exercice de plus dans les erreurs et les comptes : ecouter, completer, ecrire
--     (sans elle, la base sautait ces notes sans rien dire : elles étaient perdues). Repart de la 046.
--  2. claim_pushes : une moitié de leçon, payée à la pause par un repas (events kind = 'feed'), compte comme la leçon du
--     jour : pas de rappel le soir. Repart de la 044, rien d'autre ne change.
--  3. note_phrases accepte les lettres de trace e, m et w (écouter, compléter, écrire) : sans elle, la trace d'une dictée
--     n'était pas gardée et le coach ne la voyait pas. Repart de la 047.
--  053 est la dernière version de note_lessons, note_phrases et claim_pushes : ne plus rejouer 044, 046 ni 047 seules.
--  Additif et relançable. À appliquer AVANT l'app. Rien à redéployer.
-- ============================================================
-- p_notes : [{ lesson, n, e: [erreurs], t: { sorte: nombre }, at (ms) }]. Une note illisible est sautée, pas le lot :
-- sinon une seule bloquerait pour toujours celles de l'appareil.
create or replace function public.note_lessons(p_notes json) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  uid    uuid := auth.uid();
  forme  constant text := '^(sens|dire|construire|traduire|paires|grammaire|ecouter|completer|ecrire|phrase):p[0-9a-f]{8}(,p[0-9a-f]{8}){0,4}$'; -- FORME de js/notes.js
  x      jsonb;
  vu     timestamptz;
  pts    int;
  lignes int;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if p_notes is null or json_typeof(p_notes) <> 'array' then raise exception 'lot illisible'; end if;
  if json_array_length(p_notes) > 60 then raise exception 'lot illisible'; end if;
  perform 1 from public.profiles where user_id = uid for no key update; -- un lot à la fois par personne
  if not found then raise exception 'profil manquant'; end if;
  select count(*) into lignes from public.lesson_progress where user_id = uid;

  for x in select value::jsonb from json_array_elements(p_notes) loop
    continue when jsonb_typeof(x) <> 'object';
    continue when ((x->>'lesson') ~ '^[a-z]{2,3}-[a-z0-9-]{1,40}$' and jsonb_typeof(x->'n') = 'number' and jsonb_typeof(x->'at') = 'number'
                   and jsonb_typeof(x->'e') = 'array' and jsonb_typeof(x->'t') = 'object') is not true;
    continue when (x->>'n') !~ '^[0-9]{1,2}$' or (x->>'n')::int > 15 or jsonb_array_length(x->'e') > 40;
    continue when exists (select 1 from jsonb_array_elements(x->'e') m where jsonb_typeof(m) <> 'string' or (m #>> '{}') !~ forme);
    continue when exists (select 1 from jsonb_each(x->'t') s where s.key not in ('sens', 'dire', 'construire', 'traduire', 'paires', 'grammaire', 'ecouter', 'completer', 'ecrire')
                                                                or jsonb_typeof(s.value) <> 'number');
    pts := (x->>'n')::int;
    vu  := least(now(), to_timestamp(least(greatest((x->>'at')::numeric, 0), 1e13) / 1000)); -- 1e13 ms : l'an 2286
    if not exists (select 1 from public.lesson_progress where user_id = uid and lesson_id = x->>'lesson') then
      continue when lignes >= 300;
      lignes := lignes + 1;
    end if;
    insert into public.lesson_progress as lp (user_id, lesson_id, best, passed_at, note, misses, exos, noted_at)
    values (uid, x->>'lesson', round(pts / 1.5), case when pts >= 12 then now() end, pts,
            array(select jsonb_array_elements_text(x->'e')), x->'t', vu)
    on conflict (user_id, lesson_id) do update
      set best = greatest(lp.best, excluded.best), passed_at = coalesce(lp.passed_at, excluded.passed_at),
          note = excluded.note, misses = excluded.misses, exos = excluded.exos, noted_at = excluded.noted_at, updated_at = now()
      where lp.noted_at is null or excluded.noted_at > lp.noted_at;
  end loop;
  return public.get_progress();
end $$;
revoke all on function public.get_progress(), public.note_lessons(json) from public, anon;
grant execute on function public.get_progress(), public.note_lessons(json) to authenticated;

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
    mot := case when (n->>'x') ~ '^[sdctpgemw]$' and (n->>'r') ~ '^[012]$'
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

create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events; ill public.pet_illnesses;
  lt timestamp; today date; jour text; hunger real; love real;
  k text; r text; farce json; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences et maladies créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_illness(u.user_id);
    perform public._spawn_event(u.user_id);
    select * into pet from public.pets where owner_id = u.user_id;
    select * into ill from public.pet_illnesses where owner_id = u.user_id and cured_at is null;

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    -- faim et ennui : de nouveau chaque jour tant que personne ne vient, 7 jours après la dernière ouverture au plus
    jour := ' ' || least(today, (u.active_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date + 7);
    continue when public._push_night(lt);
    -- une farce pas encore annoncée (envoi immédiat raté, nuit, app ouverte) : hors limites, seule à ce passage
    farce := public.claim_prank(u.user_id, p_now);
    if farce is not null then
      out := out || farce;
      continue;
    end if;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence et farce : _push_per_day() par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= public._push_per_day()
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   ill.id::text),
          (4, 'hungry', case when ill.id is null and hunger < 35 then pet.hunger_at || jour end),
          (5, 'lonely', case when ill.id is null and love < 35 then pet.love_at || jour end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          -- une moitié de leçon, payée à la pause (un repas), compte aussi comme la leçon du jour (053)
                          and not exists (select 1 from public.events e where e.actor_id = u.user_id and e.kind = 'feed'
                            and (e.created_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end,
                                    'illness', case when k = 'sick' then ill.kind end);
  end loop;
  return array_to_json(out);
end $$;
revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;
