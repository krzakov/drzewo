---
title: Portrait photos for root ancestors (Level 2)
date: 2026-05-15
status: approved
target_file: Drzewo_rodzinne_STALKA_v5.html
---

# Portrait photos for Jan & Anna Stalka — Level 2

## Summary

Display portrait photographs of the two root ancestors, **I001 (Jan Stalka)** and **I002 (Anna Stalka)**, inside the `PersonDetail` slide-over sheet. Use the level-2 processed PNGs under `zdjecia/` as the default rendition. Levels 1 (original) and 3 (highest processing) will ship later as a separate "switch rendition" feature and must be accommodated by the data model now but not implemented.

## Scope

**In scope**
- Render portrait above the existing `pc-head` block in `PersonDetail` when a photo is registered for the displayed person.
- Register level-2 photos for I001 and I002.
- Style the photo block consistently with the existing OKLCH palette.
- Update `CLAUDE.md` to document the `zdjecia/` dependency, the `PHOTOS` map, and that `v5` is the active file (v4 is legacy).

**Out of scope**
- Portraits on tree cards (descendant tree or ancestor mini-graph). The tree layout is calibrated by `measureCard` for Lora 14.5px and would need geometry rework.
- Rendition switching UI (levels 1/3). Data shape supports them; UI ships separately.
- Lightbox, zoom, or full-screen view.
- Photos for any individual other than I001 and I002.

## Asset strategy

External file references, not base64. Paths are relative to the HTML file:

- `zdjecia/janstalka_2.png` (1254×1254 PNG, ~1.9 MB)
- `zdjecia/annastalka_2.png` (1254×1254 PNG, ~2.0 MB)

Rationale: each level-2 PNG is ~2 MB. Inlining as base64 would add ~5 MB to the HTML (and ~15 MB once levels 1 and 3 ship). External references keep the HTML small and let the browser cache, lazy-load, and parallelize image fetches.

Consequence: the HTML file is no longer literally self-contained. The `zdjecia/` folder must ship alongside the HTML. When opened via `file://`, modern browsers permit relative image loads from the same directory; the existing fallback advice in `CLAUDE.md` (`python3 -m http.server`) remains the workaround for any browser that blocks local references.

## Data model

A static `PHOTOS` map at module top, keyed by individual ID. Per-individual values are objects with optional `l1`/`l2`/`l3` slots so future levels slot in cleanly:

```js
const PHOTOS = {
  I001: { l2: "zdjecia/janstalka_2.png" },
  I002: { l2: "zdjecia/annastalka_2.png" },
};
```

Lookup helper (inline in the component, no module-level helper needed):

```js
const photoSrc = PHOTOS[p.id]?.l2 || null;
```

Placement in the file: directly after the existing `INFORMAL_FAMILIES` constant, near the top of the React app script (line ~1100–1110 region in v5; verify exact line during implementation).

No change to the `<script id="family-data">` JSON island. Photo data is intentionally code, not data — the JSON island is the rendered output of `Drzewo_genealogiczne.md` and shouldn't carry presentation-layer asset paths.

## UI placement and styling

Render a new `pc-photo` block as the **first child** of `<div className="panel person-card">` in `PersonDetail`, *above* the back button and `pc-head`. Render only when `photoSrc` is truthy.

Layout sketch:

```
┌─ PersonDetail sheet ──────────────┐
│         ┌───────────────┐         │   ← new pc-photo
│         │   portrait    │         │     ~240px square,
│         └───────────────┘         │     rounded, soft frame
│  [Wstecz]                         │
│  Mężczyzna · Pokolenie 1          │   ← existing pc-head
│  Jan Stalka                       │
│  1875 – 1948 · przeżył 73 lata    │
│  …                                │
└───────────────────────────────────┘
```

JSX shape:

```jsx
{photoSrc && (
  <div className="pc-photo">
    <img
      src={photoSrc}
      alt={`Portret: ${p.firstName} ${p.lastName}`}
      loading="lazy"
    />
  </div>
)}
```

CSS (added near `.pc-head` rules in the style block):

```css
.pc-photo {
  display: flex;
  justify-content: center;
  padding: 22px 22px 0;
}
.pc-photo img {
  width: 100%;
  max-width: 240px;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--paper);
  box-shadow: var(--shadow-lg);
}
```

Notes on the styling choices:
- `aspect-ratio: 1/1` reserves space before the image decodes, preventing layout shift when the sheet opens.
- `max-width: 240px` keeps the portrait visually balanced against the existing `pc-head` typography without dominating the sheet on wide layouts (`sheet.wide`).
- Reusing `var(--line)`, `var(--paper)`, and `var(--shadow-lg)` keeps the photo frame visually consistent with other panels and chips.
- No hover/click affordance in v1; the cursor stays default. Lightbox can be added later without changing the markup shape.

## Behavior

- Only persons with an entry in `PHOTOS` render the block. All other persons render `PersonDetail` exactly as today.
- The block does not affect the back button, `AncestorGraph`, or any other section.
- `loading="lazy"` defers the network request until the sheet opens.
- `alt` text is Polish, matching the rest of the UI: `"Portret: Jan Stalka"`, `"Portret: Anna Stalka"`.

## Touchpoints in `Drzewo_rodzinne_STALKA_v5.html`

1. **CSS**: add `.pc-photo` and `.pc-photo img` rules in the style block, adjacent to existing `.pc-head` / `.person-card` rules.
2. **Module constants**: add `PHOTOS` near `INFORMAL_FAMILIES`.
3. **JSX**: insert the conditional `<div className="pc-photo">…</div>` as the first child inside `<div className="panel person-card">` in `PersonDetail` (currently begins at line 1613 in v5).
4. **`CLAUDE.md`**: add a short section documenting the `zdjecia/` dependency and the `PHOTOS` map. Update the "what this is" paragraph to reference `v5` as active and note `v4` as legacy.

## Testing

No automated test infrastructure exists. Manual verification:

1. Open `Drzewo_rodzinne_STALKA_v5.html` in a browser (file:// and via `python3 -m http.server`).
2. Click Jan Stalka in any view → confirm portrait renders above the name in the sheet.
3. Click Anna Stalka → same check.
4. Click any other person (e.g., a grandchild) → confirm sheet renders without a photo block and without extra whitespace at the top.
5. Resize to mobile width → confirm the portrait scales gracefully and doesn't break sheet padding.
6. Toggle dark / light system theme (the app has no dark mode, but the OKLCH palette should still render) → confirm the frame border and shadow remain legible.
7. Open the browser console → confirm no 404s or CORS errors for the image paths.

## Risks and mitigations

- **Browsers blocking `file://` image loads.** Some browsers refuse local image refs under `file://`. Mitigation: the existing `CLAUDE.md` already recommends `python3 -m http.server`. We will reference that recommendation in the new doc section.
- **CLAUDE.md drift.** The doc currently says v4 is the only file. Update it as part of this change so future Claude sessions target v5 from the start.
- **Image sizing on narrow viewports.** Mitigated by `max-width: 240px` and the responsive sheet layout (existing `.sheet` rules adapt by width).

## Future extensions (not built now)

- A small renditions selector inside `pc-photo` (l1 / l2 / l3) once levels 1 and 3 are wired.
- Click-to-lightbox using the full-resolution rendition.
- Portraits on tree cards (requires `measureCard` recalibration and is a separate spec).
- A generic "media" section for non-portrait photos (documents, family scenes) — would shift this away from a single `PHOTOS` map toward a richer media schema.
