# improve-ui Evaluation: GEROMBALL Picks Storefront (4-beat Home)

Date: 23 Dec 2026, ~04:50 WIB
Skill: `.claude/skills/improve-ui/SKILL.md` + `references/plan-template.md` (read in full)
Mode: read-only audit. Nothing in the previews, artboards, or specs was changed by this evaluation.
Written against: no git repository (commit unavailable)

## Scope
The freshly cleaned 4-beat storefront Home: `paper-exports/preview-01-desktop-home-4beat.png` (Desktop 1440) and `paper-exports/preview-04-mobile-home-4beat.png` (Mobile 390), with their HTML sources in `paper-exports/src/`. Checked against `DESIGN_SYSTEM.md` (§0A Apple tokens, §0B components, §13 locked 4-beat IA, §13.2 categories, §13.3 anti-slop copy), `ARCHITECTURE.md` §8, and `CLAUDE.md` §1. `paper-exports/02-desktop-talent-locker-ole.png` was checked only for the new Budget Slider placement rule.

## Design language
- Audited surface: Home storefront `/`, Desktop 1440px and Mobile 390px, 4-beat layout.
- Design sources: `DESIGN_SYSTEM.md` (LOCKED Apple Storefront visual identity, §13 locked IA), `ARCHITECTURE.md` §8, `CLAUDE.md` §1 rules 1–7.
- Documented decisions: 4-beat flow (Hero + Budget Slider → Talent Glossary → unified ranked directory with category jumps → trust closer); 4 locked categories `Wellness`, `Sleeping`, `Fashion`, `Electronics & Gadgets`, each with explicit `#1 / #2 / #3`; ranked card anatomy limited to rank, photo, title + 1-line vouch, one quiet origin pill, upvote pill, price, `Beli` (§13.3); Budget Slider in the Hero on `/` and at the top of `/talent/[slug]`; Apple tokens `#F5F5F7`, `#FFFFFF`, `#1D1D1F`, `#0071E3`, `#0066CC`.
- Governing owners and consumers: the preview HTML sources in `paper-exports/src/` (stand-ins for the future Next.js Home); `components/animated-counter.tsx`, `components/gooey-nav.tsx`, `TalentLockerFolder`, `Faq`.
- Explicit exceptions: None documented.

## Checks that passed (verified on the rendered PNGs)
- Anti-slop (§13.3): no middot stat chains, no `✓ 0% PAID UGC` / `akun organik` pills, no `Composite Score` footers, no `TOP PICK` eyebrows on Desktop or Mobile Home. Source grep finds only the phone status bar `5G · 100%`.
- Budget Slider placement: in the Hero on Desktop (right side) and directly under the Hero copy on Mobile, before the Talent Glossary. The Talent Glossary and the category bar no longer carry it.
- Card anatomy matches §13.1/§13.3 on both viewports: bold `#1`, modest square photo, title + one quiet origin pill (`Ole's Pick` / `Hanif's Pick` / `Vouched by Indo`), 1-line vouch, `▲` upvote pill, Rupiah price, `#0071E3` `Beli`.
- Closer bar uses one plain sentence, with no formula text.

## Findings
| # | Problem | Evidence | Proposed change | Scope | Confidence |
| --- | --- | --- | --- | --- | --- |
| 1 | `Electronics & Gadgets`, one of the 4 locked categories, is not shown as a ranked section. On Desktop it is a collapsed one-line teaser (`Sony WH-1000XM5, Keychron K2 Pro, Bellroy Transit, dan 9 lainnya` + `Buka Electronics & Gadgets ›`). On Mobile no category other than `Wellness` is rendered at all. A shopper cannot see "Number one pick for Electronics" the way they can for the other categories. | Contract: `DESIGN_SYSTEM.md` §13.1 Beat 3 "Categorized, explicitly ranked sections (`#1`, `#2`, `#3` per category)" and §13.2 lists all 4 as locked pillars; Abdullah's brief: "I want wellness. I can see it straight. Number one pick for wellness is this." Runtime: `paper-exports/src/preview-01-desktop-home-4beat.html` teaser block; `preview-04-mobile-home-4beat.html` contains only the `Wellness` section head. | Render `Electronics & Gadgets` (Desktop) and `Sleeping`, `Fashion`, `Electronics & Gadgets` (Mobile) as the same ranked `#1 / #2 / #3` sections used by `Wellness`, `Sleeping`, and `Fashion` on Desktop. | Desktop Home, Mobile Home | High |
| 2 | The Talent Locker page artboard has no Budget Slider, although the placement is now locked to the top of each Talent Locker page. It also still shows anti-slop violations: the `TALENT LOCKER · GEROMBALL` eyebrow, the `100% Dipake Sendiri` / `0 Paid UGC` stat tiles, `✓ Lolos Anti-Buzzer · 7 Akun Organik`, and `VERIFIED · 9 AKUN ORGANIK` card eyebrows. | Contract: `CLAUDE.md` §1 rule 7 and `DESIGN_SYSTEM.md` §0B/§13.3 (locked 23 Dec after Abdullah's note). Runtime: `paper-exports/02-desktop-talent-locker-ole.png` (exported 04:11, before this pass). | Update the Talent Locker artboard: put the `AnimatedCounter` Budget Slider at the top of the page and strip the middot/stat/eyebrow micro-copy per §13.3. | `/talent/[slug]` (Desktop + Mobile) | High (the artboard predates the rule, so this is drift, not a regression) |
| 3 | The category bar's selected state is ambiguous. `Wellness` is filled black as if it were a filter, but `Sleeping` and `Fashion` sections are still listed below it, so the selection does not match what is shown. The pill also reads `Semua (48)`, a count-in-parentheses label that adds noise. | Contract: §13.1 Beat 3 calls these "Category Jump Pills", i.e. anchors to sections, not filters. Runtime: Desktop category bar with `Wellness` active above three visible categories. Rendered evidence shows the contradiction between the selected state and the content. | Treat the pills as jump anchors: highlight the section currently in view as the shopper scrolls, and show `Semua` without the `(48)` count. | Desktop Home category bar (Mobile chips inherit) | Medium |

## Improve first
Finding 1. It directly blocks Abdullah's core goal: a shopper should land, pick a category, and immediately see its #1. On Mobile, three of the four categories are missing from the page entirely, and on Desktop the fourth category is hidden behind a teaser.

## Other observations (not findings under the proof gate)
These are taste or hierarchy notes. They lack a binding contract, so they are listed for Abdullah's judgement only.
- Desktop Talent Glossary: the folder flaps have a mostly empty lower half, since only Ole's folder shows `Buka Locker →`. The flap could be shorter, or every folder could show the same quiet link.
- Mobile Talent Glossary: only about 2 of the folders are visible, and the second is cut mid-card with no deliberate peek cue. §8.4 asks for a deliberate peek on mobile strips.
- Nav still lists `Vouched by Indo` as a separate destination even though crowd picks now live inside the unified directory. Decide whether it becomes a filtered view of the directory or is removed.
- `stageshow/01-bento-showcase.png` still has methodology-tile jargon (`4-STAGE ANTI-BUZZER GATE`, `QUARANTINED · BUZZER BURST`, `SCORE 94/100`, `ROUTE OPTIMIZER · PAYOUT/ORDER`). `02` and `03` are methodology/internal stills and keep their diagnostic labels. Fine if they are internal, but clean them if they will be shown to consumers.
- The Paper artboards were not re-synced (Paper MCP daily limit earlier). The HTML previews are the current source of truth.

## Draft implementation plans (proposed, pending Abdullah's selection)

### Plan 1: Show every locked category as a ranked Top 3
Written against: unavailable

#### Evidence chain
- Surface: `paper-exports/src/preview-01-desktop-home-4beat.html`, `paper-exports/src/preview-04-mobile-home-4beat.html`
- Problem: Electronics & Gadgets is a teaser on Desktop; Mobile renders only Wellness.
- Design evidence: `DESIGN_SYSTEM.md` §13.1 Beat 3, §13.2, §13.3
- Owner: Home storefront previews (later `src/app/page.tsx`)
- Scope and affected surfaces: Desktop Home, Mobile Home
- Uncertainty: product data for Electronics top 3 is placeholder.

#### Design decision
Every locked category gets the same ranked section component, so the #1 pick of each category is visible by scrolling.

#### Reuse
- Desktop `.cat-sec` + `.row` ranked rows; Mobile `.m-card` ranked cards
- Exemplar: the Desktop `Sleeping` section

#### Changes
1. Desktop Home: replace the Electronics teaser with a `cat-sec` holding #1–#3 rows.
   - Preserve: card anatomy, quiet origin pills, upvote/price/Beli layout.
   - Verify: four ranked sections, each with #1, #2, #3.
2. Mobile Home: add `Sleeping`, `Fashion`, `Electronics & Gadgets` sections after `Wellness`, each with 3 `m-card`s and a `N barang ›` link.
   - Preserve: category chips above the directory.
   - Verify: all four categories reachable by scroll and by chip.

#### Scope
- Inherit: Home Desktop and Mobile.
- Verify: category chip jump targets.
- Exclude: Talent Locker pages, /about.

#### Validation
- Product: a shopper can see the #1 of any of the 4 categories by scrolling.
- Interface: 1440 and 390 widths; long product names.
- System: reuse existing row/card markup, no new pattern.
- Repository: re-render with headless Chrome and inspect the PNGs.

#### Stop conditions
- Stop if Abdullah decides Electronics should stay a teaser on Home.

#### Design documentation
- None; §13 already requires this.

### Plan 2: Bring the Talent Locker page in line with the slider and copy rules
Written against: unavailable

#### Evidence chain
- Surface: `paper-exports/02-desktop-talent-locker-ole.png`
- Problem: no Budget Slider at the top; leftover stat tiles and middot eyebrows.
- Design evidence: `CLAUDE.md` §1 rules 6–7; `DESIGN_SYSTEM.md` §0B AnimatedCounter placement, §13.3
- Owner: Talent Locker artboard / `/talent/[slug]`
- Scope and affected surfaces: all talent locker pages
- Uncertainty: Paper sync depends on MCP availability.

#### Design decision
Place the Budget Slider at the top of the Talent Locker page and remove micro-copy that §13.3 bans.

#### Reuse
- Hero Budget Slider card from `preview-01-desktop-home-4beat.html` (`.hero-budget`)
- Quiet origin pill style from the Home rows

#### Changes
1. Talent Locker header: add the Budget Slider at the top, under or beside the talent header.
   - Preserve: talent identity, signature pick.
   - Verify: the slider is visible before the locker grid.
2. Talent Locker copy: remove the `TALENT LOCKER · GEROMBALL` eyebrow, the `100% / 0` stat tiles, and the `✓ Lolos Anti-Buzzer · 7 Akun Organik` / `VERIFIED · N AKUN ORGANIK` labels.
   - Preserve: talent name, vouch quotes, prices.
   - Verify: grep finds no `·` stat chains or `Organik` counts.

#### Scope
- Inherit: every `/talent/[slug]`.
- Verify: Mobile locker.
- Exclude: /about methodology.

#### Validation
- Product: visitor can set a budget at the top of a locker.
- Interface: Desktop 1440, Mobile 390.
- System: same slider component as Home.
- Repository: re-render and inspect.

#### Stop conditions
- Stop if Abdullah wants the locker to stay unfiltered.

#### Design documentation
- None; already recorded.

### Plan 3: Make the category pills read as jump anchors
Written against: unavailable

#### Evidence chain
- Surface: Desktop Home category bar
- Problem: `Wellness` is shown selected while other categories are listed below.
- Design evidence: `DESIGN_SYSTEM.md` §13.1 Beat 3 "Category Jump Pills"
- Owner: Home category bar
- Scope and affected surfaces: Desktop and Mobile Home
- Uncertainty: whether the pills were meant to filter rather than jump. Abdullah should confirm.

#### Design decision
Use the pills as in-page anchors with scroll-spy highlighting, and drop the count from `Semua (48)`.

#### Changes
1. Category bar: label `Semua`; active pill follows the section in view.
   - Preserve: pill styling.
   - Verify: scrolling to Sleeping highlights Sleeping.

#### Validation
- Interface: scroll through all sections on Desktop and Mobile.

#### Stop conditions
- Stop if the pills are intended as filters; in that case the selected pill should hide the other sections instead.

#### Design documentation
- Record the chosen behaviour (jump vs filter) in §13.1 Beat 3.
