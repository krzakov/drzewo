# Design: Easter egg — urodzinowy baner na karcie osoby

**Data:** 2026-05-20  
**Plik docelowy:** `Drzewo_rodzinne_STALKA_v5.html`

## Cel

Gdy użytkownik otworzy kartę osoby, która **dziś ma urodziny**, aplikacja wyświetla dyskretny złoty pasek z gratulacjami i losowym podpowiednikiem — zachęcającym do złożenia życzeń. Funkcja ma charakter easter egga: pojawia się tylko raz na rok, tylko przy właściwej osobie.

## Warunek wyświetlenia

Baner pojawia się gdy **wszystkie** z poniższych są prawdziwe:

1. Osoba żyje — brak `p.death`
2. `birth.date` istnieje i ma precyzję co najmniej dzień+miesiąc (format `YYYY-MM-DD`, długość ≥ 7 znaków z myślnikami, możliwe parsowanie miesiąca i dnia)
3. Dzisiejszy miesiąc (1–12) i dzień (1–31) zgadzają się z miesiącem i dniem z `birth.date`

Datę bieżącą pobieramy przez `new Date()` w momencie renderowania — brak buforowania (odświeżenie strony po północy pokaże właściwy stan).

## Losowanie tekstu

Stała modułowa zdefiniowana przy `INFORMAL_FAMILIES` / `PHOTOS`:

```js
const BDAY_HINTS = [
  "Zdążyłeś/aś zadzwonić? 😉",
  "Napisałeś/aś już życzenia? 📱",
  "Nie zapomnij złożyć życzeń! 🎉",
];
```

W `PersonDetail` — dwie linie na początku komponentu, przed `return`:

```js
const isBirthday = isBirthdayToday(p);
const [bdayHint] = useState(() => BDAY_HINTS[Math.floor(Math.random() * BDAY_HINTS.length)]);
```

`useState` wywoływany **bezwarunkowo** (reguły hooków). Losowanie następuje raz przy montowaniu — zmiana osoby montuje nowy komponent i losuje nowy tekst. Baner renderowany jest dopiero gdy `isBirthday` jest `true`.

## Umiejscowienie w JSX

Pasek wstawiamy w `PersonDetail` bezpośrednio po zamknięciu `</div>` bloku `pc-head` (linia ~2138), przed `{p.notes && ...}`:

```jsx
{bdayHint && (
  <div className="bday-banner">
    <span className="bday-emoji">🎂</span>
    <div className="bday-msg">
      <strong>Dziś urodziny {p.firstName}!</strong>
      <span className="bday-note">{bdayHint}</span>
    </div>
  </div>
)}
```

## Style CSS

Dodajemy do bloku `<style>` (sekcja `.person-card` / `.pc-*`, ok. linia 538). Wymagane dwie wersje: OKLCH w `:root` i hex w bloku `@supports not (color: oklch(...))`.

### OKLCH (do `:root` / sekcji głównej)

```css
.bday-banner {
  background: oklch(0.94 0.04 85);      /* --gold-soft */
  border-bottom: 1px solid oklch(0.84 0.07 85);
  padding: 9px 22px;
  display: flex;
  align-items: center;
  gap: 9px;
}
.bday-banner .bday-emoji { font-size: 17px; flex-shrink: 0; line-height: 1; }
.bday-banner .bday-msg { display: flex; flex-direction: column; gap: 1px; }
.bday-banner .bday-msg strong {
  font-size: 13px;
  font-weight: 700;
  color: oklch(0.36 0.09 40);           /* --warm-ink */
  line-height: 1.3;
}
.bday-banner .bday-msg .bday-note {
  font-size: 11.5px;
  color: oklch(0.62 0.012 50);          /* --ink-3 */
  font-style: italic;
}
```

### Hex fallback (do bloku `@supports not`)

```css
.bday-banner { background: #f3e9cc; border-bottom: 1px solid #d4b87a; padding: 9px 22px; display: flex; align-items: center; gap: 9px; }
.bday-banner .bday-emoji { font-size: 17px; flex-shrink: 0; line-height: 1; }
.bday-banner .bday-msg { display: flex; flex-direction: column; gap: 1px; }
.bday-banner .bday-msg strong { font-size: 13px; font-weight: 700; color: #804930; line-height: 1.3; }
.bday-banner .bday-msg .bday-note { font-size: 11.5px; color: #8a8175; font-style: italic; }
```

## Logika pomocnicza

Prosta funkcja (inline lub jako stała) sprawdzająca czy dziś są urodziny:

```js
const isBirthdayToday = (p) => {
  if (p.death || !p.birth?.date) return false;
  const parts = p.birth.date.split("-");
  if (parts.length < 3) return false;
  const today = new Date();
  return parseInt(parts[1], 10) === today.getMonth() + 1
      && parseInt(parts[2], 10) === today.getDate();
};
```

## Zakres zmian

| Co | Gdzie |
|----|-------|
| Stała `BDAY_HINTS` (3 elementy) | Sekcja stałych modułowych (~linia 1570) |
| Funkcja `isBirthdayToday` | Sekcja helperów (~linia 1568) |
| `bdayHint` przez `useState` | Wnętrze `PersonDetail` (~linia 2111) |
| JSX banerek | `PersonDetail`, po `</div>` pc-head (~linia 2138) |
| Style OKLCH | Blok `<style>`, sekcja `.person-card` |
| Style hex fallback | Blok `@supports not (color: oklch(...))` |

## Poza zakresem

- Obsługa rocznic ślubu (brak `marriage.date` w danych)
- Powiadomienia push / przypomnienia
- Personalizacja tekstu per-osoba
