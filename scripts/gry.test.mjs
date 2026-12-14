// Run: node --test scripts/*.test.mjs
// Gry: każda ma wersję dla jednej osoby, dla grupy i do druku.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { buildPages, clue, hint } from "./build-fundamenty.mjs";

const root = new URL("../", import.meta.url);
const content = JSON.parse(readFileSync(new URL("fundamenty/tresc.json", root), "utf8"));
const pages = buildPages(content);
const page = (slug) => pages[`fundamenty/gry/${slug}/index.html`];
const all = content.sections.flatMap((s) => s.concepts);
const count = (html, text) => html.split(text).length - 1;

test("every game has its page: alone, in a group and for printing", () => {
  assert.equal(content.games.length, 5);
  for (const g of content.games) {
    assert.ok(pages["fundamenty/gry/index.html"].includes(`href="${g.slug}/"`), g.slug);
    for (const part of [`data-game="${g.slug}"`, 'class="sheet"', 'href="druk/"', 'src="../../gry.js"', "Gra dla jednej osoby", "W grupie"])
      assert.ok(page(g.slug).includes(part), `${g.slug}: ${part}`);
  }
  assert.ok(existsSync(new URL("fundamenty/gry.js", root)));
});

test("every game has a separate page with its cards, ready to print", () => {
  const cards = (html) => html.split('<div class="sheet')[1].split("<script")[0].replace(/^[^>]*>/, "");
  for (const g of content.games) {
    const print = pages[`fundamenty/gry/${g.slug}/druk/index.html`];
    assert.ok(print, g.slug);
    for (const part of ['class="sheet visible"', "data-print", 'href="../"', 'src="../../../gry.js"', g.group.rules])
      assert.ok(print.includes(part), `${g.slug}: ${part}`);
    assert.equal(cards(print), cards(page(g.slug)), `${g.slug}: same cards as in the game`);
  }
});

test("quiz and flashcards have every concept", () => {
  assert.equal(count(page("co-to-za-pojecie"), "data-name="), all.length);
  assert.equal(count(page("fiszki"), "data-name="), all.length);
});

// Osobna reguła niż w generatorze (stems), żeby błąd w generatorze nie ukrył się przed testem.
// Patrzy też na nazwy w nawiasach. Słowo „nie” jest w każdym tekście, więc niczego nie zdradza.
const lettersOf = (text) => text.toLowerCase().match(/\p{L}+/gu) ?? [];
const giveaways = (text, name) => lettersOf(text).filter((w) => lettersOf(name).some((n) =>
  n.length >= 8 ? w.startsWith(n.slice(0, 5)) : n.length >= 4 ? w.startsWith(n.slice(0, 4)) : n.length === 3 && n !== "nie" && w === n));

test("the rule for giveaways finds the name in other forms", () => {
  assert.deepEqual(giveaways("Wniosek: pokonasz go. Z wnioskiem.", "Wniosek"), ["wniosek", "wnioskiem"]);
  assert.deepEqual(giveaways("To bug!", "Błąd (bug)"), ["bug"]);
  assert.deepEqual(giveaways("Pokonasz jednym ciosem.", "Wniosek"), []);
});

test("neither a quiz question nor its hint gives away the name", () => {
  for (const c of all)
    for (const text of [clue(c), hint(c)]) {
      assert.deepEqual(giveaways(text, c.name), [], `${c.name}: ${text}`);
      assert.ok(lettersOf(text).length >= 6, `${c.name}: too little left: ${text}`);
    }
  const shown = [...page("co-to-za-pojecie").matchAll(/data-hint="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(shown, all.map((c) => hint(c).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")));
});

test("every quiz question is different", () => {
  assert.equal(new Set(all.map(clue)).size, all.length);
});

test("each section has enough concepts for a question with wrong answers", () => {
  for (const s of content.sections) assert.ok(s.concepts.length >= 4, s.slug);
});

test("word cards have three forbidden words, none of them the name", () => {
  const cards = all.filter((c) => c.forbidden);
  assert.ok(cards.length >= 30);
  assert.equal(count(page("lancuch-pojec"), "data-name="), cards.length);
  for (const c of cards) {
    assert.equal(new Set(c.forbidden).size, 3, c.name);
    for (const w of c.forbidden) {
      assert.ok(w.trim(), `${c.name}: empty word`);
      assert.deepEqual(giveaways(w, c.name.replace(/\(.*/, "")), [], `${c.name}: the name is already forbidden`);
    }
  }
});

test("systems have ten different elements, and the example uses each of them", () => {
  for (const s of content.systems) {
    assert.equal(new Set(s.elements).size, 10, s.title);
    const example = s.example.toLowerCase();
    for (const e of s.elements) for (const w of e.split(" "))
      assert.ok(example.includes(w.slice(0, w.length > 5 ? 4 : 3)), `${s.title}: ${e}`);
  }
});

test("every phenomenon has both answers", () => {
  assert.ok(content.phenomena.length >= 12);
  for (const p of content.phenomena) assert.ok(p.title && p.science && p.code, p.title);
});

test("every section leads to its own quiz and flashcards", () => {
  for (const s of content.sections)
    for (const game of ["co-to-za-pojecie", "fiszki"]) {
      assert.ok(pages[`fundamenty/dzialy/${s.slug}/index.html`].includes(`href="../../gry/${game}/#${s.slug}"`), s.slug);
      assert.ok(page(game).includes(`<option value="${s.slug}">`), s.slug);
    }
});
