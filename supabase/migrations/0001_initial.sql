create schema if not exists extensions;

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.verification_status as enum (
  'UNVERIFIED',
  'PENDING',
  'VERIFIED',
  'REJECTED'
);

create type public.listing_type as enum ('OFFER', 'LOOKING');

create type public.transport_type as enum (
  'PERSONAL_VEHICLE',
  'SHARED_CAB',
  'EITHER'
);

create type public.listing_status as enum (
  'OPEN',
  'FULL',
  'CLOSED',
  'CANCELLED',
  'COMPLETED'
);

create type public.request_status as enum (
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED'
);

create type public.membership_status as enum (
  'ACTIVE',
  'LEFT',
  'REMOVED'
);

-- ---------------------------------------------------------------------------
-- Colleges
-- ---------------------------------------------------------------------------

create table public.colleges (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  city text not null check (char_length(city) between 2 and 120),
  email_domains text[] not null check (cardinality(email_domains) > 0),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  unique (name, city)
);

comment on table public.colleges is
  'Colleges and their approved student email domains. Domain rules live here, not in app code.';

-- ---------------------------------------------------------------------------
-- Profiles (one row per auth user)
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  college_id uuid references public.colleges (id) on delete restrict,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null,
  profile_image text,
  course text check (course is null or char_length(course) <= 120),
  year smallint check (year is null or year between 1 and 8),
  bio text check (bio is null or char_length(bio) <= 500),
  show_course boolean not null default true,
  show_year boolean not null default true,
  verification_status public.verification_status not null default 'UNVERIFIED',
  constraint profiles_profile_image_url check (
    profile_image is null
    or (
      char_length(profile_image) between 12 and 500
      and profile_image ~* '^https://[^[:space:]]+$'
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Public-ish student profile. Verification is set by backend triggers, never by the client.';

create index profiles_college_id_idx on public.profiles (college_id);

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

-- ---------------------------------------------------------------------------
-- Travel listings (OFFER and LOOKING share one table)
-- ---------------------------------------------------------------------------

create table public.travel_listings (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id) on delete cascade,
  college_id uuid not null references public.colleges (id) on delete restrict,
  listing_type public.listing_type not null,
  transport_type public.transport_type not null,

  origin_label text not null check (char_length(trim(origin_label)) between 2 and 160),
  origin_lat double precision check (origin_lat is null or origin_lat between -90 and 90),
  origin_lng double precision check (origin_lng is null or origin_lng between -180 and 180),

  destination_label text not null check (char_length(trim(destination_label)) between 2 and 160),
  destination_lat double precision check (destination_lat is null or destination_lat between -90 and 90),
  destination_lng double precision check (destination_lng is null or destination_lng between -180 and 180),

  departure_date date not null,
  departure_time time not null,
  flexibility_minutes smallint not null default 0
    check (flexibility_minutes between 0 and 180),

  -- OFFER-only
  total_seats smallint check (total_seats is null or total_seats between 1 and 12),
  seats_available smallint check (seats_available is null or seats_available between 0 and 12),
  expected_contribution numeric(10, 2)
    check (expected_contribution is null or expected_contribution >= 0),

  -- LOOKING-only
  traveller_count smallint check (traveller_count is null or traveller_count between 1 and 12),
  budget numeric(10, 2) check (budget is null or budget >= 0),

  pickup_notes text check (pickup_notes is null or char_length(pickup_notes) <= 500),
  notes text check (notes is null or char_length(notes) <= 1000),
  status public.listing_status not null default 'OPEN',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  origin_place text references public.places (id) on delete set null,
  destination_place text references public.places (id) on delete set null,
  origin_folded text not null,
  destination_folded text not null,

  constraint offer_requires_seats check (
    listing_type <> 'OFFER'
    or (
      total_seats is not null
      and seats_available is not null
      and seats_available between 0 and total_seats
      and traveller_count is null
      and budget is null
      and transport_type <> 'EITHER'
    )
  ),
  constraint looking_requires_travellers check (
    listing_type <> 'LOOKING'
    or (
      traveller_count is not null
      and traveller_count > 0
      and seats_available is null
      and expected_contribution is null
    )
  )
);

comment on table public.travel_listings is
  'OFFER and LOOKING listings. CHECK constraints make invalid field combinations impossible.';

create index travel_listings_discovery_idx
  on public.travel_listings (college_id, departure_date, status);
create index travel_listings_creator_idx
  on public.travel_listings (creator_id, created_at desc);
create index travel_listings_destination_idx
  on public.travel_listings (lower(destination_label));

-- ---------------------------------------------------------------------------
-- Join requests and the authoritative seat ledger
-- ---------------------------------------------------------------------------

create table public.join_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.travel_listings (id) on delete cascade,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  passenger_count smallint not null default 1
    check (passenger_count between 1 and 12),
  message text check (message is null or char_length(message) <= 500),
  status public.request_status not null default 'PENDING',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index join_requests_one_active_per_user_idx
  on public.join_requests (listing_id, requester_id)
  where status in ('PENDING', 'APPROVED');

create index join_requests_listing_idx
  on public.join_requests (listing_id, status, created_at);
create index join_requests_requester_idx
  on public.join_requests (requester_id, created_at desc);

create table public.ride_members (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.travel_listings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  seats_reserved smallint not null default 1
    check (seats_reserved between 1 and 12),
  membership_status public.membership_status not null default 'ACTIVE',
  joined_at timestamptz not null default now(),
  unique (listing_id, user_id)
);

comment on table public.ride_members is
  'Authoritative seat ledger. Phase 4 RPCs update this inside a transaction; clients never write it directly.';

create index ride_members_listing_idx on public.ride_members (listing_id, membership_status);
create index ride_members_user_idx on public.ride_members (user_id);

-- ---------------------------------------------------------------------------
-- Helper functions for RLS
-- ---------------------------------------------------------------------------

create or replace function public.current_college_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select college_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_verified_student()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select verification_status = 'VERIFIED' from public.profiles where id = auth.uid()),
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- Timestamp triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger travel_listings_set_updated_at
  before update on public.travel_listings
  for each row execute function public.set_updated_at();

create trigger join_requests_set_updated_at
  before update on public.join_requests
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auth → profile creation and college-domain verification
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_college_id uuid;
  v_verified boolean := false;
begin
  begin
    v_college_id := nullif(new.raw_user_meta_data ->> 'college_id', '')::uuid;
  exception when invalid_text_representation then
    v_college_id := null;
  end;

  if v_college_id is not null and new.email_confirmed_at is not null then
    select exists (
      select 1
      from public.colleges c
      where c.id = v_college_id
        and c.status = 'ACTIVE'
        and split_part(lower(new.email), '@', 2) = any (
          select lower(d.domain) from unnest(c.email_domains) as d(domain)
        )
    ) into v_verified;
  end if;

  insert into public.profiles (
    id,
    college_id,
    full_name,
    email,
    verification_status
  )
  values (
    new.id,
    v_college_id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(new.email, '@', 1)
    ),
    new.email,
    case
      when v_verified then 'VERIFIED'::public.verification_status
      else 'UNVERIFIED'::public.verification_status
    end
  );

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.sync_profile_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_verified boolean := false;
begin
  if new.email_confirmed_at is null then
    return new;
  end if;

  select exists (
    select 1
    from public.profiles p
    join public.colleges c on c.id = p.college_id
    where p.id = new.id
      and c.status = 'ACTIVE'
      and split_part(lower(new.email), '@', 2) = any (
        select lower(d.domain) from unnest(c.email_domains) as d(domain)
      )
  ) into v_verified;

  update public.profiles
  set
    email = new.email,
    verification_status = case
      when v_verified then 'VERIFIED'::public.verification_status
      else 'UNVERIFIED'::public.verification_status
    end
  where id = new.id;

  return new;
end;
$$;

create trigger on_auth_user_confirmed
  after update of email, email_confirmed_at on auth.users
  for each row execute function public.sync_profile_verification();

-- Clients may edit profile details, but not the verified identity fields.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    if new.id <> old.id
      or new.email <> old.email
      or new.college_id is distinct from old.college_id
      or new.verification_status <> old.verification_status then
      raise exception 'Profile identity and verification fields cannot be changed by the client.';
    end if;
  end if;

  return new;
end;
$$;

create trigger profiles_guard_identity
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------------
-- Row Level Security — deny by default
-- ---------------------------------------------------------------------------

alter table public.colleges enable row level security;
alter table public.profiles enable row level security;
alter table public.travel_listings enable row level security;
alter table public.join_requests enable row level security;
alter table public.ride_members enable row level security;

-- Colleges: active college rows are public reference data. Sign-up needs to
-- resolve the college from the email domain before the user is authenticated.
create policy "Active colleges are publicly readable"
  on public.colleges for select
  to anon, authenticated
  using (status = 'ACTIVE');

-- Profiles: own profile always; otherwise only verified same-college students.
create policy "Verified students can read same-college profiles"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or (
      public.is_verified_student()
      and college_id is not null
      and college_id = public.current_college_id()
    )
  );

create policy "Students can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Listings: only verified students may browse; same-college unless it is their own.
create policy "Verified students can browse college listings"
  on public.travel_listings for select
  to authenticated
  using (
    public.is_verified_student()
    and (
      creator_id = auth.uid()
      or (
        college_id = public.current_college_id()
        and status <> 'CANCELLED'
      )
    )
  );

create policy "Verified students can create listings"
  on public.travel_listings for insert
  to authenticated
  with check (
    creator_id = auth.uid()
    and college_id = public.current_college_id()
    and public.is_verified_student()
    and status = 'OPEN'
  );

create policy "Creators can update their own listings"
  on public.travel_listings for update
  to authenticated
  using (creator_id = auth.uid())
  with check (
    creator_id = auth.uid()
    and college_id = public.current_college_id()
  );

-- Join requests: requester or the listing host can read.
create policy "Requester or host can read join requests"
  on public.join_requests for select
  to authenticated
  using (
    requester_id = auth.uid()
    or exists (
      select 1
      from public.travel_listings l
      where l.id = listing_id and l.creator_id = auth.uid()
    )
  );

create policy "Verified students can request an open listing"
  on public.join_requests for insert
  to authenticated
  with check (
    requester_id = auth.uid()
    and public.is_verified_student()
    and exists (
      select 1
      from public.travel_listings l
      where l.id = listing_id
        and l.status = 'OPEN'
        and l.creator_id <> auth.uid()
        and l.college_id = public.current_college_id()
        and l.listing_type = 'OFFER'
    )
  );

-- Requesters may cancel their own pending request. Approvals use an RPC later.
create policy "Requesters can cancel their pending request"
  on public.join_requests for update
  to authenticated
  using (requester_id = auth.uid() and status = 'PENDING')
  with check (requester_id = auth.uid() and status = 'CANCELLED');

-- Ride members: visible to the member and the host. Writes are RPC-only.
create policy "Members and hosts can read the seat ledger"
  on public.ride_members for select
  to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1
      from public.travel_listings l
      where l.id = listing_id and l.creator_id = auth.uid()
    )
  );

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint blocks_not_self check (blocker_id <> blocked_id)
);

create index blocks_blocked_idx on public.blocks (blocked_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid references public.travel_listings (id) on delete set null,
  reason text not null check (reason in ('HARASSMENT', 'SPAM', 'SAFETY', 'FAKE_PROFILE', 'OTHER')),
  description text check (description is null or char_length(description) <= 1000),
  status text not null default 'OPEN' check (status in ('OPEN', 'REVIEWED', 'DISMISSED')),
  created_at timestamptz not null default now(),
  constraint reports_not_self check (reporter_id <> reported_user_id)
);

create index reports_reporter_idx on public.reports (reporter_id, created_at desc);

create table public.listing_events (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.travel_listings (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  detail text,
  created_at timestamptz not null default now()
);

create index listing_events_listing_idx on public.listing_events (listing_id, created_at desc);

create table public.listing_interest (
  listing_id uuid not null references public.travel_listings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (listing_id, user_id)
);

create table public.listing_comments (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.travel_listings (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.listing_comments (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index listing_comments_listing_idx on public.listing_comments (listing_id, created_at);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.travel_listings (id) on delete cascade,
  kind text not null check (kind in ('RIDE', 'SUGGESTION')),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create unique index conversations_one_ride_idx
  on public.conversations (listing_id)
  where kind = 'RIDE';

create unique index conversations_one_suggestion_idx
  on public.conversations (listing_id, created_by)
  where kind = 'SUGGESTION';

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz,
  primary key (conversation_id, user_id)
);

create index conversation_members_user_idx on public.conversation_members (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);

create type public.notification_type as enum (
  'REQUEST_RECEIVED',
  'REQUEST_APPROVED',
  'REQUEST_REJECTED',
  'NEW_MESSAGE',
  'LISTING_UPDATE',
  'MATCH_SUGGESTION'
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null,
  title text not null check (char_length(title) between 1 and 140),
  body text not null check (char_length(body) between 1 and 500),
  related_listing_id uuid references public.travel_listings (id) on delete cascade,
  related_request_id uuid references public.join_requests (id) on delete cascade,
  related_conversation_id uuid references public.conversations (id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);

create or replace function public.users_blocked(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.blocks
    where (blocker_id = a and blocked_id = b)
       or (blocker_id = b and blocked_id = a)
  );
$$;

create or replace function public.viewer_blocked(other uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
    and public.users_blocked(auth.uid(), other);
$$;

create or replace function public.comment_parent_ok(p_parent uuid, p_listing uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
    and (
      p_parent is null
      or exists (
        select 1
        from public.listing_comments c
        where c.id = p_parent
          and c.listing_id = p_listing
      )
    );
$$;

create or replace function public.guard_notification_update()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    if new.user_id <> old.user_id
      or new.type <> old.type
      or new.title <> old.title
      or new.body <> old.body
      or new.related_listing_id is distinct from old.related_listing_id
      or new.related_request_id is distinct from old.related_request_id
      or new.related_conversation_id is distinct from old.related_conversation_id
      or new.created_at <> old.created_at then
      raise exception 'Only the read marker on a notification can change.';
    end if;
  end if;
  return new;
end;
$$;

create trigger notifications_guard
  before update on public.notifications
  for each row execute function public.guard_notification_update();

alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.listing_events enable row level security;
alter table public.listing_interest enable row level security;
alter table public.listing_comments enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Verified students can read same-college profiles" on public.profiles;

create policy "Students read their own profile"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "Verified students can browse college listings" on public.travel_listings;

create policy "Verified students can browse college listings"
  on public.travel_listings for select
  to authenticated
  using (
    public.is_verified_student()
    and (
      creator_id = auth.uid()
      or (
        college_id = public.current_college_id()
        and status <> 'CANCELLED'
        and not public.viewer_blocked(creator_id)
      )
    )
  );

drop policy if exists "Verified students can create listings" on public.travel_listings;
drop policy if exists "Creators can update their own listings" on public.travel_listings;

drop policy if exists "Verified students can request an open listing" on public.join_requests;
drop policy if exists "Requesters can cancel their pending request" on public.join_requests;

create policy "Students manage their blocks"
  on public.blocks for select
  to authenticated
  using (blocker_id = auth.uid());

create policy "Students can block"
  on public.blocks for insert
  to authenticated
  with check (
    blocker_id = auth.uid()
    and public.is_verified_student()
    and blocker_id <> blocked_id
  );

create policy "Students can unblock"
  on public.blocks for delete
  to authenticated
  using (blocker_id = auth.uid());

create policy "Reporters file reports"
  on public.reports for insert
  to authenticated
  with check (
    reporter_id = auth.uid()
    and public.is_verified_student()
    and reporter_id <> reported_user_id
  );

create policy "Reporters read their reports"
  on public.reports for select
  to authenticated
  using (reporter_id = auth.uid());

create policy "Host and members read listing events"
  on public.listing_events for select
  to authenticated
  using (
    exists (
      select 1
      from public.travel_listings l
      where l.id = listing_id
        and (
          l.creator_id = auth.uid()
          or exists (
            select 1
            from public.ride_members m
            where m.listing_id = l.id
              and m.user_id = auth.uid()
              and m.membership_status = 'ACTIVE'
          )
        )
    )
  );

create policy "Verified students read interest"
  on public.listing_interest for select
  to authenticated
  using (
    public.is_verified_student()
    and exists (
      select 1
      from public.travel_listings l
      where l.id = listing_id
        and l.college_id = public.current_college_id()
    )
  );

create policy "Verified students mark interest"
  on public.listing_interest for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and public.is_verified_student()
    and exists (
      select 1
      from public.travel_listings l
      where l.id = listing_id
        and l.creator_id <> auth.uid()
        and l.college_id = public.current_college_id()
        and l.status <> 'CANCELLED'
        and not public.viewer_blocked(l.creator_id)
    )
  );

create policy "Students remove their interest"
  on public.listing_interest for delete
  to authenticated
  using (user_id = auth.uid());

create policy "Verified students read comments"
  on public.listing_comments for select
  to authenticated
  using (
    public.is_verified_student()
    and not public.viewer_blocked(author_id)
    and exists (
      select 1
      from public.travel_listings l
      where l.id = listing_id
        and l.college_id = public.current_college_id()
    )
  );

create policy "Verified students write comments"
  on public.listing_comments for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and public.is_verified_student()
    and exists (
      select 1
      from public.travel_listings l
      where l.id = listing_id
        and l.college_id = public.current_college_id()
        and l.status <> 'CANCELLED'
        and not public.viewer_blocked(l.creator_id)
    )
    and public.comment_parent_ok(parent_id, listing_id)
  );

create policy "Authors delete their comments"
  on public.listing_comments for delete
  to authenticated
  using (author_id = auth.uid());

create or replace function public.is_conversation_member(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.conversation_members
    where conversation_id = p_conversation
      and user_id = auth.uid()
  );
$$;

create or replace function public.can_send_message(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_conversation_member(p_conversation)
    and not exists (
      select 1
      from public.conversation_members other
      where other.conversation_id = p_conversation
        and other.user_id <> auth.uid()
        and public.viewer_blocked(other.user_id)
    );
$$;

create policy "Members read conversations"
  on public.conversations for select
  to authenticated
  using (public.is_conversation_member(id));

create policy "Members read conversation membership"
  on public.conversation_members for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

create policy "Members update their read marker"
  on public.conversation_members for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke update on public.conversation_members from anon, authenticated;
grant update (last_read_at) on public.conversation_members to authenticated;

revoke update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "Members read messages"
  on public.messages for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

create policy "Members send messages"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and public.can_send_message(conversation_id)
  );

create policy "Recipients read notifications"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

create policy "Recipients mark notifications read"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create view public.student_cards as
select
  p.id,
  p.full_name,
  case when p.id = auth.uid() then p.email else null end as email,
  p.college_id,
  p.profile_image,
  case when p.id = auth.uid() or p.show_course then p.course else null end as course,
  case when p.id = auth.uid() or p.show_year then p.year else null end as year,
  p.bio,
  p.verification_status,
  p.created_at,
  case when p.id = auth.uid() then p.show_course else null end as show_course,
  case when p.id = auth.uid() then p.show_year else null end as show_year
from public.profiles p
where
  p.id = auth.uid()
  or (
    public.is_verified_student()
    and p.college_id is not null
    and p.college_id = public.current_college_id()
    and not public.viewer_blocked(p.id)
  );

create view public.blocked_names as
select b.blocked_id as id, p.full_name, b.created_at
from public.blocks b
join public.profiles p on p.id = b.blocked_id
where b.blocker_id = auth.uid();

grant select on public.student_cards to authenticated;
grant select on public.blocked_names to authenticated;
revoke all on function public.viewer_blocked(uuid) from public, anon, authenticated;
grant execute on function public.viewer_blocked(uuid) to authenticated;
revoke all on function public.comment_parent_ok(uuid, uuid) from public, anon, authenticated;
grant execute on function public.comment_parent_ok(uuid, uuid) to authenticated;
revoke all on function public.users_blocked(uuid, uuid) from public, anon, authenticated;
grant execute on function public.is_conversation_member(uuid) to authenticated;
grant execute on function public.can_send_message(uuid) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.messages;
    exception
      when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.notifications;
    exception
      when duplicate_object then null;
    end;
  end if;
end $$;

-- Search, seats, requests, messages, and the college board.

create or replace function public.normalize_place(p text)
returns text
language sql
immutable
as $$
  select trim(regexp_replace(lower(coalesce(p, '')), '[^a-z0-9]+', ' ', 'g'));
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

insert into public.colleges (name, city, email_domains)
values (
  'Dayananda Sagar College of Engineering',
  'Bengaluru',
  array['dsce.edu.in']
)
on conflict (name, city) do nothing;
