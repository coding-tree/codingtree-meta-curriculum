// Run: npm install, potem npm test
// Gra w każdą grę tak jak uczeń: klika przyciski i sprawdza, co widać.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { buildPages, hint } from "./build-fundamenty.mjs";

const root = new URL("../", import.meta.url);
const content = JSON.parse(readFileSync(new URL("fundamenty/tresc.json", root), "utf8"));
const pages = buildPages(content);
const script = readFileSync(new URL("fundamenty/gry.js", root), "utf8");
const logika = content.sections.find((s) => s.slug === "logika");
const plain = (text) => text.replace(/\s+/g, " ").trim();

// before: zmiany w oknie przeglądarki, zanim ruszy gra
function open(address, before = () => {}) {
  const url = new URL(address, "https://meta.codingtree.pl/fundamenty/gry/");
  const { window } = new JSDOM(pages[`${url.pathname.slice(1)}index.html`], { url: url.href, runScripts: "outside-only" });
  before(window);
  window.eval(script);
  const { document } = window;
  const buttons = (area = ".play") => [...document.querySelectorAll(`${area} button`)];
  return {
    window, document, buttons,
    text: (area = ".play") => plain(document.querySelector(area).textContent),
    heading: (area = ".play") => document.querySelector(`${area} h3`).textContent,
    click(label, area) {
      const found = buttons(area).find((b) => b.textContent === label);
      assert.ok(found, `no button "${label}", there are: ${buttons(area).map((b) => b.textContent)}`);
      found.click();
    },
    choose(slug) {
      const pick = document.getElementById("dzial");
      pick.value = slug;
      pick.dispatchEvent(new window.Event("change"));
    },
  };
}

// Odpowiada na wszystkie pytania; good(i) mówi, czy na i-te dobrze. Zwraca pojęcia po kolei.
function answerAll(game, good) {
  const asked = [];
  for (let i = 0; game.document.querySelector(".play .question"); i++) {
    const question = game.document.querySelector(".play .question").textContent;
    const li = [...game.document.querySelectorAll(".quiz li")].find((n) => n.textContent === question);
    const name = li.dataset.name;
    const options = game.buttons(".play .options");
    assert.equal(new Set(options.map((b) => b.textContent)).size, 4, "four different answers");
    assert.equal(options.filter((b) => b.textContent === name).length, 1, "one of them is right");
    options.find((b) => (b.textContent === name) === good(i)).click();
    assert.ok(options.every((b) => b.disabled), "one answer per question");
    assert.equal(options.find((b) => b.classList.contains("right")).textContent, `${name} ✓`);
    assert.ok(game.text(".play [role=status]").startsWith(good(i) ? "Dobrze!" : `To ${name}.`));
    asked.push(name);
    game.buttons(".play [role=status]")[0].click();
  }
  return asked;
}

test("quiz: counts right answers and repeats only the wrong ones", () => {
  const game = open("co-to-za-pojecie/#logika");
  const asked = answerAll(game, (i) => i >= 2);
  assert.deepEqual([...asked].sort(), logika.concepts.map((c) => c.name).sort(), "each concept of the section once");
  assert.equal(game.heading(), `Wynik: ${asked.length - 2} z ${asked.length}`);
  const mistakes = [...game.document.querySelectorAll(".mistakes a")];
  assert.deepEqual(mistakes.map((a) => a.textContent), asked.slice(0, 2));
  for (const a of mistakes) assert.match(a.getAttribute("href"), /^\.\.\/\.\.\/dzialy\/logika\/#/);
  game.click("Powtórz błędne");
  assert.deepEqual(answerAll(game, () => true).sort(), asked.slice(0, 2).sort());
  assert.equal(game.heading(), "Wynik: 2 z 2");
  assert.match(game.text(), /Wszystko dobrze!/);
});

test("quiz: ten questions from all sections, and the hint for the right concept", () => {
  const game = open("co-to-za-pojecie/");
  const question = game.document.querySelector(".play .question").textContent;
  const li = [...game.document.querySelectorAll(".quiz li")].find((n) => n.textContent === question);
  const concept = content.sections.flatMap((s) => s.concepts).find((c) => c.name === li.dataset.name);
  game.click("Podpowiedź");
  assert.ok(game.text().includes(plain(`Analogia: ${hint(concept)}`)));
  assert.equal(answerAll(game, () => true).length, 10);
});

test("flashcards: remember what you know, also after coming back", () => {
  const game = open("fiszki/#logika");
  const total = logika.concepts.length;
  const first = game.heading();
  game.click("Pokaż wyjaśnienie");
  assert.ok(game.text().includes(plain(logika.concepts.find((c) => c.name === first).explain)));
  game.click("Umiem");
  assert.match(game.text(), new RegExp(`Umiesz 1 z ${total}`));
  const saved = game.window.localStorage.getItem("fundamenty-umiem");
  const later = open("fiszki/#logika", (w) => w.localStorage.setItem("fundamenty-umiem", saved));
  assert.match(later.text(), new RegExp(`Umiesz 1 z ${total}`));
  const left = later.heading();
  later.click("Pokaż wyjaśnienie");
  later.click("Jeszcze nie");
  const seen = [];
  while (later.heading() !== "Umiesz wszystkie!") {
    seen.push(later.heading());
    later.click("Pokaż wyjaśnienie");
    later.click("Umiem");
  }
  assert.ok(!seen.includes(first), "a known card does not come back");
  assert.equal(seen.at(-1), left, "a card you do not know comes back at the end");
  later.click("Zacznij od nowa");
  assert.match(later.text(), new RegExp(`Umiesz 0 z ${total}`));
});

test("flashcards work without access to browser storage", () => {
  const game = open("fiszki/#logika", (w) => Object.defineProperty(w, "localStorage", { get() { throw new Error("blocked"); } }));
  game.click("Pokaż wyjaśnienie");
  game.click("Umiem");
  assert.match(game.text(), /Umiesz 1 z/);
});

test("word chain: stops on forbidden words and lets a good explanation through", () => {
  const game = open("lancuch-pojec/");
  const write = (text) => {
    const field = game.document.querySelector("textarea");
    field.value = text;
    field.dispatchEvent(new game.window.Event("input"));
  };
  const name = game.heading();
  const words = [...game.document.querySelectorAll(".play .forbidden li")].map((li) => li.textContent);
  assert.equal(words.length, 3);
  game.click("Porównaj");
  assert.match(game.text(".alert"), /Najpierw napisz/);
  for (const word of [name.replace(/\(.*/, ""), ...words]) {
    write(`Xyz ${word} xyz`);
    game.click("Porównaj");
    assert.match(game.text(".alert"), /^Zakazane: /, word);
    assert.ok(game.document.querySelector("textarea"), `${word}: still writing`);
  }
  write("Xyz xyz");
  assert.equal(game.text(".alert"), "");
  game.click("Porównaj");
  const concept = content.sections.flatMap((s) => s.concepts).find((c) => c.name === name);
  assert.ok(game.text().includes("Xyz xyz") && game.text().includes(plain(concept.explain)));
  game.click("Następne pojęcie");
  assert.notEqual(game.heading(), name);
});

test("word chain in a group: 60 seconds, a point only for a guessed word", () => {
  let now = 0, tick;
  const game = open("lancuch-pojec/", (w) => {
    w.Date.now = () => now;
    w.setInterval = (f) => { tick = f; return 1; };
    w.clearInterval = () => { tick = undefined; };
  });
  game.click("Start: 60 sekund", ".timer");
  game.click("Zgadnięte", ".timer");
  game.click("Pomiń", ".timer");
  game.click("Zgadnięte", ".timer");
  now = 59_000;
  tick();
  assert.equal(game.text(".clock"), "1");
  now = 60_000;
  tick();
  assert.equal(game.heading(".timer"), "Koniec czasu! Punkty: 2");
  assert.equal(tick, undefined, "the clock stops");
  game.click("Następna drużyna", ".timer");
  assert.equal(game.text(".clock"), "60");
});

test("build a system: every set comes up, with its elements and example", () => {
  const game = open("buduj-system/");
  const seen = new Set();
  for (const _ of content.systems) {
    const system = content.systems.find((s) => s.title === game.heading());
    seen.add(system.title);
    assert.deepEqual([...game.document.querySelectorAll(".play .words li")].map((li) => li.textContent), system.elements);
    assert.ok(!game.text().includes(plain(system.example)), "the example waits for a click");
    game.click("Pokaż przykład");
    assert.ok(game.text().includes(plain(system.example)));
    game.click("Inny zestaw");
  }
  assert.equal(seen.size, content.systems.length);
});

test("scientist and programmer: each answer shows after its own click", () => {
  const game = open("naukowiec-i-programista/");
  const p = content.phenomena.find((x) => x.title === game.heading());
  assert.ok(!game.text().includes(plain(p.science)) && !game.text().includes(plain(p.code)));
  game.click("Pokaż: naukowiec");
  assert.ok(game.text().includes(plain(p.science)) && !game.text().includes(plain(p.code)));
  game.click("Pokaż: programista");
  assert.ok(game.text().includes(plain(p.code)));
  game.click("Inne zjawisko");
  assert.notEqual(game.heading(), p.title);
});

test("the chosen section filters the cards and goes to the print page and back", () => {
  for (const [address, link] of [["fiszki/", ".paper a"], ["fiszki/druk/", ".tools a"]]) {
    const game = open(address);
    const visible = () => [...game.document.querySelectorAll(".sheet section[data-section]")].filter((n) => !n.hidden).map((n) => n.dataset.section);
    assert.equal(visible().length, content.sections.length);
    game.choose("logika");
    assert.deepEqual(visible(), ["logika"], address);
    assert.equal(game.window.location.hash, "#logika");
    assert.ok(game.document.querySelector(link).href.endsWith("/#logika"), address);
    game.choose("");
    assert.equal(visible().length, content.sections.length);
    assert.equal(game.window.location.hash, "");
  }
});

test("an unknown section in the address means all sections", () => {
  assert.equal(open("fiszki/#nie-ma-takiego").document.getElementById("dzial").value, "");
});

test("every print page starts without a game, and its button prints", () => {
  for (const g of content.games) {
    let printed = 0;
    const page = open(`${g.slug}/druk/`, (w) => { w.print = () => { printed++; }; });
    page.document.querySelector("[data-print]").click();
    assert.equal(printed, 1, g.slug);
  }
});
