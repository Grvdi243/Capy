-- ============================================================
--  029 : les couleurs du salon (js/matieres.js AMBIANCES_SALON), choisies dans Aménager. Gratuit.
--  Additive et relançable. À coller dans Supabase APRÈS la 028 (elle redéfinit _pet_json, look compris).
-- ============================================================

alter table public.pets add column if not exists salon text not null default 'naturel';
alter table public.pets drop constraint if exists pets_salon_check;
alter table public.pets add constraint pets_salon_check check (salon in ('naturel', 'nuit', 'foret', 'corail', 'lilas'));

-- Les couleurs partent avec l'animal : l'autre les voit dans Espionner
create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  return json_build_object(
    'species', p.species,
    'look',    p.look,
    'salon',   p.salon,
    'name',    p.name,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    -- malade = ventre OU amour sous 20 depuis plus de 6 h (calculé, sans tâche planifiée)
    'sick', (
      p.hunger_at + make_interval(secs => greatest(0, p.hunger - 20) / hr * 3600) + public._sick_after() < now()
      or p.love_at + make_interval(secs => greatest(0, p.love - 20) / lr * 3600) + public._sick_after() < now()
    )
  );
end $$;

revoke all on function public._pet_json(uuid) from public, anon, authenticated;

create or replace function public.set_salon(p_salon text) returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  if p_salon is null then raise exception 'couleurs manquantes'; end if;
  update public.pets set salon = p_salon where owner_id = auth.uid() and species = 'chat';
  if not found then raise exception 'pas de salon'; end if;
  return public.get_state();
end $$;

revoke all on function public.set_salon(text) from public, anon;
grant execute on function public.set_salon(text) to authenticated;
