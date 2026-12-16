-- ============================================================
--  Migration 011 : les jauges baissent deux fois plus vite. ADDITIVE :
--  à lancer UNE fois dans Supabase → SQL Editor, après 010. Relançable sans danger.
--
--  Ventre −5/h  → −10/h (plein → « a faim » en ~6 h, vide en 10 h ; une portion de +25 tient 2 h 30)
--  Amour  −8/h  → −16/h (plein → « délaissé » en ~4 h, vide en ~6 h)
--  Pour régler encore : redéfinir _hunger_per_hour() / _love_per_hour(), en figeant d'abord
--  l'état avec les anciens taux (comme ci-dessous).
-- ============================================================

-- 1. Figer l'état actuel avec les ANCIENS taux (5 et 8), pour que le changement ne soit pas
--    rétroactif. Seulement si les anciens taux sont encore en place (relançable sans danger).
do $$
begin
  if public._hunger_per_hour() < 10 then
    update public.pets
       set hunger = public._decay(hunger, hunger_at, public._hunger_per_hour()), hunger_at = now(),
           love   = public._decay(love,   love_at,   public._love_per_hour()),   love_at   = now();
  end if;
end $$;

-- 2. Les nouveaux taux
create or replace function public._hunger_per_hour() returns real
language sql immutable as $$ select 10::real $$;

create or replace function public._love_per_hour() returns real
language sql immutable as $$ select 16::real $$;

revoke all on function public._hunger_per_hour(), public._love_per_hour() from public, anon, authenticated;
