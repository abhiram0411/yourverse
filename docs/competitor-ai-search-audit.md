# YourVerse — competitor and AI-search audit

Research date: 28 December 2026. Promotion, directory listings, social posts and backlink outreach remain deferred by owner request.

## Search demand and intent

Bing Webmaster Tools, Keyword Research, all countries, languages and devices, last three months (28 Sep–25 Dec 2026 for the daily planner report). These are Bing's reported keyword impressions, not YourVerse's impressions, Google monthly search volumes, or keyword difficulty estimates.

| Keyword | Bing reported impressions | India | Intent observation |
| --- | ---: | ---: | --- |
| daily planner | 7K | 602 | Top results include Canva, printable templates and physical planners; broad mixed intent. |
| daily planner app | 522 | 151 | More directly relevant. Results include Structured, Todoist, app stores and reviews. |
| weekly planner | 13.7K | 436 | Results are dominated by paper and printable templates; target a helpful schedule example. |
| planner app | 28.3K | — | Related keyword on daily planner app report; broad app discovery. |
| weekly schedule | 6.6K | — | Related keyword on weekly planner report; suitable for existing weekly guide. |
| online daily planner | No data returned | — | Results include online tools such as Any.do, TasksBoard and template makers. |
| life planner app | No data returned | — | Results include life planning apps and comparison articles. No demand estimate available. |
| calendar planner | 2.2K | 78 | Google Calendar, templates and physical planners; the existing study/work calendar guide fits practical use. |
| notes organizer | No data returned | — | Evernote, Obsidian, Notion and OneNote appear; keep the concrete study/project organization example. |
| workout log | 158 | 6 | Many printable fitness logs; YourVerse can show manual exercise, sets and reps recording. |
| meal log | No global count displayed | — | Results are mostly food diary templates; keep the entry-based guide without dietary claims. |
| expense tracker | 2.6K | 730 | Results include apps, reviews and spreadsheets; emphasize manual entries and monthly budget comparison. |
| expense tracker app | 222 | — | Related keyword on expense tracker report; app intent. |

Do not infer zero search demand from missing data. The broad queries include a large proportion of template or physical-product results; no claim is made about ranking or ease of ranking. Prioritize app intent, a browser-based workspace without an account, and the existing six useful guides rather than generating more near-duplicate URLs.

## Relevant competitors and differentiation

| Product and evidence | Product approach | YourVerse's positioning / gap |
| --- | --- | --- |
| [TickTick help](https://help.ticktick.com/articles/7054286604315131904) | Scheduled tasks, calendar, habits, Pomodoro and priority matrix. | Broader everyday modules are a different use case; do not claim the same focus tools or habits. |
| [Notion personal tasks](https://www.notion.com/help/guides/personal-tasks) | Flexible databases and views for individual task systems and templates. | Prebuilt personal modules with no template configuration are a simpler starting point; not a full database or collaboration platform. |
| [Amplenote](https://www.amplenote.com/) | Capture, organize ideas, tasks and goal-oriented daily planning. | YourVerse combines planning with manual everyday logs, without claiming an AI agent. |
| [Lunatask privacy](https://lunatask.app/docs/getting-started/privacy) | Privacy-focused personal tasks, notes and life tracking with end-to-end encryption as described by its publisher. | Browser-only mode keeps records in the current profile, but is not a claim of end-to-end encrypted cloud storage. |
| [Structured](https://structured.app/) and [Todoist](https://www.todoist.com/) | Prominent results for the more specific daily planner app query. | Compete by clarifying calendar and task workflows and practical, integrated life logs. |

Recommended product statement: YourVerse is a browser-based daily planner for tasks, calendar, notes, and everyday personal logs. Use it without an account in the current browser profile, or sign in to an existing cloud beta account. Preserve explicit export and access limitations. Do not make claims about automatic calendar sync, bank integrations, AI agents, encrypted cloud storage, reviews or competitor superiority.

## AI search eligibility and measurement

- [Google's generative AI search guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) emphasizes ordinary crawlability, indexed helpful content, accurate sourcing, and clear content, not a special machine-readable file. The owner's Search Console control currently inherits **Include**. The separate AI performance report was not visible in the navigation; no AI impressions are claimed.
- [OpenAI Search documentation](https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt) describes allowing OAI-SearchBot and ensuring host access. [Perplexity crawler guidance](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) identifies PerplexityBot for search. The existing wildcard robots group permits all public paths and excludes /app and /api/. Do not add bot-specific allow groups that accidentally override private exclusions, change training-crawler policy, or weaken security. Robots directives are not authentication.
- [Bing AI Performance](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/) is available on the owner's property. It displayed 0 total citations and 0 average cited pages over 3 months as of this audit. Monitor grounding queries, cited pages and citations when data arrives.
- Keep the seven public canonical URLs. Make the homepage app category and browser-only mode explicit, align website and application structured data with supported features, and give the existing weekly guide consistent page/breadcrumb metadata plus a reusable weekly checklist.
- Do not create speculative llms.txt, fake review schema, or keyword-stuffed pages. Google expressly says llms.txt is unnecessary for its search visibility; the current visible content and sitemaps are the source of truth.
- The previous release's Google sitemap report still showed Couldn't fetch even though its live test worked. Bing was still processing the resubmitted seven-page sitemap and retained two previously discovered URLs. Do not promise AI citations, indexing or rankings until observed.

Next after this research: recheck indexing when the reports update, perform the security/privacy and launch-readiness review, and defer promotion until the owner is ready.

## Verified release

- [Source commit](https://github.com/abhiram0411/yourverse/commit/5c10a78b71181a109d88204b87c3860adfe5b49a) is live on YourVerse. Homepage now describes a daily planner app; weekly guide includes a practical reusable checklist and WebPage/BreadcrumbList data. No new URLs or sitemap changes, private account changes, promotions, or paid services.
- [Full checks](https://github.com/abhiram0411/yourverse/actions/runs/52272853715): 37 unit tests, 70 browser tests, zero npm audit vulnerabilities. [Production build](https://github.com/abhiram0411/yourverse/actions/runs/52272853667) passed.
- [Live checks](https://github.com/abhiram0411/yourverse/actions/runs/52273897428) passed. Seven public URLs returned 200 with expected canonical URLs, indexability and structured data when requested with Googlebot, bingbot, OAI-SearchBot and PerplexityBot user-agent labels from the CI runner. These are HTTP compatibility tests, not verified provider-origin crawls or evidence of citations. The actual prior Google live inspection succeeded. Both sitemaps, robots, production asset digests, responsive layout, private noindex/no analytics isolation, theme and sign-in options verified.
- Lighthouse SEO, accessibility and best practices: 100 on desktop and mobile in this lab run. Performance: desktop 99, mobile 77 (3.4s LCP and 570ms TBT, compared with 93 mobile in the prior release). Mobile results vary; diagnose during the next performance audit instead of treating these as real-user metrics or a guaranteed load time.
- Google generative AI controls already include public content. Both Google and Bing still require discovery/index processing. The owner can monitor [Bing AI Performance](https://www.bing.com/webmasters/aiperformance?siteUrl=https://yourverse-workspace.pages.dev/) and [Search Console](https://search.google.com/search-console?resource_id=https%3A%2F%2Fyourverse-workspace.pages.dev%2F). No external promotion was performed.
