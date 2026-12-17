-- ============================================================
--  014 : l'averse (capybara) est mise en scène dans l'app : elle peut être tirée.
--  Redéfinit _event_kinds (013). Relançable. À appliquer après 013, une fois l'app à jour en ligne.
-- ============================================================
create or replace function public._event_kinds(p_species text, p_has_toy boolean, p_lessons int) returns text[]
language sql immutable as $$
  select case p_species
    when 'capybara' then array['rain']
    else array[]::text[] end
$$;
revoke all on function public._event_kinds(text, boolean, int) from public, anon, authenticated;
