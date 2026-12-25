-- Suivi d'usage (050) : chaque nuit, efface les visites de plus de 90 jours, même si plus personne n'ouvre l'app.
-- À coller une fois dans le SQL Editor, après la migration 050. Arrêter : select cron.unschedule('capy-usage-purge');
create extension if not exists pg_cron;
select cron.unschedule('capy-usage-purge') where exists (select 1 from cron.job where jobname = 'capy-usage-purge');
select cron.schedule('capy-usage-purge', '17 3 * * *', $$ delete from public.app_visits where at < now() - interval '90 days' $$);
