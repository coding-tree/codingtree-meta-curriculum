// Run: node --test scripts/*.test.mjs
// Podstrony fundamentów są generowane z fundamenty/tresc.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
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
  const found = readdirSync(new URL("fundamenty/", root), { recursive: true })
    .filter((f) => f.endsWith("index.html")).map((f) => `fundamenty/${f}`);
  assert.deepEqual(found.sort(), Object.keys(pages).sort(), "page without content in tresc.json");
});

test("every section has its own page with all its concepts", () => {
  assert.equal(content.sections.length, 20);
  assert.equal(content.sections.flatMap((s) => s.concepts).length, 123);
  for (const s of content.sections) {
    const html = pages[`fundamenty/dzialy/${s.slug}/index.html`];
    assert.ok(html, s.slug);
    assert.match(html, new RegExp(`<title>${s.title} — Fundamenty myślenia`));
    for (const c of s.concepts) assert.equal(html.split(`id="${c.slug}"`).length, 2, `${s.slug}#${c.slug}`);
  }
});

test("every concept has all its texts", () => {
  for (const s of content.sections)
    for (const c of s.concepts)
      for (const field of Object.keys(s.concepts[0]).filter((k) => !["slug", "clue", "hint", "forbidden", "movedFrom"].includes(k)))
        assert.ok(String(c[field] ?? "").trim(), `${s.slug}#${c.slug}: ${field}`);
});

test("addresses use only a-z, 0-9 and hyphens", () => {
  for (const s of content.sections)
    for (const slug of [s.slug, ...s.concepts.map((c) => c.slug)]) assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("every local link leads to a file, and to a place that exists in it", () => {
  const read = (path) => readFileSync(new URL(path, root), "utf8");
  const everyPage = { ...pages, "index.html": read("index.html"), "meta-struktura/index.html": read("meta-struktura/index.html") };
  for (const [path, html] of Object.entries(everyPage)) {
    for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^[a-z]+:/.test(href)) continue;
      const target = new URL(href, new URL(path, root));
      const place = target.hash.slice(1);
      target.hash = "";
      if (target.href.endsWith("/")) target.pathname += "index.html";
      assert.ok(existsSync(fileURLToPath(target)), `${path}: ${href}`);
      // Gry nie mają miejsc o takim id: #logika wybiera tam dział z listy.
      if (place) assert.match(readFileSync(target, "utf8"), new RegExp(`(id|option value)="${place}"`), `${path}: ${href}`);
    }
  }
});

test("old addresses redirect to /fundamenty/dzialy/ and keep the concept link", () => {
  for (const s of content.sections) {
    const html = pages[`fundamenty/${s.slug}/index.html`];
    assert.ok(html.includes(`location.replace("../dzialy/${s.slug}/" + location.hash)`), s.slug);
    assert.ok(html.includes(`href="../dzialy/${s.slug}/"`), s.slug);
  }
});

test("every section leads up to the list and to its neighbours, at the top and at the end", () => {
  content.sections.forEach((s, i) => {
    const html = pages[`fundamenty/dzialy/${s.slug}/index.html`];
    for (const kind of ["bar", "pager"]) {
      const nav = html.split(`<nav class="${kind}"`)[1].split("</nav>")[0];
      const links = [...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
      const around = [content.sections[i - 1], null, content.sections[i + 1]];
      assert.deepEqual(links, around.flatMap((t, n) => n === 1 ? [`../#${s.group}`] : t ? [`../${t.slug}/`] : []), `${s.slug}: ${kind}`);
    }
  });
});

test("sections link to their presentations", () => {
  const used = new Set();
  for (const s of content.sections) {
    const html = pages[`fundamenty/dzialy/${s.slug}/index.html`];
    const links = [...html.matchAll(/href="https:\/\/prez\.codingtree\.pl\/([^"]+)\.html"/g)].map((m) => m[1]);
    assert.deepEqual(links, (s.presentations ?? []).map((p) => p.slug), s.slug);
    assert.equal(html.includes('class="slides"'), links.length > 0, s.slug);
    for (const { slug, why } of s.presentations ?? []) {
      assert.ok(content.presentations[slug]?.title && content.presentations[slug].level && why, `${s.slug}: ${slug}`);
      used.add(slug);
    }
  }
  assert.deepEqual([...used].sort(), Object.keys(content.presentations).sort(), "every listed presentation is used");
});

test("a project sits in its section and links to the concepts it uses", () => {
  const withProject = content.sections.filter((s) => s.project);
  assert.ok(withProject.length > 0);
  for (const s of content.sections) {
    const html = pages[`fundamenty/dzialy/${s.slug}/index.html`];
    assert.equal(html.includes('class="project"'), Boolean(s.project), s.slug);
    if (!s.project) continue;
    const part = html.split(`<section class="project" id="${s.project.slug}">`)[1].split("</section>")[0];
    assert.equal(part.split("<li>").length - 1, s.project.steps.length);
    const links = [...part.matchAll(/href="([^"]*)#([^"]+)"/g)];
    assert.equal(links.length, s.project.concepts.length);
    for (const [, page, slug] of links) {
      const target = new URL(page ? `${page}index.html` : "", new URL(`fundamenty/dzialy/${s.slug}/index.html`, root));
      const path = target.href.slice(root.href.length);
      assert.ok(pages[path]?.includes(`<details id="${slug}">`), `${page}#${slug}`);
    }
  }
});

test("the old project address leads to the project in its section", () => {
  const target = "../dzialy/oddzialywania-i-wplyw/#pole-wplywu";
  assert.ok(pages["fundamenty/projekt/index.html"].includes(`location.replace("${target}"`));
  assert.ok(pages["fundamenty/dzialy/oddzialywania-i-wplyw/index.html"].includes('id="pole-wplywu"'));
});

test("a moved concept keeps its old link", () => {
  const moved = content.sections.flatMap((s) => s.concepts.filter((c) => c.movedFrom).map((c) => [c.movedFrom, c.slug, s.slug]));
  assert.ok(moved.length > 0);
  for (const [from, slug, to] of moved) {
    const old = pages[`fundamenty/dzialy/${from}/index.html`];
    assert.ok(old.includes(`&quot;${slug}&quot;:&quot;${to}&quot;`), slug);
    assert.ok(!old.includes(`id="${slug}"`), `${slug} is only in its new section`);
  }
});

test("code examples are Python or Scratch, not JavaScript", () => {
  for (const s of content.sections)
    for (const c of s.concepts)
      assert.doesNotMatch(c.programming, /\b(let|const|function|console|React|JSON|setInterval|onClick)\b|Math\.|===|&&|\/\/|;\s*\}|\) \{|\b(true|false)\b/, `${s.slug}#${c.slug}`);
});

test("every page has the three tabs, each with its own address", () => {
  const tabs = { "Start": "", "Działy": "dzialy/", "Gry": "gry/" };
  for (const [path, html] of Object.entries(pages)) {
    if (html.includes("location.replace(")) continue;
    for (const [label, address] of Object.entries(tabs)) {
      const tab = html.match(new RegExp(`<a href="([^"]+)"[^>]*>${label}</a>`));
      assert.ok(tab, `${path}: ${label}`);
      assert.equal(new URL(tab[1], new URL(path, root)).href, new URL(`fundamenty/${address}`, root).href, path);
    }
    assert.equal(html.split('aria-current="true"').length, 2, `${path}: one active tab`);
  }
});

test("the main page leads to sections and games", () => {
  const main = pages["fundamenty/index.html"].split("<main")[1];
  for (const href of ["dzialy/", "gry/"]) assert.ok(main.includes(`href="${href}"`), href);
});

test("the section list shows every group with its sections, in page order", () => {
  const html = pages["fundamenty/dzialy/index.html"];
  const inGroups = content.groups.flatMap((g) => content.sections.filter((s) => s.group === g.slug));
  assert.deepEqual(inGroups.map((s) => s.slug), content.sections.map((s) => s.slug), "sections follow the group order");
  const parts = html.split('<section class="group"').slice(1);
  assert.equal(parts.length, content.groups.length);
  content.groups.forEach((g, i) => {
    assert.ok(parts[i].includes(`id="${g.slug}"`) && parts[i].includes(g.title), g.slug);
    const links = [...parts[i].matchAll(/class="card" href="([^"]+)\/"/g)].map((m) => m[1]);
    assert.deepEqual(links, content.sections.filter((s) => s.group === g.slug).map((s) => s.slug), g.slug);
    assert.ok(links.length > 0, g.slug);
  });
});
