# GEROMBALL Picks — Production Architecture & Self-Learning System Spec

> **Status:** Phase 1 Architecture Locked (Pre-UI Build)  
> **Project Root:** `/workspace/geromball/picks`  
> **Design System Status:** Semantic design tokens are intentionally decoupled from any fixed palette so the final rich, high-taste editorial commerce palette (from Mobbin references + Paper mockup) drops in cleanly before the Claude Code Opus 5.5 UI build.

---

## 1. Product Vision & Information Architecture

**GEROMBALL Picks** (`geromball.com/picks` or dedicated subdomain) is a public Indonesian editorial commerce & crowd-vouched curation platform that converts GEROMBALL's 4.09M monthly YouTube views, engineered TikTok/Reels clips, and talent affinity into high-yield multi-layer affiliate and owned-brand revenue.

### 1.1 Dual-Section Information Architecture
1. **Section 1 — GEROMBALL Talent Lockers (9 Talents + Pitch Boy Native)**
   - Dedicated, filterable lockers for all 9 talents:
     `Ole Alatas`, `Karim Nasar`, `Basya`, `Ali Reds History`, `Bang Gundo`, `Dolly`, `Hasan`, `Nuggy`, `Amrabat`.
   - **Pitch Boy Native Showcase:** Pitch Boy apparel worn on-camera is pinned at the top of relevant talent lockers and surfaced inside `Buat Lo Keren` and `Buat Nongkrong & Matchday` (100% owned gross margin, ~45%).
   - **Card Anatomy:** Product photo, Rupiah price tier badge, episode provenance tag (e.g., `"Dipakai Ole di Pojok Debat #412"`), 1-line personal note from the talent, and verified outbound buy link(s).
2. **Section 2 — "Vouched by Indo" Consensus Catalog**
   - Treg-scraped Indonesian crowd-vouched products backed by verifiable receipts rather than generic hype.
   - **Card Anatomy:** Mention rank & social proof count (e.g., `"#1 di Buat Tidur Nyenyak — 67 orang rekomendasiin"`), Rupiah price tier, 1–3 verbatim Indonesian quotes linked directly to their original X, Reddit, TikTok, Threads, or YouTube comment sources, and verified outbound buy link(s).

### 1.2 Outcome-Led Taxonomy (8 Categories) & Rupiah Tiers
Modeled on Emily Lai's outcome-led framing, localized for Indonesian consumer intent and mapped to each category's highest-yield monetization layer:

| Slug | Display Name (ID) | Primary Monetization Layer |
| :--- | :--- | :--- |
| `buat-lo-keren` | **Buat Lo Keren** | Direct Brand (15–30%) + Pitch Boy + TikTok Shop |
| `buat-tidur-nyenyak` | **Buat Tidur Nyenyak** | Shopee Komisi XTRA + Direct Wellness Brands |
| `buat-produktivitas` | **Buat Produktivitas** | Shopee Komisi XTRA + Tokopedia Official |
| `buat-keluarga-lo` | **Buat Keluarga Lo** | Shopee Komisi XTRA (high AOV + halo cart) |
| `buat-badan-lo-fit` | **Buat Badan Lo Fit** | Involve Asia (sports) + Direct Brand + Shopee XTRA |
| `buat-nongkrong-matchday` | **Buat Nongkrong & Matchday** | Pitch Boy + Direct Brand + Sponsored Featured Pick slots |
| `buat-kepala-lebih-tenang` | **Buat Kepala Lebih Tenang** | Shopee Komisi XTRA + Direct Brand |
| `buat-dompet-lebih-aman` | **Buat Dompet Lebih Aman** | Shopee Komisi XTRA + TikTok Shop (high-volume `<Rp150rb` impulse) |

**Rupiah Price Tiers:**
- `under-100k` — `Di bawah Rp100rb`
- `100k-300k` — `Rp100–300rb`
- `300k-1m` — `Rp300rb–1jt`
- `over-1m` — `Di atas Rp1jt`

### 1.3 Copywriting & Visual Token Philosophy
- **Copy Register:** Semi-formal Indonesian consumer brand register (Gojek / Tokopedia / Traveloka) — short active sentences, everyday words, warm and clear; neither stiff formal Indonesian nor slangy casual.
- **Flexible Editorial Commerce Design Tokens:** Do **not** hardcode monochrome or hex values in components. All colors, surfaces, ink roles, borders, editorial accents, and badge tones must flow through semantic CSS custom properties (`--surface-canvas`, `--surface-card`, `--surface-elevated`, `--ink-primary`, `--ink-secondary`, `--ink-muted`, `--accent-primary`, `--accent-secondary`, `--border-subtle`, `--status-verified`, `--status-xtra`) mapped in Tailwind v4 `@theme`. This guarantees the Mobbin + Paper finalized palette drops into `src/styles/tokens.css` with zero component rewrites. The palette is now locked (Warm Editorial Commerce) — see `DESIGN_SYSTEM.md` §2.

---

## 2. Core Technical Stack & Modular Domain Boundaries

### 2.1 Production Stack
- **Framework:** Next.js 15+ (App Router, React Server Components, ISR with `revalidateTag`, Route Handlers).
- **Language:** Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`, Zod runtime validation at every external boundary).
- **Styling:** Tailwind CSS + tokenized `src/styles/tokens.css` (editorial typography, responsive mobile-first layout for 80%+ Indonesian mobile traffic).
- **Database & ORM:** PostgreSQL (Supabase / Neon / self-hosted Postgres) via Drizzle ORM with explicit SQL migrations. Follow `supabase-postgres-best-practices` for indexing, connection pooling, and telemetry partitioning.
- **Background Jobs & Pipelines:** Idempotent TypeScript/Node workers (runnable via Cron, Vercel Cron, GitHub Actions, or Trigger.dev/BullMQ) writing into Postgres.
- **Observability & Testing:** Structured JSON logs, `/api/health`, Vitest (unit + domain logic tests), Playwright (E2E smoke tests for catalog, filters, and `/go` redirect telemetry).

### 2.2 Clean Modular Domain Layout (`src/domains/`)
Every domain owns its own types, validation schemas, repository queries, and pure business logic. UI routes (`src/app/`) compose domains without leaking SQL or business rules into components.

```text
src/
├── app/                          # Next.js App Router (thin presentation + route handlers)
│   ├── page.tsx                  # Dual-section discovery homepage (ISR)
│   ├── talents/[slug]/page.tsx   # Individual Talent Locker (ISR + dynamic OG)
│   ├── kategori/[slug]/page.tsx  # Outcome category view (ISR + dynamic OG)
│   ├── produk/[slug]/page.tsx    # Product detail + receipts + quotes (ISR + JSON-LD)
│   ├── go/[slug]/route.ts        # Low-latency affiliate redirector + telemetry writer
│   ├── api/
│   │   ├── events/route.ts       # Batched client impression/filter telemetry
│   │   ├── conversions/import/   # Protected conversion report ingestion
│   │   ├── taste-gate/           # Protected Telegram/admin approval endpoints
│   │   └── health/route.ts       # Liveness + DB readiness probe
│   ├── og/route.tsx              # Dynamic @vercel/og image generator
│   ├── sitemap.ts                # Dynamic XML sitemap
│   └── robots.ts                 # Crawler rules (disallow /go and /api)
├── domains/
│   ├── catalog/                  # Products, categories, quotes, search & filters
│   ├── lockers/                  # 9 Talents, locker items, episode tags, Pitch Boy pins
│   ├── router/                   # Affiliate priority routing, cap guardrails, SubID encoding
│   ├── telemetry/                # Bot filter, session hashing, event & click ingestion
│   ├── learning/                 # EPC/CTR/CVR rollup, self-learning ranker, UCB exploration
│   ├── ingestion/                # Treg scraper connectors, normalizer, YT demand miner
│   ├── taste-gate/               # Staging queue, producer/Abdullah approval state machine
│   └── monetization/             # Sponsored Featured Pick slots, talent rev-share ledger
├── db/
│   ├── schema/                   # Drizzle Postgres schema split by domain
│   ├── migrations/               # Versioned SQL migrations
│   └── client.ts                 # Pooled Postgres client
├── jobs/                         # Standalone idempotent cron/worker scripts
│   ├── compute-metrics.ts        # Daily SKU & talent EPC/CTR/CVR rollups + ranking refresh
│   ├── check-link-health.ts      # Dead link, OOS, and Shopee Komisi XTRA drift monitor
│   ├── mine-yt-comments.ts       # YouTube product-demand miner via youtube-analytics
│   └── run-treg-scrape.ts        # Weekly Treg multi-platform consensus scraper
├── lib/                          # Shared env validation, logger, rate limiter, crypto/hashing
└── styles/
    └── tokens.css                # Semantic editorial commerce design tokens (Mobbin + Paper)
```

---

### 2.3 UI Component Foundation & Micro-UI Craft Layer

- **Binding spec:** `DESIGN_SYSTEM.md` (Micro-UI Craft Constitution) governs every visual and interaction decision: tokens, surfaces/edges, typography, icons, motion, composition, per-surface maps, and the state checklist.
- **Primitive layer (free):** `coss ui` — Cal.com's MIT-licensed React components on **Base UI**, styled with Tailwind, installed through the shadcn registry (`npx shadcn@latest add @coss/button`, registry `https://coss.com/ui/r/<name>.json`). Components land in `src/components/ui/` and are rethemed to `src/styles/tokens.css`. shadcn/ui remains the CLI mechanism and fallback. Base UI provides `--transform-origin`, `data-starting-style`/`data-ending-style`, `data-pressed` and `data-instant` hooks used for origin-aware, interruptible motion.
- **Craft skills (installed in `.claude/skills/`):** `stageshow` (Benji Taylor: faux-UI stills, bento, framing), `make-interfaces-feel-better` (Jakub Krehel: micro-details), `emil-design-eng` + `animate` + `review-animations` (Emil Kowalski: motion restraint). Free references folded in: designsystemchecklist.com (state completeness, DESIGN_SYSTEM §9) and transitions.dev free tier (optional recipes only).
- **Local interaction components (no paid dependency):** `src/components/ui/rolling-counter.tsx` (tabular Rupiah payout/stat rolls, changed digits only, reduced-motion = instant), `icon-swap.tsx` (copy → check after clipboard success), toast stack via `@coss/toast`, filter/card transitions limited to ≤150ms opacity.
- **Bencho MCP — optional future Pro plug-in:** endpoint `https://bencho.dev/api/mcp?key=…` exposes `search_blocks`, `get_block`, `list_categories`, `search_sounds`, `get_sound`, `get_skill`. Candidate swaps if purchased: Rolling counter (optimizer payouts), Toast stack (intake/Telegram confirmations), Card swap (locker filtering), opt-in soft click/success sounds. Any swap must be rethemed and pass the motion and state rules. **V1 must build and ship without Bencho; no UI sounds in V1.**
- **Client JS budget:** interactive primitives are client components only where needed (filters, drawers, intake form, toasts); catalog rendering stays in Server Components.

## 3. PostgreSQL Data Model (Transactional + Telemetry Separation)

Catalog reads are served via ISR/cached queries; telemetry writes are append-only and rolled up daily so high click volume never degrades catalog page performance.

### 3.1 Core Catalog & Locker Tables
- `categories` — `id`, `slug` (unique), `name_id`, `description_id`, `primary_network`, `sort_order`, `active`.
- `talents` — `id`, `slug` (unique), `display_name`, `role_label`, `avatar_url`, `bio_id`, `rev_share_bps` (basis points), `sort_order`, `active`.
- `products` — `id`, `slug` (unique), `canonical_name`, `brand`, `category_id` (FK), `price_idr`, `price_tier` (enum: `under-100k` | `100k-300k` | `300k-1m` | `over-1m`), `image_url`, `source_type` (`talent` | `indo_consensus` | `hybrid` | `pitch_boy`), `mention_count`, `social_consensus_score`, `live_rank_score`, `status` (`draft` | `published` | `paused` | `archived`), `created_at`, `updated_at`.
  - Indexes: `(status, category_id, live_rank_score DESC)`, `(status, price_tier, live_rank_score DESC)`, `(slug)`.
- `product_links` — `id`, `product_id` (FK), `network` (`pitch_boy` | `direct_brand` | `tiktok_shop` | `shopee_xtra` | `shopee_standard` | `involve_asia` | `tokopedia`), `destination_url`, `affiliate_template_url`, `is_xtra_verified` (boolean), `estimated_commission_bps`, `commission_cap_idr` (nullable — enforces Shopee Rp10K / Tokopedia Rp20K guardrails), `priority_rank`, `health_status` (`healthy` | `xtra_dropped` | `oos` | `dead`), `last_checked_at`.
  - Indexes: `(product_id, health_status, priority_rank ASC)`.
- `locker_items` — `id`, `talent_id` (FK), `product_id` (FK), `personal_note_id`, `episode_title`, `yt_video_id`, `episode_timestamp_sec`, `is_pinned`, `sort_order`, `created_at`.
  - Indexes: `(talent_id, is_pinned DESC, sort_order ASC)`.
- `product_quotes` — `id`, `product_id` (FK), `platform` (`x` | `reddit` | `tiktok` | `threads` | `youtube`), `author_handle`, `quote_text_id`, `source_url`, `engagement_score`, `account_credibility_score`, `substance_score`, `authenticity_status` (`verified_organic` | `quarantined` | `rejected`), `quarantine_reason`, `scraped_at`.
- `sponsor_slots` — `id`, `product_id` (FK), `slot_type` (`featured_pick` | `category_pin` | `locker_takeover`), `category_id` (nullable FK), `sponsor_name`, `starts_at`, `ends_at`, `fee_idr`, `sold_by` (e.g. `fadil`), `status`.

### 3.2 Telemetry, Conversion & Self-Learning Tables
- `telemetry_events` (partitioned monthly by `occurred_at`) — `id`, `event_type` (`page_view` | `card_impression` | `filter_change` | `share`), `session_hash` (daily salted SHA-256), `product_id`, `talent_id`, `category_id`, `src_video_id`, `clipper_id`, `device_class`, `occurred_at`.
- `click_logs` (partitioned monthly by `clicked_at`) — `id`, `click_id` (ULID/UUID passed as SubID), `product_id`, `product_link_id`, `network`, `talent_slug`, `category_slug`, `src_video_id`, `clipper_id`, `session_hash`, `is_bot` (boolean), `referer_host`, `clicked_at`.
  - Indexes: `(product_id, clicked_at DESC)`, `(click_id)`, `(talent_slug, clicked_at DESC)`.
- `conversion_imports` — `id`, `network`, `external_order_id` (unique per network), `click_id` (nullable FK), `product_id` (nullable FK), `talent_slug`, `order_value_idr`, `commission_idr`, `status` (`pending` | `validated` | `cancelled`), `ordered_at`, `imported_at`.
- `sku_metrics_daily` — `metric_date`, `product_id`, `impressions`, `clicks`, `validated_orders`, `gross_commission_idr`, `ctr`, `cvr`, `effective_epc_idr`, `yield_health_score`.
  - Primary key: `(metric_date, product_id)`.
- `talent_metrics_daily` — `metric_date`, `talent_id`, `locker_views`, `clicks`, `validated_orders`, `gross_commission_idr`, `talent_payout_idr`.

### 3.3 Ingestion & Taste-Gate Staging Tables
- `staging_candidates` — `id`, `raw_product_name`, `normalized_name`, `suggested_category_slug`, `suggested_price_tier`, `source_channel` (`treg_weekly` | `yt_comment_demand` | `producer_manual`), `mention_count`, `sample_quotes_json`, `candidate_links_json`, `demand_score`, `review_status` (`pending` | `approved` | `rejected` | `merged`), `reviewed_by`, `reviewed_at`, `created_at`.
- `ops_alerts` — `id`, `alert_type` (`dead_link` | `xtra_dropped` | `oos` | `yt_demand_spike` | `epc_drop`), `severity` (`info` | `warn` | `critical`), `product_id`, `payload_json`, `telegram_sent_at`, `resolved_at`.

---

## 4. Affiliate Routing & Cap-Protection Engine (`/go/[slug]`)

Indonesia's 2026 affiliate landscape has a fatal trap: **Shopee non-XTRA caps platform commission at Rp10K/order** and **Tokopedia caps at Rp20K/order**. Our router encodes these economics in code:

1. **Zero Open Redirects:** `/go/[slug]` resolves `slug` strictly from Postgres `products` + `product_links`. No arbitrary external URL query parameter is ever accepted.
2. **Yield-Aware Destination Priority:**
   - If `source_type === "pitch_boy"` → route to Pitch Boy store with full UTM attribution.
   - Else select the highest-priority `healthy` link in order:
     1. `direct_brand` (15–30% Represent-style deals, uncapped)
     2. `tiktok_shop` (uncapped, 7-day cart window — auto-preferred when `src` or `referer` is TikTok/clipper traffic)
     3. `shopee_xtra` (verified seller-layer Komisi XTRA — uncapped seller commission)
     4. `involve_asia` (sneakers, watches, lifestyle brands)
     5. `tokopedia` (fallback for `<Rp200K` or Tokopedia-exclusive official stores)
     6. `shopee_standard` (last-resort fallback; flagged with warning if `price_idr > 200_000`)
3. **Attribution & SubID Injection:**
   - Accepts clean query params: `?ref={talent_slug}&src={yt_video_id}&cat={category_slug}&clip={clipper_id}&slot={slot_id}`.
   - Generates a ULID `click_id`, injects it into the network's SubID/UTM parameter (`sub_id1=geromball`, `sub_id2={talent}`, `sub_id3={click_id}`), and fires a non-blocking telemetry insert (`waitUntil` / async queue) before returning `302 Found` with `Cache-Control: no-store` and `Referrer-Policy: no-referrer-when-downgrade`.

---

## 5. Self-Learning Infrastructure (4 Closed Loops)

### Loop 1: Privacy-Safe Telemetry & Bot Filtering
- Every page view, filter change, card impression (IntersectionObserver, batched every 3s or on `visibilitychange`), and `/go` click is logged.
- **Session Hash:** `SHA256(daily_salt + ip_prefix + user_agent)` — enables unique-session CTR and deduplication without storing raw IPs or requiring cookie banners.
- **Bot Filter:** Known crawler UAs, headless signatures, and burst-rate IPs are flagged `is_bot = true` and excluded from CTR/EPC calculations and ranking weights.

### Loop 2: Conversion & Yield Feedback Ingestion
- `POST /api/conversions/import` (and scheduled importer scripts) ingests CSV/JSON exports from Shopee Affiliate (Komisi XTRA), TikTok Shop Affiliate, Involve Asia, Direct Brand portals, and Pitch Boy orders.
- Matches conversions back to `click_logs` via `click_id` (exact) or `(network, product_id, talent_slug, 7-day attribution window)` (probabilistic fallback).
- Daily job `compute-metrics.ts` populates `sku_metrics_daily` and `talent_metrics_daily`, computing:
  - `CTR = human_clicks / impressions`
  - `CVR = validated_orders / human_clicks`
  - `Effective_EPC_IDR = gross_commission_idr / human_clicks`
  - `Yield_Health_Score` (0–100 composite of link health, XTRA verification, and trailing 30d EPC vs. category median).

### Loop 3: Automated Self-Learning Ranking Engine
Every published product receives a refreshed `live_rank_score` daily (and on-demand after major drops):

```text
live_rank_score =
    0.30 * norm(social_consensus_score)
  + 0.20 * talent_affinity_boost          // active locker presence + recent episode recency
  + 0.35 * bayesian_smoothed(epc_30d)     // shrunk toward category prior until >= 50 clicks
  + 0.15 * bayesian_smoothed(ctr_30d)     // shrunk toward category prior until >= 300 impressions
  + exploration_bonus(age_days, impressions)
```

- **Exploration/Exploitation Decay:** Newly published picks receive a bounded UCB-style exploration boost (`+0.15 * exp(-impressions / 400)`) for their first 14 days so fresh talent picks and Treg discoveries get fair exposure without permanently displacing proven earners.
- **Yield Guardrails:** If a product's primary link loses `is_xtra_verified` on an item `>Rp200K` or drops below 25% of category median EPC after 100+ clicks, its score is damped and an `epc_drop` / `xtra_dropped` alert is queued.
- **Pinned Overrides:** Active `sponsor_slots` and Pitch Boy pinned slots sit in explicitly labeled editorial slots so self-learning never breaks commercial commitments.

### Loop 4: Automated Ops, Link Health & Demand Mining
1. **Link-Health & XTRA-Drift Monitor (`check-link-health.ts`):**
   - Runs daily on top-traffic SKUs and twice weekly on the full catalog.
   - Detects HTTP 404/410, out-of-stock markers, broken redirects, or dropped Shopee Komisi XTRA tags.
   - Automatically fails over to the next `healthy` link in `product_links` and pushes an actionable alert to the Telegram producer queue.
2. **YouTube Comment Demand Miner (`mine-yt-comments.ts`):**
   - Reuses GEROMBALL's existing YouTube Data API v3 pipeline in `/workspace/geromball/youtube-analytics/` (reads newest uploaded video IDs and comments).
   - Filters comments for Indonesian product-intent patterns (`"bajunya apa"`, `"kemeja"`, `"jamnya"`, `"sepatu"`, `"parfum"`, `"merek apa"`, `"beli dimana"`, `"link"`).
   - Clusters high-frequency unanswered questions per video & talent and writes them into `staging_candidates` (`source_channel = 'yt_comment_demand'`) + Telegram producer notification.
3. **Weekly Treg Consensus Scraping Pipeline (`run-treg-scrape.ts`):**
   - Runs verified Treg endpoints (~`$5–$12/mo`, `no_key_needed: true`):
     - X/Twitter: `getxapi.x.search.posts` & `getxapi.x.post.comments`
     - Reddit: `crawl4ai.reddit.subreddit.posts` & `.post.comments` (`r/indonesia`, etc.)
     - TikTok ID: `tikhub.tiktok.search.videos` & `.video.comments`
     - Threads: `scrapecreators.v1-threads-search`
     - Storefront Matching: `crawl4ai.google.serp.organic` (maps normalized product names to Shopee Mall / Tokopedia Official / brand stores, bridging the missing Shopee API).
   - Normalizes entities, deduplicates against existing `products`, extracts 1–3 high-signal verbatim quotes, and writes new discoveries to `staging_candidates` for Abdullah's 1-tap Telegram taste-gate.


### 5.4 Anti-Buzzer & Paid-UGC Authenticity Gate (`src/domains/ingestion/authenticity.ts`)
Indonesian social media (X, TikTok, Threads) is heavily polluted by affiliate farms, paid UGC buzzers, and coordinated reply-guy spam. Every scraped mention MUST pass this 4-stage Authenticity Gate before it can contribute to `mention_count`, `social_consensus_score`, or `staging_candidates`:

1. **Hard-Reject / Quarantine Rules (Deterministic Regex & URL Classifier):**
   - Auto-quarantine any reply/post containing affiliate shortlinks (`s.shopee.co.id`, `shope.ee`, `tokopedia.link`, `vt.tiktok.com`, `invol.co`, `bit.ly` pointing to marketplaces).
   - Auto-quarantine buzzer trigger phrases (`"cek keranjang kuning"`, `"link di bio"`, `"spill link"`, `"pakai kode aku"`, `"checkout lewat link"`, `"racun shopee"`) or UTM/promo-code spam.
   - Quarantined records are stored with `authenticity_status = 'quarantined'` and `quarantine_reason` for auditability — never silently dropped without trace, and never counted toward public consensus.
2. **Cross-Account Template & Burst Detection:**
   - Compute trigram/cosine similarity across replies within each scraped thread; flag clusters with `similarity >= 0.78` across distinct handles as coordinated copy-paste buzzer campaigns.
   - Detect temporal burst anomalies (e.g., ≥4 replies mentioning the same brand within a 10-minute window from low-karma/new accounts).
3. **Account Credibility Heuristics:**
   - Evaluate account age, follower-to-following ratio, bio affiliate-farm markers (`"racun shopee"`, `"spill"`, `"affiliate"`, `"endorse/pp"`), and recent posting diversity (organic users talk about football, work, daily life; buzzer accounts post repetitive product links).
   - Assign `account_credibility_score` (0–100); accounts scoring `< 40` are excluded from consensus math.
4. **Testimonial Substance Scoring (LLM Authenticity Classifier, 0–100):**
   - **Rewards organic lived-experience signals:** specific ownership duration (`"udah pakai 2 tahun"`), honest tradeoffs/cons (`"minusnya agak berat tapi..."`), concrete usage context or product comparisons, and natural Indonesian prose.
   - **Penalizes paid-UGC tells:** generic hype adjectives (`"bagus banget wajib punya"`), brochure/spec-sheet copy, and unprompted full brand+SKU repetition.
   - **Graduation Threshold:** Only products with verified multi-source organic consensus (**≥3 independent high-authenticity accounts**, `substance_score >= 65`, **zero buzzer cluster detected**) graduate to `staging_candidates` and the Telegram taste-gate queue.
5. **Public Transparency (`/about`):**
   - Publish the exact 4-step Anti-Buzzer methodology on `/about` (*"Tanpa buzzer, tanpa endorse terselubung"*) and surface an **Anti-Buzzer Verified Organic** receipt badge on every crowd-vouched product detail view.

---

### 5.5 Clean Talent Recommendation Intake UX (`/admin/intake` + Telegram Shoot-Day Drop)
Talents will not fill spreadsheets. Intake is designed for **~15-second logging** by producers on shoot day or by talents themselves:
- **Mobile-First Internal Form (`/admin/intake`):** Protected by Supabase Auth / signed producer token. Fields:
  1. **Talent selector** (1-tap avatar chips for all 9 GEROMBALL talents).
  2. **Product link or name** (paste any Shopee/Tokopedia/TikTok/brand URL or type product name → auto-triggers SERP + Affiliate Route Optimizer preview).
  3. **Photo capture / upload** (10-second shoot-day snap or auto-fetched clean product image).
  4. **1-line personal note** (Indonesian semi-formal register, e.g. *"Dipakai harian di studio, adem dan potongannya rapi"*).
  5. **Episode provenance tag** (e.g., `Pojok Debat #412`, optional YouTube timestamp).
  6. **Outcome category** (1-tap selection from the 8 `Buat ...` buckets).
- **Telegram Shoot-Day Bot Drop:** Producers can drop a photo + product link or voice note into the GEROMBALL producer Telegram group; the worker transcribes/parses the drop into a pre-filled `staging_candidates` row and replies with the live Affiliate Route Optimizer comparison card for 1-tap approval.

---

### 5.6 Revenue-Maximizing Affiliate Route Optimizer (`src/domains/affiliate/optimizer.ts`)
Whenever any product is entered (via Talent Intake OR Treg scrape), the optimizer evaluates **every available monetization channel by Net Expected Payout per Order (IDR)** using real Indonesian cap math:

| Channel | Payout Formula (IDR / Order) | Cap / Guardrail |
| :--- | :--- | :--- |
| **Pitch Boy (Owned)** | `price_idr * 0.45` (owned gross margin) | Uncapped; always Priority #1 for Pitch Boy SKUs |
| **Direct Brand Deal** | `price_idr * deal_rate` (typically 15%–30%) | Uncapped; highest external yield |
| **TikTok Shop Affiliate** | `price_idr * seller_commission_rate` (5%–20%) | Uncapped % × price |
| **Shopee Komisi XTRA** | `price_idr * xtra_rate + min(price_idr * base_rate, base_cap_idr)` | XTRA seller layer uncapped; base capped at Rp10K (standard) / Rp50K (Partner) |
| **Involve Asia / Zalora / Blibli** | `price_idr * cps_rate` | Network-specific CPS rules |
| **Tokopedia Affiliate** | `min(price_idr * category_rate, 20_000)` | Hard Rp20,000/order cap |
| **Shopee Standard (Non-XTRA)** | `min(price_idr * base_rate, 10_000)` | Hard Rp10,000/order cap — **CAP TRAP on items >Rp200K** |

- **Auto-Selection:** Ranks all healthy candidate routes by `expected_net_payout_idr` descending, sets the #1 route as `priority_rank = 1` (primary) and #2 as `priority_rank = 2` (automatic failover).
- **Explicit Cap-Trap Flagging:** Whenever a submitted marketplace link triggers a commission cap that loses >40% of available yield (e.g., *"Shopee non-XTRA caps this Rp650rb item at Rp10rb (1.5% yield) → Route via Shopee Komisi XTRA (8% = Rp52rb) or TikTok Shop (12% = Rp78rb)"*), the Intake UI and Telegram approval card highlight the exact Rupiah delta and block publishing on the capped link unless explicitly overridden.

---

## 6. Public-Site Engineering Rigor

- **Performance & Caching:**
  - Server Components by default; client JS strictly limited to interactive filters, search bar, and impression beacon.
  - ISR with tag-based invalidation (`revalidateTag('catalog')`, `revalidateTag('talent:ole-alatas')`) triggered immediately on taste-gate approval.
  - Optimized `next/image` with remote pattern allowlist, responsive `sizes`, and blur placeholders.
- **Technical SEO & Viral Shareability:**
  - Dynamic `@vercel/og` social preview cards per talent locker (`"Pilihan Ole Alatas — GEROMBALL Picks"`), per outcome category, and per product.
  - Structured JSON-LD (`ItemList` on homepage/category/locker pages, `Product` + `Offer` + `BreadcrumbList` on product pages).
  - Clean canonical URLs, dynamic `sitemap.ts`, and `robots.ts` disallowing `/go/` and `/api/`.
- **Security & Hardening:**
  - Security headers in `next.config.ts`: strict `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
  - Rate limiting on `/go/[slug]`, `/api/events`, and any future submission endpoint (sliding-window per IP hash).
  - Zod schema validation on all route params, query strings, webhook payloads, and CSV imports.
  - Signed HMAC verification for Telegram taste-gate webhooks and bearer/secret auth for `/api/conversions/import`.
  - Zero secrets in client bundles; startup `src/lib/env.ts` validation.
- **Deployment Readiness:**
  - Clean 12-factor Next.js build deployable to Vercel, Cloudflare, or containerized Node (`output: 'standalone'`), backed by managed PostgreSQL.

---

## 7. v1 → v5 Modular Evolution Roadmap (Zero Rewrites)

| Version | Scope | Domains Activated / Extended |
| :--- | :--- | :--- |
| **v1 (Public Launch MVP)** | Dual-section site, 9 Talent Lockers + Pitch Boy showcase, 8 Outcome Categories + Rupiah tiers, `/go/[slug]` smart router + telemetry, seed catalog (45–60 talent picks + 60–100 Indo consensus picks), dynamic OG cards, SEO/JSON-LD, security headers, unit & E2E tests. | `catalog`, `lockers`, `router`, `telemetry` |
| **v2 (Automation & BD)** | Automated weekly Treg scraper + Abdullah Telegram taste-gate, daily link-health & Shopee XTRA-drift monitor, YouTube comment demand miner (`/workspace/geromball/youtube-analytics/`), Fadil's Sponsored Featured Pick slots. | `ingestion`, `taste-gate`, `monetization` |
| **v3 (Self-Learning & Clipper Scale)** | Conversion report ingestion + live Bayesian EPC/CTR self-learning ranker, GEROMBALL Rewards clipper sub-affiliate links (`clip={clipper_id}`), GEROMBBOYS Discord bot (`/cari` + new drop alerts). | `learning`, `router` (clipper SubID), `monetization` |
| **v4 (Community & Tentpoles)** | Community accounts, upvoting & product nominations, automated Indonesian Twin-Date (`10.10`, `11.11`, `12.12`) and Matchday drop hubs, saved collections. | `catalog`, `taste-gate`, Auth layer |
| **v5 (GEROMBALL World Commerce Network)** | Multi-creator external lockers (partner Indo football & lifestyle creators), Pitch Boy native embedded checkout, direct brand self-serve campaign & Featured Pick portal. | `lockers` (multi-tenant), `monetization` |


---

## UI Component Architecture (Apple Storefront v2)

- **`GooeyNav`** (`components/gooey-nav.tsx`): Apple Liquid Glass top navbar (`Picks`, `Talent Lockers`, `Vouched by Indo`, `Anti-Buzzer`), `#0071E3` active pill.
- **`TalentLockerFolder`**: `ProjectFolder` fanning-folder preview with Apple Liquid Glass front flap, 3–5 real product photo cards fanning out on hover/tap, talent avatar, subtitle, and tabular-mono pick count pill.
- **`AnimatedCounter`** (`components/animated-counter.tsx`): Storefront Rupiah Budget Slider (`Rp 100.000`–`Rp 3.000.000+`, `prefix="Rp "`, `separator="."`) filtering the catalog live. **Placement (locked):** (a) top section of the main storefront `/` (Hero, before the Talent Glossary) AND (b) top section of each Talent Locker page `/talent/[slug]`; never inside, beside, or beneath the Talent Glossary folder preview widget.
- **`Faq`** (`components/faq.tsx`): iMessage-style chat-bubble FAQ (`#0071E3` answer bubbles + GEROMBALL mark) on `/about` below the 4-stage Anti-Buzzer bento grid.


---

## 8. Locked 4-Beat Storefront IA & Non-Gamifiable Composite Ranking Engine (v3)

### 8.1 Unified Ranked Storefront IA & 4 Core Categories
- **4-Beat Home Flow:** Tight Hero (3-second concept clarity) → Talent Glossary (interactive Liquid Glass folders straight under Hero) → Unified Ranked Categorized Directory (combining GEROMBALL Talent Picks + `Vouched by Indo` organic picks under explicit `#1 / #2 / #3` ranks per category, with Category Jumps above the directory; the `AnimatedCounter` Rupiah Budget Slider sits in the Hero, before the Talent Glossary) → Compact Anti-Buzzer & FAQ Trust Closer.
- **4 Core Categories:** `Wellness`, `Sleeping`, `Fashion`, `Electronics & Gadgets` (replacing the earlier fragmented 8-tile outcome shelf on Home; outcome tags remain available as secondary metadata/search facets).

### 8.2 Non-Gamifiable Composite Ranking & Upvote Backend (`src/domains/ranking/composite.ts`)
Raw anonymous click counts are trivially hijacked by buzzer agencies or scripts. Ranking MUST be computed from a **Composite Rank Score (0–100)** that preserves zero-login UX for real users while making vote-stuffing mathematically pointless:

1. **Composite Score Formula:**
   - **Base Trust Score (~60% weight):**
     - **Talent Vouch Weight:** Verified GEROMBALL talent usage (higher when multiple talents vouch or long-term usage receipt is attached).
     - **Treg Anti-Buzzer Organic Corroboration:** Count of independent, aged Indonesian accounts vouching for the SKU across platforms with zero burst/template cluster.
   - **Community Upvotes (~40% weight, Wilson-scored):**
     - Uses lower-bound Wilson score confidence interval (with smoothing prior) over **valid, non-quarantined** upvotes so real community demand actively moves items up and down within each category, without allowing an unverified SKU to brute-force past a Talent-vouched + multi-receipt `#1`.
2. **Zero-Login Silent Anti-Gaming Layer (`POST /api/upvotes`):**
   - **Invisible Cloudflare Turnstile:** Verified server-side before accepting any upvote write; zero visible captcha friction for real shoppers.
   - **Hashed Device / IP / Subnet Rate Limits:** Server-side HMAC-SHA256 hash of `(device_fingerprint + ip_prefix + product_id)` enforced in Postgres/Redis — max **1 counted upvote per product per fingerprint**, plus sliding-window **subnet velocity cap** (e.g. max 10 upvotes/hour per `/24` IPv4 or `/48` IPv6 subnet).
   - **Shadow-Discounted Burst Quarantine:** If an SKU receives an anomalous burst (e.g. >25 upvotes in 5 minutes from fresh fingerprints with zero prior page dwell or detail-view telemetry), the API still returns `200 OK` and increments the local UI counter for that session (so bots/buzzers do not realize they were caught), while storing `weight = 0.0` (`quarantined = true`) in `product_upvotes`.
   - **Engagement Weighting:** Upvotes from sessions with verified engagement signals (opened product detail / social receipts, clicked a category/budget filter, or returning visitor cookie) receive `weight = 1.0`; cold single-hit drive-by POSTs are down-weighted (`weight = 0.25`).
3. **Database Schema Addition (`product_upvotes` & `product_rank_snapshots`):**
   - `product_upvotes(id, product_id, voter_hash, subnet_hash, turnstile_ok, engagement_weight, quarantined, created_at)` with unique index on `(product_id, voter_hash)`.
   - Materialized/cached rank recomputation per category (`Wellness`, `Sleeping`, `Fashion`, `Electronics & Gadgets`) every 5 minutes (plus on-demand invalidation when a Talent Pick is published).

### 8.3 Anti-Slop Consumer Copy Rule
Storefront UI never renders middot stat chains, `0% PAID UGC` pills, organic-account counts, or `Composite Score NN/100` footers. Composite Score, Wilson weighting, and anti-buzzer signals are backend-only (`src/domains/ranking/composite.ts`) and may be explained on `/about`; storefront components must not display them. See `DESIGN_SYSTEM.md` §13.3.

### 8.4 Mentormind Editorial Hero, `GrainGradient`, & Navigation Contract
- **Hero Backdrop Component:** `components/grain-gradient.tsx` (WebGL `GrainGradient` shader adapted to Apple Storefront light canvas `#F5F5F7` with soft sky/ice-blue `#DCEBFF` / `#BFDDFD` ambient glows and fine grain; pauses when `prefers-reduced-motion: reduce`).
- **Locked Hero Headline:** `'Worth it'` `[thumb 1]` `[thumb 2]` `products,` / `curated by us.` with 3-column sub-row and 2-card bottom bento (`#0071E3` Budget Slider card on the left; white Talent + Category summary card on the right).
- **Top Nav (`GooeyNav`):** Simplified to 3 items — `Picks`, `Talent Lockers`, `Anti-Buzzer` (`Vouched by Indo` lives inside the unified ranked directory rather than as a separate top-level tab).
- **Category Jump Pills:** `Semua`, `Wellness`, `Sleeping`, `Fashion`, `Electronics & Gadgets` operate as scroll-jump anchors with IntersectionObserver scroll-spy (`Semua` active at top of page). All 4 categories render full `#1 / #2 / #3` ranked sections on both Desktop and Mobile.
