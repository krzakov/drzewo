# Calendar Redesign — Editorial Almanac Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Przebudować zakładkę „Kalendarz" na styl almanachu rodzinnego: duży serifowy nagłówek miesiąca, karta-bohater dla okrągłych rocznic (tier ≥ 25), pasek dni 1–31 z kolorowymi kropkami, lista wydarzeń pogrupowana po tygodniach ze 56 px kwadratowymi miniaturami i odświeżonymi badge'ami tierów.

**Architecture:** Wyłącznie warstwa prezentacyjna — logika danych (`buildCalendarEvents`, `anniversaryTier`, `isRoundAnniversary`) nie zmienia się. Nowe sub-komponenty: `MonthHeader`, `MonthHero`, `MonthStrip`, `WeekGroup` (inline w `MonthSection`), nowy `EventRow`. Komponent `TodayCard` zostaje usunięty — jego rolę przejmuje `MonthHero` + podświetlenie wiersza.

**Tech Stack:** React 18 (CDN, bez budowania), JSX transpilowany przez `@babel/standalone`, OKLCH + hex fallback dla kolorów. Brak test runnera — weryfikacja manualna w przeglądarce.

**Spec:** `docs/superpowers/specs/2026-05-20-calendar-redesign-design.md`

**Target file:** `Drzewo_rodzinne_STALKA_v5.html` — jeden plik HTML/JSX/CSS, plus `CLAUDE.md`.

**Weryfikacja:** Po każdej zmianie: `open Drzewo_rodzinne_STALKA_v5.html` (lub `python3 -m http.server 8000`). Biały ekran po loading-splashu = błąd Babel → DevTools → Console → numer linii błędu.

**Uwaga o numerach linii:** Przybliżone — przed każdą edycją grep'uj wzorzec z kroku. Edycje wcześniejszych zadań przesuwają numery.

---

## Mapa zmian w `Drzewo_rodzinne_STALKA_v5.html`

| Co zmieniamy | Gdzie |
|---|---|
| Nowe tokeny CSS + hex fallback | `:root` (koniec bloku, po `--cal-tier-text-5`) + `@supports not` blok |
| Nowe reguły CSS kalendarza | Sekcja `/* === Calendar (zakładka „cal") === */` |
| Helper `pickHeroEvent` | Zaraz po `buildCalendarEvents`, przed blokiem `BROWSE` |
| Helper `groupEventsByWeek` | Zaraz po `pickHeroEvent` |
| Helper `findNextNonEmptyMonth` | Zaraz po `groupEventsByWeek` |
| Komponent `MonthHeader` | Wewnątrz bloku `Calendar` — zastępuje inline toolbar |
| Komponent `MonthHero` | Nowy, po `MonthHeader`, przed `MonthSection` |
| Komponent `MonthStrip` | Nowy, po `MonthHero` |
| Komponent `MonthSection` + `WeekGroup` | Refaktor istniejącego `MonthSection` |
| Komponent `EventRow` | Refaktor istniejącego `EventRow` |
| Komponent `YearOnlySection` | Refaktor istniejącego |
| Komponent `CalendarEmpty` | Refaktor — dodanie sugestii |
| Usunięcie `TodayCard` | Komponent + wywołanie w `Calendar` + CSS `.cal-today-*` |
| `CLAUDE.md` | Sekcja „Calendar widget" |

---

## Task 1: Nowe tokeny CSS (`:root` + hex fallback)

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — blok `:root` (koniec, po `--cal-tier-text-5`) + `@supports not` blok

- [ ] **Step 1: Znajdź koniec istniejących tokenów kalendarza w `:root`**

```bash
grep -n "cal-tier-text-5" Drzewo_rodzinne_STALKA_v5.html
```

Pokaże dwie linie (OKLCH i hex). Edytujemy obie.

- [ ] **Step 2: Wstaw nowe tokeny OKLCH na końcu `:root` (po `--cal-tier-text-5: var(--ink-2);`)**

Znajdź:
```css
    --cal-tier-text-5:   var(--ink-2);
  }
```
Zastąp:
```css
    --cal-tier-text-5:   var(--ink-2);

    --cal-hero-bg:         oklch(0.95 0.030 72);
    --cal-hero-border:     oklch(0.84 0.065 68);
    --cal-tier-100-edge:   oklch(0.72 0.14 82);
    --cal-tier-50-edge:    oklch(0.64 0.13 52);
    --cal-strip-today:     oklch(0.86 0.07 68);
    --cal-strip-grid:      oklch(0.91 0.008 75);
    --cal-kind-birth-ink:  oklch(0.55 0.14 48);
    --cal-kind-death-ink:  oklch(0.50 0.012 58);
  }
```

- [ ] **Step 3: Wstaw hex fallbacki w bloku `@supports not (color: oklch(0 0 0))`**

Znajdź (ostatnią linię hex kalendarza w `@supports`):
```css
      --cal-tier-text-5:   #555047;
    }
  }
```
Zastąp:
```css
      --cal-tier-text-5:   #555047;

      --cal-hero-bg:         #f2e8d5;
      --cal-hero-border:     #c9a97a;
      --cal-tier-100-edge:   #b8922a;
      --cal-tier-50-edge:    #a06432;
      --cal-strip-today:     #d9b882;
      --cal-strip-grid:      #e4ddd1;
      --cal-kind-birth-ink:  #b05c38;
      --cal-kind-death-ink:  #6e6660;
    }
  }
```

- [ ] **Step 4: Weryfikacja w przeglądarce**

Otwórz plik. Strona powinna się załadować bez błędów (tokeny CSS nie mają widocznego efektu jeszcze). DevTools → Elements → `:root` → sprawdź, że `--cal-hero-bg` jest widoczny.

- [ ] **Step 5: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add CSS tokens for calendar almanac redesign (hero, strip, tier-edge, kind-ink)"
```

---

## Task 2: MonthHeader — duży serifowy nagłówek z licznikiem i usprawnioną nawigacją

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — CSS sekcja `/* === Calendar */` + komponent `Calendar`

- [ ] **Step 1: Zastąp reguły `.cal-toolbar` i `.cal-month-title` w CSS**

Znajdź:
```css
  .cal-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .cal-nav { display: flex; align-items: center; gap: 10px; }
  .cal-month-title {
    margin: 0;
    font-family: var(--serif);
    font-weight: 600;
    font-size: 18px;
    color: var(--ink);
    min-width: 180px;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
  .cal-today-btn { font-weight: 600; }
  .cal-today-btn:disabled { opacity: 0.4; cursor: default; }
```
Zastąp:
```css
  .cal-toolbar { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding-bottom: 4px; }
  .cal-month-block { display: flex; flex-direction: column; gap: 3px; }
  .cal-month-title {
    margin: 0;
    font-family: var(--serif);
    font-weight: 600;
    font-size: 32px;
    line-height: 1.1;
    color: var(--ink);
    font-variant-numeric: tabular-nums;
  }
  .cal-month-subtitle {
    font-family: var(--sans);
    font-size: 12px;
    color: var(--ink-3);
  }
  .cal-nav { display: flex; align-items: center; gap: 6px; padding-top: 6px; }
  .cal-nav-sep { width: 1px; height: 14px; background: var(--line); }
  .cal-today-btn { font-weight: 600; }
  .cal-today-btn:disabled { opacity: 0.4; cursor: default; }
```

- [ ] **Step 2: Zastąp inline toolbar w komponencie `Calendar` nowym `MonthHeader`**

Znajdź ten fragment w `Calendar` (wewnątrz `return`):
```jsx
      <div className="panel">
        <div className="panel-head cal-toolbar">
          <div className="cal-nav">
            <button className="toolbar-btn" onClick={goPrev} aria-label="Poprzedni miesiąc">
              <IconChevronLeft size={14}/>
            </button>
            <h2 className="cal-month-title">
              {POLISH_MONTHS_NOMINATIVE[viewMonth - 1]} {viewYear}
            </h2>
            <button className="toolbar-btn" onClick={goNext} aria-label="Następny miesiąc">
              <IconChevronRight size={14}/>
            </button>
          </div>
          <button
            className="toolbar-btn cal-today-btn"
            onClick={goToday}
            disabled={isAtToday}
            title="Wróć do bieżącego miesiąca"
          >
            Dziś
          </button>
        </div>
      </div>
```
Zastąp:
```jsx
      <MonthHeader
        viewMonth={viewMonth}
        viewYear={viewYear}
        monthEvents={monthEvents}
        yearOnlyEvents={yearOnlyEvents}
        isAtToday={isAtToday}
        onPrev={goPrev}
        onNext={goNext}
        onToday={goToday}
      />
```

- [ ] **Step 3: Dodaj komponent `MonthHeader` przed `Calendar`**

Znajdź:
```js
const Calendar = ({ onSelect }) => {
```
Wstaw **bezpośrednio przed** tą linią:
```jsx
const MonthHeader = ({ viewMonth, viewYear, monthEvents, yearOnlyEvents, isAtToday, onPrev, onNext, onToday }) => {
  const total = monthEvents.length + yearOnlyEvents.length;
  const roundCount = monthEvents.filter(e => ["100","50","25"].includes(anniversaryTier(e.yearsAgo))).length
    + yearOnlyEvents.filter(e => ["100","50","25"].includes(anniversaryTier(e.yearsAgo))).length;
  const subtitle = total === 0
    ? "Brak wydarzeń w tym miesiącu"
    : `${total} ${total === 1 ? "wydarzenie" : (total < 5 ? "wydarzenia" : "wydarzeń")}${roundCount > 0 ? ` · ${roundCount} okrągł${roundCount === 1 ? "a rocznica" : (roundCount < 5 ? "e rocznice" : "ych rocznic")}` : ""}`;
  return (
    <div className="panel">
      <div className="panel-head cal-toolbar">
        <div className="cal-month-block">
          <h2 className="cal-month-title">{POLISH_MONTHS_NOMINATIVE[viewMonth - 1]} {viewYear}</h2>
          <span className="cal-month-subtitle">{subtitle}</span>
        </div>
        <div className="cal-nav">
          <button className="toolbar-btn" onClick={onPrev} aria-label="Poprzedni miesiąc">
            <IconChevronLeft size={14}/>
          </button>
          <span className="cal-nav-sep" aria-hidden="true"/>
          <button
            className="toolbar-btn cal-today-btn"
            onClick={onToday}
            disabled={isAtToday}
            title="Wróć do bieżącego miesiąca"
          >
            Dziś
          </button>
          <span className="cal-nav-sep" aria-hidden="true"/>
          <button className="toolbar-btn" onClick={onNext} aria-label="Następny miesiąc">
            <IconChevronRight size={14}/>
          </button>
        </div>
      </div>
    </div>
  );
};

```

- [ ] **Step 4: Weryfikacja w przeglądarce**

Otwórz zakładkę „Kalendarz". Nagłówek miesiąca powinien być duży (32 px serif), pod nim subtytuł z liczbą wydarzeń, a nawigacja po prawej z separatorami. Zmiana miesiąca (← →) aktualizuje tytuł i licznik.

- [ ] **Step 5: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Redesign calendar month header: large serif title, event count sub-line, refined nav"
```

---

## Task 3: Helper `pickHeroEvent` + komponent `MonthHero`

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — helpers (po `buildCalendarEvents`) + CSS kalendarza + komponent `Calendar`

- [ ] **Step 1: Dodaj helper `pickHeroEvent` po `buildCalendarEvents`**

Znajdź:
```js
/* ====================================================================
   BROWSE (galeria osób z filtrami)
```
Wstaw **bezpośrednio przed** tą linią:
```js
// Wybiera najważniejsze wydarzenie miesiąca na kartę-bohatera.
// Zwraca event z monthEvents (z yearsAgo) lub null.
// Kryteria: tier >= 25, priorytet: dzisiejsze > najbliższe w przyszłości > najwyższy tier.
const HERO_TIERS = ["100", "50", "25"];
const tierRank = (tier) => tier === "100" ? 3 : tier === "50" ? 2 : tier === "25" ? 1 : 0;

const pickHeroEvent = (monthEvents, isAtToday, todayDay) => {
  const candidates = monthEvents.filter(e => HERO_TIERS.includes(anniversaryTier(e.yearsAgo)));
  if (candidates.length === 0) return null;
  return candidates.slice().sort((a, b) => {
    const aToday = isAtToday && a.day === todayDay;
    const bToday = isAtToday && b.day === todayDay;
    if (aToday !== bToday) return aToday ? -1 : 1;
    const aRank = tierRank(anniversaryTier(a.yearsAgo));
    const bRank = tierRank(anniversaryTier(b.yearsAgo));
    if (aRank !== bRank) return bRank - aRank;
    if (isAtToday) {
      const aFuture = a.day >= todayDay;
      const bFuture = b.day >= todayDay;
      if (aFuture !== bFuture) return aFuture ? -1 : 1;
    }
    return a.day - b.day;
  })[0];
};

```

- [ ] **Step 2: Dodaj CSS dla `MonthHero` w sekcji kalendarzowej**

Znajdź koniec sekcji kalendarza (ostatnia reguła przed `</style>` lub następną sekcją CSS):
```css
  .cal-empty {
    font-family: var(--sans);
    font-size: 14px;
    color: var(--ink-3);
    text-align: center;
    margin: 0;
  }
```
Dopisz **po** tej regule:
```css
  /* MonthHero */
  .cal-hero {
    background: var(--cal-hero-bg);
    border: 1px solid var(--cal-hero-border);
    border-radius: 10px;
    padding: 20px;
    display: flex;
    gap: 20px;
    align-items: flex-start;
    cursor: pointer;
    transition: box-shadow 0.15s ease;
  }
  .cal-hero:hover { box-shadow: var(--shadow-sm); }
  .cal-hero:focus { outline: 2px solid var(--warm); outline-offset: 2px; }
  .cal-hero-photo {
    flex: 0 0 auto;
    width: 120px; height: 120px;
    border-radius: 6px;
    overflow: hidden;
    background: var(--paper-3);
    border: 1.5px solid var(--line);
    display: flex; align-items: center; justify-content: center;
  }
  .cal-hero-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .cal-hero-initials {
    font-family: var(--serif);
    font-size: 40px;
    font-weight: 600;
    color: var(--ink-3);
  }
  .cal-hero-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .cal-hero-eyebrow {
    font-family: var(--sans);
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-weight: 700;
    color: var(--warm-ink);
  }
  .cal-hero-headline {
    font-family: var(--serif);
    font-size: 22px;
    font-weight: 600;
    line-height: 1.2;
    color: var(--ink);
    margin: 0;
  }
  .cal-hero-dates {
    font-family: var(--sans);
    font-size: 13px;
    color: var(--ink-2);
    font-variant-numeric: tabular-nums;
  }
  .cal-hero-when {
    font-family: var(--sans);
    font-size: 12px;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
    margin-top: auto;
  }
  @media (max-width: 520px) {
    .cal-hero { flex-direction: column; }
    .cal-hero-photo { width: 80px; height: 80px; }
  }
```

- [ ] **Step 3: Dodaj komponent `MonthHero` przed `MonthHeader`**

Znajdź:
```jsx
const MonthHeader = ({ viewMonth,
```
Wstaw **bezpośrednio przed** tą linią:
```jsx
const MonthHero = ({ event, isAtToday, todayDay, viewYear, viewMonth, onSelect }) => {
  const { kind, person, day, yearsAgo, year } = event;
  const isToday = isAtToday && day === todayDay;
  const eyebrow = isToday ? "Dziś mija" : "W tym miesiącu mija";
  const isLiving = kind === "birth" && !person.death;
  const name = displayName(person);
  const birthYear = person.birth ? yearNum(person.birth.date) : null;
  const deathYear = person.death ? yearNum(person.death.date) : null;
  const photoSrc = PHOTOS[person.id]?.thumb || null;
  const initial = (person.firstName || name || "?")[0].toUpperCase();
  const tier = anniversaryTier(yearsAgo);

  let headline;
  if (kind === "birth" && isLiving) {
    headline = `${yearsAgo}. urodziny – ${name}`;
  } else if (kind === "birth") {
    headline = `${yearsAgo}. rocznica urodzin – ${name}`;
  } else {
    headline = `${yearsAgo}. rocznica śmierci – ${name}`;
  }

  const lifeDates = kind === "birth"
    ? (deathYear ? `${year}–${deathYear}` : `ur. ${year}`)
    : (birthYear ? `${birthYear}–${year}` : `zm. ${year}`);

  const monthNames = ["stycznia","lutego","marca","kwietnia","maja","czerwca","lipca","sierpnia","września","października","listopada","grudnia"];
  const whenStr = isToday
    ? `${day} ${monthNames[viewMonth - 1]} ${viewYear}`
    : `${day} ${monthNames[viewMonth - 1]} ${viewYear}`;

  return (
    <div
      className="cal-hero"
      role="button"
      tabIndex={0}
      onClick={() => onSelect(person.id)}
      onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onSelect(person.id); } }}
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

- [ ] **Step 4: Podłącz `MonthHero` w `Calendar`**

W komponencie `Calendar`, po istniejącym bloku `const yearOnlyEvents = useMemo(...)`, dodaj:
```js
  const heroEvent = useMemo(
    () => pickHeroEvent(monthEvents, isAtToday, todayDay),
    [monthEvents, isAtToday, todayDay]
  );
```

Następnie w `return` (`<div className="cal-root">`), **po** `<MonthHeader .../>` wstaw:
```jsx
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
```

- [ ] **Step 5: Weryfikacja w przeglądarce**

Nawiguj do miesiąca z okrągłą rocznicą (np. październik 2024 ma 50. rocznicę śmierci Eugeniusza Stalko). Powinna pojawić się karta-bohater z portretem lub inicjałem, nagłówkiem serif i tier-badge. W miesiącach bez rocznic tier ≥ 25 — brak karty.

- [ ] **Step 6: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add MonthHero card for round anniversary events (tier >= 25)"
```

---

## Task 4: MonthStrip — pasek dni 1–31 z kropkami

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — CSS kalendarza + nowy komponent + podłączenie w `Calendar`

- [ ] **Step 1: Dodaj CSS `MonthStrip` po regułach `MonthHero`**

Znajdź:
```css
  @media (max-width: 520px) {
    .cal-hero { flex-direction: column; }
    .cal-hero-photo { width: 80px; height: 80px; }
  }
```
Dopisz **po**:
```css
  /* MonthStrip */
  .cal-strip-wrap {
    background: var(--paper-2);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 12px 14px 10px;
  }
  .cal-strip {
    display: flex;
    gap: 0;
    border-bottom: 1px solid var(--cal-strip-grid);
    padding-bottom: 8px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .cal-strip::-webkit-scrollbar { display: none; }
  .cal-strip-day {
    flex: 1 0 0;
    min-width: 24px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 0 1px;
    cursor: default;
    position: relative;
  }
  .cal-strip-day--has-events { cursor: pointer; }
  .cal-strip-day--today::before {
    content: "";
    position: absolute;
    inset: -12px 0 -9px;
    background: var(--cal-strip-today);
    opacity: 0.25;
    border-radius: 4px;
    pointer-events: none;
  }
  .cal-strip-num {
    font-family: var(--sans);
    font-size: 10px;
    font-variant-numeric: tabular-nums;
    color: var(--ink-4);
    line-height: 1;
  }
  .cal-strip-day--today .cal-strip-num { color: var(--warm-ink); font-weight: 700; }
  .cal-strip-dots { display: flex; flex-direction: column; gap: 2px; align-items: center; min-height: 10px; }
  .cal-strip-dot {
    border-radius: 50%;
    flex-shrink: 0;
  }
  .cal-strip-dot--birth { background: var(--cal-kind-birth-ink); }
  .cal-strip-dot--death { background: var(--cal-kind-death-ink); }
  .cal-strip-dot--t5   { width: 4px; height: 4px; }
  .cal-strip-dot--t25  { width: 6px; height: 6px; }
  .cal-strip-dot--t50  { width: 7px; height: 7px; }
  .cal-strip-dot--t100 { width: 8px; height: 8px; outline: 1.5px solid var(--cal-kind-birth-ink); outline-offset: 1px; }
  .cal-strip-dot--t100.cal-strip-dot--death { outline-color: var(--cal-kind-death-ink); }
  @media (prefers-reduced-motion: no-preference) {
    .cal-strip-day--has-events:hover .cal-strip-num { color: var(--warm-ink); }
  }
```

- [ ] **Step 2: Dodaj komponent `MonthStrip` przed `MonthHeader`**

Znajdź:
```jsx
const MonthHero = ({ event,
```
Wstaw **bezpośrednio przed**:
```jsx
const MonthStrip = ({ viewYear, viewMonth, monthEvents, isAtToday, todayDay, onDayClick }) => {
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();

  // Indeks wydarzeń per dzień
  const byDay = useMemo(() => {
    const map = {};
    monthEvents.forEach(e => {
      if (!map[e.day]) map[e.day] = [];
      map[e.day].push(e);
    });
    return map;
  }, [monthEvents]);

  const dotClass = (e) => {
    const tier = anniversaryTier(e.yearsAgo);
    const t = tier === "100" ? "t100" : tier === "50" ? "t50" : tier === "25" ? "t25" : "t5";
    return `cal-strip-dot cal-strip-dot--${e.kind} cal-strip-dot--${t}`;
  };

  return (
    <div className="cal-strip-wrap">
      <div className="cal-strip" role="group" aria-label={`Dni miesiąca ${POLISH_MONTHS_NOMINATIVE[viewMonth - 1]} ${viewYear}`}>
        {Array.from({ length: daysInMonth }, (_, i) => {
          const d = i + 1;
          const events = byDay[d] || [];
          const isToday = isAtToday && d === todayDay;
          const hasEvents = events.length > 0;
          const visible = events.slice(0, 3);
          const dayClasses = [
            "cal-strip-day",
            isToday ? "cal-strip-day--today" : "",
            hasEvents ? "cal-strip-day--has-events" : "",
          ].filter(Boolean).join(" ");

          return (
            <div
              key={d}
              className={dayClasses}
              onClick={hasEvents ? () => onDayClick(d) : undefined}
              aria-hidden={!hasEvents}
              title={hasEvents ? events.map(e => displayName(e.person)).join(", ") : undefined}
            >
              <span className="cal-strip-num">{d}</span>
              <div className="cal-strip-dots">
                {visible.map((e, j) => (
                  <div key={j} className={dotClass(e)}/>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

```

- [ ] **Step 3: Podłącz `MonthStrip` w `Calendar`**

W `Calendar`, w `return`, po `MonthHero` wstaw:
```jsx
      {monthEvents.length > 0 && (
        <MonthStrip
          viewYear={viewYear}
          viewMonth={viewMonth}
          monthEvents={monthEvents}
          isAtToday={isAtToday}
          todayDay={todayDay}
          onDayClick={() => {}}
        />
      )}
```
(Handler `onDayClick` to na razie `() => {}` — scroll zostanie podłączony w Task 5.)

- [ ] **Step 4: Weryfikacja w przeglądarce**

Zakładka „Kalendarz" → miesiąc z wydarzeniami. Pod kartą-bohaterem (lub nagłówkiem, jeśli brak heroa) powinien pojawić się pasek z 28–31 kolumnami, numerami dni i kolorowymi kropkami. Dzisiejszy dzień ma lekkie podświetlenie i pogrubioną cyfrę.

- [ ] **Step 5: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add MonthStrip: 1-31 day ribbon with color/tier-coded event dots"
```

---

## Task 5: MonthStrip — klik-do-scrollu + flash

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — CSS flash + `MonthStrip` + `EventRow` (atrybut `data-cal-day`) + `Calendar`

- [ ] **Step 1: Dodaj CSS flash po regułach `.cal-strip-*`**

Po ostatniej regule MonthStrip dopisz:
```css
  @media (prefers-reduced-motion: no-preference) {
    .cal-event-row--flash {
      animation: cal-flash 1.2s ease forwards;
    }
    @keyframes cal-flash {
      0%   { background: var(--warm-soft); }
      100% { background: transparent; }
    }
  }
```

- [ ] **Step 2: Dodaj `data-cal-day` na `EventRow`**

W `EventRow`, znajdź otwierający tag `<div`:
```jsx
    <div
      className={`cal-event-row ${isToday ? "cal-event-row--today" : ""}`}
      role="button"
      tabIndex={0}
```
Dodaj atrybut `data-cal-day` po `tabIndex`:
```jsx
    <div
      className={`cal-event-row ${isToday ? "cal-event-row--today" : ""}`}
      role="button"
      tabIndex={0}
      data-cal-day={event.day}
```

- [ ] **Step 3: Dodaj `flashDay` callback i przekaż do `MonthStrip`**

W `Calendar`, przed `return`, dodaj callback:
```js
  const flashDay = React.useCallback((day) => {
    const row = document.querySelector(`[data-cal-day="${day}"]`);
    if (!row) return;
    row.scrollIntoView({ block: "center", behavior: "smooth" });
    row.classList.remove("cal-event-row--flash");
    void row.offsetWidth; // force reflow
    row.classList.add("cal-event-row--flash");
    const timer = setTimeout(() => row.classList.remove("cal-event-row--flash"), 1300);
    return () => clearTimeout(timer);
  }, []);
```

Zaktualizuj `onDayClick` w `MonthStrip`:
```jsx
          onDayClick={flashDay}
```

- [ ] **Step 4: Weryfikacja w przeglądarce**

Kliknij dzień z kropką w pasku → lista scrolluje do pierwszego wiersza z tym dniem i miga ciepłym tłem przez ~1 sekundę.

- [ ] **Step 5: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Wire MonthStrip day-click to scroll+flash the first matching EventRow"
```

---

## Task 6: Tier badges — styl „medal"

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — CSS `.cal-anniv-*`

- [ ] **Step 1: Zastąp reguły badge'ów tierów**

Znajdź:
```css
  .cal-anniv-badge {
    font-family: var(--sans); font-weight: 700; font-size: 11px;
    padding: 3px 9px; border-radius: 999px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .cal-anniv-tier-100 { background: var(--cal-tier-100); color: var(--cal-tier-text-100); }
  .cal-anniv-tier-50  { background: var(--cal-tier-50);  color: var(--cal-tier-text-50);  }
  .cal-anniv-tier-25  { background: var(--cal-tier-25);  color: var(--cal-tier-text-25);  }
  .cal-anniv-tier-5   { background: var(--cal-tier-5);   color: var(--cal-tier-text-5);   border: 1px solid var(--line-2); }
```
Zastąp:
```css
  .cal-anniv-badge {
    font-family: var(--sans); font-weight: 800; font-size: 11px;
    padding: 3px 10px; border-radius: 999px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    letter-spacing: 0.01em;
  }
  .cal-anniv-tier-100 {
    background: var(--cal-tier-100);
    color: var(--cal-tier-text-100);
    box-shadow: inset 0 1px 0 oklch(1 0 0 / 0.35), 0 1px 0 var(--cal-tier-100-edge);
  }
  .cal-anniv-tier-50 {
    background: var(--cal-tier-50);
    color: var(--cal-tier-text-50);
    box-shadow: inset 0 1px 0 oklch(1 0 0 / 0.25), 0 1px 0 var(--cal-tier-50-edge);
  }
  .cal-anniv-tier-25 {
    background: var(--cal-tier-25);
    color: var(--cal-tier-text-25);
    box-shadow: inset 0 1px 0 oklch(1 0 0 / 0.3);
  }
  .cal-anniv-tier-5  {
    background: var(--cal-tier-5);
    color: var(--cal-tier-text-5);
    border: 1px solid var(--line-2);
    font-weight: 700;
  }
```

- [ ] **Step 2: Weryfikacja w przeglądarce**

Tier-100 i tier-50 badges powinny mieć lekki efekt metaliczny (jasna wewnętrzna krawędź u góry, ciemna u dołu). Tier-25 — subtelna góra. Tier-5 — jak poprzednio, z ramką.

- [ ] **Step 3: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Upgrade anniversary tier badges to medal style (inset highlight + edge shadow)"
```

---

## Task 7: Większe miniatury + tygodniowe grupowanie w `MonthSection`

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — CSS `EventRow` + helper `groupEventsByWeek` + `MonthSection` refaktor + `EventRow` refaktor

- [ ] **Step 1: Zaktualizuj CSS `EventRow` — 56 px kwadratowe miniatury + nowa typografia daty**

Znajdź:
```css
  .cal-event-row {
    display: grid;
    grid-template-columns: 64px 22px 1fr auto;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
    transition: background 0.12s ease;
  }
  .cal-event-row:last-child { border-bottom: 0; }
  .cal-event-row:hover { background: var(--paper-3); }
  .cal-event-row:focus { outline: 2px solid var(--warm); outline-offset: -2px; }
  .cal-event-row--today {
    border-left: 3px solid var(--warm);
    padding-left: 9px;
    background: var(--warm-soft);
  }
  .cal-event-day {
    display: flex; flex-direction: column; align-items: flex-start; line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }
  .cal-event-day strong { font-size: 18px; font-family: var(--serif); color: var(--ink); }
  .cal-event-month { font-size: 11px; color: var(--ink-3); }
  .cal-event-kind { display: flex; justify-content: center; font-size: 14px; }
  .cal-kind-birth { color: var(--warm); }
  .cal-kind-death { color: var(--ink-3); }
  .cal-event-text {
    display: flex; align-items: center; gap: 10px; min-width: 0;
    font-family: var(--sans); font-size: 14px; color: var(--ink-2);
  }
  .cal-event-text > .cal-text-body { flex: 1; min-width: 0; }
  .cal-name { font-family: var(--serif); font-weight: 600; color: var(--ink); }
  .cal-thumb {
    flex: 0 0 auto;
    width: 32px; height: 32px;
    border-radius: 50%;
    overflow: hidden;
    border: 1.5px solid var(--line-2);
    background: var(--paper);
  }
  .cal-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .cal-today-item .cal-thumb { width: 28px; height: 28px; }
```
Zastąp:
```css
  .cal-event-row {
    display: grid;
    grid-template-columns: 56px 20px 56px 1fr auto;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
    transition: background 0.12s ease;
  }
  .cal-event-row:last-child { border-bottom: 0; }
  .cal-event-row:hover { background: var(--paper-3); }
  .cal-event-row:focus { outline: 2px solid var(--warm); outline-offset: -2px; }
  .cal-event-row--today {
    border-left: 3px solid var(--warm);
    padding-left: 9px;
    background: var(--warm-soft);
  }
  .cal-event-day {
    display: flex; flex-direction: column; align-items: flex-start; line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }
  .cal-event-day strong { font-size: 22px; font-family: var(--serif); color: var(--ink); }
  .cal-event-month { font-size: 11px; color: var(--ink-3); text-transform: lowercase; }
  .cal-event-kind { display: flex; justify-content: center; font-size: 16px; }
  .cal-kind-birth { color: var(--cal-kind-birth-ink); }
  .cal-kind-death { color: var(--cal-kind-death-ink); }
  .cal-event-text {
    display: flex; align-items: center; gap: 10px; min-width: 0;
    font-family: var(--sans); font-size: 14px; color: var(--ink-2);
  }
  .cal-event-text > .cal-text-body { flex: 1; min-width: 0; }
  .cal-name { font-family: var(--serif); font-weight: 600; color: var(--ink); font-size: 15px; }
  .cal-thumb {
    flex: 0 0 auto;
    width: 56px; height: 56px;
    border-radius: 4px;
    overflow: hidden;
    border: 1.5px solid var(--line-2);
    background: var(--paper-3);
    display: flex; align-items: center; justify-content: center;
  }
  .cal-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .cal-thumb-initial {
    font-family: var(--serif);
    font-size: 20px;
    font-weight: 600;
    color: var(--ink-3);
  }
```

- [ ] **Step 2: Dodaj CSS tygodniowych nagłówków**

Po regule `.cal-thumb-initial` dopisz:
```css
  .cal-week-label {
    padding: 8px 12px 4px;
    font-family: var(--serif);
    font-size: 12px;
    color: var(--ink-3);
    border-bottom: 1px solid var(--line);
  }
  .cal-week-label:first-child { padding-top: 4px; }
```

- [ ] **Step 3: Dodaj helper `groupEventsByWeek` po `pickHeroEvent`**

Znajdź:
```js
const pickHeroEvent = (monthEvents,
```
i poczekaj aż znajdziesz koniec tej funkcji (linię `};`). Wstaw **bezpośrednio po** niej:
```js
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

- [ ] **Step 4: Zaktualizuj `EventRow` — nowy grid z dedykowaną kolumną miniatury + inicjały**

Znajdź istniejący komponent `EventRow` i zastąp go w całości:
```jsx
const EventRow = ({ event, isToday, onSelect }) => {
  const { kind, person, day, yearsAgo, year } = event;
  const tier = anniversaryTier(yearsAgo);
  const isLiving = kind === "birth" && !person.death;
  const fem = person.gender === "F" ? "a" : "";
  const name = displayName(person);
  const photoSrc = PHOTOS[person.id]?.thumb || null;
  const initial = (person.firstName || name || "?")[0].toUpperCase();
  const monthNameDopelniacz = ["stycznia","lutego","marca","kwietnia","maja","czerwca","lipca","sierpnia","września","października","listopada","grudnia"][event.month - 1];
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
      data-cal-day={day}
      onClick={() => onSelect(person.id)}
      onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onSelect(person.id); } }}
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
          <span style={{fontSize:"12px",color:"var(--ink-3)"}}>{desc}</span>
        </span>
      </div>
      {tier && <div className={`cal-anniv-badge cal-anniv-tier-${tier}`}>{yearsAgo} {plurYears(yearsAgo)}</div>}
    </div>
  );
};
```

- [ ] **Step 5: Zaktualizuj `MonthSection` — dodaj tygodniowe grupowanie**

Znajdź istniejący `MonthSection` i zastąp go w całości:
```jsx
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
            {events.length} {events.length === 1 ? "rocznica" : (events.length < 5 ? "rocznice" : "rocznic")} · {monthName} {viewYear}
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

- [ ] **Step 6: Weryfikacja w przeglądarce**

Lista wydarzeń powinna teraz mieć tygodniowe nagłówki (np. „1–7 maja"), 56 px kwadratowe miniatury z inicjałami dla osób bez zdjęcia, ikony urodzin/śmierci w wyraźniejszych kolorach i dwulinijkowy opis (imię + opis zdarzenia).

- [ ] **Step 7: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Redesign EventRow: 56px thumbnails with initials fallback, week grouping, new typography"
```

---

## Task 8: `YearOnlySection` — wyrównanie siatki i softer styling

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — CSS `.cal-year-row` + komponent `YearOnlySection`

- [ ] **Step 1: Usuń override `.cal-year-row` z CSS**

Znajdź i usuń całą regułę:
```css
  .cal-year-row {
    grid-template-columns: 64px 22px 1fr;
  }
```
(Reguła ta nadpisywała grid do 3 kolumn bez badge'a — teraz `YearOnlySection` używa tego samego 5-kolumnowego gridu co `EventRow`, bo tier badge zawsze istnieje.)

- [ ] **Step 2: Dodaj soft-styling dla wierszy roku**

Po usunięciu `.cal-year-row` dopisz:
```css
  .cal-year-row {
    opacity: 0.82;
  }
  .cal-year-row:hover { opacity: 1; background: var(--paper-3); }
  .cal-year-row .cal-event-day strong { font-size: 18px; color: var(--ink-2); }
```

- [ ] **Step 3: Zastąp komponent `YearOnlySection`**

Znajdź istniejący `YearOnlySection` i zastąp w całości:
```jsx
const YearOnlySection = ({ events, viewYear, onSelect }) => {
  if (events.length === 0) return null;
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>Pozostałe rocznice w {viewYear}</h3>
          <div className="sub cal-section-sub">
            {events.length} {events.length === 1 ? "okrągła rocznica" : (events.length < 5 ? "okrągłe rocznice" : "okrągłych rocznic")} — daty z dokładnością do roku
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
          const initial = (person.firstName || name || "?")[0].toUpperCase();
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
              onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onSelect(person.id); } }}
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
                  <span style={{fontSize:"12px",color:"var(--ink-3)"}}>{desc}</span>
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

- [ ] **Step 4: Weryfikacja w przeglądarce**

Sekcja „Pozostałe rocznice" powinna wyglądać jak miesięczna lista, ale lekko wyciszona (opacity 0.82), z rokiem (np. „1976") zamiast numeru dnia, bez kolumny miesiąca. Hover przywraca pełną widoczność.

- [ ] **Step 5: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Rebuild YearOnlySection: aligned grid, softer styling, initials fallback"
```

---

## Task 9: Usuń `TodayCard` i martwe reguły CSS

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — komponent `TodayCard` + wywołanie w `Calendar` + CSS `.cal-today-*`

- [ ] **Step 1: Usuń komponent `TodayCard`**

Znajdź i usuń cały blok:
```js
const TodayCard = ({ events, todayDay, todayMonth, onSelect }) => {
```
...do zamykającego `};` włącznie. (Cały komponent `TodayCard`.)

- [ ] **Step 2: Usuń `todayEvents` i wywołanie `TodayCard` z `Calendar`**

W `Calendar`, znajdź i usuń:
```js
  const todayEvents = useMemo(() => {
    if (!isAtToday) return [];
    return allEvents
      .filter(e => e.precision === "day" && e.month === todayMonth && e.day === todayDay)
      .map(e => ({ ...e, yearsAgo: todayYear - e.year }))
      .sort((a, b) => a.kind === b.kind ? a.year - b.year : (a.kind === "birth" ? -1 : 1));
  }, [allEvents, isAtToday, todayMonth, todayDay, todayYear]);
```
i w `return`:
```jsx
      {todayEvents.length > 0 && (
        <TodayCard events={todayEvents} todayDay={todayDay} todayMonth={todayMonth} onSelect={onSelect}/>
      )}
```

- [ ] **Step 3: Usuń martwe reguły CSS `.cal-today-*`**

Znajdź i usuń blok CSS od `.cal-today-card` do `.cal-today-item .cal-thumb`:
```css
  .cal-today-card {
    background: var(--warm-soft);
    border: 1px solid var(--warm);
    border-radius: 10px;
    padding: 12px 16px;
    display: flex; flex-direction: column; gap: 8px;
  }
  .cal-today-head {
    display: flex; align-items: baseline; gap: 10px;
    font-family: var(--serif);
  }
  .cal-today-label {
    font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em;
    color: var(--warm-ink); font-weight: 700;
  }
  .cal-today-date { font-size: 16px; color: var(--ink); font-variant-numeric: tabular-nums; }
  .cal-today-list { display: flex; flex-direction: column; gap: 6px; }
  .cal-today-item {
    display: flex; align-items: center; gap: 10px;
    background: transparent; border: 0; padding: 4px 0;
    text-align: left; font: inherit; color: var(--ink);
    cursor: pointer;
  }
  .cal-today-item:hover { color: var(--warm-ink); }
```
i:
```css
  .cal-today-item .cal-thumb { width: 28px; height: 28px; }
```

- [ ] **Step 4: Weryfikacja w przeglądarce**

Bieżący miesiąc — brak osobnej karty „Dziś" na górze. Zamiast niej, dzisiejsze wydarzenia są podświetlone w liście miesięcznej ciepłą lewą wstążką. Strona ładuje się bez błędów JS.

- [ ] **Step 5: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Remove TodayCard component and dead .cal-today-* CSS rules"
```

---

## Task 10: `CalendarEmpty` — sugestia kolejnego miesiąca z wydarzeniami

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` — nowy helper + `CalendarEmpty` refaktor

- [ ] **Step 1: Dodaj helper `findNextNonEmptyMonth` po `groupEventsByWeek`**

Znajdź:
```js
const groupEventsByWeek = (events) => {
```
Poczekaj aż znajdziesz koniec tej funkcji. Wstaw **po**:
```js
// Szuka najbliższego miesiąca (do maxAhead miesięcy do przodu) z ≥ 1 wydarzeniem dziennym.
// Zwraca { year, month } lub null.
const findNextNonEmptyMonth = (allEvents, viewYear, viewMonth, maxAhead = 12) => {
  for (let i = 1; i <= maxAhead; i++) {
    let m = viewMonth + i;
    let y = viewYear;
    while (m > 12) { m -= 12; y++; }
    const has = allEvents.some(e => e.precision === "day" && e.month === m);
    if (has) return { year: y, month: m };
  }
  return null;
};

```

- [ ] **Step 2: Zastąp `CalendarEmpty`**

Znajdź istniejący `CalendarEmpty`:
```jsx
const CalendarEmpty = ({ viewMonth, viewYear }) => (
```
Zastąp w całości:
```jsx
const CalendarEmpty = ({ viewMonth, viewYear, allEvents, onMonthChange }) => {
  const suggestion = useMemo(
    () => findNextNonEmptyMonth(allEvents, viewYear, viewMonth),
    [allEvents, viewYear, viewMonth]
  );
  return (
    <div className="panel cal-empty-panel">
      <p className="cal-empty">
        W <strong>{POLISH_MONTHS_NOMINATIVE[viewMonth - 1]} {viewYear}</strong> nie odnotowano żadnej rocznic z dokładnością do dnia ani okrągłej rocznicy rocznej.
      </p>
      {suggestion && (
        <p style={{marginTop:"10px",textAlign:"center"}}>
          <button
            className="toolbar-btn"
            style={{fontSize:"13px"}}
            onClick={() => onMonthChange(suggestion.year, suggestion.month)}
          >
            Spróbuj {POLISH_MONTHS_NOMINATIVE[suggestion.month - 1]} {suggestion.year} →
          </button>
        </p>
      )}
    </div>
  );
};
```

- [ ] **Step 3: Podłącz nowe props w `Calendar`**

Znajdź w `Calendar`:
```jsx
      {monthEvents.length === 0 && yearOnlyEvents.length === 0 && (
        <CalendarEmpty viewMonth={viewMonth} viewYear={viewYear}/>
      )}
```
Zastąp:
```jsx
      {monthEvents.length === 0 && yearOnlyEvents.length === 0 && (
        <CalendarEmpty
          viewMonth={viewMonth}
          viewYear={viewYear}
          allEvents={allEvents}
          onMonthChange={(y, m) => { setViewYear(y); setViewMonth(m); }}
        />
      )}
```

- [ ] **Step 4: Weryfikacja w przeglądarce**

Nawiguj do miesiąca bez wydarzeń. Komunikat pusty + przycisk „Spróbuj czerwiec 2026 →" (lub inny miesiąc). Kliknięcie przenosi do tego miesiąca.

- [ ] **Step 5: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "CalendarEmpty: add next-non-empty-month suggestion link"
```

---

## Task 11: Aktualizacja `CLAUDE.md`

**Files:**
- Modify: `CLAUDE.md` — sekcja „Calendar widget (zakładka „cal")"

- [ ] **Step 1: Zastąp sekcję Calendar widget**

Znajdź nagłówek `## Calendar widget (zakładka „cal")` i zastąp całą sekcję (do następnego `##`) tym tekstem:

```markdown
## Calendar widget (zakładka „cal")

The "Kalendarz" tab is an **editorial almanac** — a month-by-month anniversary browser styled like a family album. It is **purely derived from `individuals[].birth.date` and `individuals[].death.date`** — no separate event store. The data layer is unchanged from the original implementation; only the presentation layer was redesigned.

### Component tree

```
Calendar
├── MonthHeader           // large serif month title + event count sub-line + nav
├── MonthHero?            // conditional: round anniversary (tier ≥ 25) as hero card
├── MonthStrip            // 1..31 day ribbon with kind/tier-coded dots; click scrolls list
├── MonthSection
│   └── WeekGroup × n     // 1-7, 8-14, 15-21, 22-28, 29-31 — empty weeks omitted
│       └── EventRow × n
├── YearOnlySection?      // round year-only anniversaries; softer styling
└── CalendarEmpty?        // with next-non-empty-month suggestion
```

### Key helpers (module-level, near `formatDate`)

- `buildCalendarEvents()` — walks `individuals`, emits `{ kind, precision, personId, person, year, month?, day? }`.
- `isRoundAnniversary(n)` — `n > 0 && n % 5 === 0`.
- `anniversaryTier(n)` — returns `"100"|"50"|"25"|"5"|null` for badge styling. ×100/×125 → tier 100; ×50 → tier 50; ×25 → tier 25; ×5 → tier 5.
- `pickHeroEvent(monthEvents, isAtToday, todayDay)` — returns best tier ≥ 25 event for `MonthHero`, or `null`. Priority: today > nearest future > highest tier.
- `groupEventsByWeek(events)` — returns `[{ label, events }]` for 1-7, 8-14, 15-21, 22-28, 29-31; empty buckets omitted.
- `findNextNonEmptyMonth(allEvents, y, m, maxAhead=12)` — used by `CalendarEmpty` suggestion.

### MonthHero trigger

Only appears when a day-precise event in the viewed month has `anniversaryTier ≥ 25` (i.e. tier "100", "50", or "25"). Today events take priority; otherwise nearest upcoming day; otherwise highest tier in month. Eyebrow: *„Dziś mija"* (today) or *„W tym miesiącu mija"* (other). Most months will NOT show a hero — this is intentional.

### MonthStrip

- Renders 1..N days (`new Date(y, m, 0).getDate()`).
- Dots: warm (`--cal-kind-birth-ink`) = birth; neutral-warm (`--cal-kind-death-ink`) = death. Dot size scales with tier (4px→6px→7px→8px + outline for tier-100).
- Today column: warm accent highlight + bold numeral.
- Click on a day with events: `element.scrollIntoView({ behavior:"smooth" })` + `.cal-event-row--flash` animation on the first matching `data-cal-day` row.

### EventRow grid

`grid-template-columns: 56px 20px 56px 1fr auto` — date | kind-icon | thumbnail | text | badge.
- 56×56 px square thumbnail (`aspect-ratio:1/1`, `object-fit:cover`, `border-radius:4px`). Fallback: serif initial letter.
- `data-cal-day={day}` attribute enables MonthStrip click targeting.

### Tier badge styling

`.cal-anniv-tier-100` and `.cal-anniv-tier-50` use `box-shadow` for a medal effect (inset highlight top + edge shadow bottom). Tokens: `--cal-tier-100-edge`, `--cal-tier-50-edge`.

### CSS tokens

New tokens in `:root` (OKLCH + hex fallback in `@supports not`):
`--cal-hero-bg`, `--cal-hero-border`, `--cal-tier-100-edge`, `--cal-tier-50-edge`,
`--cal-strip-today`, `--cal-strip-grid`, `--cal-kind-birth-ink`, `--cal-kind-death-ink`.

### `POLISH_MONTHS_NOMINATIVE`

Separate from the genitive forms in `formatDate`. Toolbar reads „maj 2026" (nominative); event descriptions read „20 maja" (genitive).

### Adding new event types

Extend `buildCalendarEvents` — the rest of the pipeline (strip, hero, groups) picks up new events automatically.
```

- [ ] **Step 2: Weryfikacja**

```bash
grep -c "MonthHero\|MonthStrip\|groupEventsByWeek" CLAUDE.md
```
Powinno zwrócić ≥ 3.

- [ ] **Step 3: Commit**

```bash
git add CLAUDE.md
git commit -m "Update CLAUDE.md: document redesigned Calendar almanac architecture"
```

---

## Weryfikacja końcowa

Po ukończeniu wszystkich zadań, sprawdź zakładkę Kalendarz:

- [ ] Bieżący miesiąc (maj 2026): duży nagłówek „Maj 2026" z licznikiem wydarzeń, nawigacja po prawej.
- [ ] Październik 2024 (50. rocznica śmierci Eugeniusza Stalko): karta-bohater z inicjałem, nagłówkiem serif, tier-50 medal-badge.
- [ ] Pasek dni z kolorowymi kropkami; kliknięcie dnia z wydarzeniem scrolluje i miga wiersz.
- [ ] Lista z nagłówkami tygodniowymi (np. „15–21 maja"), 56 px miniatury z inicjałami.
- [ ] Sekcja „Pozostałe rocznice" wyciszona, z rokiem zamiast dnia.
- [ ] Miesiąc bez wydarzeń → komunikat + „Spróbuj {miesiąc} →".
- [ ] Strzałki ← → nadal zmieniają miesiąc (listener nienaruszony).
- [ ] Brak błędów w DevTools Console.
