# Kalendarz — przeprojektowanie na układ „bento all-photo" (V6)

**Status:** zatwierdzone do implementacji
**Data:** 2026-05-22
**Plik:** `Drzewo_rodzinne_STALKA_v5.html` (zakładka „Kalendarz")
**Referencja wizualna:** `Kalendarz_redesign_demo.html` (warianty ①–⑦, wybrany: ⑥)

## 1. Cel

Obecny widok Kalendarza składa się z cienkich poziomych wierszy zgrupowanych po tygodniach (1-7, 8-14…) z miniaturką 56×56 obok tekstu. Wizualnie wygląda na pustawy, mimo że dane są bogate. Przeprojektowanie zmienia układ na **bento** — siatkę 4-kolumnową fotograficznych kafelków, w której najważniejsza rocznica miesiąca zajmuje 2×2, a pozostałe wydarzenia stoją w jednolitych kwadratowych kartach. Cel: gęstsza prezentacja, więcej miejsca dla zdjęć, czytelniejsza hierarchia.

Warstwa danych nie zmienia się — wszystkie zmiany są w prezentacji.

## 2. Co znika

W obrębie sekcji „Kalendarz" w `Drzewo_rodzinne_STALKA_v5.html`:

**Komponenty:**
- `WeekGroup` — etykiety tygodniowe („1-7", „8-14"…) przestają mieć sens w bento.
- `EventRow` — 5-kolumnowy wiersz (data | ikona | thumb | tekst | badge) zostaje zastąpiony przez `EventTile`.
- Helper `groupEventsByWeek()` — niewywoływany po zmianie, do usunięcia.

**CSS (do usunięcia):**
- `.cal-list`, `.cal-event-row`, `.cal-event-row--today`, `.cal-event-day`, `.cal-event-month`, `.cal-event-kind`, `.cal-event-text`, `.cal-text-body`, `.cal-event-desc`
- `.cal-week-label`
- `.cal-year-row` (zastąpione przez kompaktowy pasek pigułek)
- `.cal-thumb`, `.cal-thumb-initial` (zastąpione przez nowe klasy kafelka)

## 3. Co powstaje (lub się zmienia)

### 3.1 `MonthBento` (zastępuje `MonthSection`)

Pojedynczy kontener `<div class="cal-bento">` zawierający siatkę CSS 4×N i renderujący:

1. **Hero (warunkowo)** — jeśli `pickHeroEvent(...)` zwraca event ≥ tier 25, hero ląduje jako 2×2 kafelek na początku siatki. Brak osobnego komponentu na zewnątrz bento — hero jest pierwszym dzieckiem siatki.
2. **Pozostałe wydarzenia z datą dzienną** — w kolejności rosnącej po dniu, z tie-breakerem identycznym jak teraz (birth przed death, potem rok ASC).
3. Wydarzenie, które zostało hero, jest **wykluczone** z reszty siatki (nie pojawia się dwa razy).

Brak grupowania po tygodniu. Brak nagłówków sekcji wewnątrz bento.

### 3.2 `EventTile` (nowy komponent)

Pojedynczy kafelek w bento. Struktura DOM:

```jsx
<div
  className={`cal-tile cal-tile--${kind}${isToday ? " cal-tile--today" : ""}`}
  role="button"
  tabIndex={0}
  onClick={() => onSelect(person.id)}
  onKeyDown={onActivate(() => onSelect(person.id))}
  aria-label={`${descriptionText} – otwórz profil`}
>
  {tier && <span className={`cal-tile-badge cal-anniv-tier-${tier}`}>{yearsAgo}</span>}
  <div className="cal-tile-img">
    {photoSrc
      ? <img src={photoSrc} alt="" loading="lazy"/>
      : <span className="cal-tile-init">{initial}</span>}
  </div>
  <div className="cal-tile-body">
    <div className="cal-tile-day">
      <span className="d">{day}</span>
      <span className="mo">{POLISH_MONTHS_GENITIVE[viewMonth - 1]}</span>
    </div>
    <div className="cal-tile-name">{displayName(person)}</div>
    <div className="cal-tile-desc">{descriptionText}</div>
  </div>
</div>
```

`descriptionText` to krótki opis konstruowany inline w tym samym stylu co dziś (np. `${yearsAgo}. rocznica urodzin` / `${yearsAgo}. rocznica śmierci` / `${yearsAgo}. urodziny` dla żywych), bez nowego helpera. `role="button" tabIndex={0}` + `onKeyDown={onActivate(...)}` to wzorzec zgodny z istniejącym `MonthHero` i `EventRow` w obecnym kodzie.

Klasy stanu:
- `cal-tile--birth` / `cal-tile--death` — koloruje wyłącznie liczbę dnia (`.d`) tokenem `--cal-kind-birth-ink` / `--cal-kind-death-ink`. Brak osobnej kropki/ikony — tekst opisu („rocznica urodzin" / „rocznica śmierci") niesie tę informację jednoznacznie.
- `cal-tile--today` — ciepłe tło paska body (`--cal-hero-bg` + `--cal-hero-border`) plus mały pill „Dziś" w lewym górnym rogu zdjęcia.

Badge (gdy `anniversaryTier(yearsAgo) !== null`) leży absolutnie w prawym górnym rogu obszaru zdjęcia, z lekkim cieniem, by był czytelny niezależnie od jasności fotografii. Używa istniejących tokenów `.cal-anniv-tier-100 / -50 / -25 / -5` — bez nowych tokenów.

Zdjęcie ma `aspect-ratio: 1/1` — kontener jest zawsze kwadratowy. Thumbnaile w `PHOTOS` są kwadratowymi crop'ami (zgodnie z konwencją projektu), więc `object-fit: cover` nie wprowadza dodatkowego przycięcia. Brak zdjęcia → duża inicjała serif (`var(--serif)`) na tle `--paper-3`.

### 3.3 `MonthHero` (przekształcony)

Pozostaje funkcjonalnie tym samym komponentem (event-pickiem, eyebrow tekst „Dziś mija" / „W tym miesiącu mija", lifeDates, badge), ale **zmienia układ wewnętrzny** z dotychczasowego „zdjęcie z lewej (80–100 px) + tekst po prawej" na „kwadratowe zdjęcie na całej szerokości u góry + pasek body pod spodem". Zmiany konkretne:

- Klasa kontenera zmienia się z `cal-hero` na `cal-tile cal-tile--hero` (plus `cal-tile--birth` / `cal-tile--death`).
- W siatce CSS hero dostaje `grid-column: span 2; grid-row: span 2`.
- Wewnętrzna struktura: kwadratowe zdjęcie u góry (zajmuje pełną szerokość 2 kolumn — rzeczywista wielkość zależy od szerokości panelu, ale zawsze 1:1), poniżej pasek body wypełniający pozostałą wysokość 2 row-tracków siatki, z `eyebrow`, `headline`, `when`, `lifeDates`, `badge`.
- Renderowany jako pierwsze dziecko `cal-bento`, nie jako osobny element nad bento (tak jak teraz).

### 3.4 `YearOnlySection` (restyling)

Zachowuje logikę (filtr `isRoundAnniversary`, sortowanie malejąco po `yearsAgo` z tie-breakerem alfabetycznym), ale prezentacja zmienia się na **kompaktowy pasek pigułek** pod bento:

```jsx
<section className="cal-yearonly">
  <h4 className="cal-yearonly-h">Okrągłe rocznice — tylko rok</h4>
  <div className="cal-yearonly-row">
    {yearOnlyEvents.map(e => (
      <button className="cal-yearonly-pill">
        <span className="av">{photo or initial}</span>
        <strong className="nm">{displayName(person)}</strong>
        <span className="meta">{tier-text} · {year}</span>
        <span className="b cal-anniv-tier-{tier}">{yearsAgo}</span>
      </button>
    ))}
  </div>
</section>
```

Pigułka = avatar 30×30 (okrąg) + imię (serif) + tekst opisu + badge. Nie zajmuje pełnej szerokości — pigułki układają się w `flex-wrap: wrap`.

### 3.5 `CalendarEmpty`

Logika i tekst bez zmian. Lekki restyling: szerszy padding, większy serif w nagłówku, link do następnego niepustego miesiąca pozostaje. Pojawia się tylko gdy `monthEvents.length === 0 && yearOnlyEvents.length === 0`.

## 4. Co się nie zmienia

- `Calendar` (stan miesiąca/roku, nawigacja, obsługa klawiszy strzałek) — niezmieniony.
- `MonthHeader` (pasek z tytułem miesiąca + podtytuł „N wydarzeń · M okrągłych rocznic" + pigułki nawigacji) — niezmieniony.
- `buildCalendarEvents()`, `pickHeroEvent()`, `anniversaryTier()`, `isRoundAnniversary()`, `findNextNonEmptyMonth()` — niezmienione.
- Logika dat (`formatDate`, `POLISH_MONTHS_GENITIVE`, `POLISH_MONTHS_NOMINATIVE`, `plurYears`, `plurEvents`) — niezmienione.
- `PHOTOS` mapa i konwencja `thumb` (kwadratowy crop) — niezmienione.

## 5. CSS — nowe tokeny i klasy

**Nowych tokenów nie wprowadzamy.** Wszystkie kolory pochodzą z istniejących `--cal-*`, `--paper-*`, `--ink-*`, `--cal-tier-*-edge` i `--cal-hero-*`. Konwencja OKLCH + hex fallback w `@supports not (color: oklch(1 0 0))` zostaje.

**Nowe klasy:**
- `.cal-bento` — grid `repeat(4, 1fr)`, `grid-auto-rows: 342px`, `gap: 14px`
- `.cal-tile` — flex column, `overflow: hidden`, border + radius, hover state
- `.cal-tile--hero` — `grid-column: span 2; grid-row: span 2`, ciepłe tło (`--cal-hero-bg`)
- `.cal-tile--today` — ciepły pasek body + pill „Dziś"
- `.cal-tile--birth` / `.cal-tile--death` — kolor liczby dnia
- `.cal-tile-img`, `.cal-tile-init`, `.cal-tile-body`, `.cal-tile-day`, `.cal-tile-name`, `.cal-tile-desc`, `.cal-tile-badge`
- `.cal-yearonly`, `.cal-yearonly-h`, `.cal-yearonly-row`, `.cal-yearonly-pill`

## 6. Responsywność

W obecnym kodzie Calendar żyje wewnątrz panelu, którego szerokość zależy od viewportu. Reguły:

- **≥ 700 px wewnątrz panelu:** 4 kolumny, hero 2×2.
- **440 – 699 px:** 2 kolumny, hero `grid-column: span 2; grid-row: span 2` (zajmuje cały górny rząd 2×2). Małe kafelki 2 w rzędzie.
- **< 440 px:** 1 kolumna, hero `grid-column: span 1; grid-row: span 2` (kwadratowe zdjęcie + body), małe kafelki jeden pod drugim. Sekcja roczna i tak była `flex-wrap`.

Breakpointy realizujemy klasycznymi `@media (max-width: …)` w bloku `<style>`, zgodnie z istniejącą konwencją projektu (np. obecny `@media (max-width: 520px)` przy `.cal-hero`). Container queries nie są używane w projekcie i nie wprowadzamy ich tutaj.

## 7. Stany krawędziowe i decyzje projektowe

- **Brak hero w danym miesiącu** (`pickHeroEvent` zwraca `null`, czyli żadne wydarzenie nie ma tier-25+): bento renderuje się **bez hero**. Nie awansujemy żadnego wydarzenia na „mini-hero". Kafelki układają się w jednolitej siatce 4-kolumnowej.
- **Brak wydarzeń z datą dzienną, ale są tylko-rok:** bento się nie renderuje, sekcja roczna tak. Komponent `CalendarEmpty` nie pojawia się (rocznice tylko-rok się liczą).
- **Brak czegokolwiek:** renderuje się `CalendarEmpty` (jak dotąd).
- **Dziś bez wydarzeń:** brak osobnego widgetu „dziś" (zgodnie z aktualną logiką — to wybór z V6, nie V7). Dziś jest sygnalizowane wyłącznie przez klasę `cal-tile--today` na kafelku gdy dziś rzeczywiście ma wydarzenie i widok pokazuje bieżący miesiąc.
- **Brak zdjęcia w PHOTOS:** kafelek pokazuje dużą serif inicjałę w kwadracie. Wizualnie odróżnia się od kafelków ze zdjęciem — to jest akceptowane jako naturalne odzwierciedlenie luki w danych.
- **Hero bez zdjęcia:** ten sam fallback (inicjała), ale skala fontu wyraźnie większa, by wypełnić cały kwadratowy obszar hero (np. `font-size: 96px` lub `font-size: clamp(64px, 14vw, 120px)` — szczegół do dostrojenia w implementacji).

## 8. Strefa zmian w pliku

W `Drzewo_rodzinne_STALKA_v5.html`:

| Strefa | Linie (przybliżone) | Zmiany |
|---|---|---|
| `<style>` blok | ok. 1382 – 1600 (sekcja `/* === Calendar (zakładka „cal") === */`) | Usunięcie starych klas (3.0), dodanie nowych (5). |
| Helpers Kalendarza | ok. 3916 – 3940 | Usunięcie `groupEventsByWeek` (niewywoływane). `pickHeroEvent`, `anniversaryTier`, `isRoundAnniversary`, `findNextNonEmptyMonth` zostają. |
| `MonthHero` | ok. 4144 – 4202 | Restrukturyzacja: zmiana klas, kwadratowe zdjęcie u góry zamiast okrągłego z boku, body strip pod spodem. |
| `MonthHeader` | ok. 4205 – 4248 | Bez zmian. |
| `Calendar` | ok. 4250 – 4365 | Usunięcie renderowania `<MonthHero>` jako osobnego elementu nad bento — hero ląduje wewnątrz `MonthBento`. Usunięcie odwołań do `WeekGroup`. |
| `MonthSection` | (do zastąpienia) | Zastąpiony przez `MonthBento`. |
| `EventRow` / `WeekGroup` | (do usunięcia) | Usunięte. |
| `YearOnlySection` | (do restylingu) | Logika ta sama, markup nowy (pigułki). |

## 9. Co po implementacji

Po zatwierdzeniu zmian i sprawdzeniu wizualnym w przeglądarce:

1. Aktualizacja sekcji „Calendar widget (zakładka „cal")" w `CLAUDE.md` — opis nowej struktury komponentów, nowych klas CSS, regul responsywnych, decyzji o usunięciu `WeekGroup` i `EventRow`.
2. Usunięcie pliku `Kalendarz_redesign_demo.html` z katalogu głównego repo (był tylko referencją wizualną).

## 10. Poza zakresem

- Zmiany w `buildCalendarEvents` (np. nowe typy wydarzeń — śluby z `families[].marriage.date`, gdyby kiedyś istniały).
- Osobna sekcja „Dziś" na samej górze (wariant 7 z demo — odrzucony).
- Tryb „nadchodzące rocznice" przekraczający miesiąc (wariant 3 z demo — odrzucony).
- Animacje wejścia/wyjścia kafelków przy zmianie miesiąca.
- Mobilna dolna nawigacja zakładek (jest oddzielnym tematem).
