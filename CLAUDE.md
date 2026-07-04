# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Polish-language genealogy web app for the **Stalka** family (`Drzewo rodzinne STALKA`). The active file is `Drzewo_rodzinne_STALKA_v6.html` — it holds the markup, styles, ~270 KB of family data, and the React app. A sibling folder `zdjecia/` ships portrait photos referenced by the app via relative paths (see "Portrait photos" below). There is no `package.json` and no tests; the only tooling is `tools/build_dist.mjs` (optional dist build, see below).

UI strings are in Polish and the codebase will stay that way; preserve Polish text when editing.

## Running and "building"

No build step is required for development. To run, just open the file:

```bash
open Drzewo_rodzinne_STALKA_v6.html
```

If a browser blocks the in-page Babel transpile under `file://`, serve it instead:

```bash
python3 -m http.server 8000   # then open http://localhost:8000/Drzewo_rodzinne_STALKA_v6.html
```

React 18, ReactDOM, and `@babel/standalone` are loaded from unpkg via `<script>` tags with SRI hashes (lines 2164–2166). The app itself is `<script type="text/babel" data-presets="react" id="app-script">` and is compiled in the browser on load — **edit the v6 file and reload; never edit the dist file.**

### Dist build (for distribution to the family)

`node tools/build_dist.mjs` transpiles the JSX once (SRI-verified `@babel/standalone`, downloaded on first run) and writes `Drzewo_rodzinne_STALKA_v6_dist.html` — same app, no in-browser Babel, several seconds faster to open on old phones. Both `tools/babel.min.js` and the dist file are gitignored; regenerate the dist after every change before sending it out.

The build doubles as a **syntax check**: a JSX error fails the build with a real message instead of the app hanging on the loading splash. Run it after any nontrivial edit to the app script.

## File anatomy

The file is one document, but it has distinct zones — keep this map in mind when editing:

| Lines (approx.) | What lives there |
|------:|------------------|
| 10–2151 | `<style>` block. OKLCH color tokens with a `@supports not (color: oklch(...))` hex fallback inside `:root` for Safari < 16.4. |
| 2153–2160 | `<body>`: `#loading` splash + `#root` mount point. |
| ~2162 | **The data island** — a single `<script id="family-data" type="application/json">` line with the entire family dataset (~270 KB, one line). Parsed at startup via `document.getElementById("family-data").textContent`. |
| 2164–2166 | React / ReactDOM / Babel standalone CDN scripts. |
| 2171–6670 | The React app (`id="app-script"`). |
| ~6668 | `ReactDOM.createRoot(...).render(<ErrorBoundary><App/></ErrorBoundary>)`. |

Line numbers drift as the file grows — re-grep for anchors (`<style>`, `id="family-data"`, `id="app-script"`) rather than trusting this table to the line. Because the data island is a single very long line, naive `grep <script` and `Read` of that region produce huge output — use targeted line ranges or `awk 'NR==N'` instead.

## Data shape

The JSON island has three top-level keys: `meta`, `individuals`, `families`. Source of truth for the data is `Drzewo_genealogiczne.md` (referenced in `meta.generatedFrom`); **that markdown file is not in this repo** — the JSON here is the rendered output. If you need to change family content, prefer regenerating from the source over hand-editing line 1088, unless the change is a one-off fix.

```
individuals[I###] = { id, firstName, lastName, maidenName?, gender: "M"|"F",
                      birth?: { date, approx }, death?: { date, approx },
                      notes?, parentFamily: F### | null,
                      spouseFamilies: F###[] }

families[F###]    = { id, husband: I### | null, wife: I### | null,
                      children: I###[], notes? }
```

- `meta.rootAncestors` is `["I001", "I002"]` (Jan + Anna Stalka) — generation numbers and "descendants of the root couple" are computed from these.
- `birth.date` / `death.date` may be `"YYYY"`, `"YYYY-MM-DD"`, or absent. Always parse defensively (`yearOf`, `yearNum` helpers).
- `INFORMAL_FAMILIES` (a `Set` of nine F-ids as of v6) — these render as "Związek" instead of "Małżeństwo". If you add an informal partnership, add the family ID there.
- The surname appears as both **Stalka** and **Stalko** in the data. This is intentional (recorded in `meta.notes` as a historical clerical error — "skutek błędu urzędniczego"). Do not "normalize" it.

## Portrait and wedding photos

Photos are **not** stored in the JSON data island. They live in two module-level maps near `INFORMAL_FAMILIES`, and reference files in the sibling `zdjecia/` folder via relative paths.

**Portraits — keyed by individual ID:**

```js
const PHOTOS = {
  I001: { thumb: "zdjecia/janstalka_2.png" },
  I225: { thumb: "zdjecia/annastalka1998_thumb.jpg",
          full:  "zdjecia/annastalka1998_full.jpg" },
};
```

**Wedding photos — keyed by family ID:**

```js
const WEDDING_PHOTOS = {
  F074: { thumb: "zdjecia/slub-wladyslaw-jadwiga_2.jpg" },
};
```

- Both maps share the shape `{ id: { thumb, full? } }`:
  - `thumb` (required) is a **square** crop. It drives the tree nodes, person cards, the `.pc-photo`/`.mb-photo` blocks in `PersonDetail`, and the gallery grid (always rendered with `object-fit: cover` on `aspect-ratio: 1/1`).
  - `full` (optional) is the **free-aspect** original. It only appears in the gallery lightbox, where it renders with `object-fit: contain` and fits to viewport. When absent, the lightbox falls back to `thumb`.
- File-naming convention for new photos: `<slug>_thumb.<ext>` and `<slug>_full.<ext>`. Legacy entries keep their original `_2` filenames (the `_2` suffix is historical — it predates the rename from `l2` to `thumb` — and is harmless).
- `PersonDetail` renders portrait via `.pc-photo` (below `pc-head`) when `PHOTOS[id]?.thumb` exists.
- `PersonDetail` renders wedding photo via `.mb-photo` (inside each `marriage-block`, under the spouse chip) when `WEDDING_PHOTOS[family.id]?.thumb` exists. The same wedding photo therefore appears on both spouses' detail panels.
- A person entry may also carry `extras: [{ thumb, full? }]` — additional portraits rendered as a row (`.pc-photo--row`) in `PersonDetail` (see `I007`, `I177`).
- Adding photos for a new person/family: drop the file(s) into `zdjecia/`, add the entry to the right map. No JSON change. (The intro's gap ranking recalculates itself from `PHOTOS`.)
- Because images are external, the `zdjecia/` folder must ship next to the HTML. Under `file://`, some browsers block local image loads — the existing `python3 -m http.server` fallback solves it.

## App architecture

Single `App` component with six tabs (`tree`, `browse`, `gallery`, `cal`, `tl`, `stats`) plus a right-side slide-over `<aside class="sheet">` that hosts `PersonDetail`. Tab/selection/root state is mirrored into the **URL hash** (`buildHash`/`parseHash`, slugs in `TAB_SLUGS`) — deep links and the browser Back button work; an in-memory `history` stack additionally powers the sheet's own "Wstecz" button. `Esc` closes the sheet (or first the portrait lightbox, if one is open above it). The tab strip is semantically plain navigation (`<nav>` + `aria-current="page"`), deliberately **not** the ARIA tabs pattern.

Key pieces and why they exist:

- **`computeGenerations()`** (runs once at module top) — BFS from `meta.rootAncestors` over the families graph. Surviving spouses get pulled into their partner's generation.
- **`INTRO_GAPS`** (module-level IIFE) — computed ranking of "gateway couples" shown in the first-run `IntroOverlay`: couples that are themselves missing a photo or birth date and whose branch (couple + descendants + their spouses) contains ≥3 such people; couples with a qualifying ancestor couple are dropped (only the topmost gateway of each branch is listed). It is **derived from the data + `PHOTOS` at startup — never hard-code this list**; it self-updates when photos/data are added.
- **`IntroOverlay`** — first-run dialog (localStorage key `drzewo-intro-seen`). Uses `useLightboxFocus(ref, ".intro-card")` for focus trap/restore and closes on Esc. Any new modal should reuse `useLightboxFocus` the same way.
- **`treeApi` ref** (`TreeSVG` → App toolbar) — `reset()`, `zoomBy(factor)` (anchored at canvas centre so the view doesn't jump), and `fit()` (fits the whole tree in the window). Zoom range is `ZOOM_MIN`/`ZOOM_MAX` (0.1–2.5) via `clampZoom` — use those constants, never inline numbers.
- **`RootPicker` / `TreeMinimap` / generation rail** — tree chrome: rich root dropdown, draggable minimap (bottom right), and a pinned `G1…Gn` label rail that tracks vertical scroll only.
- **`layoutDescendants` / `TreeSVG`** — hand-rolled descendant-tree layout. Each call recurses with a shared `visited` set to prevent infinite loops on data cycles. Edges are emitted as either `kind: "couple"` (dashed horizontal line between spouses) or `kind: "pc"` (parent→child, with metadata for both sharp-corner and rounded-corner rendering). When changing tree visuals, edit the edge-render block in `TreeSVG` (~line 1845), not `layoutDescendants`, unless geometry itself is changing.
- **`measureCard` / `wrapNameLines` / `charWidthLora` / `measureText`** — deterministic offline text-width estimation, calibrated for **Lora 600 @ 14.5px**. We don't use `<canvas>` `measureText` because: (a) it would require waiting for the web font to load before we can lay out, and (b) the heuristic is good enough for SVG box-sizing. If you change the name font, font weight, or font size, you must recalibrate `charWidthLora` and the `NAME_SCALE` constant in `AncestorGraph` (currently `NAME_PX / 14.5`).
- **`AncestorGraph`** — separate mini ancestor graph above each PersonDetail, with its own simpler layout pass (`buildNode` → `layout`). Father is always placed left, mother right.
- **`Timeline` / `LifeRibbons` / `HISTORICAL_ERAS`** — overlays Polish 20th/21st-century era bands (zabory, II RP, II WŚ, PRL, transformacja, UE, COVID). When adding eras, keep them factual and neutral — that's the existing tone.
- **`ErrorBoundary`** — wraps `<App/>` so a single render bug doesn't whitewash the page; shows a refresh button and a `<details>` with the stack.

## Polish-specific conventions

- **Diacritic-insensitive search** uses `fold()`. NFD decomposition handles most Polish diacritics, but `ł`/`Ł` are **separate Latin letters without combining marks**, so they are handled explicitly via `POLISH_MAP` before `normalize("NFD")`. If you add another locale-aware comparison, route it through `fold()` — don't reinvent.
- **Plural agreement** uses `plurYears(n)` and `plurEvents(n)`. Polish has three forms (1 → singular, 2–4 except 12–14 → paucal, else genitive plural). Notably `21` and `101` take the genitive plural ("lat"), not the singular — this is **not** the same as Russian. Use these helpers; don't ad-hoc string-pluralize.
- **Gendered verb endings** are inlined as `gender==="F" ? "a" : ""` (e.g. `Urodził${gender==="F"?"a":""} się`). Keep that pattern when adding new sentences.
- **Date formatting** for events uses `formatDate()` which produces Polish month names in genitive case (`stycznia`, `lutego`, …). Reuse it; don't call `toLocaleDateString`.

## Calendar widget (zakładka „cal")

The "Kalendarz" tab is an **editorial almanac** — a month-by-month anniversary browser styled like a family album. It is **purely derived from `individuals[].birth.date` and `individuals[].death.date`** — no separate event store. The data layer is unchanged from the original implementation; only the presentation layer was redesigned (2026-05-20).

### Component tree

```
Calendar
├── MonthHeader           // large serif month title (32px) + event count sub-line + prev/Dziś/next nav
├── MonthSection          // "W tym miesiącu" — photo-card grid (.smix-grid), all cards same size
│   └── EventCard × n     // one tile per day-precise event, sorted by day ASC
├── YearOnlySection?      // round year-only anniversaries; softer styling, row layout (opacity 0.82)
└── CalendarEmpty?        // with next-non-empty-month suggestion link (up to 12 months ahead)
```

The hero card is *not* a separate component — `pickHeroEvent` still chooses one event of the month, and `MonthSection` passes it to its matching `EventCard` via the `isHero` prop. The hero card stays the same size as every other card; it is highlighted purely by ornament (thicker gold border + wax-seal pill in the photo's lower-right corner showing the years-ago number).

### Key helpers (module-level, near `formatDate`)

- `buildCalendarEvents()` — walks `individuals`, emits `{ kind, precision, personId, person, year, month?, day? }`.
- `isRoundAnniversary(n)` — `n > 0 && n % 5 === 0`.
- `anniversaryTier(n)` — returns `"100"|"50"|"25"|"5"|null`. ×100/×125 → tier 100; ×50 → tier 50; ×25 → tier 25; ×5 → tier 5.
- `pickHeroEvent(monthEvents, isAtToday, todayDay)` — returns the best tier ≥ 25 event of the month, or `null`. Priority: today > nearest future day > highest tier > earliest day. The result is used by `MonthSection` to flag one `EventCard` as `isHero`. Reference equality (`e === heroEvent`) is used — `pickHeroEvent` returns a reference into `monthEvents`, not a clone.
- `findNextNonEmptyMonth(allEvents, viewYear, viewMonth, maxAhead=12)` — used by `CalendarEmpty` suggestion.

### EventCard structure (`.smix-grid` / „Stemple foto" — Wariant D)

6-column grid on desktop (`.smix-grid` → 6/5/4/3/2 cols at 1200/1000/760/520 px breakpoints). Each card:

- **Photo (1:1)** fills the top of the card — bleeds to card edges, no padding. Only overlay on the photo is the kind mark (★/✦, top-right) and, for the hero card, the wax-seal pill (bottom-right). Fallback `.smix-init` shows a serif initial on a paper gradient; in that mode the kind mark uses dark `--cal-kind-*-ink` colors (not the light photo-overlay tones), driven by the `.smix.no-photo` class.
- **Strip below** is a 2-column CSS grid (`auto 1fr`). Left cell `.smix-strip-big` holds the day as a big serif numeral (Lora 26px) and the month name (italic Lora 10px) stacked, separated from the text by a 1-px vertical rule. Right cell `.smix-strip-text` holds name (Lora 13.5px, truncates with ellipsis) + 1-line desc (Nunito 11px, tabular-nums). Strip background is gently tinted by tier for t100/t50/t25.
- **Tier = outer card border colour.** `.smix.t100` → gold border + soft halo shadow; `.smix.t50` → bronze; `.smix.t25` → cream; `.smix.t5` → thin paper border; no class → default `--line`.
- **Hero highlight (`.smix.hero`)** — same card size, just thicker (3px) gold border + a tilted wax-seal pill (`.smix-seal`) in the photo's lower-right, displaying the years-ago number. Overrides the tier border colour so hero always reads as gold.
- **Today highlight (`.smix.today`)** — orange outline at `outline-offset: -3px`; desc gets a `Dziś · ` prefix via `::before` (orange, bold).

### YearOnlySection

Separate panel below `MonthSection`. Compact fluid grid (`.yo-row` → `auto-fit, minmax(260px, 1fr)`, no media queries — column count flexes naturally with panel width, ~4 cols at typical desktop) of horizontal `.yo-item` chips: 32-px round `.yo-av` (photo or serif initial) | `.yo-text` (name + one-line desc with year) | `.cal-anniv-badge` tier pill. Softer than day-precise cards: `opacity: 0.85` at rest, full opacity on hover. Year (not day) lives in the desc text. Always has a tier badge (year-only events only appear when `isRoundAnniversary(yearsAgo)` is true).

### Tier badge styling (year-only section)

`.cal-anniv-tier-100` and `.cal-anniv-tier-50` use `box-shadow` for a medal effect (`inset 0 1px 0` highlight top + `0 1px 0 var(--cal-tier-*-edge)` shadow bottom). Tokens: `--cal-tier-100-edge`, `--cal-tier-50-edge`.

### CSS tokens

Calendar-specific tokens in `:root` (OKLCH + hex fallback in `@supports not`):
`--cal-tier-100`, `--cal-tier-50`, `--cal-tier-25`, `--cal-tier-5`,
`--cal-tier-text-{100,50,25,5}`,
`--cal-tier-100-edge`, `--cal-tier-50-edge`,
`--cal-kind-birth-ink`, `--cal-kind-death-ink`.

### `POLISH_MONTHS_NOMINATIVE`

Separate from the genitive forms in `formatDate`. The MonthHeader title reads „maj 2026" (nominative); EventCard day chips read „maja" (genitive).

### Arrow key navigation

`Calendar` registers a `window keydown` listener for `ArrowLeft`/`ArrowRight`. The listener early-returns when `document.activeElement` is `INPUT`/`TEXTAREA`/`contentEditable`. This was preserved unchanged from the original implementation.

### Adding new event types

Extend `buildCalendarEvents` — `EventCard` and `YearOnlySection` pick up new events automatically. If a new event type carries a different kind glyph than ★/✦, add the case in `EventCard`'s `.smix-kind-mark` and the matching `.smix.<kind>` colour rules.

## Styling conventions

- All colors are defined as CSS custom properties in `:root` (lines 11–46) using **OKLCH**, with a hex fallback block (lines 49–77) for browsers without OKLCH support. When adding a new color, add **both** the OKLCH definition and the hex fallback.
- Inline SVG colors inside React (e.g., `colorFor`, ribbon fills) use OKLCH literals directly — they are not pulled from CSS vars. Keep them visually consistent with the CSS palette.
- Fonts: `var(--serif)` (Lora) for names/headings, `var(--sans)` (Nunito Sans) for everything else, tabular numerals (`fontVariantNumeric: "tabular-nums"`) for years.
- **Viewport heights**: every `100vh` is paired with a `100dvh` override on the next line (mobile browser toolbars). Keep that pattern when adding new full-height rules.
- **Mobile (≤760px) conventions**: `.header-search input` is forced to 16px (iOS auto-zoom threshold); interactive pills/buttons get `min-height: 44px`; the tab strip fades out at its right edge via `mask-image` to signal horizontal scroll.
- Informational text should not use `--ink-4` (≈2:1 contrast — ornament only); use `--ink-3` or darker.
- Gender is colour-coded (rose=F, blue=M) — wherever a new view introduces gender dots/ribbons, include a small legend (see `.gender-legend` in Browse and `.lg-ribbon` in the timeline legend).

## Editing tips specific to this layout

- When using `Edit` on `Drzewo_rodzinne_STALKA_v6.html`, be aware that any string from the data line (~line 2162) is likely to be ambiguous — match against the surrounding `<script>` tags or use `Read` against the app-script range when targeting code edits.
- The file uses 2-space indentation inside `<script id="app-script">`. Style block uses 2-space indentation as well.
- The loading splash is removed at the very end of the script (`document.getElementById("loading").classList.add("hidden")`). If the page is "stuck on loading", the cause is almost always a JSX/Babel syntax error earlier in the script — check the browser console, or just run `node tools/build_dist.mjs`, which fails with the exact error.
- **Headless smoke test**: the app's module top-level (data parse, `computeGenerations`, `STATS`, `INTRO_GAPS`) runs fine in Node against the dist build with small stubs for `window`/`document`/`localStorage` and a Proxy stub for `React` — useful for asserting computed values without a browser.

## Tooling

- `.claude/settings.local.json` enables the `context7` MCP server (for fetching up-to-date library docs — useful if you need to look up React 18 / Babel standalone behavior).
- `tools/build_dist.mjs` — the only script. Produces the precompiled dist HTML and acts as the de-facto syntax checker (see "Running and building"). `tools/babel.min.js` (downloaded, SRI-verified against the same hash the page pins) and `Drzewo_rodzinne_STALKA_v6_dist.html` are gitignored.
- No linter, formatter, or test runner is configured. If you introduce one, document it here.
