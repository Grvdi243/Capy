-- ============================================================
--  045 : revoir ses erreurs rapporte 5 pièces en tout (demande de Glady, 24/12/2026).
--  L'app le propose une seule fois après chaque séance. 5 pièces dès une bonne réponse, et l'xp des bonnes réponses,
--  comme feed() ; même anti-spam : une récompense toutes les 20 s, toutes séances confondues.
--  À coller AVANT de mettre l'app en ligne. Additif et relançable.
-- ============================================================
create or replace function public.feed_errors(correct int) returns json
language plpgsql volatile security definer set search_path = public as $$
declare me public.profiles; n int := greatest(0, least(coalesce(correct, 0), 10));
begin
  select * into me from public.profiles where user_id = auth.uid();
  if not found or not exists (select 1 from public.pets where owner_id = me.user_id) then
    raise exception 'pas encore d''animal';
  end if;
  if n > 0 and not exists (
    select 1 from public.events where actor_id = me.user_id and kind = 'feed' and created_at > now() - interval '20 seconds'
  ) then
    update public.pets set xp = xp + n where owner_id = me.user_id;
    update public.profiles set coins = coins + 5 where user_id = me.user_id;
    insert into public.events (pair_id, actor_id, kind, amount) values (me.pair_id, me.user_id, 'feed', n);
  end if;
  return public.get_state();
end $$;
revoke all on function public.feed_errors(int) from public, anon;
grant execute on function public.feed_errors(int) to authenticated;
