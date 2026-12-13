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

// base: droga z tej strony do fundamenty/ ("" albo "../")
function layout({ base, title, heading, intro, tab, body }) {
  const tabs = [["sekcje", "Działy", base || "./"], ["gry", "Gry grupowe", `${base}gry/`], ["projekt", "Mini projekt", `${base}projekt/`]];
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
    <p class="brand">${base ? `<a href="${base}">Fundamenty myślenia</a>` : `<a href="../">Coding Tree</a>`}</p>
    <h1>${esc(heading)}</h1>
    <p>${esc(intro)}</p>
    <nav aria-label="Fundamenty myślenia">
${tabs.map(([id, label, href]) => `      <a href="${href}"${id === tab ? ' class="active"' : ""}>${label}</a>`).join("\n")}
    </nav>
  </div>
</header>
<main class="wrap">
${body}
</main>
</body>
</html>
`;
}

function indexPage({ sections, games }) {
  const total = sections.reduce((n, s) => n + s.concepts.length, 0);
  return layout({
    base: "", tab: "sekcje", title: "Coding Tree — Fundamenty myślenia", heading: "Fundamenty myślenia",
    intro: `${concepts(total)}, ${plural(sections.length, "dział", "działy", "działów")}, ${plural(games.length, "gra", "gry", "gier")} i 1 projekt`,
    body: `<div class="grid">
${sections.map((s) => `  <a class="card" href="${s.slug}/" style="--c: ${s.color}; --dim: ${s.colorDim}">
    <span class="icon" aria-hidden="true">${s.icon}</span>
    <h2>${esc(s.title)}</h2>
    <p>${esc(s.desc)}</p>
    <span class="count">${concepts(s.concepts.length)}</span>
  </a>`).join("\n")}
</div>`,
  });
}

function sectionPage(sections, i) {
  const s = sections[i], prev = sections[i - 1], next = sections[i + 1];
  const box = (kind, icon, label, text) => `      <div class="box ${kind}"><h3><span aria-hidden="true">${icon}</span> ${label}</h3><p>${esc(text)}</p></div>`;
  return layout({
    base: "../", tab: "sekcje", title: `${s.title} — Fundamenty myślenia`, heading: `${s.icon} ${s.title}`, intro: s.desc,
    body: `<div class="section" style="--c: ${s.color}; --dim: ${s.colorDim}">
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
<nav class="pager" aria-label="Sąsiednie działy">
  ${prev ? `<a href="../${prev.slug}/">← ${esc(prev.title)}</a>` : "<span></span>"}
  ${next ? `<a href="../${next.slug}/">${esc(next.title)} →</a>` : "<span></span>"}
</nav>
<script src="../skrypt.js"></script>`,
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

export function buildPages(content) {
  return {
    "fundamenty/index.html": indexPage(content),
    ...Object.fromEntries(content.sections.map((s, i) => [`fundamenty/${s.slug}/index.html`, sectionPage(content.sections, i)])),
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
