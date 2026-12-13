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

// Kolor działu przyciemniony tak, żeby biały tekst na nim i on sam na białym były czytelne (kontrast min. 6:1).
function deep(hex) {
  let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const contrast = () => {
    const [r, g, b] = rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
  };
  while (contrast() < 6) rgb = rgb.map((v) => Math.floor(v * 0.96));
  return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
const colors = (color, dim) => `--deep: ${deep(color)}; --dim: ${dim}`;

// base: droga z tej strony do fundamenty/; bar: pasek, który zostaje na ekranie
function layout({ base, title, heading, icon, intro, tab, body, color = "#2b3a67", dim = "#e9ecf5", bar = "", jump = "" }) {
  const tabs = [["start", "Start", base || "./"], ["dzialy", "Działy", `${base}dzialy/`], ["gry", "Gry", `${base}gry/`], ["projekt", "Projekt", `${base}projekt/`]];
  return `<!DOCTYPE html>
<html lang="pl">
<!-- Plik generowany. Zmieniaj fundamenty/tresc.json i uruchom: node scripts/build-fundamenty.mjs -->
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(intro)}">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&amp;family=Nunito:wght@400;600;700;800&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="${base}styl.css">
</head>
<body style="${colors(color, dim)}">
<div class="site"><div class="wrap">
  <a class="home" href="${base}../">Coding Tree</a>
  <nav aria-label="Fundamenty myślenia">
${tabs.map(([id, label, href]) => `    <a href="${href}"${id === tab ? ' aria-current="true"' : ""}>${label}</a>`).join("\n")}
  </nav>
</div></div>
<header><div class="wrap">
  ${icon ? `<span class="icon" aria-hidden="true">${icon}</span>\n  ` : ""}<div>
    <h1>${esc(heading)}</h1>
    <p>${esc(intro)}</p>${jump}
  </div>
</div></header>${bar}
<main class="wrap">
${body}
</main>
</body>
</html>
`;
}

const countConcepts = (sections) => concepts(sections.reduce((n, s) => n + s.concepts.length, 0));
const countSections = (sections) => plural(sections.length, "dział", "działy", "działów");

const card = ({ href, icon, title, text, count, color, dim }, h) => `<a class="card" href="${href}" style="${colors(color, dim)}">
  <span class="icon" aria-hidden="true">${icon}</span>
  <${h}>${esc(title)}</${h}>
  <p>${esc(text)}</p>
  <span class="count">${count}</span>
</a>`;

function mainPage({ sections, games, project }) {
  const start = [
    { href: "dzialy/", icon: "🧩", title: "Działy", text: "Wszystkie pojęcia, ułożone tematami.", count: `${countSections(sections)}, ${countConcepts(sections)}`, color: "#5c6bc0", dim: "#e8eaf6" },
    { href: "gry/", icon: "🎲", title: "Gry grupowe", text: "Gry z pojęciami dla całej grupy.", count: plural(games.length, "gra", "gry", "gier"), color: "#c8480c", dim: "#fdeee3" },
    { href: "projekt/", icon: "🚀", title: "Mini projekt", text: project.desc, count: plural(project.steps.length, "krok", "kroki", "kroków"), color: "#00897b", dim: "#e0f2f1" },
  ];
  return layout({
    base: "", tab: "start", title: "Coding Tree — Fundamenty myślenia", heading: "Fundamenty myślenia",
    intro: "Kluczowe pojęcia z nauki, matematyki i programowania dla dzieci 11-14 lat.",
    body: `<div class="grid three">
${start.map((c) => card(c, "h2")).join("\n")}
</div>
<section class="about">
  <h2>Co jest przy każdym pojęciu?</h2>
  <dl>
    <div><dt>Wyjaśnienie</dt><dd>prostymi słowami</dd></div>
    <div><dt>Analogia</dt><dd>z gier albo codziennego życia</dd></div>
    <div><dt>W programowaniu</dt><dd>gdzie to pojęcie spotkasz w kodzie</dd></div>
    <div><dt>Pytanie</dt><dd>do rozmowy w grupie</dd></div>
    <div><dt>Zadanie</dt><dd>do zrobienia od razu</dd></div>
  </dl>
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
${sections.filter((s) => s.group === g.slug).map((s) => card({ href: `${s.slug}/`, icon: s.icon, title: s.title, text: s.desc, count: concepts(s.concepts.length), color: s.color, dim: s.colorDim }, "h3")).join("\n")}
</div>
</section>`).join("\n"),
  });
}

function sectionPage({ groups, sections, presentations }, i) {
  const s = sections[i], prev = sections[i - 1], next = sections[i + 1];
  // Pojęcia przeniesione stąd do innego działu: stary link #pojęcie prowadzi na nowe miejsce.
  const moved = Object.fromEntries(sections.flatMap((t) => t.concepts.filter((c) => c.movedFrom === s.slug).map((c) => [c.slug, t.slug])));
  const part = (label, text, kind = "") => `      <div class="part${kind}"><h3>${label}</h3><p>${esc(text)}</p></div>`;
  // Lista otwiera się na grupie tego działu. Na telefonie nazwy działów w górnym pasku są ukryte.
  const step = (t, kind, label) => t
    ? `<a class="${kind}" href="../${t.slug}/" aria-label="${label} dział: ${esc(t.title)}"><span class="arrow" aria-hidden="true">${kind === "prev" ? "←" : "→"}</span> <span class="name">${esc(t.title)}</span></a>`
    : `<span class="${kind}"></span>`;
  const links = `${step(prev, "prev", "Poprzedni")}
  <a class="all" href="../#${s.group}">Wszystkie działy</a>
  ${step(next, "next", "Następny")}`;
  const slides = s.presentations ?? [];
  const siblings = sections.filter((t) => t.group === s.group && t !== s);
  return layout({
    // Na telefonie prezentacje są pod pojęciami, stąd skrót do nich.
    jump: slides.length ? `\n    <p class="jump"><a href="#prezentacje">${plural(slides.length, "prezentacja", "prezentacje", "prezentacji")}</a></p>` : "",
    bar: `
<nav class="bar" aria-label="Przejścia między działami"><div class="wrap">
  ${links}
</div></nav>`,
    base: "../../", tab: "dzialy", title: `${s.title} — Fundamenty myślenia`, heading: s.title, icon: s.icon, intro: s.desc, color: s.color, dim: s.colorDim,
    body: `<div class="columns">
<div class="concepts">
${s.concepts.map((c) => `  <details id="${c.slug}">
    <summary><h2>${esc(c.name)}</h2><span>${esc(c.explain)}</span></summary>
    <div class="parts">
${part("Analogia", c.analogy)}
${part("W programowaniu", c.programming)}
${part("Pytanie", c.question)}
${part("Zadanie", c.task, " task")}
    </div>
  </details>`).join("\n")}
</div>
<aside>
${slides.length ? `<section class="slides" id="prezentacje">
  <h2>${slides.length > 1 ? "Prezentacje" : "Prezentacja"}</h2>
  <ul>
${slides.map(({ slug, why }) => `    <li><a href="https://prez.codingtree.pl/${slug}.html" target="_blank" rel="noopener">${esc(presentations[slug].title)}<span class="hidden"> (nowa karta)</span></a>
      <p>${esc(why)}</p>
      <span class="level">${esc(presentations[slug].level)}</span></li>`).join("\n")}
  </ul>
</section>
` : ""}<section class="siblings">
  <h2>${esc(groups.find((g) => g.slug === s.group).title)}</h2>
  <ul>
${siblings.map((t) => `    <li><a href="../${t.slug}/"><span aria-hidden="true">${t.icon}</span> ${esc(t.title)}</a></li>`).join("\n")}
  </ul>
</section>
</aside>
</div>
<nav class="pager" aria-label="Przejścia na końcu działu">
  ${links}
</nav>
<script src="../../skrypt.js"${Object.keys(moved).length ? ` data-moved="${esc(JSON.stringify(moved))}"` : ""}></script>`,
  });
}

function gamesPage({ games }) {
  return layout({
    base: "../", tab: "gry", title: "Gry grupowe — Fundamenty myślenia", heading: "Gry grupowe", icon: "🎲", intro: "Gry z pojęciami dla całej grupy.", color: "#c8480c", dim: "#fdeee3",
    body: games.map((g) => `<section class="game">
  <h2>${esc(g.title)}</h2>
  <p class="facts">${esc(g.players)}, ${esc(g.time)}</p>
  <p>${esc(g.rules)}</p>
  <p class="muted">Materiały: ${esc(g.materials)}</p>
</section>`).join("\n"),
  });
}

function projectPage({ project }) {
  return layout({
    base: "../", tab: "projekt", title: "Mini projekt — Fundamenty myślenia", heading: project.title.replace(/^🚀 /u, ""), icon: "🚀", intro: project.desc, color: "#00897b", dim: "#e0f2f1",
    body: `<ol class="steps">
${project.steps.map((step) => `  <li>${esc(step)}</li>`).join("\n")}
</ol>
<section class="used">
  <h2>Wykorzystane pojęcia</h2>
  <p>${project.concepts.map(esc).join(", ")}</p>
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
