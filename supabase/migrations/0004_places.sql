-- Canonical campus places, aliases, and typo-tolerant matching.

create extension if not exists pg_trgm;
create extension if not exists unaccent;

create or replace function public.fold_place(p text)
returns text
language sql
stable
as $$
  select trim(
    regexp_replace(
      lower(public.unaccent(coalesce(p, ''))),
      '[^a-z0-9]+',
      ' ',
      'g'
    )
  );
$$;

create table if not exists public.places (
  id text primary key,
  name text not null,
  aliases text[] not null
);

insert into public.places (id, name, aliases)
values
  (
    'dsce',
    'DSCE campus',
    array[
      'dsce',
      'dayananda sagar',
      'dayananda sagar college of engineering',
      'ds college',
      'college',
      'campus',
      'dsce main gate',
      'dsce library'
    ]
  ),
  ('hostel', 'DSCE Hostel', array['hostel', 'dsce hostel', 'the hostel']),
  (
    'airport',
    'Kempegowda International Airport',
    array[
      'kempegowda',
      'kia',
      'blr',
      'airport',
      'bengaluru airport',
      'bangalore airport',
      'kempegowda airport',
      'kempegowda airport t1',
      'kempegowda international airport',
      'airport t2'
    ]
  ),
  (
    'majestic',
    'Majestic',
    array[
      'majestic',
      'ksr',
      'bengaluru city',
      'bengaluru city station',
      'bangalore city station',
      'krantivira sangolli rayanna',
      'city railway station',
      'ksr bengaluru station',
      'majestic interstate buses'
    ]
  ),
  (
    'yeshwantpur',
    'Yeshwantpur',
    array['yeshwantpur', 'yeshwanthpur', 'ypr', 'yesvantpur', 'yeshwanthpur junction']
  ),
  ('kr-puram', 'KR Puram', array['kr puram', 'k r puram', 'krpuram']),
  (
    'kumaraswamy',
    'Kumaraswamy Layout metro',
    array['kumaraswamy', 'kumaraswamy layout', 'kumaraswamy layout metro']
  ),
  ('banashankari', 'Banashankari', array['banashankari', 'bsk'])
on conflict (id) do update
set name = excluded.name,
    aliases = excluded.aliases;

alter table public.places enable row level security;

drop policy if exists places_read on public.places;
create policy places_read on public.places
  for select to authenticated
  using (true);

create or replace function public.resolve_place(p text)
returns text
language sql
stable
as $$
  with folded as (
    select public.fold_place(p) as q
  ),
  scored as (
    select
      pl.id,
      case
        when public.fold_place(pl.name) = folded.q then 1
        when exists (
          select 1
          from unnest(pl.aliases) alias
          where public.fold_place(alias) = folded.q
        ) then 0.99
        when char_length(folded.q) < 5 then 0
        else (
          select coalesce(max(similarity(public.fold_place(candidate), folded.q)), 0)
          from (
            select pl.name as candidate
            union all
            select alias from unnest(pl.aliases) alias
          ) options
          where char_length(public.fold_place(candidate)) >= 6
            and public.fold_place(candidate) not in ('college', 'campus')
            and abs(char_length(public.fold_place(candidate)) - char_length(folded.q)) <= 3
        )
      end as score
    from public.places pl
    cross join folded
    where folded.q <> ''
  )
  select id
  from scored
  where score >= 0.3
  order by score desc, id
  limit 1;
$$;

create or replace function public.place_match(p_query text, p_target text)
returns text
language plpgsql
stable
as $$
declare
  q text := public.fold_place(p_query);
  t text := public.fold_place(p_target);
  q_place text := public.resolve_place(p_query);
  t_place text := public.resolve_place(p_target);
begin
  if q = '' or t = '' then
    return 'none';
  end if;
  if q_place is not null and q_place = t_place then
    return 'exact';
  end if;
  if q = t or position(q in t) > 0 or position(t in q) > 0 then
    return 'exact';
  end if;
  if similarity(q, t) >= 0.45 then
    return 'partial';
  end if;
  return 'none';
end;
$$;

create or replace function public.browse_listings(
  p_sort text,
  p_type text,
  p_query text,
  p_limit int default 20,
  p_before timestamptz default null,
  p_offset int default 0,
  p_hot numeric default null,
  p_before_id uuid default null
)
returns setof jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  needle text := trim(coalesce(p_query, ''));
  sort_key text := coalesce(p_sort, 'HOT');
  wanted text := public.resolve_place(needle);
begin
  v_uid := public.require_verified();

  return query
  select public.listing_payload(l, 0, array[]::text[], public.kind_of(l), ic.n, cc.n)
  from public.travel_listings l
  left join lateral (
    select count(*)::int as n
    from public.listing_interest i
    where i.listing_id = l.id
  ) ic on true
  left join lateral (
    select count(*)::int as n
    from public.listing_comments c
    where c.listing_id = l.id
  ) cc on true
  where l.college_id = public.current_college_id()
    and l.status = 'OPEN'
    and l.creator_id <> v_uid
    and not public.users_blocked(v_uid, l.creator_id)
    and (l.departure_date + l.departure_time) >= now() - interval '2 hours'
    and (coalesce(p_type, 'ALL') = 'ALL' or l.listing_type::text = p_type)
    and (
      needle = ''
      or public.place_match(needle, l.origin_label) <> 'none'
      or public.place_match(needle, l.destination_label) <> 'none'
    )
    and (
      sort_key not in ('NEW', 'LEAVING')
      or p_before is null
      or (
        sort_key = 'NEW'
        and (
          l.created_at < p_before
          or (l.created_at = p_before and p_before_id is not null and l.id < p_before_id)
        )
      )
      or (
        sort_key = 'LEAVING'
        and (
          (l.departure_date + l.departure_time) > p_before
          or (
            (l.departure_date + l.departure_time) = p_before
            and p_before_id is not null
            and l.id > p_before_id
          )
        )
      )
    )
    and (
      sort_key in ('NEW', 'LEAVING')
      or p_hot is null
      or public.hot_score(ic.n, cc.n, l.created_at) < p_hot
      or (
        public.hot_score(ic.n, cc.n, l.created_at) = p_hot
        and (
          p_before is null
          or l.created_at < p_before
          or (l.created_at = p_before and p_before_id is not null and l.id < p_before_id)
        )
      )
    )
  order by
    case
      when wanted is not null
        and wanted in (public.resolve_place(l.origin_label), public.resolve_place(l.destination_label))
      then 0
      else 1
    end,
    case when sort_key = 'NEW' then l.created_at end desc nulls last,
    case when sort_key = 'LEAVING' then (l.departure_date + l.departure_time) end asc nulls last,
    case when sort_key not in ('NEW', 'LEAVING') then public.hot_score(ic.n, cc.n, l.created_at) end desc nulls last,
    l.created_at desc,
    l.id desc
  offset least(greatest(coalesce(p_offset, 0), 0), 500)
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
end;
$$;

grant select on public.places to authenticated;
grant execute on function public.resolve_place(text) to authenticated;
grant execute on function public.fold_place(text) to authenticated;
