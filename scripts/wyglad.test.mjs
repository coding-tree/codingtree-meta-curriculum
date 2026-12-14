// Run: node --test scripts/*.test.mjs
// Strona główna i mapa pasów wyglądają tak samo jak fundamenty: wspólny styl, fonty i górna linia.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildPages } from "./build-fundamenty.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const fonts = (html) => [...html.matchAll(/fonts\.googleapis\.com\/css2\?[^"')]+/g)].map((m) => m[0]);
const reference = fonts(read("fundamenty/index.html"));

for (const [path, css] of [["index.html", "fundamenty/styl.css"], ["meta-struktura/index.html", "../fundamenty/styl.css"]]) {
  test(`${path} uses the shared look`, () => {
    const html = read(path);
    assert.ok(html.includes(`<link rel="stylesheet" href="${css}">`), "shared stylesheet");
    assert.deepEqual(fonts(html), reference, "same fonts, nothing else");
    assert.match(html, /<div class="site">/);
    assert.match(html, /<body style="--deep: #[0-9a-f]{6}; --dim: #[0-9a-f]{6}">/);
    assert.doesNotMatch(html, /Outfit|Fira Code|DM Mono/);
  });
}

const css = read("fundamenty/styl.css");
const [screen, paper] = css.split("@media print {");
const pages = buildPages(JSON.parse(read("fundamenty/tresc.json")));

test("every class on the pages and in the games has a style", () => {
  const used = new Set();
  for (const html of Object.values(pages))
    for (const [, names] of html.matchAll(/class="([^"]+)"/g)) names.split(/\s+/).filter(Boolean).forEach((n) => used.add(n));
  for (const [, name] of read("fundamenty/gry.js").matchAll(/classList\.add\("(\w+)"\)|className: "(\w+)"/g)) if (name) used.add(name);
  const bare = [...used].filter((n) => !new RegExp(`\\.${n}(?![\\w-])`).test(css));
  // Te trzy są tylko uchwytami dla skryptu.
  assert.deepEqual(bare.sort(), ["code", "science", "together"]);
});

test("cards are hidden in the game and visible on the print page", () => {
  assert.match(screen, /\.sheet \{ display: none; \}/);
  assert.match(screen, /\.sheet\.visible \{ display: block;/);
});

test("on paper there is only the content: no menus, buttons or games", () => {
  assert.ok(paper, "styl.css has print styles");
  const hidden = [...paper.matchAll(/([^{}]+)\{ display: none[^}]*\}/g)].flatMap((m) => m[1].split(",").map((s) => s.trim()));
  for (const part of [".site", ".bar", ".pager", ".solo", ".timer", ".paper", ".tools"]) assert.ok(hidden.includes(part), part);
  assert.match(paper, /details::details-content \{ content-visibility: visible;/, "concepts are open on paper");
});
