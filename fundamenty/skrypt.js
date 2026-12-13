// Otwarte pojęcie trafia do adresu (np. /fundamenty/dzialy/logika/#negacja),
// a wejście z takiego linku od razu je otwiera.
const items = [...document.querySelectorAll("details[id]")];
// Pojęcia przeniesione do innego działu: { pojęcie: dział }
const moved = JSON.parse(document.currentScript.dataset.moved || "{}");

function openFromAddress() {
  const slug = location.hash.slice(1);
  if (Object.hasOwn(moved, slug)) return location.replace(`../${moved[slug]}/#${slug}`);
  const item = document.getElementById(slug);
  if (!items.includes(item)) return;
  item.open = true;
  item.scrollIntoView({ block: "start" });
}

for (const item of items) {
  item.addEventListener("toggle", () => {
    if (item.open) {
      for (const other of items) if (other !== item) other.open = false;
      if (location.hash !== `#${item.id}`) history.replaceState(null, "", `#${item.id}`);
    } else if (location.hash === `#${item.id}`) {
      history.replaceState(null, "", location.pathname + location.search);
    }
  });
}

window.addEventListener("hashchange", openFromAddress);
openFromAddress();
