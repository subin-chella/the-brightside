# The Brightside

**The Brightside** is a curated, mood-safe positive news broadsheet built for **Software Engineers**. Instead of outrage, crime, layoffs, or partisan mudslinging, it pulls fresh, constructive coverage strictly matching criteria defined in [`news.config.json`](./news.config.json) — from AI breakthroughs and systems engineering releases to startup milestones, tracked tech leaders, and constructive India & Tamil Nadu governance progress.

---

## Key Features

- **100% Config-Driven News Desk (`news.config.json`)**
  - Pulls stories strictly for configured topics and tracked people — by default: **People**, **India Politics**, **Tamil Nadu Politics**, **Artificial Intelligence**, **Tech Updates**, and **Startup Stories**.
  - Edit `news.config.json` to add, remove, rename, or disable topics, update the tracked `people` list, or adjust limits — the backend automatically invalidates its cache and fetches matching stories on the next request. Even a minimal topic entry (`{ "id": "rust-lang", "label": "Rust Programming" }`) auto-generates positive search queries and keywords.
- **Strict Mood Protection & Software-Engineer Ranking**
  - Hard-blocks distressing, violent, partisan-conflict, layoff, scam, outage, and clickbait coverage using word-boundary sentiment filters (`sentiment.blockedKeywords` + built-in safety patterns + extra constructive-governance enforcement for political topics).
  - Scores and balances stories across all enabled topics for positivity, engineering relevance, recency, and publisher diversity.
- **Configurable Story Cap, Freshness Window & Newest-First Ordering**
  - Enforces a strict article cap (`maxArticles`, default `25`) and rolling freshness cutoff (`maxAgeDays`, default `7` days) on both server RSS queries/filtering and client rendering.
  - Balances stories across all configured topics and orders the edition strictly **newest-first** so the latest published stories always appear at the top.
- **Top Last-Refreshed Indicator & Top-Right Manual Refresh**
  - Displays a live **Last refreshed** timestamp right at the top of the masthead on all screen sizes.
  - Click the **Refresh** icon button in the far top-right corner of the masthead to bypass both in-memory server caches and browser/CDN caches (`GET /api/news?refresh=1` with `Cache-Control: no-store`) and pull the latest stories on demand.
- **Read / Unread Story Tracking**
  - Automatically marks stories as read when opened (persisted in `localStorage` under `brightside_read_articles`), clearly differentiating **Unread** (crisp headline ink + emerald dot) vs **Read** (muted treatment + `Read` check badge) across Light and Dark modes, with one-click **All / Unread / Read** filtering and **Mark Unread** toggling inside the reader.
- **On-Demand In-Page Full Article Reader**
  - Opening any story automatically fetches and renders the full structured article right inside the broadsheet reader via `GET /api/article` (powered by `@mozilla/readability` + `linkedom`), upgrading fallback thumbnails to publisher photography when available.
  - Built with strict SSRF protection (blocking loopback, localhost, `.local`, and private IP ranges), 60-minute caching, respectful handling of paywalls/bot-protected publishers (gracefully falling back to the curated summary with a **Retry** option), and **Open Original** links whenever you want the publisher page directly.
- **Editorial Light Mode & Dark Mode**
  - Warm newsprint **Light Mode** and charcoal night-edition **Dark Mode**, initialized before first paint to avoid flash-of-unstyled-content, respecting system `prefers-color-scheme` and persisting your choice in `localStorage` (`brightside_theme`).
- **Broadsheet Reading Tools**
  - Instant search, tracked-people filter chips on the **People** section, **Saved Stories** drawer, `A+` / `A-` reader typography scale toggle, and **Share Good News** community submission modal.

---

## Getting Started

### Prerequisites

- **Node.js 20+** and **npm**

### Local Development

```bash
# Install dependencies
npm install

# Start the Vite dev server (includes local /api/news and /api/article middleware)
npm run dev
```

Open `http://localhost:5173` in your browser.

### Production Build & Preview

```bash
# Type-check with TypeScript and build production bundle
npm run build

# Preview the built static bundle locally
npm run preview
```

---

## Customizing `news.config.json`

All news criteria live in [`news.config.json`](./news.config.json) at the repository root. Changes take effect automatically on refresh — no code changes required.

```json
{
  "maxArticles": 25,
  "maxAgeDays": 7,
  "refreshIntervalMinutes": 30,
  "readerProfile": "Software Engineer",
  "people": [
    "Sundar Pichai",
    "Satya Nadella",
    "Jensen Huang",
    "Andrej Karpathy",
    "Demis Hassabis",
    "Sridhar Vembu",
    "Linus Torvalds"
  ],
  "topics": [
    {
      "id": "ai",
      "label": "Artificial Intelligence",
      "enabled": true,
      "type": "topic",
      "region": "US",
      "queries": ["..."],
      "keywords": ["..."],
      "feeds": ["https://huggingface.co/blog/feed.xml"],
      "fallbackImage": "https://..."
    }
  ],
  "sentiment": {
    "strictPositive": true,
    "positiveKeywords": ["breakthrough", "launch", "milestone", "..."],
    "blockedKeywords": ["layoffs", "scandal", "slams", "..."]
  }
}
```

### Configuration Fields

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `maxArticles` | `number` | `25` | Maximum number of articles returned in the edition (clamped to `1..100`). |
| `maxAgeDays` | `number` | `7` | Freshness window in days. Stories older than `maxAgeDays` (or missing a valid publish date) are excluded, and search queries dynamically use `when:<maxAgeDays>d`. |
| `refreshIntervalMinutes` | `number` | `30` | Server in-memory cache TTL and client auto-refresh interval. |
| `readerProfile` | `string` | `"Software Engineer"` | Editorial profile used for ranking and briefing context. |
| `people` | `string[]` | 7 leaders | Names tracked under the `people` topic. Each story must match a configured person. |
| `topics` | `TopicConfig[]` | 6 topics | Ordered list of sections. Supports `id`, `label`, `enabled`, `type` (`"people"` \| `"topic"`), `region` (`"IN"` \| `"US"`), optional `queries`, `keywords`, `feeds`, and `fallbackImage`. |
| `sentiment` | `object` | Strict positive | Controls `strictPositive`, `positiveKeywords` (constructive signals), and `blockedKeywords` (word-boundary mood-protection blocklist). |

### Adding a Minimal Custom Topic

You can add a new section with just `id` and `label` — queries and keywords are automatically derived from `label`:

```json
{
  "id": "rust-lang",
  "label": "Rust Programming"
}
```

---

## API Endpoints

Both endpoints are served by Vite dev middleware locally (`vite.config.ts`) and as Vercel Serverless Functions (`api/`) in production.

### `GET /api/news`

Returns the curated, deduplicated, balanced positive news feed.

- **Query Parameters**:
  - `refresh=1` — Bypasses server in-memory cache and returns `Cache-Control: no-store, no-cache, must-revalidate, max-age=0`.
  - `topic=<id>` — Optional filter to a single configured topic `id`.
- **Response Fields**:
  - `fetchedAt`, `nextRefreshAt`, `refreshIntervalMinutes`, `maxArticles`, `maxAgeDays`, `totalCount`, `readerProfile`, `topics`, `people`, `activeSources`, `failedSources`, `articles`, `cached`.

### `GET /api/article`

Extracts full plain-text structured article content on demand for the in-page reader.

- **Query Parameters**:
  - `url=<encoded URL>` *(required)* — Public `http:` or `https:` article URL. Missing, malformed, or private/local/loopback URLs return HTTP `400`.
  - `title=<encoded headline>` *(optional)* — Fallback title hint.
  - `refresh=1` *(optional)* — Bypasses the 60-minute in-memory extraction cache.
- **Response Fields**:
  - `ok` (`boolean`), `reason` (`"blocked"` \| `"paywall"` \| `"partial"` \| `"unavailable"` when `ok: false`), `resolvedUrl`, `title`, `byline`, `siteName`, `excerpt`, `imageUrl`, `readTimeMinutes`, `wordCount`, `blocks` (`paragraph` \| `heading` \| `quote` \| `list`), `paragraphs`, `cached`.
- **Caching**: `Cache-Control: s-maxage=3600, stale-while-revalidate=600` on `ok: true`; `Cache-Control: no-store` on failure or forced refresh.

---

## Project Structure

```text
the-brightside/
├── news.config.json          # Dynamic topics, tracked people, caps, freshness & sentiment rules
├── api/
│   ├── news.js               # Vercel Serverless Function for GET /api/news
│   ├── rssService.mjs        # Config loader, RSS aggregation, mood filter & balanced ranker
│   ├── article.js            # Vercel Serverless Function for GET /api/article
│   └── articleService.mjs    # SSRF-safe URL resolver & Readability full-article extractor
├── src/
│   ├── App.tsx               # Routing, feed/config hydration, theme state & refresh logic
│   ├── types.ts              # Shared TypeScript interfaces
│   ├── index.css             # Tailwind CSS v4 + Light/Dark broadsheet theme tokens
│   ├── data/
│   │   └── articles.ts       # Config defaults, freshness helper & offline fallback stories
│   └── components/
│       ├── Masthead.tsx      # Broadsheet header, dynamic topic nav, theme toggle & top-right refresh
│       ├── FrontPage.tsx     # Front page layout, section views & tracked-people filter chips
│       ├── ArticleReader.tsx # In-page full-article reader, typography controls & Open Original
│       ├── SavedDrawer.tsx   # Saved stories drawer
│       ├── SubmitStoryModal.tsx # Community good-news submission modal
│       └── Footer.tsx        # Edition colophon & dynamic topic links
├── index.html                # HTML shell with pre-paint theme initialization
├── vite.config.ts            # Vite config + local /api/news and /api/article dev middleware
├── vercel.json               # Vercel function bundling (news.config.json) & SPA rewrites
└── package.json              # Scripts & dependencies (React 19, Vite, Tailwind v4)
```

---

## Deployment (Vercel)

The project is pre-configured for **Vercel** via [`vercel.json`](./vercel.json), which bundles `news.config.json` alongside `api/news.js` and routes `/api/*` to serverless functions while rewriting client routes to `index.html`:

1. Push the repository to GitHub/GitLab/Bitbucket and import it in Vercel (or deploy with `vercel`).
2. Framework preset: **Vite** (Build command: `npm run build`, Output directory: `dist`).
3. No external API keys or environment variables are required.
