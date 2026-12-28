# Privacy and anonymous startup review — 28 December 2026

Scope: source, catalog policies, provider advisories, and normal public-page performance checks. No hosted account, production user records, or live deletion tests were used.

- All 25 application tables had row-level security enabled; 17 public tables had owner-scoped reads and no direct authenticated writes. Eight internal tables had no direct client grants. The photo bucket was private and upload reservations bounded.
- The provider reported disabled leaked-password protection (a paid-plan feature). Existing GitHub/Google OAuth and existing-account email-link sign-in are unchanged. Registration remains closed; no paid upgrade.
- An interrupted discard could leave a private photo object without a media reservation. No actual orphan or exposure was observed. A future confirmed account deletion now enumerates the verified user's own Storage prefix in bounded batches before deleting the user. Unexpected paths, errors, and exhausted batches fail closed; retries can resume. Individual discard behavior and concurrent-upload race handling are unchanged; a durable cleanup queue would require a separate review. No live deletion is part of the release.
- Three cold mobile Lighthouse baseline samples on the deployed site: 93, 94, 94 performance; LCP 3.07–3.10 s; TBT 17–74 ms; CLS 0. Each downloaded the hosted SDK (~62 KB transferred). The candidate skips that import for a bare anonymous homepage only, keeping existing stored sessions, pending OAuth verifiers, callbacks, restricted browser storage, and workspace routes on the existing path.
- Regression gates cover mocked storage failure, stale OAuth, verified owner scoping, bounded batches, orphaned files, session-key compatibility, existing hosted sessions and simulated OAuth flows. No claim of real hosted sign-in or deletion testing.
- Provider info-only indexing suggestions were not applied without workload evidence. Legal/privacy compliance, real-world field performance, ranking and incoming search traffic are not certified by these checks.

Production deployment requires owner approval and successful verification. Public enrollment and stored records must remain unchanged.

## Verified production release

Owner corrected the release preference to publish after checks pass. Application commit [19cf48a4](https://github.com/abhiram0411/yourverse/commit/19cf48a41f2746d701118955fcad1e05747c5df3), Pages deployment `8bd8f7b5-8f8a-4b1a-9a07-9662438b2870`, previous deployment `0e388280-33cb-4d19-b0ae-6c692b004870`. No application user rows were modified or deleted during release. Supabase account function version 2 was read back exactly: three files match the reviewed source, gateway setting unchanged, explicit Auth verification preserved. The registration flag was read as false after publication.

- [Full gate](https://github.com/abhiram0411/yourverse/actions/runs/52276728026): 44 unit and 70 browser tests passed; zero reported npm audit vulnerabilities.
- [Hosted release build](https://github.com/abhiram0411/yourverse/actions/runs/52276727965): simulated GitHub/Google/existing-account email OAuth, export and deletion checks, browser-only mode and release packaging passed.
- [Live verification](https://github.com/abhiram0411/yourverse/actions/runs/52277885982): all 74 public asset digests, 13 workspace routes, 404, social cards, robots, both sitemaps, guide canonicals, private cache and indexing headers, and homepage at 390/1366 px passed. No hosted SDK requested by a fresh anonymous homepage.
- [Live mobile measurement](https://github.com/abhiram0411/yourverse/actions/runs/52277886123): Lighthouse 92/95/95 (prior 93/94/94), median LCP 2.85 s (prior 3.09 s), CLS 0 in all three, median TBT 47.5 ms (prior 22 ms). No hosted SDK in any sample. Single lab scores vary; eliminated ~62 KB transferred on the anonymous path; do not promise universal speed or traffic gains.

No live authenticated deletion, penetration test, external compliance certification, or real-user field metrics were performed. Separate durable discarded-photo retry remains a possible future improvement. No promotional activities were started.
