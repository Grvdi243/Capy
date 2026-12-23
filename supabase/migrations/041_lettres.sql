-- ============================================================
--  041 : les lettres en avion. Une lettre est un simple message : plus de sens caché ni de traduction à deviner.
--  Pas encore ouverte, elle attend par terre chez l'autre ; ouverte (open_note, 010), elle va dans sa boîte à lettres.
--  Additif et relançable. À appliquer AVANT l'app. Les anciennes fonctions (send_note, answer_note) restent
--  pour les apps pas encore à jour ; les anciens mots doux gardent leur sens, montré dans la boîte.
--  _social_json : identique à 027, plus letters, letters_read et letters_out. Ne plus rejouer 010 ni 027 ensuite.
-- ============================================================
alter table public.notes alter column meaning drop not null;
create index if not exists notes_from on public.notes (from_id, created_at desc);

-- p_id : choisi par l'app et gardé avec le brouillon. Réponse perdue en route, l'app renvoie : la lettre n'est pas doublée.
create or replace function public.send_letter(p_id uuid, p_body text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; b text := public._note_text(p_body);
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_id is null then raise exception 'lettre invalide'; end if;
  select * into me from public.profiles where user_id = auth.uid() for update;
  if exists (select 1 from public.notes where id = p_id and from_id = auth.uid()) then return public.get_state(); end if;
  partner := public._partner_of(me);
  -- Dix avions par terre au plus : la pièce de l'autre n'est pas une corbeille à papier
  if (select count(*) from public.notes where from_id = me.user_id and to_id = partner.user_id and opened_at is null) >= 10 then
    raise exception 'attends qu''il ouvre tes lettres';
  end if;
  if exists (select 1 from public.notes where from_id = me.user_id and created_at > now() - interval '10 seconds') then
    raise exception 'une lettre à la fois';
  end if;
  insert into public.notes (id, pair_id, from_id, to_id, body) values (p_id, me.pair_id, me.user_id, partner.user_id, b);
  return public.get_state();
end $$;

-- L'ancien mot doux : la nouvelle app ne traduit plus, compter les lettres sans réponse bloquerait une app pas à jour
create or replace function public.send_note(p_body text, p_meaning text) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; partner public.profiles; b text := public._note_text(p_body); m text := public._note_text(p_meaning);
begin
  select * into me from public.profiles where user_id = auth.uid() for update;
  partner := public._partner_of(me);
  if (select count(*) from public.notes where from_id = me.user_id and opened_at is null) >= 10 then
    raise exception 'attends qu''il réponde à tes lettres';
  end if;
  if exists (select 1 from public.notes where from_id = me.user_id and created_at > now() - interval '30 seconds') then
    raise exception 'une lettre à la fois';
  end if;
  insert into public.notes (pair_id, from_id, to_id, body, meaning) values (me.pair_id, me.user_id, partner.user_id, b, m);
  return public.get_state();
end $$;

-- La boîte à lettres : celles que j'ai ouvertes, de la plus récente à la plus ancienne (100 au plus)
create or replace function public.my_letters() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', id, 'body', body, 'meaning', meaning, 'created_at', created_at) order by created_at desc), '[]'::json)
    from (select * from public.notes where to_id = auth.uid() and opened_at is not null order by created_at desc limit 100) n;
$$;

create or replace function public._social_json(p_me uuid, p_partner uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'tokens', me.action_tokens,
    'shield', coalesce(me.shield_at > now() - interval '24 hours', false),
    -- Le bazar chez moi, et chez l'autre (vu en espionnant : « déjà en désordre »)
    'mess', (select json_build_object('id', id, 'item', item, 'created_at', created_at,
                                      'level', level, 'price', public._mess_price(level),
                                      'expires_at', created_at + interval '48 hours')
               from public.pranks where to_id = p_me and resolved_at is null),
    'partner_mess', (select json_build_object('id', id, 'item', item, 'created_at', created_at,
                                              'level', level, 'price', public._mess_price(level))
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
    ),
    -- Lettres en avion (041) : toutes celles qui attendent par terre, de la plus ancienne à la plus récente ;
    -- le nombre de lues (la boîte à lettres) ; mes lettres que l'autre n'a pas encore ouvertes
    'letters', (
      select coalesce(json_agg(json_build_object('id', id, 'body', body, 'created_at', created_at) order by created_at), '[]'::json)
        from public.notes where to_id = p_me and opened_at is null
    ),
    'letters_read', (select count(*) from public.notes where to_id = p_me and opened_at is not null),
    'letters_out', (
      select coalesce(json_agg(json_build_object('id', id, 'body', body, 'created_at', created_at) order by created_at), '[]'::json)
        from public.notes where from_id = p_me and opened_at is null
    )
  ) from public.profiles me where me.user_id = p_me;
$$;

revoke all on function public.send_letter(uuid, text), public.my_letters() from public, anon;
grant execute on function public.send_letter(uuid, text), public.my_letters() to authenticated;
revoke all on function public._social_json(uuid, uuid) from public, anon, authenticated;

-- Pas de notification pour les lettres (Glady, 24/12/2026, « pour l'instant ») : claim_pushes identique à 036, sans la
-- ligne « note ». Pour les remettre : la rajouter après « sick » (elle est dans 036), et redéployer la fonction notify.
-- 041 est donc aussi la dernière version de claim_pushes.
create or replace function public.claim_pushes(p_now timestamptz default now()) returns json
language plpgsql volatile security definer set search_path = public as $$
declare
  u record; partner record; pet public.pets; ev public.pet_events; ill public.pet_illnesses;
  lt timestamp; today date; hunger real; love real;
  k text; r text; farce json; out json[] := '{}';
  hr real := public._hunger_per_hour(); lr real := public._love_per_hour();
begin
  -- deux passages en même temps : le second ne fait rien (pas de doublon)
  if not pg_try_advisory_xact_lock(hashtext('claim_pushes')) then return '[]'::json; end if;
  delete from public.push_log where sent_at < p_now - interval '30 days';

  for u in
    select pr.* from public.profiles pr
     where exists (select 1 from public.push_subscriptions s where s.user_id = pr.user_id)
       and exists (select 1 from public.pets p where p.owner_id = pr.user_id)
  loop
    select pr.user_id, pr.name into partner from public.profiles pr
     where pr.pair_id = u.pair_id and pr.user_id <> u.user_id;
    -- urgences et maladies créées et réglées même app fermée
    perform public._settle_events(u.user_id);
    perform public._spawn_illness(u.user_id);
    perform public._spawn_event(u.user_id);
    select * into pet from public.pets where owner_id = u.user_id;
    select * into ill from public.pet_illnesses where owner_id = u.user_id and cured_at is null;

    lt := p_now at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels');
    today := lt::date;
    continue when public._push_night(lt);
    -- une farce pas encore annoncée (envoi immédiat raté, nuit, app ouverte) : hors limites, seule à ce passage
    farce := public.claim_prank(u.user_id, p_now);
    if farce is not null then
      out := out || farce;
      continue;
    end if;
    continue when u.active_at is not null and u.active_at > p_now - interval '30 minutes';

    k := null; r := null;
    select * into ev from public.pet_events
     where owner_id = u.user_id and resolved_at is null and started_at <= p_now and deadline > p_now;
    if found and not exists (select 1 from public.push_log where user_id = u.user_id and kind = 'urgent' and ref = ev.id::text) then
      k := 'urgent'; r := ev.id::text;
    end if;

    -- hors urgence et farce : 3 par jour (jour local) et 2 h entre deux
    if k is null and (
         (select count(*) from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
           and (l.sent_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today) >= 3
      or exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind not in ('urgent', 'prank')
                   and l.sent_at > p_now - interval '2 hours')) then
      continue;
    end if;

    if k is null then
      hunger := greatest(0, pet.hunger - hr * extract(epoch from p_now - pet.hunger_at) / 3600);
      love   := greatest(0, pet.love   - lr * extract(epoch from p_now - pet.love_at)   / 3600);

      -- la 1re qui n'a pas déjà été envoyée, par priorité
      select c.kind, c.ref into k, r from (values
          (1, 'sick',   ill.id::text),
          (4, 'hungry', case when ill.id is null and hunger < 35 then pet.hunger_at::text end),
          (5, 'lonely', case when ill.id is null and love < 35 then pet.love_at::text end),
          (6, 'gift',   (select g.id::text from public.gifts g where g.to_id = u.user_id and not g.seen
                          and g.created_at > p_now - interval '12 hours' order by g.created_at desc limit 1)),
          (7, 'partner_lesson', (select max(greatest(lp.passed_at, lp.last_pass_at))::text from public.lesson_progress lp
                          where lp.user_id = partner.user_id
                            and greatest(lp.passed_at, lp.last_pass_at) > p_now - interval '3 hours'
                            and greatest(lp.passed_at, lp.last_pass_at) > coalesce(u.active_at, '-infinity'))),
          (8, 'lesson', case when extract(hour from lt) between 18 and 20
                          and not exists (select 1 from public.lesson_progress lp where lp.user_id = u.user_id
                            and (lp.updated_at at time zone coalesce(nullif(u.tz, ''), 'Europe/Brussels'))::date = today)
                          then today::text end)
        ) as c(prio, kind, ref)
       where c.ref is not null
         and not exists (select 1 from public.push_log l where l.user_id = u.user_id and l.kind = c.kind and l.ref = c.ref)
       order by c.prio limit 1;
    end if;

    continue when k is null;
    insert into public.push_log (user_id, kind, ref, sent_at) values (u.user_id, k, r, p_now)
    on conflict do nothing;
    out := out || json_build_object('user_id', u.user_id, 'kind', k, 'pet', pet.name, 'species', pet.species, 'look', pet.look,
                                    'partner', partner.name, 'event', case when k = 'urgent' then ev.kind end,
                                    'illness', case when k = 'sick' then ill.kind end);
  end loop;
  return array_to_json(out);
end $$;
revoke all on function public.claim_pushes(timestamptz) from public, anon, authenticated;
grant execute on function public.claim_pushes(timestamptz) to service_role;
