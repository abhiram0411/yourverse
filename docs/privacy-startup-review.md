# Privacy and anonymous startup review — 28 December 2026

Scope: source, catalog policies, provider advisories, and normal public-page performance checks. No hosted account, production user records, or live deletion tests were used.

- All 25 application tables had row-level security enabled; 17 public tables had owner-scoped reads and no direct authenticated writes. Eight internal tables had no direct client grants. The photo bucket was private and upload reservations bounded.
- The provider reported disabled leaked-password protection (a paid-plan feature). Existing GitHub/Google OAuth and existing-account email-link sign-in are unchanged. Registration remains closed; no paid upgrade.
- An interrupted discard could leave a private photo object without a media reservation. No actual orphan or exposure was observed. A future confirmed account deletion now enumerates the verified user's own Storage prefix in bounded batches before deleting the user. Unexpected paths, errors, and exhausted batches fail closed; retries can resume. Individual discard behavior and concurrent-upload race handling are unchanged; a durable cleanup queue would require a separate review. No live deletion is part of the release.
- Three cold mobile Lighthouse baseline samples on the deployed site: 93, 94, 94 performance; LCP 3.07–3.10 s; TBT 17–74 ms; CLS 0. Each downloaded the hosted SDK (~62 KB transferred). The candidate skips that import for a bare anonymous homepage only, keeping existing stored sessions, pending OAuth verifiers, callbacks, restricted browser storage, and workspace routes on the existing path.
- Regression gates cover mocked storage failure, stale OAuth, verified owner scoping, bounded batches, orphaned files, session-key compatibility, existing hosted sessions and simulated OAuth flows. No claim of real hosted sign-in or deletion testing.
- Provider info-only indexing suggestions were not applied without workload evidence. Legal/privacy compliance, real-world field performance, ranking and incoming search traffic are not certified by these checks.

Production deployment requires owner approval and successful verification. Public enrollment and stored records must remain unchanged.
