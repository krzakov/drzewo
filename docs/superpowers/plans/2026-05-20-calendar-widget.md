# Calendar Widget Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dodać zakładkę „Kalendarz" prezentującą rocznice urodzin i śmierci (dzienne dla wybranego miesiąca + okrągłe roczne dla wybranego roku) z kartą „Dziś", nawigatorem miesięcy i skrótem klawiszowym ←/→.

**Architecture:** Pojedyncza zakładka `cal` w istniejącym przełączniku `App.tabs`. Komponent `Calendar` posiada własny stan miesiąca/roku, własną funkcję `buildCalendarEvents()` analogiczną do `buildTimeline()`, oraz dwie sekcje: `MonthSection` (filtrowane do `precision: "day"` + wybranego miesiąca) i `YearOnlySection` (filtrowane do `precision: "year"` + okrągłych rocznic dla wybranego roku). Klik wiersza wywołuje `onSelect(personId)` — to samo API co inne zakładki, otwiera prawą sheetę z `PersonDetail`.

**Tech Stack:** React 18 (CDN), JSX kompilowany w przeglądarce przez `@babel/standalone`, OKLCH + hex fallback dla kolorów, brak build-stepu, brak test runnera.

**Spec:** `docs/superpowers/specs/2026-05-20-events-widget-design.md`

**Target file:** `Drzewo_rodzinne_STALKA_v5.html` (4335 linii — wszystkie edycje w tym jednym pliku, plus `CLAUDE.md`).

**Weryfikacja:** Repo nie ma test runnera. Każde zadanie kończy się **manualną weryfikacją w przeglądarce**: otwórz plik (`open Drzewo_rodzinne_STALKA_v5.html` lub `python3 -m http.server 8000`), zaobserwuj konkretne efekty wymienione w kroku. Jeśli widzisz biały ekran lub aplikacja nie ładuje się poza loading-splashem, **otwórz DevTools → Console** — Babel pokaże błąd składni z numerem linii.

---

## Mapa edytowanych zakresów w `Drzewo_rodzinne_STALKA_v5.html`

| Zakres | Co dodajemy |
|---|---|
| `<style>` block (lines ~10–1078) | Klasy: `.cal-toolbar`, `.cal-today-card`, `.cal-event-row`, `.cal-event-row--today`, `.cal-event-day`, `.cal-event-kind`, `.cal-anniv-badge`, `.cal-anniv-tier-{100,50,25,5}`, `.cal-empty`, `.cal-year-row`, `.cal-section-sub`. Każdy nowy kolor: OKLCH + hex fallback w bloku `@supports`. |
| Ikona okolice line ~1544 (po `IconCamera`) | `IconCalendar` |
| Helpery dat — okolice line ~3358 (`formatDate`) | `POLISH_MONTHS_NOMINATIVE`, `buildCalendarEvents`, `isRoundAnniversary`, `anniversaryTier` |
| Komponent — okolice line ~3486 (między `Timeline` a `Gallery`) | `Calendar` + prywatne `CalendarToolbar`, `TodayCard`, `MonthSection`, `EventRow`, `YearOnlySection`, `CalendarEmpty` (wszystko w jednym bloku `const Calendar = …`) |
| `App.tabs` (line ~4161) | wpis `{ id: "cal", label: "Kalendarz", icon: IconCalendar }` |
| `App` `<main>` (line ~4226) | `{tab === "cal" && <Calendar onSelect={goTo}/>}` |

**Uwaga o numerach linii:** są przybliżone — przed każdą edycją grep'uj wzorzec wymieniony w kroku, nie polegaj na bezwzględnym numerze linii. Edycje wcześniejszych kroków przesuwają numery.

---

## Task 1: Helpery danych — predykaty rocznic, `POLISH_MONTHS_NOMINATIVE`, `buildCalendarEvents`

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (okolice line ~3358 — tuż po `formatDate`)

- [ ] **Step 1: Znajdź miejsce wstawienia**

Run: `grep -n "^const formatDate\|^const buildTimeline" Drzewo_rodzinne_STALKA_v5.html`

Powinno pokazać dwie linie. Wstawiamy **po** `formatDate` (kończy się `};` ok. linii 3364), **przed** następnym blokiem komentarza (`/* ==== BROWSE` ok. linii 3366).

- [ ] **Step 2: Wstaw helpery**

Znajdź dokładny tekst kończący `formatDate`:

```js
const formatDate = (d) => {
  // d is e.g. 1924-10-27 or 1924
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const months = ["stycznia","lutego","marca","kwietnia","maja","czerwca","lipca","sierpnia","września","października","listopada","grudnia"];
  return `${parseInt(m[3],10)} ${months[parseInt(m[2],10)-1]}`;
};
```

i zastąp go tym (zachowujemy `formatDate`, dodajemy poniżej):

```js
const formatDate = (d) => {
  // d is e.g. 1924-10-27 or 1924
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const months = ["stycznia","lutego","marca","kwietnia","maja","czerwca","lipca","sierpnia","września","października","listopada","grudnia"];
  return `${parseInt(m[3],10)} ${months[parseInt(m[2],10)-1]}`;
};

const POLISH_MONTHS_NOMINATIVE = [
  "styczeń","luty","marzec","kwiecień","maj","czerwiec",
  "lipiec","sierpień","wrzesień","październik","listopad","grudzień"
];

/* ====================================================================
   CALENDAR helpers — używane przez komponent Calendar (zakładka „cal")
   ==================================================================== */

// Filtr: czy n-letnia rocznica trafia do YearOnlySection (sekcja roczna).
const isRoundAnniversary = (n) => n > 0 && n % 5 === 0;

// Klasyfikacja tieru badge'a okrągłej rocznicy. null = nie pokazuj badge'a.
// Tier 100: 100, 125, 150, 175 (kolejne ×25 i ×100), oraz każda ×125.
// Tier 50:  50, 250, 350 ... (×50 ale nie ×100/×125).
// Tier 25:  25, 75, 175 (już złapane wyżej, więc tu praktycznie 25/75).
// Tier 5:   5, 10, 15, 20, 30, 35, 40, 45, 55, ...
const anniversaryTier = (n) => {
  if (n <= 0) return null;
  if (n % 100 === 0 || n % 125 === 0) return "100";
  if (n % 50 === 0)  return "50";
  if (n % 25 === 0)  return "25";
  if (n % 5 === 0)   return "5";
  return null;
};

// Zbuduj listę wydarzeń kalendarzowych. Precision "day" = mamy YYYY-MM-DD,
// precision "year" = mamy tylko YYYY. Każde wydarzenie ma kind: birth | death.
const buildCalendarEvents = () => {
  const out = [];
  Object.values(individuals).forEach(p => {
    const push = (kind, dateStr) => {
      if (!dateStr) return;
      const full = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (full) {
        out.push({
          kind, personId: p.id, person: p, precision: "day",
          year:  parseInt(full[1], 10),
          month: parseInt(full[2], 10),
          day:   parseInt(full[3], 10),
          fullDate: dateStr,
        });
        return;
      }
      const yearOnly = dateStr.match(/^(\d{4})$/);
      if (yearOnly) {
        out.push({
          kind, personId: p.id, person: p, precision: "year",
          year: parseInt(yearOnly[1], 10),
          month: null, day: null, fullDate: null,
        });
      }
    };
    push("birth", p.birth?.date);
    push("death", p.death?.date);
  });
  return out;
};
```

- [ ] **Step 3: Weryfikacja składni**

Otwórz `Drzewo_rodzinne_STALKA_v5.html` w przeglądarce. Otwórz DevTools Console **przed** załadowaniem strony (lub odśwież z otwartym).

Oczekiwane: aplikacja ładuje się jak wcześniej (drzewo widoczne). Konsola nie pokazuje błędu Babel/syntax.

W konsoli wpisz:

```js
buildCalendarEvents().length
```

Oczekiwane: liczba między 280 a 340 (278 osób, każda 1–2 wydarzenia: urodzenie + opcjonalnie śmierć; wyłączamy puste).

W konsoli:

```js
buildCalendarEvents().filter(e => e.precision === "day").length
```

Oczekiwane: **36** (29 dni urodzeń + 7 dni śmierci wg analizy specu).

```js
buildCalendarEvents().filter(e => e.precision === "year").length
```

Oczekiwane: **249** (221 + 28).

```js
[isRoundAnniversary(5), isRoundAnniversary(4), isRoundAnniversary(0), anniversaryTier(100), anniversaryTier(125), anniversaryTier(75), anniversaryTier(10)]
```

Oczekiwane: `[true, false, false, "100", "100", "25", "5"]`.

Jeśli którykolwiek wynik nie zgadza się — zatrzymaj się i sprawdź, **nie** przechodź dalej.

- [ ] **Step 4: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add calendar data helpers (buildCalendarEvents, anniversary predicates)"
```

---

## Task 2: Ikona `IconCalendar`

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (okolice line ~1544 — po `IconCamera`)

- [ ] **Step 1: Znajdź miejsce**

Run: `grep -n "^const IconCamera" Drzewo_rodzinne_STALKA_v5.html`

Wstawiamy nową linię **bezpośrednio po** tej.

- [ ] **Step 2: Wstaw ikonę**

Znajdź:

```js
const IconCamera = (p) => <Ic {...p} d={<><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></>} />;
```

i zamień na:

```js
const IconCamera = (p) => <Ic {...p} d={<><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></>} />;
const IconCalendar = (p) => <Ic {...p} d={<><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>} />;
```

- [ ] **Step 3: Weryfikacja**

Odśwież w przeglądarce. Aplikacja ładuje się bez błędu. Ikona nie jest jeszcze widoczna (dodamy do tabów w następnym tasku).

W konsoli:

```js
React.isValidElement(<IconCalendar size={13}/>)
```

→ powinno zwrócić `true`. (Konsola musi mieć JSX → wpisz: `React.createElement(IconCalendar, {size: 13})` jeśli surowy `<...>` nie działa.)

Albo prościej: jeśli nie ma błędu Babel na konsoli, krok jest OK.

- [ ] **Step 4: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add IconCalendar inline SVG"
```

---

## Task 3: Pusty komponent `Calendar` + wpięcie do `App.tabs`

Cel: zakładka „Kalendarz" pojawia się w nagłówku, klik pokazuje placeholder. Bez logiki — sam szkielet.

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (insert ~line 3486 przed `Gallery`; zmiana `tabs` ~line 4161; zmiana `<main>` ~line 4226)

- [ ] **Step 1: Wstaw szkielet komponentu**

Run: `grep -n "^const Gallery = " Drzewo_rodzinne_STALKA_v5.html`

Wstaw **bezpośrednio przed** tą linią (między `Timeline`'s closing bracket a komentarzem `/* === GALLERY ===`):

Znajdź:

```js
/* ====================================================================
   GALLERY
   ==================================================================== */
const Gallery = ({ onSelect }) => {
```

i zamień na:

```js
/* ====================================================================
   CALENDAR — zakładka „cal", widok rocznic z dokładnością do dnia
   oraz okrągłych rocznic rocznych (tylko-rok).
   ==================================================================== */
const Calendar = ({ onSelect }) => {
  const now = useMemo(() => new Date(), []);
  const todayYear  = now.getFullYear();
  const todayMonth = now.getMonth() + 1; // 1..12
  const todayDay   = now.getDate();

  const [viewYear, setViewYear]   = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth);

  const goPrev = () => {
    if (viewMonth === 1) { setViewMonth(12); setViewYear(viewYear - 1); }
    else { setViewMonth(viewMonth - 1); }
  };
  const goNext = () => {
    if (viewMonth === 12) { setViewMonth(1); setViewYear(viewYear + 1); }
    else { setViewMonth(viewMonth + 1); }
  };
  const goToday = () => { setViewMonth(todayMonth); setViewYear(todayYear); };
  const isAtToday = viewYear === todayYear && viewMonth === todayMonth;

  return (
    <div className="cal-root">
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
        <div className="cal-empty">
          (lista wydarzeń pojawi się tu w następnym kroku)
        </div>
      </div>
    </div>
  );
};

/* ====================================================================
   GALLERY
   ==================================================================== */
const Gallery = ({ onSelect }) => {
```

- [ ] **Step 2: Dodaj tab do `tabs`**

Run: `grep -n "id: \"gallery\"\|id: \"tl\"" Drzewo_rodzinne_STALKA_v5.html`

Znajdź:

```js
    { id: "gallery", label: "Galeria",    icon: IconCamera, count: galleryCount },
    { id: "tl",      label: "Oś czasu",   icon: IconClock },
```

i zamień na:

```js
    { id: "gallery", label: "Galeria",    icon: IconCamera, count: galleryCount },
    { id: "cal",     label: "Kalendarz",  icon: IconCalendar },
    { id: "tl",      label: "Oś czasu",   icon: IconClock },
```

- [ ] **Step 3: Dodaj render-branch w `<main>`**

Run: `grep -n "tab === \"gallery\"\|tab === \"tl\"" Drzewo_rodzinne_STALKA_v5.html`

Znajdź:

```js
        {tab === "gallery" && (
          <Gallery onSelect={goTo}/>
        )}

        {tab === "tl" && (
          <Timeline onSelect={goTo} filter={tlFilter} setFilter={setTlFilter}/>
        )}
```

i zamień na:

```js
        {tab === "gallery" && (
          <Gallery onSelect={goTo}/>
        )}

        {tab === "cal" && (
          <Calendar onSelect={goTo}/>
        )}

        {tab === "tl" && (
          <Timeline onSelect={goTo} filter={tlFilter} setFilter={setTlFilter}/>
        )}
```

- [ ] **Step 4: Weryfikacja**

Odśwież przeglądarkę. W nagłówku widzisz **sześć** zakładek: Drzewo, Osoby, Galeria, **Kalendarz**, Oś czasu, Statystyki. Kliknij „Kalendarz".

Oczekiwane: pojawia się panel z toolbarem zawierającym `◀ maj 2026 ▶` (lub aktualny miesiąc i rok) i przycisk „Dziś" wyszarzony. Pod toolbarem szary placeholder „(lista wydarzeń pojawi się tu w następnym kroku)".

Kliknij `◀`: tytuł zmienia się na `kwiecień 2026`, przycisk „Dziś" się aktywuje. Kliknij `Dziś`: wraca do bieżącego miesiąca. Kliknij `◀` 5 razy z grudnia: rok się zmienia.

- [ ] **Step 5: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add Calendar tab skeleton with month navigator"
```

---

## Task 4: `MonthSection` — lista rocznic z datą dzienną

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (komponent `Calendar`)

- [ ] **Step 1: Dodaj komponenty `MonthSection` i `EventRow` oraz logikę filtra**

Run: `grep -n "^const Calendar = " Drzewo_rodzinne_STALKA_v5.html`

W komponencie `Calendar` rozszerz return tak, żeby renderować listę. Znajdź:

```js
  const isAtToday = viewYear === todayYear && viewMonth === todayMonth;

  return (
```

i zamień na:

```js
  const isAtToday = viewYear === todayYear && viewMonth === todayMonth;

  const allEvents = useMemo(buildCalendarEvents, []);
  const monthEvents = useMemo(() => {
    return allEvents
      .filter(e => e.precision === "day" && e.month === viewMonth)
      .map(e => ({ ...e, yearsAgo: viewYear - e.year }))
      .sort((a, b) => {
        if (a.day !== b.day) return a.day - b.day;
        // Tie-breaker: birth przed death, potem rok ASC
        if (a.kind !== b.kind) return a.kind === "birth" ? -1 : 1;
        return a.year - b.year;
      });
  }, [allEvents, viewMonth, viewYear]);

  return (
```

Następnie w JSX zastąp placeholder. Znajdź:

```js
        <div className="cal-empty">
          (lista wydarzeń pojawi się tu w następnym kroku)
        </div>
      </div>
    </div>
  );
};
```

i zamień na:

```js
      </div>

      <MonthSection
        events={monthEvents}
        viewMonth={viewMonth}
        viewYear={viewYear}
        todayDay={isAtToday ? todayDay : null}
        onSelect={onSelect}
      />
    </div>
  );
};

const MonthSection = ({ events, viewMonth, viewYear, todayDay, onSelect }) => {
  if (events.length === 0) {
    return (
      <div className="panel">
        <div className="panel-head">
          <div>
            <h3>W tym miesiącu</h3>
            <div className="sub cal-section-sub">
              Brak rocznic z dokładnością do dnia w {POLISH_MONTHS_NOMINATIVE[viewMonth - 1]} {viewYear}.
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>W tym miesiącu</h3>
          <div className="sub cal-section-sub">
            {events.length} {events.length === 1 ? "rocznica" : (events.length < 5 ? "rocznice" : "rocznic")} w {POLISH_MONTHS_NOMINATIVE[viewMonth - 1]} {viewYear}
          </div>
        </div>
      </div>
      <div className="cal-list">
        {events.map((e, i) => (
          <EventRow key={`${e.personId}-${e.kind}-${i}`} event={e} isToday={e.day === todayDay} onSelect={onSelect}/>
        ))}
      </div>
    </div>
  );
};

const EventRow = ({ event, isToday, onSelect }) => {
  const { kind, person, day, yearsAgo, year } = event;
  const tier = anniversaryTier(yearsAgo);
  const isLiving = kind === "birth" && !person.death;
  const fem = person.gender === "F" ? "a" : "";
  const name = displayName(person);
  const monthNameDopelniacz = ["stycznia","lutego","marca","kwietnia","maja","czerwca","lipca","sierpnia","września","października","listopada","grudnia"][event.month - 1];

  let text;
  if (kind === "birth" && isLiving) {
    text = <><strong className="cal-name">{name}</strong> kończy {yearsAgo} {plurYears(yearsAgo)}</>;
  } else if (kind === "birth") {
    const deathYear = person.death ? yearNum(person.death.date) : null;
    const life = deathYear ? `${year}–${deathYear}` : `${year}`;
    text = <><strong className="cal-name">{name}</strong> — {yearsAgo}. rocznica urodzin ({life})</>;
  } else { // death
    text = <><strong className="cal-name">{name}</strong> — {yearsAgo}. rocznica śmierci (zm. {year})</>;
  }

  return (
    <div
      className={`cal-event-row ${isToday ? "cal-event-row--today" : ""}`}
      role="button"
      tabIndex={0}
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
      <div className="cal-event-text">{text}</div>
      {tier && <div className={`cal-anniv-badge cal-anniv-tier-${tier}`}>{yearsAgo} {plurYears(yearsAgo)}</div>}
    </div>
  );
};
```

- [ ] **Step 2: Weryfikacja danych**

Odśwież przeglądarkę, otwórz „Kalendarz". Sekcja „W tym miesiącu" pokazuje listę. Jeśli bieżący miesiąc to **maj** (data zadania 2026-05-20), oczekiwane wpisy zawierają co najmniej:

- **20 maja** — Anna Stalka — 124. rocznica urodzin (1902–1984), z badge **124 lata** w tierze `100` (124 ≡ ? — 124%5=4, więc **brak badge'a**; sprawdź!)

⚠ **Korekta**: 124 nie jest okrągłą (124 % 5 = 4). Anna ma 124 lata w 2026 → badge `null`. Ale w 1902 + 100 = 2002 byłaby okrągła w 2002. Sprawdź w 2002:
W konsoli: `anniversaryTier(124)` → `null`. OK, badge'a NIE ma. To poprawne — pokazujemy wydarzenie bez badge'a.

Sprawdź **30 maja**: Anna Stalka — 42. rocznica śmierci (zm. 1984). 2026-1984=42. `anniversaryTier(42)` → null. Też bez badge'a.

Najedź na pierwszy wiersz: tło lekko się zmienia (`:hover`). Kliknij: otwiera się prawa sheet'a z Anną Stalka — `PersonDetail`. Zamknij Esc.

Przejdź ◀ ◀ … do miesiąca z **okrągłą rocznicą**. Sprawdź konkretnie: kliknij ◀ aż dotrzesz do **października 2024**, sprawdź czy są wydarzenia w danym miesiącu i czy ktoś ma okrągłą rocznicę. Można też w konsoli zobaczyć:

```js
buildCalendarEvents()
  .filter(e => e.precision === "day")
  .map(e => ({ name: displayName(e.person), month: e.month, day: e.day, kind: e.kind, year: e.year }))
```

Wybierz miesiąc, w którym widać okrągłą rocznicę (np. szukaj eventu z rokiem ×5 odejmując od 2026). Otwórz go w UI, oczekuj **złotego/żółtego pill'a** po prawej (style w następnym tasku — na razie tylko klasa).

- [ ] **Step 3: Weryfikacja accessibility**

Tab'em sfokusuj pierwszy wiersz (focus widoczny dzięki domyślnemu outline). Enter → otwiera person card. OK.

- [ ] **Step 4: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add MonthSection with EventRow for day-precision anniversaries"
```

---

## Task 5: `YearOnlySection` — okrągłe rocznice roczne

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (komponent `Calendar`)

- [ ] **Step 1: Dodaj logikę filtra i komponent**

W `Calendar`, znajdź:

```js
  const monthEvents = useMemo(() => {
    return allEvents
      .filter(e => e.precision === "day" && e.month === viewMonth)
      .map(e => ({ ...e, yearsAgo: viewYear - e.year }))
      .sort((a, b) => {
        if (a.day !== b.day) return a.day - b.day;
        // Tie-breaker: birth przed death, potem rok ASC
        if (a.kind !== b.kind) return a.kind === "birth" ? -1 : 1;
        return a.year - b.year;
      });
  }, [allEvents, viewMonth, viewYear]);
```

i zamień na (dodajemy yearOnly):

```js
  const monthEvents = useMemo(() => {
    return allEvents
      .filter(e => e.precision === "day" && e.month === viewMonth)
      .map(e => ({ ...e, yearsAgo: viewYear - e.year }))
      .sort((a, b) => {
        if (a.day !== b.day) return a.day - b.day;
        // Tie-breaker: birth przed death, potem rok ASC
        if (a.kind !== b.kind) return a.kind === "birth" ? -1 : 1;
        return a.year - b.year;
      });
  }, [allEvents, viewMonth, viewYear]);

  const yearOnlyEvents = useMemo(() => {
    return allEvents
      .filter(e => e.precision === "year" && isRoundAnniversary(viewYear - e.year))
      .map(e => ({ ...e, yearsAgo: viewYear - e.year }))
      .sort((a, b) => {
        if (a.yearsAgo !== b.yearsAgo) return b.yearsAgo - a.yearsAgo; // największe rocznice najpierw
        const an = displayName(a.person) || "";
        const bn = displayName(b.person) || "";
        return an.localeCompare(bn, "pl");
      });
  }, [allEvents, viewYear]);
```

Następnie znajdź:

```js
      <MonthSection
        events={monthEvents}
        viewMonth={viewMonth}
        viewYear={viewYear}
        todayDay={isAtToday ? todayDay : null}
        onSelect={onSelect}
      />
    </div>
  );
};
```

i zamień na:

```js
      <MonthSection
        events={monthEvents}
        viewMonth={viewMonth}
        viewYear={viewYear}
        todayDay={isAtToday ? todayDay : null}
        onSelect={onSelect}
      />

      <YearOnlySection events={yearOnlyEvents} viewYear={viewYear} onSelect={onSelect}/>
    </div>
  );
};
```

Dodaj komponent `YearOnlySection` **bezpośrednio po** `EventRow`:

Znajdź:

```js
      {tier && <div className={`cal-anniv-badge cal-anniv-tier-${tier}`}>{yearsAgo} {plurYears(yearsAgo)}</div>}
    </div>
  );
};
```

i zamień na:

```js
      {tier && <div className={`cal-anniv-badge cal-anniv-tier-${tier}`}>{yearsAgo} {plurYears(yearsAgo)}</div>}
    </div>
  );
};

const YearOnlySection = ({ events, viewYear, onSelect }) => {
  if (events.length === 0) return null;
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>W tym roku — okrągłe rocznice</h3>
          <div className="sub cal-section-sub">
            {events.length} {events.length === 1 ? "okrągła rocznica" : (events.length < 5 ? "okrągłe rocznice" : "okrągłych rocznic")} w {viewYear} (daty bez dokładności do dnia)
          </div>
        </div>
      </div>
      <div className="cal-list">
        {events.map((e, i) => {
          const { kind, person, year, yearsAgo } = e;
          const tier = anniversaryTier(yearsAgo);
          const isLiving = kind === "birth" && !person.death;
          const name = displayName(person);
          let text;
          if (kind === "birth" && isLiving) {
            text = <><strong className="cal-name">{name}</strong> — {yearsAgo}. rocznica urodzin (ur. {year})</>;
          } else if (kind === "birth") {
            const deathYear = person.death ? yearNum(person.death.date) : null;
            text = <><strong className="cal-name">{name}</strong> — {yearsAgo}. rocznica urodzin ({year}{deathYear ? `, zm. ${deathYear}` : ""})</>;
          } else {
            const birthYear = person.birth ? yearNum(person.birth.date) : null;
            text = <><strong className="cal-name">{name}</strong> — {yearsAgo}. rocznica śmierci ({birthYear ? `${birthYear}–${year}` : `zm. ${year}`})</>;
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
              <div className={`cal-anniv-badge cal-anniv-tier-${tier}`}>{yearsAgo} {plurYears(yearsAgo)}</div>
              <div className="cal-event-kind" aria-hidden="true">
                {kind === "birth" ? <span className="cal-kind-birth">★</span> : <span className="cal-kind-death">✦</span>}
              </div>
              <div className="cal-event-text">{text}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Weryfikacja**

Odśwież, otwórz „Kalendarz" (maj 2026). Pod sekcją „W tym miesiącu" powinna pojawić się sekcja „W tym roku — okrągłe rocznice". Spodziewane (próbka):

- Janina Kotynia (zm. 2021) — 5. rocznica śmierci
- Helena Roganowska (ur. 1932) — `94 lata` to **NIE** okrągła (94%5=4), więc nie powinna się pojawić
- Maria (ur. 1936? — sprawdź) — 90. rocznica urodzin, jeśli istnieje

Sprawdź w konsoli ile pozycji:

```js
buildCalendarEvents()
  .filter(e => e.precision === "year" && isRoundAnniversary(2026 - e.year))
  .length
```

Oczekiwane: ok. 25–35.

Przejdź do 2027 (←×12 od stycznia → grudzień 2025; lub po prostu ↑rok). Lista się przelicza. Klik wiersza → otwiera person card.

- [ ] **Step 3: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add YearOnlySection for round-number anniversaries"
```

---

## Task 6: `TodayCard` — wyróżnienie wydarzeń na dziś

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (komponent `Calendar`)

- [ ] **Step 1: Dodaj logikę i komponent**

W `Calendar`, znajdź:

```js
  const yearOnlyEvents = useMemo(() => {
```

i wstaw **przed** nią:

```js
  const todayEvents = useMemo(() => {
    if (!isAtToday) return [];
    return allEvents
      .filter(e => e.precision === "day" && e.month === todayMonth && e.day === todayDay)
      .map(e => ({ ...e, yearsAgo: todayYear - e.year }))
      .sort((a, b) => a.kind === b.kind ? a.year - b.year : (a.kind === "birth" ? -1 : 1));
  }, [allEvents, isAtToday, todayMonth, todayDay, todayYear]);

```

Następnie w JSX, znajdź:

```js
      <MonthSection
        events={monthEvents}
        viewMonth={viewMonth}
        viewYear={viewYear}
        todayDay={isAtToday ? todayDay : null}
        onSelect={onSelect}
      />
```

i zamień na:

```js
      {todayEvents.length > 0 && (
        <TodayCard events={todayEvents} todayDay={todayDay} todayMonth={todayMonth} onSelect={onSelect}/>
      )}

      <MonthSection
        events={monthEvents}
        viewMonth={viewMonth}
        viewYear={viewYear}
        todayDay={isAtToday ? todayDay : null}
        onSelect={onSelect}
      />
```

Dodaj komponent `TodayCard` **bezpośrednio przed** `MonthSection`. Znajdź:

```js
const MonthSection = ({ events, viewMonth, viewYear, todayDay, onSelect }) => {
```

i wstaw przed nią:

```js
const TodayCard = ({ events, todayDay, todayMonth, onSelect }) => {
  const monthName = ["stycznia","lutego","marca","kwietnia","maja","czerwca","lipca","sierpnia","września","października","listopada","grudnia"][todayMonth - 1];
  return (
    <div className="cal-today-card">
      <div className="cal-today-head">
        <span className="cal-today-label">Dziś</span>
        <span className="cal-today-date">{todayDay} {monthName}</span>
      </div>
      <div className="cal-today-list">
        {events.map((e, i) => {
          const { kind, person, year, yearsAgo } = e;
          const isLiving = kind === "birth" && !person.death;
          const fem = person.gender === "F" ? "a" : "";
          const name = displayName(person);
          let text;
          if (kind === "birth" && isLiving) {
            text = <><strong className="cal-name">{name}</strong> kończy {yearsAgo} {plurYears(yearsAgo)}</>;
          } else if (kind === "birth") {
            text = <><strong className="cal-name">{name}</strong> obchodził{fem}by {yearsAgo}. urodziny (ur. {year}{person.death ? `, zm. ${yearNum(person.death.date)}` : ""})</>;
          } else {
            text = <>{yearsAgo}. rocznica śmierci <strong className="cal-name">{name}</strong> (zm. {year})</>;
          }
          return (
            <button
              key={`${e.personId}-${e.kind}-${i}`}
              className="cal-today-item"
              onClick={() => onSelect(person.id)}
              type="button"
            >
              <span className="cal-event-kind" aria-hidden="true">
                {kind === "birth" ? <span className="cal-kind-birth">★</span> : <span className="cal-kind-death">✦</span>}
              </span>
              <span>{text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Weryfikacja**

Data systemowa to 2026-05-20. Anna Stalka (`I002`) ma `birth.date: "1902-05-20"`. Zatem **dziś** w UI:

Otwórz „Kalendarz". Nad „W tym miesiącu" pojawia się karta **„Dziś"** z napisem `20 maja` i listą zawierającą **Annę Stalka — obchodziłaby 124. urodziny (ur. 1902, zm. 1984)**.

Klik → otwiera Annę.

Przejdź do innego miesiąca (◀): karta „Dziś" znika. Wróć do „Dziś" przyciskiem: karta wraca.

Jeśli systemowa data ≠ 2026-05-20, sprawdź ręcznie czy karta pojawia się gdy `viewYear/viewMonth` = current i istnieje wydarzenie z `month/day` = today's MM-DD. W konsoli:

```js
const now = new Date();
buildCalendarEvents().filter(e => e.precision === "day" && e.month === now.getMonth()+1 && e.day === now.getDate())
```

Jeśli pusta — karta nie powinna się pokazywać; przewiń datę systemową lub testuj na innym dniu.

- [ ] **Step 3: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add TodayCard for events matching today's date"
```

---

## Task 7: Stany puste — `CalendarEmpty`

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (komponent `Calendar`)

- [ ] **Step 1: Dodaj `CalendarEmpty` i wpięcie**

W `Calendar`, znajdź:

```js
      <YearOnlySection events={yearOnlyEvents} viewYear={viewYear} onSelect={onSelect}/>
    </div>
  );
};
```

i zamień na:

```js
      <YearOnlySection events={yearOnlyEvents} viewYear={viewYear} onSelect={onSelect}/>

      {monthEvents.length === 0 && yearOnlyEvents.length === 0 && (
        <CalendarEmpty viewMonth={viewMonth} viewYear={viewYear}/>
      )}
    </div>
  );
};
```

Dodaj komponent **przed** `TodayCard`:

```js
const CalendarEmpty = ({ viewMonth, viewYear }) => (
  <div className="panel cal-empty-panel">
    <p className="cal-empty">
      W <strong>{POLISH_MONTHS_NOMINATIVE[viewMonth - 1]} {viewYear}</strong> nie odnotowano żadnej rocznicy z dokładnością do dnia ani okrągłej rocznicy rocznej. Spróbuj innego miesiąca lub roku.
    </p>
  </div>
);

```

(wstaw **przed** `const TodayCard = ...`).

- [ ] **Step 2: Weryfikacja**

Nawiguj ← do miesiąca, w którym oczekujemy **żadnego** wydarzenia dziennego ani rocznego. Np. **luty 2027**: brak dat dziennych w lutym (sprawdź w konsoli) i brak okrągłych rocznic w 2027.

W konsoli:

```js
const y = 2027, m = 2;
buildCalendarEvents().filter(e => e.precision === "day" && e.month === m).length
buildCalendarEvents().filter(e => e.precision === "year" && isRoundAnniversary(y - e.year)).length
```

Jeśli oba zwracają wartości > 0, wybierz inny miesiąc/rok, gdzie obie sumy są 0. Wpisz go w UI i sprawdź, że pojawia się komunikat „W lutym 2027 nie odnotowano żadnej rocznicy…".

- [ ] **Step 3: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add CalendarEmpty state when both sections are empty"
```

---

## Task 8: Skrót klawiszowy ←/→

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (komponent `Calendar`)

- [ ] **Step 1: Dodaj listener**

W `Calendar`, znajdź:

```js
  const isAtToday = viewYear === todayYear && viewMonth === todayMonth;
```

i wstaw **po** tej linii:

```js

  useEffect(() => {
    const isTypingTarget = (el) => {
      if (!el) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable;
    };
    const onKey = (ev) => {
      if (isTypingTarget(document.activeElement)) return;
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key === "ArrowLeft")  { ev.preventDefault(); goPrev(); }
      if (ev.key === "ArrowRight") { ev.preventDefault(); goNext(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewYear, viewMonth]); // goPrev/goNext closure'ują się nad tymi
```

Uwaga: `goPrev`/`goNext` zamykają się nad `viewYear/viewMonth`, więc deps to `[viewYear, viewMonth]`. Listener się refreshuje przy każdej zmianie miesiąca. To OK — koszt jest minimalny, a alternatywa (useRef na callbackach) jest zbędną komplikacją.

- [ ] **Step 2: Weryfikacja**

Odśwież, kliknij „Kalendarz". Naciśnij `→` — miesiąc się zwiększa. `←` — zmniejsza. Nawiguj do grudnia, naciśnij `→` — rok zwiększa się o 1, miesiąc = styczeń.

Kliknij w pole wyszukiwania na górze (lupa + input). Wpisz coś, naciśnij `←`/`→`: kursor porusza się w polu, **kalendarz nie zmienia miesiąca**. Wyczyść pole, kliknij poza, sprawdź czy ←/→ znowu nawiguje kalendarz.

Przełącz na inną zakładkę (np. „Drzewo"). Naciśnij `←`/`→`: kalendarz nie powinien reagować (komponent jest odmontowany, listener zniknął). Wróć na „Kalendarz" — kalendarz powinien być na **bieżącym miesiącu** (komponent się ponownie montuje z `useState(todayYear/todayMonth)`).

⚠ Uwaga regresji: jeśli `App` ma globalny handler na `Escape` (jest, na line ~1638), upewnij się że nasz listener mu nie przeszkadza. Esc nie powinien być przejmowany przez nasz handler. Sprawdź: otwórz panel osoby kliknięciem, naciśnij Esc → panel się zamyka.

- [ ] **Step 3: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add arrow-key navigation in Calendar tab"
```

---

## Task 9: Style CSS

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html` (`<style>` block ~lines 10–1078)

- [ ] **Step 1: Znajdź miejsce wstawienia**

Run: `grep -n "/\* === Tabs ===" Drzewo_rodzinne_STALKA_v5.html`

Style są w blokach z polskimi/angielskimi komentarzami `/* === Nazwa === */`. Wstawiamy nowy blok **na końcu** istniejących styli, **przed** zamykającym `</style>`.

Run: `grep -n "</style>" Drzewo_rodzinne_STALKA_v5.html | head -3`

- [ ] **Step 2: Dodaj nowe klasy + token kolorów**

Najpierw — dodaj nowe tokeny kolorów dla badge'ów do `:root`. Znajdź:

```css
:root {
```

i sprawdź **istniejący zestaw** zmiennych (linie 11–46). Zlokalizuj koniec `:root` (przed `}`). Dodaj **w samej środku** `:root` (po istniejących, przed zamknięciem `}`) — odszukaj ostatnią `--warm-*` zmienną i wstaw po niej:

```css
  --cal-tier-100: oklch(0.85 0.13 90);   /* złoty */
  --cal-tier-50:  oklch(0.78 0.13 60);   /* pomarańczowy */
  --cal-tier-25:  oklch(0.85 0.10 75);   /* żółto-piaskowy */
  --cal-tier-5:   oklch(0.94 0.012 70);  /* delikatne tło */
  --cal-tier-text-100: oklch(0.30 0.05 70);
  --cal-tier-text-50:  oklch(0.28 0.06 50);
  --cal-tier-text-25:  oklch(0.32 0.05 70);
  --cal-tier-text-5:   var(--ink-2);
```

Następnie **fallback hex** w bloku `@supports not (color: oklch(...))`. Znajdź ten blok (`grep -n "@supports not" Drzewo_rodzinne_STALKA_v5.html`) i dodaj po istniejących fallbackach:

```css
    --cal-tier-100: #e3c971;
    --cal-tier-50:  #d99560;
    --cal-tier-25:  #e6c987;
    --cal-tier-5:   #f1ede5;
    --cal-tier-text-100: #4a3d22;
    --cal-tier-text-50:  #4a2e1a;
    --cal-tier-text-25:  #4d3c1f;
    --cal-tier-text-5:   #555047;
```

Wreszcie — sam blok styli. Znajdź **ostatnie wystąpienie reguły CSS przed `</style>`** (czyli koniec ostatniego bloku z `}`). Wstaw **przed** `</style>` (znajdź pierwsze `</style>` w pliku) tę treść:

```css
  /* === Calendar (zakładka „cal") === */
  .cal-root { display: flex; flex-direction: column; gap: 12px; }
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

  .cal-list { display: flex; flex-direction: column; }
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
  .cal-event-text { font-family: var(--sans); font-size: 14px; color: var(--ink-2); }
  .cal-name { font-family: var(--serif); font-weight: 600; color: var(--ink); }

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

  .cal-year-row {
    grid-template-columns: 64px 22px 1fr;
  }

  .cal-section-sub { font-size: 12px; color: var(--ink-3); margin-top: 2px; }

  .cal-empty-panel { padding: 24px; }
  .cal-empty {
    font-family: var(--sans);
    font-size: 14px;
    color: var(--ink-3);
    text-align: center;
    margin: 0;
  }
```

- [ ] **Step 3: Weryfikacja**

Odśwież, otwórz „Kalendarz". Sprawdź wzrokowo:

- Toolbar wycentrowany, tytuł w Lorze, strzałki spójne z innymi `toolbar-btn`.
- Karta „Dziś" ma ciepłe tło (`--warm-soft`) i wyraźną ramkę.
- Wiersze wydarzeń: dzień po lewej w Lorze 18px, miesiąc 11px, ikona kind, tekst, badge po prawej.
- Hover wiersza: lekka zmiana tła.
- Wiersz z `today` ma flagę po lewej.
- Sekcja roczna: badge `100` jest złoty, `50` pomarańczowy, `25` żółty, `5` szary outline.
- W Safari < 16.4 (jeśli sprawdzasz na starszej maszynie) — fallback hex też się stosuje, kolory inne ale czytelne.

Otwórz inną zakładkę i wróć — nie ma efektów ubocznych styli na inne zakładki.

- [ ] **Step 4: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "Add OKLCH styles for Calendar widget (with hex fallback)"
```

---

## Task 10: Aktualizacja `CLAUDE.md`

**Files:**
- Modify: `CLAUDE.md`

- [ ] **Step 1: Dodaj `cal` do listy zakładek**

Run: `grep -n "tree, browse, tl, stats\|tree.*browse.*tl.*stats" CLAUDE.md`

Znajdź w sekcji "App architecture":

```
Single `App` component with four tabs (`tree`, `browse`, `tl`, `stats`) plus a right-side slide-over `<aside class="sheet">`
```

i zamień na:

```
Single `App` component with six tabs (`tree`, `browse`, `gallery`, `cal`, `tl`, `stats`) plus a right-side slide-over `<aside class="sheet">`
```

(Jeśli aktualne brzmienie jest inne — np. już wspomina pięć tabów z `gallery` — zmień adekwatnie: dodaj `cal` po `gallery`.)

- [ ] **Step 2: Dodaj sekcję „Calendar widget"**

Znajdź sekcję `## Polish-specific conventions` lub `## Styling conventions`. Wstaw **bezpośrednio przed** `## Styling conventions` nową sekcję:

```markdown
## Calendar widget (zakładka „cal")

The "Kalendarz" tab surfaces birthday/death anniversaries from the data. It is **purely derived from `individuals[].birth.date` and `individuals[].death.date`** — no separate event store.

- `buildCalendarEvents()` (module-level, near `formatDate`) walks `individuals` and emits records of shape `{ kind: "birth"|"death", precision: "day"|"year", personId, person, year, month?, day?, fullDate? }`. Year-only birth/death dates emit `precision: "year"` events.
- `isRoundAnniversary(n)` filters the year-only section to multiples of 5 (n > 0 && n % 5 === 0). Without this, the section would contain ~250 entries per year.
- `anniversaryTier(n)` returns `"100"|"50"|"25"|"5"|null` for badge styling. Classification cascades: ×100 / ×125 → tier 100; ×50 → tier 50; ×25 → tier 25; ×5 → tier 5.
- `POLISH_MONTHS_NOMINATIVE` (mianownik) is separate from the genitive form inlined in `formatDate`. Both exist because the toolbar reads "maj 2026" (mianownik) while the event rows read "20 maja" (dopełniacz).
- `Calendar` registers its own window `keydown` listener for `ArrowLeft`/`ArrowRight`. The listener early-returns when `document.activeElement` is `INPUT`/`TEXTAREA`/`contentEditable`, so it does not steal arrow keys from the search box.
- Adding new event types (e.g. wedding anniversaries) would extend `buildCalendarEvents`; the data currently has no `marriage.date` so this is out of scope until the source MD adds it.
- Badge color tokens (`--cal-tier-*`) live in `:root` with hex fallbacks in the OKLCH `@supports` block.
```

- [ ] **Step 3: Weryfikacja**

Run: `head -200 CLAUDE.md | grep -n "Kalendarz\|cal\|calendar"`

Powinno pokazać nowe wstawki. Sprawdź wizualnie, że tekst się pasuje stylistycznie do reszty pliku (drobne wcięcia, akapity).

- [ ] **Step 4: Commit**

```bash
git add CLAUDE.md
git commit -m "Document Calendar widget in CLAUDE.md"
```

---

## Task 11: Test end-to-end według planu testowego ze specu

**Files:** brak edycji — tylko weryfikacja.

- [ ] **Step 1: Wykonaj listę z `## Plan testowania (ręczny)` w specu**

Odśwież i wykonaj kolejno punkty 1–11 z sekcji „Plan testowania" w `docs/superpowers/specs/2026-05-20-events-widget-design.md`:

1. Otwórz aplikację, kliknij „Kalendarz". → ✓
2. Wynik domyślny: bieżący miesiąc i rok. → ✓
3. Anna Stalka 1902-05-20 → wiersz „20 maja · Anna Stalka — 124. rocznica urodzin" + TodayCard (gdy data systemowa = 2026-05-20). → ✓
4. 30 maja → Anna Stalka, 42. rocznica śmierci. → ✓
5. Sekcja roczna 2026: Helena Roganowska (94 lata) **NIE**; Janina Kotynia 5 lat **TAK**. → ✓
6. Klik wiersza → otwiera `PersonDetail`. → ✓
7. ←/→ zmienia miesiąc, „Dziś" wraca. → ✓
8. Focus w wyszukiwarce → ←/→ nie zmienia miesiąca. → ✓
9. Styczeń → ← → grudzień (rok−1). → ✓
10. Grudzień → → → styczeń (rok+1), sekcja roczna się przelicza. → ✓
11. Żyjący z pełną datą → „kończy X lat". → ✓ (sprawdź dowolnego z 29 dostępnych: w konsoli `buildCalendarEvents().filter(e => e.precision === "day" && e.kind === "birth" && !e.person.death).map(e => displayName(e.person))`)

- [ ] **Step 2: Smoke test innych zakładek**

Przełącz przez Drzewo, Osoby, Galeria, Oś czasu, Statystyki. Każda działa bez regresji. Wróć na Kalendarz — stan zresetowany do bieżącego miesiąca (komponent się remontuje), to zgodne z designem.

- [ ] **Step 3: Sprawdzenie konsoli pod kątem warningów React**

DevTools → Console. Spodziewane: brak warningów `key`, `useEffect` dependency, `unused variable`, etc. Jeśli pojawia się warning o brakującym `key` w listach — popraw zanim oznaczysz task ukończonym.

- [ ] **Step 4: Final commit (jeśli były drobne poprawki)**

Jeśli kroki 1–3 ujawniły regresję lub potrzebną korektę — naprawcza zmiana + commit. Jeśli wszystko działa, nie ma czego commitować.

---

## Self-review (po napisaniu planu)

**1. Spec coverage:**

- ✅ Nowa zakładka `cal` "Kalendarz" → Task 3 (tab + render-branch)
- ✅ `IconCalendar` → Task 2
- ✅ `buildCalendarEvents()` → Task 1
- ✅ `isRoundAnniversary`, `anniversaryTier` → Task 1
- ✅ `Calendar`/`CalendarToolbar` → Task 3
- ✅ `TodayCard` → Task 6
- ✅ `MonthSection` + `EventRow` → Task 4
- ✅ `YearOnlySection` → Task 5
- ✅ `CalendarEmpty` → Task 7
- ✅ Skrót klawiszowy ←/→ z exclude inputs → Task 8
- ✅ Style CSS w `<style>` + OKLCH + hex fallback → Task 9
- ✅ Aktualizacja `CLAUDE.md` → Task 10
- ✅ Plan testowania (11 punktów) → Task 11
- ✅ POLISH_MONTHS_NOMINATIVE → Task 1
- ✅ Sortowanie roczne (malejąco po latach, tie-break po nazwisku PL) → Task 5

**2. Placeholder scan:**

Każdy krok ma konkretną zawartość: kod do wklejenia, dokładne komendy, oczekiwany rezultat. Brak „TBD", „TODO", „similar to Task N".

**3. Type consistency:**

- `buildCalendarEvents` zwraca `{ kind, precision, personId, person, year, month, day, fullDate }`. Wszystkie konsumpcje (`monthEvents`, `yearOnlyEvents`, `todayEvents`) operują na tych nazwach. ✓
- `anniversaryTier` zwraca string `"100"|"50"|"25"|"5"|null`. Klasa CSS `cal-anniv-tier-{tier}` używa tych samych literałów. ✓
- `EventRow` używa `displayName`, `plurYears`, `yearNum` — wszystkie istniejące w pliku, nieredefiniowane. ✓
- `goPrev`/`goNext` zdefiniowane w Task 3, użyte ponownie w Task 8 (useEffect listener). Closure'ują się nad `viewYear`/`viewMonth`, więc deps `[viewYear, viewMonth]` są poprawne. ✓
- `isAtToday` zdefiniowane w Task 3, użyte w Task 4 (`todayDay={isAtToday ? todayDay : null}`) i Task 6 (`if (!isAtToday) return []`). ✓

**4. Edge case coverage:**

- Pusta miesiąc + pusta sekcja roczna → `CalendarEmpty` (Task 7).
- Wiersz `today` → klasa `cal-event-row--today` (Task 4).
- Focus w polu wyszukiwania → arrow nie nawiguje (Task 8 step 1: `isTypingTarget`).
- Wrap rok przy nawigacji prev/next → Task 3 step 1 (`if viewMonth === 1` etc.).
- 0-letnia rocznica (urodzony w tym roku) → `isRoundAnniversary` zwraca `false` dla n=0 (Task 1).
- Osoba żyjąca → `isLiving = kind === "birth" && !person.death`, daje tekst „kończy X lat" zamiast „obchodziłby X. urodziny" (Tasks 4, 5, 6).

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-20-calendar-widget.md`. Two execution options:

**1. Subagent-Driven (recommended)** - dispatch a fresh subagent per task, with review checkpoints between tasks. Each task ~10–20 min implementation + ~5 min review. Best for keeping main context clean.

**2. Inline Execution** - execute tasks in this session, batched with checkpoints. Faster turnaround but uses more of the current context window.

Which approach?
