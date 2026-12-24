-- ============================================================
--  046 : le niveau d'une leçon, une note sur 15 qui monte et qui descend (règle de Glady, 24/12/2026 ;
--  spec 2026-12-24-notes-des-lecons). L'app calcule (js/notes.js), le serveur garde : par leçon, la plus récente gagne.
--  12 sur 15 réussit la leçon, comme 8 sur 10 ; une leçon réussie ne se referme jamais.
--  Additif et relançable. À appliquer AVANT l'app (sans elle, les notes restent sur l'appareil).
-- ============================================================
alter table public.lesson_progress
  add column if not exists note     smallint check (note between 0 and 15),
  add column if not exists misses   text[] not null default '{}',   -- erreurs pas encore rattrapées : « construire:p12ab34cd »
  add column if not exists exos     jsonb  not null default '{}',   -- exercices faits, par sorte
  add column if not exists noted_at timestamptz;

create or replace function public.get_progress() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('lesson_id', lesson_id, 'best', best, 'passed', passed_at is not null,
                                             'note', note, 'misses', misses, 'exos', exos, 'noted_at', noted_at)), '[]'::json)
    from public.lesson_progress where user_id = auth.uid();
$$;

-- p_notes : [{ lesson, n, e: [erreurs], t: { sorte: nombre }, at (ms) }]. Une note illisible est sautée, pas le lot :
-- sinon une seule bloquerait pour toujours celles de l'appareil.
create or replace function public.note_lessons(p_notes json) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  uid    uuid := auth.uid();
  forme  constant text := '^(sens|dire|construire|traduire|paires|grammaire|phrase):p[0-9a-f]{8}(,p[0-9a-f]{8}){0,4}$'; -- FORME de js/notes.js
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
    continue when exists (select 1 from jsonb_each(x->'t') s where s.key not in ('sens', 'dire', 'construire', 'traduire', 'paires', 'grammaire')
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
