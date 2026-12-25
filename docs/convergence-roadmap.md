# OVRLEE — Convergence development roadmap
Decision draft | 2026-12-24
## Product thesis
A living musical self-portrait: authorized artist imagery collides and bleeds into a cohesive environment, shaped by listening and personal choice. Stable social navigation; no genre presets or inferred mental states. The approved concept is a visual benchmark, not shipped functionality.
## Delivery plan (targets, not commitments)
| Gate | Target | Deliverables | Exit criteria |
|---|---|---|---|
| 0 | Dec 24–Jan 3 | Recover TypeScript diagnostics, resolve regressions, verify EAS/Apple credentials, isolate staging data, rights review | Green CI; install pathway verified; approved demo assets |
| 1 | Jan 4–17 | Native World preview, deterministic plan, offline authorized fixtures, accessible overlay, founder install | Signed iPhone build; five materially distinct compositions; source provenance and safe fallback |
| 2 | Jan 18–Feb 7 | Listening ingestion where permitted, consent, rotation weighting, segmentation/masking renderer, save/pin/rebuild, cache/versioning | Real authorized inputs; reproducible output; deletion/opt-out; no unapproved assets processed |
| 3 | Feb 8–21 | Home, Discover, composer, collections, eras, replies, follows, inbox, Nearby/Radar regression | Full two-user journey; invite-only alpha; no critical crashes/data leaks |
| 4 | Feb 22–Mar 14 | Beta hardening, moderation/report/block, privacy/account deletion, accessibility, latency/cost instrumentation, testing | External TestFlight approval; 25–50 invited users; release gates met |
| 5 | Mar 15–Apr 4 | Iterate on beta, store metadata, support and operational readiness, public launch decision | Review approval, rights clearance, retention evidence and rollback plan |
## Priorities
P0: release pipeline, rights/provenance gate, native World and reliable identity/social flows. P1: personal controls, eras/collections, discovery, shareable artifacts with permission. P2: artist worlds, paid experiences, commerce, broader rollout; defer until core is proven.
## Engine architecture
Authorized visual inputs + consented permitted listening signals -> normalized source records and rights gate -> recency/frequency weights and pins -> composition plan -> masks/layers/renderer -> versioned World artifact -> interaction map to original records. Store lineage and expiration; remove affected artifacts on revocation. Never infer emotional state. Catalogue art stays in its permitted original display context; never feed Spotify content into AI tools or blend it without independent permission and applicable terms review.
## Release gates
Proposed targets: 5 distinct demo rotations, 10 device/session smoke tests, zero P0 defects, 99% crash-free beta sessions (interpret small samples carefully), median cached World load under 2s, 100% provenance/permission coverage, successful report/block/delete flows, no cross-account private-data access. Monitor activation, first World completion, repeat visits, saves/shares, D7 retention; initial targets are hypotheses not forecasts.
## iPhone distribution
Existing EAS preview is internal/ad hoc; register device and configure signing if using this route. Prefer App Store Connect internal TestFlight with a signed production-profile build and an internal tester invitation. From validated checkout: `npx eas-cli build --platform ios --profile production --auto-submit` (authenticated project owner, configured Apple signing, App Store Connect and env required). Do not expose credentials, merge unvalidated work or ship unapproved art. External testing may require beta review. Founder preview may use approved demo fixtures before personal music integration.
## Working cadence
Weekly founder design review on real iPhone; each increment gets a scoped PR, CI checks, screenshots and acceptance criteria. Separate staging from production. No deployment without release gates. Product owner decides art direction and scope; engineering implements and validates; rights review and Apple access require accountable owners.
