-- ============================================================
--  Programmation des rappels : toutes les 15 min, la base appelle l'Edge Function `notify` ({ kind: "tick" }).
--  PAS une migration (pg_cron, pg_net et Vault n'existent que sur Supabase) : à coller une fois dans
--  SQL Editor, APRÈS 017 et 018, et après avoir déployé `notify` avec le secret CRON_SECRET.
--  Relançable (le job est remplacé).
--
--  AVANT, une seule fois, dans SQL Editor (valeurs à ne jamais mettre dans git) :
--    select vault.create_secret('https://mevnzobjecijiajkbjny.supabase.co', 'capy_project_url');
--    select vault.create_secret('<la valeur de CRON_SECRET dans .env>', 'capy_cron_secret');
--  Le secret est dédié au cron (pas la clé secrète de Supabase) : s'il fuit, il ne permet que de
--  déclencher un passage (qui n'envoie que ce qui est dû).
--
--  ⚠️ Remplacer TOUT le texte <la valeur…> (chevrons compris), sans espace ni retour à la ligne : un
--  secret qui ne correspond pas fait répondre la fonction 401 « refusé » et AUCUNE notification ne part
--  (panne du 18/12/2026). Corriger : select vault.update_secret(
--    (select id from vault.secrets where name = 'capy_cron_secret'), '<la valeur de CRON_SECRET>');
--
--  Vérifier : select * from cron.job_run_details order by start_time desc limit 5;
--             select status_code, content, error_msg from net._http_response order by created desc limit 5;
--             (attendu : 200 et {"due":…,"sent":…} ; 401 « refusé » = secret du Vault ≠ CRON_SECRET)
--  Arrêter :  select cron.unschedule('capy-notify');
-- ============================================================
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('capy-notify') where exists (select 1 from cron.job where jobname = 'capy-notify');

select cron.schedule(
  'capy-notify',
  '*/15 * * * *',
  $$
  select net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'capy_project_url') || '/functions/v1/notify',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'capy_cron_secret')
    ),
    body    := '{"kind": "tick"}'::jsonb,
    -- 5 s par défaut : trop court pour un démarrage à froid de la fonction (le cron abandonnait sans réponse)
    timeout_milliseconds := 30000
  );
  $$
);
