-- ============================================================
--  Migration 017 : les jauges baissent encore un peu plus vite. ADDITIVE :
--  à lancer UNE fois dans Supabase → SQL Editor, après 016. Relançable sans danger.
--
--  Ventre −10/h → −12/h (plein → « a faim » en ~5 h 30, vide en ~8 h 20 ; une portion de +25 tient ~2 h)
--  Amour  −16/h → −20/h (plein → « délaissé » en ~3 h 15, vide en 5 h)
-- ============================================================

-- 1. Figer l'état actuel avec les ANCIENS taux (10 et 16), pour que le changement ne soit pas
--    rétroactif. Seulement si les anciens taux sont encore en place (relançable sans danger).
do $$
begin
  if public._hunger_per_hour() < 12 then
    update public.pets
       set hunger = public._decay(hunger, hunger_at, public._hunger_per_hour()), hunger_at = now(),
           love   = public._decay(love,   love_at,   public._love_per_hour()),   love_at   = now();
  end if;
end $$;

-- 2. Les nouveaux taux
create or replace function public._hunger_per_hour() returns real
language sql immutable as $$ select 12::real $$;

create or replace function public._love_per_hour() returns real
language sql immutable as $$ select 20::real $$;

revoke all on function public._hunger_per_hour(), public._love_per_hour() from public, anon, authenticated;

-- 3. Malade = ventre ou amour sous 20 depuis plus de 10 h (avant : 6 h). À −20/h, une caresse à 23 h
--    laisse l'amour sous 20 vers 3 h : avec 6 h, l'animal aurait été malade à chaque réveil (9 h) ;
--    avec 10 h, il reste la matinée pour s'en occuper (malade vers 13 h). Réglable ici.
create or replace function public._sick_after() returns interval
language sql immutable as $$ select interval '10 hours' $$;

-- État calculé d'un animal (identique à 009, avec _sick_after)
create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  return json_build_object(
    'species', p.species,
    'name',    p.name,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    'sick', (
      p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / hr * 3600) + public._sick_after() < now()
      or p.love_at + make_interval(secs => greatest(0, p.love - 20) / lr * 3600) + public._sick_after() < now()
    )
  );
end $$;

revoke all on function public._sick_after(), public._pet_json(uuid) from public, anon, authenticated;
