# Browser Song Replies: review and staging

This is a review branch, not a preview OTA or a production deployment. Existing post-ID share links stay unchanged. Browser links come from the post-detail Share button or Post options, for your own non-collection posts. The optional in-app controls stay hidden unless `EXPO_PUBLIC_OVRLEE_WEB_SHARE_ORIGIN` is configured.

## What to test
1. In a staging iOS build, open your own song post or prompt and choose **Share browser link**. Open it in Safari without signing into OVRLEE. The excerpt should show the post text and track, not profile data, media, or private activity.
2. From another test account, post a Song Reply. The browser should not show it yet. Use **Web sharing → Allow in browsers** on your own reply, then refresh the browser. Choose **Hide from browsers** and refresh again. Try a track with no preview and an alternate recording; sharing should not auto-match or play either.
3. **Reply with a song** hands off to the installed app's existing composer. The signed-out browser is read-only. Do not show a fake browser composer or require installation just to read.
4. Revoke the old browser link in Post options → Browser sharing. Verify the old URL no longer works, even after creating a fresh one. Verify standard in-app link behavior remains unchanged.
5. Repeat on a second iPhone, with the app both absent and installed, using Spotify/Apple Music links. Invite no testers until a real installer and staging share URL work.

## Staging setup (do not auto-deploy)
- Apply the migration only to an approved staging database. Deploy the existing post-link function update to staging and retain its previous public-read function configuration. Confirm the consented-token route responds with JSON, and legacy links never reveal conversation content.
- Bundle `web/song-reply-share/worker.ts` for Cloudflare Workers and configure its `OVRLEE_SHARE_API` binding to the staging HTTPS post-link function. The Worker is the renderer: Supabase shared project domains do not serve function HTML as HTML. Configure only the staging `/s/*` route and do not cache it. No service keys in the Worker or app.
- Point the staging Expo environment's `EXPO_PUBLIC_OVRLEE_WEB_SHARE_ORIGIN` at that origin. Then complete the device test. Do not enable the app switch before the database, API and Worker are ready.
- Spot-check expiry, per-author approval, account/post deletion, block behavior between authors, and the no-preview case. Shared links can be forwarded and already seen content cannot be recalled; revocation only affects future loads. No audio clips, provider artwork or third-party tracking are included.
