-- Search, seats, requests, messages, and the college board.

create or replace function public.normalize_place(p text)
returns text
language sql
immutable
as $$
  select trim(regexp_replace(lower(coalesce(p, '')), '[^a-z0-9]+', ' ', 'g'));
$$;

create or replace function public.place_match(p_query text, p_target text)
returns text
language plpgsql
immutable
as $$
declare
  q text := public.normalize_place(p_query);
  t text := public.normalize_place(p_target);
  token text;
  stop text[] := array['the', 'and', 'from', 'near', 'main', 'gate', 'city', 'side'];
begin
  if q = '' or t = '' then
    return 'none';
  end if;
  if q = t or position(q in t) > 0 or position(t in q) > 0 then
    return 'exact';
  end if;

  foreach token in array regexp_split_to_array(q, ' ')
  loop
    if token = any (stop) or char_length(token) < 3 then
      continue;
    end if;
    if position(token in t) > 0 then
      return 'partial';
    end if;
    if token = any (array['airport', 'kia', 'kempegowda'])
      and (position('airport' in t) > 0 or position('kempegowda' in t) > 0 or position('kia' in t) > 0) then
      return 'partial';
    end if;
    if token = any (array['railway', 'ksr', 'majestic', 'station'])
      and (
        position('railway' in t) > 0
        or position('ksr' in t) > 0
        or position('majestic' in t) > 0
        or position('station' in t) > 0
      ) then
      return 'partial';
    end if;
    if token = any (array['mysore', 'mysuru'])
      and (position('mysore' in t) > 0 or position('mysuru' in t) > 0) then
      return 'partial';
    end if;
    if token = any (array['ecity', 'electronic'])
      and (position('electronic' in t) > 0 or position('ecity' in t) > 0) then
      return 'partial';
    end if;
  end loop;

  return 'none';
end;
$$;

create or replace function public.in_time_window(p_time time, p_window text)
returns boolean
language sql
immutable
as $$
  select case coalesce(p_window, 'ANY')
    when 'ANY' then true
    when 'MORNING' then extract(hour from p_time) >= 5 and extract(hour from p_time) < 12
    when 'AFTERNOON' then extract(hour from p_time) >= 12 and extract(hour from p_time) < 17
    when 'EVENING' then extract(hour from p_time) >= 17 and extract(hour from p_time) < 22
    when 'NIGHT' then extract(hour from p_time) >= 22 or extract(hour from p_time) < 5
    else true
  end;
$$;

create or replace function public.hot_score(p_interest int, p_comments int, p_created timestamptz)
returns numeric
language sql
stable
as $$
  select round(
    (p_interest * 3 + p_comments * 2 + 1)::numeric
      / power(extract(epoch from (now() - p_created)) / 3600.0 + 2, 1.15),
    4
  );
$$;

create or replace function public.notify_user(
  p_user uuid,
  p_type public.notification_type,
  p_title text,
  p_body text,
  p_listing uuid,
  p_request uuid,
  p_conversation uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user is null then
    return;
  end if;

  insert into public.notifications (
    user_id, type, title, body, related_listing_id, related_request_id, related_conversation_id
  )
  values (p_user, p_type, left(p_title, 140), left(p_body, 500), p_listing, p_request, p_conversation);
end;
$$;

create or replace function public.log_listing_event(
  p_listing uuid,
  p_actor uuid,
  p_type text,
  p_detail text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.listing_events (listing_id, actor_id, event_type, detail)
  values (p_listing, p_actor, p_type, p_detail);
end;
$$;

create or replace function public.recompute_seats(p_listing uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total int;
  v_reserved int;
  v_status public.listing_status;
  v_type public.listing_type;
begin
  select total_seats, status, listing_type
  into v_total, v_status, v_type
  from public.travel_listings
  where id = p_listing
  for update;

  if v_type <> 'OFFER' or v_total is null then
    return;
  end if;

  select coalesce(sum(seats_reserved), 0)
  into v_reserved
  from public.ride_members
  where listing_id = p_listing
    and membership_status = 'ACTIVE';

  update public.travel_listings
  set
    seats_available = greatest(v_total - v_reserved, 0),
    status = case
      when v_status in ('CANCELLED', 'COMPLETED', 'CLOSED') then v_status
      when v_total - v_reserved <= 0 then 'FULL'::public.listing_status
      else 'OPEN'::public.listing_status
    end
  where id = p_listing;
end;
$$;

create or replace function public.listing_payload(
  rec public.travel_listings,
  p_score int,
  p_reasons text[],
  p_kind text,
  p_interest int default null,
  p_comments int default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  creator public.profiles%rowtype;
  interest int;
  comments int;
begin
  select * into creator from public.profiles where id = rec.creator_id;
  if p_interest is null then
    select count(*)::int into interest from public.listing_interest where listing_id = rec.id;
  else
    interest := p_interest;
  end if;
  if p_comments is null then
    select count(*)::int into comments from public.listing_comments where listing_id = rec.id;
  else
    comments := p_comments;
  end if;

  return jsonb_build_object(
    'id', rec.id,
    'creatorId', rec.creator_id,
    'creatorName', creator.full_name,
    'creatorCourse', case when creator.show_course then creator.course else null end,
    'creatorYear', case when creator.show_year then creator.year else null end,
    'creatorImage', creator.profile_image,
    'creatorVerification', creator.verification_status,
    'collegeId', rec.college_id,
    'listingType', rec.listing_type,
    'transportType', rec.transport_type,
    'origin', rec.origin_label,
    'destination', rec.destination_label,
    'departureDate', rec.departure_date,
    'departureTime', to_char(rec.departure_time, 'HH24:MI'),
    'flexibilityMinutes', rec.flexibility_minutes,
    'totalSeats', rec.total_seats,
    'seatsAvailable', rec.seats_available,
    'expectedContribution', rec.expected_contribution,
    'travellerCount', rec.traveller_count,
    'budget', rec.budget,
    'pickupNotes', rec.pickup_notes,
    'notes', rec.notes,
    'status', rec.status,
    'createdAt', rec.created_at,
    'kind', p_kind,
    'score', p_score,
    'reasons', to_jsonb(coalesce(p_reasons, array[]::text[])),
    'interestCount', interest,
    'commentCount', comments,
    'viewerInterested', exists (
      select 1 from public.listing_interest i
      where i.listing_id = rec.id and i.user_id = auth.uid()
    ),
    'hot', public.hot_score(interest, comments, rec.created_at)
  );
end;
$$;

create or replace function public.kind_of(rec public.travel_listings)
returns text
language sql
immutable
as $$
  select case
    when rec.listing_type = 'OFFER' then 'OFFER'
    when rec.traveller_count >= 2 and rec.transport_type <> 'PERSONAL_VEHICLE' then 'LOOKING_GROUP'
    else 'LOOKING_STUDENT'
  end;
$$;

create or replace function public.match_listing(
  p_origin text,
  p_destination text,
  p_date date,
  p_flex_days int,
  p_window text,
  p_travellers int,
  p_transport text,
  p_budget numeric,
  rec public.travel_listings
)
returns jsonb
language plpgsql
stable
as $$
declare
  destination text;
  origin text;
  date_gap int;
  reasons text[] := array[]::text[];
  score int := 0;
begin
  destination := public.place_match(p_destination, rec.destination_label);
  if destination = 'none' then
    return jsonb_build_object('ok', false);
  end if;

  date_gap := abs(rec.departure_date - p_date);
  if date_gap > greatest(coalesce(p_flex_days, 0), 0) then
    return jsonb_build_object('ok', false);
  end if;

  if not public.in_time_window(rec.departure_time, p_window) then
    return jsonb_build_object('ok', false);
  end if;

  if rec.listing_type = 'OFFER' and rec.seats_available < greatest(p_travellers, 1) then
    return jsonb_build_object('ok', false);
  end if;

  if rec.listing_type = 'OFFER'
    and p_budget is not null
    and rec.expected_contribution is not null
    and rec.expected_contribution > p_budget then
    return jsonb_build_object('ok', false);
  end if;

  if coalesce(p_transport, 'ANY') <> 'ANY' then
    if rec.listing_type = 'OFFER' and rec.transport_type::text <> p_transport then
      return jsonb_build_object('ok', false);
    end if;
    if rec.listing_type = 'LOOKING'
      and rec.transport_type::text <> p_transport
      and rec.transport_type::text <> 'EITHER' then
      return jsonb_build_object('ok', false);
    end if;
  end if;

  if destination = 'exact' then
    score := score + 40;
    reasons := array_append(reasons, 'Same destination');
  else
    score := score + 24;
    reasons := array_append(reasons, 'Close to your destination');
  end if;

  origin := public.place_match(p_origin, rec.origin_label);
  if origin = 'exact' then
    score := score + 20;
    reasons := array_append(reasons, 'Same pickup point');
  elsif origin = 'partial' then
    score := score + 10;
    reasons := array_append(reasons, 'Pickup nearby');
  end if;

  if coalesce(p_window, 'ANY') = 'ANY' then
    score := score + 8;
  else
    score := score + 20;
    reasons := array_append(reasons, 'Fits your time window');
  end if;

  if date_gap = 0 then
    score := score + 10;
    reasons := array_append(reasons, 'Same day');
  else
    score := score + 6;
    reasons := array_append(reasons, 'Within your flexible dates');
  end if;

  if rec.listing_type = 'OFFER' then
    if rec.expected_contribution is null or (p_budget is not null and rec.expected_contribution <= p_budget) then
      score := score + 5;
      reasons := array_append(reasons, case
        when rec.expected_contribution is null then 'No contribution set'
        else 'Within your budget'
      end);
    end if;
    reasons := array_append(reasons, case
      when rec.seats_available = 1 then '1 seat left'
      else rec.seats_available::text || ' seats left'
    end);
  else
    reasons := array_append(reasons, 'Not a confirmed ride');
  end if;

  score := score + 5;
  reasons := array_append(reasons, 'Verified student');

  return jsonb_build_object(
    'ok', true,
    'score', least(score, 100),
    'reasons', to_jsonb(reasons[1:5]),
    'kind', public.kind_of(rec)
  );
end;
$$;

create or replace function public.require_verified()
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_verified_student() then
    raise exception 'Verified students only' using hint = 'user';
  end if;
  return auth.uid();
end;
$$;

create or replace function public.assert_trip(
  p_origin text,
  p_destination text,
  p_date date,
  p_time time,
  p_flex smallint
)
returns void
language plpgsql
as $$
begin
  if char_length(trim(coalesce(p_origin, ''))) < 2
    or char_length(trim(coalesce(p_destination, ''))) < 2 then
    raise exception 'Add a pickup and a destination' using hint = 'user';
  end if;
  if lower(trim(p_origin)) = lower(trim(p_destination)) then
    raise exception 'Pickup and destination have to differ' using hint = 'user';
  end if;
  if p_flex is null or p_flex < 0 or p_flex > 180 then
    raise exception 'Flexibility has to be between 0 and 180 minutes' using hint = 'user';
  end if;
  if (p_date + p_time) < now() - interval '15 minutes' then
    raise exception 'That departure has already passed' using hint = 'user';
  end if;
  if p_date > current_date + 120 then
    raise exception 'Pick a date in the next four months' using hint = 'user';
  end if;
end;
$$;

drop function if exists public.search_listings(text, text, date, int, text, int, text, numeric, int);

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
set search_path = public
as $$
declare
  v_uid uuid;
begin
  v_uid := public.require_verified();

  return query
  select public.listing_payload(
    l,
    (matched.bits->>'score')::int,
    array(select jsonb_array_elements_text(matched.bits->'reasons')),
    matched.bits->>'kind'
  )
  from public.travel_listings l
  cross join lateral (
    select public.match_listing(
      p_origin,
      p_destination,
      p_date,
      p_flex_days,
      p_time_window,
      greatest(coalesce(p_travellers, 1), 1),
      p_transport,
      p_max_budget,
      l
    ) as bits
  ) matched
  where l.college_id = public.current_college_id()
    and l.status = 'OPEN'
    and l.creator_id <> v_uid
    and not public.users_blocked(v_uid, l.creator_id)
    and (l.departure_date + l.departure_time) >= now() - interval '2 hours'
    and coalesce((matched.bits->>'ok')::boolean, false)
  order by (matched.bits->>'score')::int desc, l.departure_date, l.departure_time, l.id
  offset least(greatest(coalesce(p_offset, 0), 0), 500)
  limit least(greatest(coalesce(p_limit, 40), 1), 50);
end;
$$;

create or replace function public.suggest_matches(p_listing_id uuid)
returns setof jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  source public.travel_listings%rowtype;
  rec public.travel_listings%rowtype;
  bits jsonb;
  travellers int;
  budget numeric;
  bucket jsonb := '[]'::jsonb;
  minutes int;
begin
  v_uid := public.require_verified();

  select * into source from public.travel_listings where id = p_listing_id;
  if not found or source.college_id is distinct from public.current_college_id() then
    raise exception 'Listing not available' using hint = 'user';
  end if;
  if public.users_blocked(v_uid, source.creator_id) then
    raise exception 'Listing not available' using hint = 'user';
  end if;

  travellers := case when source.listing_type = 'LOOKING' then source.traveller_count else 1 end;
  budget := case when source.listing_type = 'LOOKING' then source.budget else null end;

  for rec in
    select *
    from public.travel_listings l
    where l.college_id = source.college_id
      and l.status = 'OPEN'
      and l.id <> source.id
      and l.creator_id <> v_uid
      and l.creator_id <> source.creator_id
      and not public.users_blocked(v_uid, l.creator_id)
      and (l.departure_date + l.departure_time) >= now() - interval '2 hours'
  loop
    if source.listing_type = 'OFFER' and rec.listing_type <> 'LOOKING' then
      continue;
    end if;
    if source.listing_type = 'OFFER' and rec.traveller_count > source.seats_available then
      continue;
    end if;
    if source.listing_type = 'OFFER'
      and source.expected_contribution is not null
      and rec.budget is not null
      and rec.budget < source.expected_contribution then
      continue;
    end if;

    minutes := abs(extract(epoch from (rec.departure_time - source.departure_time)) / 60)::int;
    if abs(rec.departure_date - source.departure_date) > 1 then
      continue;
    end if;
    if minutes > greatest(rec.flexibility_minutes, source.flexibility_minutes, 90) then
      continue;
    end if;

    bits := public.match_listing(
      source.origin_label,
      source.destination_label,
      source.departure_date,
      1,
      'ANY',
      travellers,
      'ANY',
      budget,
      rec
    );
    if coalesce((bits->>'ok')::boolean, false) then
      bucket := bucket || jsonb_build_array(
        public.listing_payload(
          rec,
          (bits->>'score')::int,
          array(select jsonb_array_elements_text(bits->'reasons')),
          bits->>'kind'
        )
      );
    end if;
  end loop;

  return query
  select value
  from jsonb_array_elements(bucket) value
  order by (value->>'score')::int desc, value->>'departureDate', value->>'departureTime';
end;
$$;

drop function if exists public.browse_listings(text, text, text, int, timestamptz, int);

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
    case when sort_key = 'NEW' then l.created_at end desc nulls last,
    case when sort_key = 'LEAVING' then (l.departure_date + l.departure_time) end asc nulls last,
    case when sort_key not in ('NEW', 'LEAVING') then public.hot_score(ic.n, cc.n, l.created_at) end desc nulls last,
    l.created_at desc,
    l.id desc
  offset least(greatest(coalesce(p_offset, 0), 0), 500)
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
end;
$$;

create or replace function public.listing_detail(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  rec public.travel_listings%rowtype;
  comments jsonb;
  request jsonb;
  membership text;
begin
  v_uid := public.require_verified();
  select * into rec from public.travel_listings where id = p_id;
  if not found then
    return null;
  end if;
  if rec.college_id is distinct from public.current_college_id()
    or (rec.creator_id <> v_uid and rec.status = 'CANCELLED')
    or (rec.creator_id <> v_uid and public.users_blocked(v_uid, rec.creator_id)) then
    raise exception 'Listing not available' using hint = 'user';
  end if;

  select coalesce(jsonb_agg(row_to_json(c) order by c."createdAt"), '[]'::jsonb)
  into comments
  from (
    select
      cm.id,
      cm.body,
      cm.created_at as "createdAt",
      cm.parent_id as "parentId",
      cm.author_id as "authorId",
      p.full_name as "authorName"
    from public.listing_comments cm
    join public.profiles p on p.id = cm.author_id
    where cm.listing_id = rec.id
      and not public.users_blocked(v_uid, cm.author_id)
    order by cm.created_at
  ) c;

  select jsonb_build_object(
    'id', jr.id,
    'status', jr.status,
    'passengerCount', jr.passenger_count,
    'message', jr.message,
    'createdAt', jr.created_at
  )
  into request
  from public.join_requests jr
  where jr.listing_id = rec.id
    and jr.requester_id = v_uid
  order by jr.created_at desc
  limit 1;

  select m.membership_status::text
  into membership
  from public.ride_members m
  where m.listing_id = rec.id
    and m.user_id = v_uid;

  return public.listing_payload(rec, 0, array[]::text[], public.kind_of(rec))
    || jsonb_build_object(
      'comments', comments,
      'viewerRequest', request,
      'membership', membership
    );
end;
$$;

create or replace function public.ensure_ride_conversation(p_listing uuid, p_user uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_host uuid;
begin
  select creator_id into v_host from public.travel_listings where id = p_listing;

  insert into public.conversations (listing_id, kind, created_by)
  values (p_listing, 'RIDE', v_host)
  on conflict (listing_id) where kind = 'RIDE' do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id
    from public.conversations
    where listing_id = p_listing and kind = 'RIDE';
  end if;

  insert into public.conversation_members (conversation_id, user_id)
  values (v_id, v_host), (v_id, p_user)
  on conflict do nothing;

  return v_id;
end;
$$;

create or replace function public.publish_offer(
  p_transport public.transport_type,
  p_origin text,
  p_destination text,
  p_date date,
  p_time time,
  p_flexibility smallint,
  p_seats smallint,
  p_contribution numeric,
  p_pickup text,
  p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_id uuid;
begin
  v_uid := public.require_verified();
  perform public.assert_trip(p_origin, p_destination, p_date, p_time, p_flexibility);

  if p_transport = 'EITHER' then
    raise exception 'An offer needs a personal vehicle or a shared cab' using hint = 'user';
  end if;
  if p_seats is null or p_seats < 1 or p_seats > 6 then
    raise exception 'Seats have to be between 1 and 6' using hint = 'user';
  end if;
  if p_contribution is not null and (p_contribution < 0 or p_contribution > 20000) then
    raise exception 'Contribution looks off' using hint = 'user';
  end if;

  insert into public.travel_listings (
    creator_id, college_id, listing_type, transport_type,
    origin_label, destination_label, departure_date, departure_time, flexibility_minutes,
    total_seats, seats_available, expected_contribution, pickup_notes, notes, status
  )
  values (
    v_uid, public.current_college_id(), 'OFFER', p_transport,
    trim(p_origin), trim(p_destination), p_date, p_time, p_flexibility,
    p_seats, p_seats, p_contribution, nullif(trim(coalesce(p_pickup, '')), ''),
    nullif(trim(coalesce(p_notes, '')), ''), 'OPEN'
  )
  returning id into v_id;

  perform public.log_listing_event(v_id, v_uid, 'PUBLISHED', 'OFFER');
  return v_id;
end;
$$;

create or replace function public.publish_looking(
  p_transport public.transport_type,
  p_origin text,
  p_destination text,
  p_date date,
  p_time time,
  p_flexibility smallint,
  p_travellers smallint,
  p_budget numeric,
  p_pickup text,
  p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_id uuid;
begin
  v_uid := public.require_verified();
  perform public.assert_trip(p_origin, p_destination, p_date, p_time, p_flexibility);

  if p_travellers is null or p_travellers < 1 or p_travellers > 6 then
    raise exception 'Travellers have to be between 1 and 6' using hint = 'user';
  end if;
  if p_budget is not null and (p_budget < 0 or p_budget > 20000) then
    raise exception 'Budget looks off' using hint = 'user';
  end if;

  insert into public.travel_listings (
    creator_id, college_id, listing_type, transport_type,
    origin_label, destination_label, departure_date, departure_time, flexibility_minutes,
    traveller_count, budget, pickup_notes, notes, status
  )
  values (
    v_uid, public.current_college_id(), 'LOOKING', p_transport,
    trim(p_origin), trim(p_destination), p_date, p_time, p_flexibility,
    p_travellers, p_budget, nullif(trim(coalesce(p_pickup, '')), ''),
    nullif(trim(coalesce(p_notes, '')), ''), 'OPEN'
  )
  returning id into v_id;

  perform public.log_listing_event(v_id, v_uid, 'PUBLISHED', 'LOOKING');
  return v_id;
end;
$$;

create or replace function public.update_listing(
  p_id uuid,
  p_transport public.transport_type,
  p_origin text,
  p_destination text,
  p_date date,
  p_time time,
  p_flexibility smallint,
  p_seats smallint,
  p_travellers smallint,
  p_contribution numeric,
  p_budget numeric,
  p_pickup text,
  p_notes text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  rec public.travel_listings%rowtype;
  reserved int;
  moved boolean;
begin
  v_uid := public.require_verified();
  select * into rec from public.travel_listings where id = p_id for update;
  if not found or rec.creator_id <> v_uid then
    raise exception 'Only the host can edit this' using hint = 'user';
  end if;
  if rec.status in ('CANCELLED', 'COMPLETED') then
    raise exception 'This ride can no longer be edited' using hint = 'user';
  end if;

  perform public.assert_trip(p_origin, p_destination, p_date, p_time, p_flexibility);

  if p_transport is distinct from rec.transport_type then
    if exists (
      select 1 from public.join_requests
      where listing_id = rec.id and status in ('PENDING', 'APPROVED')
    ) or exists (
      select 1 from public.ride_members
      where listing_id = rec.id and membership_status = 'ACTIVE'
    ) then
      raise exception 'Transport stays put once someone has asked to join' using hint = 'user';
    end if;
  end if;

  if rec.listing_type = 'OFFER' then
    if p_transport = 'EITHER' then
      raise exception 'An offer needs a personal vehicle or a shared cab' using hint = 'user';
    end if;
    if p_seats is null or p_seats < 1 or p_seats > 6 then
      raise exception 'Seats have to be between 1 and 6' using hint = 'user';
    end if;
    select coalesce(sum(seats_reserved), 0) into reserved
    from public.ride_members
    where listing_id = rec.id and membership_status = 'ACTIVE';
    if p_seats < reserved then
      raise exception 'That leaves fewer seats than people already in the ride' using hint = 'user';
    end if;
  else
    if p_travellers is null or p_travellers < 1 or p_travellers > 6 then
      raise exception 'Travellers have to be between 1 and 6' using hint = 'user';
    end if;
  end if;

  moved := rec.origin_label is distinct from trim(p_origin)
    or rec.destination_label is distinct from trim(p_destination)
    or rec.departure_date is distinct from p_date
    or rec.departure_time is distinct from p_time;

  update public.travel_listings
  set
    transport_type = p_transport,
    origin_label = trim(p_origin),
    destination_label = trim(p_destination),
    departure_date = p_date,
    departure_time = p_time,
    flexibility_minutes = p_flexibility,
    total_seats = case when rec.listing_type = 'OFFER' then p_seats else null end,
    expected_contribution = case when rec.listing_type = 'OFFER' then p_contribution else null end,
    traveller_count = case when rec.listing_type = 'LOOKING' then p_travellers else null end,
    budget = case when rec.listing_type = 'LOOKING' then p_budget else null end,
    pickup_notes = nullif(trim(coalesce(p_pickup, '')), ''),
    notes = nullif(trim(coalesce(p_notes, '')), '')
  where id = rec.id;

  if rec.listing_type = 'OFFER' then
    perform public.recompute_seats(rec.id);
  end if;

  if moved then
    perform public.notify_user(
      person.user_id, 'LISTING_UPDATE', 'Ride details changed',
      trim(p_origin) || ' → ' || trim(p_destination), rec.id, null, null
    )
    from (
      select user_id from public.ride_members
      where listing_id = rec.id and membership_status = 'ACTIVE'
      union
      select requester_id from public.join_requests
      where listing_id = rec.id and status = 'PENDING'
    ) person;
  end if;

  perform public.log_listing_event(rec.id, v_uid, 'EDITED', null);
end;
$$;

create or replace function public.request_to_join(
  p_listing_id uuid,
  p_passenger_count smallint,
  p_message text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  rec public.travel_listings%rowtype;
  v_id uuid;
  host_name text;
begin
  v_uid := public.require_verified();
  select * into rec from public.travel_listings where id = p_listing_id for update;
  if not found or rec.listing_type <> 'OFFER' or rec.status <> 'OPEN' then
    raise exception 'This ride is not open' using hint = 'user';
  end if;
  if rec.creator_id = v_uid then
    raise exception 'You cannot request your own ride' using hint = 'user';
  end if;
  if rec.college_id is distinct from public.current_college_id()
    or public.users_blocked(v_uid, rec.creator_id) then
    raise exception 'Listing not available' using hint = 'user';
  end if;
  if p_passenger_count is null or p_passenger_count < 1 or p_passenger_count > 6 then
    raise exception 'Pick how many seats you need' using hint = 'user';
  end if;
  if rec.seats_available < p_passenger_count then
    raise exception 'Not enough seats left' using hint = 'user';
  end if;
  if (rec.departure_date + rec.departure_time) < now() - interval '15 minutes' then
    raise exception 'That departure has already passed' using hint = 'user';
  end if;

  begin
    insert into public.join_requests (listing_id, requester_id, passenger_count, message)
    values (
      rec.id,
      v_uid,
      p_passenger_count,
      nullif(trim(coalesce(p_message, '')), '')
    )
    returning id into v_id;
  exception
    when unique_violation then
      raise exception 'You already have a request on this ride' using hint = 'user';
  end;

  select split_part(full_name, ' ', 1) into host_name from public.profiles where id = v_uid;
  perform public.notify_user(
    rec.creator_id,
    'REQUEST_RECEIVED',
    'Seat request',
    host_name || ' asked for ' || p_passenger_count || ' seat' || case when p_passenger_count = 1 then '' else 's' end,
    rec.id,
    v_id,
    null
  );
  perform public.log_listing_event(rec.id, v_uid, 'REQUESTED', p_passenger_count::text);
  return v_id;
end;
$$;

create or replace function public.respond_to_request(p_request_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_listing uuid;
  req public.join_requests%rowtype;
  rec public.travel_listings%rowtype;
begin
  v_uid := public.require_verified();

  select listing_id into v_listing from public.join_requests where id = p_request_id;
  if v_listing is null then
    raise exception 'Request not found' using hint = 'user';
  end if;

  select * into rec from public.travel_listings where id = v_listing for update;
  if not found then
    raise exception 'Listing not available' using hint = 'user';
  end if;

  select * into req from public.join_requests where id = p_request_id for update;
  if not found then
    raise exception 'Request not found' using hint = 'user';
  end if;
  if req.status <> 'PENDING' then
    raise exception 'This request is no longer pending' using hint = 'user';
  end if;
  if rec.creator_id <> v_uid then
    raise exception 'Only the host can respond' using hint = 'user';
  end if;

  if not p_approve then
    update public.join_requests set status = 'REJECTED' where id = req.id;
    perform public.notify_user(
      req.requester_id, 'REQUEST_REJECTED', 'Request declined',
      'The host declined the seat request.', rec.id, req.id, null
    );
    perform public.log_listing_event(rec.id, v_uid, 'DECLINED', req.id::text);
    return;
  end if;

  if rec.status <> 'OPEN' or rec.listing_type <> 'OFFER' then
    raise exception 'This ride is not open' using hint = 'user';
  end if;
  if public.users_blocked(v_uid, req.requester_id) then
    raise exception 'This student is blocked' using hint = 'user';
  end if;
  if rec.seats_available < req.passenger_count then
    raise exception 'Not enough seats left' using hint = 'user';
  end if;

  insert into public.ride_members (listing_id, user_id, seats_reserved, membership_status)
  values (rec.id, req.requester_id, req.passenger_count, 'ACTIVE')
  on conflict (listing_id, user_id) do update
    set seats_reserved = excluded.seats_reserved,
        membership_status = 'ACTIVE',
        joined_at = now();

  update public.join_requests set status = 'APPROVED' where id = req.id;
  perform public.recompute_seats(rec.id);
  perform public.ensure_ride_conversation(rec.id, req.requester_id);
  perform public.notify_user(
    req.requester_id, 'REQUEST_APPROVED', 'You are in',
    'The host kept a seat for you. This is a confirmed spot on their ride.',
    rec.id, req.id, null
  );
  perform public.log_listing_event(rec.id, v_uid, 'APPROVED', req.passenger_count::text);
end;
$$;

create or replace function public.cancel_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  req public.join_requests%rowtype;
  host uuid;
begin
  v_uid := public.require_verified();
  select * into req from public.join_requests where id = p_request_id for update;
  if not found or req.requester_id <> v_uid or req.status <> 'PENDING' then
    raise exception 'That request cannot be cancelled' using hint = 'user';
  end if;

  update public.join_requests set status = 'CANCELLED' where id = req.id;
  select creator_id into host from public.travel_listings where id = req.listing_id;
  perform public.notify_user(
    host, 'LISTING_UPDATE', 'Request withdrawn',
    'A student withdrew their seat request.', req.listing_id, req.id, null
  );
end;
$$;

create or replace function public.leave_ride(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  rec public.travel_listings%rowtype;
  member public.ride_members%rowtype;
begin
  v_uid := public.require_verified();
  select * into rec from public.travel_listings where id = p_listing_id for update;
  if not found then
    raise exception 'Listing not available' using hint = 'user';
  end if;
  if rec.status in ('CANCELLED', 'COMPLETED') then
    raise exception 'This ride is already over' using hint = 'user';
  end if;

  select * into member
  from public.ride_members
  where listing_id = rec.id and user_id = v_uid and membership_status = 'ACTIVE'
  for update;

  if not found then
    raise exception 'You are not in this ride' using hint = 'user';
  end if;

  update public.ride_members
  set membership_status = 'LEFT'
  where id = member.id;

  delete from public.conversation_members cm
  using public.conversations c
  where c.id = cm.conversation_id
    and c.listing_id = rec.id
    and c.kind = 'RIDE'
    and cm.user_id = v_uid;

  update public.join_requests
  set status = 'CANCELLED'
  where listing_id = rec.id
    and requester_id = v_uid
    and status = 'APPROVED';

  perform public.recompute_seats(rec.id);
  perform public.notify_user(
    rec.creator_id, 'LISTING_UPDATE', 'Someone left',
    'A passenger left the ride. Their seat is free again.', rec.id, null, null
  );
  perform public.log_listing_event(rec.id, v_uid, 'LEFT', member.seats_reserved::text);
end;
$$;

create or replace function public.set_listing_status(
  p_listing_id uuid,
  p_status public.listing_status
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  rec public.travel_listings%rowtype;
  allowed boolean := false;
  person record;
begin
  v_uid := public.require_verified();
  select * into rec from public.travel_listings where id = p_listing_id for update;
  if not found or rec.creator_id <> v_uid then
    raise exception 'Only the host can change this ride' using hint = 'user';
  end if;

  allowed := case rec.status
    when 'OPEN' then p_status in ('CLOSED', 'CANCELLED', 'COMPLETED')
    when 'FULL' then p_status in ('CLOSED', 'CANCELLED', 'COMPLETED')
    when 'CLOSED' then p_status in ('CANCELLED', 'COMPLETED')
      or (p_status = 'OPEN' and rec.seats_available > 0)
    else false
  end;

  if not allowed or p_status = rec.status then
    raise exception 'That status change is not allowed' using hint = 'user';
  end if;

  if p_status = 'CANCELLED' then
    for person in
      select user_id as id from public.ride_members
      where listing_id = rec.id and membership_status = 'ACTIVE'
      union
      select requester_id from public.join_requests
      where listing_id = rec.id and status = 'PENDING'
    loop
      perform public.notify_user(
        person.id, 'LISTING_UPDATE', 'Ride cancelled',
        rec.origin_label || ' → ' || rec.destination_label || ' was cancelled by the host.',
        rec.id, null, null
      );
    end loop;

    update public.join_requests
    set status = 'CANCELLED'
    where listing_id = rec.id and status = 'PENDING';

    update public.ride_members
    set membership_status = 'REMOVED'
    where listing_id = rec.id and membership_status = 'ACTIVE';

    delete from public.conversation_members cm
    using public.conversations c
    where c.id = cm.conversation_id
      and c.listing_id = rec.id
      and c.kind = 'RIDE'
      and cm.user_id <> rec.creator_id;

    update public.travel_listings set status = 'CANCELLED' where id = rec.id;
    perform public.recompute_seats(rec.id);
  elsif p_status = 'CLOSED' then
    update public.join_requests
    set status = 'CANCELLED'
    where listing_id = rec.id and status = 'PENDING';
    update public.travel_listings set status = 'CLOSED' where id = rec.id;
    perform public.notify_user(m.user_id, 'LISTING_UPDATE', 'Ride closed', 'The host is not taking more people.', rec.id, null, null)
    from public.ride_members m
    where m.listing_id = rec.id and m.membership_status = 'ACTIVE';
  elsif p_status = 'COMPLETED' then
    update public.join_requests
    set status = 'CANCELLED'
    where listing_id = rec.id and status = 'PENDING';
    update public.travel_listings set status = 'COMPLETED' where id = rec.id;
  else
    update public.travel_listings set status = 'OPEN' where id = rec.id;
  end if;

  perform public.log_listing_event(rec.id, v_uid, 'STATUS', p_status::text);
end;
$$;

create or replace function public.express_interest(p_listing_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  rec public.travel_listings%rowtype;
  v_id uuid;
  v_name text;
begin
  v_uid := public.require_verified();
  select * into rec from public.travel_listings where id = p_listing_id;
  if not found or rec.listing_type <> 'LOOKING' or rec.status not in ('OPEN', 'FULL') then
    raise exception 'There is no open request to coordinate on' using hint = 'user';
  end if;
  if rec.creator_id = v_uid then
    raise exception 'That is your own request' using hint = 'user';
  end if;
  if rec.college_id is distinct from public.current_college_id()
    or public.users_blocked(v_uid, rec.creator_id) then
    raise exception 'Listing not available' using hint = 'user';
  end if;

  insert into public.conversations (listing_id, kind, created_by)
  values (rec.id, 'SUGGESTION', v_uid)
  on conflict (listing_id, created_by) where kind = 'SUGGESTION' do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id
    from public.conversations
    where listing_id = rec.id and kind = 'SUGGESTION' and created_by = v_uid;
  else
    select split_part(full_name, ' ', 1) into v_name from public.profiles where id = v_uid;
    perform public.notify_user(
      rec.creator_id,
      'MATCH_SUGGESTION',
      'Not a confirmed ride',
      v_name || ' wants to coordinate. This is not a booked seat.',
      rec.id,
      null,
      v_id
    );
  end if;

  insert into public.conversation_members (conversation_id, user_id)
  values (v_id, v_uid), (v_id, rec.creator_id)
  on conflict do nothing;

  return v_id;
end;
$$;

create or replace function public.notify_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  member uuid;
  listing uuid;
begin
  select c.listing_id into listing from public.conversations c where c.id = new.conversation_id;

  for member in
    select user_id
    from public.conversation_members
    where conversation_id = new.conversation_id
      and user_id <> new.sender_id
  loop
    perform public.notify_user(
      member,
      'NEW_MESSAGE',
      'New message',
      left(trim(new.body), 140),
      listing,
      null,
      new.conversation_id
    );
  end loop;

  return new;
end;
$$;

create or replace function public.inbox()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
begin
  v_uid := public.require_verified();

  return coalesce((
    select jsonb_agg(row_to_json(thread) order by thread."lastAt" desc nulls last)
    from (
      select
        c.id,
        c.listing_id as "listingId",
        c.kind,
        l.origin_label as origin,
        l.destination_label as destination,
        l.listing_type as "listingType",
        last_msg.body as "lastBody",
        last_msg.created_at as "lastAt",
        (
          select count(*)::int
          from public.messages m
          where m.conversation_id = c.id
            and m.sender_id <> v_uid
            and m.created_at > coalesce(mine.last_read_at, '-infinity'::timestamptz)
        ) as unread,
        other_profile.full_name as "otherName",
        c.kind = 'SUGGESTION' as "isSuggestion"
      from public.conversations c
      join public.conversation_members mine
        on mine.conversation_id = c.id and mine.user_id = v_uid
      join public.travel_listings l on l.id = c.listing_id
      left join lateral (
        select m.body, m.created_at
        from public.messages m
        where m.conversation_id = c.id
        order by m.created_at desc
        limit 1
      ) last_msg on true
      left join lateral (
        select p.full_name
        from public.conversation_members om
        join public.profiles p on p.id = om.user_id
        where om.conversation_id = c.id
          and om.user_id <> v_uid
        limit 1
      ) other_profile on true
      where not exists (
        select 1
        from public.conversation_members om
        where om.conversation_id = c.id
          and om.user_id <> v_uid
          and public.users_blocked(v_uid, om.user_id)
      )
    ) thread
  ), '[]'::jsonb);
end;
$$;

create trigger messages_notify
  after insert on public.messages
  for each row execute function public.notify_on_message();

do $$
declare
  sig regprocedure;
  exposed text[] := array[
    'search_listings',
    'suggest_matches',
    'browse_listings',
    'listing_detail',
    'publish_offer',
    'publish_looking',
    'update_listing',
    'request_to_join',
    'respond_to_request',
    'cancel_request',
    'leave_ride',
    'set_listing_status',
    'express_interest',
    'inbox',
    'unread_counts'
  ];
begin
  for sig in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = any (exposed)
  loop
    execute format('revoke all on function %s from public, anon, authenticated', sig);
    execute format('grant execute on function %s to authenticated', sig);
  end loop;

  for sig in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = any (array[
        'notify_user',
        'log_listing_event',
        'recompute_seats',
        'listing_payload',
        'match_listing',
        'ensure_ride_conversation',
        'require_verified',
        'assert_trip',
        'notify_on_message',
        'hot_score',
        'kind_of',
        'place_match',
        'normalize_place',
        'in_time_window',
        'users_blocked'
      ])
  loop
    execute format('revoke all on function %s from public, anon, authenticated', sig);
  end loop;
end $$;

create or replace function public.unread_counts()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_messages int;
  v_notes int;
begin
  v_uid := public.require_verified();

  select count(*)::int into v_messages
  from public.messages m
  join public.conversation_members mine
    on mine.conversation_id = m.conversation_id
   and mine.user_id = v_uid
  where m.sender_id <> v_uid
    and m.created_at > coalesce(mine.last_read_at, '-infinity'::timestamptz);

  select count(*)::int into v_notes
  from public.notifications n
  where n.user_id = v_uid
    and n.read_at is null;

  return jsonb_build_object('messages', v_messages, 'notes', v_notes);
end;
$$;

revoke all on function public.unread_counts() from public, anon, authenticated;
grant execute on function public.unread_counts() to authenticated;
