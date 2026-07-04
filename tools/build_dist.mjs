#!/usr/bin/env node
/**
 * Buduje wersję "dist" albumu: transpiluje JSX -> zwykły JS raz, na maszynie
 * autora, zamiast w przeglądarce każdego odbiorcy (Babel standalone potrafi
 * zająć kilka sekund na starszym telefonie).
 *
 * Użycie:  node tools/build_dist.mjs
 * Wynik:   Drzewo_rodzinne_STALKA_v6_dist.html  (obok pliku źródłowego)
 *
 * Plik źródłowy (z JSX) pozostaje jedynym miejscem edycji - dist generujemy
 * ponownie po każdej zmianie, przed wysłaniem rodzinie.
 *
 * Skrypt działa też jako weryfikacja składni: błąd JSX przerywa build
 * z czytelnym komunikatem zamiast "wiecznego ekranu ładowania" w przeglądarce.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const SRC = join(root, "Drzewo_rodzinne_STALKA_v6.html");
const OUT = join(root, "Drzewo_rodzinne_STALKA_v6_dist.html");

// Ta sama wersja Babela, którą ładuje strona - wynik transpilacji identyczny.
// Hash SRI = ten sam, którym strona pinuje babel.min.js z unpkg; weryfikujemy
// pobrany plik przed wykonaniem.
const BABEL_VERSION = "7.29.0";
const BABEL_SRI_SHA384 = "m08KidiNqLdpJqLq95G/LEi8Qvjl/xUYll3QILypMoQ65QorJ9Lvtp2RXYGBFj1y";
const BABEL_LOCAL = join(here, "babel.min.js");
const BABEL_URL = `https://unpkg.com/@babel/standalone@${BABEL_VERSION}/babel.min.js`;

const sha384b64 = (buf) => createHash("sha384").update(buf).digest("base64");

if (!existsSync(BABEL_LOCAL)) {
  console.log(`Pobieram @babel/standalone@${BABEL_VERSION} (jednorazowo)...`);
  const res = await fetch(BABEL_URL);
  if (!res.ok) throw new Error(`Nie udało się pobrać Babela: HTTP ${res.status}`);
  const body = Buffer.from(await res.arrayBuffer());
  const got = sha384b64(body);
  if (got !== BABEL_SRI_SHA384) {
    throw new Error(`Suma SHA-384 pobranego Babela nie zgadza się z SRI strony:\n  oczekiwano ${BABEL_SRI_SHA384}\n  otrzymano  ${got}`);
  }
  mkdirSync(here, { recursive: true });
  writeFileSync(BABEL_LOCAL, body);
}

// Weryfikacja także lokalnej kopii - chroni przed podmianą pliku na dysku.
{
  const got = sha384b64(readFileSync(BABEL_LOCAL));
  if (got !== BABEL_SRI_SHA384) {
    throw new Error(`tools/babel.min.js nie przechodzi weryfikacji SRI (sha384-${got}). Usuń plik - zostanie pobrany ponownie.`);
  }
}

const require = createRequire(import.meta.url);
const Babel = require(BABEL_LOCAL);

const html = readFileSync(SRC, "utf8");

const APP_OPEN = '<script type="text/babel" data-presets="react" id="app-script">';
const APP_CLOSE = "</" + "script>";
const start = html.indexOf(APP_OPEN);
if (start === -1) throw new Error("Nie znaleziono znacznika app-script w pliku źródłowym.");
const codeStart = start + APP_OPEN.length;
const end = html.indexOf(APP_CLOSE, codeStart);
const jsx = html.slice(codeStart, end);

console.log(`Transpiluję ${(jsx.length / 1024).toFixed(0)} KB JSX...`);
const { code } = Babel.transform(jsx, {
  presets: ["react"],
  // Bez kompresji - plik ma pozostać czytelny do debugowania w przeglądarce.
  compact: false,
});

let out =
  html.slice(0, start) +
  '<script id="app-script">' +
  code +
  "\n" + APP_CLOSE +
  html.slice(end + APP_CLOSE.length);

// Usuń ładowanie Babela z CDN i pusty skrypt-glue - w dist są zbędne.
out = out.replace(/^\s*<script src="https:\/\/unpkg\.com\/@babel\/standalone[^\n]*\n/m, "");
out = out.replace(/^\s*<script type="text\/babel" data-presets="react">\s*\n[^\n]*\n\s*<\/script>\s*\n/m, "");

writeFileSync(OUT, out);
console.log(`OK → ${OUT} (${(out.length / 1024).toFixed(0)} KB)`);
