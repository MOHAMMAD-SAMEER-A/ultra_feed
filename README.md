# TitanPulse // Executive Tech & Startup Intelligence Terminal

TitanPulse is a production-ready **Black & White Executive Intelligence Terminal** tracking breaking CEO launches, AI model releases, live startup valuations, and founder playbooks across **India Tech Hubs** and **Global Labs**.

---

## Architecture Overview

1. **Executive Monochrome UI & Dual-Theme Engine**
   - Persistent **Crisp White (`#ffffff`) ↔ Obsidian Black (`#0a0a0a`)** theme switcher with zero-FOUC initialization, subtle `1px` borders (`#e4e4e7` / `#27272a`), `Space Grotesk` display headlines, `Inter` body copy, and `JetBrains Mono` tabular telemetry.
   - **Executive Marquee Ticker**, **Asymmetric Hero Launchpad** with rapid-fire alerts, **Bento Intelligence Grid** with **India Startups vs. Global Tech** dual-lens + category filters, `⌘K` global search palette, and **Founder Vault** with tagged folders + Markdown / JSON / Print-PDF export.

2. **5-Stage Automated Multi-Source ETL Pipeline (`/api/ingest/cron`)**
   - **Stage 1 — Connectors**: Pulls live signals from NewsAPI, GNews, Tavily, Exa.ai, X/Twitter (v2 API or Nitter RSS bridge), Reddit (`r/MachineLearning`, `r/startups`, `r/LocalLLaMA`), Hacker News Firebase API, YouTube Keynote RSS, and official AI lab blogs (OpenAI, Google DeepMind, NVIDIA, Inc42, TechCrunch).
   - **Stage 2 — Clean Extraction**: Zero-dependency RSS/Atom parser + Jina Reader (`https://r.jina.ai/<url>`) Markdown extraction.
   - **Stage 3 — Deduplication & Clustering**: Canonical URL normalization + 768-dim embeddings (`text-embedding-004` / local projection) + `pgvector` cosine similarity clustering (`> 0.85` within a 24h window via `match_intelligence_clusters`).
   - **Stage 4 — LLM Filtering & Extraction**: Gemini 2.5 Flash (with Groq Llama 3.3 70B & Anthropic Claude fallbacks) scores importance `1–10`, filters out fluff, and extracts structured 3-bullet Founder TL;DRs (*What Happened*, *Why It Matters*, *Market Shockwave*).
   - **Stage 5 — Real-Time Sync**: Persists to Supabase (`ceo_launches`, `startup_valuations`, `founder_vault`, `ingestion_runs`) and broadcasts live via **Supabase Realtime (`postgres_changes`)** and **Server-Sent Events (`/api/stream/launches`)**.

---

## Setup & Deployment

### 1. Install & Run Locally
```bash
npm install
cp .env.example .env.local
npm run dev
```

### 2. Supabase Database & pgvector Setup
Run both SQL migrations in your Supabase SQL Editor in order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_pgvector_and_ingestion.sql`

### 3. Automated Cron Schedule (Netlify & Vercel)
- **Netlify**: Configured via `netlify.toml` and `netlify/functions/ingest-cron.mts` (runs every 15 minutes `*/15 * * * *`).
- **Vercel**: Configured via `vercel.json` (`*/15 * * * *`).
- Set `CRON_SECRET` in your deployment environment variables to secure cron invocations.

### 4. Production Verification
```bash
npx tsc --noEmit
npm run lint
npm run build
```
