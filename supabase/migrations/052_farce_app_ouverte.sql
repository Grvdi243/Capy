-- ============================================================
--  052 : une farce prévient toujours tout de suite, même app ouverte.
--  Avant (032) : rien si l'app avait donné signe de vie depuis moins de 6 min, « la farce se voit à l'écran ».
--  C'est faux pendant une leçon ou une révision, et l'app a pu être refermée juste après s'être signalée.
--  Constaté le 25/12/2026 : Christina, en pleine révision, n'a pas été prévenue de la farce de Glady ;
--  lui, app fermée, l'a été de la sienne dix minutes plus tard.
--  Restent : la nuit (0 h à 7 h, elle attend), une seule fois par farce, rien si elle est vue, finie ou bloquée.
--  Les autres rappels attendent toujours 30 min après la dernière ouverture (claim_pushes, 044, inchangée).
--  052 est la dernière version de claim_prank : ne plus rejouer 036 seule.
--  Additif et relançable. À appliquer après 036 ; rien à redéployer.
-- ============================================================
create or replace function public.claim_prank(p_user uuid, p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; pet public.pets; pr public.pranks;
begin
  select * into me from public.profiles where user_id = p_user;
  if not found or not exists (select 1 from public.push_subscriptions where user_id = p_user) then return null; end if;
  if public._push_night(p_now at time zone coalesce(nullif(me.tz, ''), 'Europe/Brussels')) then return null; end if;

  select * into pr from public.pranks where to_id = p_user and resolved_at is null and not seen_to
   order by created_at desc limit 1;
  if not found then return null; end if;
  insert into public.push_log (user_id, kind, ref, sent_at) values (p_user, 'prank', pr.id::text, p_now)
  on conflict do nothing;
  if not found then return null; end if; -- déjà annoncée

  select * into pet from public.pets where owner_id = p_user;
  return json_build_object('user_id', p_user, 'kind', 'prank', 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                           'partner', (select name from public.profiles where user_id = pr.from_id));
end $$;

revoke all on function public.claim_prank(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.claim_prank(uuid, timestamptz) to service_role;
