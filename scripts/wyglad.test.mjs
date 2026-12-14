// Run: node --test scripts/*.test.mjs
// Strona główna i mapa pasów wyglądają tak samo jak fundamenty: wspólny styl, fonty i górna linia.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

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
