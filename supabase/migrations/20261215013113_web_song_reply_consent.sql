-- Browser previews are separate from existing in-app links. Consent is per
-- author and off by default. Revocation/deletion is observed on the next GET.
create table public.web_post_shares (
  post_id uuid primary key references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  expires_at timestamptz not null default (now() + interval '7 days')
);
create table public.web_song_reply_permissions (
  reply_id uuid primary key references public.post_replies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade
);
create index web_post_shares_user_idx on public.web_post_shares(user_id);
create index web_song_reply_permissions_user_idx on public.web_song_reply_permissions(user_id);

alter table public.web_post_shares enable row level security;
alter table public.web_song_reply_permissions enable row level security;
revoke all on public.web_post_shares, public.web_song_reply_permissions from public, anon, authenticated;
grant select, delete on public.web_post_shares, public.web_song_reply_permissions to authenticated;
grant insert (post_id, user_id) on public.web_post_shares to authenticated;
grant insert (reply_id, user_id) on public.web_song_reply_permissions to authenticated;
grant select on public.web_post_shares, public.web_song_reply_permissions to service_role;

create policy web_post_shares_owner_read on public.web_post_shares for select to authenticated
  using ((select auth.uid()) = user_id);
create policy web_post_shares_owner_revoke on public.web_post_shares for delete to authenticated
  using ((select auth.uid()) = user_id);
create policy web_post_shares_author_enable on public.web_post_shares for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (
    select 1 from public.posts p
    where p.id = post_id and p.user_id = (select auth.uid())
      and p.collection is null
  ));

create policy web_reply_permissions_owner_read on public.web_song_reply_permissions for select to authenticated
  using ((select auth.uid()) = user_id);
create policy web_reply_permissions_owner_revoke on public.web_song_reply_permissions for delete to authenticated
  using ((select auth.uid()) = user_id);
create policy web_reply_permissions_author_enable on public.web_song_reply_permissions for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (
    select 1 from public.post_replies r
    where r.id = reply_id and r.user_id = (select auth.uid())
      and nullif(btrim(r.song_title), '') is not null
      and nullif(btrim(r.song_artist), '') is not null
  ));

-- One database snapshot per read. No anon RPC execution and no definer.
create function public.read_web_song_exchange(share_token uuid)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select jsonb_build_object(
    'postId', p.id,
    'post', jsonb_build_object(
      'note', left(p.body, 600),
      'title', coalesce(nullif(p.music_items::jsonb->0->>'song', ''), p.song_title),
      'artist', coalesce(nullif(p.music_items::jsonb->0->>'artist', ''), p.artist_name),
      'url', p.music_items::jsonb->0->>'sourceUrl',
      'appleId', coalesce(p.music_items::jsonb->0->>'id', p.apple_music_id::text),
      'kind', p.music_items::jsonb->0->>'kind'
    ),
    'replies', coalesce((
      select jsonb_agg(r.entry order by r.created_at, r.id)
      from (
        select r.id, r.created_at, jsonb_build_object(
          'note', left(nullif(r.body, '♫'), 600), 'title', r.song_title,
          'artist', r.song_artist, 'url', r.song_source_url, 'appleId', r.song_catalog_id
        ) as entry
        from public.post_replies r
        join public.web_song_reply_permissions permit on permit.reply_id = r.id and permit.user_id = r.user_id
        where r.post_id = p.id
          and nullif(btrim(r.song_title), '') is not null
          and nullif(btrim(r.song_artist), '') is not null
          and not exists (
            select 1 from public.user_blocks b
            where (b.blocker_id = p.user_id and b.blocked_id = r.user_id)
               or (b.blocker_id = r.user_id and b.blocked_id = p.user_id)
          )
        order by r.created_at, r.id limit 12
      ) r
    ), '[]'::jsonb)
  )
  from public.web_post_shares s
  join public.posts p on p.id = s.post_id and p.user_id = s.user_id
  where s.token = share_token and s.expires_at > now() and p.collection is null;
$$;
revoke all on function public.read_web_song_exchange(uuid) from public, anon, authenticated;
grant execute on function public.read_web_song_exchange(uuid) to service_role;
