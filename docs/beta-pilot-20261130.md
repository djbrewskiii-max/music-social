# OVRLEE: private beta pilot and acceptance gates
Date: 2026-11-30. Scope: a 10–20-person, 18+ **private** music-first pilot. Not public App Store approval.

## Goal
Does a member discover music, contribute an authentic music post or Song Reply, connect with a person, and voluntarily come back? No manufactured replies, fake accounts, fake listening claims, follower spam or forced engagement.

## Release sequence
1. First verify current `claude-build` OTA update status in Expo; avoid changing native dependencies without an EAS rebuild.
2. Ship the small in-app **Send beta feedback** shortcut and privacy-minimal daily-active signal only after PR quality gates.
3. Test two real iPhones (one Apple Music, one Spotify) in Light/Dark/System. These device scenarios **cannot be certified by CI**.
4. Send invitations only to friends who actually opt in, using a working TestFlight / preview binary install link. An OTA update URL is **not** an installer.
5. Invite 5 close testers first. After resolving P0/P1 issues, expand to 10–20. Make sure nontechnical music lovers are represented.
6. Publish **one genuine @ovrlee question manually** to the regular Home feed if moderation coverage is present. Then review real replies/reports before another; don't enable the automatic Aux/Daily Drop scheduler.

## Privacy disclosure to testers
This private beta collects the UTC **day** that a completed, signed-in account opens OVRLEE (at most one row per day), so we can calculate aggregate day-seven return. The tracking feature does not capture playback, artist selections, photos, conversations, location, advertising IDs or device identifiers. Activity records are restricted to internal aggregate analysis and are deleted when the associated account is deleted. Members can ask support@ovrlee.com questions about this measurement. Include this disclosure in the invitation and the product privacy notice before expanding the cohort.

## Tester mix (target 12; cap 20)
- 4 Apple Music users, 4 Spotify users, 4 who don't already know the product.
- At least 3 low-tech testers; 3 who use Light mode; 3 Dark; 2 System.
- At least two different cities or social circles; confirm people are 18+.
- Avoid recruiting only friends who are trying to please the founder.
No contacts, addresses, invitations, or install links are invented here; **no invitations have been sent**.

## Invite message (copyable draft, send to an agreed tester)
> Hey! I'm building OVRLEE, a social app where people connect through the music they're into. I'm running a small private iPhone beta and would love your feedback. Would you be open to spending about 15–20 minutes trying it, then checking it a couple more times over the next week? I want the confusing or broken parts as much as the good ones. You don't need to share private listening history. I'll send the install instructions if you're interested.

## First-session script (15–20 minutes)
Each tester marks Pass / Issue / Couldn't try. Capture app version, iPhone model, iOS version, music service, appearance mode, and severity—but **not passwords, phone numbers, private DMs or precise location**.

| # | Action | Expected result |
|---|---|---|
| 1 | Fresh signup, select five artists, finish Core Four/In Rotation | One completed identity; no ghost account or wrong profile flash |
| 2 | Switch Light / Dark / System, including city picker and search fields | Legible text, themed controls, no floating or invisible labels |
| 3 | Connect Apple Music OR use Spotify's supported public-showcase flow | Clear provider-specific behavior, no invented listening signals |
| 4 | Publish a music post with a song and a note | Appears on Home, profile and opened post with matching layout |
| 5 | Publish a static Collection (songs + optional photos/captions) | Existing layouts work; no broken silent Watch button |
| 6 | Reply to another post using Reply with a Song | Reply visible in thread and notification navigates correctly |
| 7 | Follow, open a profile, save/like a post | Saved private, likes public; no other user profile flash |
| 8 | Explore Nearby and Radar concert event discussions | No unsupported claims about proximity or live playback |
| 9 | Send a normal DM/group message with a consenting tester | Correct conversation, message ordering, push/mute controls |
| 10 | Report or block from test accounts; send beta feedback | No loss of privacy; report has correct moderation handling |
| 11 | Close and reopen app; return two separate days | Login persists; daily activity only counts once per UTC day |

**Account deletion:** verify only on a deliberately created throwaway account with tester consent. Never delete a real tester's account as part of QA.

## Triage and go/no-go
- **P0 stop**: account/data exposure, cross-account profile flash with sensitive data, inability to log in, destructive wrong-account action, serious reporting/blocking bypass.
- **P1 fix before expansion**: incomplete onboarding, crash, missing content, unusable appearance mode, broken Song Reply, broken post detail parity, failure to save/publish.
- **P2 batch after feedback**: minor spacing, extra helper copy, optional transitions, cosmetic issues.
- Minimum for expanding beyond 5: 0 open P0/P1, 2 completed end-to-end iOS checks across music services, feedback path works, moderation inbox checked, tester installs confirmed.
- After expansion: look at first post, first Song Reply, D7 return **descriptively**. With 10–20 people, do not claim statistical significance. Stop adding features until recurring pain points are fixed.

## Moderator/operator workflow
- During active pilot review public.post_reports and public.message_reports daily.
- Respond to safety reports in a timely manner. Zero reports is not proof of safety.
- Consider existing Security Advisor warnings about exposed SECURITY DEFINER RPCs (review one by one; do not revoke calls blindly).
- Do **not** activate automated official question publication or send mass push notifications.

## Editorial questions: regular @ovrlee posts, no Aux tab
Candidate prompts from the existing first-party original template library:
1. Which song deserves a second chance from everyone who skipped it?
2. What's a song that makes you nostalgic for a time you never lived?
3. What song sounds completely different after you've lived a little?
4. Which album art perfectly captures how the music feels?
5. What's one song you need everyone on OVRLEE to hear this week?

Cadence: at most 2–3 per week **after** tester acceptance. Start with a single manual official question, read its replies, and never simulate participants or inflate likes. Reposts, collaborative responses, and music-first conversations are the actual success criterion.

## Live editorial seed — completed November 30, 2026
A single genuine music question was manually published from the verified `@ovrlee` account to the ordinary Home feed:

> What song sounds completely different after you've lived a little?

Verified as one `post_kind='aux_prompt'` row. Automatic prompt publication remains disabled. Do not seed a second question until the first has received an honest review of replies, reports, and the member-post balance.

## Feedback loop
Members tap Settings → **Send beta feedback** to email support@ovrlee.com with a concise bug description. Ask what they expected and what happened. Each issue becomes a reproducible QA case, assigned P0/P1/P2. Close only when checked on device, in both appearance modes when relevant.
