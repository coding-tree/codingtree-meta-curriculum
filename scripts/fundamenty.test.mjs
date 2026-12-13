// Run: node --test scripts/*.test.mjs
// Podstrony fundamentów są generowane z fundamenty/tresc.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildPages } from "./build-fundamenty.mjs";

const root = new URL("../", import.meta.url);
const content = JSON.parse(readFileSync(new URL("fundamenty/tresc.json", root), "utf8"));
const pages = buildPages(content);

test("committed pages match tresc.json (run: node scripts/build-fundamenty.mjs)", () => {
  for (const [path, html] of Object.entries(pages)) {
    assert.ok(existsSync(new URL(path, root)), `${path} is missing`);
    assert.equal(readFileSync(new URL(path, root), "utf8"), html, `${path} is out of date`);
  }
  const dir = new URL("fundamenty/", root);
  const folders = readdirSync(dir).filter((f) => statSync(new URL(f, dir)).isDirectory());
  const expected = Object.keys(pages).map((p) => p.split("/")).filter((p) => p.length === 3).map((p) => p[1]);
  assert.deepEqual(folders.sort(), expected.sort(), "folder without a page in tresc.json");
});

test("every section has its own page with all its concepts", () => {
  assert.equal(content.sections.length, 14);
  assert.equal(content.sections.flatMap((s) => s.concepts).length, 80);
  for (const s of content.sections) {
    const html = pages[`fundamenty/${s.slug}/index.html`];
    assert.ok(html, s.slug);
    assert.match(html, new RegExp(`<title>${s.title} — Fundamenty myślenia`));
    for (const c of s.concepts) assert.equal(html.split(`id="${c.slug}"`).length, 2, `${s.slug}#${c.slug}`);
  }
});

test("addresses use only a-z, 0-9 and hyphens", () => {
  for (const s of content.sections)
    for (const slug of [s.slug, ...s.concepts.map((c) => c.slug)]) assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("every local link leads to a file", () => {
  for (const [path, html] of Object.entries(pages)) {
    for (const [, href] of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
      if (/^https?:/.test(href)) continue;
      let target = new URL(href, new URL(path, root));
      if (target.href.endsWith("/")) target = new URL("index.html", target);
      assert.ok(existsSync(fileURLToPath(target)), `${path}: ${href}`);
    }
  }
});
