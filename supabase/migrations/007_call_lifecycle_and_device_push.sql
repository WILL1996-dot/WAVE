-- Waves migration 007
-- Adds mobile push-token storage and server-side missed-call expiry.
-- This migration does NOT delete or rewrite existing posts, messages, friends, or calls.

begin;

-- Ensure call lifecycle timestamps exist for projects whose earlier migration
-- created call_sessions without both fields.
alter table public.call_sessions
  add column if not exists answered_at timestamptz,
  add column if not exists ended_at timestamptz;

create index if not exists call_sessions_ringing_created_idx
  on public.call_sessions (created_at)
  where status = 'ringing';

create index if not exists call_sessions_caller_history_idx
  on public.call_sessions (caller_id, created_at desc);

create index if not exists call_sessions_callee_history_idx
  on public.call_sessions (callee_id, created_at desc);

-- Native device tokens are private to their owner; Edge Functions use
-- service_role to send call notifications through Firebase Cloud Messaging.
create table if not exists public.device_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique,
  platform text not null check (platform in ('android', 'ios')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists device_push_tokens_user_idx
  on public.device_push_tokens (user_id, updated_at desc);

alter table public.device_push_tokens enable row level security;

drop policy if exists "Members can read their own device tokens" on public.device_push_tokens;
create policy "Members can read their own device tokens"
  on public.device_push_tokens for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Members can register their own device tokens" on public.device_push_tokens;
create policy "Members can register their own device tokens"
  on public.device_push_tokens for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Members can update their own device tokens" on public.device_push_tokens;
create policy "Members can update their own device tokens"
  on public.device_push_tokens for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Members can remove their own device tokens" on public.device_push_tokens;
create policy "Members can remove their own device tokens"
  on public.device_push_tokens for delete
  to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on table public.device_push_tokens to authenticated;
grant all on table public.device_push_tokens to service_role;
grant select, insert, update on table public.call_sessions to service_role;
grant select on table public.call_sessions to authenticated;
grant insert on table public.notifications to service_role;

-- Authenticated RPCs safely bind a device's FCM token to the currently signed-in
-- member. A token can move to a new account on the same device after logout/login.
create or replace function public.waves_register_device_push_token(p_token text, p_platform text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to register a device.';
  end if;
  if coalesce(trim(p_token), '') = '' then
    raise exception 'Push token is required.';
  end if;
  if p_platform not in ('android', 'ios') then
    raise exception 'Unsupported device platform.';
  end if;

  insert into public.device_push_tokens (user_id, token, platform, updated_at)
  values (auth.uid(), p_token, p_platform, now())
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        updated_at = now();
end;
$$;

create or replace function public.waves_remove_device_push_token(p_token text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to remove a device.';
  end if;
  delete from public.device_push_tokens
   where token = p_token and user_id = auth.uid();
end;
$$;

revoke all on function public.waves_register_device_push_token(text, text) from public, anon;
revoke all on function public.waves_remove_device_push_token(text) from public, anon;
grant execute on function public.waves_register_device_push_token(text, text) to authenticated;
grant execute on function public.waves_remove_device_push_token(text) to authenticated;

-- Server-side fallback: record unanswered ringing calls as missed even when
-- the caller's browser/app was closed before its client-side timer fired.
create or replace function public.waves_expire_missed_calls()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_call record;
  v_count integer := 0;
  v_now timestamptz := now();
begin
  for v_call in
    select id, caller_id, callee_id
    from public.call_sessions
    where status = 'ringing'
      and created_at <= v_now - interval '45 seconds'
    for update skip locked
  loop
    update public.call_sessions
       set status = 'missed', ended_at = v_now
     where id = v_call.id and status = 'ringing';

    if found then
      insert into public.notifications
        (recipient_id, actor_id, kind, entity_type, entity_id, message)
      values
        (v_call.caller_id, v_call.callee_id, 'missed_call', 'call_session', v_call.id, 'Your call was not answered'),
        (v_call.callee_id, v_call.caller_id, 'missed_call', 'call_session', v_call.id, 'You missed a Waves call');
      v_count := v_count + 1;
    end if;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.waves_expire_missed_calls() from public, anon, authenticated;
grant execute on function public.waves_expire_missed_calls() to service_role;

-- If pg_cron is already enabled in this Supabase project, schedule automatic
-- expiry every minute. If it is not enabled, the app's 45-second timer still
-- works while the caller's app is open; enable pg_cron separately for the
-- server-side fallback.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'waves-expire-missed-calls') then
      perform cron.schedule(
        'waves-expire-missed-calls',
        '* * * * *',
        'select public.waves_expire_missed_calls();'
      );
    end if;
  end if;
exception when undefined_table or invalid_schema_name then
  raise notice 'pg_cron is not available; missed-call expiry will use the app timer until pg_cron is enabled.';
end;
$$;

commit;

-- Verification
select
  to_regclass('public.call_sessions') as call_sessions_table,
  to_regclass('public.device_push_tokens') as device_push_tokens_table,
  has_table_privilege('service_role', 'public.call_sessions', 'SELECT') as service_role_can_read_calls,
  has_table_privilege('service_role', 'public.call_sessions', 'UPDATE') as service_role_can_update_calls,
  has_table_privilege('service_role', 'public.device_push_tokens', 'SELECT') as service_role_can_read_device_tokens;
