-- WAVES AUTH FOUNDATION — TEMPORARY EMAIL/PASSWORD MODE
-- Phone/SMS authentication is intentionally not required yet.
-- Run in Supabase Dashboard > SQL Editor. Safe to re-run for this project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  display_name text not null default '',
  avatar_url text,
  bio text not null default '',
  city text not null default '',
  interests text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.account_details (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- phone_e164 is reserved for a phone number verified by Supabase Auth.
  -- It stays NULL until SMS verification is configured and completed.
  phone_e164 text unique,
  -- User-entered contact number is NOT verified and is not used as an identity.
  contact_phone text,
  date_of_birth date not null,
  gender text,
  terms_accepted_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- If the original phone-first Phase 1 SQL was already run, relax the phone column
-- and add the optional unverified contact field without deleting existing data.
alter table public.account_details alter column phone_e164 drop not null;
alter table public.account_details add column if not exists contact_phone text;

alter table public.profiles enable row level security;
alter table public.account_details enable row level security;

drop policy if exists "Waves members can view public profiles" on public.profiles;
create policy "Waves members can view public profiles"
  on public.profiles for select to authenticated using (true);

drop policy if exists "Members can create own profile" on public.profiles;
create policy "Members can create own profile"
  on public.profiles for insert to authenticated with check (auth.uid() = id);

drop policy if exists "Members can update own profile" on public.profiles;
create policy "Members can update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Members can read own account details" on public.account_details;
create policy "Members can read own account details"
  on public.account_details for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Members can update own account details" on public.account_details;
create policy "Members can update own account details"
  on public.account_details for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update on public.profiles to authenticated;
grant select on public.account_details to authenticated;
grant update (date_of_birth, gender, updated_at) on public.account_details to authenticated;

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
begin
  dob_value := nullif(user_meta ->> 'date_of_birth', '')::date;
  terms_value := nullif(user_meta ->> 'terms_accepted_at', '')::timestamptz;
  verified_phone := case when new.phone_confirmed_at is not null then new.phone else null end;

  -- Create exactly one public profile and private details row for every Auth user,
  -- whether the account was registered with email or (later) verified phone.
  if dob_value is null or terms_value is null then
    raise exception 'Date of birth and terms acceptance are required to create a Waves account.';
  end if;

  insert into public.profiles (id, first_name, last_name, display_name)
  values (new.id, first_name_value, last_name_value, full_name_value)
  on conflict (id) do update set
    first_name = excluded.first_name,
    last_name = excluded.last_name,
    display_name = excluded.display_name,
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
    phone_e164 = coalesce(excluded.phone_e164, account_details.phone_e164),
    contact_phone = coalesce(excluded.contact_phone, account_details.contact_phone),
    date_of_birth = excluded.date_of_birth,
    gender = excluded.gender,
    terms_accepted_at = excluded.terms_accepted_at,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_waves_auth_user_created on auth.users;
create trigger on_waves_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_waves_user();

drop trigger if exists on_waves_auth_phone_updated on auth.users;
create trigger on_waves_auth_phone_updated
  after update of phone, phone_confirmed_at on auth.users
  for each row
  when (old.phone is distinct from new.phone or old.phone_confirmed_at is distinct from new.phone_confirmed_at)
  execute procedure public.handle_new_waves_user();

-- Avatar bucket. Each signed-in member can upload only into their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can view Waves avatars" on storage.objects;
create policy "Anyone can view Waves avatars" on storage.objects for select using (bucket_id = 'avatars');

drop policy if exists "Members upload their own Waves avatar" on storage.objects;
create policy "Members upload their own Waves avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Members update their own Waves avatar" on storage.objects;
create policy "Members update their own Waves avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Members delete their own Waves avatar" on storage.objects;
create policy "Members delete their own Waves avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
