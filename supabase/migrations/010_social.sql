-- ============================================================
--  Migration 010 : farces et gentillesses entre vous deux (depuis Espionner). ADDITIVE :
--  à lancer UNE fois dans Supabase → SQL Editor, après 009. Relançable sans danger.
--
--  Le but reste d'apprendre : on agit, on se protège et on répare grâce aux leçons.
--  - Jetons d'action : +1 par leçon réussie (8/10 ou plus, révisions comprises), au plus 1 par
--    leçon toutes les 12 h (sinon refaire 3 fois la leçon 1 remplirait la réserve), réserve de 3.
--    Une farce coûte 1 jeton, même si elle est bloquée.
--  - Bouclier : une leçon réussie (qui a rapporté un jeton) dans les dernières 24 h protège de la
--    prochaine farce ; consommé quand il en bloque une, et l'auteur le voit.
--  - « Mettre le bazar » : une déco de l'autre renversée + de la boue. Tant que c'est là, ses
--    caresses donnent moitié moins d'amour (il boude). Au plus un bazar ouvert par personne
--    (index unique partiel) ; il disparaît tout seul après 48 h (règlement paresseux, sans cron).
--    Réparé par un mini-quiz (validé côté client, comme le duel) ou 15 pièces.
--  - « Offrir à manger » : 10 pièces du donneur → 1 portion chez l'autre (réserve plafonnée), 3 par jour.
--  - « Mot doux » : une phrase dans la langue que l'autre apprend + son sens. L'autre la traduit,
--    puis découvre le sens voulu (caché jusque-là) ; 5 pièces pour l'effort, juste ou pas, une
--    fois par jour. L'auteur voit la traduction.
-- ============================================================

-- ---------- Jetons, bouclier ----------
alter table public.profiles add column if not exists action_tokens int not null default 0;
alter table public.profiles add column if not exists shield_at timestamptz; -- null : pas de bouclier
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_action_tokens_check') then
    alter table public.profiles add constraint profiles_action_tokens_check check (action_tokens between 0 and 3);
  end if;
end $$;
-- passed_at garde la PREMIÈRE réussite ; last_pass_at, la dernière qui a rapporté un jeton
alter table public.lesson_progress add column if not exists last_pass_at timestamptz;

-- ---------- Tables ----------
create table if not exists public.pranks (
  id          uuid primary key default gen_random_uuid(),
  pair_id     uuid not null references public.pairs (id) on delete cascade,
  from_id     uuid not null references public.profiles (user_id) on delete cascade,
  to_id       uuid not null references public.profiles (user_id) on delete cascade,
  kind        text not null check (kind in ('mess')),
  item        text,                       -- la déco renversée (null : il n'en a pas, seulement la boue)
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  resolution  text check (resolution in ('shield', 'quiz', 'coins', 'expired')),
  seen_to     boolean not null default false, -- la victime a vu la nouvelle
  seen_from   boolean not null default false  -- l'auteur a vu la fin (bloqué, réparé, disparu)
);
create unique index if not exists pranks_one_open on public.pranks (to_id) where resolved_at is null;

create table if not exists public.gifts (
  id         bigint generated always as identity primary key,
  pair_id    uuid not null references public.pairs (id) on delete cascade,
  from_id    uuid not null references public.profiles (user_id) on delete cascade,
  to_id      uuid not null references public.profiles (user_id) on delete cascade,
  item       text not null,
  qty        int not null check (qty > 0),
  created_at timestamptz not null default now(),
  seen       boolean not null default false
);
create index if not exists gifts_from_day on public.gifts (from_id, created_at);

-- Texte d'une lettre : 1 à 200 caractères, retours à la ligne permis, pas d'autre caractère de contrôle
create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  pair_id     uuid not null references public.pairs (id) on delete cascade,
  from_id     uuid not null references public.profiles (user_id) on delete cascade,
  to_id       uuid not null references public.profiles (user_id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 200 and body !~ '[\x01-\x09\x0b-\x1f\x7f]'),
  meaning     text not null check (char_length(meaning) between 1 and 200 and meaning !~ '[\x01-\x09\x0b-\x1f\x7f]'),
  created_at  timestamptz not null default now(),
  opened_at   timestamptz,
  answer      text check (answer is null or (char_length(answer) between 1 and 200 and answer !~ '[\x01-\x09\x0b-\x1f\x7f]')),
  answered_at timestamptz,
  rewarded    boolean not null default false
);
create index if not exists notes_to on public.notes (to_id, created_at desc);

alter table public.pranks enable row level security;
alter table public.gifts enable row level security;
alter table public.notes enable row level security;
revoke all on public.pranks, public.gifts, public.notes from anon, authenticated;

-- ---------- Fonctions internes ----------
-- Nettoie un texte de lettre (espaces, retours à la ligne) ou refuse
create or replace function public._note_text(p text) returns text
language plpgsql immutable set search_path = public as $$
declare t text := regexp_replace(coalesce(p, ''), '\r\n?', E'\n', 'g');
begin
  t := regexp_replace(t, '[ \t]+', ' ', 'g');
  t := regexp_replace(t, E' ?\n ?', E'\n', 'g');
  t := regexp_replace(t, E'\n{3,}', E'\n\n', 'g');
  t := btrim(t, E' \n');
  if char_length(t) < 1 or char_length(t) > 200 or t ~ '[\x01-\x09\x0b-\x1f\x7f]' then
    raise exception 'texte invalide';
  end if;
  return t;
end $$;

-- Le bazar disparaît tout seul après 48 h (appelé par get_state, pet et les RPC de farce)
create or replace function public._expire_pranks(p_pair uuid) returns void
language sql volatile security definer set search_path = public as $$
  update public.pranks set resolved_at = created_at + interval '48 hours', resolution = 'expired'
   where pair_id = p_pair and resolved_at is null and created_at <= now() - interval '48 hours';
$$;

-- Le partenaire de me (qui doit être relié, l'autre doit avoir son animal), ligne verrouillée
create or replace function public._partner_of(me public.profiles) returns public.profiles
language plpgsql volatile security definer set search_path = public as $$
declare partner public.profiles;
begin
  if me.user_id is null or me.pair_id is null then raise exception 'pas encore de paire'; end if;
  select * into partner from public.profiles where pair_id = me.pair_id and user_id <> me.user_id for update;
  if not found then raise exception 'pas encore de paire'; end if;
  if not exists (select 1 from public.pets where owner_id = partner.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  return partner;
end $$;

-- ---------- Leçons : jetons et bouclier ----------
create or replace function public.complete_lesson(p_lesson text, p_good int, p_total int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  n int := greatest(1, least(coalesce(p_total, 10), 20));
  g int := greatest(0, least(coalesce(p_good, 0), n));
  score smallint := round(10.0 * g / n);
  k int;
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then raise exception 'pas de profil'; end if;
  insert into public.lesson_progress as lp (user_id, lesson_id, best, passed_at)
  values (auth.uid(), p_lesson, score, case when score >= 8 then now() end)
  on conflict (user_id, lesson_id) do update
    set best = greatest(lp.best, excluded.best),
        passed_at = coalesce(lp.passed_at, excluded.passed_at),
        updated_at = now();
  if score >= 8 then
    -- au plus un jeton (et un bouclier) par leçon toutes les 12 h
    update public.lesson_progress set last_pass_at = now()
     where user_id = auth.uid() and lesson_id = p_lesson
       and (last_pass_at is null or last_pass_at <= now() - interval '12 hours');
    get diagnostics k = row_count;
    if k = 1 then
      update public.profiles set action_tokens = least(3, action_tokens + 1), shield_at = now()
       where user_id = auth.uid();
    end if;
  end if;
  return public.get_progress();
end $$;

-- ---------- Farce : mettre le bazar ----------
create or replace function public.prank_mess() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; deco text;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
  if me.action_tokens < 1 then raise exception 'pas de jeton : réussis une leçon'; end if;
  perform public._expire_pranks(me.pair_id);
  if exists (select 1 from public.pranks where to_id = partner.user_id and resolved_at is null) then
    raise exception 'c''est déjà le bazar chez l''autre';
  end if;
  update public.profiles set action_tokens = action_tokens - 1 where user_id = me.user_id;
  if partner.shield_at > now() - interval '24 hours' then
    -- Bloqué : le bouclier tombe, le jeton est perdu, les deux le voient
    update public.profiles set shield_at = null where user_id = partner.user_id;
    insert into public.pranks (pair_id, from_id, to_id, kind, resolved_at, resolution, seen_from)
    values (me.pair_id, me.user_id, partner.user_id, 'mess', now(), 'shield', true);
  else
    select i.item_id into deco
      from public.inventory i join public.shop_items s on s.id = i.item_id
     where i.user_id = partner.user_id and i.qty > 0 and s.kind = 'decor'
     order by random() limit 1;
    insert into public.pranks (pair_id, from_id, to_id, kind, item)
    values (me.pair_id, me.user_id, partner.user_id, 'mess', deco);
  end if;
  return public.get_state();
end $$;

-- Réparer le bazar chez soi : 'quiz' (mini-quiz réussi, gratuit) ou 'coins' (15 pièces)
create or replace function public.repair_mess(p_how text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; pr public.pranks; k int;
begin
  if p_how not in ('quiz', 'coins') then raise exception 'réparation inconnue'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  if not found or me.pair_id is null then raise exception 'pas encore de paire'; end if;
  perform public._expire_pranks(me.pair_id);
  select * into pr from public.pranks where to_id = me.user_id and resolved_at is null for update;
  if not found then raise exception 'rien à réparer'; end if;
  if p_how = 'coins' then
    update public.profiles set coins = coins - 15 where user_id = me.user_id and coins >= 15;
    get diagnostics k = row_count;
    if k <> 1 then raise exception 'pas assez de pièces'; end if;
  end if;
  update public.pranks set resolved_at = now(), resolution = p_how, seen_to = true where id = pr.id;
  return public.get_state();
end $$;

-- ---------- Gentillesse : offrir à manger ----------
create or replace function public.gift_food() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; cap int; have int; k int;
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
  if (select count(*) from public.gifts where from_id = me.user_id and created_at > date_trunc('day', now())) >= 3 then
    raise exception 'trois cadeaux par jour';
  end if;
  select max_qty into cap from public.shop_items where id = 'croquettes';
  select coalesce(max(qty), 0) into have from public.inventory where user_id = partner.user_id and item_id = 'croquettes';
  if have >= cap then raise exception 'sa réserve est pleine'; end if;
  update public.profiles set coins = coins - 10 where user_id = me.user_id and coins >= 10;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'pas assez de pièces'; end if;
  insert into public.inventory (user_id, item_id, qty) values (partner.user_id, 'croquettes', 1)
  on conflict (user_id, item_id) do update set qty = public.inventory.qty + 1;
  insert into public.gifts (pair_id, from_id, to_id, item, qty) values (me.pair_id, me.user_id, partner.user_id, 'croquettes', 1);
  return public.get_state();
end $$;

-- ---------- Gentillesse : mot doux ----------
create or replace function public.send_note(p_body text, p_meaning text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; b text := public._note_text(p_body); m text := public._note_text(p_meaning);
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
  if (select count(*) from public.notes where from_id = me.user_id and answered_at is null) >= 3 then
    raise exception 'attends qu''il réponde à tes lettres';
  end if;
  if exists (select 1 from public.notes where from_id = me.user_id and created_at > now() - interval '30 seconds') then
    raise exception 'une lettre à la fois';
  end if;
  insert into public.notes (pair_id, from_id, to_id, body, meaning) values (me.pair_id, me.user_id, partner.user_id, b, m);
  return public.get_state();
end $$;

-- Ouvrir l'enveloppe (une fois : l'animation d'ouverture ne se rejoue pas)
create or replace function public.open_note(p_id uuid) returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.notes set opened_at = coalesce(opened_at, now()) where id = p_id and to_id = auth.uid();
  return public.get_state();
end $$;

-- Répondre : sa traduction. Le sens voulu devient visible ; 5 pièces une fois par jour
create or replace function public.answer_note(p_id uuid, p_answer text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare a text := public._note_text(p_answer); k int; paid boolean;
begin
  paid := exists (select 1 from public.notes where to_id = auth.uid() and rewarded and answered_at > date_trunc('day', now()));
  update public.notes
     set answer = a, answered_at = now(), opened_at = coalesce(opened_at, now()), rewarded = not paid
   where id = p_id and to_id = auth.uid() and answered_at is null;
  get diagnostics k = row_count;
  if k <> 1 then raise exception 'lettre introuvable'; end if;
  if not paid then update public.profiles set coins = coins + 5 where user_id = auth.uid(); end if;
  return public.get_state();
end $$;

-- Les nouvelles ont été vues (feuille « Pendant ton absence » refermée)
create or replace function public.mark_seen() returns json
language plpgsql volatile security definer set search_path = public as $$
begin
  update public.pranks set seen_to = true where to_id = auth.uid() and not seen_to;
  update public.pranks set seen_from = true where from_id = auth.uid() and resolved_at is not null and not seen_from;
  update public.gifts set seen = true where to_id = auth.uid() and not seen;
  return public.get_state();
end $$;

-- ---------- Caresse : moitié moins d'amour tant que c'est le bazar (identique à 007 sinon) ----------
create or replace function public.pet() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; h real; sulk boolean;
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'pet' and created_at > now() - interval '4 seconds'
  ) then
    sulk := exists (select 1 from public.pranks where to_id = me.user_id and resolved_at is null
                     and created_at > now() - interval '48 hours');
    select public._decay(hunger, hunger_at, public._hunger_per_hour()) into h from public.pets where owner_id = me.user_id;
    update public.pets
       set love = least(100, public._decay(love, love_at, public._love_per_hour())
                  + (case when h < 30 then 2 else 4 end) * (case when sulk then 0.5 else 1 end)),
           love_at = now()
     where owner_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'pet', 1);
  end if;
  return public.get_state();
end $$;

-- ---------- Ce que voit chacun ----------
create or replace function public._social_json(p_me uuid, p_partner uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'tokens', me.action_tokens,
    'shield', coalesce(me.shield_at > now() - interval '24 hours', false),
    -- Le bazar chez moi, et chez l'autre (vu en espionnant : « déjà en désordre »)
    'mess', (select json_build_object('id', id, 'item', item, 'created_at', created_at,
                                      'expires_at', created_at + interval '48 hours')
               from public.pranks where to_id = p_me and resolved_at is null),
    'partner_mess', (select json_build_object('id', id, 'item', item, 'created_at', created_at)
                       from public.pranks where to_id = p_partner and resolved_at is null),
    -- Pas encore vu : farces subies (ou bloquées), fin de mes farces, cadeaux reçus
    'news', (
      select coalesce(json_agg(x order by x.at), '[]'::json) from (
        select case when resolution = 'shield' then 'blocked' else 'mess' end as type,
               item, null::text as how, null::int as qty, created_at as at
          from public.pranks where to_id = p_me and not seen_to
        union all
        select 'mess_end', item, resolution, null, resolved_at
          from public.pranks where from_id = p_me and resolved_at is not null and not seen_from
        union all
        select 'gift', item, null, qty, created_at
          from public.gifts where to_id = p_me and not seen
      ) x
    ),
    -- Lettres reçues : le sens voulu reste caché tant qu'on n'a pas proposé sa traduction
    'notes_in', (
      select coalesce(json_agg(json_build_object('id', id, 'body', body, 'created_at', created_at,
               'opened', opened_at is not null, 'answer', answer,
               'meaning', case when answered_at is not null then meaning end) order by created_at desc), '[]'::json)
        from (select * from public.notes where to_id = p_me order by created_at desc limit 10) n
    ),
    'notes_out', (
      select coalesce(json_agg(json_build_object('id', id, 'body', body, 'meaning', meaning, 'created_at', created_at,
               'opened', opened_at is not null, 'answer', answer) order by created_at desc), '[]'::json)
        from (select * from public.notes where from_id = p_me order by created_at desc limit 5) n
    )
  ) from public.profiles me where me.user_id = p_me;
$$;

-- get_state : identique à 006, plus « social » (et l'expiration paresseuse du bazar)
create or replace function public.get_state() returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; pr public.pairs; last_duel uuid; sp text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into me from public.profiles where user_id = auth.uid();
  if not found then return json_build_object('me', null); end if;

  if me.pair_id is not null then
    perform public._settle_duels(me.pair_id);                          -- peut verser un pot
    perform public._expire_pranks(me.pair_id);
    select * into me from public.profiles where user_id = auth.uid();  -- solde à jour
    select * into pr from public.pairs where id = me.pair_id;
    select * into partner from public.profiles where pair_id = me.pair_id and user_id <> me.user_id;
    select id into last_duel from public.duels
     where pair_id = me.pair_id
       and (status in ('pending', 'live') or (status = 'done' and ends_at > now() - interval '10 minutes'))
     order by created_at desc limit 1;
  end if;
  select species into sp from public.pets where owner_id = me.user_id;

  return json_build_object(
    'me', json_build_object('name', me.name, 'learning', me.learning, 'coins', me.coins),
    'pair', case when me.pair_id is null then null else json_build_object(
      'code', case when pr.code_expires_at > now() then pr.code end,
      'code_expires_at', pr.code_expires_at) end,
    'partner', case when partner.user_id is null then null
               else json_build_object('name', partner.name, 'learning', partner.learning) end,
    'my_pet', public._pet_json(me.user_id),
    'partner_pet', case when partner.user_id is null then null else public._pet_json(partner.user_id) end,
    'events', (
      select coalesce(json_agg(e), '[]'::json) from (
        select pf.name, ev.kind, ev.species, ev.created_at, (ev.actor_id = me.user_id) as mine
        from public.events ev join public.profiles pf on pf.user_id = ev.actor_id
        where ev.pair_id = me.pair_id
        order by ev.created_at desc limit 6
      ) e
    ),
    'duel_topic', case when partner.user_id is null then null else 'duel:' || me.pair_id::text end,
    'duel_max_stake', case when partner.user_id is null then 0 else least(me.coins, partner.coins) end,
    'duel', case when last_duel is null then null else public._duel_json(last_duel) end,
    'lessons_passed', public._lessons_passed(me.user_id),
    'inventory', (
      select coalesce(json_agg(json_build_object('id', item_id, 'qty', qty, 'x', pos_x, 'z', pos_z, 'rot', rot) order by acquired_at), '[]'::json)
        from public.inventory where user_id = me.user_id and qty > 0
    ),
    'partner_items', case when partner.user_id is null then '[]'::json else (
      select coalesce(json_agg(json_build_object('id', i.item_id, 'x', i.pos_x, 'z', i.pos_z, 'rot', i.rot) order by i.acquired_at), '[]'::json)
        from public.inventory i join public.shop_items s on s.id = i.item_id
       where i.user_id = partner.user_id and i.qty > 0 and s.kind in ('toy', 'decor')
    ) end,
    'shop', case when sp is null then '[]'::json else (
      select coalesce(json_agg(json_build_object('id', id, 'kind', kind, 'price', price,
               'need_lessons', need_lessons, 'max_qty', max_qty) order by sort, id), '[]'::json)
        from public.shop_items where species is null or species = sp
    ) end,
    'social', case when partner.user_id is null then null else public._social_json(me.user_id, partner.user_id) end
  );
end $$;

-- ---------- Droits ----------
revoke all on function public.prank_mess(), public.repair_mess(text), public.gift_food(),
  public.send_note(text, text), public.open_note(uuid), public.answer_note(uuid, text), public.mark_seen()
  from public, anon;
grant execute on function public.prank_mess(), public.repair_mess(text), public.gift_food(),
  public.send_note(text, text), public.open_note(uuid), public.answer_note(uuid, text), public.mark_seen()
  to authenticated;
-- Fonctions internes : appelées seulement par les RPC (Supabase accorde EXECUTE par défaut)
revoke all on function public._note_text(text), public._expire_pranks(uuid), public._partner_of(public.profiles),
  public._social_json(uuid, uuid) from public, anon, authenticated;
