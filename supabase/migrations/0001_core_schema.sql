-- Zoomies — Phase 3 core schema (DRAFT)
--
-- This migration has NOT been applied to a Supabase project. The project URL,
-- region, and keys have not been supplied yet. Review the schema and RLS rules
-- with the owner before running `supabase db push`.
--
-- Scope of this first migration:
--   colleges, profiles, travel listings, join requests, ride members.
-- Messaging, notifications, reports, blocks, and listing events belong in a
-- later migration so each review stays small.

create extension if not exists pgcrypto;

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
  verification_status public.verification_status not null default 'UNVERIFIED',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Public-ish student profile. Verification is set by backend triggers, never by the client.';

create index profiles_college_id_idx on public.profiles (college_id);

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
  seats_available smallint check (seats_available is null or seats_available between 1 and 12),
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

  constraint offer_requires_seats check (
    listing_type <> 'OFFER'
    or (
      seats_available is not null
      and seats_available > 0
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
