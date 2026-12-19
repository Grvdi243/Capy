-- ============================================================
--  021 : plus de plafond de pièces par jour ; une leçon ou une révision rapporte 20 pièces au plus ;
--        jauges d'un animal verrouillables à 100 (pets.gauges_locked, réglé à la main dans la base).
--  Additive et relançable. À coller dans Supabase (SQL Editor) ; l'app d'avant reste compatible.
-- ============================================================

-- 1. Une session notée (leçon ou révision) : +1 xp et +2 pièces par bonne réponse sur 10, donc 20 pièces au plus.
--    Plus de plafond de 100 pièces par jour. L'anti-spam reste : une récompense toutes les 20 s.
create or replace function public.feed(correct int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; n int := greatest(0, least(coalesce(correct, 0), 10));
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if n > 0 and not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'feed' and created_at > now() - interval '20 seconds'
  ) then
    update public.pets set xp = xp + n where owner_id = me.user_id;
    update public.profiles set coins = coins + 2 * n where user_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'feed', n);
  end if;
  return public.get_state();
end $$;

-- 2. Jauges verrouillées : ventre et amour restent à 100 quoi qu'il arrive (caresse, repas, urgence ratée…).
--    Les dates sont repoussées très loin : _decay renvoie 100 (borné), jamais « malade », pas de rappel faim / amour.
--    Déverrouiller (gauges_locked = false) repart de 100 maintenant.
alter table public.pets add column if not exists gauges_locked boolean not null default false;

create or replace function public._pets_lock() returns trigger
language plpgsql as $$
begin
  if new.gauges_locked then
    new.hunger := 100; new.love := 100;
    new.hunger_at := '2999-01-01'; new.love_at := '2999-01-01';
  elsif tg_op = 'UPDATE' and old.gauges_locked then
    new.hunger := 100; new.love := 100;
    new.hunger_at := now(); new.love_at := now();
  end if;
  return new;
end $$;

drop trigger if exists pets_lock on public.pets;
create trigger pets_lock before insert or update on public.pets
  for each row execute function public._pets_lock();

revoke all on function public._pets_lock() from public, anon, authenticated;
