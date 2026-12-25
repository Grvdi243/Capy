-- Ce que lit le tableau de bord d'usage (npm run usage), en lecture seule. Comptes d'essai de Claude écartés.
-- Seulement qui a dit oui ; des autres, un nombre, jamais un prénom.
with gens as (
  select f.user_id, f.name, f.learning, f.tz, f.usage_ok, f.usage_since, f.active_at, p.species, p.look,
         not exists (select 1 from public.profiles o where o.pair_id = f.pair_id and o.user_id <> f.user_id) as seul
    from public.profiles f
    join auth.users u on u.id = f.user_id
    left join public.pets p on p.owner_id = f.user_id
   where coalesce(u.email, '') not ilike '%@example.com'
)
select json_build_object(
  'personnes', coalesce((select json_agg(json_build_object('id', user_id, 'nom', name, 'langue', learning, 'tz', coalesce(tz, 'Europe/Brussels'),
      'espece', species, 'look', look, 'seul', seul, 'depuis', usage_since) order by name) from gens where usage_ok), '[]'::json),
  'visites', coalesce((select json_agg(json_build_object('user_id', v.user_id, 'id', v.id, 'at', v.at, 'info', v.info) order by v.at)
      from public.app_visits v join gens g using (user_id) where g.usage_ok and v.at > now() - interval '90 days'), '[]'::json),
  'sans_reponse', (select count(*) from gens where usage_ok is null and active_at > now() - interval '30 days'),
  'refus', (select count(*) from gens where usage_ok is false and active_at > now() - interval '30 days')
) as d;
