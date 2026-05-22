---
title: Statystyki — urodzenia wg miesiąca i proporcje płci wg pokoleń
date: 2026-05-22
status: approved
target_file: Drzewo_rodzinne_STALKA_v5.html
---

# Statystyki — urodzenia wg miesiąca i proporcje płci wg pokoleń

## Streszczenie

Dodaj dwa nowe panele do zakładki **„Statystyki"**:

1. **Urodzenia wg miesiąca** — histogram 12 słupków pokazujący, w jakich miesiącach roku rodzili się członkowie rodu (tylko osoby z pełną datą `YYYY-MM-DD`).
2. **Proporcje płci** — pojedynczy panel łączący dwie skale: nagłówek z liczbą kobiet i mężczyzn (oraz procentami), a pod nim po jednym poziomym pasku składanym na każde pokolenie, dzielonym na segmenty F/M z liczbami wewnątrz.

Cel: lepiej wykorzystać dane miesięczne (obecnie ignorowane wszędzie poza zakładką Kalendarz) i dać czytelnikowi obraz demograficznego kształtu rodu, którego średnia długości życia ani „top 5" nie pokazuje.

## Realia danych

Z `<script id="family-data">` (line 1088):

- `birth.date` ma format `YYYY`, `YYYY-MM-DD` lub jest nieobecne. Dla histogramu miesięcy używamy **tylko** wpisów `YYYY-MM-DD` (year-only nie ma miesiąca i nie wolno go cicho wpychać do stycznia).
- `gender` to `"M"` lub `"F"` (model nie przewiduje innych wartości). Defensywnie pomijamy wpisy z brakiem lub inną wartością — w praktyce zero takich.
- `GENERATION[id]` (wyliczane w `computeGenerations`) przypisuje numer pokolenia także małżonkom wżenionym (przez "pull-in" do pokolenia partnera). Korzystamy z tej samej semantyki co istniejący wykres „Liczebność pokoleń", żeby liczby się zgadzały między panelami.

## Zakres

**In scope**

- Dwa nowe panele w komponencie `Stats` (line 5171), wstawione do siatki `chart-grid`.
- Rozszerzenie `STATS` (IIFE, line 5072) o nowe pola: `monthData`, `monthKnownCount`, `genderTotals`, `genderByGen`.
- Stała modułowa `POLISH_MONTHS_SHORT` (3-literowe skróty mianownikowe) — albo reuse, jeśli już istnieje, albo dodanie obok `POLISH_MONTHS_NOMINATIVE`.
- Nowe klasy CSS w bloku `<style>` dla pasków proporcji płci (OKLCH + hex fallback).
- Aktualizacja `CLAUDE.md`: krótka wzmianka w sekcji „App architecture" o nowych panelach + ewentualnie sekcja „Stats" jeśli zaczyna mieć sens (do oceny na końcu).

**Out of scope**

- Pozostałe stats z listy A–E z brainstormu (rozkład długości życia, krzywa populacji, etc.) — odrębne iteracje.
- Wybór koloru per-słupek (jednolity `--moss` dla całego histogramu miesięcy).
- Filtrowanie wg generacji / linii / żyjący-vs-zmarli — bez dodatkowych kontrolek; pokazujemy `ALL_INDIVIDUALS`, spójnie z istniejącymi panelami w `Stats`.

## Architektura

### Rozszerzenie `STATS`

W IIFE pod `STATS` (line 5072) dodajemy obliczenia po istniejącym bloku `parentAges`:

```js
// Miesiące urodzeń — tylko pełne daty
let monthKnownCount = 0;
const monthCounts = Array(12).fill(0);
all.forEach(p => {
  const d = p.birth?.date;
  if (typeof d !== "string" || d.length < 7) return;
  // YYYY-MM lub YYYY-MM-DD; oba mają miesiąc na pozycji 5-6
  const m = parseInt(d.slice(5, 7), 10);
  if (m >= 1 && m <= 12) { monthCounts[m - 1]++; monthKnownCount++; }
});
const monthData = POLISH_MONTHS_SHORT.map((label, i) => ({ label, count: monthCounts[i] }));

// Proporcje płci — ogólne i wg pokoleń
const genderTotals = { F: 0, M: 0 };
const genderByGenMap = {}; // gen -> { F, M }
all.forEach(p => {
  const g = p.gender;
  if (g !== "F" && g !== "M") return;
  genderTotals[g]++;
  const gen = GENERATION[p.id];
  if (gen == null) return;
  if (!genderByGenMap[gen]) genderByGenMap[gen] = { F: 0, M: 0 };
  genderByGenMap[gen][g]++;
});
const genderByGen = Object.keys(genderByGenMap)
  .map(g => parseInt(g, 10))
  .sort((a, b) => a - b)
  .map(g => ({
    gen: g,
    label: `Pok. ${g}`,
    F: genderByGenMap[g].F,
    M: genderByGenMap[g].M,
    total: genderByGenMap[g].F + genderByGenMap[g].M,
  }));
```

Te wartości dołączamy do obiektu zwracanego z IIFE (line 5163–5168).

**Decyzja: `YYYY-MM` bez dnia**. Aktualnie nie ma takich wpisów w danych, ale parser dopuszcza je dla bezpieczeństwa (`length >= 7`). To kosztuje nic i chroni przed regresją, gdyby ktoś dodał wpis bez dnia.

**Decyzja: liczyć wszystkich**, nie tylko `desc`. Dwa istniejące wykresy temporalne („dekady" i „pokolenia") liczą `all`; spójność > selektywność.

### Stała `POLISH_MONTHS_SHORT`

```js
const POLISH_MONTHS_SHORT = [
  "sty", "lut", "mar", "kwi", "maj", "cze",
  "lip", "sie", "wrz", "paź", "lis", "gru"
];
```

Wstawiona obok istniejącej `POLISH_MONTHS_NOMINATIVE` (dodanej przy redesignie Kalendarza). Krótkie etykiety, bo przy szerokości jednej kolumny `chart-grid` (~1/3 szerokości panelu Stats) pełne nazwy się nie mieszczą w `BarChart`.

### Panel „Urodzenia wg miesiąca"

W `Stats` (po panelu „Liczebność pokoleń", przed „Wiek rodzica…"):

```jsx
<div className="panel">
  <h3 style={{padding:"18px 20px 0"}}>Urodzenia wg miesiąca</h3>
  <div style={{padding:"0 14px 18px"}}>
    <BarChart
      data={monthData}
      valueKey="count"
      labelKey="label"
      color="var(--moss)"
      height={240}
      xLabel="miesiąc urodzenia"
      yLabel="liczba osób"
    />
    <div style={{fontSize:11, color:"var(--ink-3)", padding:"8px 6px 0"}}>
      wśród {monthKnownCount} {plurPersons(monthKnownCount)} ze znanym dniem urodzin
    </div>
  </div>
</div>
```

Helper `plurPersons(n)` — analog `plurYears`/`plurEvents`:

```js
const plurPersons = (n) => {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a === 1) return "osoba";
  if (b >= 2 && b <= 4 && (a < 12 || a > 14)) return "osoby";
  return "osób";
};
```

### Panel „Proporcje płci"

Pojedynczy panel z dwoma sekcjami: nagłówek liczbowy i pasek per pokolenie.

```jsx
<div className="panel panel-pad">
  <h3 style={{marginBottom: 14}}>Proporcje płci</h3>

  {/* Headline */}
  <div className="gender-totals">
    <div className="gender-total gender-total--f">
      <span className="dot"/>
      <span className="gender-label">Kobiety</span>
      <span className="gender-count">{genderTotals.F}</span>
      <span className="gender-pct">{pctOf(genderTotals.F, genderTotals.F + genderTotals.M)}%</span>
    </div>
    <div className="gender-total gender-total--m">
      <span className="dot"/>
      <span className="gender-label">Mężczyźni</span>
      <span className="gender-count">{genderTotals.M}</span>
      <span className="gender-pct">{pctOf(genderTotals.M, genderTotals.F + genderTotals.M)}%</span>
    </div>
  </div>

  {/* Per-generation stacked bars */}
  <div className="gender-bars">
    {genderByGen.map(row => (
      <div key={row.gen} className="gender-bar-row">
        <div className="gender-bar-label">{row.label}</div>
        <div className="gender-bar">
          {row.F > 0 && (
            <div className="gender-bar-seg gender-bar-seg--f" style={{flex: row.F}}>
              <span>{row.F}</span>
            </div>
          )}
          {row.M > 0 && (
            <div className="gender-bar-seg gender-bar-seg--m" style={{flex: row.M}}>
              <span>{row.M}</span>
            </div>
          )}
        </div>
        <div className="gender-bar-total">{row.total}</div>
      </div>
    ))}
  </div>
</div>
```

Helper `pctOf(n, total)`:

```js
const pctOf = (n, total) => (total > 0 ? Math.round((n / total) * 100) : 0);
```

Dodawany lokalnie w pliku tylko, jeśli już go nie ma. Pozostaje module-level (jak `plurYears` itd.).

### Decyzje wizualne

- **Kolory**: F = `var(--rose)`, M = `var(--cool)`. Spójne z dot-style w panelu „Wiek rodzica przy narodzinach dziecka" (line 5234, 5242).
- **Sortowanie pokoleń**: rosnąco po numerze (Pok. I, II, III, …). Tak jak istniejący wykres „Liczebność pokoleń" (`genData`, line 5084 — sortuje wg `Number(g)` ascending).
- **Co pokazać w segmencie**: liczba absolutna (np. „12") jeśli się mieści, ukryta jeśli segment jest za wąski. `overflow: hidden` na segmencie i `font-size: 11px` powinno wystarczyć. Alternatywa (procent) — odrzucona, bo headline już niesie procenty, a w paskach interesuje nas pokolenie *jako kohorta* z konkretnym N.
- **Total po prawej**: liczba osób w pokoleniu — niesie kontekst skali (Pok. III może mieć 80 osób, a Pok. I = 2).

### Placement w `chart-grid`

Aktualnie `chart-grid` (line 5214) ma `gridTemplateColumns:"1fr 1fr 1fr"` i `gridAutoFlow:"row dense"`. Obecne panele:

1. Urodzenia w kolejnych dekadach (1 col)
2. Liczebność pokoleń (1 col)
3. Wiek rodzica przy narodzinach (span 2)
4. Najpopularniejsze imiona (1 col)
5. Najczęstsze nazwiska (1 col)
6. Najdłuższe życia (1 col)
7. Najliczniejsze potomstwo (1 col)
8. Granice w czasie (1 col)

Po dodaniu:

- **Urodzenia wg miesiąca** — wstawiona zaraz po „Liczebność pokoleń". Pierwszy rząd brzmi temporalnie: dekady → pokolenia → miesiące. Logiczna progresja.
- **Proporcje płci** — wstawiona tuż przed „Najpopularniejsze imiona" — żeby panele kompozycyjne (płeć / imiona / nazwiska) szły obok siebie.

### Helpery: nowe / wykorzystane

| Helper | Status | Uwagi |
|---|---|---|
| `POLISH_MONTHS_SHORT` | **nowy** | obok `POLISH_MONTHS_NOMINATIVE` |
| `plurPersons(n)` | **nowy** | wzorowany na `plurYears` |
| `pctOf(n, total)` | **nowy** | trywialny, module-level |
| `BarChart` | reuse | bez zmian |
| `GENERATION` | reuse | bez zmian |

## Stylowanie

Nowe klasy CSS w bloku `<style>` (`/* === Stats === */`, line 1267). Reuse istniejących zmiennych OKLCH (`--rose`, `--cool`, `--moss`, `--paper-2`, `--line`, `--ink`, `--ink-3`), więc nowe fallbacki hex nie są potrzebne.

```css
/* Proporcje płci */
.gender-totals {
  display: flex;
  gap: 24px;
  padding: 4px 0 18px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 14px;
}
.gender-total {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.gender-total .dot {
  width: 8px; height: 8px; border-radius: 50%;
  align-self: center;
}
.gender-total--f .dot { background: var(--rose); }
.gender-total--m .dot { background: var(--cool); }
.gender-label {
  font-size: 12px; color: var(--ink-3);
  text-transform: uppercase; letter-spacing: 0.08em;
}
.gender-count {
  font-family: var(--serif);
  font-size: 22px;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}
.gender-pct {
  font-size: 12px;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
}

.gender-bars {
  display: flex; flex-direction: column; gap: 8px;
}
.gender-bar-row {
  display: grid;
  grid-template-columns: 56px 1fr 36px;
  gap: 10px;
  align-items: center;
}
.gender-bar-label {
  font-size: 12px; color: var(--ink-3);
  font-variant-numeric: tabular-nums;
}
.gender-bar {
  display: flex;
  height: 22px;
  border-radius: 6px;
  overflow: hidden;
  background: var(--paper-2);
}
.gender-bar-seg {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: white;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  white-space: nowrap;
  min-width: 0;
}
.gender-bar-seg--f { background: var(--rose); }
.gender-bar-seg--m { background: var(--cool); }
.gender-bar-total {
  font-size: 12px; color: var(--ink-3);
  text-align: right;
  font-variant-numeric: tabular-nums;
}
```

**Kontrast tekstu na segmentach**: `--rose` i `--cool` powinny dać wystarczający kontrast z białym dla 11 px regularnego tekstu. Jeśli nie — fallback na `var(--paper)` (kremowy biały). Sprawdzę wizualnie w runtime.

## Edge cases

1. **Brak pełnych dat urodzin w danych** — `monthKnownCount === 0`, słupki wszystkie zerowe. Jeśli `BarChart` nie obsługuje zerowej skali, dodać sub-tekst „brak danych" zamiast subhintu.
2. **Pokolenie z samymi mężczyznami (lub kobietami)** — segment przeciwnej płci nie renderuje się (warunek `row.F > 0`/`row.M > 0`). Pasek wygląda jak jednolity kolor. To OK.
3. **Pokolenie z 0 osobami** — nie pojawia się w `genderByGen` (klucz nie istnieje w `genderByGenMap`). Bezpieczne.
4. **Bardzo wąskie segmenty (np. F=1 vs M=80)** — liczba „1" może się nie zmieścić wizualnie. CSS `overflow: hidden` + `min-width: 0` zachowuje proporcje; liczba ucina się, pasek pozostaje proporcjonalny. Akceptowalne.
5. **Daty `YYYY-MM` bez dnia (currently 0 wpisów)** — `slice(5,7)` działa poprawnie, miesiąc zalicza się.

## Plan testowania (ręczny)

1. Otwórz `Drzewo_rodzinne_STALKA_v5.html` (lub przez `python3 -m http.server 8000`).
2. Przejdź do zakładki „Statystyki".
3. **Urodzenia wg miesiąca**: widzimy 12 zielonych słupków z etykietami `sty…gru`. Suma słupków = wartość w sub-hincie. Sprawdź ręcznie 2–3 wpisy (np. Anna Stalka 1902-05-20 powinna trafić do `maj`).
4. **Proporcje płci — headline**: liczby F + M = całkowita liczba osób w drzewie (= `all.length`, headline „Cała rodzina" na górze). Procenty sumują do 100.
5. **Proporcje płci — paski**: liczba pasków = liczba różnych pokoleń (= liczba kolumn w panelu „Liczebność pokoleń"). Dla każdego pokolenia segmenty F+M = wartość w panelu „Liczebność pokoleń" dla tego samego pokolenia.
6. **Layout**: panele integrują się z `chart-grid`, nie psują flow innych paneli.
7. **Responsywność**: zwęź okno do ~900px. Sprawdź, że nazwy miesięcy `sty…gru` się nie nakładają.

## Aktualizacje `CLAUDE.md`

Jedna mała wstawka, np. w „App architecture":

> Zakładka „Statystyki" zawiera m.in. histogram urodzeń wg miesiąca (`monthData` w `STATS`, wymaga pełnej daty `YYYY-MM-DD`) i pasek proporcji płci wg pokoleń (`genderByGen` w `STATS`, korzysta z `GENERATION` tak samo jak wykres liczebności pokoleń).

Bez nowej, dużej sekcji — to tylko dwa panele.

## Decyzje deferred

- Klikalność słupków miesięcznych (np. otwarcie filtrowanej listy „osoby urodzone w maju") — możliwa kolejna iteracja, nie teraz.
- Splitting słupków miesięcy wg płci (kolorowanie F/M wewnątrz każdego słupka) — odrzucone; zwiększa szum, nie wnosi nowej historii ponad to, co już pokazują dwa osobne panele.
- Filtr „tylko potomkowie Jana i Anny" — odrzucone, spójność z istniejącymi panelami statystyk.
