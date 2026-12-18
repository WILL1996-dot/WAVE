-- WAVES MILESTONE 005
-- Presence privacy, unread Reel tracking, account country, rich chat messages,
-- poll voting, and secure LiveKit call-session records.
-- Run AFTER migrations 001–004.

begin;

-- Account-level country and active-status privacy.
alter table public.profiles
  add column if not exists country_code text,
  add column if not exists country_name text,
  add column if not exists show_active_status boolean not null default true;

-- Structured message payloads. Existing text and attachment messages remain valid.
alter table public.messages
  add column if not exists message_type text not null default 'text',
  add column if not exists metadata jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'messages_message_type_check'
      and conrelid = 'public.messages'::regclass
  ) then
    alter table public.messages
      add constraint messages_message_type_check
      check (message_type in ('text','file','image','video','audio','location','contact','poll','event'));
  end if;
end $$;

-- Track which Reels each member has actually opened, so the Reels badge clears
-- only as each Reel is viewed.
create table if not exists public.reel_views (
  reel_id uuid not null references public.reels(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (reel_id, viewer_id)
);
create index if not exists reel_views_viewer_idx on public.reel_views(viewer_id, viewed_at desc);
alter table public.reel_views enable row level security;
drop policy if exists "Members read their own Reel views" on public.reel_views;
create policy "Members read their own Reel views" on public.reel_views
  for select to authenticated using (viewer_id = (select auth.uid()));
drop policy if exists "Members mark visible Reels viewed" on public.reel_views;
create policy "Members mark visible Reels viewed" on public.reel_views
  for insert to authenticated with check (
    viewer_id = (select auth.uid())
    and exists (select 1 from public.reels r where r.id = reel_id)
  );
grant select, insert on public.reel_views to authenticated;

-- Per-recipient read markers for pending friend requests.
create table if not exists public.friend_request_views (
  request_id uuid not null references public.friend_requests(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (request_id, viewer_id)
);
alter table public.friend_request_views enable row level security;
drop policy if exists "Members read their friend request view markers" on public.friend_request_views;
create policy "Members read their friend request view markers" on public.friend_request_views
  for select to authenticated using (viewer_id = (select auth.uid()));
drop policy if exists "Members mark incoming friend requests viewed" on public.friend_request_views;
create policy "Members mark incoming friend requests viewed" on public.friend_request_views
  for insert to authenticated with check (
    viewer_id = (select auth.uid())
    and exists (select 1 from public.friend_requests fr
      where fr.id = request_id and fr.recipient_id = (select auth.uid()) and fr.status = 'pending')
  );
grant select, insert on public.friend_request_views to authenticated;

create or replace function public.get_unseen_waves_reel_count()
returns bigint
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*)::bigint
  from public.reels r
  where r.owner_id <> (select auth.uid())
    and not exists (
      select 1 from public.reel_views rv
      where rv.reel_id = r.id and rv.viewer_id = (select auth.uid())
    );
$$;
revoke all on function public.get_unseen_waves_reel_count() from public, anon;
grant execute on function public.get_unseen_waves_reel_count() to authenticated;

-- One vote per member per poll. A later vote replaces the earlier answer.
create table if not exists public.message_poll_votes (
  message_id uuid not null references public.messages(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  option_index integer not null check (option_index >= 0),
  created_at timestamptz not null default now(),
  primary key (message_id, voter_id)
);
create index if not exists message_poll_votes_message_idx on public.message_poll_votes(message_id);
alter table public.message_poll_votes enable row level security;
drop policy if exists "Conversation members read poll votes" on public.message_poll_votes;
create policy "Conversation members read poll votes" on public.message_poll_votes
  for select to authenticated using (
    exists (select 1 from public.messages m
      where m.id = message_id and private.is_waves_conversation_member(m.conversation_id, (select auth.uid())))
  );
drop policy if exists "Members vote in conversation polls" on public.message_poll_votes;
create policy "Members vote in conversation polls" on public.message_poll_votes
  for insert to authenticated with check (
    voter_id = (select auth.uid())
    and exists (select 1 from public.messages m
      where m.id = message_id and m.message_type = 'poll'
        and private.is_waves_conversation_member(m.conversation_id, (select auth.uid())))
  );
drop policy if exists "Members change their poll vote" on public.message_poll_votes;
create policy "Members change their poll vote" on public.message_poll_votes
  for update to authenticated using (voter_id = (select auth.uid()))
  with check (voter_id = (select auth.uid()));
grant select, insert, update on public.message_poll_votes to authenticated;

-- Call sessions are created/updated only by the authenticated Edge Function
-- using a server secret. Clients can read sessions only when they are caller
-- or callee. LiveKit credentials and access tokens never live in the browser DB.
create table if not exists public.call_sessions (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  caller_id uuid not null references public.profiles(id) on delete cascade,
  callee_id uuid not null references public.profiles(id) on delete cascade,
  room_name text not null unique,
  call_type text not null check (call_type in ('audio','video')),
  status text not null default 'ringing' check (status in ('ringing','accepted','declined','ended','missed')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  ended_at timestamptz,
  constraint call_sessions_not_self check (caller_id <> callee_id)
);
create index if not exists call_sessions_callee_status_idx on public.call_sessions(callee_id, status, created_at desc);
create index if not exists call_sessions_conversation_idx on public.call_sessions(conversation_id, created_at desc);
alter table public.call_sessions enable row level security;
drop policy if exists "Participants read their call sessions" on public.call_sessions;
create policy "Participants read their call sessions" on public.call_sessions
  for select to authenticated using (
    (caller_id = (select auth.uid()) or callee_id = (select auth.uid()))
    and private.is_waves_conversation_member(conversation_id, (select auth.uid()))
  );
grant select on public.call_sessions to authenticated;

-- Private Presence topics are per member: waves-presence:<profile UUID>.
-- Only that member can publish their own presence. Only accepted friends can
-- subscribe to it; a member can always subscribe to their own topic.
drop policy if exists "Waves friends read presence" on realtime.messages;
create policy "Waves friends read presence" on realtime.messages
  for select to authenticated using (
    extension = 'presence'
    and split_part((select realtime.topic()), ':', 1) = 'waves-presence'
    and case
      when split_part((select realtime.topic()), ':', 2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then exists (
        select 1 from public.profiles target
        where target.id = split_part((select realtime.topic()), ':', 2)::uuid
          and (
            target.id = (select auth.uid())
            or (target.show_active_status = true and private.are_waves_friends(target.id, (select auth.uid())))
          )
      )
      else false
    end
  );
drop policy if exists "Waves members publish their own presence" on realtime.messages;
create policy "Waves members publish their own presence" on realtime.messages
  for insert to authenticated with check (
    extension = 'presence'
    and split_part((select realtime.topic()), ':', 1) = 'waves-presence'
    and case
      when split_part((select realtime.topic()), ':', 2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then split_part((select realtime.topic()), ':', 2)::uuid = (select auth.uid())
        and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.show_active_status = true)
      else false
    end
  );

-- Add documents and office file types to the existing private Waves media bucket.
update storage.buckets
set allowed_mime_types = array[
  'image/jpeg','image/png','image/webp','image/gif',
  'video/mp4','video/webm','video/quicktime',
  'audio/mpeg','audio/mp4','audio/aac','audio/ogg','audio/webm',
  'application/pdf','application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain','text/csv','application/zip'
]
where id = 'waves-media';

-- Republish tables used for live badge, poll, call-invite and message updates.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='reel_views') then
      alter publication supabase_realtime add table public.reel_views;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='message_poll_votes') then
      alter publication supabase_realtime add table public.message_poll_votes;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='call_sessions') then
      alter publication supabase_realtime add table public.call_sessions;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='friend_request_views') then
      alter publication supabase_realtime add table public.friend_request_views;
    end if;
  end if;
end $$;

-- Extend the existing Auth trigger to save the country selected during signup.
create or replace function public.handle_new_waves_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  user_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  first_name_value text := coalesce(user_meta ->> 'first_name', '');
  last_name_value text := coalesce(user_meta ->> 'last_name', '');
  full_name_value text := coalesce(nullif(user_meta ->> 'full_name', ''), trim(first_name_value || ' ' || last_name_value));
  dob_value date;
  terms_value timestamptz;
  verified_phone text;
  country_code_value text;
  country_name_value text;
begin
  dob_value := nullif(user_meta ->> 'date_of_birth', '')::date;
  terms_value := nullif(user_meta ->> 'terms_accepted_at', '')::timestamptz;
  verified_phone := case when new.phone_confirmed_at is not null then new.phone else null end;
  country_code_value := nullif(upper(trim(coalesce(user_meta ->> 'country_code', ''))), '');
  country_name_value := nullif(trim(coalesce(user_meta ->> 'country_name', '')), '');

  if dob_value is null or terms_value is null then
    raise exception 'Date of birth and terms acceptance are required to create a Waves account.';
  end if;

  insert into public.profiles (id, first_name, last_name, display_name, country_code, country_name)
  values (new.id, first_name_value, last_name_value, full_name_value, country_code_value, country_name_value)
  on conflict (id) do update set
    first_name = excluded.first_name,
    last_name = excluded.last_name,
    display_name = excluded.display_name,
    country_code = coalesce(excluded.country_code, public.profiles.country_code),
    country_name = coalesce(excluded.country_name, public.profiles.country_name),
    updated_at = now();

  insert into public.account_details (
    user_id, phone_e164, contact_phone, date_of_birth, gender, terms_accepted_at
  ) values (
    new.id,
    verified_phone,
    nullif(user_meta ->> 'contact_phone', ''),
    dob_value,
    nullif(user_meta ->> 'gender', ''),
    terms_value
  )
  on conflict (user_id) do update set
    phone_e164 = coalesce(excluded.phone_e164, public.account_details.phone_e164),
    contact_phone = coalesce(excluded.contact_phone, public.account_details.contact_phone),
    date_of_birth = excluded.date_of_birth,
    gender = excluded.gender,
    terms_accepted_at = excluded.terms_accepted_at,
    updated_at = now();

  return new;
end;
$$;

commit;
