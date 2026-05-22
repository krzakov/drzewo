# Kalendarz Bento Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the week-grouped horizontal-row Kalendarz layout with a 4-column bento grid of square-photo tiles where the top anniversary occupies a 2×2 hero tile.

**Architecture:** Single-file React 18 app (`Drzewo_rodzinne_STALKA_v5.html`) compiled in-browser via `@babel/standalone`. All changes happen in two zones of that file: the `<style>` block (CSS) and the `<script id="app-script">` block (React components). The work is structured to be additive first (new CSS + new components living alongside the old) before swapping the render tree, so no intermediate commit leaves Calendar broken. Final cleanup removes the dead old code, updates `CLAUDE.md`, and deletes the visual demo file.

**Tech Stack:** React 18 (in-browser), Babel standalone, CSS Grid, OKLCH colors with hex fallback under `@supports not`. No test runner exists in this project — verification is **visual reload in a browser**.

**Reference docs:**
- Spec: `docs/superpowers/specs/2026-05-22-kalendarz-bento-redesign-design.md`
- Visual reference: `Kalendarz_redesign_demo.html` (variant ⑥)
- Project rules: `CLAUDE.md` (section "Calendar widget (zakładka „cal")")

---

## File Map

| File | Action | Scope |
|---|---|---|
| `Drzewo_rodzinne_STALKA_v5.html` | Modify | Calendar CSS section (lines ~1382–1600), Calendar helpers (lines ~3938–4006), Calendar components (lines ~4144–4537) |
| `CLAUDE.md` | Modify | Section "Calendar widget (zakładka „cal")" — rewrite component-tree and component descriptions |
| `Kalendarz_redesign_demo.html` | Delete | Project root; was a visual scratchpad |

There are **no other files** to touch. No new files are created.

---

## How to verify visually

For every task, the verification step is the same shape:

1. Open `Drzewo_rodzinne_STALKA_v5.html` in a browser — either `open` it directly or run `python3 -m http.server 8000` from the repo root and navigate to `http://localhost:8000/Drzewo_rodzinne_STALKA_v5.html`. (Photos under `zdjecia/` may fail to load over `file://` in some browsers — the local server avoids that.)
2. Confirm the page loads past the `#loading` splash — if Babel hits a JSX error anywhere in `app-script`, the splash sticks and the browser DevTools console shows the error.
3. Click the Kalendarz tab (📅 icon in the toolbar).
4. Check the specific things the task lists.

Each task says what to look for.

---

## Task 1: Add new bento CSS classes (additive)

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (insert into the Calendar CSS block; the section starts at the comment `/* === Calendar (zakładka „cal") === */` around line 1382)

**Why first:** Nothing renders these classes yet, so the page looks identical. We just want the rules in place before any markup uses them. This keeps the next tasks small.

- [ ] **Step 1: Insert the new CSS rules at the end of the Calendar CSS section**

Find the last rule of the existing Calendar CSS block. Search for the closing `}` of the `@media (max-width: 520px)` block that ends `.cal-hero-photo { width: 80px; height: 80px; }`. Immediately after that closing `}`, insert the new ruleset below.

Use the Edit tool with `old_string` = the last existing rule + closing brace, `new_string` = the same + the new block. Example:

```
old_string:
  @media (max-width: 520px) {
    .cal-hero { flex-direction: column; }
    .cal-hero-photo { width: 80px; height: 80px; }
  }

new_string:
  @media (max-width: 520px) {
    .cal-hero { flex-direction: column; }
    .cal-hero-photo { width: 80px; height: 80px; }
  }

  /* --- Bento layout (V6 redesign) --- */
  .cal-bento {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    grid-auto-rows: 342px;
    gap: 14px;
  }
  .cal-tile {
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: 10px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    position: relative;
    cursor: pointer;
    transition: box-shadow 0.15s, transform 0.15s, border-color 0.15s;
  }
  .cal-tile:hover { box-shadow: var(--shadow-md); border-color: var(--ink-4); transform: translateY(-1px); }
  .cal-tile:focus { outline: 2px solid var(--warm); outline-offset: 2px; }
  .cal-tile-img {
    aspect-ratio: 1 / 1;
    width: 100%;
    flex: 0 0 auto;
    background: var(--paper-3);
    position: relative;
    overflow: hidden;
  }
  .cal-tile-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .cal-tile-init {
    position: absolute; inset: 0;
    display: flex; align-items: center; justify-content: center;
    font-family: var(--serif); font-size: 64px; color: var(--ink-4);
  }
  .cal-tile-body {
    padding: 12px 14px 14px;
    background: var(--paper);
    border-top: 1px solid var(--line);
    display: flex; flex-direction: column; gap: 3px;
    flex: 1 1 auto;
    position: relative;
  }
  .cal-tile-day { display: flex; align-items: baseline; gap: 5px; font-family: var(--serif); color: var(--ink); }
  .cal-tile-day .d { font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; line-height: 1; }
  .cal-tile-day .mo { font-size: 12px; color: var(--ink-3); }
  .cal-tile--birth .cal-tile-day .d { color: var(--cal-kind-birth-ink); }
  .cal-tile--death .cal-tile-day .d { color: var(--cal-kind-death-ink); }
  .cal-tile-name {
    font-family: var(--serif); font-size: 14px; font-weight: 600;
    margin-top: 2px; line-height: 1.2;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .cal-tile-desc {
    font-size: 11.5px; color: var(--ink-3);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .cal-tile-badge {
    position: absolute; top: 10px; right: 10px;
    font-size: 10.5px; font-weight: 700;
    padding: 4px 9px; border-radius: 999px;
    z-index: 2;
    box-shadow: 0 2px 6px oklch(0.20 0.02 60 / 0.18);
  }

  .cal-tile--today .cal-tile-body {
    background: var(--cal-hero-bg);
    border-top-color: var(--cal-hero-border);
  }
  .cal-tile--today::before {
    content: "Dziś";
    position: absolute;
    top: 10px; left: 10px;
    background: var(--warm);
    color: white;
    font-size: 10.5px; font-weight: 700;
    letter-spacing: 0.08em; text-transform: uppercase;
    padding: 4px 9px; border-radius: 999px;
    box-shadow: var(--shadow-xs);
    z-index: 2;
  }

  /* --- Hero tile (2x2 in the bento grid) --- */
  .cal-tile--hero {
    grid-column: span 2;
    grid-row: span 2;
    background: var(--cal-hero-bg);
    border-color: var(--cal-hero-border);
  }
  .cal-tile--hero .cal-tile-body {
    background: var(--cal-hero-bg);
    border-top-color: var(--cal-hero-border);
    padding: 16px 20px 20px;
    gap: 6px;
  }
  .cal-tile--hero .cal-tile-init { font-size: clamp(64px, 14vw, 120px); }
  .cal-hero-eyebrow {
    font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
    color: var(--warm-2);
  }
  .cal-hero-headline {
    font-family: var(--serif); font-size: 22px; font-weight: 600; line-height: 1.2;
    letter-spacing: -0.005em;
    margin: 0;
  }
  .cal-hero-when { font-size: 13px; color: var(--ink-2); }
  .cal-hero-dates { font-size: 12px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
  .cal-tile--hero .cal-anniv-badge {
    align-self: flex-start;
    margin-top: 4px;
    font-size: 11.5px;
    padding: 4px 10px;
  }

  /* --- Year-only pills --- */
  .cal-yearonly {
    margin-top: 4px;
  }
  .cal-yearonly-h {
    font-family: var(--serif);
    font-size: 14px;
    color: var(--ink-2);
    font-weight: 600;
    margin: 0 0 10px;
  }
  .cal-yearonly-row {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .cal-yearonly-pill {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    background: var(--paper-2);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 6px 14px 6px 6px;
    font: inherit;
    font-size: 12.5px;
    color: var(--ink-2);
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s;
  }
  .cal-yearonly-pill:hover { background: var(--paper-3); border-color: var(--ink-4); }
  .cal-yearonly-pill:focus { outline: 2px solid var(--warm); outline-offset: 2px; }
  .cal-yearonly-pill .av {
    width: 30px; height: 30px; border-radius: 50%; overflow: hidden;
    background: var(--paper-4);
    display: flex; align-items: center; justify-content: center;
    font-family: var(--serif); color: var(--ink-3); font-size: 14px;
    flex-shrink: 0;
  }
  .cal-yearonly-pill .av img { width: 100%; height: 100%; object-fit: cover; }
  .cal-yearonly-pill .nm { font-family: var(--serif); font-weight: 600; color: var(--ink); }
  .cal-yearonly-pill .meta { color: var(--ink-3); }
  .cal-yearonly-pill .b {
    font-size: 10.5px; font-weight: 700;
    padding: 3px 8px; border-radius: 999px;
    margin-left: 2px;
  }
```

- [ ] **Step 2: Reload the page and verify nothing changed**

Reload `Drzewo_rodzinne_STALKA_v5.html` in the browser. Click the Kalendarz tab. The current week-grouped list layout must still render exactly as before — no new tiles, no broken styles. Open DevTools and confirm there are no CSS parse warnings.

- [ ] **Step 3: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "$(cat <<'EOF'
Add bento layout CSS classes for Kalendarz redesign

Adds .cal-bento, .cal-tile (with --birth/--death/--today/--hero
modifiers), and .cal-yearonly* rules. Additive only — no markup
uses these yet, so the existing week-grouped list still renders.
EOF
)"
```

---

## Task 2: Add `EventTile` component (additive, not yet rendered)

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — insert a new component after `MonthHero`'s closing `};` (currently around line 4203, just before `const MonthHeader = …`)

- [ ] **Step 1: Insert the EventTile component**

Use Edit. The `old_string` is the trailing portion of `MonthHero` plus the line right after, so the insertion lands cleanly between them. Pick a unique anchor — the closing of `MonthHero` looks like this in current code:

```
        <span className="cal-hero-when">{whenStr}</span>
      </div>
    </div>
  );
};

const MonthHeader = ({ viewMonth, viewYear, monthEvents, yearOnlyEvents, isAtToday, onPrev, onNext, onPrevYear, onNextYear, onToday }) => {
```

Replace with:

```
        <span className="cal-hero-when">{whenStr}</span>
      </div>
    </div>
  );
};

/* Pojedynczy kafelek w bento. Renderowany przez MonthBento jako element siatki.
   - 1:1 photo on top (square thumbs from PHOTOS render without further crop)
   - body strip below: day + month, name, short description, optional badge
   - today highlighting: warm body strip + „Dziś" pill on the photo
   - kind (birth/death) only changes the day-number color */
const EventTile = ({ event, isToday, onSelect }) => {
  const { kind, person, day, year, yearsAgo, month } = event;
  const tier = anniversaryTier(yearsAgo);
  const isLiving = kind === "birth" && !person.death;
  const name = displayName(person);
  const photoSrc = PHOTOS[person.id]?.thumb || null;
  const initial = initialOf(person);
  const monthGenitive = POLISH_MONTHS_GENITIVE[month - 1];
  const deathYear = person.death ? yearNum(person.death.date) : null;
  const birthYear = person.birth ? yearNum(person.birth.date) : null;

  let descText;
  if (kind === "birth" && isLiving) {
    descText = `${yearsAgo}. urodziny`;
  } else if (kind === "birth") {
    descText = deathYear
      ? `${yearsAgo}. rocznica urodzin · ${year}–${deathYear}`
      : `${yearsAgo}. rocznica urodzin · ur. ${year}`;
  } else {
    descText = birthYear
      ? `${yearsAgo}. rocznica śmierci · ${birthYear}–${year}`
      : `${yearsAgo}. rocznica śmierci · zm. ${year}`;
  }

  const cls = [
    "cal-tile",
    `cal-tile--${kind}`,
    isToday ? "cal-tile--today" : "",
  ].filter(Boolean).join(" ");

  return (
    <div
      className={cls}
      role="button"
      tabIndex={0}
      onClick={() => onSelect(person.id)}
      onKeyDown={onActivate(() => onSelect(person.id))}
      aria-label={`${name} – ${descText} – otwórz profil`}
    >
      {tier && (
        <span className={`cal-tile-badge cal-anniv-badge cal-anniv-tier-${tier}`}>
          {yearsAgo} {plurYears(yearsAgo)}
        </span>
      )}
      <div className="cal-tile-img">
        {photoSrc
          ? <img src={photoSrc} alt="" loading="lazy"/>
          : <span className="cal-tile-init">{initial}</span>
        }
      </div>
      <div className="cal-tile-body">
        <div className="cal-tile-day">
          <span className="d">{day}</span>
          <span className="mo">{monthGenitive}</span>
        </div>
        <div className="cal-tile-name">{name}</div>
        <div className="cal-tile-desc">{descText}</div>
      </div>
    </div>
  );
};

const MonthHeader = ({ viewMonth, viewYear, monthEvents, yearOnlyEvents, isAtToday, onPrev, onNext, onPrevYear, onNextYear, onToday }) => {
```

Notes:
- `displayName`, `initialOf`, `onActivate`, `yearNum`, `anniversaryTier`, `plurYears`, `POLISH_MONTHS_GENITIVE`, `PHOTOS` are all module-level helpers already defined in this file — no imports needed.
- The badge gets BOTH `cal-tile-badge` (positioning + shadow from Task 1's CSS) AND `cal-anniv-badge cal-anniv-tier-X` (existing color/medal tokens from the current CSS). Both classes are intentional: the new class positions; the old class colors.

- [ ] **Step 2: Reload and confirm no errors**

Reload the page. Click Kalendarz. The visible layout is still the old week-grouped one (EventTile is defined but nothing renders it). Open DevTools console — confirm no Babel/JSX parse errors.

- [ ] **Step 3: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "$(cat <<'EOF'
Add EventTile component for Kalendarz bento layout

Photo-forward tile with square image, day/month/name/description
body strip, optional anniversary badge, today highlighting via
warm body + Dziś pill. Not yet rendered — MonthSection still
owns the calendar UI.
EOF
)"
```

---

## Task 3: Add `MonthBento` component (additive)

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — insert after `EventTile` (the component just added in Task 2)

- [ ] **Step 1: Insert MonthBento**

Use Edit. Anchor on the closing of `EventTile` followed by `MonthHeader`:

```
        <div className="cal-tile-desc">{descText}</div>
      </div>
    </div>
  );
};

const MonthHeader = ({ viewMonth, viewYear, monthEvents, yearOnlyEvents, isAtToday, onPrev, onNext, onPrevYear, onNextYear, onToday }) => {
```

Replace with:

```
        <div className="cal-tile-desc">{descText}</div>
      </div>
    </div>
  );
};

/* Główna siatka bento zakładki Kalendarz.
   - Renderuje hero jako pierwsze dziecko siatki (gdy heroEvent != null)
   - Hero zajmuje 2×2 dzięki klasie cal-tile--hero (zdef. w CSS)
   - Pozostałe wydarzenia z datą dzienną jako EventTile
   - Hero jest WYKLUCZONE z reszty (po `personId + kind`), by się nie powtórzyło */
const MonthBento = ({ events, heroEvent, viewMonth, viewYear, todayDay, isAtToday, onSelect }) => {
  if (events.length === 0) return null;

  const heroKey = heroEvent ? `${heroEvent.personId}-${heroEvent.kind}` : null;
  const restEvents = heroKey
    ? events.filter(e => `${e.personId}-${e.kind}` !== heroKey)
    : events;

  return (
    <div className="cal-bento">
      {heroEvent && (
        <MonthHero
          event={heroEvent}
          isAtToday={isAtToday}
          todayDay={todayDay}
          viewYear={viewYear}
          viewMonth={viewMonth}
          onSelect={onSelect}
        />
      )}
      {restEvents.map((e, i) => (
        <EventTile
          key={`${e.personId}-${e.kind}-${i}`}
          event={e}
          isToday={isAtToday && e.day === todayDay}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
};

const MonthHeader = ({ viewMonth, viewYear, monthEvents, yearOnlyEvents, isAtToday, onPrev, onNext, onPrevYear, onNextYear, onToday }) => {
```

- [ ] **Step 2: Reload, verify no errors**

Reload. Open DevTools. No JSX errors. Calendar tab still shows old layout (MonthBento is defined but not yet used by Calendar).

- [ ] **Step 3: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "$(cat <<'EOF'
Add MonthBento component composing hero and EventTile children

Renders the 4-col grid with optional hero as first child;
excludes the hero event from the remaining tile list to avoid
duplication. Not yet wired into Calendar.
EOF
)"
```

---

## Task 4: Restructure `MonthHero` internal markup to fit a 2×2 tile

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — `MonthHero` component (currently around lines 4144–4202)

**Why before swapping Calendar:** When Task 5 swaps the render tree to use `MonthBento`, the hero must already look right inside the bento grid. This task changes only `MonthHero`'s own markup (and the classes it puts on its outer wrapper), without touching where it's rendered.

- [ ] **Step 1: Rewrite the MonthHero return statement**

Find the existing `return ( … );` inside `MonthHero` (after the variable computations at the top of the component). Replace it. Anchor by including the line above (`const whenStr = …`) and the line below (the closing `};` followed by `const MonthHeader`).

```
old_string:
  const whenStr = `${day} ${POLISH_MONTHS_GENITIVE[viewMonth - 1]} ${viewYear}`;

  return (
    <div
      className="cal-hero"
      role="button"
      tabIndex={0}
      onClick={() => onSelect(person.id)}
      onKeyDown={onActivate(() => onSelect(person.id))}
      aria-label={`${headline} – otwórz profil`}
    >
      <div className="cal-hero-photo">
        {photoSrc
          ? <img src={photoSrc} alt="" loading="lazy"/>
          : <span className="cal-hero-initials">{initial}</span>
        }
      </div>
      <div className="cal-hero-body">
        <span className="cal-hero-eyebrow">{eyebrow}</span>
        <h3 className="cal-hero-headline">{headline}</h3>
        <span className="cal-hero-dates">{lifeDates}</span>
        {tier && (
          <span className={`cal-anniv-badge cal-anniv-tier-${tier}`} style={{alignSelf:"flex-start"}}>
            {yearsAgo} {plurYears(yearsAgo)}
          </span>
        )}
        <span className="cal-hero-when">{whenStr}</span>
      </div>
    </div>
  );
};
```

```
new_string:
  const whenStr = `${day} ${POLISH_MONTHS_GENITIVE[viewMonth - 1]} ${viewYear}`;
  const cls = `cal-tile cal-tile--hero cal-tile--${kind}${isToday ? " cal-tile--today" : ""}`;

  return (
    <div
      className={cls}
      role="button"
      tabIndex={0}
      onClick={() => onSelect(person.id)}
      onKeyDown={onActivate(() => onSelect(person.id))}
      aria-label={`${headline} – otwórz profil`}
    >
      <div className="cal-tile-img">
        {photoSrc
          ? <img src={photoSrc} alt="" loading="lazy"/>
          : <span className="cal-tile-init">{initial}</span>
        }
      </div>
      <div className="cal-tile-body">
        <span className="cal-hero-eyebrow">{eyebrow}</span>
        <h3 className="cal-hero-headline">{headline}</h3>
        <span className="cal-hero-when">{whenStr}</span>
        <span className="cal-hero-dates">{lifeDates}</span>
        {tier && (
          <span className={`cal-anniv-badge cal-anniv-tier-${tier}`}>
            {yearsAgo} {plurYears(yearsAgo)}
          </span>
        )}
      </div>
    </div>
  );
};
```

Changes:
- Outer class: `cal-hero` → `cal-tile cal-tile--hero cal-tile--${kind}` plus optional `cal-tile--today`. The `cal-tile--hero` rule (added in Task 1) makes this span `grid-column: 2 / grid-row: 2` inside the bento.
- Photo wrapper: `.cal-hero-photo` → `.cal-tile-img` (square, full width, `aspect-ratio: 1/1`).
- Photo fallback: `.cal-hero-initials` → `.cal-tile-init` (already styled for hero scale via the `clamp()` rule in Task 1).
- Body wrapper: `.cal-hero-body` → `.cal-tile-body`.
- Body inner classes (`cal-hero-eyebrow`, `cal-hero-headline`, `cal-hero-when`, `cal-hero-dates`) — kept and re-styled in Task 1's CSS.
- `whenStr` moved up before `lifeDates` because the "Dziś mija / W tym miesiącu mija" eyebrow + headline + when reads as one chunk, then year-range, then badge.
- Removed the inline `style={{alignSelf:"flex-start"}}` on the badge — handled in CSS via `.cal-tile--hero .cal-anniv-badge`.

- [ ] **Step 2: Reload, verify**

Reload. Click Kalendarz. The hero (if visible — depends on whether the current month has a tier-25+ anniversary) should look different now: square photo at top, text strip below. Because Calendar still renders MonthHero as a standalone child between MonthHeader and MonthSection (we haven't swapped to bento yet), the hero will appear as a single 2×2-ish square tile floating above the old week-grouped list. **This intermediate state is expected and ugly** — it gets fixed in Task 5.

Confirm: no JSX errors in console; the hero square image shows the full thumbnail without cropping; the badge sits inside the tile and looks like a small pill.

If the current month has no tier-25+ anniversary, the hero won't render at all — pick a month that does (e.g., navigate to May 2026 if needed; the demo file uses it as the reference month).

- [ ] **Step 3: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "$(cat <<'EOF'
Restructure MonthHero into a 2x2 bento tile shape

Outer class becomes cal-tile cal-tile--hero, photo moves to a
square cal-tile-img wrapper on top, body becomes cal-tile-body
underneath. The hero still renders standalone here — wiring it
into the bento happens in the next commit.
EOF
)"
```

---

## Task 5: Swap Calendar render to use MonthBento and pill-style YearOnlySection

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — `Calendar` component return (around lines 4313–4356) and `YearOnlySection` component (around lines 4470–4537)

**This is the main visible change.** After this commit, the Kalendarz tab shows the new bento layout end-to-end.

- [ ] **Step 1: Replace `Calendar`'s return JSX**

Find and replace the `return ( … );` inside `Calendar`. Anchor by including the line above (`const heroEvent = useMemo(...);`) and below.

```
old_string:
  const heroEvent = useMemo(
    () => pickHeroEvent(monthEvents, isAtToday, todayDay),
    [monthEvents, isAtToday, todayDay]
  );

  return (
    <div className="cal-root">
      <MonthHeader
        viewMonth={viewMonth}
        viewYear={viewYear}
        monthEvents={monthEvents}
        yearOnlyEvents={yearOnlyEvents}
        isAtToday={isAtToday}
        onPrev={goPrev}
        onNext={goNext}
        onPrevYear={goPrevYear}
        onNextYear={goNextYear}
        onToday={goToday}
      />
      {heroEvent && (
        <MonthHero
          event={heroEvent}
          isAtToday={isAtToday}
          todayDay={todayDay}
          viewYear={viewYear}
          viewMonth={viewMonth}
          onSelect={onSelect}
        />
      )}
      <MonthSection
        events={monthEvents}
        viewMonth={viewMonth}
        viewYear={viewYear}
        todayDay={isAtToday ? todayDay : null}
        onSelect={onSelect}
      />

      <YearOnlySection events={yearOnlyEvents} viewYear={viewYear} onSelect={onSelect}/>

      {monthEvents.length === 0 && yearOnlyEvents.length === 0 && (
        <CalendarEmpty
          viewMonth={viewMonth}
          viewYear={viewYear}
          allEvents={allEvents}
          onMonthChange={(y, m) => { setViewYear(y); setViewMonth(m); }}
        />
      )}
    </div>
  );
};
```

```
new_string:
  const heroEvent = useMemo(
    () => pickHeroEvent(monthEvents, isAtToday, todayDay),
    [monthEvents, isAtToday, todayDay]
  );

  return (
    <div className="cal-root">
      <MonthHeader
        viewMonth={viewMonth}
        viewYear={viewYear}
        monthEvents={monthEvents}
        yearOnlyEvents={yearOnlyEvents}
        isAtToday={isAtToday}
        onPrev={goPrev}
        onNext={goNext}
        onPrevYear={goPrevYear}
        onNextYear={goNextYear}
        onToday={goToday}
      />

      <MonthBento
        events={monthEvents}
        heroEvent={heroEvent}
        viewMonth={viewMonth}
        viewYear={viewYear}
        todayDay={isAtToday ? todayDay : null}
        isAtToday={isAtToday}
        onSelect={onSelect}
      />

      <YearOnlySection events={yearOnlyEvents} viewYear={viewYear} onSelect={onSelect}/>

      {monthEvents.length === 0 && yearOnlyEvents.length === 0 && (
        <CalendarEmpty
          viewMonth={viewMonth}
          viewYear={viewYear}
          allEvents={allEvents}
          onMonthChange={(y, m) => { setViewYear(y); setViewMonth(m); }}
        />
      )}
    </div>
  );
};
```

Differences:
- Removed standalone `<MonthHero/>` block (the hero is now `MonthBento`'s first child internally).
- Replaced `<MonthSection.../>` with `<MonthBento.../>`. The prop set is the same shape plus the new `heroEvent` and `isAtToday`.

- [ ] **Step 2: Replace `YearOnlySection`'s return JSX**

Find the whole `YearOnlySection` component (starts at `const YearOnlySection = ({ events, viewYear, onSelect }) => {`) and replace it. The current body has ~70 lines mapping events into `cal-event-row cal-year-row` divs; the new body maps to pills.

```
old_string:
const YearOnlySection = ({ events, viewYear, onSelect }) => {
  if (events.length === 0) return null;
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>Pozostałe rocznice w {viewYear}</h3>
          <div className="sub cal-section-sub">
            {events.length} {plurAnniversariesRound(events.length)} — daty z dokładnością do roku
          </div>
        </div>
      </div>
      <div className="cal-list">
        {events.map((e, i) => {
          const { kind, person, year, yearsAgo } = e;
          const tier = anniversaryTier(yearsAgo);
          const isLiving = kind === "birth" && !person.death;
          const name = displayName(person);
          const photoSrc = PHOTOS[person.id]?.thumb || null;
          const initial = initialOf(person);
          const bYear = person.birth ? yearNum(person.birth.date) : null;
          const dYear = person.death ? yearNum(person.death.date) : null;

          let desc;
          if (kind === "birth" && isLiving) {
            desc = <>{yearsAgo}. rocznica urodzin (ur. {year})</>;
          } else if (kind === "birth") {
            desc = <>{yearsAgo}. rocznica urodzin{dYear ? ` (${year}–${dYear})` : ` (ur. ${year})`}</>;
          } else {
            desc = <>{yearsAgo}. rocznica śmierci{bYear ? ` (${bYear}–${year})` : ` (zm. ${year})`}</>;
          }

          return (
            <div
              key={`${e.personId}-${e.kind}-${i}`}
              className="cal-event-row cal-year-row"
              role="button"
              tabIndex={0}
              onClick={() => onSelect(person.id)}
              onKeyDown={onActivate(() => onSelect(person.id))}
            >
              <div className="cal-event-day">
                <strong>{year}</strong>
              </div>
              <div className="cal-event-kind" aria-hidden="true">
                {kind === "birth" ? <span className="cal-kind-birth">★</span> : <span className="cal-kind-death">✦</span>}
              </div>
              <div className="cal-thumb">
                {photoSrc
                  ? <img src={photoSrc} alt="" loading="lazy"/>
                  : <span className="cal-thumb-initial">{initial}</span>
                }
              </div>
              <div className="cal-event-text">
                <span className="cal-text-body">
                  <strong className="cal-name">{name}</strong>
                  <br/>
                  <span className="cal-event-desc">{desc}</span>
                </span>
              </div>
              {tier && <div className={`cal-anniv-badge cal-anniv-tier-${tier}`}>{yearsAgo} {plurYears(yearsAgo)}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
};
```

```
new_string:
const YearOnlySection = ({ events, viewYear, onSelect }) => {
  if (events.length === 0) return null;
  return (
    <section className="cal-yearonly">
      <h4 className="cal-yearonly-h">
        Okrągłe rocznice w {viewYear} — daty z dokładnością do roku ({events.length} {plurAnniversariesRound(events.length)})
      </h4>
      <div className="cal-yearonly-row">
        {events.map((e, i) => {
          const { kind, person, year, yearsAgo } = e;
          const tier = anniversaryTier(yearsAgo);
          const name = displayName(person);
          const photoSrc = PHOTOS[person.id]?.thumb || null;
          const initial = initialOf(person);
          const metaText = kind === "birth"
            ? `${yearsAgo}. rocznica urodzin · ${year}`
            : `${yearsAgo}. rocznica śmierci · ${year}`;
          return (
            <button
              key={`${e.personId}-${e.kind}-${i}`}
              type="button"
              className="cal-yearonly-pill"
              onClick={() => onSelect(person.id)}
              aria-label={`${name} – ${metaText} – otwórz profil`}
            >
              <span className="av">
                {photoSrc
                  ? <img src={photoSrc} alt="" loading="lazy"/>
                  : initial}
              </span>
              <strong className="nm">{name}</strong>
              <span className="meta">{metaText}</span>
              {tier && <span className={`b cal-anniv-badge cal-anniv-tier-${tier}`}>{yearsAgo}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
};
```

Differences:
- Outer wrapper: `<div className="panel">` (heavy card) → `<section className="cal-yearonly">` (light section heading + pill row).
- Each row was a 5-column grid (`cal-event-row cal-year-row`); now each is a single rounded pill `<button>` with avatar, name, meta, badge.
- Description simplified to `"N. rocznica urodzin · YYYY"` / `"N. rocznica śmierci · YYYY"` — drops the parenthetical life-dates because the pill row is dense and the user can click for more.

- [ ] **Step 3: Reload and verify visually**

Reload `Drzewo_rodzinne_STALKA_v5.html`. Click Kalendarz. Things to confirm:

- **MonthHeader** at top unchanged.
- **Bento grid** below: 4 columns. If the current month has a tier-25+ anniversary, the top-left is a 2×2 hero tile (square photo + body strip). Other day-precise events fill the rest as 1×1 tiles in chronological order.
- **Tiles**: square photo on top, body strip with day + month, name, description. Hover lifts slightly.
- **Today**: if any tile is today, body strip has warm cream background, "Dziś" pill on top-left of the photo.
- **No thumbnail is cropped** — every image fills its square container without further clipping.
- **No-photo tile**: shows a large serif initial centered on a paper-3 background.
- **Year-only section**: below the bento, shown only when there are round year-only anniversaries. Compact pills.
- **Empty month**: navigate to a month with no events; `CalendarEmpty` panel appears as before, with the "Spróbuj …" suggestion button.

- [ ] **Step 4: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "$(cat <<'EOF'
Wire Calendar tab to bento layout

Calendar render now uses MonthBento (hero + uniform tiles) and a
pill-row YearOnlySection. MonthHero is rendered inside the bento,
no longer floating above the section. MonthSection/EventRow are
unused after this commit but still defined — cleanup follows.
EOF
)"
```

---

## Task 6: Remove dead components and helpers

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html`

After Task 5, these are no longer referenced anywhere:
- `MonthSection` (around lines 4384–4415)
- `EventRow` (around lines 4417–4468)
- `groupEventsByWeek` (around lines 3994–4006) — was only called by `MonthSection`
- `plurAnniversaries` (line 3734) — was only called by `MonthSection` (`plurAnniversariesRound` stays, used by `MonthHeader` and `YearOnlySection`)

- [ ] **Step 1: Confirm nothing else uses them**

Run these greps and confirm each returns no matches *other than the definition itself*:

```bash
grep -n "MonthSection\b" Drzewo_rodzinne_STALKA_v5.html
grep -n "EventRow\b" Drzewo_rodzinne_STALKA_v5.html
grep -n "groupEventsByWeek\b" Drzewo_rodzinne_STALKA_v5.html
grep -n "plurAnniversaries\b" Drzewo_rodzinne_STALKA_v5.html | grep -v plurAnniversariesRound
```

Expected: each grep returns only the definition line (the `const … = …` line); zero call sites. If any returns a call site, stop and re-examine — something was missed in Task 5.

- [ ] **Step 2: Delete `MonthSection`**

Use Edit. Match the full component including the comment-line above if there is one. The component sits between `CalendarEmpty` (ends with `};`) and `EventRow` (starts with `const EventRow = …`). Replace it with nothing (empty `new_string`).

```
old_string:

const MonthSection = ({ events, viewMonth, viewYear, todayDay, onSelect }) => {
  if (events.length === 0) return null;
  const groups = groupEventsByWeek(events);
  const monthName = POLISH_MONTHS_NOMINATIVE[viewMonth - 1];
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>W tym miesiącu</h3>
          <div className="sub cal-section-sub">
            {events.length} {plurAnniversaries(events.length)} · {monthName} {viewYear}
          </div>
        </div>
      </div>
      <div className="cal-list">
        {groups.map(g => (
          <React.Fragment key={g.label}>
            <div className="cal-week-label">{g.label} {monthName}</div>
            {g.events.map((e, i) => (
              <EventRow
                key={`${e.personId}-${e.kind}-${i}`}
                event={e}
                isToday={e.day === todayDay}
                onSelect={onSelect}
              />
            ))}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
```

```
new_string:

```

(Keep one blank line so adjacent components stay separated — `new_string` is exactly one newline character.)

- [ ] **Step 3: Delete `EventRow`**

```
old_string:

const EventRow = ({ event, isToday, onSelect }) => {
  const { kind, person, day, yearsAgo, year } = event;
  const tier = anniversaryTier(yearsAgo);
  const isLiving = kind === "birth" && !person.death;
  const name = displayName(person);
  const photoSrc = PHOTOS[person.id]?.thumb || null;
  const initial = initialOf(person);
  const monthNameDopelniacz = POLISH_MONTHS_GENITIVE[event.month - 1];
  const deathYear = person.death ? yearNum(person.death.date) : null;

  let desc;
  if (kind === "birth" && isLiving) {
    desc = <>{yearsAgo}. urodziny</>;
  } else if (kind === "birth") {
    desc = <>{yearsAgo}. rocznica urodzin{deathYear ? ` (${year}–${deathYear})` : ` (ur. ${year})`}</>;
  } else {
    const bYear = person.birth ? yearNum(person.birth.date) : null;
    desc = <>{yearsAgo}. rocznica śmierci{bYear ? ` (${bYear}–${year})` : ` (zm. ${year})`}</>;
  }

  return (
    <div
      className={`cal-event-row${isToday ? " cal-event-row--today" : ""}`}
      role="button"
      tabIndex={0}
      onClick={() => onSelect(person.id)}
      onKeyDown={onActivate(() => onSelect(person.id))}
    >
      <div className="cal-event-day">
        <strong>{day}</strong>
        <span className="cal-event-month">{monthNameDopelniacz}</span>
      </div>
      <div className="cal-event-kind" aria-hidden="true">
        {kind === "birth" ? <span className="cal-kind-birth">★</span> : <span className="cal-kind-death">✦</span>}
      </div>
      <div className="cal-thumb">
        {photoSrc
          ? <img src={photoSrc} alt="" loading="lazy"/>
          : <span className="cal-thumb-initial">{initial}</span>
        }
      </div>
      <div className="cal-event-text">
        <span className="cal-text-body">
          <strong className="cal-name">{name}</strong>
          <br/>
          <span className="cal-event-desc">{desc}</span>
        </span>
      </div>
      {tier && <div className={`cal-anniv-badge cal-anniv-tier-${tier}`}>{yearsAgo} {plurYears(yearsAgo)}</div>}
    </div>
  );
};
```

```
new_string:

```

- [ ] **Step 4: Delete `groupEventsByWeek`**

```
old_string:
// Grupuje eventy miesięczne po tygodniach (1-7, 8-14, 15-21, 22-28, 29-31).
const groupEventsByWeek = (events) => {
  const buckets = [
    { label: "1–7",   min: 1,  max: 7  },
    { label: "8–14",  min: 8,  max: 14 },
    { label: "15–21", min: 15, max: 21 },
    { label: "22–28", min: 22, max: 28 },
    { label: "29–31", min: 29, max: 31 },
  ];
  return buckets
    .map(b => ({ label: b.label, events: events.filter(e => e.day >= b.min && e.day <= b.max) }))
    .filter(g => g.events.length > 0);
};

```

```
new_string:

```

- [ ] **Step 5: Delete `plurAnniversaries`**

```
old_string:
const plurAnniversaries = (n) => pluralPL(n, ["rocznica", "rocznice", "rocznic"]);
```

```
new_string:

```

(Replace the line with an empty line — keeps surrounding plural-helper lines tidy.)

- [ ] **Step 6: Reload, verify**

Reload. Click Kalendarz. Layout should be unchanged from Task 5. Open DevTools console — no errors. Confirm the page loads past splash.

- [ ] **Step 7: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "$(cat <<'EOF'
Remove dead Calendar components after bento swap

Drops MonthSection, EventRow, groupEventsByWeek, and the
plurAnniversaries helper (only ever called by MonthSection).
plurAnniversariesRound stays — still used by MonthHeader and
YearOnlySection.
EOF
)"
```

---

## Task 7: Remove dead Calendar CSS

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (the `<style>` block, Calendar section starting `/* === Calendar (zakładka „cal") === */` ~line 1382)

After Task 5/6, these CSS classes are no longer used by any markup:
- `.cal-list`
- `.cal-event-row`, `.cal-event-row--today`, `.cal-event-row:hover`, `.cal-event-row:focus`
- `.cal-event-day`, `.cal-event-day strong`, `.cal-event-month`
- `.cal-event-kind`, `.cal-kind-birth`, `.cal-kind-death` (the `--cal-kind-*-ink` CSS *variables* stay — they still color `.cal-tile-day .d`)
- `.cal-event-text`, `.cal-event-text > .cal-text-body`, `.cal-event-desc`
- `.cal-name` (was only used inside `.cal-event-row` and `.cal-year-row`)
- `.cal-thumb`, `.cal-thumb img`, `.cal-thumb-initial`
- `.cal-week-label`, `.cal-week-label:first-child`
- `.cal-year-row`, `.cal-year-row:hover`, `.cal-year-row .cal-event-day strong`
- `.cal-section-sub` (used in old `MonthSection`'s `.panel-head .sub`)
- `.cal-empty-panel` — actually still used by `CalendarEmpty`, KEEP this.
- `.cal-empty` — still used by `CalendarEmpty`, KEEP.
- The whole old `.cal-hero` block and its `@media (max-width: 520px)` rule — KEEP for now; the new layout uses `.cal-hero-eyebrow`, `.cal-hero-headline`, `.cal-hero-when`, `.cal-hero-dates` (re-purposed via Task 1's hero ruleset), but old `.cal-hero { ... }` (without modifier), `.cal-hero-photo`, `.cal-hero-initials`, `.cal-hero-body` are unused.
- Keep `.cal-anniv-badge`, `.cal-anniv-tier-100/-50/-25/-5` — still used by `EventTile`, `MonthHero` and `YearOnlySection` pills.

- [ ] **Step 1: Confirm what's unreferenced**

Run a sweep to make sure each class slated for deletion is truly absent from current markup:

```bash
for c in cal-list cal-event-row cal-event-day cal-event-month cal-event-kind cal-kind-birth cal-kind-death cal-event-text cal-text-body cal-event-desc cal-name cal-thumb cal-thumb-initial cal-week-label cal-year-row cal-section-sub cal-hero-photo cal-hero-initials cal-hero-body; do
  count=$(grep -c "$c" Drzewo_rodzinne_STALKA_v5.html)
  echo "$c: $count occurrences"
done
```

Expected: each class shows 1 occurrence — the CSS rule itself (no markup users). If any class shows ≥2 occurrences, stop and investigate.

Two exceptions: `cal-hero-eyebrow`, `cal-hero-headline`, `cal-hero-when`, `cal-hero-dates` are still used by the new `MonthHero` — do NOT include them in the sweep. The bare class `cal-hero` (used by the old standalone hero) is replaced by `cal-tile--hero`; if `grep -c "cal-hero[^a-z-]"` returns >1, investigate. (The trailing `[^a-z-]` excludes the `-eyebrow`, `-headline`, etc.)

- [ ] **Step 2: Delete the dead CSS rules**

Use a single Edit. Anchor by matching the contiguous block from `.cal-list {` down through the last unused rule. The block is unfortunately interleaved with rules we want to keep, so do the deletes in small Edits — one per rule. For each rule listed above, run an Edit whose `old_string` is the rule with surrounding blank line context, and `new_string` is just a blank line.

Example for `.cal-list`:

```
old_string:
  .cal-list { display: flex; flex-direction: column; }
new_string:

```

Example for `.cal-event-row`:

```
old_string:
  .cal-event-row {
    display: grid;
    grid-template-columns: 56px 20px 56px 1fr auto;
    column-gap: 14px;
    align-items: center;
    padding: 14px 22px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
    transition: background 0.15s;
  }
new_string:

```

Repeat for every entry in the list above. To keep the diff small and the file readable, also collapse any resulting runs of 3+ blank lines to a single blank line in a final cleanup edit.

(If you find this tedious as separate Edits, an alternative is to read the Calendar CSS section, write the cleaned-up version, and use the Write tool on the relevant character range — but Write replaces the whole file, so prefer many small Edits.)

- [ ] **Step 3: Delete the now-unused old `.cal-hero`, `.cal-hero-photo`, `.cal-hero-initials`, `.cal-hero-body` rules**

These were the *old* hero's horizontal layout. The new hero uses `.cal-tile--hero` (Task 1) which already provides paint, plus the kept inner classes (`.cal-hero-eyebrow`, `-headline`, `-when`, `-dates`). Delete:

```
old_string:
  /* MonthHero */
  .cal-hero {
    background: var(--cal-hero-bg);
    border: 1px solid var(--cal-hero-border);
    border-radius: 14px;
    box-shadow: var(--shadow-xs);
    padding: 18px;
    display: flex;
    align-items: center;
    gap: 18px;
    cursor: pointer;
    transition: box-shadow 0.15s;
  }
  .cal-hero:hover { box-shadow: var(--shadow-sm); }
  .cal-hero:focus { outline: 2px solid var(--warm); outline-offset: 2px; }
  .cal-hero-photo {
new_string:
  .cal-hero-photo {
```

(That collapses 3 unused rules but leaves the photo selector to be deleted next.)

Continue with `.cal-hero-photo`, `.cal-hero-photo img`, `.cal-hero-initials`, `.cal-hero-body` — each as a separate Edit replacing the rule with an empty line.

Finally remove the old responsive block:

```
old_string:
  @media (max-width: 520px) {
    .cal-hero { flex-direction: column; }
    .cal-hero-photo { width: 80px; height: 80px; }
  }
new_string:

```

(The new responsive breakpoints get added in Task 8.)

- [ ] **Step 4: Reload, verify**

Reload. Click Kalendarz. The bento layout must look identical to after Task 5. If something looks broken (missing badge colors, hero not styled, etc.), a kept-class rule was deleted by mistake — check `git diff` for the file and restore the rule.

- [ ] **Step 5: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "$(cat <<'EOF'
Remove dead Calendar CSS for old row-grouped layout

Drops .cal-list, .cal-event-row*, .cal-event-day, .cal-event-month,
.cal-event-kind, .cal-kind-{birth,death}, .cal-event-text*,
.cal-event-desc, .cal-name, .cal-thumb*, .cal-week-label,
.cal-year-row, .cal-section-sub, and the old standalone
.cal-hero{,-photo,-initials,-body} block. Inner hero text classes
(.cal-hero-eyebrow/-headline/-when/-dates) stay — re-purposed by
the new .cal-tile--hero body.
EOF
)"
```

---

## Task 8: Add responsive breakpoints

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (Calendar CSS section)

- [ ] **Step 1: Insert media queries at the end of the Calendar CSS section**

Anchor on the last rule of the Calendar CSS section (whichever pill / yearonly rule sits last after Task 7's cleanup — likely `.cal-yearonly-pill .b { ... }`). Append:

```
new_string (append after the last cal-yearonly rule):
  @media (max-width: 700px) {
    .cal-bento {
      grid-template-columns: repeat(2, 1fr);
      grid-auto-rows: minmax(260px, auto);
    }
    .cal-tile--hero {
      grid-column: span 2;
      grid-row: span 2;
    }
    .cal-hero-headline { font-size: 19px; }
  }

  @media (max-width: 440px) {
    .cal-bento {
      grid-template-columns: 1fr;
      grid-auto-rows: minmax(220px, auto);
    }
    .cal-tile--hero {
      grid-column: span 1;
      grid-row: span 2;
    }
    .cal-tile--hero .cal-tile-init { font-size: 80px; }
    .cal-hero-headline { font-size: 18px; }
    .cal-yearonly-pill { font-size: 12px; }
  }
```

To do this with Edit, take the last rule from after Task 7 cleanup as the `old_string` and append the new media queries after it (including the original rule in the `new_string`). Example (assuming the last rule in the calendar section ends with `.cal-yearonly-pill .b { ... margin-left: 2px; }`):

```
old_string:
  .cal-yearonly-pill .b {
    font-size: 10.5px; font-weight: 700;
    padding: 3px 8px; border-radius: 999px;
    margin-left: 2px;
  }
new_string:
  .cal-yearonly-pill .b {
    font-size: 10.5px; font-weight: 700;
    padding: 3px 8px; border-radius: 999px;
    margin-left: 2px;
  }

  @media (max-width: 700px) {
    .cal-bento {
      grid-template-columns: repeat(2, 1fr);
      grid-auto-rows: minmax(260px, auto);
    }
    .cal-tile--hero {
      grid-column: span 2;
      grid-row: span 2;
    }
    .cal-hero-headline { font-size: 19px; }
  }

  @media (max-width: 440px) {
    .cal-bento {
      grid-template-columns: 1fr;
      grid-auto-rows: minmax(220px, auto);
    }
    .cal-tile--hero {
      grid-column: span 1;
      grid-row: span 2;
    }
    .cal-tile--hero .cal-tile-init { font-size: 80px; }
    .cal-hero-headline { font-size: 18px; }
    .cal-yearonly-pill { font-size: 12px; }
  }
```

- [ ] **Step 2: Reload, verify by resizing**

Reload. Open the Kalendarz tab. Resize the browser window:

- At ≥ 1024 px the layout is 4 columns, hero 2×2 (desktop default).
- At ~ 680 px (medium tablet) the layout collapses to 2 columns; hero still spans 2×2, so it takes the entire visible width and twice the row height.
- At ~ 400 px (phone) the layout becomes 1 column; hero takes 1 column × 2 rows, then tiles stack underneath. Year-only pills still wrap with `flex-wrap`.

Confirm no horizontal scroll appears at any width; tiles stay square; nothing overflows.

- [ ] **Step 3: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "$(cat <<'EOF'
Add Kalendarz bento responsive breakpoints

700px → 2 cols (hero still 2×2 = full width).
440px → 1 col (hero 1×2, tiles stack underneath).
EOF
)"
```

---

## Task 9: Update `CLAUDE.md`

**Files:**
- Modify: `CLAUDE.md` (section "Calendar widget (zakładka „cal")")

- [ ] **Step 1: Replace the Calendar widget section**

Find the section in `CLAUDE.md` that starts with `## Calendar widget (zakładka „cal")` and goes through the end of the "Adding new event types" subsection. Replace the whole section with the rewritten version below.

```
old_string:
## Calendar widget (zakładka „cal")
```

(Use a longer `old_string` that uniquely matches the section start through its end — anchor on `## Calendar widget` and the line right before the next `##` header. To avoid copying ~80 lines into this plan, do the Edit by reading the current section first, then writing a replacement that uses the structure below.)

The new content for the section:

```markdown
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

A compact pill row under the bento. Each pill: 30×30 round avatar (or initial), serif name, meta text (`N. rocznica urodzin · YYYY`), optional tier badge. Wraps with `flex-wrap`. Shown only when there is at least one round year-only anniversary for the viewed year. Section header now serves as both title and count (no separate count line).

### Responsive

- `@media (max-width: 700px)`: 2-col grid; hero spans the whole top (col span 2 × row span 2).
- `@media (max-width: 440px)`: 1-col grid; hero spans `grid-column: 1 / grid-row: 2`. Pill rows stay wrapped via `flex-wrap`.

### CSS tokens

No new tokens. The redesign uses existing `--cal-hero-*`, `--cal-tier-*`, `--cal-kind-{birth,death}-ink`, `--paper-*`, `--ink-*` from the original calendar palette. Tier-100/-50 medal effect (`box-shadow` highlight + edge) is preserved.

### `POLISH_MONTHS_NOMINATIVE` vs genitive

Same convention as before: toolbar / month title uses nominative ("maj 2026"); `EventTile` body strip uses genitive ("12 maja").

### Arrow-key navigation

`Calendar` registers a `window keydown` listener for `ArrowLeft` / `ArrowRight` (with the standard `INPUT`/`TEXTAREA`/`contentEditable` early-return). Unchanged across the redesign.

### Adding new event types

Extend `buildCalendarEvents` — `EventTile`, the hero pick, and `YearOnlySection` all pick up new events automatically. There is no longer a `groupEventsByWeek` step to update.
```

- [ ] **Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "$(cat <<'EOF'
Rewrite CLAUDE.md Calendar widget section for bento redesign

Reflects the new component tree (MonthBento with hero as first
child), removed helpers (groupEventsByWeek, plurAnniversaries),
square-photo rule, responsive breakpoints, and the
day-number-color-only birth/death indicator.
EOF
)"
```

---

## Task 10: Remove the visual demo file

**Files:**
- Delete: `Kalendarz_redesign_demo.html`

- [ ] **Step 1: Confirm no other references**

```bash
grep -rn "Kalendarz_redesign_demo" --exclude-dir=.git --exclude-dir=.claude .
```

Expected: only the spec doc and this plan document reference it (in prose). Those references are historical and fine. No live code should reference it.

- [ ] **Step 2: Delete the file**

```bash
git rm Kalendarz_redesign_demo.html
```

- [ ] **Step 3: Commit**

```bash
git commit -m "$(cat <<'EOF'
Remove Kalendarz_redesign_demo.html

The visual scratch file used to evaluate redesign variants 1–7.
Variant 6 (Bento all-photo) has shipped to the main HTML; this
demo is no longer needed.
EOF
)"
```

---

## Final verification

After all tasks are committed:

- [ ] **Step 1: Run the app, click through every Calendar concern**

Open the file (browser or `python3 -m http.server 8000`). Click Kalendarz.

- Current month: bento renders. Confirm hero (if any) is 2×2 with a square photo. Confirm at least one small tile has a square photo with no crop.
- Arrow keys: ← / → navigate months. Page does not scroll, focus does not steal from search inputs.
- Click into a tile → person detail opens in the right sheet. Esc closes it. Back-button returns to the same calendar view.
- Today (if you're on May 2026 per the demo data, day 22) — confirm the "Dziś" pill appears on the relevant tile and the warm body strip is present.
- Navigate to a month with no events (`January 1820` works as a deep empty case) — `CalendarEmpty` appears, "Spróbuj …" button jumps to the next non-empty month.
- Year with at least one tier-100 year-only anniversary (e.g. 2026 — Klemens Kotynia 1926, Aniela Zawadzka 1901) — pill row visible under the bento.
- Resize browser to ~ 680px and ~ 400px — confirm 2-col / 1-col layouts kick in and nothing horizontal-scrolls.

- [ ] **Step 2: Inspect git history**

```bash
git log --oneline -12
```

Expect ~10 commits from this implementation, in this order (subject lines):
1. Add bento layout CSS classes for Kalendarz redesign
2. Add EventTile component for Kalendarz bento layout
3. Add MonthBento component composing hero and EventTile children
4. Restructure MonthHero into a 2x2 bento tile shape
5. Wire Calendar tab to bento layout
6. Remove dead Calendar components after bento swap
7. Remove dead Calendar CSS for old row-grouped layout
8. Add Kalendarz bento responsive breakpoints
9. Rewrite CLAUDE.md Calendar widget section for bento redesign
10. Remove Kalendarz_redesign_demo.html

- [ ] **Step 3: Report completion**

Done. The bento redesign is live, the dead code is gone, `CLAUDE.md` is current, and the demo file is removed.
