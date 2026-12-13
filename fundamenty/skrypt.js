// Otwarte pojęcie trafia do adresu (np. /fundamenty/dzialy/logika/#negacja),
// a wejście z takiego linku od razu je otwiera.
const items = [...document.querySelectorAll("details[id]")];

function openFromAddress() {
  const item = document.getElementById(location.hash.slice(1));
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
