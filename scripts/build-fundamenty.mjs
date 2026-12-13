// Generuje strony fundamentów z fundamenty/tresc.json, bez zależności.
// Uruchom po każdej zmianie treści: node scripts/build-fundamenty.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function plural(n, one, few, many) {
  if (n === 1) return `${n} ${one}`;
  const last = n % 10, teens = n % 100 >= 12 && n % 100 <= 14;
  return `${n} ${last >= 2 && last <= 4 && !teens ? few : many}`;
}
const concepts = (n) => plural(n, "pojęcie", "pojęcia", "pojęć");

// base: droga z tej strony do fundamenty/; up: strony wyżej [nazwa, adres]; bar: pasek pod nagłówkiem
function layout({ base, title, heading, intro, tab, body, up = [], bar = "" }) {
  const crumbs = [["Coding Tree", `${base}../`], ...(tab === "start" ? [] : [["Fundamenty myślenia", base]]), ...up];
  const tabs = [["start", "Strona główna", base || "./"], ["dzialy", "Działy", `${base}dzialy/`], ["gry", "Gry grupowe", `${base}gry/`], ["projekt", "Mini projekt", `${base}projekt/`]];
  return `<!DOCTYPE html>
<html lang="pl">
<!-- Plik generowany. Zmieniaj fundamenty/tresc.json i uruchom: node scripts/build-fundamenty.mjs -->
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(intro)}">
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="${base}styl.css">
</head>
<body>
<header>
  <div class="wrap">
    <p class="brand">${crumbs.map(([label, href]) => `<a href="${href}">${label}</a>`).join(' <span aria-hidden="true">›</span> ')}</p>
    <h1>${esc(heading)}</h1>
    <p>${esc(intro)}</p>
    <nav aria-label="Fundamenty myślenia">
${tabs.map(([id, label, href]) => `      <a href="${href}"${id === tab ? ' class="active" aria-current="true"' : ""}>${label}</a>`).join("\n")}
    </nav>
  </div>
</header>${bar}
<main class="wrap">
${body}
</main>
</body>
</html>
`;
}

const countConcepts = (sections) => concepts(sections.reduce((n, s) => n + s.concepts.length, 0));
const countSections = (sections) => plural(sections.length, "dział", "działy", "działów");

function mainPage({ sections, games, project }) {
  const card = (href, icon, title, text, count, color, dim) => `  <a class="card" href="${href}" style="--c: ${color}; --dim: ${dim}">
    <span class="icon" aria-hidden="true">${icon}</span>
    <h2>${title}</h2>
    <p>${esc(text)}</p>
    <span class="count">${count}</span>
  </a>`;
  return layout({
    base: "", tab: "start", title: "Coding Tree — Fundamenty myślenia", heading: "Fundamenty myślenia",
    intro: "Kluczowe pojęcia z nauki, matematyki i programowania dla dzieci 11-14 lat.",
    body: `<div class="grid">
${card("dzialy/", "🧩", "Działy", "Wszystkie pojęcia, ułożone tematami.", `${countSections(sections)}, ${countConcepts(sections)}`, "#5c6bc0", "#e8eaf6")}
${card("gry/", "🎲", "Gry grupowe", "Gry z pojęciami dla całej grupy.", plural(games.length, "gra", "gry", "gier"), "#e67e22", "#fef0e0")}
${card("projekt/", "🚀", "Mini projekt", project.desc, plural(project.steps.length, "krok", "kroki", "kroków"), "#00897b", "#e0f2f1")}
</div>
<section class="panel about">
  <h2>Co jest przy każdym pojęciu?</h2>
  <ul>
    <li><strong>Wyjaśnienie</strong> prostymi słowami</li>
    <li><strong>Analogia</strong> z gier albo codziennego życia</li>
    <li><strong>W programowaniu</strong>: gdzie to pojęcie spotkasz w kodzie</li>
    <li><strong>Pytanie</strong> do rozmowy w grupie</li>
    <li><strong>Mini zadanie</strong> do zrobienia</li>
  </ul>
</section>`,
  });
}

function sectionsPage({ groups, sections }) {
  return layout({
    base: "../", tab: "dzialy", title: "Działy — Fundamenty myślenia", heading: "Działy",
    intro: `${countSections(sections)}, ${countConcepts(sections)}`,
    body: groups.map((g) => `<section class="group" id="${g.slug}">
  <h2>${esc(g.title)}</h2>
  <p>${esc(g.desc)}</p>
  <div class="grid">
${sections.filter((s) => s.group === g.slug).map((s) => `    <a class="card" href="${s.slug}/" style="--c: ${s.color}; --dim: ${s.colorDim}">
      <span class="icon" aria-hidden="true">${s.icon}</span>
      <h3>${esc(s.title)}</h3>
      <p>${esc(s.desc)}</p>
      <span class="count">${concepts(s.concepts.length)}</span>
    </a>`).join("\n")}
  </div>
</section>`).join("\n"),
  });
}

function sectionPage({ sections, presentations }, i) {
  const s = sections[i], prev = sections[i - 1], next = sections[i + 1];
  // Pojęcia przeniesione stąd do innego działu: stary link #pojęcie prowadzi na nowe miejsce.
  const moved = Object.fromEntries(sections.flatMap((t) => t.concepts.filter((c) => c.movedFrom === s.slug).map((c) => [c.slug, t.slug])));
  const box = (kind, icon, label, text) => `      <div class="box ${kind}"><h3><span aria-hidden="true">${icon}</span> ${label}</h3><p>${esc(text)}</p></div>`;
  // Lista otwiera się na grupie tego działu. Na telefonie nazwy działów w górnym pasku są ukryte.
  const list = `<a class="all" href="../#${s.group}">Wszystkie działy</a>`;
  const step = (t, kind, label) => t
    ? `<a class="${kind}" href="../${t.slug}/" aria-label="${label} dział: ${esc(t.title)}"><span aria-hidden="true">${kind === "prev" ? "←" : "→"}</span> <span class="name">${esc(t.title)}</span></a>`
    : `<span class="${kind}"></span>`;
  const links = `${step(prev, "prev", "Poprzedni")}
  ${list}
  ${step(next, "next", "Następny")}`;
  const slides = s.presentations ?? [];
  return layout({
    up: [["Działy", "../"]],
    bar: `
<nav class="bar" aria-label="Przejścia między działami"><div class="wrap">
  ${links}
</div></nav>`,
    base: "../../", tab: "dzialy", title: `${s.title} — Fundamenty myślenia`, heading: `${s.icon} ${s.title}`, intro: s.desc,
    body: `${slides.length ? `<section class="slides">
  <h2>${slides.length > 1 ? "Prezentacje" : "Prezentacja"} do tego działu</h2>
  <ul>
${slides.map(({ slug, why }) => `    <li><a href="https://prez.codingtree.pl/${slug}.html" target="_blank" rel="noopener">${esc(presentations[slug].title)} <span class="new">(nowa karta)</span></a> <span class="level">${esc(presentations[slug].level)}</span>
      <p>${esc(why)}</p></li>`).join("\n")}
  </ul>
</section>
` : ""}<div class="section" style="--c: ${s.color}; --dim: ${s.colorDim}">
${s.concepts.map((c) => `  <details id="${c.slug}">
    <summary><h2>${esc(c.name)}</h2><span>${esc(c.explain)}</span></summary>
    <div class="boxes">
${box("analogy", "🎮", "Analogia", c.analogy)}
${box("code", "💻", "W programowaniu", c.programming)}
${box("question", "❓", "Pytanie do dzieci", c.question)}
${box("task", "🎯", "Mini zadanie", c.task)}
    </div>
  </details>`).join("\n")}
</div>
<nav class="pager" aria-label="Przejścia na końcu działu">
  ${links}
</nav>
<script src="../../skrypt.js"${Object.keys(moved).length ? ` data-moved="${esc(JSON.stringify(moved))}"` : ""}></script>`,
  });
}

function gamesPage({ games }) {
  return layout({
    base: "../", tab: "gry", title: "Gry grupowe — Fundamenty myślenia", heading: "Gry grupowe", intro: "Gry z pojęciami dla całej grupy.",
    body: `<div class="stack">
${games.map((g) => `  <section class="panel">
    <h2>${esc(g.title)}</h2>
    <p class="tags"><span>${esc(g.players)}</span> <span>${esc(g.time)}</span></p>
    <p>${esc(g.rules)}</p>
    <p class="muted">Materiały: ${esc(g.materials)}</p>
  </section>`).join("\n")}
</div>`,
  });
}

function projectPage({ project }) {
  return layout({
    base: "../", tab: "projekt", title: "Mini projekt — Fundamenty myślenia", heading: project.title, intro: project.desc,
    body: `<section class="panel">
  <ol>
${project.steps.map((step) => `    <li>${esc(step)}</li>`).join("\n")}
  </ol>
  <h2>Wykorzystane pojęcia</h2>
  <p class="tags">${project.concepts.map((c) => `<span>${esc(c)}</span>`).join(" ")}</p>
</section>`,
  });
}

// Stary adres: od razu przenosi na nowy i zachowuje link do pojęcia (#...).
function redirectPage(target, title) {
  return `<!DOCTYPE html>
<html lang="pl">
<!-- Plik generowany: node scripts/build-fundamenty.mjs -->
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<script>location.replace("${target}" + location.hash);</script>
<noscript><meta http-equiv="refresh" content="0; url=${target}"></noscript>
</head>
<body>
<p>Ta strona ma nowy adres: <a href="${target}">${esc(title)}</a></p>
</body>
</html>
`;
}

export function buildPages(content) {
  return {
    "fundamenty/index.html": mainPage(content),
    "fundamenty/dzialy/index.html": sectionsPage(content),
    ...Object.fromEntries(content.sections.flatMap((s, i) => [
      [`fundamenty/dzialy/${s.slug}/index.html`, sectionPage(content, i)],
      [`fundamenty/${s.slug}/index.html`, redirectPage(`../dzialy/${s.slug}/`, s.title)],
    ])),
    "fundamenty/gry/index.html": gamesPage(content),
    "fundamenty/projekt/index.html": projectPage(content),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL("../", import.meta.url);
  const pages = buildPages(JSON.parse(readFileSync(new URL("fundamenty/tresc.json", root), "utf8")));
  for (const [path, html] of Object.entries(pages)) {
    mkdirSync(new URL(".", new URL(path, root)), { recursive: true });
    writeFileSync(new URL(path, root), html);
  }
  console.log(`Zapisano ${Object.keys(pages).length} stron.`);
}
