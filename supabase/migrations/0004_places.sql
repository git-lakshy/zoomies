-- Canonical campus places, aliases, and typo-tolerant matching.

create schema if not exists extensions;

do $$
declare
  ext_schema text;
begin
  select n.nspname into ext_schema
  from pg_extension e
  join pg_namespace n on n.oid = e.extnamespace
  where e.extname = 'pg_trgm';
  if ext_schema is not null and ext_schema <> 'extensions' then
    execute 'alter extension pg_trgm set schema extensions';
  end if;

  select n.nspname into ext_schema
  from pg_extension e
  join pg_namespace n on n.oid = e.extnamespace
  where e.extname = 'unaccent';
  if ext_schema is not null and ext_schema <> 'extensions' then
    execute 'alter extension unaccent set schema extensions';
  end if;
end $$;

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

create or replace function public.fold_place(p text)
returns text
language sql
stable
set search_path = public, extensions
as $$
  select trim(
    regexp_replace(
      lower(extensions.unaccent(coalesce(p, ''))),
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
  (
    'hostel',
    'DSCE Hostel',
    array[
      'hostel',
      'dsce hostel',
      'the hostel'
    ]
  ),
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
    array[
      'yeshwantpur',
      'yeshwanthpur',
      'ypr',
      'yesvantpur',
      'yeshwanthpur junction'
    ]
  ),
  (
    'kr-puram',
    'KR Puram',
    array[
      'kr puram',
      'k r puram',
      'krpuram'
    ]
  ),
  (
    'kumaraswamy',
    'Kumaraswamy Layout metro',
    array[
      'kumaraswamy',
      'kumaraswamy layout',
      'kumaraswamy layout metro'
    ]
  ),
  (
    'banashankari',
    'Banashankari',
    array[
      'banashankari',
      'bsk'
    ]
  )
on conflict (id) do update
set name = excluded.name,
    aliases = excluded.aliases;

alter table public.places enable row level security;

drop policy if exists places_read on public.places;
create policy places_read on public.places
  for select to authenticated
  using (true);

create or replace function public.place_words_align(p_query text, p_candidate text)
returns boolean
language sql
stable
set search_path = public, extensions
as $$
  select coalesce(bool_and(ok), false)
  from (
    select exists (
      select 1
      from unnest(string_to_array(p_candidate, ' ')) as other
      where other <> ''
        and left(word, 3) = left(other, 3)
        and char_length(word) >= 3
        and char_length(other) >= 3
        and extensions.similarity(word, other) >= 0.3
    ) as ok
    from unnest(string_to_array(p_query, ' ')) as word
    where word <> ''
  ) checks;
$$;

create or replace function public.resolve_place(p text)
returns text
language plpgsql
stable
set search_path = public, extensions
as $$
declare
  q text := public.fold_place(p);
  found text;
begin
  if q = '' then
    return null;
  end if;

  select pl.id into found
  from public.places pl
  where public.fold_place(pl.name) = q
     or exists (
       select 1
       from unnest(pl.aliases) alias
       where public.fold_place(alias) = q
     )
  order by pl.id
  limit 1;
  if found is not null then
    return found;
  end if;

  select hits.id into found
  from (
    select pl.id, char_length(public.fold_place(candidate)) as len
    from public.places pl
    cross join lateral (
      select pl.name as candidate
      union all
      select alias from unnest(pl.aliases) alias
    ) options
    where position(' ' in public.fold_place(candidate)) > 0
      and position(' ' || public.fold_place(candidate) || ' ' in ' ' || q || ' ') > 0
  ) hits
  order by hits.len desc, hits.id
  limit 1;
  if found is not null then
    return found;
  end if;

  if char_length(q) < 5 then
    return null;
  end if;

  select scored.id into found
  from (
    select
      pl.id,
      extensions.similarity(public.fold_place(candidate), q) as score
    from public.places pl
    cross join lateral (
      select pl.name as candidate
      union all
      select alias from unnest(pl.aliases) alias
    ) options
    where char_length(public.fold_place(candidate)) >= 6
      and public.fold_place(candidate) not in ('college', 'campus')
      and abs(char_length(public.fold_place(candidate)) - char_length(q)) <= 3
      and public.place_words_align(q, public.fold_place(candidate))
  ) scored
  where score >= 0.3
  order by score desc, id
  limit 1;

  return found;
end;
$$;

create or replace function public.place_match(p_query text, p_target text)
returns text
language plpgsql
stable
set search_path = public, extensions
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
  if q = t or position(q in t) > 0 then
    return 'exact';
  end if;
  if public.place_words_align(q, t) and extensions.similarity(q, t) >= 0.45 then
    return 'partial';
  end if;
  return 'none';
end;
$$;

alter table public.travel_listings
  add column if not exists origin_place text references public.places (id) on delete set null,
  add column if not exists destination_place text references public.places (id) on delete set null,
  add column if not exists origin_folded text,
  add column if not exists destination_folded text;

create or replace function public.set_listing_places()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  new.origin_place := public.resolve_place(new.origin_label);
  new.destination_place := public.resolve_place(new.destination_label);
  new.origin_folded := public.fold_place(new.origin_label);
  new.destination_folded := public.fold_place(new.destination_label);
  return new;
end;
$$;

drop trigger if exists listing_places on public.travel_listings;
create trigger listing_places
  before insert or update of origin_label, destination_label
  on public.travel_listings
  for each row execute function public.set_listing_places();

update public.travel_listings
set origin_label = origin_label
where origin_place is null
   or destination_place is null
   or origin_folded is null
   or destination_folded is null;

alter table public.travel_listings
  alter column origin_folded set not null,
  alter column destination_folded set not null;

create index if not exists travel_listings_origin_place_idx
  on public.travel_listings (origin_place);
create index if not exists travel_listings_destination_place_idx
  on public.travel_listings (destination_place);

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
set search_path = public, extensions
as $$
declare
  v_uid uuid;
  needle text := trim(coalesce(p_query, ''));
  folded text := public.fold_place(needle);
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
      or (
        wanted is not null
        and (l.origin_place = wanted or l.destination_place = wanted)
      )
      or (
        folded <> ''
        and (
          position(folded in coalesce(l.origin_folded, '')) > 0
          or position(folded in coalesce(l.destination_folded, '')) > 0
        )
      )
      or (
        wanted is null
        and folded <> ''
        and (
          public.place_words_align(folded, coalesce(l.origin_folded, ''))
          and extensions.similarity(folded, coalesce(l.origin_folded, '')) >= 0.45
          or public.place_words_align(folded, coalesce(l.destination_folded, ''))
          and extensions.similarity(folded, coalesce(l.destination_folded, '')) >= 0.45
        )
      )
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
        and (l.origin_place = wanted or l.destination_place = wanted)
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

create or replace function public.search_listings(
  p_origin text,
  p_destination text,
  p_date date,
  p_flex_days int,
  p_time_window text,
  p_travellers int,
  p_transport text,
  p_max_budget numeric,
  p_limit int default 40,
  p_offset int default 0
)
returns setof jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid;
  origin_id text := public.resolve_place(p_origin);
  dest_id text := public.resolve_place(p_destination);
  origin_query text := public.fold_place(p_origin);
  dest_query text := public.fold_place(p_destination);
  travellers int := greatest(coalesce(p_travellers, 1), 1);
begin
  v_uid := public.require_verified();

  return query
  select public.listing_payload(
    l,
    scored.score,
    scored.reasons,
    public.kind_of(l)
  )
  from public.travel_listings l
  cross join lateral (
    select
      (
        (dest_id is not null and l.destination_place = dest_id)
        or (dest_query <> '' and position(dest_query in coalesce(l.destination_folded, '')) > 0)
      ) as dest_exact,
      (
        origin_query <> ''
        and (
          (origin_id is not null and l.origin_place = origin_id)
          or position(origin_query in coalesce(l.origin_folded, '')) > 0
        )
      ) as origin_exact,
      case
        when origin_id is not null or origin_query = '' then false
        when position(origin_query in coalesce(l.origin_folded, '')) > 0 then false
        else public.place_words_align(origin_query, coalesce(l.origin_folded, ''))
          and extensions.similarity(origin_query, coalesce(l.origin_folded, '')) >= 0.45
      end as origin_partial
  ) flags
  cross join lateral (
    select
      (
        case when flags.dest_exact then 40 else 24 end
        + case when flags.origin_exact then 20 when flags.origin_partial then 10 else 0 end
        + case when coalesce(p_time_window, 'ANY') = 'ANY' then 8 else 20 end
        + case when l.departure_date = p_date then 10 else 6 end
        + case
          when l.listing_type = 'OFFER'
            and (
              l.expected_contribution is null
              or (p_max_budget is not null and l.expected_contribution <= p_max_budget)
            )
          then 5
          else 0
        end
        + 5
      )::int as score,
      (
        select coalesce(array_agg(item order by ord), array[]::text[])
        from unnest(array[
          case
            when flags.dest_exact then 'Same destination'
            else 'Close to your destination'
          end,
          case
            when flags.origin_exact then 'Same pickup point'
            when flags.origin_partial then 'Pickup nearby'
            else null
          end,
          case
            when coalesce(p_time_window, 'ANY') <> 'ANY' then 'Fits your time window'
            else null
          end,
          case
            when l.departure_date = p_date then 'Same day'
            else 'Within your flexible dates'
          end,
          case
            when l.listing_type = 'OFFER' and l.expected_contribution is null then 'No contribution set'
            when l.listing_type = 'OFFER'
              and p_max_budget is not null
              and l.expected_contribution <= p_max_budget
            then 'Within your budget'
            else null
          end,
          case
            when l.listing_type = 'OFFER' and l.seats_available = 1 then '1 seat left'
            when l.listing_type = 'OFFER' then l.seats_available::text || ' seats left'
            else 'Not a confirmed ride'
          end,
          'Verified student'
        ]) with ordinality as t(item, ord)
        where item is not null
      ) as reasons
  ) scored
  where l.college_id = public.current_college_id()
    and l.status = 'OPEN'
    and l.creator_id <> v_uid
    and not public.users_blocked(v_uid, l.creator_id)
    and (l.departure_date + l.departure_time) >= now() - interval '2 hours'
    and abs(l.departure_date - p_date) <= greatest(coalesce(p_flex_days, 0), 0)
    and public.in_time_window(l.departure_time, p_time_window)
    and (l.listing_type <> 'OFFER' or l.seats_available >= travellers)
    and (
      p_max_budget is null
      or l.listing_type <> 'OFFER'
      or l.expected_contribution is null
      or l.expected_contribution <= p_max_budget
    )
    and (
      coalesce(p_transport, 'ANY') = 'ANY'
      or (l.listing_type = 'OFFER' and l.transport_type::text = p_transport)
      or (
        l.listing_type = 'LOOKING'
        and (l.transport_type::text = p_transport or l.transport_type::text = 'EITHER')
      )
    )
    and (
      flags.dest_exact
      or case
        when dest_id is not null or dest_query = '' then false
        else public.place_words_align(dest_query, coalesce(l.destination_folded, ''))
          and extensions.similarity(dest_query, coalesce(l.destination_folded, '')) >= 0.45
      end
    )
  order by scored.score desc, l.departure_date, l.departure_time, l.id
  offset least(greatest(coalesce(p_offset, 0), 0), 500)
  limit least(greatest(coalesce(p_limit, 40), 1), 50);
end;
$$;

create or replace function public.suggest_matches(p_listing_id uuid)
returns setof jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid;
  source public.travel_listings%rowtype;
  dest_id text;
  origin_id text;
  dest_query text;
  origin_query text;
begin
  v_uid := public.require_verified();

  select * into source from public.travel_listings where id = p_listing_id;
  if not found or source.college_id is distinct from public.current_college_id() then
    raise exception 'Listing not available' using hint = 'user';
  end if;
  if public.users_blocked(v_uid, source.creator_id) then
    raise exception 'Listing not available' using hint = 'user';
  end if;

  dest_id := source.destination_place;
  origin_id := source.origin_place;
  dest_query := coalesce(source.destination_folded, public.fold_place(source.destination_label));
  origin_query := coalesce(source.origin_folded, public.fold_place(source.origin_label));

  return query
  select public.listing_payload(l, scored.score, scored.reasons, public.kind_of(l))
  from public.travel_listings l
  cross join lateral (
    select
      (
        (dest_id is not null and l.destination_place = dest_id)
        or (dest_query <> '' and position(dest_query in coalesce(l.destination_folded, '')) > 0)
      ) as dest_exact,
      (
        origin_query <> ''
        and (
          (origin_id is not null and l.origin_place = origin_id)
          or position(origin_query in coalesce(l.origin_folded, '')) > 0
        )
      ) as origin_exact
  ) flags
  cross join lateral (
    select
      (
        case when flags.dest_exact then 40 else 24 end
        + case when flags.origin_exact then 20 else 0 end
        + 8
        + case when l.departure_date = source.departure_date then 10 else 6 end
        + case
          when l.listing_type = 'OFFER'
            and (
              l.expected_contribution is null
              or (
                source.listing_type = 'LOOKING'
                and source.budget is not null
                and l.expected_contribution <= source.budget
              )
            )
          then 5
          else 0
        end
        + 5
      )::int as score,
      (
        select coalesce(array_agg(item order by ord), array[]::text[])
        from unnest(array[
          case when flags.dest_exact then 'Same destination' else 'Close to your destination' end,
          case when flags.origin_exact then 'Same pickup point' else null end,
          case
            when l.departure_date = source.departure_date then 'Same day'
            else 'Within your flexible dates'
          end,
          case
            when l.listing_type = 'OFFER' and l.expected_contribution is null then 'No contribution set'
            when l.listing_type = 'OFFER'
              and source.listing_type = 'LOOKING'
              and source.budget is not null
              and l.expected_contribution <= source.budget
            then 'Within your budget'
            else null
          end,
          case
            when l.listing_type = 'OFFER' and l.seats_available = 1 then '1 seat left'
            when l.listing_type = 'OFFER' then l.seats_available::text || ' seats left'
            else 'Not a confirmed ride'
          end,
          'Verified student'
        ]) with ordinality as t(item, ord)
        where item is not null
      ) as reasons
  ) scored
  where l.college_id = source.college_id
    and l.status = 'OPEN'
    and l.id <> source.id
    and l.creator_id <> v_uid
    and l.creator_id <> source.creator_id
    and not public.users_blocked(v_uid, l.creator_id)
    and (l.departure_date + l.departure_time) >= now() - interval '2 hours'
    and abs(l.departure_date - source.departure_date) <= 1
    and abs(extract(epoch from (l.departure_time - source.departure_time)) / 60)::int
      <= greatest(l.flexibility_minutes, source.flexibility_minutes, 90)
    and (
      (
        source.listing_type = 'OFFER'
        and l.listing_type = 'LOOKING'
        and l.traveller_count <= source.seats_available
        and (
          source.expected_contribution is null
          or l.budget is null
          or l.budget >= source.expected_contribution
        )
      )
      or (
        source.listing_type = 'LOOKING'
        and (
          l.listing_type <> 'OFFER'
          or (
            l.seats_available >= source.traveller_count
            and (
              source.budget is null
              or l.expected_contribution is null
              or l.expected_contribution <= source.budget
            )
          )
        )
      )
    )
    and (
      flags.dest_exact
      or case
        when dest_id is not null or dest_query = '' then false
        else public.place_words_align(dest_query, coalesce(l.destination_folded, ''))
          and extensions.similarity(dest_query, coalesce(l.destination_folded, '')) >= 0.45
      end
    )
  order by scored.score desc, l.departure_date, l.departure_time, l.id
  limit 40;
end;
$$;

grant select on public.places to authenticated;
revoke insert, update, delete, truncate on public.places from anon, authenticated;
revoke all on function public.resolve_place(text) from public, anon, authenticated;
revoke all on function public.fold_place(text) from public, anon, authenticated;
revoke all on function public.place_words_align(text, text) from public, anon, authenticated;
