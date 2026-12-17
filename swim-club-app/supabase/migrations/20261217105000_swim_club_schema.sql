-- ============ Catalog (public, read-only) ============
create table public.seasons (
  id text primary key,
  name text not null, name_ar text not null, year int not null,
  icon text not null, tint text not null, ic text not null,
  tag text not null, tag_ar text not null, hot boolean not null default false,
  sort int not null default 0
);
create table public.periods (
  season_id text not null references public.seasons(id) on delete cascade,
  id text not null check (id in ('p1', 'p2', 'full')),
  name text not null, name_ar text not null,
  start_date date not null, end_date date not null,
  weeks int not null check (weeks > 0),
  primary key (season_id, id)
);
create table public.shifts (
  id text primary key,
  name text not null, name_ar text not null,
  days int[] not null, day_label text not null, day_label_ar text not null,
  start_time text not null, icon text not null, sort int not null default 0
);
create table public.age_groups (
  id text primary key,
  name text not null, name_ar text not null,
  min_age int not null, max_age int not null,
  focus text not null, focus_ar text not null,
  mins int not null, weekly_price numeric(10,3) not null,
  color text not null, pool text not null, pool_ar text not null,
  capacity int not null default 8 check (capacity > 0),
  sort int not null default 0
);
-- Seats held outside the app (existing members, walk-ins). Never readable by clients.
create table public.reserved_seats (
  season_id text not null, period_id text not null check (period_id in ('p1', 'p2')),
  shift_id text not null references public.shifts(id) on delete cascade,
  group_id text not null references public.age_groups(id) on delete cascade,
  seats int not null check (seats >= 0),
  primary key (season_id, period_id, shift_id, group_id),
  foreign key (season_id, period_id) references public.periods(season_id, id) on delete cascade
);

-- ============ Orders and bookings (per parent) ============
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ref text not null unique,
  subtotal numeric(10,3) not null, discount numeric(10,3) not null, total numeric(10,3) not null,
  created_at timestamptz not null default now()
);
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  child_name text not null check (char_length(btrim(child_name)) between 1 and 40),
  child_age int not null check (child_age between 3 and 17),
  season_id text not null, period_id text not null,
  shift_id text not null references public.shifts(id),
  group_id text not null references public.age_groups(id),
  price numeric(10,3) not null,
  rem_eve boolean not null default true, rem_hour boolean not null default true,
  created_at timestamptz not null default now(),
  foreign key (season_id, period_id) references public.periods(season_id, id)
);
create index orders_user_id_idx on public.orders(user_id);
create index bookings_user_id_idx on public.bookings(user_id);
create index bookings_order_id_idx on public.bookings(order_id);
create index bookings_class_idx on public.bookings(season_id, shift_id, group_id, period_id);
create index bookings_shift_id_idx on public.bookings(shift_id);
create index bookings_group_id_idx on public.bookings(group_id);
create index bookings_season_period_idx on public.bookings(season_id, period_id);
create index reserved_seats_shift_idx on public.reserved_seats(shift_id);
create index reserved_seats_group_idx on public.reserved_seats(group_id);

-- ============ Row Level Security ============
alter table public.seasons enable row level security;
alter table public.periods enable row level security;
alter table public.shifts enable row level security;
alter table public.age_groups enable row level security;
alter table public.reserved_seats enable row level security;
alter table public.orders enable row level security;
alter table public.bookings enable row level security;

create policy "Catalog is readable by everyone" on public.seasons for select to anon, authenticated using (true);
create policy "Catalog is readable by everyone" on public.periods for select to anon, authenticated using (true);
create policy "Catalog is readable by everyone" on public.shifts for select to anon, authenticated using (true);
create policy "Catalog is readable by everyone" on public.age_groups for select to anon, authenticated using (true);

create policy "Parents see their own orders" on public.orders for select to authenticated using ((select auth.uid()) = user_id);
create policy "Parents delete their own orders" on public.orders for delete to authenticated using ((select auth.uid()) = user_id);
create policy "Parents see their own bookings" on public.bookings for select to authenticated using ((select auth.uid()) = user_id);
create policy "Parents change their own reminders" on public.bookings for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Parents delete their own bookings" on public.bookings for delete to authenticated using ((select auth.uid()) = user_id);

-- Least privilege: catalog read-only; orders/bookings created only through place_order(); only reminder columns editable.
revoke insert, update, delete, truncate on public.seasons, public.periods, public.shifts, public.age_groups from anon, authenticated;
revoke all on public.reserved_seats from anon, authenticated;
revoke all on public.orders, public.bookings from anon;
revoke insert, update, truncate on public.orders, public.bookings from authenticated;
grant select, delete on public.orders, public.bookings to authenticated;
grant update (rem_eve, rem_hour) on public.bookings to authenticated;

-- ============ Seats ============
-- Seats taken in one class (p1 or p2): reserved seats + all parents' bookings (a full-season booking uses p1 and p2).
create or replace function public.seats_taken(p_season text, p_period text, p_shift text, p_group text)
returns int language sql stable security definer set search_path = '' as $$
  select coalesce((select r.seats from public.reserved_seats r
                   where r.season_id = p_season and r.period_id = p_period and r.shift_id = p_shift and r.group_id = p_group), 0)
       + (select count(*)::int from public.bookings b
          where b.season_id = p_season and b.shift_id = p_shift and b.group_id = p_group
            and (b.period_id = p_period or b.period_id = 'full'));
$$;
revoke execute on function public.seats_taken(text, text, text, text) from public, anon, authenticated;

-- Seats left in every class. Returns counts only, never who booked.
create or replace function public.class_availability()
returns table (season_id text, period_id text, shift_id text, group_id text, capacity int, taken int, seats_left int)
language sql stable security definer set search_path = '' as $$
  with base as (
    select p.season_id, p.id as period_id, s.id as shift_id, g.id as group_id, g.capacity,
           public.seats_taken(p.season_id, p.id, s.id, g.id) as taken
    from public.periods p cross join public.shifts s cross join public.age_groups g
    where p.id <> 'full'
  )
  select b.season_id, b.period_id, b.shift_id, b.group_id, b.capacity, b.taken, greatest(b.capacity - b.taken, 0) from base b
  union all
  select b.season_id, 'full', b.shift_id, b.group_id, min(b.capacity), max(b.taken), greatest(min(b.capacity - b.taken), 0)
  from base b group by b.season_id, b.shift_id, b.group_id;
$$;
revoke execute on function public.class_availability() from public;
grant execute on function public.class_availability() to anon, authenticated;

-- ============ Placing an order ============
-- items: [{ "child": "Sara", "age": 7, "season": "win27", "period": "p1", "shift": "aft", "group": "min" }, ...]
-- Prices and the family discount are computed here, never trusted from the app. Seats are checked under a lock.
create or replace function public.place_order(p_items jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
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
begin
  if v_uid is null then
    raise exception 'SIGN_IN_REQUIRED' using errcode = '28000';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 12 then
    raise exception 'INVALID_ITEMS';
  end if;

  -- Lock every class this order touches (stable order avoids deadlocks).
  perform pg_advisory_xact_lock(hashtext(x.k))
  from (select distinct (i->>'season') || '|' || (i->>'shift') || '|' || (i->>'group') as k
        from jsonb_array_elements(p_items) i order by 1) x;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_group from public.age_groups where id = v_item->>'group';
    if not found then raise exception 'UNKNOWN_GROUP'; end if;
    select * into v_period from public.periods where season_id = v_item->>'season' and id = v_item->>'period';
    if not found then raise exception 'UNKNOWN_PERIOD'; end if;
    if not exists (select 1 from public.shifts where id = v_item->>'shift') then raise exception 'UNKNOWN_TIME'; end if;
    if char_length(btrim(coalesce(v_item->>'child', ''))) not between 1 and 40 then raise exception 'CHILD_NAME_REQUIRED'; end if;
    if (v_item->>'age') is null or (v_item->>'age')::int not between v_group.min_age and v_group.max_age then
      raise exception 'AGE_NOT_IN_GROUP';
    end if;
    if exists (select 1 from public.bookings b
               where b.user_id = v_uid and b.season_id = v_item->>'season'
                 and lower(btrim(b.child_name)) = lower(btrim(v_item->>'child'))) then
      raise exception 'CHILD_ALREADY_BOOKED:%', btrim(v_item->>'child');
    end if;
    v_sub := v_sub + v_group.weekly_price * v_period.weeks;
  end loop;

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

  select count(distinct lower(btrim(i->>'child'))) into v_kids from jsonb_array_elements(p_items) i;
  v_rate := case when v_kids >= 3 then 0.15 when v_kids = 2 then 0.10 else 0 end;
  v_disc := round(v_sub * v_rate, 3);
  v_ref := 'SC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.orders (user_id, ref, subtotal, discount, total)
  values (v_uid, v_ref, v_sub, v_disc, v_sub - v_disc)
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
