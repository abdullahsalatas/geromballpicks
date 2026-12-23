# GEROMBALL Picks — Apple Storefront Visual Identity & Micro-UI Craft Constitution (v2)

> **Status:** LOCKED — Visual Identity Override (23 Dec 2026). Supersedes the earlier Warm Archival Ivory / Instrument Serif palette.
> **Paper File (v2 Apple Storefront — all 6 artboards rebuilt & verified):** https://app.paper.design/file/01MADF61QQTP38QFAND1ZXEBPN/Pa1
> **Build Foundation:** `coss ui` (Base UI + Tailwind) + `shadcn/ui` + 4 bespoke interactive components (`GooeyNav`, `TalentLockerFolder`, `AnimatedCounter`, `Faq`).

---

## 0A. Locked Apple Storefront Semantic Tokens (`src/styles/tokens.css`)

```css
:root {
  /* Surfaces — Crisp Apple Store Storefront */
  --surface-canvas: #F5F5F7;        /* Apple light gray canvas */
  --surface-card: #FFFFFF;          /* Pure white elevated card (20-24px radius, zero harsh borders) */
  --surface-subtle: #F5F5F7;        /* Neutral image well / pill track */
  --surface-elevated: #E8E8ED;      /* Subtle muted track */
  --surface-ink: #000000;           /* Pure black flagship feature card */
  --surface-ink-soft: #1D1D1F;      /* Apple dark charcoal card / banner */

  /* Apple Liquid Glass (GooeyNav & TalentLockerFolder front flap) */
  --glass-bg: rgba(255, 255, 255, 0.78);
  --glass-border: rgba(255, 255, 255, 0.92);
  --glass-shadow: 0 -4px 16px rgba(255, 255, 255, 0.55) inset, 0 12px 32px rgba(0, 0, 0, 0.10);

  /* Ink & Two-Tone Display Typography */
  --ink-primary: #1D1D1F;           /* Bold lead headline & primary text */
  --ink-secondary: #6E6E73;         /* Muted stone-gray continuation for two-tone headlines */
  --ink-muted: #86868B;             /* Tertiary caption / metadata */
  --ink-on-dark: #FFFFFF;
  --ink-on-dark-muted: #A1A1A6;

  /* Apple Store Accents & Semantic States */
  --accent-cta: #0071E3;            /* Full-pill (9999px) solid CTA button */
  --accent-link: #0066CC;           /* Chevron / external text links */
  --accent-eyebrow: #BF4800;        /* Micro uppercase eyebrow (TALENT PICK, BARU, PITCH BOY) */
  --accent-eyebrow-dark: #FF6B2C;   /* Eyebrow on pure black feature cards */
  --accent-verified: #1B7F4B;       /* Anti-Buzzer verified organic & Route Optimizer winner */
  --accent-verified-soft: #EAF6EF;
  --accent-captrap: #B25E09;        /* Shopee Rp10K / Tokopedia Rp20K cap-trap warning */
  --accent-captrap-soft: #FEF5E7;
  --accent-quarantine: #D93025;     /* Buzzer burst quarantine alert */
  --accent-quarantine-soft: #FDECEC;

  /* Elevation — Soft Diffused Storefront Shadows (NO heavy borders) */
  --shadow-card: 0 4px 24px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04);
  --shadow-card-dark: 0 12px 32px rgba(0, 0, 0, 0.14);
  --shadow-pill: 0 2px 10px rgba(0, 113, 227, 0.30);

  /* Typography — Geometric Sans Throughout (NO Instrument Serif) */
  --font-sans: "Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace; /* Tabular-nums Rupiah & metrics */
}
```

## 0B. Four Mandatory Custom Interactive Components

1. **`GooeyNav` (`components/gooey-nav.tsx`) — Apple Liquid Glass Top Navbar:**
   - Top navigation (`Picks`, `Talent Lockers`, `Vouched by Indo`, `Anti-Buzzer`) rendered inside a frosted Apple Liquid Glass pill shell (`--glass-bg`, `backdrop-filter: blur(20px)`, `--glass-border` specular edge) with `#0071E3` active pill and gooey separation transition.
2. **`TalentLockerFolder` (`ProjectFolder` fanning-folder pattern):**
   - Used in the Home Talent Lockers section and Talent Locker index.
   - Frosted Apple Liquid Glass front flap (`border-radius: 22px`, specular white top rim, soft diffused shadow over `#F5F5F7`).
   - Holds **3–5 real product photo cards** tucked inside at rest that fan out smoothly on hover/tap (`-10deg / 0deg / +10deg`, spring ease-out `<300ms`, zero motion under `prefers-reduced-motion`).
   - Front lip metadata: Talent avatar, name (`Ole Alatas`, `Karim Nasar`, `Basya`, etc.), subtitle (short role, e.g. `Wellness, EDC & Fit`; no `· Updated today` tail), and `14 picks` tabular-mono count pill.
3. **`AnimatedCounter` (`components/animated-counter.tsx`) — Instant Rupiah Budget Slider:**
   - **Placement (locked):** (a) top section of the main storefront `/` (in the Hero, before the Talent Glossary) AND (b) top section of each Talent Locker page `/talent/[slug]`. Never inside, beside, or beneath the Talent Glossary folder preview widget, and not in the category jump bar.
   - Uses `AnimatedCounter` with `prefix="Rp "` and `separator="."` (rolling tabular digits) synced to a range slider from `Rp 100.000` to `Rp 3.000.000+` with live matching-item count badge.
4. **`Faq` (`components/faq.tsx`) — iMessage-Style Chat-Bubble FAQ:**
   - Placed on `/about` directly below the 4-stage Anti-Buzzer bento grid.
   - Right-aligned user question pills (`#F5F5F7`) expanding into left-aligned `#0071E3` blue answer bubbles paired with the GEROMBALL `G` mark avatar.

---

# GEROMBALL Picks — Micro-UI Craft Constitution & Design System

> **Status:** Revamped 23 Dec 2026 — supersedes the previous "Anti-Slop UI Craft Rules" as the binding UI spec for the V1 build.
> **Paper File:** https://app.paper.design/file/01MADF61QQTP38QFAND1ZXEBPN/Pa1
> **Palette Direction:** Warm Editorial Commerce (archival ivory paper, deep ink, football-pitch forest green, disciplined terracotta accent) — unchanged.
> **Build foundation (free, self-sufficient V1):** **coss ui** (Base UI + Tailwind, MIT, shadcn-registry compatible) as the primary primitive layer, **shadcn/ui** CLI/registry tooling, and our own tokens. **Bencho MCP is an optional future Pro plug-in**, never a V1 dependency.

---

## 0. Sources of Truth (load the skill, don't work from memory)

| Source | Where installed | Governs |
| :--- | :--- | :--- |
| Benji Taylor — **stageshow** | \`.claude/skills/stageshow/\` (SKILL.md + \`references/{craft,framing,bento,motion,choreography,annotations,verify,review,rehearse}.md\`) | Faux-UI stills, editorial compositions, bento grids, framing/crops, hierarchy, story motion |
| Jakub Krehel — **make-interfaces-feel-better** | \`.claude/skills/make-interfaces-feel-better/\` (SKILL.md + \`surfaces, typography, animations, interactions, icons, feedback, performance, review\`.md) | Micro-details: concentric radii, optical alignment, shadow-as-border, image outlines, press/hover/focus, icon swaps, stable targets |
| Emil Kowalski — **emil-design-eng**, **animate**, **review-animations** (free, \`emilkowalski/skills\`) + essay *You Don't Need Animations* | \`.claude/skills/emil-design-eng/\`, \`.claude/skills/animate/\`, \`.claude/skills/review-animations/\` | Motion restraint: frequency gate, purpose gate, easing/duration budgets, interruptibility, reduced motion |
| **coss ui** (https://coss.com/ui) | Installed at build time via \`npx shadcn@latest add @coss/<component>\` (registry \`https://coss.com/ui/r/<name>.json\`) | Accessible Base UI primitives: Button, Toggle Group, Segmented Control, Menu, Select, Combobox, Dialog, Drawer, Sheet, Popover, Tooltip, Toast, Tabs, Field/Form, Number Field, Meter, Progress, Skeleton, Empty, Avatar, Badge, Card, Frame |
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

## 2. Semantic Design Tokens (\`src/styles/tokens.css\`)

Palette and fonts are unchanged. New tokens are **micro-refinements** justified by Jakub's surfaces/interactions rules (exact ring opacity, photo outline, focus, motion).

\`\`\`css
:root {
  /* Surfaces (unchanged) */
  --surface-canvas: #F6F3EC;
  --surface-card: #FDFCF9;
  --surface-elevated: #EFECE3;
  --surface-ink: #161614;

  /* Ink (unchanged) */
  --ink-primary: #161614;
  --ink-secondary: #545149;
  --ink-muted: #827E74;
  --ink-on-dark: #F6F3EC;

  /* Borders (unchanged) — structure & state only */
  --border-subtle: #E3DED2;
  --border-strong: #C7C0B0;

  /* Editorial Accents (unchanged) */
  --accent-pitch: #1B4332;
  --accent-pitch-soft: #E7F0EB;
  --accent-terracotta: #B84A27;
  --accent-terracotta-soft: #F9EBE5;
  --accent-amber: #A16207;
  --accent-amber-soft: #FEF3C7;

  /* NEW — warm ink used for rings/outlines so edges don't read as cool gray on ivory */
  --edge-ink: 22 22 20;            /* rgb of #161614, used with alpha */

  /* NEW — shadow-as-border for ELEVATED surfaces only (menus, popovers, toasts, sticky bars, drawers).
     Flat editorial cards keep the 1px --border-subtle hairline. Jakub: borders = structure, shadows = elevation. */
  --shadow-raised:
    0 0 0 1px rgb(var(--edge-ink) / 0.06),
    0 1px 2px -1px rgb(var(--edge-ink) / 0.06),
    0 2px 4px 0 rgb(var(--edge-ink) / 0.04);
  --shadow-raised-hover:
    0 0 0 1px rgb(var(--edge-ink) / 0.08),
    0 1px 2px -1px rgb(var(--edge-ink) / 0.08),
    0 2px 4px 0 rgb(var(--edge-ink) / 0.06);
  --shadow-float:                  /* popovers, menus, toast stack */
    0 0 0 1px rgb(var(--edge-ink) / 0.06),
    0 4px 12px -2px rgb(var(--edge-ink) / 0.08),
    0 12px 32px -8px rgb(var(--edge-ink) / 0.10);

  /* NEW — photo/product-image edge: pure black at low opacity, inset, so light product shots keep an edge on ivory */
  --outline-image: rgb(0 0 0 / 0.08);

  /* NEW — focus ring: always visible, never replaced by hover styles */
  --focus-ring: 0 0 0 2px var(--surface-canvas), 0 0 0 4px var(--accent-pitch);

  /* NEW — radius scale + concentric helper: outer = inner + padding (+ outer border) */
  --radius-xs: 6px;   /* chips inside padded rows, small controls */
  --radius-sm: 8px;   /* buttons, inputs, quote blocks */
  --radius-md: 10px;  /* image wells inside cards padded ≤ 12px? see §3.1 */
  --radius-lg: 14px;  /* product cards */
  --radius-xl: 16px;  /* feature/hero panels */
  --radius-pill: 999px;

  /* NEW — motion tokens (Emil's curves) */
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --dur-press: 140ms;
  --dur-hover: 150ms;
  --dur-tooltip: 125ms;
  --dur-menu-in: 200ms;
  --dur-menu-out: 150ms;
  --dur-overlay: 260ms;   /* dialog/drawer/sheet; exit ~200ms */
  --dur-icon-swap: 300ms; /* meaningful confirmation swaps only */
}
\`\`\`

Map every token into Tailwind v4 \`@theme\`. **Never hardcode hex/rgb in components.**

---

## 3. Surfaces, Edges & Alignment

### 3.1 Concentric radii (Jakub — surfaces.md; stageshow — craft.md "Nested shapes pad evenly")
- \`outerRadius = innerRadius + padding + outerBorderWidth\` when two rounded surfaces share an even inset and sit close (padding ≤ ~24px). If padding is larger or asymmetric, treat them as separate surfaces.
- **Product card:** outer \`14px\` + \`1px\` border, inner padding \`24px\` → the image well is far from the card corners, so it is an independent surface: keep \`10px\`. Do **not** force concentric math there.
- **Where it DOES apply:** image well with an inset badge/chip (e.g., 6px inset chip → well radius = chip radius + 6px); segmented control track around its selected pill; search field with an inset button; avatar ring around avatar; drawer/sheet handle area; toast with inner action button.
- coss buttons already encode this: inner highlight radius \`calc(var(--radius-lg) - 1px)\` — keep it when retheming.

### 3.2 Edges have jobs
- **Flat editorial cards/sections:** \`1px solid var(--border-subtle)\` hairline (print-circular look). Keep.
- **Elevated/floating surfaces** (filter popover, sort menu, toast stack, sticky mobile CTA bar, mobile filter drawer): \`box-shadow: var(--shadow-raised|float)\`, no extra border. Hover on an *interactive elevated* card may deepen to \`--shadow-raised-hover\` via \`transition: box-shadow 150ms ease-out\` (gated by \`@media (hover: hover)\`).
- **No redundant tonal borders** (stageshow): the image well is \`#EFECE3\` on a \`#FDFCF9\` card — the tonal step already separates it, so the well's extra 1px border is removed in the build. (If a photo is used, use the inset outline below instead.)
- **Product photos:** \`outline: 1px solid var(--outline-image); outline-offset: -1px;\` (pure black, inset). Skip for cut-out PNGs on transparent backgrounds.
- **Adjacent rows:** one edge draws the divider; never double up borders.
- **Focus ring** (\`--focus-ring\`) is never removed; forced-colors mode keeps a real border on controls whose boundary relies on a shadow ring.

### 3.3 Optical alignment (Jakub — surfaces.md; stageshow — craft.md)
- Trailing arrow icons (\`Cek Harga →\`, \`Shopee XTRA →\`): if the glyph's side-bearing looks loose, use ~2px less padding on the icon side (\`padding-inline-end\`).
- Play/external-link triangles shift 1–2px toward their point; hit area stays centered.
- **Labels in pills/badges** (category eyebrows, verified pills, route badges) are optically centered on cap height: \`text-box: trim-both cap alphabetic\` where supported.
- **Avatar initials** (\`OA\`, \`KN\`…): center on cap height, same trim; initials in JetBrains Mono or Plus Jakarta Sans 600.
- **Rupiah amounts:** tabular numerals. A big centered amount centers its **digits**; \`Rp\` hangs to the left outside the centering box (stageshow). Applies to optimizer payout figures and stat tiles.
- **No near-tangents:** edges 1–3px apart are aligned exactly or separated by ≥ 8px.
- **Text inset:** words stay ≥ 12px from card/panel edges (never < 8px). Title over subtitle: 4–6px ink gap; title sits closer to its metadata than to the next record.

---

## 4. Typography

Fonts unchanged: \`Instrument Serif\` display, \`Plus Jakarta Sans\` UI/body, \`JetBrains Mono\` for Rupiah, counts, SKUs, timestamps.

| Role | Font | Size / Line-Height | Weight | Tracking |
| :--- | :--- | :--- | :--- | :--- |
| Display Hero (Desktop) | Instrument Serif | 56px / 1.05 | 400 | -0.02em |
| Section Heading | Instrument Serif | 32px / 1.15 | 400 | -0.015em |
| Card Title | Plus Jakarta Sans | 17px / 1.3 | 600 | -0.01em |
| Body / Quote | Plus Jakarta Sans | 14px / 1.55 | 400 | 0 |
| Eyebrow / Tag | JetBrains Mono | 11px / 1.2 | 500 | 0.08em (UPPERCASE) |
| Price / Metric / Payout | JetBrains Mono | 13–15px / 1.2 | 600 | \`tabular-nums\` |
| Stat tile number (bento) | JetBrains Mono | 48–64px / 1.0 | 600 | \`tabular-nums\`, unit on same line (\`white-space: nowrap\`) |

Rules:
- \`text-wrap: balance\` on headlines, \`text-wrap: pretty\` on descriptions/quotes. No manual \`<br>\` that only works at one width.
- **Tabular numerals** on every changing or column-aligned number: prices, mention counts, authenticity scores, payout table. \`tabular-nums\` does **not** fix a digit-count change (\`Rp999.000\` → \`Rp1.000.000\`) — reserve width with a hidden widest sample in the same grid cell for counters that update live (optimizer).
- Truncation: flex child gets \`min-w-0\`, text gets \`truncate\`, actions \`shrink-0\`. Never truncate the part that distinguishes two products (model/variant/size at the end) — allow 2-line wrap on card titles instead.
- Nothing below **10px** at 390px; body ≥ 14px on mobile.
- Keep default font smoothing unless a side-by-side on macOS clearly improves small labels.
- Faux-UI text inside stageshow illustrations uses \`div\`, never \`h1–h6\`, and is \`aria-hidden\` if decorative; the real page outline stays intact.

---

## 5. Icons
- One icon family across the site (Phosphor or Lucide, chosen once), one stroke weight per size. Stroke matches text weight: 1.5px beside 400-weight text, 2px beside 500–600.
- One SVG per icon with \`currentColor\`; states via CSS color.
- Outline = default, filled = selected/active (saved pick, active bottom-nav tab, toggled filter) with identical silhouette and slot size.
- ≤ 14px icons use filled style. Icons sized on native grids (16/20/24).
- No emoji as icons; emoji only inside quoted user content. No sparkles/AI glyphs, no invented logos; marketplace names (Shopee, Tokopedia, TikTok Shop) shown as text or official marks in original proportions.
- Icon-only controls have accessible names; decorative icons are \`aria-hidden\`.

---

## 6. Motion Constitution (Emil's restraint × Jakub's detail)

### 6.1 Gate — decide before animating (Emil)
| Frequency | Decision for GEROMBALL Picks |
| :--- | :--- |
| Keyboard-initiated, 100+/day | **No animation.** Search field focus, keyboard navigation of filters/menus, Esc close. |
| Tens/day: hover on cards/rows, \`Buat …\` chip switching, category/price filter changes, tab switching | Instant or ≤ 150ms color/opacity only. No movement, no scale on hover. |
| Occasional: product quick-view dialog, mobile filter drawer/sheet, toasts (intake saved, link copied), share sheet | Standard animation within budgets below. |
| Rare/first-time: first visit hero intro, intake "logged" success | Small delight allowed (subtle stagger, success check). |

Every animation must name its purpose: **feedback, spatial consistency, state indication, preventing a jarring change, explanation (marketing only), delight (rare only)**. Can't name it → don't build it. When unsure, delete it.

### 6.2 Budgets
| Interaction | Duration | Easing |
| :--- | :--- | :--- |
| Button press (\`scale(0.96)\`, Jakub; Emil allows 0.95–0.98) | 140–150ms | \`--ease-out\`; transition on resting state so early release reverses |
| Hover color/shadow | 150ms | \`ease\` |
| Tooltip | 125–150ms in; subsequent tooltips in a group instant | \`--ease-out\` |
| Menu / popover / select | 200ms in, 150ms out | \`--ease-out\`; origin = trigger (\`var(--transform-origin)\` in Base UI) |
| Dialog (centered) | 200–260ms, from \`scale(0.98)\` | \`--ease-out\`; origin center |
| Drawer / sheet (mobile filters, intake photo sheet) | 260ms in / 200ms out | \`--ease-drawer\`; enters and exits from its own edge |
| Toast | ~300–400ms, \`ease\` acceptable (Sonner cohesion) | enters and leaves the same direction |
| Meaningful icon swap (copy → check, save → saved) | 300ms | \`cubic-bezier(0.2, 0, 0, 1)\`; scale 0.25 + blur 4px on the outgoing glyph |

- UI motion stays **< 300ms** (modals/drawers/toasts excepted). **Never \`ease-in\`** on UI. Exits faster than entrances.
- Never enter from \`scale(0)\`: start at \`scale(0.95–0.98)\` + opacity.
- Animate **transform/opacity only** (clip-path allowed; height only for accordions). Never \`transition: all\`. Transition the property that actually changes (\`scale\` vs \`transform\`).
- Transitions, not keyframes, for anything triggered rapidly (toasts, toggles). Springs only for drag/gesture dismissal.
- Stagger only for occasional intros: 30–80ms between items (Emil) — never on routine lists, filter results, or reopened menus. Focusable actions are never inside delayed groups.

### 6.3 Feedback & stable targets (Jakub — feedback.md)
- **Loading button keeps its width:** stack idle/pending labels in one grid cell; spinner never resizes the button (Design System Checklist: "spinner not changing the original button width"). Guard double submit immediately; delay spinner appearance so fast responses never flash.
- **Copy link / copy affiliate link:** swap copy → check **only after** \`navigator.clipboard.writeText\` resolves; keep focus; announce "Tersalin" via a status region; repeated copy cancels the previous reset; denied clipboard never shows the check.
- **Save pick / bookmark:** filled icon state, instant for repeated toggles; no bounce.
- **Skeletons** match final media aspect ratio, line heights and padding; \`aria-hidden\`; shimmer off under reduced motion. Keep stale results visible during refresh.
- Closed overlays are \`inert\` (opacity 0 is still focusable). Never delay dismissal to finish a fade.

### 6.4 Press, hover, hit areas (Jakub — interactions.md)
- Hover styles only inside \`@media (hover: hover) and (pointer: fine)\`; touch resting state fully usable.
- Press: \`scale(0.96)\` on occasional CTAs (\`Cek Harga\`, \`Beli di Pitch Boy\`, \`Kirim ke Taste Gate\`), plus a static pressed background. Skip scale on repeated toolbar/filter chips and large card rows.
- Suppress \`-webkit-tap-highlight-color\` only where a custom pressed background exists.
- Hit areas: **44×44px touch**, ≥ 40×40px dense desktop; extend small icon buttons with a \`::after\` inset without moving neighbors; check overlap.
- Hover-revealed actions stay reachable by keyboard and are visible by default on touch.
- Decorative fades/gradients: \`pointer-events: none\`.

### 6.5 Reduced motion & performance
- \`prefers-reduced-motion: reduce\`: keep opacity/color cues, drop movement/scale. Final state cue always preserved.
- Diagnose first-frame stalls before adding \`will-change\`; never permanent \`will-change\` on list rows.
- Verify at real speed, then at 10%; reverse mid-flight; reload with an active state (selected chip/tab must render selected without entrance).

### 6.6 Optional recipes (free transitions.dev) — only if they pass §6.1
- \`icon-swap\` / \`success-check\`: copy-link and intake-saved confirmations (rare/occasional). 
- \`tabs-sliding\`: only for a segmented control that changes occasionally; filter chips used tens/day stay instant.
- \`toast\`: intake/Telegram confirmation stack.
- \`skeleton-reveal\`: first load of catalog grids.
- **Rejected for V1:** 3D tilt, confetti, like-burst particles, shimmer text, number pop-in with bounce — gratuitous for an editorial trust product.

---

## 7. Composition: Faux-UI, Editorial Rhythm & Bento (stageshow)

### 7.1 Restraint & hierarchy
- Real words only where meaning lives; no gray placeholder text where the eye lands. **Image wells must not repeat the product title printed directly beneath them** (say it once). Wells hold the real product photo; until photos exist, a typographic plate shows **brand + product type** (e.g., \`UNIQLO · KAOS\`), not the full title.
- One number gets to be big per composition; the rest are lines.
- Compose objects, not an inventory of identical cards: hierarchy from proportion, space, material, ground.
- Judge silhouette at thumbnail size; space follows the story (the payoff gets the room).
- Keep the domain's signature content: product imagery, talent avatars (named avatars get their own color; gray discs are filler only).

### 7.2 Framing
- One hero object + at most one or two satellites of different kinds; satellites straddle the hero edge ~half outside and cover chrome, not content.
- Crop only filler; anything with words, the action, and the payoff stay whole. No sliced buttons/chips/shadows.
- One gutter; full gutter or a deliberate bleed — never stop a few px short.
- The page is the ground: no tinted "plate" behind a hero on the ivory page.
- \`compact\` mobile compositions are redesigns at 358px width, not squeezes.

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
| Hero headline | Instrument Serif 56, \`text-wrap: balance\`; stats row (148 / 3.416 / 9) in tabular mono, aligned on baseline with hairline dividers | Typography; stageshow "columns line up" |
| Hero stats | One number may be emphasized only if it is the story; otherwise equal weight | stageshow "one number gets to be big" |
| Talent Locker strip | 9 equal tiles; avatar initials cap-height centered; selected/hover = border-strong or pitch border, no lift shadow (flat editorial) | §3.2, §3.3 |
| \`Buat …\` chips + Rupiah tier | coss **Toggle Group**; selected state rendered selected on first paint; switching is **instant** (tens/day) with color change only; 44px touch height on mobile | Emil frequency gate; Jakub initial state |
| Featured Talent + Pitch Boy spotlight | Asymmetric 2-col; dark Pitch Boy panel is the one inverted surface (punctuation) | stageshow bento rule 10 |
| Vouched by Indo grid | Cards: hairline border, 14px radius; image well tonal only (no redundant border); well shows photo or brand·type plate, not the title again; quote block keeps left pitch rule | §3.2, §7.1 |
| Card CTA \`Cek Harga →\` | Press scale 0.96 (occasional), optical trailing-arrow padding, 44px hit area | §6.4, §3.3 |
| Mention count pill | Tabular mono; outline icon default | §4, §5 |
| **[Free slot] Rolling counter** | Only for a stat that updates live (none on public Home at V1) — static tabular numbers otherwise | Restraint |
| **[Free slot] Toast** | coss **Toast** only for "Tersalin" / saved-pick confirmations if those actions exist | §6.3 |

### 8.2 Talent Locker (e.g., Ole Alatas)
| Element | Micro decision |
| :--- | :--- |
| Header avatar \`OA\` |  Initials optically centered (cap-height trim); avatar on its own color |
| Stats 12 / 4 | Tabular mono; label under number with 4–6px ink gap |
| \`PINDAH LOKER\` links | Links have no hover surface; underline/color only |
| Pinned Pitch Boy banner | Dark inverted panel; CTA \`Beli Langsung di Pitch Boy →\` press feedback + static pressed state; price tabular |
| Category filter pills | coss Toggle Group; counts in labels (\`Semua (12)\`) tabular so pill widths don't jitter when data changes |
| Product cards | Image well plate = brand·type (no repeated title); episode provenance in terracotta mono; footer \`✓ Dipakai langsung\` + route button aligned on one baseline across the row |
| **[Free slot] Card swap / filter transition** | Filtering reorders cards instantly or with ≤150ms opacity; no layout choreography (tens/day) |

### 8.3 Product Detail + Organic Receipts
| Element | Micro decision |
| :--- | :--- |
| Media panel | Photo outline inset 1px black/8%; fallback plate \`Hyperblast 2.0 / ORTUSEIGHT · RUNNING\` is acceptable only if the H1 differs (it does: full name) — keep; radius independent (large inset) |
| Price + \`67 ulasan organik\` | Tabular mono; price baseline aligned with count |
| Route picker (3 options) | coss **Radio Group** styled as cards; primary route = ink fill; selected indicated by border/fill **and** a non-color cue; keyboard arrows move selection with **no animation** |
| Anti-buzzer verified panel | Pitch-soft surface; 3 metrics (67 / 25 / 0) tabular, equal columns; "25 Buzzer dikarantina" is a status — keep neutral ink, not red alarm |
| Receipts list | Each quote: handle · platform · date on one line; \`Skor organik 91/100\` tabular; \`Buka utas sumber asli ↗\` link with optical arrow; long quotes \`text-wrap: pretty\` |
| **[Free slot] Copy link** | Icon swap copy → check after clipboard success (§6.3) |
| **[Bencho optional] Image compare** | Not needed V1; product has one hero image |

### 8.4 Mobile 390px
| Element | Micro decision |
| :--- | :--- |
| Gutter | 20px sides; content width 350 |
| Talent strip | Horizontal scroll with a **deliberate peek** of the next avatar (≥ 24px visible, or cropped ≥ ⅓) — never a sliver or a label cut mid-glyph; scroll-snap optional |
| Chips | Two rows; 44px touch height; active chip filled pitch |
| Cards | 1-col; full-width CTA ≥ 44px tall; price tabular |
| Bottom nav | 4 items, ≥ 44px targets, active = filled icon + ink label; respects \`safe-area-inset-bottom\` |
| Filter drawer | coss **Drawer** from bottom, \`--ease-drawer\`, exit back down; focus trapped; reduced motion = fade |
| Compact illustrations | Redesign at 358px, not scale-down |

### 8.5 /about — Anti-Buzzer Methodology
| Element | Micro decision |
| :--- | :--- |
| Hero | Headline balance; dark audit card \`1.842\` is the one big number (consider 40→48px stat scale), unit/caption close beneath, no void |
| 4 filter stages | Currently four identical cards (flat). **Bento revamp:** one hero tile = faux-UI "karantina" receipt (a comment row being rejected, one real string), tiles 02–04 alternate: stat (\`~31%\`), component (cluster detection rows), statement (\`Minimal 3 akun organik\`). Neighbors contrast; each stat said once |
| Faux-UI receipt | stageshow kit framing: real words only on the rejected comment and verdict; placeholder bars elsewhere; crop filler; \`aria-hidden\` if decorative, with a text equivalent nearby |
| Transparency block | Three facts (\`Biaya tambahan pembeli\`, \`Rp0\`, sponsor label) as a small ruled table |
| Contributor list | Rows share one grid template; product counts tabular and right-aligned |

### 8.6 /admin/intake + Affiliate Route Optimizer
| Element | Micro decision |
| :--- | :--- |
| Talent chips (1-tap) | coss Toggle Group, single select; 44px targets; selected visible without relying on color alone |
| URL field | coss **Input Group** with status addon (\`✓ Terdeteksi\`); validation via **Field** error state; paste stays selectable |
| Upload | Dropzone/button with progress → settled file row (stageshow upload story); error state keeps input |
| Optimizer rows | Shared grid template: rank · channel · formula · payout · yield · status; all payouts tabular, right-aligned |
| Payout figures | **[Free slot] Rolling counter** (CSS/\`@starting-style\` or a tiny React counter, tabular, rolls only changed digits, last digit first) when the detected price/route changes; reduced motion = instant swap; reserve width for longest \`Rp\` value |
| Cap-trap alert | coss **Alert** amber; \`+Rp67.880 / ORDER\` tabular; not color-only (⚠ + text) |
| Submit \`Kirim ke Taste Gate →\` | Stacked labels \`Kirim ke Taste Gate\` / \`Mengirim…\` in one grid cell; disable on submit; success → toast |
| **[Free slot] Toast stack** | coss **Toast**: "Tersimpan ke antrean taste gate" / "Draft tersimpan"; stacks, pauses on hover/hidden tab, swipe/Esc dismiss, \`aria-live\` polite |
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
| Badge / pill | variants (verified pitch, talent terracotta, cap-trap amber), icon, positioning on media |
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

Global: breakpoints 390 / 768 / 1440, WCAG AA contrast on ivory, visible focus everywhere, \`prefers-reduced-motion\`, Indonesian copy length checks.

---

## 10. Component Foundation (free V1)

- **Primary primitives:** coss ui on **Base UI** — install per component: \`npx shadcn@latest add @coss/button @coss/toggle-group @coss/segmented-control @coss/menu @coss/select @coss/dialog @coss/drawer @coss/sheet @coss/popover @coss/tooltip @coss/toast @coss/tabs @coss/field @coss/input-group @coss/radio-group @coss/alert @coss/badge @coss/avatar @coss/skeleton @coss/empty @coss/meter @coss/progress\`.
- Base UI exposes \`--transform-origin\`, \`data-starting-style\`/\`data-ending-style\`, \`data-pressed\`, \`data-instant\` (tooltips) — use them for origin-aware, interruptible motion.
- **shadcn/ui** remains the CLI/registry mechanism and fallback for anything coss lacks; never mix two primitives for the same role.
- Retheme coss components to our tokens (ivory surfaces, ink primary, pitch focus ring); keep coss micro-craft already present (concentric inner radius, coarse-pointer 44px hit expansion, loading indicator that hides label without resizing).
- Rolling counters, icon swaps and toast stacks are small local components — no paid library.

### 10.1 Optional future: Bencho MCP
- Endpoint \`https://bencho.dev/api/mcp?key=…\` (Pro). Tools: \`search_blocks\`, \`get_block\`, \`list_categories\`, \`search_sounds\`, \`get_sound\`, \`get_skill\`, \`get_skill_file\`, \`search_skill\`.
- Candidate swaps if purchased: **Rolling counter** (optimizer payouts), **Toast stack** (intake confirmations), **Card swap** (locker filtering), soft click / success sounds (opt-in only).
- Rule: a Bencho block is adopted only if it is rethemed to our tokens and passes §6 and §9. V1 must build and ship without it.

---

## 11. Review Gate for Any UI Change
1. Run Jakub's review format (\`make-interfaces-feel-better/review.md\`): findings table with Before / After / Why, rejected candidates, verdict.
2. Run Emil's \`review-animations\` ten standards on any motion in the diff.
3. Check §9 states for every touched component.
4. Screenshot at 390px and 1440px; inspect for overlap, clipping, near-tangents, repeated signals; check reduced-motion path.
5. stageshow review order for compositions: framing → hierarchy/density → motion → polish.

---

## 12. Artboards in Paper (\`01MADF61QQTP38QFAND1ZXEBPN\`)

1. **01 — Desktop Home / Circular** (\`1440px\`)
2. **02 — Desktop Talent Locker: Ole Alatas** (\`1440px\`)
3. **03 — Desktop Product Detail + Social Receipts** (\`1440px\`)
4. **04 — Mobile Home & Category Browse** (\`390px\`)
5. **05 — Desktop /about Methodology & Anti-Buzzer Standard** (\`1440px\`)
6. **06 — Desktop Talent Intake + Live Affiliate Route Optimizer** (\`1440px\`)


---

## 13. Locked Storefront IA & Ranking System (v3 — Conversion-First Restructure)

Supersedes the earlier v2 split showcase layout (oversized dark Talent Spotlight cards + separate Vouched by Indo grid + bottom Talent Lockers). Retains 100% of the locked Apple Storefront visual tokens (`#F5F5F7`, `#FFFFFF`, `#0071E3`, `#1D1D1F`, `#6E6E73`, `#1B7F4B`, `#BF4800`, Apple Liquid Glass, `Plus Jakarta Sans` + `JetBrains Mono` tabular-nums).

### 13.1 The 4-Beat Storefront User Journey (Desktop 1440px & Mobile 390px)
1. **Beat 1 — Mentormind Editorial Hero + `GrainGradient` Backdrop (Locked 23 Dec 2026):**
   - **Ambient Backdrop (`components/grain-gradient.tsx`):** WebGL `GrainGradient` shader adapted to the locked Apple Storefront palette — light `#F5F5F7` / `#F7F9FC` canvas with soft diffused sky/ice-blue (`#DCEBFF` / `#BFDDFD`) ambient glows and subtle fine film grain (never neon green). Respects `prefers-reduced-motion`.
   - **Simplified 3-Item Apple Liquid Glass `GooeyNav`:** `Picks`, `Talent Lockers`, `Anti-Buzzer` (redundant `Vouched by Indo` tab removed since crowd picks live inside the unified ranked directory), paired with a clean outlined right-side pill (`Cari produk ↗`).
   - **Locked Display Headline with Inline Product Thumbnail Pills:**
     - Line 1: `'Worth it'` `[thumb 1]` `[thumb 2]` `products,`
     - Line 2: `curated by us.`
     - Bold `Plus Jakarta Sans` display type (`64px` desktop / `27px` mobile) with two crisp rounded product thumbnails tucked inline between `'Worth it'` and `products,`.
   - **3-Column Horizontal Sub-Row (Desktop; stacked cleanly on Mobile):**
     - Left: quiet 2-line anchor (`Kurasi Tanpa Buzzer` / `GEROMBALL Picks`).
     - Center: concise 2-line explainer (*Barang yang beneran dipake talent GEROMBALL dan direkomendasiin warganet Indonesia.*).
     - Right: `#0071E3` full-pill primary CTA (`Lihat Ranking ↓`).
   - **2-Card Bottom Hero Bento Row (Zero Slop):**
     - **Left Accent Card (`#0071E3` Apple Blue, `24px` radius):** White `Filter Budget` pill, big rolling `AnimatedCounter` Rupiah figure (`Rp 1.500.000`), interactive range track inside the card (`Rp 100K`–`Rp 5Jt+`), and quiet footer (`24 barang masuk budget lo`). Places the Budget Slider at the top of the main storefront with clear visual authority.
     - **Right Wide White Card (`#FFFFFF`, `24px` radius, soft shadow):** Clean editorial product preview on the left (*Dipake harian, bukan sekadar di-review.*) + two hairline-divided stat columns: `9` Talent aktif (with overlapping talent avatars + `+5`) and `4` Kategori inti (with clean category pills `Wellness`, `Sleeping`, `Fashion`, `Gadgets`). Zero middot stat chains, zero `0% PAID UGC`, zero fake legal filler.
2. **Beat 2 — Talent Glossary (Straight After Hero — Liquid Glass Folders):**
   - Focused only on the Liquid Glass `TalentLockerFolder` cards: no budget slider inside, beside, or beneath the folder preview widget. Folder flaps carry only avatar, name, short role, `N picks` pill, and (on the previewed folder) `Buka Locker →`.
   - Compact horizontal row of GEROMBALL talents (`Ole Alatas`, `Hanif Thamrin`, `Basya`, `Karim Nasar`, plus link to all 9 talents) rendered as Apple Liquid Glass `TalentLockerFolder` preview cards.
   - Hovering/tapping fans modest product thumbnails cleanly within bounds; clicking filters the directory or opens that talent's locker. No oversized dark spotlight hero cards.
3. **Beat 3 — Unified Ranked Storefront Directory (Emily Lai Clarity × Apple Craft):**
   - **Category Jump Pills (Scroll-Spy Anchors):** `Semua`, **`Wellness`**, **`Sleeping`**, **`Fashion`**, **`Electronics & Gadgets`** (no item counts like `(48)`). Pills act as in-page scroll-jump anchors with scroll-spy highlighting; `Semua` is active at top-of-page while all 4 ranked categories are visible below. The Budget Slider is NOT here; it lives in the Hero (Beat 1) and at the top of `/talent/[slug]`.
   - Categorized, explicitly ranked sections (`#1`, `#2`, `#3` per category) combining **both** GEROMBALL Talent Picks and `Vouched by Indo` picks in one scannable storefront repository:
     - **Explicit Rank Badge** (`#1` subtly elevated as a bold ink `#1` with a `1.5px rgba(0,113,227,0.22)` border; no `TOP PICK` micro-eyebrow; `#2`, `#3` in `JetBrains Mono` tabular-nums).
     - **Modest, uniform square product photo** (`82×82px` on Desktop rows, `68×68px` on Mobile cards, `1px solid rgba(0,0,0,0.06)` inset outline — zero oversized showcase photos).
     - **Product Name + Inline Origin Pill** (one quiet pill: `Ole's Pick` / `Hanif's Pick` with `16px` avatar, or `Vouched by Indo`; no `✓`, no `· N akun organik` or `· 96/100` tails) + **1-line real vouch/receipt**.
     - **Interactive Upvote Pill** (`▲ 248`, tabular-nums, pressable tactile pill) + **Rupiah Price** (`JetBrains Mono`) + **`#0071E3` `Beli` full-pill CTA**.
4. **Beat 4 — Compact Trust Closer:**
   - Slim `#1D1D1F` bar with one plain human sentence (e.g. *Semua rekomendasi di sini dicek dulu, biar yang tayang cuma barang yang beneran dipake.*) linking to `/about` methodology and the iMessage-style chat-bubble `Faq`. No formula text, no `ANTI-BUZZER · ANTI-BOT` eyebrows.

### 13.2 Core Storefront Categories (4 Locked Pillars)
- **`Wellness`** — Recovery, hidrasi, suplemen & wearable harian.
- **`Sleeping`** — Bantal ergonomis, bedding adem, sleep hygiene & recovery malam.
- **`Fashion`** — Harian, matchday fit, jam tangan & eyewear.
- **`Electronics & Gadgets`** — Audio fokus, keyboard/desk setup, travel tech & EDC.

### 13.3 Anti-Slop Consumer Copy Rule (locked 23 Dec 2026, Abdullah)
Consumer-facing storefront UI must read quiet, human, and strictly useful to the buyer, like Apple.
- **Never** on storefront surfaces (`/`, `/talent/[slug]`, product cards, nav, stageshow consumer stills): middot-chained stat/meta strings, checkmark trust pills, or internal scoring jargon. Banned examples Abdullah flagged: `✓ 0% PAID UGC · 1.842 akun organik`, `4 kategori inti · 48 barang terkurasi · Update harian`, `Tokopedia Official · Composite Score 96/100 · Talent Vouch + Organik + Upvote`. Also banned: `✓ +11 organik`, `✓ Vouched by Indo · 14 akun organik`, `TOP PICK` micro-eyebrows, `ANTI-BUZZER · ANTI-BOT`, `Skor Talent + Organik + Upvote`, `Liquid Glass Folder · 9 Kurator`, `4-Stage Anti-Buzzer · Wilson-Scored`, decorative uppercase mono eyebrows such as `APPLE LIQUID GLASS FOLDER` / `ANIMATED BUDGET SLIDER`.
- **Ranked product card anatomy (only these):** rank `#1`/`#2`/`#3`; modest square photo; product title + 1-line real human vouch; one quiet origin pill (`Ole's Pick`, `Hanif's Pick`, or `Vouched by Indo`); tactile `▲ 184` upvote pill; Rupiah price; `#0071E3` `Beli`.
- Scoring formulas, organic-account counts, composite scores, and anti-buzzer stage details live **only** in the backend and on the `/about` methodology page, never on storefront product cards or the hero.
- If a label does not help the buyer decide or buy, delete it.

### 13.4 Verified Reference Previews (HTML Source of Truth)
- Desktop Home (`1440px`): `paper-exports/preview-01-desktop-home-4beat.png` (`src/preview-01-desktop-home-4beat.html`)
- Mobile Home (`390px`): `paper-exports/preview-04-mobile-home-4beat.png` (`src/preview-04-mobile-home-4beat.html`)
- Desktop Talent Locker (`1440px`): `paper-exports/preview-02-desktop-talent-locker-ole.png` (`src/preview-02-desktop-talent-locker-ole.html`) — includes top-section `AnimatedCounter` Budget Slider and full §13.3 anti-slop compliance.
