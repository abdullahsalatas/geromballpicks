# CLAUDE.md — GEROMBALL Picks Engineering Constitution

You are building **GEROMBALL Picks**, a public, production-grade Indonesian editorial commerce & affiliate curation platform owned by Abdullah Alatas (GEROMBALL / GEROMBALL World).

Read `ARCHITECTURE.md` in full before making structural, schema, routing, or UI decisions.

---

## 1. Non-Negotiable Product & Brand Rules

1. **Unified 4-Beat Storefront Core (Talents + Crowd Combined):**
   - **Beat 1 (Mentormind Editorial Hero + `GrainGradient`):** Simplified 3-item Apple Liquid Glass `GooeyNav` (`Picks`, `Talent Lockers`, `Anti-Buzzer`), soft Apple-tinted `GrainGradient` WebGL backdrop (`components/grain-gradient.tsx`, `#F5F5F7` canvas with `#DCEBFF` / `#BFDDFD` ambient glows), locked display headline `'Worth it' [thumb 1] [thumb 2] products,` / `curated by us.`, 3-column sub-row (*Barang yang beneran dipake talent GEROMBALL dan direkomendasiin warganet Indonesia.* + `Lihat Ranking ↓`), and 2-card bottom hero bento (`#0071E3` `AnimatedCounter` Rupiah Budget Slider card left + clean white 9-Talent / 4-Category card right).
   - **Beat 2 (Talent Glossary):** Interactive Apple Liquid Glass `TalentLockerFolder` row for the 9 GEROMBALL Talents (`Ole Alatas`, `Hanif Thamrin`, `Basya`, `Karim Nasar`, `Ali Reds History`, `Bang Gundo`, `Dolly`, `Hasan`, `Nuggy`) + **Pitch Boy** native picks, straight after the hero.
   - **Beat 3 (Unified Ranked Storefront Directory):** Combines **both** Talent Picks and **"Vouched by Indo"** Treg-verified crowd picks across **all 4 locked categories** (`Wellness`, `Sleeping`, `Fashion`, `Electronics & Gadgets`) as full `#1 / #2 / #3` ranked sections on both Desktop and Mobile, with modest square photos (`82px` desktop / `64px` mobile), inline origin pills, interactive Upvote pills, and `#0071E3` `Beli` CTAs. Category pills (`Semua`, `Wellness`, `Sleeping`, `Fashion`, `Electronics & Gadgets`) act as scroll-jump anchors with scroll-spy (`Semua` active at top of page); the Budget Slider lives in the Hero and at the top of `/talent/[slug]`.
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
   - The palette and type pairing are **locked** to the **Apple Store Storefront** visual system in `DESIGN_SYSTEM.md` (`#F5F5F7` canvas, `#FFFFFF` 20–24px softly elevated cards, `#000000`/`#1D1D1F` dark contrast feature cards, `#0071E3` full-pill CTAs, `#0066CC` links, `#BF4800` micro eyebrows, `#1B7F4B` verified organic green, `#B25E09` cap-trap amber; `Plus Jakarta Sans` + `JetBrains Mono` tabular-nums — NO `Instrument Serif`). Integrate all 4 bespoke components (`GooeyNav` Liquid Glass navbar, `TalentLockerFolder` Liquid Glass fanning folders with product photos, `AnimatedCounter` Rupiah budget slider, and `Faq` iMessage chat-bubble FAQ).

6. **Anti-Slop Consumer Copy Rule (locked):** Never generate Claude-esque micro-copy in consumer UI: no middot-chained stat strings (`4 kategori inti · 48 barang terkurasi · Update harian`), no `✓ 0% PAID UGC` / `1.842 akun organik` trust pills, no monospace debug/formula footers on cards (`Tokopedia Official · Composite Score 96/100 · Talent Vouch + Organik + Upvote`), no `· N akun organik` tails on origin pills, no `TOP PICK` eyebrows, no decorative uppercase mono eyebrows. Ranked cards show only: rank, photo, title + 1-line human vouch, one quiet origin pill (`Ole's Pick` / `Vouched by Indo`), `▲` upvote pill, price, `Beli`. Ranking formulas and counts stay in the backend and `/about` methodology only. Full rule: `DESIGN_SYSTEM.md` §13.3.
7. **Budget Slider Placement (locked):** the `AnimatedCounter` Rupiah Budget Slider appears in exactly two places: (a) the top section of the main storefront `/` (Hero, before the Talent Glossary) and (b) the top section of each Talent Locker page `/talent/[slug]`. Never inside, beside, or beneath the Talent Glossary folder preview widget.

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
- **15-Second Talent Intake UX:** Maintain a clean, mobile-first `/admin/intake` flow (plus Telegram shoot-day photo/voice-note drop) so producers or talents can log an item in ~15 seconds and immediately see the live Affiliate Route Optimizer payout comparison.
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
