# YourVerse public search checks · 28 December 2026

The [homepage](https://yourverse-workspace.pages.dev/) and [weekly planner guide](https://yourverse-workspace.pages.dev/weekly-planner) appear in the public sitemap. Bing discovered both URLs. Google confirmed the homepage was indexed. Check the sitemap fetch report and guide indexing again in Search Console. The last manual indexing request reached Google's daily quota.

The homepage scored 100 for SEO, accessibility and best practices in both Lighthouse profiles. Lab performance rose from 63 to 87 on mobile and measured 100 on desktop. These scores do not measure rankings or visitor traffic.

The public social metadata and guide checks passed. The old homepage sometimes returned cached HTML with noindex while the old script and sitemap returned 404. Recheck the retired homepage after cache expiry.

## 28 December 2026 · public analytics and sitemap verification

[Production site](https://yourverse-workspace.pages.dev/) now has both [XML](https://yourverse-workspace.pages.dev/sitemap.xml) and [text](https://yourverse-workspace.pages.dev/sitemap.txt) sitemaps containing only the homepage and weekly planner. Robots.txt lists both. Google Search Console live tests fetched XML and text successfully. The sitemap report still shows Couldn't fetch after the new text submission. Google has no detected security issues or manual actions. The homepage has one search impression and zero clicks in the current report. The guide's indexing request previously reached the daily quota.

Cloudflare Web Analytics is enabled with manual embedding, restricted to the public landing and guide; private workspace paths and OAuth callbacks are excluded. The browser check observed the beacon script returning 200 and the analytics endpoint returning 204. The aggregate dashboard recorded one visit from verification. Use the [Cloudflare Web Analytics dashboard](https://dash.cloudflare.com/?to=/:account/web-analytics) for visits and performance; this is distinct from Google's search clicks and impressions.

[Full release](https://github.com/abhiram0411/yourverse/actions/runs/52266083065) passed 37 unit and 70 browser tests and npm audit found zero vulnerabilities. [Production build](https://github.com/abhiram0411/yourverse/actions/runs/52266083060) passed. [Live checks](https://github.com/abhiram0411/yourverse/actions/runs/52267164728) passed including public file checks, isolated private-route CSP, saved themes and the globe worker. The first live smoke check encountered a stale robots.txt response; the follow-up passed. Lighthouse mobile performance was 67 then 93, desktop 93 then 99. SEO was 100 in both profiles. These are variable lab results.

The former homepage still sometimes serves stale noindex HTML while old workspace routes and assets return 404. The former hostname is on Pages' shared domain, with no owned zone for a URL purge. Leave the retired project intact to preserve the browser-data boundary and recheck after cache expiry.
