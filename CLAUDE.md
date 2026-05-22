# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Polish-language genealogy web app for the **Stalka** family (`Drzewo rodzinne STALKA`). The active file is `Drzewo_rodzinne_STALKA_v5.html` — it holds the markup, styles, ~270 KB of family data, and the React app. A sibling folder `zdjecia/` ships portrait photos referenced by the app via relative paths (see "Portrait photos" below); the app is therefore no longer strictly single-file, but there is still no build system, no `package.json`, no tests, and no other source files.

UI strings are in Polish and the codebase will stay that way; preserve Polish text when editing.

## Running and "building"

There is no build step. To run, just open the file:

```bash
open Drzewo_rodzinne_STALKA_v5.html
```

If a browser blocks the in-page Babel transpile under `file://`, serve it instead:

```bash
python3 -m http.server 8000   # then open http://localhost:8000/Drzewo_rodzinne_STALKA_v5.html
```

React 18, ReactDOM, and `@babel/standalone` are loaded from unpkg via `<script>` tags with SRI hashes (lines 1090–1092). The app itself is `<script type="text/babel" data-presets="react" id="app-script">` and is compiled in the browser on load — **don't try to "build" it; just edit and reload.**

## File anatomy

The file is one document, but it has distinct zones — keep this map in mind when editing:

| Lines | What lives there |
|------:|------------------|
| 10–1078 | `<style>` block. OKLCH color tokens with a `@supports not (color: oklch(...))` hex fallback inside `:root` for Safari < 16.4. |
| 1080–1086 | `<body>`: `#loading` splash + `#root` mount point. |
| 1088 | **The data island** — a single `<script id="family-data" type="application/json">` line with the entire family dataset (~270 KB, one line). Parsed at startup via `document.getElementById("family-data").textContent`. |
| 1090–1092 | React / ReactDOM / Babel standalone CDN scripts. |
| 1097–2866 | The React app (`id="app-script"`). |
| 2866–2867 | `ReactDOM.createRoot(...).render(<ErrorBoundary><App/></ErrorBoundary>)` + removes the loading splash. |

Because line 1088 is a single very long line, naive `grep <script` and `Read` of that region produce huge output — use targeted line ranges or `awk 'NR==N'` instead.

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
- `INFORMAL_FAMILIES = new Set(["F080", "F087"])` — these render as "Związek" instead of "Małżeństwo". If you add an informal partnership, add the family ID here.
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
- Adding photos for a new person/family: drop the file(s) into `zdjecia/`, add the entry to the right map. No JSON change.
- Because images are external, the `zdjecia/` folder must ship next to the HTML. Under `file://`, some browsers block local image loads — the existing `python3 -m http.server` fallback solves it.

## App architecture

Single `App` component with six tabs (`tree`, `browse`, `gallery`, `cal`, `tl`, `stats`) plus a right-side slide-over `<aside class="sheet">` that hosts `PersonDetail`. Navigation is in-memory (`useState` + a `history` stack for the back button); no router, no URL state. `Esc` closes the sheet.

Key pieces and why they exist:

- **`computeGenerations()`** (runs once at module top) — BFS from `meta.rootAncestors` over the families graph. Surviving spouses get pulled into their partner's generation.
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

The "Kalendarz" tab is an **editorial bento** of family anniversaries — a 4-column grid of square-photo tiles where the top anniversary of the month occupies a 2×2 hero tile and the rest fill 1×1 tiles. It is **purely derived from `individuals[].birth.date` and `individuals[].death.date`** — no separate event store. The data layer is unchanged from prior iterations; only the presentation layer was rewritten (2026-05-22).

### Component tree

```
Calendar
├── MonthHeader              // large serif month title + event count + prev/Dziś/next nav
├── MonthBento               // 4×N CSS grid; renders nothing when monthEvents is empty
│   ├── MonthHero?           //  hero anniversary as first child (2×2), only when pickHeroEvent returns ≥ tier 25
│   └── EventTile × n        //  square photo + day/month/name/desc body strip, optional badge top-right
├── YearOnlySection?         // pill row of round year-only anniversaries (hidden when empty)
└── CalendarEmpty?           // appears only when both monthEvents and yearOnlyEvents are empty
```

### Key helpers (module-level, near `formatDate`)

- `buildCalendarEvents()` — walks `individuals`, emits `{ kind, precision, personId, person, year, month?, day? }`.
- `isRoundAnniversary(n)` — `n > 0 && n % 5 === 0`.
- `anniversaryTier(n)` — returns `"100"|"50"|"25"|"5"|null`. ×100/×125 → tier 100; ×50 → tier 50; ×25 → tier 25; ×5 → tier 5.
- `pickHeroEvent(monthEvents, isAtToday, todayDay)` — returns best tier ≥ 25 event, or `null`. Priority: today > nearest future day > highest tier > earliest day. Used by `MonthBento` to decide whether to render `MonthHero` as its first child.
- `findNextNonEmptyMonth(allEvents, viewYear, viewMonth, maxAhead=12)` — used by `CalendarEmpty` suggestion.

`groupEventsByWeek` and the `plurAnniversaries` helper were removed with the bento redesign; week-bucket grouping no longer exists.

### Bento layout rules

- Grid: `display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 342px; gap: 14px`.
- Small tile: 1 col × 1 row. Photo `aspect-ratio: 1/1` fills the top; `.cal-tile-body` fills the remaining strip.
- Hero tile: `grid-column: span 2; grid-row: span 2`. Square photo + tall body strip with `cal-hero-eyebrow`, `cal-hero-headline`, `cal-hero-when`, `cal-hero-dates`, badge.
- Hero is rendered **inside** `MonthBento` (first child) and **excluded** from the rest of the tile list (matched by `personId + kind`) to prevent duplication.
- When `pickHeroEvent` returns `null`, no hero is shown — tiles fill the grid uniformly. No "soft hero" is promoted.

### Photo handling

Every photo container is square (`aspect-ratio: 1/1`). Thumbs in `PHOTOS` are already square crops (see "Portrait and wedding photos") so `object-fit: cover` introduces no further clipping. Missing photo → large serif initial centered on `--paper-3` (in the hero, the initial uses `font-size: clamp(64px, 14vw, 120px)`).

### Today highlighting

When `viewMonth === currentMonth && viewYear === currentYear`, any tile whose `day === todayDay` gets `cal-tile--today`: warm cream body strip (`--cal-hero-bg`) and a small "Dziś" pill positioned absolutely at the top-left of the photo. The pill draws on `--warm` ink. No separate "today widget" is shown when today has no events.

### Birth / death indicator

Kind is signalled by the **day-number color only** — `.cal-tile--birth .cal-tile-day .d` uses `--cal-kind-birth-ink`, `.cal-tile--death .cal-tile-day .d` uses `--cal-kind-death-ink`. There is no separate dot, icon, or border. The description line ("rocznica urodzin" / "rocznica śmierci") already makes the kind explicit.

### Anniversary tier badges

Tier badges use existing `.cal-anniv-tier-100 / -50 / -25 / -5` tokens. In `EventTile` and `MonthHero` they receive the additional `.cal-tile-badge` class for absolute positioning (top-right of the photo) and a soft shadow so they read against any photo. In `YearOnlySection` pills the badge sits inline at the end of the pill.

### YearOnlySection

A compact pill row under the bento. Each pill: 30×30 round avatar (or initial), serif name, meta text (`N. rocznica urodzin · YYYY`), optional tier badge. Wraps with `flex-wrap`. Shown only when there is at least one round year-only anniversary for the viewed year. Section header serves as both title and count (no separate count line).

### Responsive

- `@media (max-width: 700px)`: 2-col grid; hero spans the whole top (col span 2 × row span 2).
- `@media (max-width: 440px)`: 1-col grid; hero spans `grid-column: 1 / grid-row: 2`. Pill rows stay wrapped via `flex-wrap`.

### CSS tokens

No new tokens introduced in the bento redesign. The grid reuses existing `--cal-hero-*`, `--cal-tier-*`, `--cal-kind-{birth,death}-ink`, `--paper-*`, `--ink-*` from the original calendar palette. Tier-100/-50 medal effect (`box-shadow` highlight + edge) is preserved.

### `POLISH_MONTHS_NOMINATIVE` vs genitive

Same convention as before: toolbar / month title uses nominative ("maj 2026"); `EventTile` body strip uses genitive ("12 maja").

### Arrow-key navigation

`Calendar` registers a `window keydown` listener for `ArrowLeft` / `ArrowRight` (with the standard `INPUT`/`TEXTAREA`/`contentEditable` early-return). Unchanged across the redesign.

### Adding new event types

Extend `buildCalendarEvents` — `EventTile`, the hero pick, and `YearOnlySection` all pick up new events automatically. There is no longer a `groupEventsByWeek` step to update.

## Styling conventions

- All colors are defined as CSS custom properties in `:root` (lines 11–46) using **OKLCH**, with a hex fallback block (lines 49–77) for browsers without OKLCH support. When adding a new color, add **both** the OKLCH definition and the hex fallback.
- Inline SVG colors inside React (e.g., `colorFor`, ribbon fills) use OKLCH literals directly — they are not pulled from CSS vars. Keep them visually consistent with the CSS palette.
- Fonts: `var(--serif)` (Lora) for names/headings, `var(--sans)` (Nunito Sans) for everything else, tabular numerals (`fontVariantNumeric: "tabular-nums"`) for years.

## Editing tips specific to this layout

- When using `Edit` on `Drzewo_rodzinne_STALKA_v5.html`, be aware that any string from the data line (line 1252) is likely to be ambiguous — match against the surrounding `<script>` tags or use `Read` against the app-script range when targeting code edits.
- The file uses 2-space indentation inside `<script id="app-script">`. Style block uses 2-space indentation as well.
- The loading splash is removed at the very end of the script (`document.getElementById("loading").classList.add("hidden")`). If the page is "stuck on loading", the cause is almost always a JSX/Babel syntax error earlier in the script — check the browser console.

## Tooling

- `.claude/settings.local.json` enables the `context7` MCP server (for fetching up-to-date library docs — useful if you need to look up React 18 / Babel standalone behavior).
- No linter, formatter, or test runner is configured. If you introduce one, document it here.
