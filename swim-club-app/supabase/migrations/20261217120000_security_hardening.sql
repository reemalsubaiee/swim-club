-- Security hardening (17 Dec 2026)
-- 1. New tables, functions and sequences in `public` are no longer open to the browser keys by default.
--    Every new object must be granted on purpose (and still needs RLS policies).
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, public;

-- 2. Drop leftover table rights the app never uses.
revoke references, trigger, truncate on all tables in schema public from anon, authenticated;

-- 3. Parents may only change their own name and phone, not which account a row belongs to.
revoke update on public.parents from authenticated;
grant update (full_name, phone, updated_at) on public.parents to authenticated;

-- 4. Orders: stop one account from filling classes with made-up children.
--    - the same child can't appear twice in one order
--    - at most 6 children per family per season (across all orders)
create or replace function public.place_order(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_parent public.parents;
  v_item jsonb;
  v_class record;
  v_group public.age_groups;
  v_period public.periods;
  v_left int;
  v_sub numeric := 0;
  v_kids int;
  v_rate numeric;
  v_disc numeric;
  v_order uuid;
  v_ref text;
  v_dup text;
  v_max_kids constant int := 6;
begin
  if v_uid is null then
    raise exception 'SIGN_IN_REQUIRED' using errcode = '28000';
  end if;
  select * into v_parent from public.parents where user_id = v_uid;
  if not found then raise exception 'PARENT_DETAILS_REQUIRED'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 12 then
    raise exception 'INVALID_ITEMS';
  end if;

  -- one account at a time, so two tabs can't slip past the per-family limit together
  perform pg_advisory_xact_lock(hashtext('order|' || v_uid::text));
  perform pg_advisory_xact_lock(hashtext(x.k))
  from (select distinct (i->>'season') || '|' || (i->>'shift') || '|' || (i->>'group') as k
        from jsonb_array_elements(p_items) i order by 1) x;

  select min(btrim(i->>'child')) into v_dup
  from jsonb_array_elements(p_items) i
  group by i->>'season', lower(btrim(i->>'child'))
  having count(*) > 1
  limit 1;
  if v_dup is not null then raise exception 'CHILD_ALREADY_BOOKED:%', v_dup; end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_group from public.age_groups where id = v_item->>'group';
    if not found then raise exception 'UNKNOWN_GROUP'; end if;
    select * into v_period from public.periods where season_id = v_item->>'season' and id = v_item->>'period';
    if not found then raise exception 'UNKNOWN_PERIOD'; end if;
    if not exists (select 1 from public.shifts where id = v_item->>'shift') then raise exception 'UNKNOWN_TIME'; end if;
    if char_length(btrim(coalesce(v_item->>'child', ''))) not between 1 and 40 then raise exception 'CHILD_NAME_REQUIRED'; end if;
    if coalesce(v_item->>'age', '') !~ '^[0-9]{1,2}$' or (v_item->>'age')::int not between v_group.min_age and v_group.max_age then
      raise exception 'AGE_NOT_IN_GROUP';
    end if;
    if exists (select 1 from public.bookings b
               where b.user_id = v_uid and b.season_id = v_item->>'season'
                 and lower(btrim(b.child_name)) = lower(btrim(v_item->>'child'))) then
      raise exception 'CHILD_ALREADY_BOOKED:%', btrim(v_item->>'child');
    end if;
    v_sub := v_sub + v_group.weekly_price * v_period.weeks;
  end loop;

  -- per-family limit: children in this order plus children already booked, per season
  if exists (
    select 1 from (
      select i->>'season' as s, lower(btrim(i->>'child')) as k from jsonb_array_elements(p_items) i
      union
      select b.season_id, lower(btrim(b.child_name)) from public.bookings b where b.user_id = v_uid
    ) t
    where t.s in (select i->>'season' from jsonb_array_elements(p_items) i)
    group by t.s having count(*) > v_max_kids
  ) then
    raise exception 'TOO_MANY_CHILDREN:%', v_max_kids;
  end if;

  for v_class in
    select i->>'season' as s, i->>'period' as p, i->>'shift' as sh, i->>'group' as g, count(*)::int as n
    from jsonb_array_elements(p_items) i group by 1, 2, 3, 4
  loop
    select a.seats_left into v_left from public.class_availability() a
    where a.season_id = v_class.s and a.period_id = v_class.p and a.shift_id = v_class.sh and a.group_id = v_class.g;
    if coalesce(v_left, 0) < v_class.n then
      raise exception 'CLASS_FULL:%|%|%|%', v_class.s, v_class.p, v_class.sh, v_class.g;
    end if;
  end loop;

  select count(distinct t.k) into v_kids from (
    select lower(btrim(i->>'child')) as k from jsonb_array_elements(p_items) i
    union
    select lower(btrim(b.child_name)) from public.bookings b
    where b.user_id = v_uid and b.season_id in (select distinct i->>'season' from jsonb_array_elements(p_items) i)
  ) t;
  v_rate := case when v_kids >= 3 then 0.15 when v_kids = 2 then 0.10 else 0 end;
  v_disc := round(v_sub * v_rate, 3);
  v_ref := 'SC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.orders (user_id, ref, subtotal, discount, total, parent_name, parent_phone)
  values (v_uid, v_ref, v_sub, v_disc, v_sub - v_disc, v_parent.full_name, v_parent.phone)
  returning id into v_order;

  insert into public.bookings (order_id, user_id, child_name, child_age, season_id, period_id, shift_id, group_id, price)
  select v_order, v_uid, btrim(i->>'child'), (i->>'age')::int, i->>'season', i->>'period', i->>'shift', i->>'group',
         g.weekly_price * p.weeks
  from jsonb_array_elements(p_items) i
  join public.age_groups g on g.id = i->>'group'
  join public.periods p on p.season_id = i->>'season' and p.id = i->>'period';

  return jsonb_build_object('order_id', v_order, 'ref', v_ref, 'subtotal', v_sub, 'discount', v_disc, 'total', v_sub - v_disc);
end;
$$;
revoke execute on function public.place_order(jsonb) from public, anon;
grant execute on function public.place_order(jsonb) to authenticated;
