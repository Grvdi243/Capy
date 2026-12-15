-- ============================================================
--  Migration 007 : l'animal a faim et besoin d'attention plus vite. ADDITIVE :
--  à lancer UNE fois dans Supabase → SQL Editor, après 006. Relançable sans danger.
--
--  Ventre −2/h → −5/h  (plein → « a faim » en ~13 h ; une portion de +25 tient ~5 h)
--  Amour  −3/h → −8/h  (plein → « délaissé » en ~8 h : un câlin le matin, un le soir)
--  Les taux vivent dans _hunger_per_hour() / _love_per_hour() : pour les régler,
--  redéfinir ces deux fonctions, rien d'autre.
-- ============================================================

-- 1. Figer l'état actuel avec les ANCIENS taux, pour que le changement ne soit pas rétroactif
--    (sinon un animal nourri il y a 10 h perdrait d'un coup ce qu'il aurait perdu au nouveau taux).
--    Fait une seule fois : si _hunger_per_hour existe déjà, la migration a déjà tourné.
do $$
begin
  if to_regprocedure('public._hunger_per_hour()') is null then
    update public.pets
       set hunger = public._decay(hunger, hunger_at, 2), hunger_at = now(),
           love   = public._decay(love,   love_at,   3), love_at   = now();
  end if;
end $$;

-- 2. Les taux
create or replace function public._hunger_per_hour() returns real
language sql immutable as $$ select 5::real $$;

create or replace function public._love_per_hour() returns real
language sql immutable as $$ select 8::real $$;

-- 3. État calculé d'un animal (identique à schema.sql, avec les taux ci-dessus)
create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  return json_build_object(
    'species', p.species,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    -- malade = ventre OU amour sous 20 depuis plus de 6 h (calculé, sans tâche planifiée)
    'sick', (
      p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / hr * 3600) + interval '6 hours' < now()
      or p.love_at + make_interval(secs => greatest(0, p.love - 20) / lr * 3600) + interval '6 hours' < now()
    )
  );
end $$;

-- 4. Caresse : +4 amour (+2 si ventre < 30), une toutes les 4 s
create or replace function public.pet() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'pet' and created_at > now() - interval '4 seconds'
  ) then
    select public._decay(hunger, hunger_at, public._hunger_per_hour()) into h from public.pets where owner_id = me.user_id;
    update public.pets
       set love = least(100, public._decay(love, love_at, public._love_per_hour()) + case when h < 30 then 2 else 4 end),
           love_at = now()
     where owner_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'pet', 1);
  end if;
  return public.get_state();
end $$;

-- 5. Une portion : +25 ventre (identique à 004, avec le taux ci-dessus)
create or replace function public.eat() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; n int;
begin
  select * into me from public.profiles where user_id = auth.uid();
  select public._decay(hunger, hunger_at, public._hunger_per_hour()) into h from public.pets where owner_id = me.user_id;
  if h is null then raise exception 'pas encore d''animal'; end if;
  if h >= 90 then raise exception 'il n''a plus faim'; end if;
  update public.inventory set qty = qty - 1 where user_id = me.user_id and item_id = 'croquettes' and qty > 0;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'plus de croquettes'; end if;
  update public.pets set hunger = least(100, h + 25), hunger_at = now() where owner_id = me.user_id;
  insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'eat', 25);
  return public.get_state();
end $$;

-- Fonctions internes : pas d'accès direct (Supabase donne EXECUTE à authenticated par défaut)
revoke all on function public._hunger_per_hour(), public._love_per_hour() from public, anon, authenticated;
