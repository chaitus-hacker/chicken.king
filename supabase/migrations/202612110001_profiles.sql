-- Step 1: identities and roles. Run this in the Supabase SQL editor.
create type public.user_role as enum ('customer', 'worker', 'owner');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'customer',
  full_name text not null default '',
  mobile text unique,
  email text,
  is_active boolean not null default true,
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

alter table public.profiles enable row level security;

-- A customer cannot choose a privileged role: only app_metadata, which is set
-- by the server-side Admin API, can create a worker/owner profile.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name, mobile, email, terms_accepted_at)
  values (
    new.id,
    coalesce((new.raw_app_meta_data ->> 'role')::public.user_role, 'customer'),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'mobile',
    new.email,
    case when (new.raw_user_meta_data ->> 'terms_accepted') = 'true' then now() end
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.current_user_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create policy "profiles: own profile read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles: own safe fields update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and role = public.current_user_role());
create policy "profiles: owner reads all" on public.profiles for select to authenticated using (public.current_user_role() = 'owner');

-- Add the first owner after creating their email/password Auth account in Supabase:
-- update public.profiles set role = 'owner' where email = 'YOUR_OWNER_EMAIL';
