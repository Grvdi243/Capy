-- ============================================================
--  037 : un ancien animal choisit parmi les cinq compagnons (demande de Glady, 22/12/2026).
--  La 028 le limitait à ceux de son lieu. S'il change de lieu, les jouets et la déco de l'ancien n'y ont plus
--  leur place : ils sont remboursés en pièces, au prix de la boutique. Nom, xp, jauges, pièces, trousses et
--  portions restent. Toujours une seule fois (look null).
--  Additive et relançable ; à appliquer AVANT l'app (l'ancienne app continue de marcher).
-- ============================================================

create or replace function public.choose_look(p_look text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); ancien text; lieu text; rendu int := 0;
begin
  if p_look is null then raise exception 'apparence manquante'; end if;
  lieu := case
    when p_look in ('chat-blanc', 'chat-gris') then 'chat'
    when p_look in ('renard-vanille', 'renard-roux', 'alpaga-beige', 'alpaga-noir', 'lemur-cendre', 'lemur-roux') then 'chien'
    when p_look in ('cygne', 'caneton') then 'capybara' end;
  if lieu is null then raise exception 'apparence inconnue'; end if;

  -- verrou : deux appels en même temps ne remboursent pas deux fois
  select species into ancien from public.pets where owner_id = me and look is null for update;
  if not found then raise exception 'déjà choisi'; end if;
  update public.pets set species = lieu, look = p_look where owner_id = me;

  if ancien <> lieu then
    with partis as (
      delete from public.inventory i using public.shop_items s
       where i.user_id = me and s.id = i.item_id and s.species = ancien
      returning i.qty * s.price as valeur)
    select coalesce(sum(valeur), 0)::int into rendu from partis;
    update public.profiles set coins = coins + rendu where user_id = me;
    -- une urgence ou une farce mise en scène dans l'ancien décor s'arrête là, sans pénalité
    update public.pet_events set resolved_at = now(), outcome = 'saved' where owner_id = me and resolved_at is null;
    update public.pranks set resolved_at = now(), resolution = 'expired', seen_to = true where to_id = me and resolved_at is null;
  end if;
  return public.get_state();
end $$;

revoke all on function public.choose_look(text) from public, anon;
grant execute on function public.choose_look(text) to authenticated;
