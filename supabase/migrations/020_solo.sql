-- ============================================================
--  020 : mode solo et se délier (docs/superpowers/specs/2026-12-18-mode-solo-design.md)
--  Additive et relançable. À coller dans Supabase (SQL Editor), puis pousser l'app aussitôt.
-- ============================================================

-- 1. Le journal ne dépend plus du lien : un compte seul peut gagner des pièces, caresser, acheter, manger ;
--    et une paire supprimée n'efface plus le journal qui sert au plafond de pièces et à l'anti-spam.
alter table public.events alter column pair_id drop not null;
alter table public.events drop constraint if exists events_pair_id_fkey;
alter table public.events add constraint events_pair_id_fkey
  foreign key (pair_id) references public.pairs (id) on delete set null;

-- 2. Chacun choisit son propre animal (seul ou lié) ; il arrive avec son petit sac de croquettes
create or replace function public.choose_pet(p_species text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profil manquant'; end if;
  if exists (select 1 from public.pets where owner_id = me.user_id) then raise exception 'déjà choisi'; end if;

  insert into public.pets (owner_id, species) values (me.user_id, p_species);
  insert into public.inventory (user_id, item_id, qty) values (me.user_id, 'croquettes', 3)
  on conflict (user_id, item_id) do nothing;
  insert into public.events (pair_id, actor_id, kind, species) values (me.pair_id, me.user_id, 'choose', p_species);
  return public.get_state();
end $$;

-- 3. Se délier : la paire est dissoute, les deux redeviennent seuls. Chacun garde animal, pièces, leçons, objets.
--    Duels, farces, cadeaux, lettres partent avec la paire (cascade) ; le journal reste (set null).
create or replace function public.leave_pair() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; d public.duels;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found or me.pair_id is null then raise exception 'pas encore relié'; end if;

  perform public._settle_duels(me.pair_id);                 -- un duel fini mais pas réglé verse son pot
  for d in select * from public.duels where pair_id = me.pair_id and status = 'live' for update loop
    update public.profiles set coins = coins + d.stake where user_id in (d.challenger_id, d.opponent_id);
  end loop;                                                  -- un duel en cours rend sa mise à chacun

  update public.profiles set pair_id = null, slot = null where pair_id = me.pair_id;
  delete from public.pairs where id = me.pair_id;
  return public.get_state();
end $$;

revoke all on function public.leave_pair() from public, anon;
grant execute on function public.leave_pair() to authenticated;
