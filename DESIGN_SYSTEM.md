# GEROMBALL Picks — Apple Storefront Dark Mode Visual Identity & Micro-UI Craft Constitution (v3)

> **Status:** LOCKED — Dark Mode + Green Accent Override (23 Dec 2026, Abdullah). Supersedes the light `#F5F5F7` / `#0071E3` Apple Storefront palette (archived in `paper-exports/pre-dark/`) and the earlier Warm Archival Ivory serif palette.
> **Waves 1–2 (30 Dec 2026, Abdullah):** spacing, radius, hairline, elevation, state and type tokens (§2, §3.4, §4), lucide-only icons (§5), one selected green, rb/jt Rupiah, semi-formal `kamu`/`kami`. Source: `design-plans/design-system-audit-2026-12-28.md`.
> **Paper File (v2 Apple Storefront — all 6 artboards rebuilt & verified):** https://app.paper.design/file/01MADF61QQTP38QFAND1ZXEBPN/Pa1
> **Build Foundation:** `coss ui` (Base UI + Tailwind) + `shadcn/ui` + bespoke interactive components (Liquid Glass mega-dropdown nav, `TalentLockerFolder`, `AnimatedCounter`, `Faq`, `ProductTestimonyCard`).

---

## 0A. Locked Dark Mode + Green Accent Semantic Tokens (`src/styles/tokens.css`)

```css
:root {
  color-scheme: dark;

  /* Surfaces — Apple-grade Dark Mode */
  --surface-canvas: #09090B;        /* Deep obsidian canvas */
  --surface-card: #141417;          /* Elevated card (18-24px radius) */
  --surface-card-raised: #1C1C1E;   /* Raised card: #1 ranked row, trust closer */
  --surface-subtle: #1C1C1E;        /* Neutral pill / upvote track */
  --surface-well: #232327;          /* Origin pills, count pills, avatar "+N" disc */
  --folder-tab: #26262B;            /* TalentLockerFolder tab */
  --folder-back: #1E1E22;           /* TalentLockerFolder back panel */
  --folder-card-edge: #2A2A2F;      /* 2px edge on fanned product photos */
  --hairline: rgba(255, 255, 255, 0.08);         /* 1px structure on every card (alias --border-specular) */
  --hairline-panel: rgba(255, 255, 255, 0.12);   /* Floating panels (alias --glass-panel-border) */
  --hairline-strong: rgba(255, 255, 255, 0.14);  /* Portrait / thumbnail outlines, outlined pills (alias --border-strong) */

  /* Dark Apple Liquid Glass (nav shell, mega-dropdown panels & TalentLockerFolder front flap) */
  --glass-bg: rgba(26, 26, 30, 0.78);            /* + backdrop-filter: blur(18-20px) saturate(140%) */
  --glass-edge: var(--hairline-strong);          /* Crisp top specular edge (border-top-color) */
  --shadow-glass: 0 1px 0 var(--glass-edge) inset, 0 10px 28px rgba(0, 0, 0, 0.5);

  /* Ink */
  --ink-primary: #F5F5F7;           /* Headlines & primary text (18.3:1 on canvas) */
  --ink-secondary: #A1A1AA;         /* Body continuation, vouches, roles (7.8:1) */
  --ink-muted: #71717A;             /* Large / non-essential only (4.1:1 — never small body text) */

  /* 3rd Accent — Vibrant Refined Green (replaces #0071E3 blue everywhere) */
  --accent: #22C55E;                /* The Beli action only (+ Budget card gradient, Faq answer bubble) */
  --accent-bright: #30D158;         /* EVERY selected state: nav active pill, jump/filter chips, report chip, featured pick-count pill, testimony dot, mobile-menu active row; plus the hero CTA */
  --accent-link: #4ADE80;           /* Links and states only: inline links, Buka Locker, Lihat semua, upvoted text, focus ring. Never on static labels. */
  --accent-ink: #052E16;            /* Bold text ON green (6.5:1 on #22C55E, 7.4:1 on #30D158) — never white on green (2.3:1) */
  --accent-deep: #064E3B;           /* Deep emerald: GrainGradient mid stop, photo-well gradient */
  --accent-tint: rgba(48, 209, 88, 0.14);        /* Upvoted pill / active tag fill */
  --accent-tint-border: rgba(48, 209, 88, 0.38);
  --accent-rank-border: rgba(48, 209, 88, 0.30); /* 1.5px border on #1 ranked rows */

  /* Semantic states (dark-tuned; /about + /admin only) */
  --accent-verified: #30D158;       /* Anti-Buzzer verified organic & Route Optimizer winner */
  --accent-verified-soft: rgba(48, 209, 88, 0.14);
  --accent-captrap: #F5A524;        /* Shopee Rp10K / Tokopedia Rp20K cap-trap warning */
  --accent-captrap-soft: rgba(245, 165, 36, 0.14);
  --accent-quarantine: #FF453A;     /* Buzzer burst quarantine alert */
  --accent-quarantine-soft: rgba(255, 69, 58, 0.14);

  /* Elevation — soft dark shadows + 1px specular border (borders = structure, shadows = elevation) */
  --shadow-card: 0 1px 0 rgba(255, 255, 255, 0.03) inset, 0 10px 30px rgba(0, 0, 0, 0.45);
  --shadow-row: 0 4px 16px rgba(0, 0, 0, 0.35);
  --shadow-accent: 0 12px 32px rgba(34, 197, 94, 0.22);

  /* Typography — Plus Jakarta Sans throughout, JetBrains Mono for numbers (scale in §4) */
  --font-sans: "Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace; /* Tabular-nums Rupiah & metrics */
}
```

**Green usage rules (locked):**
- Solid green fills carry **bold `#052E16` text**. White text on green is banned (2.3:1).
- **One green per job:** solid `--accent-bright` = something is *selected*; solid `--accent` = the `Beli` action. Tints (`--accent-tint` + `--accent-link`) = an active state that is not a selection (upvoted, budget filter on).
- **One solid green action per ranked row:** `Beli`. The upvoted `▲` pill uses the green *tint* (`--accent-tint` + `--accent-link` text), so it reads as a state, not a second button.
- Links on dark surfaces use `--accent-link` (`#4ADE80`); never the old `#0066CC`.
- The Filter Budget card is the single solid-green tile in each hero bento (punctuation tile, stageshow bento rule 10).

## 0B. Mandatory Custom Interactive Components

1. **Liquid Glass Mega-Dropdown Nav (`src/components/site/main-nav.tsx` + `mobile-nav.tsx`, mounted in `site-header.tsx`) — shipped 23 Dec 2026, replaces the 3-item `GooeyNav`:**
   - **Desktop (≥768px):** centred dark frosted pill shell (`.nav-shell`: `--glass-bg` `rgba(26,26,30,0.78)`, `backdrop-filter: blur(20px) saturate(140%)`, `--glass-edge` top specular edge) built on Radix `NavigationMenu` (`delayDuration={120}`, full keyboard + roving focus). Items: `Picks` (link `/`), `Kategori ▾`, `Talent Lockers ▾`, `Anti-Buzzer` (link `/about`). Logo `G` mark left (`<GMark>`, `src/components/ui/g-mark.tsx`, shared with the FAQ avatar and mirrored by `src/app/icon.svg`); outlined `Cari produk` pill with `⌘K` / `Ctrl K` kbd hint right (opens `SearchDialog`).
   - **Pills:** 36px tall, `text-sm` (13px) semibold. Active route = solid `--accent-bright` green with bold `--accent-ink` `#052E16` (the one selected green); open trigger = quiet `--state-hover` wash. Colour-only transition, no movement (high-frequency control, §6.1); chevron rotates with the panel.
   - **Mega-dropdown panels (`.nav-panel`):** `--glass-panel` `rgba(20,20,24,0.92)` + `blur(24px) saturate(150%)`, `--hairline-panel`, `22px` radius (`rounded-panel`), `8px` padding, rows `14px` radius (concentric 22 − 8). `Kategori` = 680px, 4 category rows (lucide icon tile + name + one-line blurb from `nav-meta.ts`) beside a 248px spotlight pick card (photo, name, vouch, price). `Talent Lockers` = 520px, 2-column grid of the 9 talents with 40px rounded-square portraits + `Lihat semua {n} talent` with a lucide `ArrowRight` in `--accent-link` (count always from data). Enter 200ms / exit 150ms (`--dur-menu-in/out`), opacity + 4px `translateY` only, `ease-out`; a transparent `::before` strip bridges the pointer gap.
   - **Mobile (<768px):** pills hidden; a 44px menu button opens a native `<dialog>.showModal()` bottom **Sheet** reusing the product drawer's `overlay drawer` styles (focus trap, Esc, inert page, focus restore, 260ms in / 200ms out, reduced motion = fade): `Picks` + `Anti-Buzzer` rows, `Kategori` rows (≥56px), `Talent Lockers` portrait grid (portraits at the locked 14px radius). Close = the shared `CloseButton` (44px, lucide `X`). `Cari produk` stays a 44px icon button in the header.
   - The old `components/gooey-nav.tsx` remains as a standalone segmented control (`activeColor="#22C55E"`, `activeLabelColor="#052E16"`) and is not used for site navigation.
2. **`TalentLockerFolder` (`ProjectFolder` fanning-folder pattern):**
   - Used in the Home Talent Lockers section and Talent Locker index.
   - Dark frosted Apple Liquid Glass front flap (`border-radius: 20px` desktop / `16px` mobile, `--glass-bg` `rgba(26,26,30,0.78)` + blur, crisp `rgba(255,255,255,0.14)` top specular edge, soft dark shadow over `#09090B`). Back panel `--folder-back`, tab `--folder-tab`, both with a 1px `--border-specular` edge.
   - Holds **3–5 real product photo cards** tucked inside at rest that fan out smoothly on hover/tap (`-10deg / 0deg / +10deg`, spring ease-out `<300ms`, zero motion under `prefers-reduced-motion`).
   - **Large rounded-square talent portrait (locked):** `60×64px` desktop / `52×56px` mobile, `border-radius: 14px`, `object-fit: cover`, 1px `--border-strong` outline, anchored on the left of the flap and spanning the full flap content height. The old 32px circular avatar is retired: faces must read at a glance and the flap has zero dead lower space.
   - Flap metadata column (right of the portrait): name (`Ole Alatas`, `Karim Nasar`, `Basya`, etc.) + short role (e.g. `Wellness, EDC & Fit`; no `· Updated today` tail) top-left, `14 picks` tabular-mono count pill top-right (solid `#30D158` + `#052E16` on the previewed folder, neutral `--surface-well` on the rest), and `Buka Locker` + lucide `ArrowRight` (16px, stroke 2) in `#4ADE80` along the bottom edge.
   - Flap height: `90px` desktop (`13px` padding) / `76px` mobile (`10px` padding), so the portrait fills it exactly.
3. **`AnimatedCounter` (`components/animated-counter.tsx`) — Instant Rupiah Budget Slider:**
   - **Placement (locked):** (a) top section of the main storefront `/` (in the Hero, before the Talent Glossary) AND (b) top section of each Talent Locker page `/talent/[slug]`. Never inside, beside, or beneath the Talent Glossary folder preview widget, and the slider is never in the category jump bar.
   - **Budget status chip (approved 30 Dec 2026, UX-07):** when the budget is below max, the sticky jump bar shows one removable status chip at its right edge, `Budget s.d. Rp 500rb` + lucide `X` (the `Budget s.d.` prefix hides below 640px so the category chips keep room; the accessible name keeps it). Tapping it resets the filter. It is a status, never a slider, and it only renders while a filter is active.
   - Uses `AnimatedCounter` with `prefix="Rp "` and `separator="."` (rolling tabular digits, full price like `Rp 1.500.000`) synced to a range slider from `Rp 100rb` to `Rp 5jt+` (range labels via `formatRupiahCompact`) with live matching-item count badge.
4. **`Faq` (`components/faq.tsx`) — iMessage-Style Chat-Bubble FAQ:**
   - Placed on `/about` directly below the 4-stage Anti-Buzzer bento grid.
   - Question pills on dark surfaces expanding into `#22C55E` green answer bubbles with `#052E16` text (component defaults `accent="#22C55E"`, `accentInk="#052E16"`) paired with the GEROMBALL `G` mark avatar (`<GMark shape="circle">`). Motion: 200ms ease-out tween from `scale(0.96)` + 6px; no springs (§6.2).

---

# GEROMBALL Picks — Micro-UI Craft Constitution & Design System

> **Status:** Revamped 23 Dec 2026 — supersedes the previous "Anti-Slop UI Craft Rules" as the binding UI spec for the V1 build.
> **Paper File:** https://app.paper.design/file/01MADF61QQTP38QFAND1ZXEBPN/Pa1
> **Palette Direction:** SUPERSEDED. The binding palette is the Dark Mode + Green accent in §0A. §2 now holds the Waves 1–2 scale tokens (30 Dec 2026); the old light-palette token block is gone. Map any remaining micro-rule onto §0A colours and §2 scales.
> **Build foundation (free, self-sufficient V1):** **coss ui** (Base UI + Tailwind, MIT, shadcn-registry compatible) as the primary primitive layer, **shadcn/ui** CLI/registry tooling, and our own tokens. **Bencho MCP is an optional future Pro plug-in**, never a V1 dependency.

---

## 0. Sources of Truth (load the skill, don't work from memory)

| Source | Where installed | Governs |
| :--- | :--- | :--- |
| Benji Taylor — **stageshow** | `.claude/skills/stageshow/` (SKILL.md + `references/{craft,framing,bento,motion,choreography,annotations,verify,review,rehearse}.md`) | Faux-UI stills, editorial compositions, bento grids, framing/crops, hierarchy, story motion |
| Jakub Krehel — **make-interfaces-feel-better** | `.claude/skills/make-interfaces-feel-better/` (SKILL.md + `surfaces, typography, animations, interactions, icons, feedback, performance, review`.md) | Micro-details: concentric radii, optical alignment, shadow-as-border, image outlines, press/hover/focus, icon swaps, stable targets |
| Emil Kowalski — **emil-design-eng**, **animate**, **review-animations** (free, `emilkowalski/skills`) + essay *You Don't Need Animations* | `.claude/skills/emil-design-eng/`, `.claude/skills/animate/`, `.claude/skills/review-animations/` | Motion restraint: frequency gate, purpose gate, easing/duration budgets, interruptibility, reduced motion |
| **coss ui** (https://coss.com/ui) | Installed at build time via `npx shadcn@latest add @coss/<component>` (registry `https://coss.com/ui/r/<name>.json`) | Accessible Base UI primitives: Button, Toggle Group, Segmented Control, Menu, Select, Combobox, Dialog, Drawer, Sheet, Popover, Tooltip, Toast, Tabs, Field/Form, Number Field, Meter, Progress, Skeleton, Empty, Avatar, Badge, Card, Frame |
| **Design System Checklist** (https://designsystemchecklist.com) | §9 below (state/edge-case matrix) | Completeness of states per component |
| **transitions.dev** (free tier) | Optional reference only, §6.6 | A few micro-transition recipes (icon swap, success check, tabs sliding, toast) — only where they pass the motion gate |
| ui-skills.com | Catalog only | Its relevant entries (Jakub's better-ui, Emil's improve-animations, Anthropic frontend-design) are already covered by the installed skills; nothing extra adopted to avoid duplication |
| **Bencho MCP** (https://bencho.dev/api/mcp?key=…) | Not connected (Pro) | Optional future plug-in: blocks/sounds may replace a slot in §8 **only if** the replacement passes every rule here |

**Precedence when sources disagree:** (1) accessibility & the state checklist → (2) Emil's restraint gate ("should it animate at all?") → (3) Jakub's micro-detail rules → (4) stageshow's composition rules → (5) optional recipes (transitions.dev, Bencho). Deliberate existing conventions (warm paper palette, hairline print rules) win over a preference from any skill.

---

## 1. The Core Principle: Every Micro Decision Has a Reason

Before shipping any UI element, the builder must be able to answer, in one line each:

1. **What does the eye land on first, and is it the thing that matters?** (stageshow: "the heaviest marks sit on what the story is about")
2. **Is this said once?** No signal repeated in header, badge, and every row (stageshow "say it once").
3. **What happens in every state?** hover, focus, press, release, cancel, disabled, loading, empty, error, success (Jakub #1; Design System Checklist).
4. **Does anything move when content changes?** Neighbors must stay still (Jakub #2).
5. **Should this animate at all, and why?** Frequency + purpose gate (Emil).
6. **What does the eye see vs. the box?** Optical alignment, concentric corners, glyph weight (Jakub #5).
7. **What job does this edge do?** Border = structure/state; shadow = elevation; outline = photo edge (Jakub #6).
8. **Does it survive the content that breaks examples?** Long Indonesian product names, 390px, Rp1.000.000 vs Rp99.000, a count gaining a digit (Jakub #7).

---

## 2. Scale Tokens (`src/styles/tokens.css`), Waves 1–2, 30 Dec 2026

Colour tokens live in §0A. This section is the binding scale for space, shape, edges, elevation and state. Scale tokens are Tailwind theme keys (`@theme static` in `tokens.css`), so the utility name *is* the token: `rounded-md`, `text-sm`, `p-card`, `gap-rows`, `max-w-page`. Tailwind's default radius and type scales are cleared, so an off-scale value must be typed as an arbitrary value and stands out in review. **Never hand-type `rounded-[Npx]`, `text-[Npx]` or a raw `rgba()` in a component.**

### 2.1 Spacing
| Token (utility) | Value | Job |
| :--- | :--- | :--- |
| `--space-1 … --space-16` (`p-1 … p-16`) | 4pt scale: 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64 | Raw scale = Tailwind numeric spacing |
| `--spacing-gutter-sm/md/lg` (`px-gutter-*`) | 20 / 40 / 100px | Page gutter <768 / ≥768 / ≥1280. Owned by `container` in `src/lib/layout.ts`; header, footer and every page use it |
| `--container-page` (`max-w-page`) | 1440px | Page max width |
| `--spacing-page-top(-md)` (`pageTop`) | 16 → 32px | First block under the header on every non-home route |
| `--spacing-stack` (`mb-stack`) | 12px | Section header → content |
| `--spacing-rows` (`gap-rows`) | 10px | Ranked row stack |
| `--spacing-group` (`mb-group`, `gap-group`) | 32px | Between related blocks in a beat. Not named "block": Tailwind's `inline-*` namespace would make `inline-block` also emit `inline-size: 32px` |
| `--spacing-section(-sm)` (`mt-section`) | 48px (40 mobile) | Between beats |
| `--spacing-page-end` (`mt-page-end`) | 64px | Last block → footer |

Home rhythm: hero → glossary 48, glossary → jump bar 32, jump bar → first section 24, between category sections 32, directory → closer 48.

**Padding tiers:** `p-tight` 12 (AltCard, spotlight body); `p-card` 20 (standard card, empty state, sheet body, closer on mobile); `p-feature` 24 → `md:p-feature-lg` 32 (bento and feature cards, both hero tiles, talent header, /about tiles, 404); `p-bar` 10 (sticky filter bars); `px-row-x`/`py-row-y` 18×13 (ranked row ≥md, keeps the 82px photo math); `.closer` 20 mobile / 24×28 desktop (every page-closing bar). Locked: folder flap 13 / 10.

### 2.2 Radius tiers
| Token (utility) | Value | Used for |
| :--- | :--- | :--- |
| `--radius-2xs` (`rounded-2xs`) | 6px | kbd, small focus shapes, chat-bubble tail |
| `--radius-xs` (`rounded-xs`) | 10px | 40–48px icon tiles and thumbs, folder tab and fanned cards |
| `--radius-sm` (`rounded-sm`) | 14px | product photos 64–82px, portraits (locked 14), panel rows (22 − 8), fields, mobile-menu rows |
| `--radius-md` (`rounded-md`) | 18px | ranked rows, compact cards, empty states, inner wells, FAQ bubbles, admin section cards |
| `--radius-lg` (`rounded-lg`) | 20px | folders (locked), sticky filter bars, tables |
| `--radius-panel` (`rounded-panel`) | 22px | nav mega panel (locked; concentric with 14px rows + 8px padding) |
| `--radius-xl` (`rounded-xl`) | 24px | bento and feature cards, closer bars, sheets, dialogs, testimony photo + card, budget card |
| `--radius-folder-sm` (`rounded-folder-sm`) | 16px | locked mobile folder flap only |
| `rounded-full` | pill | pills, chips, buttons, avatars |

The concentric rule (§3.1) applies where insets are shared: nav panel 22 = row 14 + padding 8; hero thumbs `rounded-sm` outside, `rounded-xs` photo inside. Folder 20/16 and portrait 14 are deliberately not concentric (locked).

### 2.3 Hairlines and borders
`--hairline` .08 (structure), `--hairline-panel` .12 (floating panels), `--hairline-strong` .14 (portraits, outlined pills, ghost buttons, hover lift), `--hairline-accent` (= `--accent-tint-border`: active tint edge, focused field). `--glass-edge` = `--hairline-strong`; `--border-specular`, `--border-strong` and `--glass-panel-border` remain as aliases. Width roles: `--border-w` 1 = structure; `--border-w-rank` 1.5 = #1 row and hero thumbs; `--border-w-photo` 2 = photo on photo (hero avatars, fanned folder cards); `--border-w-thumb` 3 = range thumb.

### 2.4 Elevation ladder
| Level | Surface | Fill | Edge | Shadow |
| :--- | :--- | :--- | :--- | :--- |
| 0 | canvas | `--surface-canvas` | none | none |
| 1 | card / row | `--surface-card` | `--hairline` | `--shadow-card` / `--shadow-row` |
| 2 | raised (#1 row, closer) | `--surface-card-raised` | `--hairline` + top `--hairline-strong` | `--shadow-card` / `--shadow-row-top` |
| 3 | glass (nav shell, folder flap, sticky jump bar `.glass`) | `--glass-bg` + blur 20 | `--hairline` + top `--glass-edge` | `--shadow-glass` |
| 4 | float (nav panel, testimony card, search modal) | `--glass-panel` / `--surface-float` | `--hairline-panel` + top `--glass-edge` | `--shadow-panel` / `--shadow-float-card` / `--shadow-float` |

Named shadows replace every raw `rgba()` in components: `--shadow-thumb`, `--shadow-thumb-accent`, `--shadow-portrait`, `--shadow-preview`, `--shadow-folder-back`, `--shadow-folder-card`, `--shadow-range-thumb`, `--shadow-cta`, `--shadow-accent`, plus `--hero-vignette` for the backdrop. (The `AnimatedCounter` mask ramp is alpha, not colour, and stays inline.)

### 2.5 Focus, state and motion tokens
```css
--focus-ring: 0 0 0 2px var(--surface-canvas), 0 0 0 4px var(--accent-link); /* never removed */
--state-hover: rgba(255,255,255,0.06);   /* bg-hover: the one hover wash */
--state-pressed: rgba(255,255,255,0.10); /* bg-pressed: chip pressed */
--state-disabled-opacity: 0.5;
--target-fine: 36px; --target-dense: 40px; --target-touch: 44px; --target-hero: 46px;
--ease-out: cubic-bezier(0.23, 1, 0.32, 1); --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1); --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
--dur-press: 140ms; --dur-hover: 150ms; --dur-menu-in: 200ms; --dur-menu-out: 150ms; --dur-overlay: 260ms; --dur-fan: 240ms;
```

### 2.6 Primitives (`src/app/globals.css`) and shared components
- **`.badge`**: static label (origin, category, count, episode timestamp). `--surface-well`, `text-2xs` semibold, no hover, `cursor: default`.
- **`.chip`**: interactive pill (jump and filter chips, search suggestions, category and talent links, report reasons, hero category links, budget status). 36px fine / 44px coarse, `--surface-subtle` + `--ink-secondary`; hover = `--state-hover` wash + ink; pressed = `--state-pressed`; selected (`aria-pressed`, `aria-current`, checked radio) = `--accent-bright` + bold `--accent-ink`. No press scale. `.chip-outline` = transparent with a `--hairline-strong` ring (hero card).
- **Buttons**: colour (`.btn-buy` `--accent`, `.btn-cta` `--accent-bright`, `.btn-ghost`, `.btn-light`) × size (`.btn-md` 36 / 44 coarse, `.btn-lg` 44). Only the home hero CTA uses `--target-hero` 46.
- **`.closer`**: every page-closing bar. Raised surface, `rounded-xl`, 20 / 24×28 padding.
- **`<CloseButton>`** (`src/components/ui/close-button.tsx`): the one overlay close. 44px round `bg-well`, lucide `X` 20px, ink lift on hover. Used by search, the drawer and the mobile menu.
- **`<Breadcrumb>`** (`src/components/ui/breadcrumb.tsx`): the one wayfinding pattern on `/talent/[slug]`, `/c/[slug]`, `/p/[slug]`, `/ep/[slug]`. `Picks › Section › Page`, 14px `--ink-secondary`, 44px link rows, lucide `ChevronRight` separators.
- **`<GMark>`** (`src/components/ui/g-mark.tsx`): the `G` mark (radius 25% of the side, glyph ≈ 47%). Header tile and FAQ avatar (`shape="circle"`); `src/app/icon.svg` mirrors the geometry.
- **Layout constants** (`src/lib/layout.ts`): `container`, `pageTop`, `pageTitle` (the one H1 style for every non-home route).

---

## 3. Surfaces, Edges & Alignment

### 3.1 Concentric radii (Jakub — surfaces.md; stageshow — craft.md "Nested shapes pad evenly")
- `outerRadius = innerRadius + padding + outerBorderWidth` when two rounded surfaces share an even inset and sit close (padding ≤ ~24px). If padding is larger or asymmetric, treat them as separate surfaces.
- **Product card:** outer `14px` + `1px` border, inner padding `24px` → the image well is far from the card corners, so it is an independent surface: keep `10px`. Do **not** force concentric math there.
- **Where it DOES apply:** image well with an inset badge/chip (e.g., 6px inset chip → well radius = chip radius + 6px); segmented control track around its selected pill; search field with an inset button; avatar ring around avatar; drawer/sheet handle area; toast with inner action button.
- coss buttons already encode this: inner highlight radius `calc(var(--radius-lg) - 1px)` — keep it when retheming.

### 3.2 Edges have jobs
- **Flat cards/sections:** `1px solid var(--hairline)` (§2.3).
- **Elevated/floating surfaces** follow the elevation ladder (§2.4): glass or float fill, hairline edge with a brighter top edge, named shadow.
- **No redundant tonal borders** (stageshow): when a well's tone already separates it from its card, drop the extra 1px border; a photo uses the inset outline below instead.
- **Product photos:** `.photo` = `outline: 1px solid var(--outline-image); outline-offset: -1px;` (inset). Skip for cut-out PNGs on transparent backgrounds.
- **Adjacent rows:** one edge draws the divider; never double up borders.
- **Focus ring** (`--focus-ring`) is never removed; forced-colors mode keeps a real border on controls whose boundary relies on a shadow ring.

### 3.3 Optical alignment (Jakub — surfaces.md; stageshow — craft.md)
- Trailing arrow icons (`Cek Harga →`, `Shopee XTRA →`): if the glyph's side-bearing looks loose, use ~2px less padding on the icon side (`padding-inline-end`).
- Play/external-link triangles shift 1–2px toward their point; hit area stays centered.
- **Labels in chips/badges** (origin badges, category chips, route badges) are optically centered on cap height: `text-box: trim-both cap alphabetic` where supported.
- **Avatar initials** (`OA`, `KN`…): center on cap height, same trim; initials in JetBrains Mono or Plus Jakarta Sans 600.
- **Rupiah amounts:** tabular numerals. A big centered amount centers its **digits**; `Rp` hangs to the left outside the centering box (stageshow). Applies to optimizer payout figures and stat tiles.
- **No near-tangents:** edges 1–3px apart are aligned exactly or separated by ≥ 8px.
- **Text inset:** words stay ≥ 12px from card/panel edges (never < 8px). Title over subtitle: 4–6px ink gap; title sits closer to its metadata than to the next record.

### 3.4 Interactive state contract
| Element | Rest | Hover (fine pointer only) | Focus-visible | Pressed | Selected | Disabled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `.btn-buy` (`Beli`) | `--accent` + bold `--accent-ink`, 12px lucide `ArrowUpRight` | `--accent-bright` | `--focus-ring` | `scale(.96)` 140ms | n/a | opacity .5, no scale, `not-allowed` |
| `.btn-ghost` / `.btn-light` | glass-soft + `--hairline-strong` / ink | `--surface-well` / unchanged | `--focus-ring` | `scale(.96)` | n/a | same as above |
| `.chip` | `--surface-subtle`, `--ink-secondary` | `--state-hover` wash + ink | `--focus-ring` | `--state-pressed`, **no scale** | `--accent-bright` + bold `--accent-ink` | opacity .5 |
| `.badge` | `--surface-well` | none | n/a | n/a | n/a | n/a |
| Row link (nav, search, mobile sheet) | transparent | `--state-hover` | `--state-hover` + `--focus-ring` | `--state-hover` | `aria-current` | n/a |
| Card link (AltCard, spotlight) | `--hairline` | `--hairline-strong` | `--focus-ring` | n/a | n/a | n/a |
| Text link `.link` | `--accent-link` | underline, offset 3 | `--focus-ring` | n/a | n/a | n/a |
| Upvote | `--surface-subtle` + `--hairline` | `--hairline-strong` | `--focus-ring` | `scale(.96)` (not yet voted only) | `--accent-tint` + `--hairline-accent` + `--accent-link`; default cursor, no press | n/a |
| Upvote failed (network or 5xx) | vote rolled back, `--accent-quarantine` edge, polite status "belum terkirim, coba tap lagi" | as rest | `--focus-ring` | `scale(.96)` | n/a | n/a |
| Field / search row | `--surface-well` + `--hairline` | n/a | field: `--hairline-accent`; search row: bottom hairline turns `--accent-link` with a green caret | n/a | n/a | opacity .5 |

Hit areas: 44px on `pointer: coarse` for every chip, button, footer link and breadcrumb. 36px fine-pointer pills (nav pills, `Beli`, chips) are the documented dense exception. Hover styles live only inside `(hover: hover) and (pointer: fine)`.

---

## 4. Typography

Families: **Plus Jakarta Sans** (400/500/600/700) for everything, and **JetBrains Mono** (500/600/700; `.mono` = tabular numerals) for ranks, prices, counts, the budget figure, hero stats, timestamps and kbd. Weight 800 is not loaded. Mono is never set at 400, which is not loaded: use `font-medium` or heavier. No serif display face.

| Token (utility) | Size | Role |
| :--- | :--- | :--- |
| `text-2xs` | 11px | badges, range labels, count pills, `+N` disc (the floor) |
| `text-xs` | 12.5px | meta, roles, context lines |
| `text-sm` | 13px | UI default: chips, buttons, links, nav pills, vouch lines |
| `text-md` | 14px | list titles, small body, breadcrumbs |
| `text-base` | 15px | body, row titles, section taglines |
| `text-input` | 16px | text inputs only (prevents iOS focus zoom) |
| `text-lg` | 17px | lead, quote, rank `#1` on mobile |
| `text-xl` | 20px | H2 section, detail price, rank `#1` on desktop |
| `text-2xl` | 26px | `/about` H2, card titles, drawer product title |
| `text-3xl` | 34px | **H1 on mobile, every non-home route** (`pageTitle`) |
| `text-4xl` | 52px | **H1 on desktop, every non-home route** (`pageTitle`) |

Locked exceptions get names so nothing is hand-typed: `text-display` 64 / `text-display-sm` 27 (home hero, `tracking-hero` −0.036em); `text-stat` 46 / `text-stat-sm` 30 (hero stats); `text-stat-lg` 64 (`/about` stat on desktop); `text-budget` 36 / `text-budget-sm` 30 / `text-budget-row` 22 (budget figure); `text-folder` 14 / `text-folder-meta` 11.5 (folder flap).

Tracking (3 tokens): `tracking-tight` −0.02em (headings up to 20px, row titles); `tracking-tighter` −0.03em (26–34px, budget figure); `tracking-display` −0.04em (46px and up, headings and stats). Body copy has no tracking, and no text is set in uppercase with letter-spacing. Leading: `leading-display` 1.05 (H1), `leading-heading` 1.15 (H2 and card titles), `leading-body` 1.5 (inherited default).

Rules:
- `text-wrap: balance` on headlines, `text-wrap: pretty` on descriptions/quotes. No manual `<br>` that only works at one width.
- **Tabular numerals** on every changing or column-aligned number: prices, mention counts, authenticity scores, payout table. `tabular-nums` does **not** fix a digit-count change (`Rp999.000` → `Rp1.000.000`) — reserve width with a hidden widest sample in the same grid cell for counters that update live (optimizer).
- Truncation: flex child gets `min-w-0`, text gets `truncate`, actions `shrink-0`. Never truncate the part that distinguishes two products (model/variant/size at the end) — allow 2-line wrap on card titles instead.
- Nothing below **10px** at 390px; body ≥ 14px on mobile.
- Keep default font smoothing unless a side-by-side on macOS clearly improves small labels.
- Faux-UI text inside stageshow illustrations uses `div`, never `h1–h6`, and is `aria-hidden` if decorative; the real page outline stays intact.

---

## 5. Icons
- **One family: `lucide-react`.** No other icon set, no inline SVG copies of lucide glyphs, and no text glyphs used as icons: `→ › ← ↓` are lucide `ArrowRight` / `ChevronRight` / `ArrowLeft` / `ArrowDown`. That includes the locked strings `Lihat Ranking` + `ArrowDown` and `Buka Locker` + `ArrowRight`; the label text does not change.
- **Two sizes, one stroke:** 16px (`size-4`) inline with text and 20px (`size-5`) for standalone or icon-only controls and icon tiles. Stroke 2 everywhere, to match the 600-weight labels. Approved exception: the 12px `ArrowUpRight` after `Beli` and store labels, which signals that the store opens in a new tab.
- **Two custom glyphs only:** the filled ▲ upvote triangle (10px; filled because it is 14px or smaller) and the `<GMark>` brand mark. Lucide has no filled variants; revisit Phosphor only if saved picks or a tab bar need outline→fill pairs.
- Trailing arrows: label + 4px gap + 16px `ArrowRight`; on buttons the icon side gets ~2px less padding (optical, §3.3). Breadcrumb separators are `ChevronRight` in `--ink-muted`.
- One SVG per icon using `currentColor`, with states set by CSS colour. Decorative icons are `aria-hidden`; icon-only controls have an accessible name.
- No emoji as icons (emoji only inside quoted user content), no sparkle/AI glyphs, no invented logos. Marketplace names are shown as text.

---

## 6. Motion Constitution (Emil's restraint × Jakub's detail)

### 6.1 Gate — decide before animating (Emil)
| Frequency | Decision for GEROMBALL Picks |
| :--- | :--- |
| Keyboard-initiated, 100+/day | **No animation.** Search field focus, keyboard navigation of filters/menus, Esc close. |
| Tens/day: hover on cards/rows, `Buat …` chip switching, category/price filter changes, tab switching | Instant or ≤ 150ms color/opacity only. No movement, no scale on hover. |
| Occasional: product quick-view dialog, mobile filter drawer/sheet, toasts (intake saved, link copied), share sheet | Standard animation within budgets below. |
| Rare/first-time: first visit hero intro, intake "logged" success | Small delight allowed (subtle stagger, success check). |

Every animation must name its purpose: **feedback, spatial consistency, state indication, preventing a jarring change, explanation (marketing only), delight (rare only)**. Can't name it → don't build it. When unsure, delete it.

### 6.2 Budgets
| Interaction | Duration | Easing |
| :--- | :--- | :--- |
| Button press (`scale(0.96)`, Jakub; Emil allows 0.95–0.98) | 140–150ms | `--ease-out`; transition on resting state so early release reverses |
| Hover color/shadow | 150ms | `ease` |
| Tooltip | 125–150ms in; subsequent tooltips in a group instant | `--ease-out` |
| Menu / popover / select | 200ms in, 150ms out | `--ease-out`; origin = trigger (`var(--transform-origin)` in Base UI) |
| Dialog (centered) | 200–260ms, from `scale(0.98)` | `--ease-out`; origin center |
| Drawer / sheet (mobile filters, intake photo sheet) | 260ms in / 200ms out | `--ease-drawer`; enters and exits from its own edge |
| Toast | ~300–400ms, `ease` acceptable (Sonner cohesion) | enters and leaves the same direction |
| Meaningful icon swap (copy → check, save → saved) | 300ms | `cubic-bezier(0.2, 0, 0, 1)`; scale 0.25 + blur 4px on the outgoing glyph |

- UI motion stays **< 300ms** (modals/drawers/toasts excepted). **Never `ease-in`** on UI. Exits faster than entrances.
- Never enter from `scale(0)`: start at `scale(0.95–0.98)` + opacity.
- Animate **transform/opacity only** (clip-path allowed; height only for accordions). Never `transition: all`. Transition the property that actually changes (`scale` vs `transform`).
- Transitions, not keyframes, for anything triggered rapidly (toasts, toggles). Springs only for drag/gesture dismissal.
- Stagger only for occasional intros: 30–80ms between items (Emil) — never on routine lists, filter results, or reopened menus. Focusable actions are never inside delayed groups.

### 6.3 Feedback & stable targets (Jakub — feedback.md)
- **Loading button keeps its width:** stack idle/pending labels in one grid cell; spinner never resizes the button (Design System Checklist: "spinner not changing the original button width"). Guard double submit immediately; delay spinner appearance so fast responses never flash.
- **Copy link / copy affiliate link:** swap copy → check **only after** `navigator.clipboard.writeText` resolves; keep focus; announce "Tersalin" via a status region; repeated copy cancels the previous reset; denied clipboard never shows the check.
- **Save pick / bookmark:** filled icon state, instant for repeated toggles; no bounce.
- **Skeletons** match final media aspect ratio, line heights and padding; `aria-hidden`; shimmer off under reduced motion. Keep stale results visible during refresh.
- Closed overlays are `inert` (opacity 0 is still focusable). Never delay dismissal to finish a fade.

### 6.4 Press, hover, hit areas (Jakub — interactions.md)
- Hover styles only inside `@media (hover: hover) and (pointer: fine)`; touch resting state fully usable.
- Press: `scale(0.96)` on occasional CTAs (`Cek Harga`, `Beli di Pitch Boy`, `Kirim ke Taste Gate`), plus a static pressed background. Skip scale on repeated toolbar/filter chips and large card rows.
- Suppress `-webkit-tap-highlight-color` only where a custom pressed background exists.
- Hit areas: **44×44px touch**, ≥ 40×40px dense desktop; extend small icon buttons with a `::after` inset without moving neighbors; check overlap.
- Hover-revealed actions stay reachable by keyboard and are visible by default on touch.
- Decorative fades/gradients: `pointer-events: none`.

### 6.5 Reduced motion & performance
- `prefers-reduced-motion: reduce`: keep opacity/color cues, drop movement/scale. Final state cue always preserved.
- Diagnose first-frame stalls before adding `will-change`; never permanent `will-change` on list rows.
- Verify at real speed, then at 10%; reverse mid-flight; reload with an active state (selected chip/tab must render selected without entrance).

### 6.6 Optional recipes (free transitions.dev) — only if they pass §6.1
- `icon-swap` / `success-check`: copy-link and intake-saved confirmations (rare/occasional). 
- `tabs-sliding`: only for a segmented control that changes occasionally; filter chips used tens/day stay instant.
- `toast`: intake/Telegram confirmation stack.
- `skeleton-reveal`: first load of catalog grids.
- **Rejected for V1:** 3D tilt, confetti, like-burst particles, shimmer text, number pop-in with bounce — gratuitous for an editorial trust product.

---

## 7. Composition: Faux-UI, Editorial Rhythm & Bento (stageshow)

### 7.1 Restraint & hierarchy
- Real words only where meaning lives; no gray placeholder text where the eye lands. **Image wells must not repeat the product title printed directly beneath them** (say it once). Wells hold the real product photo; until photos exist, a typographic plate shows **brand + product type** (e.g., `UNIQLO · KAOS`), not the full title.
- One number gets to be big per composition; the rest are lines.
- Compose objects, not an inventory of identical cards: hierarchy from proportion, space, material, ground.
- Judge silhouette at thumbnail size; space follows the story (the payoff gets the room).
- Keep the domain's signature content: product imagery, talent avatars (named avatars get their own color; gray discs are filler only).

### 7.2 Framing
- One hero object + at most one or two satellites of different kinds; satellites straddle the hero edge ~half outside and cover chrome, not content.
- Crop only filler; anything with words, the action, and the payoff stay whole. No sliced buttons/chips/shadows.
- One gutter; full gutter or a deliberate bleed — never stop a few px short.
- The page is the ground: no tinted "plate" behind a hero on the obsidian canvas.
- `compact` mobile compositions are redesigns at 358px width, not squeezes.

### 7.3 Bento rules (for /about Anti-Buzzer and optional Home methodology strip)
1. Not every tile is UI: ~⅓–½ show product UI; the rest are stat, statement, diagram, object, collection.
2. One hero tile (2 columns or rows).
3. A UI tile shows **one component** at real size, not a whole window; window chrome at most once.
4. Neighbors contrast (checkerboard of kinds); two UI crops never side by side.
5. Stat tile = one real number at 48–72px + short lead + one-line label; real figures only; unit never wraps.
6. Tile copy is short and outside the picture, page-size type (17–24px).
7. One frame language: shared radius, gap, padding, copy position.
8. Use tile edges deliberately; no unintended inner cuts.
9. Say each thing once across the set.
10. Compose grounds together; one inverted/accent tile as punctuation.
11. Motion in one place only; tiles may do one small thing once on scroll-in (80–120ms stagger) — and only if §6.1 allows.
12. Each tile at native size; never scale a whole grid down.
13. Narrow widths recompose; phone stacks hero first.

---

## 8. Surface-by-Surface Micro-UI Map

Legend for slots: **[Free slot]** = built with coss ui / CSS / our own React. **[Bencho optional]** = may later be swapped for a Bencho block/sound if Pro is purchased; must pass §6.

### 8.1 Home / Circular (Desktop 1440)
| Element | Micro decision | Why / source |
| :--- | :--- | :--- |
| Hero headline | Locked §13.1 headline (`text-display` 64 / `text-display-sm` 27, Plus Jakarta Sans bold, `tracking-hero`), `text-wrap: balance`; stats in tabular mono with hairline dividers | Typography; stageshow "columns line up" |
| Hero stats | One number may be emphasized only if it is the story; otherwise equal weight | stageshow "one number gets to be big" |
| Talent Locker strip | 9 equal tiles; avatar initials cap-height centered; hover = `--hairline-strong` edge, no lift shadow | §3.2, §3.3 |
| `Buat …` chips + Rupiah tier | coss **Toggle Group**; selected state rendered selected on first paint; switching is **instant** (tens/day) with color change only; 44px touch height on mobile | Emil frequency gate; Jakub initial state |
| Featured Talent + Pitch Boy spotlight | Asymmetric 2-col; dark Pitch Boy panel is the one inverted surface (punctuation) | stageshow bento rule 10 |
| Vouched by Indo grid | Cards: hairline border, 14px radius; image well tonal only (no redundant border); well shows photo or brand·type plate, not the title again; quote block keeps a left `--hairline-strong` rule | §3.2, §7.1 |
| Card CTA `Cek Harga →` | Press scale 0.96 (occasional), optical trailing-arrow padding, 44px hit area | §6.4, §3.3 |
| Mention count pill | Tabular mono; outline icon default | §4, §5 |
| **[Free slot] Rolling counter** | Only for a stat that updates live (none on public Home at V1) — static tabular numbers otherwise | Restraint |
| **[Free slot] Toast** | coss **Toast** only for "Tersalin" / saved-pick confirmations if those actions exist | §6.3 |

### 8.2 Talent Locker (e.g., Ole Alatas)
| Element | Micro decision |
| :--- | :--- |
| Header avatar `OA` |  Initials optically centered (cap-height trim); avatar on its own color |
| Stats 12 / 4 | Tabular mono; label under number with 4–6px ink gap |
| `PINDAH LOKER` links | Links have no hover surface; underline/color only |
| Pinned Pitch Boy banner | Dark inverted panel; CTA `Beli Langsung di Pitch Boy →` press feedback + static pressed state; price tabular |
| Category filter pills | coss Toggle Group; counts in labels (`Semua (12)`) tabular so pill widths don't jitter when data changes |
| Product cards | Image well plate = brand·type (no repeated title); episode provenance in terracotta mono; footer `✓ Dipakai langsung` + route button aligned on one baseline across the row |
| **[Free slot] Card swap / filter transition** | Filtering reorders cards instantly or with ≤150ms opacity; no layout choreography (tens/day) |

### 8.3 Product Detail + Organic Receipts
| Element | Micro decision |
| :--- | :--- |
| Media panel | Photo outline inset 1px black/8%; fallback plate `Hyperblast 2.0 / ORTUSEIGHT · RUNNING` is acceptable only if the H1 differs (it does: full name) — keep; radius independent (large inset) |
| Price + `67 ulasan organik` | Tabular mono; price baseline aligned with count |
| Route picker (3 options) | coss **Radio Group** styled as cards; primary route = ink fill; selected indicated by border/fill **and** a non-color cue; keyboard arrows move selection with **no animation** |
| Anti-buzzer verified panel | Pitch-soft surface; 3 metrics (67 / 25 / 0) tabular, equal columns; "25 Buzzer dikarantina" is a status — keep neutral ink, not red alarm |
| Receipts list | Each quote: handle · platform · date on one line; `Skor organik 91/100` tabular; `Buka utas sumber asli ↗` link with optical arrow; long quotes `text-wrap: pretty` |
| **[Free slot] Copy link** | Icon swap copy → check after clipboard success (§6.3) |
| **[Bencho optional] Image compare** | Not needed V1; product has one hero image |

### 8.3a `ProductTestimonyCard` (shipped 23 Dec 2026 — `/p/[slug]` and the Product Detail Drawer)
`src/components/product/product-testimony-card.tsx`, rendered by `ProductDetail` for both surfaces.
| Element | Micro decision |
| :--- | :--- |
| Composition | One hero per composition: the product photo well (`rounded-xl`, `--surface-well`, inset photo outline) with a floating testimony card overlapping it. The card never repeats the product title (stageshow "say it once") |
| `split` layout (`/p/[slug]`) | ≥`md`: photo `aspect-square`, `min(440px, 48%)` wide; card pulls −64px (`-ml-16`) over the photo's right edge, side by side. <`md`: photo `aspect-[4/3]`, card inset 12px and pulled −48px up over the lower edge |
| `stacked` layout (Drawer) | Always vertical: photo `aspect-[16/10]`, card inset 12px and pulled −56px over its lower edge so the drawer keeps one column |
| Card content | Verbatim quote (17–19px split / 16px stacked), 36px avatar (photo or initial plate) + author + context line, source link (`↗` external with `rel="noopener nofollow ugc"`, `→` internal), then a ruled `Skip kalau…` caveat in `--accent-captrap`. No scores, counts or formula footers (§13.3) |
| Carousel | All slides share one grid cell, so the card holds the height of the longest quote and the controls never move (§6.3 stable targets). Dot pagination (28px hit areas) + prev/next buttons (40px, 44px on coarse pointers); ←/→ keys cycle; single testimony = no controls |
| Surface | Frosted float card: `--surface-float` + `backdrop-blur-xl`, `--hairline-panel` with a `--glass-edge` top specular edge, `--shadow-float-card` (shadow for elevation, border for structure, §3.2), `rounded-xl` |

### 8.4 Mobile 390px
| Element | Micro decision |
| :--- | :--- |
| Gutter | 20px sides; content width 350 |
| Talent strip | Horizontal scroll with a **deliberate peek** of the next avatar (≥ 24px visible, or cropped ≥ ⅓) — never a sliver or a label cut mid-glyph; scroll-snap optional |
| Chips | `.chip`; one scrolling row; 44px touch height; selected chip `--accent-bright` |
| Cards | 1-col; full-width CTA ≥ 44px tall; price tabular |
| Bottom nav | 4 items, ≥ 44px targets, active = filled icon + ink label; respects `safe-area-inset-bottom` |
| Filter drawer | coss **Drawer** from bottom, `--ease-drawer`, exit back down; focus trapped; reduced motion = fade |
| Compact illustrations | Redesign at 358px, not scale-down |

### 8.5 /about — Anti-Buzzer Methodology
| Element | Micro decision |
| :--- | :--- |
| Hero | Headline balance; dark audit card `1.842` is the one big number (consider 40→48px stat scale), unit/caption close beneath, no void |
| 4 filter stages | Currently four identical cards (flat). **Bento revamp:** one hero tile = faux-UI "karantina" receipt (a comment row being rejected, one real string), tiles 02–04 alternate: stat (`~31%`), component (cluster detection rows), statement (`Minimal 3 akun organik`). Neighbors contrast; each stat said once |
| Faux-UI receipt | stageshow kit framing: real words only on the rejected comment and verdict; placeholder bars elsewhere; crop filler; `aria-hidden` if decorative, with a text equivalent nearby |
| Transparency block | Three facts (`Biaya tambahan pembeli`, `Rp0`, sponsor label) as a small ruled table |
| Contributor list | Rows share one grid template; product counts tabular and right-aligned |

### 8.6 /admin/intake + Affiliate Route Optimizer
> **Shipped V1 (23 Dec 2026):** `src/app/admin/intake/page.tsx` + `src/components/admin/intake-form.tsx`, same admin cookie gate as `/admin/queue`, linked via the `Antrean / Intake Talent` segmented switch (`admin-nav.tsx`). Talent and Kategori are native radio groups styled as 44px chips (selected = solid green + `#052E16`, non-color cue = fill change); Harga accepts `749rb` / `1,2jt` / `749.000` and echoes the parsed `Rp` value in mono; the right rail shows the 4 Talent Pick readiness checks (vouch, provenance, allowlisted link, `Skip kalau`) and live optimizer rows. Success/error is an inline `aria-live` status (toast stack remains a free slot). Talent and episode persist between submits for shoot-day batching. Telegram drops reply with a plain-text confirmation (see `INTAKE_SETUP.md`).

| Element | Micro decision |
| :--- | :--- |
| Talent chips (1-tap) | coss Toggle Group, single select; 44px targets; selected visible without relying on color alone |
| URL field | coss **Input Group** with status addon (`✓ Terdeteksi`); validation via **Field** error state; paste stays selectable |
| Upload | Dropzone/button with progress → settled file row (stageshow upload story); error state keeps input |
| Optimizer rows | Shared grid template: rank · channel · formula · payout · yield · status; all payouts tabular, right-aligned |
| Payout figures | **[Free slot] Rolling counter** (CSS/`@starting-style` or a tiny React counter, tabular, rolls only changed digits, last digit first) when the detected price/route changes; reduced motion = instant swap; reserve width for longest `Rp` value |
| Cap-trap alert | coss **Alert** amber; `+Rp67.880 / ORDER` tabular; not color-only (⚠ + text) |
| Submit `Kirim ke Taste Gate →` | Stacked labels `Kirim ke Taste Gate` / `Mengirim…` in one grid cell; disable on submit; success → toast |
| **[Free slot] Toast stack** | coss **Toast**: "Tersimpan ke antrean taste gate" / "Draft tersimpan"; stacks, pauses on hover/hidden tab, swipe/Esc dismiss, `aria-live` polite |
| Telegram drop confirmation | Same toast vocabulary; bot reply card mirrors optimizer rows |
| Sounds | **None in V1.** UI sounds are a Bencho Pro feature; if ever added: opt-in, muted by default, never the only feedback |

---

## 9. State & Edge-Case Completeness Checklist (from designsystemchecklist.com, scoped to our components)

Every component below must define and be visually QA'd in each listed state before a UI task is "done".

| Component | Required states / cases |
| :--- | :--- |
| Button / CTA | variants (primary ink, secondary outline, ghost link), sizes, icon+label & icon-only (with label), hover (fine pointer), active/pressed, **loading without width change**, disabled, focus-visible, link-vs-button role |
| Chip / Toggle Group (Buat…, tiers, talent) | default, hover, selected, selected+focus, disabled, count in label, keyboard arrows, overflow scroll on mobile |
| Card (product) | default, hover (fine pointer), focus-within ring, image loading, image fallback plate, long title (2 lines), missing quote, sold-out/route-unavailable |
| Image | fixed aspect-ratio (no CLS), responsive sizes/density, alt text, fallback |
| Badge (`.badge`, static) | origin (`Ole's Pick` + avatar / `Vouched by Indo`), category, count, timestamp; no hover, no pointer, never a link |
| Chip (`.chip`, interactive) | rest, hover wash, pressed, selected (`--accent-bright`), focus ring, disabled, 36 fine / 44 coarse; must never look like a badge (UX-01) |
| Input / Field (search, intake URL, note) | label, placeholder, helper, prefix/suffix, error with message, disabled, focus |
| Menu / Select / Popover | trigger relation, dynamic positioning/flip, origin-aware motion, focus trap, keyboard, Esc, inert when closed |
| Dialog / Drawer / Sheet | title labeling, close action, focus trap & restore, sizes, mobile full-width, reduced motion |
| Tabs / Segmented | selected, disabled, keyboard, indicator (instant for frequent use) |
| Toast | composition, timeout + pause on hover/hidden tab, stacking, action, focus management, reduced motion, live region |
| Tooltip | positioning, delay then instant within group, keyboard focus, Esc |
| Skeleton / List loading | sizes/shapes match content, reduced motion (no shimmer), loading duration handling |
| Avatar | image, initials fallback, sizes, group overlap (opaque, no onion-skin) |
| Empty states | no results for filter combo, empty locker, empty receipts — each with a next action in semi-formal Indonesian |
| Pagination / "load more" | selected state, ranges, announcements |

Global: breakpoints 390 / 768 / 1440, WCAG AA contrast on the dark canvas, visible focus everywhere, `prefers-reduced-motion`, Indonesian copy length checks.

---

## 10. Component Foundation (free V1)

- **Primary primitives:** coss ui on **Base UI** — install per component: `npx shadcn@latest add @coss/button @coss/toggle-group @coss/segmented-control @coss/menu @coss/select @coss/dialog @coss/drawer @coss/sheet @coss/popover @coss/tooltip @coss/toast @coss/tabs @coss/field @coss/input-group @coss/radio-group @coss/alert @coss/badge @coss/avatar @coss/skeleton @coss/empty @coss/meter @coss/progress`.
- Base UI exposes `--transform-origin`, `data-starting-style`/`data-ending-style`, `data-pressed`, `data-instant` (tooltips) — use them for origin-aware, interruptible motion.
- **shadcn/ui** remains the CLI/registry mechanism and fallback for anything coss lacks; never mix two primitives for the same role.
- Retheme coss components to our tokens (§0A dark surfaces, `--ink-primary`, `--focus-ring`); keep coss micro-craft already present (concentric inner radius, coarse-pointer 44px hit expansion, loading indicator that hides label without resizing).
- Rolling counters, icon swaps and toast stacks are small local components — no paid library.

### 10.1 Optional future: Bencho MCP
- Endpoint `https://bencho.dev/api/mcp?key=…` (Pro). Tools: `search_blocks`, `get_block`, `list_categories`, `search_sounds`, `get_sound`, `get_skill`, `get_skill_file`, `search_skill`.
- Candidate swaps if purchased: **Rolling counter** (optimizer payouts), **Toast stack** (intake confirmations), **Card swap** (locker filtering), soft click / success sounds (opt-in only).
- Rule: a Bencho block is adopted only if it is rethemed to our tokens and passes §6 and §9. V1 must build and ship without it.

---

## 11. Review Gate for Any UI Change
1. Run Jakub's review format (`make-interfaces-feel-better/review.md`): findings table with Before / After / Why, rejected candidates, verdict.
2. Run Emil's `review-animations` ten standards on any motion in the diff.
3. Check §9 states for every touched component.
4. Screenshot at 390px and 1440px; inspect for overlap, clipping, near-tangents, repeated signals; check reduced-motion path.
5. stageshow review order for compositions: framing → hierarchy/density → motion → polish.

---

## 12. Artboards in Paper (`01MADF61QQTP38QFAND1ZXEBPN`)

1. **01 — Desktop Home / Circular** (`1440px`)
2. **02 — Desktop Talent Locker: Ole Alatas** (`1440px`)
3. **03 — Desktop Product Detail + Social Receipts** (`1440px`)
4. **04 — Mobile Home & Category Browse** (`390px`)
5. **05 — Desktop /about Methodology & Anti-Buzzer Standard** (`1440px`)
6. **06 — Desktop Talent Intake + Live Affiliate Route Optimizer** (`1440px`)


---

## 13. Locked Storefront IA & Ranking System (v3 — Conversion-First Restructure)

Supersedes the earlier v2 split showcase layout (oversized dark Talent Spotlight cards + separate Vouched by Indo grid + bottom Talent Lockers). Uses the locked Dark Mode + Green tokens in §0A (`#09090B` canvas, `#141417` / `#1C1C1E` cards, `rgba(255,255,255,0.08)` specular borders, dark Liquid Glass, `#F5F5F7` / `#A1A1AA` / `#71717A` ink, `#30D158` / `#22C55E` green accent with `#052E16` ink, `#4ADE80` links, `Plus Jakarta Sans` + `JetBrains Mono` tabular-nums).

### 13.1 The 4-Beat Storefront User Journey (Desktop 1440px & Mobile 390px)
1. **Beat 1 — Mentormind Editorial Hero + `GrainGradient` Backdrop (Locked 23 Dec 2026):**
   - **Ambient Backdrop (`components/grain-gradient.tsx`):** WebGL `GrainGradient` shader tuned to dark obsidian with a rich, tasteful emerald aura — `#09090B` → `#064E3B` → `#22C55E` (component defaults `colorDark="#09090B"`, `colorMid="#064E3B"`, `colorLight="#22C55E"`), green kept to soft low-opacity glows (never a neon wash), fine film grain, and a bottom fade into the `#09090B` canvas so there is no seam below the hero. Respects `prefers-reduced-motion`.
   - **Liquid Glass Mega-Dropdown Nav (§0B.1):** `Picks`, `Kategori ▾`, `Talent Lockers ▾`, `Anti-Buzzer` (no separate `Vouched by Indo` tab: crowd picks live inside the unified ranked directory), paired with the outlined right-side `Cari produk` pill (⌘/Ctrl+K). Mobile collapses to a bottom Sheet.
   - **Locked Display Headline with Inline Product Thumbnail Pills:**
     - Line 1: `'Worth it'` `[thumb 1]` `[thumb 2]` `products,`
     - Line 2: `curated by us.`
     - Bold `Plus Jakarta Sans` display type (`64px` desktop / `27px` mobile) with two crisp rounded product thumbnails tucked inline between `'Worth it'` and `products,`.
   - **3-Column Horizontal Sub-Row (Desktop; stacked cleanly on Mobile):**
     - Left: quiet 2-line anchor (`Kurasi Tanpa Buzzer` / `GEROMBALL Picks`).
     - Center: concise 2-line explainer (*Barang yang beneran dipake talent GEROMBALL dan direkomendasiin warganet Indonesia.*).
     - Right: `#30D158` full-pill primary CTA with bold `#052E16` text (`Lihat Ranking` + lucide `ArrowDown`).
   - **2-Card Bottom Hero Bento Row (Zero Slop):**
     - **Left Accent Card (green `#4ADE80` → `#22C55E` → `#1DB954` gradient, `24px` radius, `#052E16` ink throughout):** Dark `#052E16` `Filter Budget` pill, big rolling `AnimatedCounter` Rupiah figure (`Rp 1.500.000`), interactive range track inside the card (`Rp 100rb`–`Rp 5jt+`), and quiet footer (`24 barang masuk budget kamu`). Places the Budget Slider at the top of the main storefront with clear visual authority.
     - **Right Wide Dark Card (`#141417`, `24px` radius, 1px specular border, soft dark shadow):** Clean editorial product preview on the left (*Dipake harian, bukan sekadar di-review.*) + two hairline-divided stat columns: `9` Talent aktif (with overlapping talent avatars + `+5`) and `4` Kategori inti (with clean category pills `Wellness`, `Sleeping`, `Fashion`, `Gadgets`). Zero middot stat chains, zero `0% PAID UGC`, zero fake legal filler.
2. **Beat 2 — Talent Glossary (Straight After Hero — Liquid Glass Folders):**
   - Focused only on the Liquid Glass `TalentLockerFolder` cards: no budget slider inside, beside, or beneath the folder preview widget. Folder flaps carry only the large rounded-square portrait, name, short role, `N picks` pill, and `Buka Locker →`.
   - Compact horizontal row of GEROMBALL talents (`Ole Alatas`, `Hanif Thamrin`, `Basya`, `Karim Nasar`, plus link to all 9 talents) rendered as Apple Liquid Glass `TalentLockerFolder` preview cards.
   - Hovering/tapping fans modest product thumbnails cleanly within bounds; clicking filters the directory or opens that talent's locker. No oversized dark spotlight hero cards.
3. **Beat 3 — Unified Ranked Storefront Directory (Emily Lai Clarity × Apple Craft):**
   - **Category Jump Pills (Scroll-Spy Anchors):** `Semua`, **`Wellness`**, **`Sleeping`**, **`Fashion`**, **`Electronics & Gadgets`** (no item counts like `(48)`). Pills act as in-page scroll-jump anchors with scroll-spy highlighting; `Semua` is active at top-of-page while all 4 ranked categories are visible below. The Budget Slider is NOT here; it lives in the Hero (Beat 1) and at the top of `/talent/[slug]`.
   - Categorized, explicitly ranked sections (`#1`, `#2`, `#3` per category) combining **both** GEROMBALL Talent Picks and `Vouched by Indo` picks in one scannable storefront repository:
     - **Explicit Rank Badge** (`#1` subtly elevated on a `#1C1C1E` raised row as a bold `#F5F5F7` `#1` with a `1.5px rgba(48,209,88,0.30)` green border; no `TOP PICK` micro-eyebrow; `#2`, `#3` in `JetBrains Mono` tabular-nums).
     - **Modest, uniform square product photo** (`82×82px` on Desktop rows, `64×64px` on Mobile cards, `1px solid rgba(255,255,255,0.08)` outline — zero oversized showcase photos).
     - **Product Name + Inline Origin Pill** (one quiet pill: `Ole's Pick` / `Hanif's Pick` with `16px` avatar, or `Vouched by Indo`; no `✓`, no `· N akun organik` or `· 96/100` tails) + **1-line real vouch/receipt**.
     - **Interactive Upvote Pill** (`▲ 248`, tabular-nums, pressable tactile pill; upvoted = green tint `rgba(48,209,88,0.14)` + `#4ADE80` text, default cursor and no press once voted) + **Rupiah Price** (`JetBrains Mono`) + **`#22C55E` `Beli` full-pill CTA with bold `#052E16` text** (12px lucide `ArrowUpRight` after the label; compact prices use `rb`/`jt`, e.g. `Rp 649rb`, `Rp 4,29jt`).
4. **Beat 4 — Compact Trust Closer:**
   - Slim raised `#1C1C1E` bar (1px specular border) with one plain human sentence (e.g. *Semua rekomendasi di sini dicek dulu, biar yang tayang cuma barang yang beneran dipake.*) linking to `/about` methodology and the iMessage-style chat-bubble `Faq`. No formula text, no `ANTI-BUZZER · ANTI-BOT` eyebrows.

### 13.2 Core Storefront Categories (4 Locked Pillars)
- **`Wellness`** — Recovery, hidrasi, suplemen & wearable harian.
- **`Sleeping`** — Bantal ergonomis, bedding adem, sleep hygiene & recovery malam.
- **`Fashion`** — Harian, matchday fit, jam tangan & eyewear.
- **`Electronics & Gadgets`** — Audio fokus, keyboard/desk setup, travel tech & EDC.

### 13.3 Anti-Slop Consumer Copy Rule (locked 23 Dec 2026, Abdullah)
Consumer-facing storefront UI must read quiet, human, and strictly useful to the buyer, like Apple.
- **Never** on storefront surfaces (`/`, `/talent/[slug]`, product cards, nav, stageshow consumer stills): middot-chained stat/meta strings, checkmark trust pills, or internal scoring jargon. Banned examples Abdullah flagged: `✓ 0% PAID UGC · 1.842 akun organik`, `4 kategori inti · 48 barang terkurasi · Update harian`, `Tokopedia Official · Composite Score 96/100 · Talent Vouch + Organik + Upvote`. Also banned: `✓ +11 organik`, `✓ Vouched by Indo · 14 akun organik`, `TOP PICK` micro-eyebrows, `ANTI-BUZZER · ANTI-BOT`, `Skor Talent + Organik + Upvote`, `Liquid Glass Folder · 9 Kurator`, `4-Stage Anti-Buzzer · Wilson-Scored`, decorative uppercase mono eyebrows such as `APPLE LIQUID GLASS FOLDER` / `ANIMATED BUDGET SLIDER`.
- **Ranked product card anatomy (only these):** rank `#1`/`#2`/`#3`; modest square photo; product title + 1-line real human vouch; one quiet origin pill (`Ole's Pick`, `Hanif's Pick`, or `Vouched by Indo`); tactile `▲ 184` upvote pill; Rupiah price; `#22C55E` `Beli` (bold `#052E16` text).
- Scoring formulas, organic-account counts, composite scores, and anti-buzzer stage details live **only** in the backend and on the `/about` methodology page, never on storefront product cards or the hero.
- If a label does not help the buyer decide or buy, delete it.

### 13.4 Verified Reference Previews (HTML Source of Truth)
- Desktop Home (`1440px`): `paper-exports/preview-01-desktop-home-4beat.png` (`src/preview-01-desktop-home-4beat.html`)
- Mobile Home (`390px`): `paper-exports/preview-04-mobile-home-4beat.png` (`src/preview-04-mobile-home-4beat.html`)
- Desktop Talent Locker (`1440px`): `paper-exports/preview-02-desktop-talent-locker-ole.png` (`src/preview-02-desktop-talent-locker-ole.html`) — includes top-section green `AnimatedCounter` Budget Slider card and full §13.3 anti-slop compliance.
- All three previews are rendered in the locked Dark Mode + Green accent (23 Dec 2026). The prior light-mode sources and PNGs are archived in `paper-exports/pre-dark/`.
