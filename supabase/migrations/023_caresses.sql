-- ============================================================
--  023 : caresses plus fortes (demande de Glady, 21/12/2026 : « l'amour met trop de temps à se remplir »)
--
--  Avant : +4 d'amour, une caresse comptée toutes les 4 s → ~100 s de caresses pour passer de 0 à 100.
--  Maintenant : +20, une caresse comptée toutes les 2 s → 0 à 100 en 5 caresses, ~10 s.
--  Inchangé : moitié moins s'il a faim (ventre < 30, le « fossé émotionnel »), moitié moins tant que
--  c'est le bazar (il boude, migration 010). Côté app : PET_COOLDOWN_MS = 2000 (src/lib/supabase.ts).
--  Relançable.
-- ============================================================

create or replace function public.pet() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; sulk boolean;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'pet' and created_at > now() - interval '2 seconds'
  ) then
    sulk := exists (select 1 from public.pranks where to_id = me.user_id and resolved_at is null
                     and created_at > now() - interval '48 hours');
    select public._decay(hunger, hunger_at, public._hunger_per_hour()) into h from public.pets where owner_id = me.user_id;
    update public.pets
       set love = least(100, public._decay(love, love_at, public._love_per_hour())
                  + (case when h < 30 then 10 else 20 end) * (case when sulk then 0.5 else 1 end)),
           love_at = now()
     where owner_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'pet', 1);
  end if;
  return public.get_state();
end $$;

revoke all on function public.pet() from public, anon;
grant execute on function public.pet() to authenticated;
