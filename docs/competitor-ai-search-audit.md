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
