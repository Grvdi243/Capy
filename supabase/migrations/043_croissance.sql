-- ============================================================
--  Capy : les animaux grandissent (js/croissance.js)
--  L'âge se calcule dans l'app depuis l'xp. Un animal déjà là garde sa taille du jour : on note son xp d'aujourd'hui
--  (xp_avant), il grandit à partir de là. Les animaux nés après ont null et commencent bébés.
--  Relançable : l'xp n'est notée qu'à la création de la colonne. À coller juste APRÈS la mise en ligne de l'app :
--  un animal adopté entre-temps avec l'ancienne app aurait null et rapetisserait à l'arrivée de la nouvelle.
--  Dernière version de _pet_json : ne plus rejouer 031 sans repasser celle-ci.
-- ============================================================
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'pets' and column_name = 'xp_avant') then
    alter table public.pets add column xp_avant int;
    update public.pets set xp_avant = xp;
  end if;
end $$;

create or replace function public._pet_json(p_owner uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare p public.pets; hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
        z text; ill public.pet_illnesses; done public.pet_illnesses;
begin
  select * into p from public.pets where owner_id = p_owner;
  if not found then return null; end if;
  select tz into z from public.profiles where user_id = p_owner;
  select * into ill from public.pet_illnesses where owner_id = p_owner and cured_at is null;
  select * into done from public.pet_illnesses
   where owner_id = p_owner and cured_at > now() - interval '20 minutes' order by cured_at desc limit 1;
  return json_build_object(
    'species', p.species,
    'look',    p.look,
    'salon',   p.salon,
    'name',    p.name,
    'hunger',  public._decay(p.hunger, p.hunger_at, hr),
    'love',    public._decay(p.love,   p.love_at,   lr),
    'xp',      p.xp,
    'xp_avant', p.xp_avant,
    'health',  round(public._health(p, now(), z))::int,
    'sick',    p.ill_since is not null,
    'illness', case when ill.id is null then null else json_build_object(
                 'id', ill.id, 'kind', ill.kind, 'cause', ill.cause, 'started_at', ill.started_at) end,
    -- la convalescence : guérie depuis moins de 20 min (le signe reste visible)
    'healed',  case when done.id is null then null else json_build_object(
                 'kind', done.kind, 'cured_at', done.cured_at, 'reward', done.reward) end
  );
end $$;
revoke all on function public._pet_json(uuid) from public, anon, authenticated;
