-- ============================================================
--  Migration 009 : donner un nom à son animal. ADDITIVE :
--  à lancer UNE fois dans Supabase → SQL Editor, après 008. Relançable sans danger.
--
--  L'autre choisit l'espèce ; le nom, c'est celui qui reçoit l'animal qui le donne (name_pet),
--  quand il veut, et il peut le changer. 1 à 20 caractères, espaces nettoyés, pas de caractère
--  de contrôle. _pet_json le renvoie : l'autre le voit aussi (Espionner).
-- ============================================================

alter table public.pets add column if not exists name text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pets_name_check') then
    alter table public.pets add constraint pets_name_check
      check (name is null or (char_length(name) between 1 and 20 and name !~ '[[:cntrl:]]'));
  end if;
end $$;

-- Nommer (ou renommer) SON animal
create or replace function public.name_pet(p_name text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare n text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'); k int;
begin
  if char_length(n) < 1 or char_length(n) > 20 or n ~ '[[:cntrl:]]' then
    raise exception 'nom invalide';
  end if;
  update public.pets set name = n where owner_id = auth.uid();
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'pas encore d''animal'; end if;
  return public.get_state();
end $$;

revoke all on function public.name_pet(text) from public, anon;
grant execute on function public.name_pet(text) to authenticated;

-- État calculé d'un animal (identique à 007, avec son nom)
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
    -- malade = ventre OU amour sous 20 depuis plus de 6 h (calculé, sans tâche planifiée)
    'sick', (
      p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / hr * 3600) + interval '6 hours' < now()
      or p.love_at + make_interval(secs => greatest(0, p.love - 20) / lr * 3600) + interval '6 hours' < now()
    )
  );
end $$;

revoke all on function public._pet_json(uuid) from public, anon, authenticated;
