-- ============================================================
--  040 : l'anglais, troisième langue à apprendre (choisie à l'inscription). ADDITIVE et relançable :
--  aucun compte existant ne change. À appliquer AVANT l'app (sinon l'inscription en anglais échoue),
--  avec la fonction `speech` redéployée (sinon le micro répond « bad_request » en anglais).
--  Test : node --test tools/sql_anglais_test.mjs
-- ============================================================
alter table public.profiles drop constraint if exists profiles_learning_check;
alter table public.profiles add constraint profiles_learning_check check (learning in ('lingala', 'espagnol', 'anglais'));
