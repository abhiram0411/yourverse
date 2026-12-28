# Public feature guides — deployment verification (28 December 2026)

The production site [YourVerse](https://yourverse-workspace.pages.dev/) serves the home page and six linked guides. The five new guides cover calendar planning, notes, workout logs, meal logs and expense tracking. Both [XML](https://yourverse-workspace.pages.dev/sitemap.xml) and [text](https://yourverse-workspace.pages.dev/sitemap.txt) sitemaps list seven public canonical URLs. The robots file continues to exclude workspace and API routes.

- [Verified source commit](https://github.com/abhiram0411/yourverse/commit/8ebcfd6715a4f859d9738bbb1de04af59df4bf4f).
- [Full release checks](https://github.com/abhiram0411/yourverse/actions/runs/52269989571): 37 unit tests, 70 browser tests and zero npm audit vulnerabilities. The first run reported undersized link targets; the source was corrected and the full suite passed.
- [Production build](https://github.com/abhiram0411/yourverse/actions/runs/52269989644): success, including browser-only and provider simulations.
- [Live smoke, browser and Lighthouse checks](https://github.com/abhiram0411/yourverse/actions/runs/52270857257): all successful. All six guide URLs return 200, contain canonical and social metadata, and fit the mobile viewport. Both sitemap formats match the intended URLs, and public-only analytics and private-route CSP passed. No live account login was performed. Monochrome persists.
- Homepage Lighthouse lab scores: mobile performance 93, desktop 99; accessibility, SEO and best practices 100 on both. Performance varies by run.
- Bing sitemap resubmission was accepted and shows Processing; the previous crawl had discovered two URLs.
- Google Search Console confirmed XML sitemap submission, but the sitemap report still displayed Couldn't fetch for XML and text. The live calendar planner test at 15:28 IST showed successful smartphone fetch, crawl and indexing allowed, the correct declared canonical, and one valid breadcrumb item. The index report for that page says it is unknown to Google. Further individual indexing requests were not repeated because the daily quota had previously been reached.
- No storage, enrollment or sign-in provider changes were made. No paid service or external backlink outreach was used.

Continue with search report monitoring and genuine content updates after search impressions and queries become available; no ranking or indexing guarantees.
