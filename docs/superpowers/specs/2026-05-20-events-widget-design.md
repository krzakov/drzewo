---
title: Kalendarz — widget rocznic i wydarzeń rodzinnych
date: 2026-05-20
status: approved
target_file: Drzewo_rodzinne_STALKA_v5.html
---

# Kalendarz — widget rocznic i wydarzeń rodzinnych

## Streszczenie

Dodaj nową zakładkę **„Kalendarz"** prezentującą wydarzenia rodzinne związane z bieżącym (lub wybranym) miesiącem i rokiem: urodziny, rocznice urodzin osób zmarłych, rocznice śmierci. Widok zawiera trzy sekcje: kartę „Dziś" (gdy na bieżący dzień wypada jakieś wydarzenie), listę wydarzeń z **datą dzienną** w wybranym miesiącu oraz osobną sekcję **„W tym roku"** dla wpisów rok-tylko, ograniczonych do **okrągłych rocznic** (5/10/25/50/100/125). Klik w wiersz otwiera `PersonDetail` w prawym slide-overze, tak jak w pozostałych zakładkach.

Cel: nadać aplikacji emocjonalną pamięciową warstwę — coś, co zachęca do odwiedzin nawet wtedy, gdy struktura drzewa się nie zmienia.

## Realia danych (ważne dla projektu)

Z analizy `<script id="family-data">` (line 1344) w `Drzewo_rodzinne_STALKA_v5.html`:

| Pole | Pełna data `YYYY-MM-DD` | Tylko rok `YYYY` | Brak |
|---|---:|---:|---:|
| `birth.date` | 29 | 221 | 28 |
| `death.date` | 7 | 28 | 243 (żyjący) |

Rodziny nie zawierają daty ślubu (`families[F###]` ma tylko `id`, `husband`, `wife`, `children`, `notes`). Rocznice ślubów są poza zakresem.

**Implikacje**:
- Sekcja „W tym miesiącu" ma ~2–5 wpisów urodzinowych i 0–2 wpisów śmierci miesięcznie — naturalnie krótka.
- Sekcja roczna („W tym roku") opiera się na ~250 wpisach rok-tylko; bez filtra byłaby nieczytelna. Filtr **okrągłych rocznic** redukuje to do ~25–30 wpisów rocznie.

## Zakres

**In scope**

- Nowa zakładka `cal` „Kalendarz", wstawiona w `tabs` między `gallery` a `tl`.
- Nowa ikona `IconCalendar` (inline SVG, styl spójny z istniejącymi `IconClock`, `IconCamera`).
- `buildCalendarEvents()` — funkcja modułowa, analog `buildTimeline`, dzieląca wydarzenia po `precision: "day" | "year"`.
- `isRoundAnniversary(n)` — predykat dla sekcji rocznej.
- Komponent `Calendar` (top-level dla zakładki) plus prywatne podkomponenty: `CalendarToolbar`, `TodayCard`, `MonthSection`, `EventRow`, `YearOnlySection`, `CalendarEmpty`.
- Skrót klawiszowy `←` / `→` zmienia miesiąc, gdy zakładka `cal` jest aktywna i nie ma focusa w polu wyszukiwania ani innym inpucie.
- Nowe klasy CSS w bloku `<style>` (OKLCH + hex fallback dla każdego nowego koloru).
- Aktualizacja `CLAUDE.md`: nowa zakładka, opis modułu `buildCalendarEvents`, lista helperów dat.

**Out of scope** (potencjalne kolejne iteracje, nie tu)

- Badge „Dziś jest rocznica…" w globalnym nagłówku (`app-header`).
- Imieniny / kalendarz świętych.
- Powiadomienia, eksport ICS, integracja z systemowym kalendarzem.
- Daty ślubów (brak w danych).
- Widok siatki kalendarza miesięcznego (kafelki dni z markerami) — przy obecnej rozdzielczości danych lista pionowa wystarczy.
- Notatki / komentarze do rocznic.

## Architektura

### Tab navigation

W `App` zmieniają się trzy miejsca:

1. `const tabs = [...]` (line ~4161) — dodaj `{ id: "cal", label: "Kalendarz", icon: IconCalendar }` między `gallery` a `tl`.
2. `<main>` (line ~4198) — dodaj `{tab === "cal" && <Calendar onSelect={goTo}/>}`.
3. Skrót klawiszowy: w istniejącym globalnym `useEffect` od `keydown` (gdzieś koło line 1658 dla `Escape`/`Tab`) dodać `if (tab === "cal" && !inputFocused) { arrow handling }`. Jeśli inputFocused-check nie istnieje globalnie, dodać lokalnie w `Calendar` (window-level listener z cleanupem).

### Komponent `Calendar`

```
Calendar({ onSelect })
├── const today = new Date(); // (kalkulowane raz; nie reactive)
├── const [viewYear, setViewYear] = useState(today.getFullYear())
├── const [viewMonth, setViewMonth] = useState(today.getMonth() + 1)  // 1..12
├── const allEvents = useMemo(buildCalendarEvents, []);
├── const monthEvents = useMemo(...filter by viewMonth + precision "day", [viewMonth])
├── const yearOnly = useMemo(...filter by precision "year" + isRoundAnniversary(viewYear - year), [viewYear])
├── const todayEvent = ... (matching today's MM-DD, only if viewMonth === today.getMonth()+1 && viewYear === today.getFullYear())
├── keyboard listener for ←/→
└── render:
    <div>
      <CalendarToolbar viewMonth viewYear onPrev onNext onToday />
      {todayEvent && <TodayCard event={todayEvent} onSelect />}
      <MonthSection events={monthEvents} viewMonth viewYear todayDay onSelect />
      <YearOnlySection events={yearOnly} viewYear onSelect />
      {monthEvents.length === 0 && yearOnly.length === 0 && <CalendarEmpty viewMonth viewYear />}
    </div>
```

### Model wydarzenia (z `buildCalendarEvents`)

```js
{
  kind: "birth" | "death",
  precision: "day" | "year",
  personId: "I###",
  person,                   // referencja do individuals[id]
  year: number,             // rok wydarzenia (urodzenia lub śmierci)
  month: number | null,     // 1..12 dla precision "day"; null inaczej
  day: number | null,       // 1..31 dla precision "day"; null inaczej
  fullDate: string | null,  // oryginalny `YYYY-MM-DD` jeśli był, null inaczej
}
```

Funkcja iteruje `Object.values(individuals)`, dla każdego sprawdza `birth.date` i `death.date`, parsuje, ustawia precision. Wydarzenia z `birth.date === ""` lub bez `birth` są pomijane.

### Predykat i tier okrągłych rocznic

Dwie osobne funkcje:

```js
// Filtr: który rok kwalifikuje się do YearOnlySection
const isRoundAnniversary = (n) => n > 0 && n % 5 === 0;

// Klasyfikacja tieru wizualnego (kolor badge'a). Zwraca null jeśli nieokrągła.
const anniversaryTier = (n) => {
  if (n <= 0) return null;
  if (n % 100 === 0 || n % 125 === 0) return "100"; // 100, 125, 150, 200...
  if (n % 50 === 0) return "50";                     // 50, 150 (już złapane wyżej), 250
  if (n % 25 === 0) return "25";                     // 25, 75, 175
  if (n % 5 === 0)  return "5";                      // 5, 10, 15, 20, 30, 35...
  return null;
};
```

`isRoundAnniversary` (filtr listy) jest semantycznie tożsamy z `anniversaryTier(n) !== null`. Trzymamy obie nazwy dla czytelności wywołań.

### Treść wpisów (PL)

Wszystkie etykiety używają istniejących helperów `displayName(p)`, `plurYears(n)`, `formatDate(d)` oraz końcówek rodzaju `gender === "F" ? "a" : ""`.

| Sytuacja | Tekst |
|---|---|
| Urodziny żyjącego (precision day) | `12 maja · Ewa Stalka kończy 45 lat` |
| Urodziny zmarłego (precision day) | `20 maja · Anna Stalka — 124. rocznica urodzin (1902–1984)` |
| Rocznica śmierci (precision day) | `30 maja · Anna Stalka — 42. rocznica śmierci (zm. 1984)` |
| Urodziny żyjącego (precision year) | `98. rocznica urodzin Janiny X (ur. 1928)` |
| Urodziny zmarłego (precision year) | `98. rocznica urodzin Janiny Kotynia (1928, zm. 2021)` |
| Rocznica śmierci (precision year) | `5. rocznica śmierci Janiny Kotynia (1928–2021)` |
| TodayCard (urodziny zmarłego) | `Dziś, 20 maja · Anna Stalka obchodziłaby 124. urodziny` |
| TodayCard (urodziny żyjącego) | `Dziś, 12 maja · Ewa Stalka kończy 45 lat` |
| TodayCard (śmierć) | `Dziś, 30 maja · 42. rocznica śmierci Anny Stalka` |

**Liczebniki porządkowe**: w polskim wystarczy `${n}.` z kropką (np. `124.`). Odmiana przez przypadki nie jest tu potrzebna, bo liczba sąsiaduje z mianownikową frazą rzeczownikową ("rocznica…").

**`plurYears` dla „kończy X lat"**: dla żyjących używamy `kończy ${n} ${plurYears(n)}` — `plurYears` zwraca `rok / lata / lat`. Sprawdź na granicach 1 / 2 / 21 / 22.

### CalendarToolbar

- Przyciski `◀` i `▶` (`button.toolbar-btn` w istniejącym idiomie).
- Środek: `<h2>` z formatem `${POLISH_MONTHS[viewMonth-1]} ${viewYear}` (np. `maj 2026`). `POLISH_MONTHS` to ta sama tablica co w `formatDate` — wyniesiona do stałej modułowej, jeśli jeszcze nie jest. Uwaga: `formatDate` używa **dopełniacza** (`stycznia`); tu używamy **mianownika** (`styczeń`). Trzeba dodać `POLISH_MONTHS_NOMINATIVE = ["styczeń","luty",…]`.
- Prawy róg: przycisk **„Dziś"** resetuje `viewYear`/`viewMonth` do bieżących wartości; disabled, jeśli już są bieżące.

### MonthSection

- `<div className="panel">` z `panel-head`: tytuł „W tym miesiącu" + sub z liczbą wpisów.
- Lista `cal-event-row` w kolejności po `day` ASC. Każdy wiersz:
  - Lewy: `cal-event-day` — „**20** maja" (dzień pogrubiony, miesiąc w mniejszej czcionce).
  - Środek: ikona kind (`birth` = mała gwiazda; `death` = mała kropka/punkt) + treść (tekst z tabeli powyżej; imię w `<strong>` w Lorze).
  - Prawy: jeśli `anniversaryTier`, badge z klasą `cal-anniv-badge cal-anniv-tier-{N}`.
- Cały wiersz klikalny (`role="button"`, `tabIndex={0}`, `onClick`, `onKeyDown` dla Enter).
- Wiersz z `day === todayDay && viewMonth === today.getMonth()+1 && viewYear === today.getFullYear()`: dodatkowa klasa `cal-event-row--today` z lewą flagą `var(--warm)`.

### YearOnlySection

- Pokazywana, tylko jeśli `yearOnly.length > 0`.
- `<div className="panel">` z `panel-head`: tytuł „W tym roku — okrągłe rocznice" + sub: liczba rocznic w tym roku.
- Lista wierszy w innym układzie: brak kolumny „dzień", treść zaczyna się od liczby lat (np. `100 lat`) jako prominentny chip, potem opis.
- Sort: malejąco po `n = viewYear - year` (najbardziej imponujące najpierw), tie-breaker po nazwisku/imieniu.

### TodayCard

- Pojedyncza karta z `cal-today-card` (tło `var(--warm-soft)`, border `var(--warm)`).
- Pokazywana **tylko** jeśli:
  - widok jest na bieżącym miesiącu+roku
  - **i** istnieje wydarzenie `precision: "day"` z `month/day` równym dzisiejszemu
- Treść: jak w tabeli; pojedyncze wydarzenie. Jeśli jest więcej niż jedno wydarzenie dziś, pokaż wszystkie w jednej karcie (lista 2–3 linii).

### CalendarEmpty

- `<div className="panel">` z neutralnym tekstem: „W **maju 2026** nie odnotowano żadnej rocznicy z dokładnością do dnia ani okrągłej rocznicy. Spróbuj innego miesiąca lub roku."

### Skrót klawiszowy

- W `Calendar`'s `useEffect`: window-level `keydown`.
- Reaguje na `ArrowLeft` / `ArrowRight` tylko jeśli:
  - aktywny tab to `cal` (sprawdź przez prop `isActive` przekazywany z `App`, **lub** prościej: rejestruj listener tylko gdy `Calendar` jest zamontowany — i tak jest tylko wtedy, gdy `tab === "cal"`).
  - `document.activeElement` nie jest `INPUT`/`TEXTAREA`/`[contenteditable]` (krótki helper `isTypingTarget(el)`).
- `ArrowLeft` cofa miesiąc (z wrap rok−1 przy styczniu), `ArrowRight` posuwa.
- Cleanup listenera w `return` z `useEffect`.

## Stylowanie

Wszystkie nowe klasy w istniejącym bloku `<style>` (lines 10–1078), używające zmiennych OKLCH z `:root` (lines 11–46). Dla każdego nowego koloru — **fallback hex** w `@supports not (color: oklch(...))` (lines 49–77).

Nowe klasy (minimalna lista):

- `.cal-toolbar` — flex z `◀` „maj 2026" `▶` `Dziś`. Spójne z `.tree-toolbar`.
- `.cal-today-card` — `padding: 14px 16px`, `background: var(--warm-soft)`, `border: 1px solid var(--warm)`, `border-radius: 10px`, `display: flex`, `gap: 12px`, `align-items: center`. Margines pod toolbar, nad sekcjami.
- `.cal-event-row` — grid lub flex z trzema kolumnami (day | content | badge). `padding: 10px 12px`, `border-bottom: 1px solid var(--line)`. Hover: `background: var(--paper-3)`.
- `.cal-event-row--today` — `border-left: 3px solid var(--warm)`, `padding-left: 9px` (kompensacja border).
- `.cal-event-day` — `min-width: 56px`, `font-variant-numeric: tabular-nums`. Dzień w `<strong>` (16px); miesiąc w 11px ink-3.
- `.cal-event-kind` — mała ikona 12–14 px, kolor zależny od kind (`var(--warm)` dla birth, `var(--ink-3)` dla death).
- `.cal-anniv-badge` — pill 10–11 px, klasa modyfikatora `cal-anniv-tier-100|50|25|5`. Tier 100 — złoty (`oklch(0.86 0.12 95)`, fallback hex). Tier 50 — pomarańczowy. Tier 25 — żółty stonowany. Tier 5 — szary outline.
- `.cal-empty` — wycentrowany tekst, 14 px, `color: var(--ink-3)`.

Czcionki: imiona w `var(--serif)` (Lora 600), reszta `var(--sans)` (Nunito Sans), `tabular-nums` dla liczb lat.

## Reuse istniejących helperów

- `displayName(p)` — formatowanie imienia z nazwiskiem panieńskim.
- `plurYears(n)` — polski plural: rok / lata / lat.
- `formatDate(d)` — dopełniacz miesiąca dla pełnych dat (`20 maja`).
- `yearOf` / `yearNum` — parser daty defensywny.
- `INFORMAL_FAMILIES` — nie jest tu używane (nie operujemy na rodzinach).

## Edge cases i decyzje

1. **Żyjąca osoba na dzień śmierci jeszcze nieoznaczony**: nie generujemy wydarzenia `death` (już to wynika z modelu — `if (p.death?.date)`).
2. **Rocznica „0. lat"** (rok narodzin = rok widoku): pomijamy w sekcji rocznej (`isRoundAnniversary(0) === false` dzięki `n > 0`). W sekcji miesięcznej pokazujemy normalnie — to po prostu „urodził się w tym roku".
3. **Rok urodzenia = rok śmierci, ten sam miesiąc**: dwa wpisy (urodzenie i śmierć) — w danych nie zdarza się obecnie, ale obsługa jest naturalna.
4. **Data 02-29 (29 lutego) w roku niewybranym przestępnym**: jest dopuszczalna jako data wydarzenia historycznego. Pokazujemy jak każdy inny dzień; nie próbujemy wymuszać 28 lutego.
5. **Wydarzenia poza zakresem życia żyjącej osoby**: nie ma takich (osoba żyjąca ma tylko `birth`).
6. **Lista pusta dla wszystkiego**: `CalendarEmpty` ma wystarczającą informację, by nie zostawić sieroty.
7. **Sortowanie w MonthSection przy remisie po dniu**: tie-breaker — najpierw `birth`, potem `death`, dalej po roku ASC.

## Aktualizacje `CLAUDE.md`

Dwie wstawki:

1. Sekcja **"App architecture"**: lista zakładek z `tree, browse, gallery, tl, stats` rozszerzona o `cal` („Kalendarz") z jednolinijkową notatką, że to widok bieżących i nadchodzących rocznic, niezależny od stanu drzewa.
2. Nowa sekcja **"Calendar widget"** (po sekcji o stylach) opisująca: model `buildCalendarEvents`, predykat `isRoundAnniversary`/`anniversaryTier`, dwie sekcje (Month, YearOnly), filtrowanie precision day vs year, oraz że trzeba dodać `POLISH_MONTHS_NOMINATIVE` obok istniejącej tabeli dopełniaczowej w `formatDate`.

## Plan testowania (ręczny — brak suite'a w repo)

1. Otwórz aplikację, kliknij „Kalendarz".
2. Wynik domyślny: maj 2026 (lub bieżący miesiąc).
3. Sprawdź, że Anna Stalka (`birth.date: "1902-05-20"`) pojawia się w sekcji miesięcznej z `20 maja · Anna Stalka — 124. rocznica urodzin`, oraz że dziś (2026-05-20) wyświetla się `TodayCard` z odpowiednim tekstem.
4. Sprawdź `30 maja` — Anna Stalka, 42. rocznica śmierci (z `death.date: "1984-05-30"`).
5. Sekcja roczna 2026: powinna zawierać m.in. Helenę Roganowską (ur. 1932 → 94 lata, nie okrągłe), więc **NIE** powinna się pojawić; Janinę Kotynia (zm. 2021 → 5. rocznica) **TAK**.
6. Klik w wiersz → otwiera `PersonDetail` z prawą sheetą.
7. ←/→ zmienia miesiąc, „Dziś" wraca do bieżącego miesiąca.
8. Otwórz wyszukiwarkę (focus na inpucie), naciśnij ←/→: nie powinien zmieniać miesiąca.
9. Przejdź na styczeń 2026, naciśnij ← raz: stan = grudzień 2025.
10. Przejdź na grudzień 2026, naciśnij →: stan = styczeń 2027 (sekcja roczna się przelicza).
11. Sprawdź wpis dla żyjącego z pełną datą (np. losowy z 29 dostępnych): tekst „kończy X lat".

## Założenia, które warto utrwalić

- **Próg okrągłych rocznic**: 5/10/25/50/100/125 (zatwierdzone).
- **Skrót ←/→ na zakładce Kalendarz**: zatwierdzony.
- **Żyjący w sekcji miesięcznej**: każde urodziny, nie tylko okrągłe.
- **Osoba bez `death.date` ale z `birth.date`**: traktowana jako żyjąca (zgodnie z konwencją z `Browse`).

## Decyzje deferred (nie blokują implementacji)

- Czy `TodayCard` ma sense'owne miejsce w nagłówku aplikacji (badge) — osobna iteracja.
- Czy dodać sub-zakładkę „Najbliższe 30 dni" (rolling window) jako alternatywa dla widoku miesiąca — nie teraz; widok miesiąca + nawigacja są wystarczające.
- Sortowanie sekcji rocznej (po liczbie lat malejąco vs po nazwisku) — przyjmujemy „malejąco po liczbie lat" i ewentualnie skorygujemy po pierwszym oglądzie.
