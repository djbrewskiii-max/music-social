-- OVRLEE beta retention signal: one day per signed-in, fully onboarded account.
-- No music taste, private conversations, IP address, device identifiers or locations.
-- User deletion cascades to these rows. App never reads other members' activity.
create table if not exists public.beta_active_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  active_day date not null default ((now() at time zone 'UTC')::date),
  created_at timestamptz not null default now(),
  primary key (user_id, active_day)
);
comment on table public.beta_active_days is
  'Privacy-minimal beta activity day for aggregate seven-day retention. No user-facing listing.';
alter table public.beta_active_days enable row level security;
revoke all on table public.beta_active_days from public, anon, authenticated;
grant insert on table public.beta_active_days to authenticated;
grant select, insert, update, delete on table public.beta_active_days to service_role;
drop policy if exists "Member records only own current UTC activity day" on public.beta_active_days;
create policy "Member records only own current UTC activity day"
  on public.beta_active_days
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and active_day = ((now() at time zone 'UTC')::date)
  );
-- Deliberately no client SELECT, UPDATE or DELETE policy. Only privileged,
-- internal aggregate SQL may read, and profile/account deletion removes rows.
