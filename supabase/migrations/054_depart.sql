-- ============================================================
--  054 : la leçon de départ (spec 2026-12-26-conversation-design). Le petit test de l'inscription dit où commencer ;
--  les leçons d'avant sont « déjà connues » (js/course.js connues), pas réussies : rien n'est donné ici.
--  Posée une fois, à l'inscription : refusée dès qu'une leçon est réussie (le même départ, renvoyé, passe).
--  Additif et relançable. À appliquer AVANT l'app (sans elle, tout le monde commence à la leçon 1).
-- ============================================================
alter table public.profiles add column if not exists depart text;

create or replace function public.mon_depart() returns text
language sql stable security definer set search_path = public as $$
  select depart from public.profiles where user_id = auth.uid()
$$;

create or replace function public.pose_depart(p_lesson text) returns text
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if (p_lesson ~ '^[a-z]{2,3}-[a-z0-9-]{1,40}$') is not true then raise exception 'leçon illisible'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if me.depart is not distinct from p_lesson then return p_lesson; end if;
  if exists (select 1 from public.lesson_progress where user_id = me.user_id and passed_at is not null) then raise exception 'déjà commencé'; end if;
  update public.profiles set depart = p_lesson where user_id = me.user_id;
  return p_lesson;
end $$;
revoke all on function public.mon_depart(), public.pose_depart(text) from public, anon;
grant execute on function public.mon_depart(), public.pose_depart(text) to authenticated;
