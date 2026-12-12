// Run: node --test scripts/*.test.mjs
// meta-struktura shows the official belt ladder with the modules attached.
// No dependencies: the data blocks are read out of the page source and
// evaluated as plain JS literals.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../meta-struktura/index.html", import.meta.url), "utf8");

function literal(name, open, close) {
  const start = html.indexOf(`const ${name} = ${open}`);
  assert.notEqual(start, -1, `${name} not found in meta-struktura/index.html`);
  const end = html.indexOf(`\n${close};`, start);
  const body = html.slice(start + `const ${name} = `.length, end + 2);
  return new Function(`return ${body};`)();
}

// Copied from ctdojo-curriculum/curriculum-map.json at commit 2503778: id, name, skill, ageBand.
const OFFICIAL_RANKS = [
  ["belt.baby-bird.how-a-computer-thinks", "Baby Bird", "Jak myśli komputer", "explorer"],
  ["belt.white.first-programs", "Biały pas", "Pierwsze programy", "explorer"],
  ["belt.orange.games-with-logic", "Pomarańczowy pas", "Gry z logiką", "explorer"],
  ["belt.orange-blue.devices-and-messages", "Pas pomarańczowy z niebieskim paskiem", "Urządzenia i wiadomości", "builder"],
  ["belt.blue.first-real-language", "Niebieski pas", "Pierwszy prawdziwy język", "builder"],
  ["belt.blue-yellow.finding-your-way", "Pas niebieski z żółtym paskiem", "Jak odnaleźć się w komputerze", "builder"],
  ["belt.yellow.tools-and-secrets", "Żółty pas", "Narzędzia, które działają razem, i tajemnice", "creator"],
  ["belt.yellow-green.scripts-and-history", "Pas żółty z zielonym paskiem", "Skrypty i historia", "creator"],
  ["belt.green.the-web", "Zielony pas", "Strony internetowe", "creator"],
  ["belt.green-brown.networks", "Pas zielony z brązowym paskiem", "Sieci", "developer"],
  ["belt.brown.servers-and-apps", "Brązowy pas", "Serwery i aplikacje", "developer"],
  ["belt.brown-gold.defence", "Pas brązowy ze złotym paskiem", "Obrona", "developer"],
  ["belt.black.ship-it-safely", "Czarny pas", "Wdróż to bezpiecznie", "developer"],
];

const OFFICIAL_SIDE_PATHS = [
  ["side.algorithms", "Algorytmy i zawody"],
  ["side.tech-world", "Świat technologii dziś"],
  ["side.gaming", "Gry i e-sport"],
  ["side.digital-life", "Cyfrowe życie"],
];

const MODULE_STEPS = {
  CT1: "belt.baby-bird.how-a-computer-thinks",
  S1: "belt.white.first-programs",
  S2: "belt.orange.games-with-logic",
  PY1: "belt.blue.first-real-language",
  PY2: "belt.yellow-green.scripts-and-history",
  WEB1: "belt.green.the-web",
  WEB2: "belt.green.the-web",
  PY3: "belt.brown.servers-and-apps",
  WEB3: "belt.brown.servers-and-apps",
  DATA1: "side.tech-world",
};

const PUBLIC_HOSTS = [
  "prez.codingtree.pl", "block-lab.codingtree.pl", "makecode.microbit.org",
  "bobr.edu.pl", "www.codewars.com", "adventofcode.com", "oij.edu.pl", "oi.edu.pl",
];

test("the ladder has the 13 official ranks in order", () => {
  const ranks = literal("RANKS", "[", "]");
  assert.deepEqual(ranks.map((r) => [r.id, r.name, r.skill, r.level]), OFFICIAL_RANKS);
  for (const r of ranks) assert.ok(r.tools.length > 0, `${r.id} has no tools`);
});

test("the four official side paths follow the ladder", () => {
  const paths = literal("SIDE_PATHS", "[", "]");
  assert.deepEqual(paths.map((p) => [p.id, p.name]), OFFICIAL_SIDE_PATHS);
});

test("every module sits under one known rank or side path, at that rank's level", () => {
  const ranks = literal("RANKS", "[", "]");
  const known = [...ranks, ...literal("SIDE_PATHS", "[", "]")].map((s) => s.id);
  const modules = literal("MODULES", "[", "]");
  assert.deepEqual(Object.fromEntries(modules.map((m) => [m.id, m.step])), MODULE_STEPS);
  for (const m of modules) {
    assert.equal(known.filter((id) => id === m.step).length, 1, m.id);
    const rank = ranks.find((r) => r.id === m.step);
    if (rank) assert.equal(m.level, rank.level, `${m.id} level`);
  }
});

test("materials link only to public pages", () => {
  for (const s of [...literal("RANKS", "[", "]"), ...literal("SIDE_PATHS", "[", "]")]) {
    for (const { title, url } of s.materials) {
      assert.ok(title, `${s.id}: untitled link`);
      const { protocol, host, pathname } = new URL(url);
      const ok = PUBLIC_HOSTS.includes(host) ||
        (host === "github.com" && pathname === "/coding-tree/python-materials-for-kids");
      assert.ok(protocol === "https:" && ok, `${s.id}: ${url}`);
    }
  }
  assert.doesNotMatch(html, /github\.com\/coding-tree\/ctdojo-/);
});

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("text colours reach 4.5:1 on their backgrounds", () => {
  const roots = [...html.matchAll(/:root \{([^}]*)\}/g)].map((m) =>
    Object.fromEntries([...m[1].matchAll(/--([\w-]+): (#[0-9a-f]{6})/g)].map((v) => [v[1], v[2]])));
  assert.ok(roots.length > 0);
  for (const c of roots) {
    const pairs = [];
    for (const text of ["text", "text-muted", "text-dim"])
      for (const bg of ["bg", "card"]) pairs.push([text, bg]);
    for (const hue of ["green", "cyan", "amber", "violet"])
      for (const bg of [`${hue}-dim`, "bg", "card"]) pairs.push([`${hue}-text`, bg]);
    for (const [text, bg] of pairs) {
      assert.ok(c[text] && c[bg], `--${text} or --${bg} missing`);
      const ratio = contrast(c[text], c[bg]);
      assert.ok(ratio >= 4.5, `--${text} on --${bg}: ${ratio.toFixed(2)}`);
    }
  }
});
