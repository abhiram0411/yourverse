# YourVerse project handoff

## Active release · Supermemory and Chip · 1 January 2027

[YourVerse](https://yourverse-workspace.pages.dev/) serves [bc4fbacc](https://github.com/abhiram0411/yourverse/commit/bc4fbacc39a2ab26d6c45ca26d971a2c4428e7d4) from `feature/supermemory-companion`. Continue from this branch. Cloudflare Pages confirmed production deployment `3c33f0a7-3720-471a-a9a1-e0db1b0d9698` on the production label `main`. The prior deployment was `e398651d-3508-46b1-88de-656e8bf26565`. The owner approved publishing after checks. The existing private beta and provider settings remain unchanged. No public enrollment, manual indexing, promotion, or new test mail was requested or performed.

Quick Capture now uses Supermemory, including archived records and old /app/inbox bookmarks. Keep the original capture records and private photos in place. Settings is the rightmost mobile tab, with sign-out last on that page. Desktop Settings sits above sign-out in the lower left. Keep the original blue logo and the native scrolling globe zoom. The animated 3D cookie, Chip, uses on-device suggestions, a static fallback and progress derived from saved activity in the profile time zone. The first three daily completions earn ten points each. Silver, gold and diamond unlock on 3, 7 and 21 active days. An optional reserved task tag preserves completion dates. Legacy tasks use the previous update date when available.

The [private feedback panel](https://yourverse-feedback.abhiramdasari-0411.workers.dev/admin) now checks the verified Cloudflare Access identity for the intended audience and owner, with signed assertions supported. The owner login remains separate from the delivery mailbox. Worker version `1f7692ea-7f40-46b1-8a8e-8ab5b09cd327` is active. D1's nullable display_name column was added once. Existing messages remain intact. Follow [feedback operations](ops/feedback/README.md). Do not reapply the migration or expose credentials.

Clean installation, npm audit (zero findings), lint, secret checks, type checks, 55 unit tests, 12 provider checks and the hosted build passed. All 75 browser scenarios passed across the suite and reruns. The initial run passed 71. An outdated test counted the removed module, an interrupted theme transition needed bounded cleanup, and two desktop animation checks timed out under load. The four passed together on an isolated rerun with a 90-second per-test limit. Hosted provider simulations, export, OCR and device storage checks passed. All 78 published asset hashes, 14 workspace paths and the 404 passed. A 390-pixel touch browser using production assets checked the zoom, Chip, medals, chart, navigation, feedback field and native swipes. The Worker source, delivery restrictions, Access redirect and preflight were verified. Owner sign-in after the update, a real named feedback delivery, and physical phones remain unverified.

## Earlier release · monochrome workspace and private feedback · 1 January 2027

[YourVerse](https://yourverse-workspace.pages.dev/) serves [8fe87c38](https://github.com/abhiram0411/yourverse/commit/8fe87c3869f15a8e54d12e78c2940b906001ef22) from `feature/monochrome-dashboard`. Continue from this branch. Cloudflare Pages confirmed production deployment `e398651d-3508-46b1-88de-656e8bf26565` on the production label `main`. The previous deployment was `f8d2c56d-4699-4a76-990c-bb557d563d79`. The owner authorized this update to the existing private beta. Enrollment stays closed. No indexing request, launch or promotion was made.

The landing page keeps Ice and the app uses monochrome. Mobile Settings contains sign-out, browser-only sessions use Close workspace, and touch scrolling uses native gestures. The new dashboard uses saved activity for a daily goal and selectable seven-day charts. Wardrobe renders flat PNG previews without modifying the original photos. [Feedback operations](ops/feedback/README.md) covers the separate Worker, private inbox and email retries. Keep the Cloudflare Access owner separate from the verified delivery mailbox.

The full check passed with 48 unit tests and 74 browser tests. A clean install reported zero npm audit findings. Hosted release checks passed at 390 and 1366 pixels. The provider tests, simulated sign-in flows and browser-only checks passed. All 76 live file hashes matched the release, and 14 workspace paths and the 404 passed. A touch browser using live files at 390 pixels verified the goal, chart, mobile settings, two-way swiping, feedback field and Close workspace. Signed-out admin requests went to Access and the feedback endpoint accepted the site preflight. Cloudflare recorded delivery of one approved test email from the queue. Live form submission, owner sign-in, real provider login and physical phones were not exercised during this release.

## Previous release · email verification · confirmed 29 December 2026

[YourVerse](https://yourverse-workspace.pages.dev/) serves [17fc7e1b](https://github.com/abhiram0411/yourverse/commit/17fc7e1b21f032092397cc0ff8a6aaac46056058) from `feature/email-turnstile`. Cloudflare Pages confirms production deployment `f8d2c56d-4699-4a76-990c-bb557d563d79` (28 December, 16:44 UTC, successful, production label `main`). The GitHub [email verification](https://github.com/abhiram0411/yourverse/actions/runs/52338717489), [full gate](https://github.com/abhiram0411/yourverse/actions/runs/52338717502) and [deployed replacement-key verification](https://github.com/abhiram0411/yourverse/actions/runs/52339806379) workflows all report success. These are existing CI results; no new tests, live sign-in or email delivery were performed in the 29 December resumption check.

The immediately preceding deployment `5e8efc67-b78f-4b3d-8eb3-330ff4e94fe0` used the earlier CAPTCHA configuration. Do not blindly roll back to it: verify that the frontend site key and server-side CAPTCHA secret still correspond before any authorized rollback. Preserve the existing private beta: GitHub, Google and existing-member email sign-in; Apple deferred; no public signup. Email links intentionally use `shouldCreateUser: false`. If an address is not enrolled, use its existing registered identity or obtain explicit owner approval for enrollment; do not disable CAPTCHA or create an account to bypass admission.

Continue from the current production source on `feature/resume-2026-12-29`. The local archive from 27 December is older and must not overwrite it. The owner clarified that the universal development rulebook is a reference, not a new YourVerse backlog. Continue only the agreed remaining launch tasks in order: Google and Bing indexing verification; actual database and storage usage measurement; real-device testing; explicit approval for public launch; promotion and marketing last. On 29 December, Google’s page report showed the homepage indexed as of its 25 December update; both submitted sitemap formats still reported a fetch error. A live test of the new no-account guide showed it was available and eligible for indexing, although the stored index did not yet know it. No new indexing request or sitemap submission was made; reserve the quota for necessary requests. The read-only aggregate database and storage measurement succeeded; measured values were shared privately with the owner. Bing access was restored and its XML sitemap reported Success, seven discovered URLs, zero errors and zero warnings. The live sitemap contains eight public URLs; Bing has not yet reflected the eighth in its sitemap total. Bing URL Inspection separately reported the homepage and the new guide as indexed but unable to be served, with successful fetches and no detected SEO/GEO issues; the homepage live test says it can be indexed, subject to Bing quality checks. No new indexing request was used. Indexing/serving remains provider-dependent; monitor both dashboards and use requests only for necessary changes. Physical-device testing (including background notification delivery) remains outstanding. Keep public registration closed until launch approval. Preserve working design, data, and existing integrations; stop before any production configuration, deployment or registration change without approval.

## Prior release · initial homepage HTML · 28 December 2026

Production commit `ee209784802f95bfc1d5e491dc7a0c83ced8cda6`, deployment `20136ac9-f186-4d07-8f0d-b139f96d1a91`; rollback `4be8b143-9f07-4cc6-95bc-3ec2a5033db9`. Full checks, hosted build and live verification passed. See [public SEO verification](docs/search-analytics-check.md). Existing app and data behavior unchanged.

## Prior release · image description · 28 December 2026

[YourVerse](https://yourverse-workspace.pages.dev/) serves [3186ff4e](https://github.com/abhiram0411/yourverse/commit/3186ff4edf6ebf900b976d7171ebfec4f405317d) from Cloudflare Pages production deployment `4be8b143-9f07-4cc6-95bc-3ec2a5033db9`. Full release gate and hosted build passed. See [search and traffic monitoring](docs/search-analytics-check.md) for public release verification. Promotion remains deferred; storage and enrollment unchanged.

## Prior release · reversed colour palettes · 28 December 2026

[YourVerse](https://yourverse-workspace.pages.dev/) serves [9334710a](https://github.com/abhiram0411/yourverse/commit/9334710ac11a108396a1a4a6e000d9e0a73a60ae) from production Pages deployment `3bbac59f-cdb5-4662-ae2e-9a70fbbefd9c` (previous verified deployment `8bd8f7b5-8f8a-4b1a-9a07-9662438b2870`). Six non-blue palettes exchange the exact deep/pale background and accent roles; Ocean & Ice remains unchanged. Native control scheme and toggle labels follow the visible colors. Stored palette identifiers, sign-in, account Edge Function, storage and enrollment are unchanged. [Full checks](https://github.com/abhiram0411/yourverse/actions/runs/52280187752), [hosted build](https://github.com/abhiram0411/yourverse/actions/runs/52280187763), and [live verification](https://github.com/abhiram0411/yourverse/actions/runs/52281210385) passed. All earlier release entries below are historical. Promotion remains deferred.

## Prior privacy/startup release · 28 December 2026

The active [YourVerse homepage](https://yourverse-workspace.pages.dev/) serves [application commit `19cf48a4`](https://github.com/abhiram0411/yourverse/commit/19cf48a41f2746d701118955fcad1e05747c5df3) in Cloudflare Pages production deployment `8bd8f7b5-8f8a-4b1a-9a07-9662438b2870` (production branch label `main`). Previous good deployment `0e388280-33cb-4d19-b0ae-6c692b004870`. Account Edge Function version 2 has the verified owner-folder cleanup. Registration remains closed and storage unchanged. The full release gate (44 unit, 70 browser tests), hosted simulation, all 74 asset digests and live routes passed. See [current privacy/startup review](docs/privacy-startup-review.md). Promotion remains deferred. Earlier deployment notes below are historical.

## Start here

The active [YourVerse homepage](https://yourverse-workspace.pages.dev/) serves [eb9d85dd](https://github.com/abhiram0411/yourverse/commit/eb9d85ddbbb96ee57926cb7d7d57611f8194352c) from feature/share-seo, Pages deployment 8e5bf067-2d87-473a-b0cb-15c20699b054. The production branch label is main. This release builds on the Cloudflare-confirmed globe and palette version 48c887f6. The last known working deployment before this work was ed8aac10-8286-4f80-80bd-ee957ab192e6. Avoid f1ed19d5-a764-4566-a15f-4b47bc809fe9 because its index.html rewrite redirected workspace URLs to the root.

[Final production checks](https://github.com/abhiram0411/yourverse/actions/runs/52132255010) passed for all 65 file digests and 13 workspace routes, the 404, private headers, social tags and saved Monochrome on 390 px dark and 1366 px light. Lighthouse scored 100 for SEO, accessibility and best practices on both profiles. Lab performance was 70 on mobile and 98 on desktop. These scores do not measure real user traffic. See [verification notes](docs/agent-progress.md) for details.

## Earlier release history

**[YourVerse](https://yourverse-workspace.pages.dev/) · 27 December 2026.** Cloudflare Pages project `yourverse-workspace` serves [application commit `104e7f71`](https://github.com/abhiram0411/yourverse/commit/104e7f71811c4052aa62cdaf5fc3b892051b85a7) from `feature/globe-mist` in deployment `d027c8ef-49c8-47b8-bd1d-0c7a4aee0d11`. Its production branch label is `main`. The local release suite and [live checks](https://github.com/abhiram0411/yourverse/actions/runs/52048884570) passed. [Server commit `d16b21ce`](https://github.com/abhiram0411/yourverse/commit/d16b21ce9f272cae057be59a6a0a8bd2933effc3) moves privileged phone functions into the private schema and limits scheduler history. Public registration is closed. GitHub, Google and email are enabled. Apple remains disabled. The sign-in callback is `https://yourverse-workspace.pages.dev/app`.

The previous deployment on this site was `eff1a2b3-4ef3-4b37-a064-1651a0b10490`. Keep the retired site at HTTP 404. Its retirement files in `ops/retired-origin/` belong only on the retired project. Browser-only records stay with their browser and origin. The active site continues to use the existing Supabase database and private storage.

The sections below are historical. Preserve both storage adapters, the current Supabase project and the closed enrollment setting. Any future production release should use the [active runbook](docs/release.md).

## Pre-release work

**UI-10 · 19 December 2026 · Branch only.** The owner resumed the redesign on `feature/ui-redesign` from `1ce7bcd`. Application commit `d1b1698` and regression commit `62cad4a` add YourVerse, the globe, mobile layout fixes, workout sessions, nutrition and cash-flow charts, a garment viewer, Supermemory and a shopping cart. Preserve the existing installation keys and private beta origin. Inventory is gone from navigation. Legacy records remain exportable. The Collections route still opens Supermemory.

**Release checks remain open.** The isolated lab passed 33 unit cases, 57 non-OCR browser cases and six offline provider cases. It used cached dependencies and a substitute router on Node 26. See [progress](docs/agent-progress.md#ui-10) for limitations. Recheck on Node 24 with the locked packages, OCR and real devices before requesting release approval. No live deployment, origin change, public registration, provider change or production write occurred. The Daylo release below is still the deployment reference.

## Earlier checkpoints

**Earlier release · 17 December 2026.** Cloudflare Pages deployed source commit `4198e09` to the former production site as deployment `d3d02945-dbd2-4c88-be99-4beeb0efda34`. GitHub and existing-member email options rendered. Live browser-only mode opened the workspace and passed Calendar Month, Week and Day checks, narrow layout and the theme toggle. Hosted sign-in was simulated during release testing. The registration check reported closed before deployment. Rollback target is deployment `b52689b9-2086-43dc-8ab9-698045d8d12d`.

**UI-09 · Daylo · 16 December 2026 · Branch only.** Continue from `feature/ui-redesign`. The owner authorized a new name and mark. Daylo now appears in the app, installer, notifications, exports, public pages, accessibility labels and share artwork. The particle knot gathers into a sunrise. Hover individual letters or press the sunrise button. The theme switch stretches as it moves, the ink has finer branches, and page edges rebound with a small spring. See [design](docs/design.md#ui-09--16-december-2026--daylo) and [verification](docs/redesign-verification.md).

**Compatibility and release boundary.** Daylo uses the existing private beta origin. The new name has not been checked for trademark or domain availability. Use the original origin and preserve service names, database schema, storage and cookie keys, notification tags, export format and session channels. They identify existing installations and records. The original requirements, historical evidence, provider configuration, repository and URL retain their earlier names. Keep registration closed. Obtain owner approval for future releases and provider or origin changes.

UI-09 passed all 27 unit cases, 50 browser cases, six offline provider checks and both simulated sign-in and device flows. For a branch rollback, revert UI-09 to return to `883a6c0`.

**UI-08 · 16 December 2026 · Branch only.** Continue from `feature/ui-redesign`. Hold the landing dots to form the V, release to restore the knot, or use the V button by keyboard. Try a capture and follow a suggestion into one of 12 fictional Kochi trip examples. The demo keeps drafts in component memory and clears them on reload. The dashboard and calendar also have new motion cues. See the [verification report](docs/redesign-verification.md) for checks, remaining device review and bundle sizes.

The UI-08 gate passed 27 unit tests, 45 browser cases and the release smoke checks. The six offline provider cases, simulated GitHub and member email sign-in and browser-only checks also passed. Production stays on RELEASE-16. Keep registration closed and obtain approval for the exact candidate before a release. No live records, provider settings, storage policies, migrations or deployment infrastructure changed.

**UI-07 · 16 December 2026 · Branch only.** The owner requested a second visual pass after RELEASE-16. On `feature/ui-redesign`, a centered, touch-responsive point cloud replaces the fan. The light and dark palettes, launcher artwork, social preview, ink transition, landing scroll and workspace movement have changed. See [design details](docs/design.md). Production remains on RELEASE-16. No sign-in, hosted data, registration, deployment configuration or policy changes.

The first UI-07 check passed the secret scan, lint, 27 unit cases, TypeScript, the build and release smoke at 390 and 1366 px. Chromium rendered the new composition and touch response in both themes. All 42 browser regression cases subsequently passed. The new coding reference is pinned alongside the four design references in `tools/install-design-skills.sh`.

**Historical release 3.0.** The owner approved deploying the redesign to the existing private beta on 16 December 2026. Cloudflare Pages reports a successful production deployment `b52689b9-2086-43dc-8ab9-698045d8d12d` from `7a4b2894a36685b38d0f6f2c78e12d786606a0c6` on `feature/ui-redesign`. Continue on that GitHub branch. Read RELEASE-16 below and the [branch verification report](docs/redesign-verification.md).

GitHub and existing-member email sign-in remain available alongside browser-only storage. Cloud registration remains closed. The owner approved this deployment only. Pages Direct Upload uses `main` as the production label. GitHub main stayed at `866933d`. The migration branch is historical. The immediate rollback is deployment `214625ed-62b3-433f-95e7-e5affab6f590` from `6026595`, which includes all three Google verification files. Keep that version available.

[VYRA.md](VYRA.md) is the complete original v2 requirements document and matches the owner's upload. Read its MVP matrix before judging scope. [AGENTS.md](AGENTS.md) gives the development rules. [Design](docs/design.md), [QA](docs/quality.md), [release and recovery](docs/release.md) and the [progress log](docs/agent-progress.md) preserve decisions, commands and evidence. Some early entries describe older configurations. This handoff and the latest chronological checkpoints take precedence for current status.

## Vision and requirements

Daylo is a private personal organizer for independent users. Capture a thought, link, photo or screenshot once, keep why it mattered, and organize it into the right area. Each account owns its records and photos. The core should work without paid services or a cloud AI dependency. The public MVP is a responsive, installable PWA with capped enrollment, manual fallbacks and grounded assistance. Privacy, real persistence, accessible input, verified ownership, account export and deletion, and zero additional spend are release requirements.

| Area | Working MVP scope |
| --- | --- |
| Home and Planner | Real summaries, module visibility, tasks, priorities, dates, recurrence and reusable exit checklists |
| Calendar and Notes | Events, linked due dates, agenda and in-app reminders, notes with tags, pinning and search |
| Fitness and Nutrition | Workouts, templates and sets, food and serving data, calorie and macro totals, water and supplements |
| Inventory and Wardrobe | Quantities, location and low stock, garment details, private photo upload, on-device cutout and outfit ranking |
| Shopping and Finance | Manual or permitted structured product capture, wish status, linked purchases and inventory, expenses and budgets |
| Entertainment and Collections | Saved titles, links and reasons, statuses, grouped discoveries |
| Capture and Personal AI | Inbox, text and link capture, screenshots, on-device OCR, editable routing suggestions and deterministic search and summaries |
| Settings | GitHub sign-in, browser-only mode, profile and appearance, reduced motion, export and account deletion |

Consult the implementation and tests for exact supported fields. The optional roadmap covers voice capture, external calendars, retailer and streaming integrations, richer nutrition and fitness analytics, advanced recognition, cloud AI, collaboration and expanded 3D. The spec describes these separately from the working MVP. No required paid integration exists.

## Architecture and design

- Node 24, npm, Vite 7, TypeScript, React 19, React Router, TanStack Query and Zod. The lockfile pins installed dependencies. CSS and Tailwind 4, Radix Dialog, Inter Variable and Lucide support the responsive interface.
- `src/main.tsx` selects the mode and manages session transitions. `src/workspace.tsx`, `src/model.ts`, `src/contract.ts` and `src/features/` provide the workspace, typed domain rules and workflows. `src/api.ts` selects a single data adapter for the document lifetime.
- `server/` runs the Vite development API with PGlite and local photo storage. It uses disposable local credentials and data. `src/device.ts` stores the separate browser edition in IndexedDB. Changing modes reloads the page and does not transfer records.
- `src/hosted.ts` uses Supabase Auth with GitHub PKCE, Postgres views and RPCs, and an owner-scoped private photos bucket. Mutations validate types, ownership, version and quota. The registration cap is 50. Current per-account limits include 500 entries, 100 photo reservations and 10 MiB of media, with a 1 MiB object limit.
- `supabase/functions/yourverse-account/` owns hosted deletion and photo cleanup. It verifies the bearer token and allowed origin and requires a fresh OAuth event within five minutes before deletion. `functions/api/account.ts` is a fallback Pages Function using the same handler. The deployed Pages frontend uses the Supabase Edge Function. Do not publish the fallback function as part of the current static deployment.
- `src/design/` contains the original visual system. Responsive navigation, depth cards and enlarged photos share design primitives. Motion powers interaction springs. GSAP drives the original symbiote-inspired liquid light/dark transition. Three.js and React Three Fiber provide one interaction-loaded point cloud with a static WebP fallback, lazy rendering and reduced-motion handling. UI-07 retired the folded fan and BlurText entrance. UI-08 added the hold gesture, keyboard toggle and scroll choreography. UI-09 introduced the Daylo sunrise, Fraunces Italic for landing highlights and shared page-edge and hover feedback. See the design document and license notices.
- `public/` has the static artwork, policies, robots, icons, verification files and PWA shell. `scripts/finish.mjs` generates security headers, service worker, canonical metadata and sitemap. Workspace routes use noindex and private, no-store headers. The service worker only precaches selected public shell assets and serves an offline notice if navigation fails.
- `docs/unfinished/VYRA-motion-draft.patch` preserves the earlier paused redesign as a separate draft. It is not applied. It may conflict with current files. Inspect it in isolation and restore only specifically requested pieces. Generated mockups and old release ZIPs are not build inputs.

## Install and run

Use Node 24 and npm. From a fresh clone or extracted ZIP, run:

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the URL printed by Vite. No cloud keys are needed. Use a test email and a unique test password of 12 to 128 characters. No email is sent. Persistent development data is under `.local/vyra`. Use `VYRA_DB=memory:// npm run dev -- --host 127.0.0.1` for disposable data. For an authenticated cloud preview use the assigned port and bind to `0.0.0.0`. On a different cloud machine, use `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` for the exact preview hostname. Keep development access private.

`npm run check` runs the secret scan, lint, unit tests, strict types, build, release checks and Playwright. Ports 4173 and 4174 should be free. Set VYRA_CHROMIUM_PATH to a trusted Chromium executable if needed. Otherwise the checks probe the system launcher and fall back to Playwright. Install its browser with `npx playwright install chromium`. Use `npm audit` for dependency advisories. `npm run build` emits `dist/`. `npm run preview` serves the static bundle without the development API. The Docker/GPG/OpenSSL recovery drill is in `scripts/drill-recovery.sh` and uses disposable PostgreSQL 17 containers.

## Environment and service setup

Use the checked-in `.env.example` for names and safe defaults. Restore values via secure environment management. Keep real values outside source and backups.

| Context | Variables and settings |
| --- | --- |
| Hosted frontend | `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are browser configuration. `VITE_SITE_URL` is the bare HTTPS origin. The live private beta uses `VITE_ENABLE_EMAIL=true`. The example defaults off. The live build uses `VITE_ENABLE_GITHUB=true`, `VITE_ENABLE_GOOGLE=true`, `VITE_ENABLE_APPLE=false`, `VITE_BROWSER_OPTION=true`, `VITE_DEVICE_ONLY=false`, `VITE_EDGE_ACCOUNT=true`. |
| Browser-only build | `VITE_DEVICE_ONLY=true` with Supabase client settings empty. The live dual-mode site uses the frontend flags above. |
| Supabase Edge Function | Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` internally. Preserve origin checks and in-handler token verification. The deployment's legacy gateway JWT verification is off for asymmetric signing. |
| Optional Pages Function fallback | Uses `SUPABASE_URL` and `SUPABASE_SECRET_KEY` as server-only settings. The live build uses the Edge Function. |
| Local and isolated restore | `VYRA_DB` is the dev/test database path or `memory://`. Planned isolated hosted drill bindings are `VYRA_RESTORE_DB_URL` and `VYRA_RESTORE_STORAGE_KEY`. They are not required to run the app. |

GitHub and Google use the Supabase Auth HTTPS callback. Keep OAuth secrets in the Supabase dashboard. Supabase site URL uses the live Pages origin, with the exact `/app` return URL allowed. Existing members can use GitHub, Google with the same verified email, or an email link. Only invited GitHub users can create a new account. Deletion requires a recent OAuth event. The reauthentication prompt uses GitHub. Public enrollment remains closed. Reconnect GitHub, Cloudflare, Supabase and Search Console under the authorized identities in the new Codex account. The code archive does not transfer those accounts, credentials, dashboard configuration, cloud records, photos, browser data or session history. Reuse the existing authorized integrations if the same owner continues operating them.

## Database migrations

For a fresh, empty Supabase project, apply `supabase/migrations/` in numerical order. Apply 001 and 002 together in a transaction so registration cannot briefly open. Do not run `server/init.sql` in managed Supabase. It is only the local development shim.

1. `001_core.sql` creates the workspace tables, versioned writes, owner RLS and media reservations.
2. `002_hosted.sql` adds initial hosted admission and the private photos bucket and policies.
3. `003_permissions.sql` isolates privileged writes and preserves user-scoped access.
4. `004_github_admission.sql` binds pilot admission to a GitHub identity.
5. `005_public_beta_control.sql` adds the administrator-only registration flag and keeps the GitHub-only 50-member cap.
6. `006_photo_upload_preflight.sql` permits the upload authorization probe and checks the final object size.
7. `007_member_sign_in.sql` allows verified Google and Apple identities to link to a confirmed GitHub member. Only Google is configured.

All six are on production and the separate, empty hosted restore project. Start by inspecting migration history and access. No migration is needed to transfer development between Codex accounts. The hosted project contains live data and must not become a restore target.

## Verification and known limits

RELEASE-11 deployed the approved existing-member build. All 49 live assets and two private routes matched, including the privacy headers. Both registration flags remained closed.

RELEASE-10 adds optional existing-account email links. The owner confirmed delivery once. The full suite passed (15 Vitest and 22 Playwright), plus simulated email PKCE and GitHub checks. No new deployment.

RELEASE-09 preserves both providers. Six updated offline cases and the live settings check passed. RELEASE-08 follows QA-02 (210ec84) on 15 December 2026. The full npm run check passed with 15 Vitest and 22 Playwright cases. Release smoke tests and both dual-mode simulations passed with an isolated Chromium 158 executable. See [progress](docs/agent-progress.md) for environment details.

| Evidence | Result and scope |
| --- | --- |
| Last full app suites | 15 Vitest checks and 22 Playwright tests passed during the beta and Google verification release. The later responsive image release passed production build and release checks. See the progress log for individual commits. |
| Hosted flows | Approved accounts completed GitHub sign-in, task persistence and photo upload/delete. Owner confirmed a live JSON export. Account deletion returned 204 and readback found zero auth users, workspace rows, media reservations and photos for the deleted account. |
| Browser and OAuth simulations | Browser-only persistence, OCR, export and erase passed. The simulated GitHub flow covers PKCE decline/retry, sign-out, export with shared photo and interrupted uploads, reauthentication, confirmation and deletion responses. These are separate from the real account checks. |
| Recovery | Disposable encrypted PostgreSQL and photo recovery passed with original bytes and owner-only access. The isolated managed transaction verified synthetic note and reservation visibility for two identities and rolled back. RELEASE-13 subsequently restored synthetic PostgreSQL archive rows and verified real Storage bytes and SQL ownership in Frankfurt. Cleanup verified. |
| Accessibility and performance | Live policy pages passed axe and layout checks at 320 and 1366 px. Owner reported physical phone testing complete. Latest recorded Lighthouse lab run had 96 mobile and 100 desktop performance, and 100 for Accessibility, Best Practices and SEO. Lab checks do not establish field metrics or full WCAG conformance. |
| Deployment and SEO | Final live comparison matched 49 assets plus two app routes and privacy headers. All three Google verification files matched. Google verified the owner account. The sitemap was resubmitted but still showed Couldn’t fetch. The homepage is not indexed. |

Previously fixed issues include OAuth redirect mismatch, Storage authorization probes, unreferenced photo reservations blocking exports, and the generic stale-session deletion error. Known limits include failed uploads leaving reservations that can still count toward quota, and exports requiring a retry when a saved attachment cannot be read. Vite warns about the size of the deferred 3D chunk. Keep the poster fallback and check field performance when there is real traffic. First requests after Cloudflare publishes can briefly see the old build. Recheck once propagation settles. No new product bug was reproduced in the handoff.

## Private beta continuation order

1. GitHub access and the clean checkout were verified. Use the branch listed at the start of this document. Read this file, AGENTS.md and the original brief. Run `npm ci` and `npm run check` from a clean clone when work resumes. If you use the ZIP, extract it before installing. Use the existing code and checkpoint history.
2. Preserve GitHub, Google and email in Supabase. Run `node --test scripts/test-providers.mjs` offline and `node scripts/check-providers.mjs` against the configured project. The button is live. Follow the [email-link runbook](docs/release.md#optional-email-links-for-existing-members) for verification. One authorized test message reached the owner’s inbox. The owner subsequently confirmed successful live email sign-in on 15 December 2026. This covers the existing beta account only. Restore only the secure bindings needed for the chosen work. Check the live services with read-only access and keep the browser-only edition available.
3. The synthetic hosted recovery drill passed. The Frankfurt project is empty again and its temporary function now returns 410. See RELEASE-13. Production backups still require separate approval.
4. Use the verified Abhiram Dasari property account. Recheck sitemap processing and URL Inspection after Google refreshes its report. Retry the homepage request after the daily indexing quota resets. Preserve all three verification files. Physical phone testing was owner-confirmed. India is the intended launch market. The owner handles requests at the published support email. Confirm operator legal status, provider retention and applicable obligations in [privacy launch review](docs/privacy-launch-review.md).
5. Once the required checks and owner authorization are in place, open capped GitHub enrollment with the existing singleton setting `vyra.registration.public_open`. Verify a new, uninvited GitHub account and an existing account. The immediate rollback is setting `public_open` to false. Follow the runbook for deployment rollback and incident response.
6. Use the existing private beta and tests to validate any later work. Record what changed, what passed and what remains. Preserve zero additional spend.

## Archive boundary

The handoff ZIP contains the tracked project snapshot, documentation, current source, migrations, test sources, public artwork and verification files, and the separate draft patch. Install dependencies from the lockfile. The ZIP excludes installed dependencies, generated builds and previews, test output, local databases, runtime data, credentials and Git metadata. Clone the repository for full Git history. No production data or secrets have been exported as part of this handoff.

## D00 · UI branch · 15 December 2026

The owner resumed implementation and verification on `feature/ui-redesign` from `149d942`. Use the [v3 plan](docs/VYRA_v3_UI_UX_Redesign_and_MVP_Plan.md) and [execution contract](docs/redesign-workflow.md). Production remains separate. Keep both sign-in methods, browser storage, all records, policies, original art, infrastructure and existing checks intact. This supersedes the old feature pause for branch work only. No deployment or public enrollment.

### UI-01 · Foundation and Today

D00 remote eed0344. The baseline passed all 22 browser cases. This branch now uses Porcelain and Obsidian, four motion choices, original lazy sculpture and reversible ink, Next up, a weekly activity view and keyboard arrangement. Per-profile order, pins, hidden summaries and opt-in rediscovery are stored on the current device only. Module visibility still uses the existing profile. No cloud schema change. Continue with inspector, calendar, linked-purchase reconciliation and the full integration gate. This is a development checkpoint.

### UI-02 · Verified branch candidate · 15 December 2026

Continue from the GitHub tip of `feature/ui-redesign`. The previous UI-01 GitHub checkpoint is `bd7e34d`. The three roles delivered an integrated redesign and reviewed the risky paths. See [proofs and open work](docs/redesign-verification.md) before estimating scope. The full branch gate passed with 21 unit tests, 29 browser tests and six additional offline provider cases. Simulated GitHub, email and browser-edition checks passed. No production data, policy changes, deployments or live sign-in attempts.

The UI now includes a photo inspector with return focus, a keyboard calendar, adjustable outfit suggestions, a purchase preview with readback on retry, corrected agenda visibility, an active workout timer, intake shortcuts and a category breakdown. Capture retains timestamp and searchable OCR in destination notes. No new schema. Preserve browser edition isolation, all original tests and the separate motion draft. Next compare on physical devices and run the outstanding v3 proofs. Do not treat this as release approval or completion of every proposed enhancement.

### Local design skills

From the project root, run `bash tools/install-design-skills.sh` to install the four pinned upstream packages into `.agents/skills/`. Start a new Codex session in this checkout to load `$scrolltide-ai-studio`, `$ui-ux-pro-max`, `$design-taste-frontend` and `$hallmark`. Each copy includes its upstream license. The downloaded packages are local, so the repository can share the installer without redistributing the Scrolltide reference library.

### UI-03 · Daily workflows · 16 December 2026

The owner's new 3.0 brief now drives the redesign on `feature/ui-redesign`. The later request to replace the palette and artwork supersedes UI-01's visual direction. Keep previous artwork recoverable through Git. The owner wants a Google Calendar-style scheduling experience. Both changes are in progress. No release actions.

The first integration adds a real capture preview, daily list, weekly planning, independent actual workout logs, an archive, record links, folders, Markdown controls, text autosave and manual outfits. Additional organization is represented by reserved `@vyra:` tags, using existing per-owner records, revisions and exports. Locking a workout is a workflow guard for the owner. Existing server authorization is unchanged. The photo and capture conversion paths require explicit Save. See the progress log for verification.

### UI-04 · Replaced visual identity and calendar · 16 December 2026

Supersedes the earlier artwork and theme instructions on this branch. The light theme now uses cool paper and cobalt. The dark theme uses deep navy and tangerine. A new thirteen-blade sculpture replaces the knot, with new WebP fallbacks, a new V mark, install icons and social preview. All existing asset paths, motion options, renderer safeguards and theme preference keys remain stable. Earlier artwork is in the Git history.

Calendar now has Month, Week and Day, Today and adjacent-period controls, real event labels, overlap lanes, all-day rows, a current-time indicator and clickable time slots that prefill the existing event editor. Google Calendar guided interaction design. No Google credentials, synchronization or new event store. Continue with UI-05 and run the full repository gate before any release decision.

### UI-05 · Preferences and capture · 16 December 2026

GitHub UI-04 is e0dc6ee. This checkpoint connects goals, meal and water entry, calculators, opt-in browser alerts, editable sizing, local outfit preferences, PNG cutout download, link-only capture, per-currency wishlist budgets and direct source links. Nutrition, size and reminder settings use a versioned suffix on the private profile's existing notes field. The reader preserves unrelated text. These values travel with exports and account deletion. Calculator inputs stay ephemeral. Preferences never alter Finance transactions or existing linked purchases.

No database migration, change to RLS, dependency, live account, cloud function, site deployment or auth configuration. The hosted image contract remains validated WebP. Alerts run while open. The link reader supports fields contained in a shared HTTPS link and permitted local Schema.org Product files. Unsupported stores remain manual. This is not a live retailer or streaming service integration. Keep these limits visible to the owner. The local suggestion engine uses actual entries, including optionally learned garment/colour pairs from saved outfits.

The 27 unit tests and lint passed with the four local design guides installed. The final integration and dual-mode test results belong in the next checkpoint. Do not infer deployment permission.

### UI-06 · Integration review · 16 December 2026

UI-05 is on GitHub at `65c5593`. Use the current tip of the redesign branch for new work. Closing a text note now waits for the latest edit, even when the previous revision is still saving. Choosing Save after autosave leaves the revision unchanged. Photo changes and Inbox conversions still require explicit Save. The weekly planner sorts all-day and timed events. Calendar keeps the all-day label visible during scroll. Search and the calendar controls now expose the same words that users see.

The final full gate passed with 27 unit and 40 browser cases. Six provider tests and the synthetic GitHub, email and browser-only checks also passed. The [verification report](docs/redesign-verification.md) records measurements and remaining limits. Review on physical devices, with assistive technology and in Safari and Firefox before a release decision. Keep real sign-ins, production rollout and public enrollment separate. No infrastructure, permissions, database contents or account settings changed during this branch review.

### RELEASE-16 · Live VYRA 3.0 private beta · 16 December 2026

The owner's deployment request superseded the previous branch-only restriction for the verified UI-06 candidate. The public origin now serves the new workspace, themes, artwork and Calendar. Cloudflare confirmed the exact commit and static-only deployment. The server, authentication configuration, database, RLS, Storage, account data and admission policy were unchanged. No enrollment, merge to main or paid service was requested or performed.

All 53 static assets matched the release build over HTTPS, including the seven HTML files after their expected same-origin redirects. The homepage and `/app`, `/app/notes` and `/app/calendar` returned the intended shell. The app routes kept private, no-store and noindex headers. The sign-in options, browser-only entry, calendar views, phone reflow and theme switch passed a live-content browser smoke test. No email sent and no live member login performed. The [release log](docs/agent-progress.md) records the verification method and remaining checks.
