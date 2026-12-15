-- ============================================================
--  Migration 002 : progression des leçons. ADDITIVE (aucun DROP de données) :
--  à lancer UNE fois dans Supabase → SQL Editor, sur la base existante.
--  Relançable sans danger (if not exists / create or replace).
-- ============================================================
create table if not exists public.lesson_progress (
  user_id    uuid not null references public.profiles (user_id) on delete cascade,
  lesson_id  text not null check (lesson_id ~ '^[a-z]{2,3}-[a-z0-9-]{1,40}$'),
  best       smallint not null default 0 check (best between 0 and 10),
  passed_at  timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
alter table public.lesson_progress enable row level security;
revoke all on public.lesson_progress from anon, authenticated;

create or replace function public.get_progress() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('lesson_id', lesson_id, 'best', best, 'passed', passed_at is not null)), '[]'::json)
    from public.lesson_progress where user_id = auth.uid();
$$;

create or replace function public.complete_lesson(p_lesson text, p_good int, p_total int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  n int := greatest(1, least(coalesce(p_total, 10), 20));
  g int := greatest(0, least(coalesce(p_good, 0), n));
  score smallint := round(10.0 * g / n);
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'pas de profil'; end if;
  insert into public.lesson_progress as lp (user_id, lesson_id, best, passed_at)
  values (auth.uid(), p_lesson, score, case when score >= 8 then now() end)
  on conflict (user_id, lesson_id) do update
    set best = greatest(lp.best, excluded.best),
        passed_at = coalesce(lp.passed_at, excluded.passed_at),
        updated_at = now();
  return public.get_progress();
end $$;

revoke all on function public.get_progress(), public.complete_lesson(text, int, int) from public, anon;
grant execute on function public.get_progress(), public.complete_lesson(text, int, int) to authenticated;
