-- Emoji on chat messages, and push alerts for every row in public.notifications.

-- ---------------------------------------------------------------------------
-- Reactions
-- ---------------------------------------------------------------------------

create table public.message_reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  -- Copied from the message so one chat can be read and watched without a join.
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

create index message_reactions_conversation_idx on public.message_reactions (conversation_id);

alter table public.message_reactions enable row level security;

create policy "Members read reactions"
  on public.message_reactions for select
  to authenticated
  using (public.is_conversation_member(conversation_id));

create policy "Members react in their own chats"
  on public.message_reactions for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and public.can_send_message(conversation_id)
    and exists (
      select 1
      from public.messages m
      where m.id = message_id
        and m.conversation_id = message_reactions.conversation_id
    )
  );

create policy "Students take back their own reactions"
  on public.message_reactions for delete
  to authenticated
  using (user_id = auth.uid());

revoke all on public.message_reactions from anon, authenticated;
grant select, insert, delete on public.message_reactions to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.message_reactions;
  end if;
exception
  when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Phones to alert
-- ---------------------------------------------------------------------------

create table public.push_tokens (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[.+\]$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now()
);

create index push_tokens_user_idx on public.push_tokens (user_id);

-- No policies: tokens are written through the two functions below and never read by the app.
alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from anon, authenticated;

-- A phone belongs to whoever signed in on it last.
create or replace function public.save_push_token(p_token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Log in first' using hint = 'user';
  end if;
  insert into public.push_tokens (token, user_id)
  values (p_token, auth.uid())
  on conflict (token) do update
    set user_id = excluded.user_id, updated_at = now();
end;
$$;

create or replace function public.drop_push_token(p_token text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;

revoke all on function public.save_push_token(text) from public, anon, authenticated;
revoke all on function public.drop_push_token(text) from public, anon, authenticated;
grant execute on function public.save_push_token(text) to authenticated;
grant execute on function public.drop_push_token(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Sending
-- ---------------------------------------------------------------------------

create extension if not exists pg_net with schema extensions;

-- Hands each new notification to Expo, which delivers it to the phone. The titles match
-- src/components/alerts/note-look.ts.
create or replace function public.push_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_messages jsonb;
begin
  select jsonb_agg(
    jsonb_build_object(
      'to', t.token,
      'title', case new.type
        when 'REQUEST_RECEIVED' then 'Someone wants a seat'
        when 'REQUEST_APPROVED' then 'You got the seat'
        when 'REQUEST_REJECTED' then 'No seat this time'
        when 'MATCH_SUGGESTION' then 'Someone wants to share a cab'
        else new.title
      end,
      'body', new.body,
      'sound', 'default',
      'priority', 'high',
      'channelId', 'rides',
      'data', jsonb_build_object(
        'url', case
          when new.related_conversation_id is not null then '/thread/' || new.related_conversation_id
          when new.related_listing_id is not null then '/listing/' || new.related_listing_id
          else '/notifications'
        end
      )
    )
  )
  into v_messages
  from public.push_tokens t
  where t.user_id = new.user_id;

  if v_messages is not null then
    perform net.http_post(url := 'https://exp.host/--/api/v2/push/send', body := v_messages);
  end if;
  return new;
exception
  -- A failed alert must never undo the message or the request that caused it.
  when others then
    raise warning 'push alert not sent: %', sqlerrm;
    return new;
end;
$$;

revoke all on function public.push_notification() from public, anon, authenticated;

create trigger notifications_push
  after insert on public.notifications
  for each row execute function public.push_notification();
