# Release and recovery runbook

## Current deployment · YourVerse · 29 December 2026

Cloudflare Pages confirms [YourVerse](https://yourverse-workspace.pages.dev/) serves [17fc7e1b](https://github.com/abhiram0411/yourverse/commit/17fc7e1b21f032092397cc0ff8a6aaac46056058) from `feature/email-turnstile`, successful production deployment `f8d2c56d-4699-4a76-990c-bb557d563d79` (28 December 16:44 UTC). Production label: `main`. The [full gate](https://github.com/abhiram0411/yourverse/actions/runs/52338717502) and [live verification](https://github.com/abhiram0411/yourverse/actions/runs/52339806379) report success. This resumption verified deployment metadata and CI status, not a new login or test run.

The previous deployment (`5e8efc67-b78f-4b3d-8eb3-330ff4e94fe0`) used the earlier Turnstile key; it is not a verified safe rollback target with the current CAPTCHA secret. Before any authorized rollback, verify the matched widget and backend secret, deployed CSP, private route headers and existing-member authentication. Never disable CAPTCHA or public enrollment restrictions to restore access. Keep the current origin, private Storage, Supabase project, closed signup, and Google/GitHub/existing-member email support. Apple is deferred. The next development branch is `feature/resume-2026-12-29`; no deployment occurred during its initial documentation update.

## Earlier share and SEO deployment · YourVerse

The active [YourVerse homepage](https://yourverse-workspace.pages.dev/) serves [eb9d85dd](https://github.com/abhiram0411/yourverse/commit/eb9d85ddbbb96ee57926cb7d7d57611f8194352c) from feature/share-seo, Pages deployment 8e5bf067-2d87-473a-b0cb-15c20699b054. The production branch label is main. This release builds on the Cloudflare-confirmed globe and palette version 48c887f6. The last known working deployment before this work was ed8aac10-8286-4f80-80bd-ee957ab192e6. Avoid f1ed19d5-a764-4566-a15f-4b47bc809fe9 because its index.html rewrite redirected workspace URLs to the root.

[Final production checks](https://github.com/abhiram0411/yourverse/actions/runs/52132255010) passed for all 65 file digests and 13 workspace routes, the 404, private headers, social tags and saved Monochrome on 390 px dark and 1366 px light. Lighthouse scored 100 for SEO, accessibility and best practices on both profiles. Lab performance was 70 on mobile and 98 on desktop. These scores do not measure real user traffic. See [verification notes](agent-progress.md) for details.

## Earlier release history

**[YourVerse](https://yourverse-workspace.pages.dev/) · 27 December 2026.** Cloudflare Pages project `yourverse-workspace` serves [application commit `104e7f71`](https://github.com/abhiram0411/yourverse/commit/104e7f71811c4052aa62cdaf5fc3b892051b85a7) from `feature/globe-mist` in deployment `d027c8ef-49c8-47b8-bd1d-0c7a4aee0d11`. Its production branch label is `main`. The local release suite and [live checks](https://github.com/abhiram0411/yourverse/actions/runs/52048884570) passed. [Server commit `d16b21ce`](https://github.com/abhiram0411/yourverse/commit/d16b21ce9f272cae057be59a6a0a8bd2933effc3) moves privileged phone functions into the private schema and limits scheduler history. Public registration is closed. GitHub, Google and email are enabled. Apple remains disabled. The sign-in callback is `https://yourverse-workspace.pages.dev/app`.

The previous deployment on this site was `eff1a2b3-4ef3-4b37-a064-1651a0b10490`. Keep the retired site at HTTP 404. Its retirement files in `ops/retired-origin/` belong only on the retired project. Browser-only records stay with their browser and origin. The active site continues to use the existing Supabase database and private storage.

## Phone notifications

Signed-in members can opt in on each phone under Settings → Reminders. Enable due reminders and allow browser notifications. Choose Connect background alerts and save. Lock-screen workout names have a separate opt-in. The timer refreshes while the app runs. Background delivery carries generic due or rest signals and requires network access. Test a real device before relying on timely alerts.

The live database already has migrations 008 through 010. Do not replay them. The first part of 008 is recorded as `phone_alert_tables`. The rest of 008 and all of 009 are recorded as `phone_alerts_and_dispatch`. The project binding and queue polling are recorded as `schedule_phone_alerts`. The last migration, `private_phone_api_and_history`, contains 010 and the diagnostics schedule from `ops/enable-phone-alerts.sql`.

The `yourverse-push` function authenticates a short-lived, single-use scheduler ticket. Keep the signing secret in Vault. The `yourverse-phone-alerts` job checks the queue every ten seconds. The `yourverse-phone-history` job retains seven days of run summaries for these two jobs only. Monitor job status and signing readiness without logging any ticket, key or browser subscription. To pause delivery during an incident, disable the dispatch job and leave the data in place. Recheck delivery independently after a Pages rollback.

## Boundaries

The development server uses the PostgreSQL engine in PGlite, a local authentication adapter and local image bytes. It has no connection to hosted users. Its isolated Playwright instance uses an in-memory database. Use a fresh database for a new schema or explicitly migrate an existing test database after a backup. Do not point multiple processes at one data directory.

The production build uses Supabase OAuth PKCE, PostgreSQL, a private Storage bucket and the Supabase Edge Function `yourverse-account`. The Vite development password endpoint is excluded. The service worker caches an explicit list of public assets and an offline notice. It does not queue writes, store API responses or replay payments. User data in memory is discarded on sign-out. Device-level theme and motion settings persist.

## Current hosted project

The dedicated YourVerse project was empty on enrollment. Supabase recorded 001 and 002 together in `20261214060237_vyra_core_and_invite_only_storage` and 003 in `20261214061055_isolate_privileged_mutations`. Do not replay them on the provisioned project. On a new empty Supabase project, use a transaction for the first two scripts so admission cannot briefly open. Apply 003 and verify function grants before any test accounts. The `vyra` schema must stay outside exposed API schemas. Read access uses invoker views and owner RLS. Writes require version checks with authenticated roles and explicit ownership in the privileged implementation. The three internal tables intentionally have no end-user policies.

The `vyra.admission` table is empty by default. With migration 005 and public_open false, only an approved GitHub email and provider ID pair can enroll. The trigger serializes the 50-member maximum. Allow only consenting test identities and remove their admission entries when testing ends. Email remains enabled at the provider level. Do not expose public email registration or password flows. The app also enforces 500 entries, 100 media reservations and 10 MiB per account, 1 MiB per image and up to 100 mutation batches per minute. These are ceilings, not a capacity guarantee. Inspect usage and halt invitations well before provider limits.

## Release sequence

1. Confirm owner authorization and verify free plan, spending controls and quotas in Supabase, GitHub and Cloudflare. No paid domain, card-required trial, AI binding, hosted CI runner or service upgrade is required for local verification. Run `npm ci`, `npm run check`, `npm audit` in the cloud workspace. Review failures before integration. Use cloud-local CI until GitHub Actions free minutes and spending controls are known. GitHub branch protection has not been verified.
2. Retain both GitHub and Email in Supabase as requested by the owner. The live build offers GitHub and existing-member email sign-in. New accounts still require GitHub admission. Use the project's exact Supabase Auth callback shown by that dashboard. Keep the provider secret there. In Supabase URL configuration allow only the approved HTTPS frontend origin and its exact `/app` callback. Enable GitHub, email and Google for the current release. Keep Apple off until configured. Run the read-only provider check below. Keep registration invite-only.
3. Populate the Pages production environment with VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY and the exact bare VITE_SITE_URL. Set VITE_EDGE_ACCOUNT=true and VITE_BROWSER_OPTION=true for the pilot. Leave Pages admin bindings unset. Never prefix the administrative key with VITE_. Do not share production credentials with branch previews. Keep `.env.production.local` ignored. A release without the site URL deliberately defaults to noindex. The build generates a canonical tag and sitemap only for a configured public site.
4. With an authorized isolated environment, deploy only the generated static dist folder to Pages following the pilot instructions. Confirm HTTPS, deep links, headers, noindex rules, asset compression, install prompt support and service worker update behavior. The browser must make no cross-origin metadata or image fetches. Use the GitHub branch SHA for handoff. Never deploy from unresolved changes.
5. Verify real OAuth with two unrelated, approved test users and an unapproved user. Test anonymous denial, cross-account reads, photo uploads and quota boundary behavior, logout, refresh, export, private media cleanup and account deletion. Deletion requires a recent OAuth authentication event within five minutes. Exercise server-owned storage cleanup before production, including retry after partial failure. Do not infer hosted storage behavior from the local byte-store tests.
6. Finish accessibility, screen reader, physical Android and iOS testing, support and privacy contact details, legal review, free allowance measurements, backup drill and rollback on the isolated target. Publish only when all required checks pass and the owner approves the scope. Never promise unlimited users or uninterrupted availability.

## Sign-in providers for existing members

Migration 007 (`20261225100024_existing_member_sign_in`) is installed. Keep the GitHub invitation and registration checks in 005. A new Google or Apple identity must have the same verified address as a confirmed member with an existing GitHub identity. A different Apple relay address will fail. Keep email links for current members and the recent OAuth check for deletion.

Use the YourVerse Web client in Google Cloud project `yourverse-518809` with the production origin and the exact Supabase Auth callback. Google Auth Platform is in Testing. Request only basic sign-in scopes. Keep the client secret in Supabase. Keep Skip nonce checks and Allow users without an email off. The retired callback and old account function have been removed.

For a future Apple launch, associate the Services ID with the approved primary App ID, configure the Supabase callback in Apple Developer and store the client secret in Supabase. Rotate it before six months. Keep the signing key private. Switch on `VITE_ENABLE_APPLE` only when configured and test with a matching verified member email.

## Provider checks

Run `node --test scripts/test-providers.mjs` offline. Then with the intended project origin and its browser publishable key in the ignored production environment, run `node scripts/check-providers.mjs`. This separate live check reads public Auth settings without creating a session. Stop the release on an error. Confirm the project, check Supabase Auth provider settings with the authorized administrator and repeat after any approved correction. Do not use a service key. A passing result still requires separate admission, real GitHub login and recovery evidence.

## Optional email links for existing members

RELEASE-11 uses `VITE_ENABLE_EMAIL=true` on the approved private beta. Use false to hide the email option on a subsequent build. The Supabase provider setting and the VYRA button are separate. To exercise the option in an isolated pilot build, export `VITE_ENABLE_EMAIL=true` in the same shell as the dual-mode build and checks below. The approved site origin, hosted URL, publishable key and GitHub option must be present. Run the same build and checks with the flag false to test rollback. The simulated callback never sends mail.

Before a live release, confirm that the [Supabase email template](https://supabase.com/docs/guides/auth/auth-email-passwordless) sends a working sign-in link, that the recipient is eligible under the actual mail service and quota, and that the exact HTTPS /app callback is allowed. Obtain authorization for a consenting existing member to test delivery. Open the newest link in the requesting browser profile. Confirm the same member ID and workspace, sign-out, expired-link recovery, and the separate GitHub reauthentication requirement for deletion. Do not log links or codes.

No email signup is requested. Keep email account creation disabled in the client. Do not relax the trigger or create a duplicate account. Do not enable paid SMTP or send test messages to unrelated addresses.

## Recovery

- Use Settings → Export data for a private JSON copy with images. The download contains personal data in clear text. Keep the file in encrypted storage and protect the device. It is not a credential or a complete provider backup.
- For an authorized service backup, freeze new writes, capture a consistent database dump and separate private bucket objects using the provider's approved export tools. Encrypt both immediately in owner-controlled storage. Record checksums, schema version and the object manifest separately. Keep credentials outside the archive. Restore only into an isolated, empty project with the matching schema. Check owners, counts, object hashes and anonymous denial. Test access using two consenting test accounts. Destroy temporary plaintext after verification. The automated AES-GCM round trip covers disposable embedded data only.
- Run the disposable PostgreSQL drill with `docker pull postgres:17-alpine` and `bash scripts/drill-recovery.sh`. It applies all VYRA migrations, backs up the synthetic database and photo into separate encrypted files, and restores into a second network-isolated container. It verifies the photo checksum, owner access, denials and signup state. The drill uses local Auth and Storage schema fixtures. The hosted service export and restore procedure above covers the real provider.
- For an incident, close admission, pause changes and retain minimal redacted diagnostics. Rotate affected secrets at the provider and revoke exposed sessions. Redeploy the last verified artifact only when schema compatibility is established. Reconcile storage reservations against the owned objects and linked records. Failed uploads may leave reserved bytes. Do not remove referenced objects, force-push Git history or drop tables as a rollback method.
- If the project cannot serve traffic within free limits, pause enrollment and optional enrichment, preserve access to exports and deletion where possible, and notify the owner. Do not auto-upgrade.

## Browser edition on Cloudflare Pages

The active production build offers both storage modes. The standalone browser build below is for isolated testing. Browser entries and images stay in IndexedDB at the address where the user created them.

From the repository root with the locked packages installed, run

```sh
VITE_DEVICE_ONLY=true VITE_SUPABASE_URL= VITE_SUPABASE_PUBLISHABLE_KEY= VITE_SITE_URL= npm run build
npm run test:release
node scripts/check-device.mjs
```

Use a disposable local profile for browser edition tests. Publish the dual-mode pilot build on the approved production origin only.

The normal development and hosted builds use their existing adapters. Leave VITE_DEVICE_ONLY unset for those targets. The independent local account suite continues to exercise PostgreSQL ownership and linked writes. The browser edition has no public registration or cloud account data. Verify OAuth, storage, deletion and remaining launch gates separately before allowing hosted enrollment.

## GitHub pilot alongside the browser edition

The current pilot keeps the browser edition at the same origin. A tab that already has a browser workspace open can return to the landing screen with Close workspace. The GitHub option requires an invitation. Choosing it never imports IndexedDB data. The two storage adapters are separated by a full page load. The shared device warning still applies.

The hosted project has migrations 001 through 010. Only the specifically approved GitHub account may register. The admission row binds the lowercase invited email and immutable numeric GitHub provider ID. Provider metadata comes from Supabase Auth. An identity trigger checks auth.identities during signup. No invitation details belong in Git or the public site. Removing an invitation blocks new enrollments and does not remove an existing user. Keep public enrollment closed. Enable only GitHub, Email and Google. Do not grant a second invitation without explicit permission.

The pilot uses a Supabase Edge Function named yourverse-account. Deploy the three files in supabase/functions/yourverse-account together using the Deno import map. It uses the built-in Supabase server environment, with no administrative key in Pages or the browser. JWT verification is in the handler via Auth getUser before admin operations. The legacy gateway JWT check is disabled to support asymmetric signing. Do not remove the handler check. CORS accepts only https://yourverse-workspace.pages.dev. Destructive requests require recent OAuth. The fallback Cloudflare Pages Function imports the same handler and is unused by the pilot.

With the project's public Supabase URL and publishable key in the ignored production env file, build and test in a subshell.

```sh
(
 export VITE_SITE_URL=https://yourverse-workspace.pages.dev VITE_ENABLE_GITHUB=true VITE_ENABLE_GOOGLE=true VITE_ENABLE_APPLE=false VITE_ENABLE_EMAIL=true
 export VITE_BROWSER_OPTION=true VITE_DEVICE_ONLY=false VITE_EDGE_ACCOUNT=true
 npm run build && npm run test:release && node scripts/check-github.mjs && node scripts/check-device.mjs
)
```

Upload the public dist assets and _headers through Cloudflare Pages Direct Upload. Never include environment files or server code. The local callback check intercepts provider requests and tests PKCE, cancellation, retry and logout. Live provider authorization requires the invited account holder. Use only the official origin for sign-in. Release rollback references are listed above. A rollback leaves browser and hosted records intact.
