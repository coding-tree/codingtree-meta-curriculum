// Gry w przeglądarce. Pytania i karty są brane z materiałów (.sheet) na tej samej stronie.
// Na stronie do druku (druk/) nie ma .play: działa tam tylko wybór działu i przycisk Drukuj.
const game = document.querySelector("[data-game]").dataset.game;
const play = document.querySelector(".play");
const pick = document.getElementById("dzial");
const sheet = document.querySelector(".sheet");

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
const button = (label, onclick, second) => el("button", { type: "button", className: `button${second ? " second" : ""}`, onclick }, label);
const row = (...children) => el("div", { className: "row" }, ...children);
const words = (list, kind = "") => el("ul", { className: `words ${kind}` }, ...list.map((w) => el("li", {}, w)));

// Nowy ekran gry. Po kliknięciu fokus idzie na nagłówek, żeby czytnik ekranu go przeczytał.
function show(...children) {
  const moved = play.contains(document.activeElement);
  play.replaceChildren(...children);
  const heading = play.querySelector("h3");
  if (moved && heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const all = [...sheet.querySelectorAll("[data-name]")].map((node) => ({ ...node.dataset, node, section: node.closest("[data-section]").dataset.section }));
const chosen = () => all.filter((c) => !pick.value || c.section === pick.value);
const address = (c) => `../../dzialy/${c.section}/#${c.slug}`;

/* Co to za pojęcie? */
function quiz(questions = shuffle(chosen()).slice(0, 10)) {
  const wrong = [];
  let points = 0;
  const ask = (i) => {
    if (i === questions.length) return end();
    const q = questions[i];
    const others = shuffle(all.filter((c) => c.section === q.section && c !== q)).slice(0, 3);
    const result = el("div");
    result.setAttribute("role", "status");
    const hint = button("Podpowiedź", () => hint.replaceWith(el("p", {}, `Analogia: ${q.hint}`)), true);
    const options = shuffle([q, ...others]).map((c) => {
      const b = button(c.name, () => {
        for (const [o, concept] of options) {
          o.disabled = true;
          if (concept === q) { o.classList.add("right"); o.append(" ✓"); }
        }
        if (c === q) points++;
        else { wrong.push(q); b.classList.add("wrong"); b.append(" ✗"); }
        hint.remove();
        const next = button(i + 1 < questions.length ? "Dalej" : "Zobacz wynik", () => ask(i + 1));
        result.append(el("p", {}, el("strong", {}, c === q ? "Dobrze! " : `To ${q.name}. `), q.explain), el("p", {}, next));
        next.focus();
      }, true);
      return [b, c];
    });
    show(el("p", { className: "step" }, `Pytanie ${i + 1} z ${questions.length}`), el("h3", {}, "Co to za pojęcie?"),
      el("p", { className: "question" }, q.node.textContent), el("div", { className: "options" }, ...options.map(([b]) => b)), hint, result);
  };
  const end = () => show(
    el("h3", {}, `Wynik: ${points} z ${questions.length}`),
    ...(wrong.length
      ? [el("p", {}, "Do powtórki:"), el("ul", { className: "mistakes" }, ...wrong.map((c) => el("li", {}, el("a", { href: address(c) }, c.name))))]
      : [el("p", {}, "Wszystko dobrze!")]),
    row(...(wrong.length ? [button("Powtórz błędne", () => quiz(shuffle(wrong)))] : []), button("Nowe pytania", () => quiz(), wrong.length > 0)));
  ask(0);
}

/* Fiszki. Postęp jest tylko w tej przeglądarce; bez dostępu do pamięci gra działa dalej. */
const KEY = "fundamenty-umiem";
const id = (c) => `${c.section}/${c.slug}`;
let known = new Set();
try { known = new Set(JSON.parse(localStorage.getItem(KEY)) ?? []); } catch {}
function save() { try { localStorage.setItem(KEY, JSON.stringify([...known])); } catch {} }

function flashcards() {
  const deck = chosen();
  const queue = shuffle(deck.filter((c) => !known.has(id(c))));
  const progress = () => el("p", { className: "step" }, `Umiesz ${deck.filter((c) => known.has(id(c))).length} z ${deck.length}`);
  const next = () => {
    const c = queue[0];
    if (!c) return show(progress(), el("h3", {}, "Umiesz wszystkie!"), button("Zacznij od nowa", () => {
      for (const d of deck) known.delete(id(d));
      save();
      flashcards();
    }));
    show(progress(), el("h3", {}, c.name), button("Pokaż wyjaśnienie", () => show(
      progress(), el("h3", {}, c.name), el("p", { className: "question" }, c.node.querySelector("p").textContent),
      el("p", {}, el("a", { href: address(c) }, "Analogia i zadanie")),
      row(button("Umiem", () => { known.add(id(c)); save(); queue.shift(); next(); }),
        button("Jeszcze nie", () => { queue.push(queue.shift()); next(); }, true)))));
  };
  next();
}

/* Łańcuch pojęć */
const forbidden = (c) => [...c.node.querySelectorAll("li")].map((li) => li.textContent);
function explainIt(deck = shuffle(chosen())) {
  const [c, ...rest] = deck;
  const next = () => explainIt(rest.length ? rest : undefined);
  const stop = c.stop.split(" ");
  const used = () => (text.value.toLowerCase().match(/\p{L}+/gu) ?? []).filter((w) => stop.some((s) => w.startsWith(s)));
  const alert = el("p", { className: "alert" });
  alert.setAttribute("role", "status");
  const warn = () => {
    const bad = [...new Set(used())];
    alert.textContent = bad.length ? `Zakazane: ${bad.join(", ")}` : "";
    return bad.length > 0;
  };
  const text = el("textarea", { id: "wyjasnienie", oninput: warn });
  const check = button("Porównaj", () => {
    if (warn()) return;
    if (!text.value.trim()) { alert.textContent = "Najpierw napisz swoje wyjaśnienie."; return; }
    show(el("h3", {}, c.name), el("p", {}, el("strong", {}, "Twoje wyjaśnienie: "), text.value), el("p", {}, el("strong", {}, "Nasze wyjaśnienie: "), c.explain),
      el("p", {}, "Czy ktoś, kto nie zna tego słowa, zrozumiałby Twoją wersję?"), button("Następne pojęcie", next));
  });
  show(el("h3", {}, c.name), words(forbidden(c), "forbidden"), el("label", { htmlFor: "wyjasnienie" }, "Wyjaśnij to bez nazwy i bez tych słów:"), text, alert,
    row(check, button("Inne pojęcie", next, true)));
}

function timer() {
  const box = document.querySelector(".timer");
  let ticking;
  const start = () => {
    clearInterval(ticking);
    let deck = shuffle(chosen()), points = 0;
    const finish = Date.now() + 60_000;
    const clock = el("p", { className: "clock" }, "60"), card = el("div");
    const deal = () => {
      if (!deck.length) deck = shuffle(chosen());
      const c = deck.pop();
      card.replaceChildren(el("h3", {}, c.name), words(forbidden(c), "forbidden"));
    };
    deal();
    box.replaceChildren(clock, card, row(button("Zgadnięte", () => { points++; deal(); }), button("Pomiń", deal, true)));
    ticking = setInterval(() => {
      const left = Math.ceil((finish - Date.now()) / 1000);
      clock.textContent = Math.max(left, 0);
      if (left > 0) return;
      clearInterval(ticking);
      box.replaceChildren(el("h3", {}, `Koniec czasu! Punkty: ${points}`), button("Następna drużyna", start));
    }, 250);
  };
  clearInterval(ticking);
  box.replaceChildren(button("Start: 60 sekund", start));
}

/* Buduj system */
const systems = [...sheet.querySelectorAll(".system")];
function buildSystem(order = shuffle(systems)) {
  const [s, ...rest] = order;
  const next = button("Inny zestaw", () => buildSystem(rest.length ? rest : undefined), true);
  const example = button("Pokaż przykład", () => example.replaceWith(el("p", {}, el("strong", {}, "Przykład: "), s.dataset.example)));
  show(el("h3", {}, s.querySelector("h2").textContent), words([...s.querySelectorAll(".cut")].map((c) => c.textContent)), example, el("p", {}, next));
}

/* Naukowiec i programista */
const phenomena = [...sheet.querySelectorAll(".fold")];
function twoAnswers(order = shuffle(phenomena)) {
  const [p, ...rest] = order;
  const reveal = (label, kind) => {
    const b = button(`Pokaż: ${label.toLowerCase()}`, () => b.replaceWith(el("p", {}, el("strong", {}, `${label}: `), p.querySelector(kind).textContent)));
    return el("div", {}, b);
  };
  show(el("h3", {}, p.querySelector("h3").textContent), reveal("Naukowiec", ".science"), reveal("Programista", ".code"),
    button("Inne zjawisko", () => twoAnswers(rest.length ? rest : undefined), true));
}

const start = !play ? () => {} : {
  "co-to-za-pojecie": () => quiz(),
  "fiszki": flashcards,
  "lancuch-pojec": () => { explainIt(); if (!document.querySelector(".timer .clock")) timer(); },
  "buduj-system": () => buildSystem(),
  "naukowiec-i-programista": () => twoAnswers(),
}[game];

// Wybrany dział jest w adresie (#logika) i przechodzi między grą a stroną do druku.
const twin = document.querySelector(play ? ".paper a" : ".tools a");
const twinAddress = twin.getAttribute("href");
function choose() {
  const slug = location.hash.slice(1);
  if (pick) {
    pick.value = [...pick.options].some((o) => o.value === slug) ? slug : "";
    twin.href = twinAddress + (pick.value && `#${pick.value}`);
    for (const node of sheet.querySelectorAll("[data-section]")) node.hidden = Boolean(pick.value) && node.dataset.section !== pick.value;
  }
  start();
}
pick?.addEventListener("change", () => { history.replaceState(null, "", pick.value ? `#${pick.value}` : location.pathname); choose(); });
window.addEventListener("hashchange", choose);
document.querySelector("[data-print]")?.addEventListener("click", () => window.print());
choose();
