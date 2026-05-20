# Birthday Easter Egg Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wyświetlić złoty pasek z urodzinowym powiadomieniem na karcie osoby, gdy dziś są jej urodziny.

**Architecture:** Trzy zmiany w jednym pliku `Drzewo_rodzinne_STALKA_v5.html`: (1) style CSS dla `.bday-banner`, (2) stała `BDAY_HINTS` + helper `isBirthdayToday` w sekcji modułowej, (3) logika + JSX w komponencie `PersonDetail`.

**Tech Stack:** React 18 (Babel standalone), CSS OKLCH z hex fallback, jeden plik HTML bez buildu.

---

### Task 1: CSS — style `.bday-banner`

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html:569-570`

Nie ma test runnera — weryfikacja przez `open`/`python3 -m http.server` i inspekcję wizualną po Task 3.

- [ ] **Krok 1: Dodaj style OKLCH po linii 569 (`.person-card .pc-age { ... }`)**

Wstaw po linii 569, przed pustą linią 570:

```css
  .bday-banner {
    background: var(--gold-soft);
    border-bottom: 1px solid oklch(0.84 0.07 85);
    padding: 9px 22px;
    display: flex;
    align-items: center;
    gap: 9px;
  }
  @supports not (color: oklch(0 0 0)) {
    .bday-banner { border-bottom-color: #d4b87a; }
  }
  .bday-banner .bday-emoji { font-size: 17px; flex-shrink: 0; line-height: 1; }
  .bday-banner .bday-msg { display: flex; flex-direction: column; gap: 1px; }
  .bday-banner .bday-msg strong { font-size: 13px; font-weight: 700; color: var(--warm-ink); line-height: 1.3; }
  .bday-banner .bday-msg .bday-note { font-size: 11.5px; color: var(--ink-3); font-style: italic; }
```

- [ ] **Krok 2: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "feat: add .bday-banner CSS for birthday easter egg"
```

---

### Task 2: JS — stała `BDAY_HINTS` i helper `isBirthdayToday`

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html:1561` (po `WEDDING_PHOTOS`)

- [ ] **Krok 1: Dodaj po bloku `WEDDING_PHOTOS` (po linii 1561, przed komentarzem `/* ---------- helpers ---------- */`)**

```js
const BDAY_HINTS = [
  "Zdążyłeś/aś zadzwonić? 😉",
  "Napisałeś/aś już życzenia? 📱",
  "Nie zapomnij złożyć życzeń! 🎉",
];

const isBirthdayToday = (p) => {
  if (p.death || !p.birth?.date) return false;
  const parts = p.birth.date.split("-");
  if (parts.length < 3) return false;
  const today = new Date();
  return parseInt(parts[1], 10) === today.getMonth() + 1
      && parseInt(parts[2], 10) === today.getDate();
};
```

- [ ] **Krok 2: Commit**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "feat: add BDAY_HINTS and isBirthdayToday helper"
```

---

### Task 3: JSX — baner w `PersonDetail`

**Files:**
- Modify: `Drzewo_rodzinne_STALKA_v5.html:2156` (hook) i `~2180` (JSX)

- [ ] **Krok 1: Dodaj dwie linie po `const photoSrc` (linia 2156) w `PersonDetail`**

Po linii `const photoSrc = photo?.thumb || null;` dodaj:

```js
  const isBirthday = isBirthdayToday(p);
  const [bdayHint] = useState(() => BDAY_HINTS[Math.floor(Math.random() * BDAY_HINTS.length)]);
```

- [ ] **Krok 2: Dodaj JSX banera po `</div>` zamykającym `pc-head` (linia ~2180)**

Po bloku `</div>` zamykającym `pc-head` (czyli po `      </div>` na ok. linii 2180) wstaw:

```jsx
      {isBirthday && (
        <div className="bday-banner">
          <span className="bday-emoji">🎂</span>
          <div className="bday-msg">
            <strong>Dziś urodziny {p.firstName}!</strong>
            <span className="bday-note">{bdayHint}</span>
          </div>
        </div>
      )}
```

- [ ] **Krok 3: Weryfikacja wizualna**

Uruchom:
```bash
python3 -m http.server 8000
```
Otwórz `http://localhost:8000/Drzewo_rodzinne_STALKA_v5.html`.

Aby przetestować bez czekania na prawdziwe urodziny — tymczasowo zmień `isBirthdayToday` by zwracała `true` dla wybranej osoby, sprawdź wygląd, cofnij zmianę.

Oczekiwany wynik: złoty pasek z `🎂 Dziś urodziny <imię>!` i losowym tekstem poniżej, pojawia się między `pc-head` a notatkami/zdjęciem.

- [ ] **Krok 4: Commit końcowy**

```bash
git add Drzewo_rodzinne_STALKA_v5.html
git commit -m "feat: birthday easter egg — show banner on person's birthday"
```
