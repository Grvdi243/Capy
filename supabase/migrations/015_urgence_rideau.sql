-- ============================================================
--  015 : le chat coincé en haut du rideau est mis en scène dans l'app : il peut être tiré.
--  Redéfinit _event_kinds (013, 014). Relançable. À appliquer une fois l'app à jour en ligne.
-- ============================================================
create or replace function public._event_kinds(p_species text, p_has_toy boolean, p_lessons int) returns text[]
language sql immutable as $$
  select case p_species
    when 'capybara' then array['rain']
    when 'chat'     then array['curtain']
    else array[]::text[] end
$$;
revoke all on function public._event_kinds(text, boolean, int) from public, anon, authenticated;
