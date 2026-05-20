---
title: Kalendarz — redesign editorial almanac
date: 2026-05-20
status: approved
target_file: Drzewo_rodzinne_STALKA_v5.html
supersedes: 2026-05-20-events-widget-design.md (wizualnie; logika danych bez zmian)
---

# Kalendarz — redesign editorial almanac

## Streszczenie

Obecna zakładka „Kalendarz" działa poprawnie, ale wizualnie jest płaska: wszystko jest jednorodnym wierszem listy, miesięczny nagłówek pełni rolę utylitarnego paska, miniaturki są drobne (32 px), a okrągłe rocznice są wciśnięte w ten sam rytm co zwykłe urodziny.

Redesign przesuwa zakładkę w stronę **„almanachu rodzinnego"** — strony rocznicowej z hierarchią: duży serifowy nagłówek miesiąca, **karta‑bohater** dla najważniejszej okrągłej rocznicy, **pasek dni 1–31** z kropkami markującymi wydarzenia oraz lista wydarzeń pogrupowana w tygodnie, z większymi portretami. Logika danych (`buildCalendarEvents`, `anniversaryTier`, `isRoundAnniversary`) **nie zmienia się** — to wyłącznie warstwa prezentacyjna.

Cel: wzmocnić to, co już działa (Lora, ciepła paleta, portrety), zamiast doklejać nowy paradygmat (np. siatkę miesięczną).

## Punkt wyjścia (co poprawiamy)

Obserwacje z bieżącej implementacji (`Drzewo_rodzinne_STALKA_v5.html`, `Calendar` ~line 3680, CSS ~line 1352):

1. **Pasek toolbara** ma tę samą rangę co treść — `cal-month-title` to 18 px w `.panel-head`, łatwo go przegapić.
2. **Wiersze listy są jednorodne** — `cal-event-row` ma identyczny grid niezależnie od tego, czy to 7. urodziny czy 100. rocznica śmierci. Hierarchia opiera się wyłącznie na małym kolorowym badge'u.
3. **Miniatury 32 px** — `.cal-thumb` to mały okrąg. Album portretów to jeden z mocnych atutów aplikacji; tutaj jest pod-wykorzystany.
4. **Brak wymiaru przestrzennego** — nie widać „gdzie w miesiącu wypadają wydarzenia", trzeba scrollować.
5. **Karta „Dziś"** powiela rolę listy: te same wiersze pojawiają się dwa razy (raz w karcie, raz w sekcji miesięcznej, z lewą wstążką `cal-event-row--today`).
6. **Sekcja „W tym roku" (year‑only)** ma identyczny ciężar wizualny jak sekcja dzienna, mimo że to wpisy mniej precyzyjne.

## Zakres

**In scope**

- Przebudowa warstwy prezentacyjnej zakładki `cal`: nowy nagłówek miesiąca, karta‑bohater, pasek dni, pogrupowana lista wydarzeń, odświeżone badge'y tierów.
- Nowe sub‑komponenty: `MonthHero`, `MonthStrip`, opcjonalny `WeekGroup` (lub inline w `MonthSection`).
- Nowe tokeny CSS dla heroa, paska dni i ulepszonych badge'ów — z parą OKLCH + hex fallback.
- Aktualizacja istniejących reguł CSS (`.cal-toolbar`, `.cal-event-row`, `.cal-thumb`, `.cal-anniv-*`, `.cal-today-*`).
- Aktualizacja sekcji „Calendar widget" w `CLAUDE.md` (zastąpienie opisu listy nowym opisem).

**Out of scope**

- Zmiany w `buildCalendarEvents()`, `anniversaryTier()`, `isRoundAnniversary()`, kolejności sortowania, danych.
- Siatka miesięczna (7×5 dni jako komórki) — odrzucone w sesji brainstorm: dla ~278 osób i 100+ lat danych większość komórek byłaby pusta w pojedynczym miesiącu, a paradygmat nie pasuje do reszty aplikacji.
- Rocznice ślubów — dane nie mają `marriage.date`.
- Filtry (urodziny / śmierć / tylko okrągłe) — może w przyszłości; teraz YAGNI.
- Wybór roku przez picker — nawigacja `←/→` (już istnieje) wystarcza.

## Architektura warstwy prezentacyjnej

```
Calendar
├── MonthHeader           // duży serifowy tytuł + podtytuł + nawigacja
├── MonthHero?            // warunkowo: gdy istnieje rocznica tier ≥ 25
├── MonthStrip            // 1..31 z kropkami; aktualny dzień zaznaczony
├── MonthSection
│   └── WeekGroup × n     // grupowanie wierszy po tygodniach
│       └── EventRow × n
├── YearOnlySection?      // jeśli są okrągłe rocznice rok-tylko
└── CalendarEmpty?        // jeśli wszystko puste
```

Komponent `TodayCard` **znika** jako osobna karta. Jego rola („podkreśl dzisiejsze wydarzenia") jest przejmowana przez (a) `MonthHero`, gdy któreś z dzisiejszych wydarzeń jest okrągłą rocznicą, oraz (b) wyróżnienie odpowiednich `EventRow` w liście (tak jak teraz, ale subtelniej — bez duplikacji).

### MonthHeader

- `h1` w `var(--serif)`, ~36–42 px, kolor `var(--ink)`, np. **„Maj 2026"**.
- Podtytuł w `var(--sans)`, ~13 px, kolor `var(--ink-3)`: liczba wydarzeń w widoku, np. `„12 wydarzeń · 2 okrągłe rocznice"`. Liczone tak, jak liczy obecnie `monthEvents` + `yearOnlyEvents`.
- Nawigacja (prev / „Dziś" / next) po prawej, z subtelnym separatorem między przyciskami; ikony bez tekstu dla prev/next, `Dziś` zostaje przyciskiem tekstowym (disabled, gdy `isAtToday`).
- Skrót `← / →` bez zmian (już zaimplementowany).

### MonthHero — kryteria pojawienia się

Hero jest **„zasłużony", a nie obowiązkowy**. Pojawia się tylko, gdy w widzianym miesiącu istnieje wydarzenie z tier ≥ 25 (`anniversaryTier(yearsAgo) !== null && !== "5"`).

Wybór kandydata (zachłannie, malejący priorytet):

1. Dzisiejsze wydarzenie (`viewYear===todayYear && viewMonth===todayMonth && day===todayDay`) z najwyższym tierem (100 > 50 > 25). Eyebrow: **„Dziś mija"**.
2. W przeciwnym razie najbliższe w przyszłości (`day >= todayDay` jeśli dziś w widzianym miesiącu; inaczej `day` rosnąco) z najwyższym tierem. Eyebrow: **„W tym miesiącu mija"** + data np. *„20 maja"*.
3. W przeciwnym razie najwyższy tier w miesiącu, niezależnie od daty. Eyebrow jw.

Jeśli nie ma żadnego wydarzenia z tier ≥ 25 w miesiącu → **brak hero**, strona zaczyna się od MonthStrip i listy. To ważne dla autentyczności — większość miesięcy nie będzie miała heroa i to jest cecha, nie błąd.

### MonthHero — wygląd

Layout dwukolumnowy:

```
┌──────────────────────────────────────────────────────────────┐
│ ┌──────────┐  Dziś mija                                       │
│ │          │  50 lat od śmierci                               │
│ │ portret  │  Jana Stalki                                     │
│ │ 160 px   │  1900 — 1976                                     │
│ │          │  20 maja 2026                              [→]   │
│ └──────────┘                                                  │
└──────────────────────────────────────────────────────────────┘
```

- Tło: `var(--warm-soft)`, border `var(--warm)` (analog obecnej `cal-today-card`, ale większy).
- Portret: 160 × 160, `aspect-ratio: 1/1`, `object-fit: cover`. Jeśli osoba nie ma `PHOTOS[id]?.thumb` — fallback: serifowe inicjały na kolorowym tle (`pc-photo-fallback` wzorem `PersonDetail` jeśli takie istnieje; w przeciwnym razie nowy element).
- Eyebrow: 11 px, uppercase, letter‑spacing 0.08em, `var(--warm-ink)` 700.
- Headline: serif, **24–28 px**, line‑height 1.2, `var(--ink)`. Format: *„{N} lat od urodzin/śmierci {Imię Nazwisko}"*. Plurale przez `plurYears(N)`.
- Daty życia: 14 px, `var(--ink-2)`, tabular‑nums, format `1900 — 1976` (półpauza).
- Data wydarzenia: 13 px, `var(--ink-3)`, format `formatDate()` (genitivus, *„20 maja 2026"*).
- Kafelek jest klikalny w całości (`button`); CTA `→` po prawej dolnej, dla wskazówki wizualnej.

### MonthStrip

Cienki, pełnowymiarowy pasek pod heroem (lub pod nagłówkiem, gdy hero nieobecny).

```
1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31
   ·     ·                 ·       ·                  ●                ·       ·
                                                    │── dziś
```

- 31 (lub 28–30 zależnie od miesiąca) kolumn flex, równomierne, każda zawiera: małą cyfrę dnia u góry (11 px, tabular‑nums) + slot na kropki poniżej.
- Liczba kropek = liczba wydarzeń tego dnia (max 3 widocznych; jeśli więcej, ostatnia ma `+N` w tooltipie).
- Kolor kropki: ciepły (`var(--warm)`) dla `kind: "birth"`, neutralny (`var(--ink-3)`) dla `kind: "death"`.
- Rozmiar kropki skalowany od tieru: tier 5 / brak → 4 px; tier 25 → 6 px; tier 50 → 7 px; tier 100 → 8 px + cienka ciepła obwódka.
- Bieżący dzień (`isAtToday && day===todayDay`): pionowy ciepły akcent (1 px linia w tle kolumny) i pogrubiona cyfra dnia.
- Hover na kolumnie: tooltip z imionami (max 2 linie + „i 1 inna…").
- Klik na kolumnie: scrolluje listę poniżej do pierwszego wiersza tego dnia (`element.scrollIntoView({ block: "center", behavior: "smooth" })`) i krótko podświetla go (`.cal-event-row--flash` klasa zdejmowana po ~1.2 s).
- Klawiatura: cały pasek jest tylko wizualny, sterowanie miesiącem zostaje na `← / →`.

W miesiącach bez żadnych wydarzeń dziennych (rzadkie) — pasek nadal się renderuje, bez kropek; samo widzenie cyfr daje rytm.

### MonthSection / WeekGroup / EventRow

Lista zachowuje obecne sortowanie (dzień rosnąco, w obrębie dnia: birth przed death, potem rok), ale jest **pogrupowana po tygodniach**:

- Wewnątrz `MonthSection`, wiersze są dzielone na bloki tygodniowe wg dnia: 1–7, 8–14, 15–21, 22–28, 29–31. Każdy blok rozpoczyna mały nagłówek serifowy 13 px, `var(--ink-3)`, np. *„1–7 maja"* (mianownik miesiąca dopuszczony, bo to nagłówek‑etykieta; w razie wątpliwości — dopełniacz dla spójności z resztą).
- Bloki tygodniowe pomijane są, gdy nie zawierają wydarzeń (czyli puste tygodnie nie pokazują pustych nagłówków).
- Wiersz wydarzenia (`EventRow`) zachowuje obecny grid, ale z większymi proporcjami:

```
┌────────────────────────────────────────────────────────────────┐
│ ┌──┐  20   ⚭  ┌──────┐  Jan Stalka                    [50 lat] │
│ │ │maja      │portret│  100. urodziny                          │
│ └──┘         └──────┘  ur. 1900 · zm. 1976                     │
└────────────────────────────────────────────────────────────────┘
```

- Kolumna daty: serif **22 px** dla dnia (tabular‑nums), pod spodem 11 px sans dla miesiąca w dopełniaczu (`maja`, `lutego`). Pełna nazwa miesiąca pomaga, gdy `WeekGroup` jest pominięty.
- Kolumna kind‑ikon: pozostaje (~22 px), ale ikona urodzin / śmierci dostaje wyrazistsze kolory tokenowe (`--cal-kind-birth-ink`, `--cal-kind-death-ink`).
- Kolumna miniatury: **56 × 56 px**, kwadrat, `aspect-ratio: 1/1`, `object-fit: cover`, border 1.5 px `var(--line-2)`. Bez `border-radius: 50%` — kwadrat pasuje do estetyki albumowej z `gallery`. Fallback inicjałami jak w heroie.
- Kolumna tekstu: imię w serifie 15 px 600, pod spodem 12 px sans, `var(--ink-2)`: *„100. urodziny"* / *„rocznica śmierci"* + lata życia.
- Kolumna badge: tier‑pill po prawej (patrz niżej).
- Stan „dziś": lewa wstążka `--warm` 3 px + tło `--warm-soft` (bez powielania w karcie nadrzędnej, bo `TodayCard` zniesiona).
- Stan focus: outline 2 px `--warm`.
- Stan flash (po skoku z `MonthStrip`): krótkie tło `--warm-soft-2` lub półprzezroczyste, fade out.

### Badge'y tier

Obecne `cal-anniv-tier-*` są klasycznymi pigułkami. Wymiana na **„pieczęć rocznicy"**:

- Tier 100 (×100, ×125): złota pigułka z subtelnym wewnętrznym cieniem górnym i delikatną dolną obwódką (efekt medalu). Tło `--cal-tier-100`, tekst `--cal-tier-text-100`, font‑weight 800, `font-variant-numeric: tabular-nums`, mała szeryfowa cyfra („100"), małe sans „lat".
- Tier 50: brązowa wersja jw., bez metalicznych dodatków.
- Tier 25: ciepły kremowy, lżejsza waga.
- Tier 5: ledwie pigułka — 11 px sans, neutralne tło, cienka ramka. Może występować obok wiersza bez heroa.

Wszystkie wartości jako tokeny `--cal-tier-*` (już istnieją) **plus** nowe `--cal-tier-100-edge`, `--cal-tier-50-edge` dla obwódek; każdy z hex fallbackiem.

Tekst pigułki: `„${N} lat"` (przez `plurYears(N)`), bez `×`. Dotychczasowe `×100` znika.

### YearOnlySection

- Nagłówek serif 16 px: *„Pozostałe rocznice w {rok}"*; podtytuł sans 12 px: *„rocznice z dokładnością do roku"*.
- Wiersze: identyczna geometria co `EventRow`, ale o niższym kontraście:
  - tło: brak (transparent), bez podświetlenia hover (lub bardzo subtelnie),
  - miniatura nadal 56 px,
  - data: zamiast „20 maja" → samo „1976", duża serifowo,
  - badge tier zachowany (to wciąż okrągła rocznica).

### CalendarEmpty

- Treść jak teraz, plus dolny link‑sugestia: *„Spróbuj {sąsiedni miesiąc/rok}, w którym jest 6 wydarzeń"*. Logika: szukaj naprzód do 12 miesięcy od bieżącego widoku; pierwszy niepusty miesiąc → sugestia. Jeśli żadnego nie ma w 12 miesiącach do przodu, sugestia jest pomijana.

## Tokeny i style

Nowe / zmienione tokeny w `:root` (OKLCH) z parami hex w `@supports not (color: oklch(...))`:

| Token | OKLCH (przykład) | Cel |
|---|---|---|
| `--cal-hero-bg` | `oklch(0.96 0.025 75)` | Tło `MonthHero` (cieplejsze niż `--warm-soft`). |
| `--cal-hero-border` | `oklch(0.85 0.06 70)` | Obwódka `MonthHero`. |
| `--cal-tier-100-edge` | `oklch(0.74 0.14 85)` | Dolna obwódka „medal". |
| `--cal-tier-50-edge`  | `oklch(0.67 0.13 55)` | jw. dla brązu. |
| `--cal-strip-grid`    | `oklch(0.92 0.005 80)` | Linia 1 px pod paskiem dni. |
| `--cal-strip-today`   | `oklch(0.88 0.06 75)` | Pionowy akcent dnia bieżącego. |
| `--cal-kind-birth-ink`| `oklch(0.62 0.14 60)` | Ikona urodzin (cieplejsza niż `--warm`). |
| `--cal-kind-death-ink`| `oklch(0.50 0.01 60)` | Ikona śmierci (ciepło‑szara). |

Wszystkie kolory inline w JSX (np. wypełnienia SVG) używają literałów OKLCH spójnych z paletą — analogicznie do reszty pliku.

Font: bez nowych rodzin. Lora (serif) dostaje nowe rozmiary w `MonthHeader` (~38 px) i `MonthHero` headline (~26 px); wymaga to korekty `charWidthLora` tylko, jeśli te rozmiary trafią z powrotem do `TreeSVG`/`AncestorGraph` — w `Calendar` mierzymy CSS, nie SVG, więc **nie trzeba rekalibrować**.

## Logika danych (bez zmian)

`buildCalendarEvents`, `anniversaryTier`, `isRoundAnniversary`, `POLISH_MONTHS_NOMINATIVE`, `formatDate`, `plurYears` — bez zmian. Redesign konsumuje te same struktury.

Nowe pomocnicze (czysto prezentacyjne):

- `pickHeroEvent(monthEvents, isAtToday, todayDay)` — implementuje regułę z sekcji „MonthHero — kryteria pojawienia się", zwraca `null` lub event.
- `groupEventsByWeek(monthEvents)` — zwraca tablicę `[{ label, events }]` dla bloków 1–7, 8–14, 15–21, 22–28, 29–31 (puste pomijane).
- `findNextNonEmptyMonth(allEvents, viewYear, viewMonth, maxAhead=12)` — dla `CalendarEmpty` sugestii.

## Dostępność

- `MonthHero`, `EventRow`, kolumny `MonthStrip` z dotami: każde klikalne jest `<button>` z `aria-label` zawierającym pełne brzmienie (np. „50. rocznica śmierci Jana Stalki, 20 maja 2026 — otwórz profil").
- `MonthStrip` jest dekoracją + sterownikiem; cały pasek ma `role="group"` z `aria-label="Dni miesiąca {miesiąc} {rok}"`. Kolumny dni bez wydarzeń są `aria-hidden` (nie dodają nawigacyjnego szumu).
- Tooltipy `MonthStrip` są dostępne też przez focus (nie tylko hover).
- Kontrast: badge'y tier muszą zachować WCAG AA (sprawdzić po doborze tokenów; istniejące `--cal-tier-text-*` są w porządku, ale nowe `edge` to dekoracja).
- `prefers-reduced-motion`: bez animacji „flash" i bez smooth‑scroll z `MonthStrip` (skok bez tweenu).

## Responsywność

- Sheet (`<aside class="sheet">`) ma stałą szerokość; główna treść aplikacji ma elastyczną.
- `MonthHero` przy szerokości < ~520 px: portret przesuwa się nad tekst (kolumna staje się rzędem) — `flex-direction: column`.
- `MonthStrip` przy szerokości < ~600 px: zwija się do „chip'ów dni z wydarzeniami" — pokazuje tylko dni z ≥ 1 wydarzeniem, zamiast pełnego 1–31. Dni bez wydarzeń nie są renderowane; cyfra dnia + skupione kropki.
- `EventRow` przy < ~480 px: miniatura schodzi do 40 px, lewa kolumna data zwęża się; opisy mogą być zwijane do 1 linii z `text-overflow: ellipsis`.

## Migracja / kompatybilność

- Brak migracji danych — to czysto kosmetyczna warstwa.
- `INFORMAL_FAMILIES`, `PHOTOS`, `WEDDING_PHOTOS` — bez zmian.
- Część komponentów obecnych w starym widoku znika: `TodayCard` (zastąpiona przez `MonthHero` + wyróżnienie wiersza). Reguły CSS `.cal-today-card`, `.cal-today-head`, `.cal-today-label`, `.cal-today-date`, `.cal-today-list`, `.cal-today-item` można usunąć po zakończeniu redesignu.
- `.cal-event-row` zmienia grid template (większa miniatura kwadratowa, bardziej rozłożona kolumna daty). `.cal-year-row` obecnie nadpisuje `grid-template-columns` na 3 kolumny (bez slotu badge'a) — po redesignie sekcja roczna zawiera tier (okrągłe rocznice mają badge), więc `.cal-year-row` wraca do tego samego template'u co `.cal-event-row` i ta reguła override'a może zostać usunięta.

## CLAUDE.md

Sekcja „Calendar widget (zakładka „cal")" wymaga aktualizacji:

- Wymienić obecny opis listy na opis almanachu (header, hero, strip, week groups, list, year‑only).
- Zaktualizować spis sub‑komponentów (`MonthHero`, `MonthStrip`, `WeekGroup`, `EventRow`, `YearOnlySection`, `CalendarEmpty`; usunąć `TodayCard`).
- Wzmianka, że logika danych (`buildCalendarEvents`, `anniversaryTier`) pozostaje bez zmian — przyszłe edycje w nią nie trafiają.
- Wzmianka o nowych tokenach `--cal-hero-*`, `--cal-tier-*-edge`, `--cal-strip-*`, `--cal-kind-*-ink`.
- Sekcja „Adding new event types" pozostaje aktualna (rozszerzanie `buildCalendarEvents`).

## Ryzyka

1. **Pasek dni może wyglądać sparsly w miesiącach o niskiej gęstości dat dziennych.** Dane mają ~29 birth + ~7 death = ~36 wydarzeń dziennych w roku, rozproszonych. Niektóre miesiące mogą mieć 0–2 kropek na 31 dni — pasek wtedy odgrywa rolę „liniału" bez treści. Mitigacja: cyfry dnia same z siebie dają rytm; jeśli pasek będzie pusty, możemy ukryć go dla danego miesiąca (`monthEvents.length === 0` → bez stripu).
2. **Hero pojawiający się ~co tydzień** — kryteria mogą być za rzadkie (tier 25+ jest stosunkowo dostępne dla rocznic urodzin: każda osoba dożywa co najmniej kilku ×25). Trzeba zliczyć w danych i być może podnieść próg do tier 50, jeśli hero staje się codzienny. Decyzja po wdrożeniu: jeśli hero jest > 50% dni, podnieść próg.
3. **Większe miniatury wymagają portretów.** Dla osób bez `PHOTOS[id]?.thumb` (większość) musi być spójny fallback. Sprawdzić, jak `PersonDetail` rozwiązuje brak portretu i przenieść analogiczny komponent.

## Otwarte pytania

Brak — decyzje projektowe potwierdzone w sesji brainstorm:

- Kierunek: editorial almanac (vs grid kalendarzowy, vs year‑at‑a‑glance ribbon).
- Trigger heroa: tylko okrągłe rocznice (tier ≥ 25).
- Karta „Dziś" znika jako osobny blok; rolę przejmuje hero + wyróżnienie wiersza.
- Lista grupowana po tygodniach.

## Akceptacja

Spec gotowy do recenzji autora. Po akceptacji → `writing-plans` tworzy plan implementacji rozbity na etapy:

1. Tokeny + style fundamentalne (CSS).
2. `MonthHeader` + nawigacja (refaktor istniejących).
3. `MonthHero` + helper `pickHeroEvent`.
4. `MonthStrip` (statyczny, bez interakcji), potem klik‑skoki + flash.
5. `WeekGroup` + nowy `EventRow`.
6. Nowe badge'y tier.
7. `YearOnlySection` rebuild.
8. `CalendarEmpty` z sugestią.
9. Usunięcie `TodayCard` + nieużywanych reguł CSS.
10. Aktualizacja `CLAUDE.md`.
