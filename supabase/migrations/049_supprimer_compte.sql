-- ============================================================
--  049 : supprimer son compte (spec 2026-12-24-supprimer-compte). Immédiat et définitif.
--  Lié : la paire est d'abord dissoute comme « se délier » (leave_pair) : un duel en cours rend sa mise, l'autre garde tout.
--  Puis la ligne de auth.users est effacée, et toutes les tables suivent (on delete cascade) : une nouvelle table
--  rattachée à une personne doit faire pareil (tests/compte.test.mjs le vérifie).
--  Le mot de passe est redemandé par l'app (src/lib/compte.ts). Additif et relançable. À appliquer AVANT l'app.
-- ============================================================
create or replace function public.delete_account() returns void
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  perform 1 from public.profiles where user_id = uid for update; -- l'autre part au même instant : relire le lien une fois son départ fini
  if exists (select 1 from public.profiles where user_id = uid and pair_id is not null) then
    perform public.leave_pair();
  end if;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
