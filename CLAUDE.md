# CLAUDE.md — GEROMBALL Picks Engineering Constitution

You are building **GEROMBALL Picks**, a public, production-grade Indonesian editorial commerce & affiliate curation platform owned by Abdullah Alatas (GEROMBALL / GEROMBALL World).

Read `ARCHITECTURE.md` in full before making structural, schema, routing, or UI decisions.

---

## 1. Non-Negotiable Product & Brand Rules

1. **Unified 4-Beat Storefront Core (Talents + Crowd Combined):**
   - **Beat 1 (Mentormind Editorial Hero + `GrainGradient`):** Shipped dark frosted Liquid Glass **mega-dropdown nav** (`src/components/site/main-nav.tsx` on Radix NavigationMenu, mounted by `site-header.tsx`): `Picks` (link), `Kategori ▾` (680px panel: 4 category rows with icon + one-line blurb, plus a 248px spotlight pick card), `Talent Lockers ▾` (520px panel: 2-column grid of the 9 talents with 40px rounded-square portraits + `Lihat semua {n} talent` with a lucide arrow), `Anti-Buzzer` (link to `/about`), with the outlined `Cari produk` pill (⌘/Ctrl+K `SearchDialog`) on the right; below 768px the pills collapse into a menu button opening a native `<dialog>` bottom **Sheet** (`mobile-nav.tsx`: Picks, Anti-Buzzer, Kategori rows, Talent Lockers grid). Active route = solid green pill with `#052E16` ink; panels open 200ms / close 150ms, opacity + 4px translate only. Dark obsidian `GrainGradient` WebGL backdrop (`components/grain-gradient.tsx`, `#09090B` → `#064E3B` → `#22C55E` subtle emerald aura + fine grain), locked display headline `'Worth it' [thumb 1] [thumb 2] products,` / `curated by us.`, 3-column sub-row (*Barang yang beneran dipake talent GEROMBALL dan direkomendasiin warganet Indonesia.* + `Lihat Ranking ↓`), and 2-card bottom hero bento (green `#22C55E` `AnimatedCounter` Rupiah Budget Slider card with `#052E16` ink left + dark `#141417` 9-Talent / 4-Category card right).
   - **Beat 2 (Talent Glossary):** Interactive Apple Liquid Glass `TalentLockerFolder` row for the 9 GEROMBALL Talents (`Ole Alatas`, `Hanif Thamrin`, `Basya`, `Karim Nasar`, `Ali Reds History`, `Bang Gundo`, `Dolly`, `Hasan`, `Nuggy`) + **Pitch Boy** native picks, straight after the hero. Each dark Liquid Glass folder flap shows a **large rounded-square talent portrait** (`60×64px` desktop / `52×56px` mobile, `14px` radius, `object-fit: cover`, subtle 1px border) anchored left across the full flap height beside name, focus line, picks pill, and `Buka Locker →`. Never shrink back to tiny circular avatars.
   - **Beat 3 (Unified Ranked Storefront Directory):** Combines **both** Talent Picks and **"Vouched by Indo"** Treg-verified crowd picks across **all 4 locked categories** (`Wellness`, `Sleeping`, `Fashion`, `Electronics & Gadgets`) as full `#1 / #2 / #3` ranked sections on both Desktop and Mobile, with modest square photos (`82px` desktop / `64px` mobile), inline origin pills, interactive Upvote pills, and green `#22C55E` `Beli` CTAs with bold `#052E16` text. Category pills (`Semua`, `Wellness`, `Sleeping`, `Fashion`, `Electronics & Gadgets`) act as scroll-jump anchors with scroll-spy (`Semua` active at top of page); the Budget Slider lives in the Hero and at the top of `/talent/[slug]`.
   - **Beat 4 (Compact Trust Closer):** Anti-Buzzer & Anti-Bot ranking strip + chat-bubble `Faq`.
2. **4 Core Storefront Categories:**
   `Wellness`, `Sleeping`, `Fashion`, `Electronics & Gadgets` (with explicit `#1 / #2 / #3` ranking per category driven by Composite Score: ~60% Base Trust [Talent Vouch + Treg Anti-Buzzer organic corroboration] + ~40% Wilson-scored Community Upvotes protected by invisible Cloudflare Turnstile, hashed device/IP/subnet limits, shadow-discounted burst quarantine, and engagement weighting).
3. **4 Rupiah Price Tiers:**
   `Di bawah Rp100rb`, `Rp100–300rb`, `Rp300rb–1jt`, `Di atas Rp1jt`.
4. **Indonesian Copy Register:**
   Use semi-formal Indonesian consumer brand copy (Gojek / Tokopedia / Traveloka): short active sentences, everyday words, clear value. Never stiff formal bureaucratic Indonesian, never sloppy slang.
5. **Flexible Visual Palette (IMPORTANT):**
   - This site is **NOT** restricted to black-and-white / monochrome.
   - All visual styling MUST use semantic CSS custom properties in `src/styles/tokens.css` mapped into Tailwind `@theme`. Never hardcode raw hex/rgb colors inside components.
   - The palette and type pairing are **locked** to **Apple-grade Dark Mode + Green 3rd accent** in `DESIGN_SYSTEM.md` §0A (23 Dec 2026): `#09090B` obsidian canvas; `#141417` / `#1C1C1E` 18–24px elevated cards with a 1px `rgba(255,255,255,0.08)` specular border and soft dark shadows; dark Liquid Glass (`rgba(26,26,30,0.78)` + blur, `rgba(255,255,255,0.14)` top specular edge) for the nav shell (`.nav-shell`), the mega-dropdown panels (`.nav-panel`, `--glass-panel`) and `TalentLockerFolder` flaps; ink `#F5F5F7` / `#A1A1AA` / `#71717A`; **green accent `#30D158` / `#22C55E` replaces `#0071E3` blue everywhere** (nav active pill, active category pill, upvoted state, `Beli`, hero CTA, Filter Budget cards), with bold `#052E16` text on solid green (never white on green); links and `Buka Locker →` in `#4ADE80`. `Plus Jakarta Sans` + `JetBrains Mono` tabular-nums — NO `Instrument Serif`. Component defaults: `Faq` `accent="#22C55E"`. Integrate the bespoke components: the Liquid Glass mega-dropdown nav (replaces the retired 3-item `GooeyNav`; `components/gooey-nav.tsx` stays in the repo as a standalone segmented control, `activeColor="#22C55E"`, but is not the site header), `TalentLockerFolder` Liquid Glass fanning folders with product photos, `AnimatedCounter` Rupiah budget slider, `Faq` iMessage chat-bubble FAQ, and the overlapping `ProductTestimonyCard` (§1.10).

6. **Anti-Slop Consumer Copy Rule (locked):** Never generate Claude-esque micro-copy in consumer UI: no middot-chained stat strings (`4 kategori inti · 48 barang terkurasi · Update harian`), no `✓ 0% PAID UGC` / `1.842 akun organik` trust pills, no monospace debug/formula footers on cards (`Tokopedia Official · Composite Score 96/100 · Talent Vouch + Organik + Upvote`), no `· N akun organik` tails on origin pills, no `TOP PICK` eyebrows, no decorative uppercase mono eyebrows. Ranked cards show only: rank, photo, title + 1-line human vouch, one quiet origin pill (`Ole's Pick` / `Vouched by Indo`), `▲` upvote pill (upvoted = green tint, not a second solid button), price, green `Beli`. Ranking formulas and counts stay in the backend and `/about` methodology only. Full rule: `DESIGN_SYSTEM.md` §13.3.
7. **Budget Slider Placement (locked):** the `AnimatedCounter` Rupiah Budget Slider appears in exactly two places: (a) the top section of the main storefront `/` (Hero, before the Talent Glossary) and (b) the top section of each Talent Locker page `/talent/[slug]`. Never inside, beside, or beneath the Talent Glossary folder preview widget.
8. **Category Composition & Hard Cap (locked 23 Dec 2026):** each of the 4 core categories holds **8–12 curated items** (30–48 total), split **~60–70% GEROMBALL Talent Picks / ~30–40% manually approved "Vouched by Netizens" picks** (consumer pill label stays `Vouched by Indo`). Once a category is at 12, a new entry must **displace** an existing one (lowest composite rank in the same origin bucket by default). The mix is enforced in `src/domains/taste-gate/queue.ts` and shown as the mix meter in `/admin/queue`.
9. **Scrapers Are Radar-Only (locked):** Treg/YT miners NEVER auto-publish. Every candidate lands in `/admin/queue` only after the 4 anti-over-dumping gates in `src/domains/ingestion/authenticity.ts`: (a) cross-platform triangulation across ≥2 independent surfaces (never TikTok-only), (b) ≥30-day time-spread check that kills 48h buzzer spikes, (c) mandatory regret/zonk counter-scrape (`nyesel`, `overrated`, `rusak`, `zonk`) shown beside the praise, and (d) the human taste gate (official Indo store availability, price-to-value, reputation). Publishing requires an explicit Approve/Displace by an authenticated editor.
10. **V1 Conversion & Ops Surfaces (locked):** Product Detail Drawer on the storefront + crawlable `/p/[slug]`, both led by the overlapping **`ProductTestimonyCard`** (`src/components/product/product-testimony-card.tsx`: product photo with a floating testimony card carrying the verbatim quote carousel, source link and `Skip kalau…`; `layout="split"` on `/p/[slug]` = card pulls −64px over the photo side-by-side from `md` up and overlaps vertically below; `layout="stacked"` in the drawer = card rises over the photo's lower edge; all slides share one grid cell so controls never move, ←/→ keys cycle) (Product JSON-LD, `Skip kalau…` caveat, verbatim source quotes with links, multi-marketplace `Beli` via `/go/[slug]?via=`, episode provenance, cheaper/upgrade alternative, 1-tap `Link rusak / harga beda?` report); clip deep-links `/ep/[slug]` and `?drop=[slug]` on `/` and `/talent/[slug]`; instant fuzzy Indonesian search (`Cari produk`, Cmd/Ctrl+K) with a zero-result `Belum ada? Request buat kita cek` form (`/api/requests`); indexable `/c/[slug]`; `opengraph-image.tsx`, `robots.ts`, `sitemap.ts`; 1-screen `/admin/queue` behind a signed httpOnly admin cookie; hardened `/go/[slug]` (DB-only destinations, host allowlist, `src`/`ref`/`cat`/`clip` attribution, optimizer failover); `/api/cron/link-health` (bearer `CRON_SECRET`, Telegram alert hook). Full spec: `ARCHITECTURE.md` §9.

---

## 2. Installed Engineering & UI Skills (`.claude/skills/`)

Load and follow the relevant local skill BEFORE writing code in its domain:

| Skill Directory | When You MUST Load & Follow It |
| :--- | :--- |
| `.claude/skills/nextjs-app-router-patterns` | Designing routes, RSC/Client boundaries, ISR, Route Handlers, streaming, error/loading states. |
| `.claude/skills/vercel-react-best-practices` | Writing or refactoring React/Next.js components, eliminating waterfalls, optimizing bundle size & caching. |
| `.claude/skills/frontend-design` | Crafting distinctive, editorial commerce UI (never generic SaaS templates). |
| `.claude/skills/web-design-guidelines` | Auditing responsive layout, mobile ergonomics, typography, contrast, and accessibility. |
| `.claude/skills/supabase-postgres-best-practices` | Designing or changing ANY Postgres table, index, partition, migration, or query. |
| `.claude/skills/seo` | Implementing metadata, `@vercel/og` cards, JSON-LD (`ItemList`/`Product`), `sitemap.ts`, `robots.ts`. |
| `.claude/skills/security-and-hardening` | Building `/go/[slug]`, API routes, Zod validation, rate limiting, CSP/security headers, webhooks. |
| `.claude/skills/verification-before-completion` | Before claiming ANY feature, fix, or build is complete — run checks and verify actual output. |
| `.claude/skills/stageshow` | **UI composition:** faux-UI stills (e.g. /about anti-buzzer receipt), bento grids, framing/crops, hierarchy and restraint, story motion. Read `references/craft.md`, `framing.md`, `bento.md`. |
| `.claude/skills/improve-ui` | **UI critique & refinement:** run read-only layout, hierarchy, contrast, and polish evals (`IMPROVE_UI_EVAL.md`) before shipping or rebuilding UI surfaces. |
| `.claude/skills/make-interfaces-feel-better` | **Micro-UI details:** concentric radii, optical alignment, borders vs shadows, image outlines, press/hover/focus, stable targets, icon swaps, tabular numbers. Use `review.md` for UI polish reviews. |
| `.claude/skills/emil-design-eng` | **Motion taste & component feel:** frequency/purpose gate, easing curves, origin-aware popovers, tooltip timing. |
| `.claude/skills/animate` | **Before writing ANY animation:** run its build sequence (should it animate? why? tool, properties, easing/duration, interruption, reduced motion). |
| `.claude/skills/review-animations` | **Reviewing motion in a diff** against the ten non-negotiable standards (`STANDARDS.md`). |

---

---

## 3A. UI Foundation & Micro-UI Craft Constitution (read `DESIGN_SYSTEM.md` before ANY UI work)

- **`DESIGN_SYSTEM.md` is binding for every UI decision.** Every micro decision (radius, edge, spacing, state, motion) must have a stated reason mapped to a source rule.
- **Free, self-sufficient V1 foundation:** **coss ui** (Base UI + Tailwind, MIT) via the shadcn CLI — `npx shadcn@latest add @coss/<component>` — as the primary accessible primitive layer; shadcn/ui tooling as mechanism/fallback. Retheme to our tokens; never hardcode colors.
- **Motion restraint (Emil Kowalski) first:** keyboard and high-frequency interactions (filter chips, hover rows, search) get no or near-imperceptible motion; UI motion < 300ms, `ease-out` curves from tokens, never `ease-in`, never `scale(0)`, transform/opacity only, reduced motion always handled.
- **Micro-detail (Jakub Krehel):** keep targets still across states, concentric radii where insets are shared, borders for structure and shadows for elevation, inset photo outlines, 44px touch targets, hover gated to fine pointers.
- **Composition (Benji Taylor stageshow):** say each thing once (image wells never repeat the title beneath), one hero per composition, bento grids mix tile kinds with contrasting neighbors, crop only filler.
- **Completeness:** every component ships the states in `DESIGN_SYSTEM.md` §9 (hover, focus, active, loading, disabled, empty, error, success) — adapted from designsystemchecklist.com.
- **Bencho MCP is an optional future Pro plug-in, not a dependency.** V1 builds rolling counters, toast stacks, icon swaps and card transitions locally with coss ui/CSS. No UI sounds in V1.

---

## 3. Architecture & Code Discipline

- **Thin `src/app/`, Rich `src/domains/`:** Keep SQL, Drizzle queries, ranking math, affiliate routing, and telemetry logic inside `src/domains/<domain>/`. Never query the DB directly inside Client Components or bury business rules in JSX.
- **Strict TypeScript:** `strict: true`, `noUncheckedIndexedAccess: true`. No `any`, no silent `catch {}`. Validate all external inputs and environment variables with Zod.
- **Revenue-Maximizing Affiliate Route Optimizer:** Every submitted or scraped product MUST run through `src/domains/affiliate/optimizer.ts` to compute Net Expected Payout per Order (IDR) across Pitch Boy (~45%), Direct Brand (15–30% uncapped), TikTok Shop (uncapped), Shopee Komisi XTRA (uncapped seller XTRA + capped base), Involve Asia/Zalora/Blibli, and Tokopedia (Rp20K cap). Auto-select the highest-Rp/order primary + fallback route, explicitly flag cap traps (e.g., Shopee non-XTRA Rp10K cap on >Rp200K SKUs), and never accept raw redirect URLs in `/go/[slug]` — always resolve from the DB allowlist.
- **Anti-Buzzer & Paid-UGC Authenticity Gate:** Every Treg-scraped recommendation MUST pass `src/domains/ingestion/authenticity.ts` (hard-reject affiliate shortlinks/buzzer phrases, cross-account template & burst detection, account credibility heuristics, and LLM substance scoring 0–100). Require ≥3 independent high-authenticity organic accounts with zero buzzer cluster before graduating to the Telegram taste-gate queue.
- **15-Second Talent Intake UX:** Maintain a clean, mobile-first `/admin/intake` flow (`POST /api/admin/intake`, same signed admin cookie as `/admin/queue`) plus the Telegram shoot-day drop (`POST /api/webhooks/telegram-intake`: constant-time `X-Telegram-Bot-Api-Secret-Token` check, fail-closed 503 in production without `TELEGRAM_INTAKE_SECRET`, `TELEGRAM_ALLOWED_USER_IDS` allowlist; setup in `INTAKE_SETUP.md`). Both write Talent Picks (`origin: talent`, `status: ready_for_review`) into `.data/queue-candidates.json`; Treg radar output joins the same file via `npm run ingest:treg` (`scripts/ingest-treg.mjs`). Nothing in that file is ever published without an editor Approve/Displace. Producers or talents can log an item in ~15 seconds and immediately see the live Affiliate Route Optimizer payout comparison.
- **Self-Learning First-Class:** Every card impression and `/go/[slug]` click must emit structured, bot-filtered, privacy-safe telemetry (`ref`, `src`, `cat`, `clip`). Keep ranking pure and unit-tested inside `src/domains/learning/`.
- **Existing GEROMBALL Integration:** The YouTube comment demand miner integrates with the existing YouTube Data API v3 setup in `/workspace/geromball/youtube-analytics/`. Never duplicate or expose credentials.

---

## 4. Mandatory Verification Gate (Before Reporting Done)

Never claim a milestone is complete without running and inspecting:
```bash
npm run typecheck
npm run lint
npm run test
npm run build
```
For any UI change, also verify rendered mobile (390px) and desktop (1440px) views, the §9 component states, focus-visible and reduced-motion paths, plus `/go/[slug]` redirect headers and telemetry persistence.
