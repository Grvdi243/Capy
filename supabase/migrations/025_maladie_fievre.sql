-- ============================================================
--  025 : la fièvre est mise en scène dans l'app (jauge, bouton Soigner, animal malade) : elle peut être tirée.
--  Redéfinit _illness_kinds (024, vide) : la fièvre, pour la négligence, toutes espèces. Relançable.
--  ⚠️ À coller seulement une fois l'app à jour en ligne (sinon l'app d'avant refuserait les repas sans
--  savoir soigner). Ne pas recoller 024 après : elle remettrait _illness_kinds à vide.
-- ============================================================
create or replace function public._illness_kinds(p_species text, p_cause text) returns text[]
language sql immutable as $$
  select case p_cause
    when 'neglect' then array['fever']
    else array[]::text[] end
$$;
revoke all on function public._illness_kinds(text, text) from public, anon, authenticated;
