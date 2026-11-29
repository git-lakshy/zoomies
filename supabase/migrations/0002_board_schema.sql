-- Board, messaging, safety, and the seat total that FULL listings need.

alter table public.travel_listings
  add column total_seats smallint;

alter table public.travel_listings
  drop constraint travel_listings_seats_available_check;

alter table public.travel_listings
  add constraint travel_listings_seats_available_check
  check (seats_available is null or seats_available between 0 and 12);

alter table public.travel_listings
  add constraint travel_listings_total_seats_check
  check (total_seats is null or total_seats between 1 and 12);

update public.travel_listings
set total_seats = seats_available
where listing_type = 'OFFER' and total_seats is null;

alter table public.travel_listings
  drop constraint offer_requires_seats;

alter table public.travel_listings
  add constraint offer_requires_seats check (
    listing_type <> 'OFFER'
    or (
      total_seats is not null
      and seats_available is not null
      and seats_available between 0 and total_seats
      and traveller_count is null
      and budget is null
      and transport_type <> 'EITHER'
    )
  );

alter table public.profiles
  add column show_course boolean not null default true,
  add column show_year boolean not null default true;

alter table public.profiles
  add constraint profiles_profile_image_url check (
    profile_image is null
    or (
      char_length(profile_image) between 12 and 500
      and profile_image ~* '^https://[^[:space:]]+$'
    )
  ) not valid;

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
