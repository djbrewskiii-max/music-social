-- INTERNAL / ADMIN-ONLY OVRLEE beta readout.
-- Do not expose these queries through a client or SECURITY DEFINER API.
-- Use aggregated outputs; do not export member-specific activity records.
-- This intentionally distinguishes account creation, completed onboarding,
-- publishing music, Song Replies, and exact day-7 retention.
--
-- 1. Current funnel (cumulative, descriptive).
select
  (select count(*) from auth.users) as total_registered,
  (select count(*) from public.profiles where onboarding_complete = true) as completed_profiles,
  (select count(distinct user_id) from public.posts
    where post_kind = 'music' and (
      nullif(btrim(coalesce(song_title, '')), '') is not null
      or jsonb_array_length(
        case when jsonb_typeof(music_items)='array' then music_items else '[]'::jsonb end
      ) > 0
    )) as members_who_made_music_post,
  (select count(distinct user_id) from public.post_replies
    where nullif(btrim(coalesce(song_title, '')), '') is not null) as members_who_sent_song_reply,
  (select count(distinct user_id) from public.beta_active_days
    where active_day >= ((now() at time zone 'UTC')::date - 6)) as active_members_last_7_utc_days;

-- 2. Exact signup-day-7 retention. Only complete cohorts created after the
-- retention instrumentation begins. Do not infer D7 for existing members.
with eligible_cohort as (
  select u.id, (u.created_at at time zone 'UTC')::date as signup_day
  from auth.users u
  where u.created_at >= timestamptz '2026-12-01 00:00:00+00'
    and (u.created_at at time zone 'UTC')::date <= ((now() at time zone 'UTC')::date - 7)
)
select
  count(*) as eligible_accounts,
  count(*) filter (where b.user_id is not null) as returned_on_exact_day_7,
  round(100.0 * count(*) filter (where b.user_id is not null) / nullif(count(*), 0), 1) as d7_percent
from eligible_cohort c
left join public.beta_active_days b
  on b.user_id = c.id and b.active_day = c.signup_day + 7;

-- 3. Official question performance (actual music replies, not likes/bots).
select
  p.created_at::date as posted_date,
  p.body as question,
  count(r.id) as replies,
  count(r.id) filter (where nullif(btrim(coalesce(r.song_title, '')), '') is not null) as song_replies,
  count(distinct r.user_id) as unique_participants
from public.posts p
join public.profiles pr on pr.user_id = p.user_id
left join public.post_replies r on r.post_id = p.id
where lower(pr.username) = 'ovrlee'
  and p.post_kind in ('aux_prompt','daily_drop')
group by p.id, p.created_at, p.body
order by p.created_at desc
limit 20;

-- 4. Moderation queue counts. Check actual reports in restricted moderation
-- tooling, never in a public/app-accessible analytics screen.
select
 (select count(*) from public.post_reports where status = 'pending') as pending_post_reports,
 (select count(*) from public.message_reports where status = 'pending') as pending_message_reports;
