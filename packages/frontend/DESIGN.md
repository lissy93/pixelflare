---
name: Pixelflare Homepage
description: The build-instruction booklet. Sky page, keyline ink, white call-out sheets, one red piece.
colors:
  sky: '#9fd8ff'
  sky-deep: '#6dc0f7'
  ink: '#12161c'
  ink-soft: '#2c3a4a'
  paper: '#ffffff'
  paper-ink: '#12161c'
  paper-muted: '#4b5a6b'
  paper-line: '#dbe6f2'
  brick-red: '#e5322d'
  brick-red-deep: '#c4231f'
  build-yellow: '#ffcd00'
  guide-blue: '#1266c8'
  go-green: '#15803d'
  amber: '#8a5a00'
  cloudflare-orange: '#f6821f'
  stud: 'rgb(18 22 28 / 0.14)'
typography:
  display:
    fontFamily: 'Geist, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(2.4rem, 4.6vw, 4.2rem)'
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: '-0.035em'
  numeral:
    fontFamily: 'Geist, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(3.5rem, 8vw, 6.5rem)'
    fontWeight: 900
    lineHeight: 0.85
    letterSpacing: '-0.05em'
    fontVariation: 'tabular-nums'
  headline:
    fontFamily: 'Geist, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(1.9rem, 3.6vw, 3rem)'
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: '-0.025em'
  title:
    fontFamily: 'Geist, ui-sans-serif, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: 'Geist, ui-sans-serif, system-ui, sans-serif'
    fontSize: 'clamp(1rem, 1.3vw, 1.125rem)'
    fontWeight: 400
    lineHeight: 1.55
  cell:
    fontFamily: 'Geist, ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.9rem'
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: 'Geist, ui-sans-serif, system-ui, sans-serif'
    fontSize: '0.7rem'
    fontWeight: 700
    lineHeight: 1
    letterSpacing: '0.08em'
  mono:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    fontSize: '0.78rem'
    fontWeight: 400
    lineHeight: 1.55
rounded:
  swatch: '2px'
  image: '6px'
  inset: '8px'
  sm: '10px'
  btn: '12px'
  md: '16px'
  pill: '999px'
spacing:
  keyline: '2px'
  stud: '24px'
  xs: '0.35rem'
  sm: '0.75rem'
  md: '1.5rem'
  cell: 'clamp(1.1rem, 2vw, 1.5rem)'
  head: 'clamp(2rem, 4vw, 3rem)'
  step: 'clamp(4rem, 8vw, 7rem)'
  gutter: 'clamp(1rem, 4vw, 2.5rem)'
components:
  button-primary:
    backgroundColor: '{colors.brick-red}'
    textColor: '{colors.paper}'
    typography: '{typography.title}'
    rounded: '{rounded.btn}'
    padding: '0.7rem 1.35rem'
    height: '3rem'
  button-primary-hover:
    backgroundColor: '{colors.brick-red-deep}'
    textColor: '{colors.paper}'
  button-keyline:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.paper-ink}'
    typography: '{typography.title}'
    rounded: '{rounded.btn}'
    padding: '0.7rem 1.35rem'
    height: '3rem'
  button-lg:
    rounded: '{rounded.btn}'
    padding: '0.9rem 1.75rem'
    height: '3.5rem'
  button-sm:
    rounded: '{rounded.sm}'
    padding: '0.5rem 1rem'
    height: '2.5rem'
  button-icon:
    rounded: '{rounded.btn}'
    padding: '0'
    width: '2.75rem'
    height: '2.75rem'
  sheet:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.paper-ink}'
    rounded: '{rounded.md}'
  sheet-tab:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.paper}'
    typography: '{typography.label}'
    padding: '0.35rem 0.75rem'
  sheet-tab-yellow:
    backgroundColor: '{colors.build-yellow}'
    textColor: '{colors.ink}'
  sheet-tab-red:
    backgroundColor: '{colors.brick-red}'
    textColor: '{colors.paper}'
  step-tab:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.paper-ink}'
    typography: '{typography.label}'
    rounded: '{rounded.pill}'
    padding: '0.35rem 0.8rem'
  tag:
    backgroundColor: '{colors.build-yellow}'
    textColor: '{colors.ink}'
    rounded: '{rounded.pill}'
    padding: '0.25rem 0.6rem'
  cell:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.paper-ink}'
    padding: '{spacing.cell}'
  row:
    backgroundColor: 'transparent'
    textColor: '{colors.paper-ink}'
    rounded: '{rounded.sm}'
    padding: '0.8rem 0.9rem'
  icon-box:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.paper-ink}'
    rounded: '{rounded.sm}'
    width: '2.5rem'
    height: '2.5rem'
  icon-box-red:
    backgroundColor: '{colors.brick-red}'
    textColor: '{colors.paper}'
  icon-box-yellow:
    backgroundColor: '{colors.build-yellow}'
    textColor: '{colors.ink}'
  icon-box-sky:
    backgroundColor: '{colors.sky}'
    textColor: '{colors.ink}'
  code:
    textColor: '{colors.paper-ink}'
    typography: '{typography.mono}'
    rounded: '{rounded.sm}'
    padding: '0.9rem 1rem'
---

# Design System: Pixelflare Homepage

## Overview

**Creative North Star: "The Build-Instruction Booklet"**

The homepage is a brick-set instruction book. One image is the piece, the visitor's README, blog, email or site is the seat, and every section is a numbered step that clicks it into place. The page is sky blue and ruled by a stud grid; everything drawn on it is either black 2px keyline ink or a white call-out sheet with a corner tab. Brick red is reserved for the piece being placed and the one action that places it. Build yellow marks inventory: tags, ticks, the focus ring. Dashed red guide arrows show where a piece goes.

It is a flat, printed world. Depth comes from keylines and from sheets sitting on the page, not from shadows or glass. Density is booklet density: big numerals and headlines with generous step spacing, then tightly packed cells inside each sheet. Cheerful, literal, a little toy-like, and honest: the piece in the hero diagram is a real file served from pixelflare.cc, and the sheets show real screenshots and real curl requests at 1:1.

Scope: this world applies to the homepage only. It lives under the `.pf-home` root in `src/routes/+page.svelte` and is styled by `src/lib/styles/home-world.css` plus the components in `src/lib/components/home/`. The rest of the app (dashboard, docs, login) still uses the incumbent Tailwind 4 + DaisyUI 5 theme system from `src/app.css` with Geist and the `--color-primary-*` blue ramp. The homepage must keep working under every DaisyUI theme the site offers; it switches to its own "night build" tokens under the dark themes listed in `home-world.css` (dark, dracula, night, synthwave, dim, sunset, business) and ignores the theme's own palette otherwise.

Direction contract (impeccable, seed b53d98f8), copied from `+page.svelte`:

> THESIS: The homepage is a build-instruction booklet. One image is the piece, the visitor's README, blog, email or site is the seat, and every section is a numbered step that clicks it into place. It refuses the dark-gradient, glass-card, badge-heading-grid page the category ships.
>
> OWN-WORLD: Sky-blue page ruled by a stud grid, black 2px keyline ink, white 1:1 call-out sheets with corner tabs, brick red for the piece being placed, build yellow for inventory tags, dashed guide arrows. Geist at heavy weights, oversized step numerals on a rail.
>
> STORY: Understand in one glance that an image you upload seats permanently into whatever you write; believe it because the piece in the diagram is a real file served from pixelflare.cc; act on Get Started or GitHub.
>
> FIRST VIEWPORT: Left, the headline with rotating piece and seat words, lede, red Get Started plus keyline GitHub, and what comes in the box. Right, the exploded step: the dino at 1:1 with its live path, a dashed red arrow, the document frame it drops into, and the embed line beneath.
>
> FORM: Brick build-instruction book, a dealt challenger that beat grounded candidate 5 on audience identification and product clarity.

**Key Characteristics:**

- Sky-blue page with a 24px stud grid; white sheets with 2px ink keylines on top of it
- Every section is a numbered step: oversized numeral on the rail, heavy headline with one red word, then a yellow inventory tag
- Brick red means "the piece" and "the primary action"; it is never decoration
- Build yellow means inventory and attention: tags, ticks, focus rings, the finished "live" state
- Grouped content is one sheet divided by keylines, never a grid of floating cards
- One shadow, soft and offset, on sheets and buttons; no other depth effects
- Real things at 1:1: live CDN images, real screenshots, real curl commands
- One authored motion moment (the piece seating into the document); everything else is a short fade

## Colors

A printed booklet palette: one sky, one ink, one paper, and two set-piece colours (brick red and build yellow) plus small role colours for green "go" and blue "guide".

### Primary

- **Brick Red** (`brick-red`): the piece being placed and the one primary action. Used for the primary button, the selected icon box in pickers, the red word in headlines, the dashed seat outline and guide arrow, the red sheet tab that marks "this is the live thing", the deploy sub-step numerals, and the greeked button in the hero's website frame. Hover deepens to **Brick Red Deep** (`brick-red-deep`). Red text on the sky page is only ever headline-weight (800), where it holds contrast.
- **Build Yellow** (`build-yellow`): inventory and attention. Yellow pill tags with ink keyline (`pf-tag`), yellow icon boxes, yellow tick squares in the "what's in the box" lists, the yellow "live" pipeline node and sheet tab, and every keyboard focus ring (3px). Text on yellow is always fixed ink `#12161c`, in both light and dark builds.

### Secondary

- **Sky** (`sky`): the page itself, and at low mix (14% to 45% into paper via `color-mix`) the tint for hover and selected rows, code blocks, pipeline nodes, and the popular pricing tier. **Sky Deep** (`sky-deep`) exists as a token but the build reads it nowhere; keep it for a darker sky accent if one is needed.
- **Guide Blue** (`guide-blue`): the dashed underline under the rotating "seat" word in the hero headline. That is its only job.
- **Go Green** (`go-green`): success and progress inside sketches and tables: upload progress bars, on-toggles, included-feature checks in pricing.

### Tertiary

- **Cloudflare Orange** (`cloudflare-orange`): partner brand colour, confined to step 07. Orange fills the Cloudflare service icon boxes (with an ink icon, since white on orange fails contrast), the logo, and the underline of the highlight word beside it (the word itself stays ink, a scoped override of `pf-hl`). Figures in that step are ink. It is the same value in the night build. Don't use it outside that step.

### Neutral

- **Ink** (`ink`): all keylines, headline and body text on the page, the fill of default sheet tabs, and the grout between cells. **Ink Soft** (`ink-soft`) is the subtitle and lede colour on the sky page.
- **Paper** (`paper`): the sheet. **Paper Ink** (`paper-ink`) is text on a sheet, **Paper Muted** (`paper-muted`) is secondary text on a sheet (cell text, row descriptions, small labels, part counts), **Paper Line** (`paper-line`) is the hairline inside a sheet: greeked text bars, code block borders, image borders in sketches, table row dividers, the contents strip dividers.
- **Stud** (`stud`): the grid dot, ink at 14% (12% of paper-ink in the night build).

### Night build

Under the dark DaisyUI themes the same grammar runs on a deep blue page: sky `#0d2140`, sky-deep `#163a66`, ink `#eaf3ff`, ink-soft `#b9cbe0`, paper `#101b2e`, paper-ink `#eaf3ff`, paper-muted `#a4b6cb`, paper-line `#24375a`, brick red `#ef4a45` (deep `#d8332e`), build yellow `#ffd23f`, guide blue `#6cb4ff`, go green `#4ade80`. Keylines become light ink on dark paper; red and yellow fills keep their fixed white or `#12161c` text. Nothing else changes: no different shadows in kind, no new surfaces.

### Named Rules

**The One Piece Rule.** Brick red marks the piece and the action that places it. On any step there is one red button at most, one red word in the headline, and red icon boxes only for the selected row. Never red backgrounds, red borders on sheets, or red as a decorative accent.

**The Fixed Ink Rule.** Text on a yellow or red fill is a literal colour (`#12161c` on yellow, `#ffffff` on red), not a theme token, so it stays legible in every DaisyUI theme.

**The Tinted Paper Rule.** Hover, selected and "current" states inside a sheet are the sky mixed into paper (25% to 45%), never a new hue. Sky tint on white reads as "this cell is picked up".

## Typography

**Display Font:** Geist (with ui-sans-serif, system-ui fallbacks), inherited from the app's `--font-geist`.
**Body Font:** Geist, same face.
**Label/Mono Font:** ui-monospace stack (SFMono-Regular, Menlo, Consolas) for paths, embed lines, code sheets and the README file chip.

**Character:** One family at heavy weights does all the work. Numerals go to 900 with tight negative tracking and tabular figures so step numbers line up on the rail; headlines sit at 800; sheet titles at 700; body is regular and set with `text-wrap: pretty`. Nothing on the page is lighter than 400 and nothing decorative is added to the face.

### Hierarchy

- **Display** (800, `clamp(2.4rem, 4.6vw, 4.2rem)`, 1.04, -0.035em): the hero headline only. Contains the rotating red piece word and the dashed-underlined seat word.
- **Numeral** (900, `clamp(3.5rem, 8vw, 6.5rem)`, 0.85, -0.05em, tabular): the step number on the rail of every `pf-step-head`. Decorative, `aria-hidden`; the heading carries the readable label and the yellow step tag names the part.
- **Headline** (800, `clamp(1.9rem, 3.6vw, 3rem)`, 1.05, -0.025em, balanced): the `pf-h2` of each step, with exactly one `pf-hl` red word, underlined in ink at 0.09em.
- **Figure** (900, `clamp(1.6rem, 2.6vw, 2.2rem)` in the CTA, `clamp(1.8rem, 3vw, 2.6rem)` in Cloudflare, 1, -0.04em, tabular): stat values inside divided cells. Also the 900 / 1.1rem count numerals in the contents strip and the parts inventory.
- **Title** (700, 1rem, 1.3): `pf-cell-title` and row titles (0.95rem). Strip CTA titles step up to 800 / 1.15rem.
- **Body** (400, `clamp(1rem, 1.3vw, 1.125rem)`, 1.55, max 44rem): the `pf-sub` under each headline, in ink-soft. The hero lede runs slightly larger (`clamp(1.05rem, 1.4vw, 1.2rem)`, max 36rem) with a 700 first line.
- **Cell** (400, 0.9rem, 1.5, paper-muted): `pf-cell-text` and row descriptions (0.82rem / 1.45).
- **Label** (700, 0.7rem, 0.08em to 0.1em, UPPERCASE): sheet tabs and step tags. Mono tabs drop the uppercase and tracking at 0.72rem. Request/Response labels in the API sheet use the same style in paper-muted.
- **Tag** (700, 0.72rem, 0.04em): `pf-tag` text, no uppercase.
- **Mono** (400, 0.78rem, 1.55): `pf-code`. The hero embed line and sheet-tab paths run at 0.72rem.

### Named Rules

**The One Red Word Rule.** Every headline highlights exactly one phrase with `pf-hl`, and inside `pf-h2` that phrase is also underlined in ink. Never two highlights, never a highlight in body copy.

**The Heavy Numeral Rule.** Anything that counts (step numbers, part counts, stats, sub-step badges) is 900 weight, negative tracked, tabular. Numbers are the booklet's signposts and must look like it.

## Layout

The page is one column of numbered steps. Each `pf-step` is a section with `padding-block: clamp(4rem, 8vw, 7rem)` and the stud grid behind it (`pf-studs`: 1.5px ink dots on a 24px grid, offset 12px). Content sits in `pf-container` at max 76rem with `clamp(1rem, 4vw, 2.5rem)` side gutters.

Every step opens with a `pf-step-head`: a 2px ink rule across the top, then a two-column grid of numeral (auto) and content (1fr) with `clamp(1rem, 3vw, 2.5rem)` between them, `clamp(1.25rem, 2.5vw, 2rem)` above, and `clamp(2rem, 4vw, 3rem)` below. The step tag (`pf-tag pf-step-tag`) sits under the subtitle, 1rem below, never above the heading.

Below the head, steps use one of two spreads:

- **Spread**: two sheets side by side with a 1.5rem gap, weighted toward the "figure" side (1 : 1.15 for web UI, 1 : 1.2 for API, 1 : 1.4 for deployment, 1.5 : 1 for stats, 0.9 : 1.1 for the CTA, 1.25 : 1 in the hero). A full-width strip sheet may follow at 1.5rem.
- **Divided sheet** (`pf-cells`): one keyline-bordered sheet with 2px ink grout between cells. Column counts by content: 3 for parts and the Cloudflare figures, 2 for the ownership checklist, 4 for Cloudflare bricks and pricing tiers. The page carries one big-figure sheet only; the CTA figures are a keyline spec list (`dl.spec`, bold value then label per row).

Rhythm inside sheets: cell padding `clamp(1.1rem, 2vw, 1.5rem)`; picker sheets pad `2.25rem 0.75rem 0.75rem` (the top clears the tab); content sheets pad `2.5rem 1.25rem 1.25rem` or `2.5rem 1.5rem 1.5rem`; rows stack at 0.2rem; list items at 1rem to 1.25rem; strips pad `1.25rem 1.5rem`. Small gaps are 0.35rem to 0.9rem; section-level gaps are 1.5rem.

The contents strip between the hero and step 01 is a full-bleed white band with 2px rules above and below, nine flex items separated by paper-line keylines, horizontally scrollable with the scrollbar hidden.

Responsive rules, all `max-width` queries in the components:

- 1023px: hero stacks to one column (3rem gap), diagram moves below the copy.
- 1100px / 1000px: pricing tiers and Cloudflare bricks go from 4 to 2 columns.
- 900px: every two-sheet spread stacks; the sticky preview sheet (top 5rem) becomes static; 3-column parts go to 2.
- 800px / 700px: CTA spread stacks; ownership checklist goes to 1 column.
- 640px: contents strip becomes a 3-column grid, the deploy pipeline stacks with down arrows; hero piece and arrow shrink, doc frame min-height drops to 15rem.
- 560px / 480px: all divided sheets go to 1 column; organise and sharing sketches go to 1 column.

Everything uses logical properties (`inset-inline-start`, `margin-inline-end`, `border-inline-start`), so the layout mirrors under RTL without extra rules.

## Elevation & Depth

Flat and printed. Depth is conveyed by the 2px ink keyline and by white paper sitting on the sky page. There is exactly one shadow token and it is soft, offset down, and pulled in (`0 10px 24px -14px`), so it reads as a sheet resting on the page rather than a floating card. No glass, no blur, no gradients, no inner shadows, no layered surfaces.

### Shadow Vocabulary

- **Sheet rest** (`box-shadow: 0 10px 24px -14px rgb(18 22 28 / 0.35)`): every `pf-sheet`, `pf-cells` and `pf-btn` at rest. In the night build it becomes `0 10px 24px -14px rgb(0 0 0 / 0.6)`.
- **Button lift** (`box-shadow: 0 14px 26px -14px rgb(18 22 28 / 0.45)` with `translateY(-2px)`): `pf-btn` on hover; `:active` returns to 0 offset.

### Named Rules

**The One Shadow Rule.** Sheets and buttons get the rest shadow and nothing else does. Icon boxes, tags, tabs, cells, rows and code blocks are keyline-only.

**The Keyline Is The Edge Rule.** If two things need separating, draw a 2px line (ink between sheets and cells, paper-line inside a sheet). Never separate with a shadow, a background shift alone, or whitespace that pretends to be a border.

## Shapes

Rounded-brick geometry. Sheets and divided sheets use 16px corners (`--pf-radius`); buttons 12px; the smaller keyline boxes (icon boxes, rows, code blocks, pipeline nodes, sub-step numerals, brand mark) 10px (`--pf-radius-sm`); images inside sheets 6px to 8px; the tiny red swatch on the step tag 2px. Pills (tags, step tags, greeked text bars, address bar) are fully round at 999px.

Every filled shape carries the same 2px ink border (`--pf-line`). Inside a sheet, structural hairlines use paper-line at the same 2px, with 1px only in the pricing tables. Sheet tabs are cut into the sheet's top-start corner, offset by -2px so they sit on the keyline, with a 16px outer corner and a 10px inner corner. Step tags are yellow pills with a red 2px-radius swatch before the text. Seats are 2px dashed red at 10px radius, tinted red at 6%.

## Components

Everything here lives in `src/lib/styles/home-world.css` under the `pf-` prefix and is composed by the section components. Icons are lucide at `strokeWidth={2.25}` (2.5 in the compact deploy step titles, 3 for ticks), sized 16 to 22 inside boxes.

### Buttons (`pf-btn`)

- **Character:** a keyline brick you can press.
- **Shape:** 12px corners, 2px ink border, min-height 3rem, `0.7rem 1.35rem` padding, 700 / 0.95rem, 0.55rem gap to the icon, rest shadow.
- **Primary** (`pf-btn--primary`): brick red fill, white text; hover deepens the red. One per step.
- **Keyline** (default): paper fill, paper-ink text. The GitHub button, docs and GitHub icon buttons, contents links, pricing "included" toggles.
- **Sizes:** `--lg` (3.5rem, `0.9rem 1.75rem`, 1.05rem) for hero and CTA; `--sm` (2.5rem, `0.5rem 1rem`, 0.85rem, 10px radius) for link rows and pricing expanders; `--icon` (2.75rem square, no padding).
- **Hover / Active:** lifts 2px with the lift shadow over 160ms `cubic-bezier(0.2, 0.8, 0.2, 1)`; active returns to 0. Under reduced motion no transform and no transition.
- **Focus:** 3px build-yellow outline, 2px offset.

### Sheets (`pf-sheet`)

- **Character:** a white call-out page pinned to the sky.
- **Corner Style:** 16px.
- **Background:** paper, paper-ink text, 2px ink border.
- **Shadow Strategy:** rest shadow (Elevation).
- **Tab** (`pf-sheet-tab`): ink fill, paper text, 700 / 0.7rem uppercase 0.08em, absolutely placed in the top-start corner, nowrap with ellipsis. Variants: `--mono` for file paths (mono 0.72rem, no uppercase), `--yellow` for the finished "live" state, `--red` for "this is the real thing" (live dashboard, preview, example request, deploy workflow).
- **Internal Padding:** top clears the tab (2rem to 2.5rem), sides 0.75rem to 1.5rem. Image sheets have zero padding and a 2px ink rule under the tab before the image.

### Divided sheets (`pf-cells` / `pf-cell`)

- **Character:** one sheet ruled into cells; the parts list of the booklet.
- **Style:** ink background with a 2px gap acting as grout, 2px ink border, 16px corners, overflow hidden, rest shadow. Each cell is paper with `clamp(1.1rem, 2vw, 1.5rem)` padding and `min-width: 0`.
- **Content:** `pf-cell-title` (700 / 1rem) and `pf-cell-text` (0.9rem, paper-muted). Parts cells put a sky icon box and a 900-weight count on one line; checklist cells lead with a yellow icon box; figure cells centre a 900 numeral; the popular pricing tier is sky-tinted (28%) with a yellow `pf-tag` and a primary button.

### Rows (`pf-row`)

- **Character:** a pick-a-part list; hovering or clicking a row swaps the sheet beside it.
- **Style:** full-width button, transparent with a transparent 2px border, 10px corners, `0.8rem 0.9rem` padding, 0.85rem gap, left-aligned, icon box plus title (700 / 0.95rem) and description (0.82rem, paper-muted).
- **State:** hover tints sky 35% into paper; `aria-selected="true"` tints 45% and shows the ink border, and the row's icon box turns red. Selection also follows `mouseenter`. 140ms ease; focus is a 3px yellow outline inset by 3px.

### Icon boxes (`pf-icon`)

- **Style:** 2.5rem square, 2px ink border, 10px corners, paper fill by default, lucide icon at 18 to 22px, stroke 2.25.
- **Variants:** `--red` (the selected or active part), `--yellow` (inventory and guarantees), `--sky` (neutral parts and expanders), `--orange` (Cloudflare bricks only).

### Tags (`pf-tag`)

- **Style:** build-yellow pill with 2px ink border, `0.25rem 0.6rem`, 700 / 0.72rem, 0.04em, fixed ink text. Used for the popular pricing badge and the "AI" chip in the search sketch.

### Step head (`pf-step-head` / `pf-step-num` / `pf-h2` / `pf-sub` / `pf-step-tag`)

- **Character:** the top of every page in the booklet, rendered by `StepHead.svelte` with `num`, `tab`, `subtitle` and a `title` snippet.
- **Style:** 2px ink top rule; numeral at 900 on the rail; headline with one `pf-hl` word; subtitle in ink-soft at max 44rem; yellow `pf-tag` with red swatch under the subtitle carrying the step's verbatim badge string.

### Code (`pf-code`)

- **Style:** mono 0.78rem / 1.55, `pre` with horizontal scroll, `0.9rem 1rem` padding, 2px paper-line border, 10px corners, sky tinted 14% into paper. The hero embed line overrides to an ink border, paper fill, rest shadow and `pre-wrap`.

### Guide arrow (`pf-arrow`)

- **Style:** inline SVG in brick red, 3px round-capped strokes, `.dashed` path at `6 8` dash, solid filled `.head` triangle. In the hero it is absolutely placed from the piece sheet to the seat.

### Greeked lines (`pf-greek`)

- **Style:** 0.5rem-tall paper-line pills at percentage widths, used in the wordless document frames and UI sketches so a real image sits among stand-in text without adding copy.

### Contents strip (`StepsContents.svelte`)

- **Style:** white band with 2px ink rules, items divided by paper-line, 900 / 1.1rem numeral plus 600 / 0.8rem muted label, sky-tinted hover (30%), yellow inset focus. In-page anchors to each step; smooth scroll with 4.5rem scroll padding, disabled under reduced motion.

### Hero diagram (`HeroDiagram.svelte`)

The signature figure. A small piece sheet (11rem, 8.5rem on phones) holds the live dino at `/w512` with its path as a mono tab; the dashed red arrow leads to a document sheet whose frame (website, README, blog, email) follows the rotating seat word; inside, a dashed red seat holds the same image at `/w256`; below, the embed line for that seat in `pf-code`. This is where the world's one authored motion lives.

### Motion

One authored moment: when the seat word changes, the frame fades in (`page-in`, 320ms ease-out) and the piece drops into its seat from 9rem above at 1.2 scale, settling over 700ms with `cubic-bezier(0.16, 1, 0.3, 1)`. The headline words share the same spring (`word-in`, 520ms, from 0.35em below). Rotation timers run at 5000ms (piece word) and 3600ms (seat word). Everything else is functional: a 260ms ease-out `page-in` fade with 6px rise when a picker swaps its preview or code, 140ms to 160ms colour and lift transitions.

Reduced motion is honoured twice: `HeroSection` checks both the accessibility store's `reduceMotion` setting and `prefers-reduced-motion` before starting timers, and every keyframe and button transform is switched off under `@media (prefers-reduced-motion: reduce)`.

## Do's and Don'ts

### Do:

- **Do** put every group of content on one sheet: either a `pf-sheet` with a tab or a `pf-cells` sheet divided by 2px ink grout.
- **Do** draw every edge as a 2px keyline: ink on the sky page, paper-line inside a sheet.
- **Do** give every section a `StepHead` with its two-digit numeral, tab, one red word and a subtitle, and add it to the contents strip.
- **Do** use brick red for one action per step and for the part that is selected or being placed, and build yellow for tags, ticks and focus rings (3px outline).
- **Do** use lucide icons at stroke 2.25 inside a `pf-icon` box; pick the box colour by role (sky neutral, yellow inventory, red selected, orange Cloudflare only).
- **Do** show real things at 1:1: live CDN URLs, real screenshots in zero-padding image sheets, real curl in `pf-code`.
- **Do** keep numerals at 900 with tabular figures and negative tracking.
- **Do** write layout with logical properties so RTL mirrors for free, and test the section under a dark DaisyUI theme.

### Don't:

- **Don't** use gradient text, glass or blur, or dark gradient backgrounds. The page is flat sky and flat paper.
- **Don't** float cards in a grid with gaps and individual shadows. Divide one sheet with keylines instead.
- **Don't** add a second shadow, an inner shadow, or a shadow on anything that is not a sheet or a button.
- **Don't** use red as a background, a border on sheets, or on more than one button per step.
- **Don't** use theme-driven colour on yellow or red fills; their text is fixed `#12161c` and `#ffffff`.
- **Don't** reach for DaisyUI or Tailwind colour utilities inside `.pf-home`; use the `--pf-*` tokens so the night build swaps correctly.
- **Don't** use Cloudflare orange outside step 07.
- **Don't** add new motion beyond a short fade; the seating animation is the one authored moment, and every timer or keyframe must be off under reduced motion.
- **Don't** add copy, numbers or testimonials to sketches; greeked lines and the real dino stand in for text and images.
