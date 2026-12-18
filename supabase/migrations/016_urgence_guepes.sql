-- ============================================================
--  016 : les guêpes autour du chien sont mises en scène dans l'app : elles peuvent être tirées.
--  Redéfinit _event_kinds (013 à 015) : une urgence par espèce. Relançable.
--  À appliquer une fois l'app à jour en ligne.
-- ============================================================
create or replace function public._event_kinds(p_species text, p_has_toy boolean, p_lessons int) returns text[]
language sql immutable as $$
  select case p_species
    when 'capybara' then array['rain']
    when 'chat'     then array['curtain']
    when 'chien'    then array['wasps']
    else array[]::text[] end
$$;
revoke all on function public._event_kinds(text, boolean, int) from public, anon, authenticated;
