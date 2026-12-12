# Belts-first Curriculum Map: design

Page: `meta-struktura/index.html`. Size: a small change to one page, its test and the READMEs/cards that describe it.

## Why

Children and parents should see the same ranks here as elsewhere in Coding Tree. Today the page shows 10 modules that touch 7 of 13 ranks and 1 of 4 side paths, and one rank name is out of date.

## Approaches

- **A. Belts first (chosen by Damian, 2026-12-12).** The main view is the belt ladder, with modules attached. Cost: the Python and Web tracks are less prominent, and WEB1 moves from 11-12 to 13-14.
- **B. Separate belt tab.** Today's map stays and the ladder is a third tab. Cost: two orderings that disagree about WEB1.

## What the page does

1. **Ladder.** All 13 ranks in official order, grouped under the four age levels by the official age band:
   - Explorer 9-10: Baby Bird, white, orange
   - Builder 11-12: orange-blue, blue, blue-yellow
   - Creator 13-14: yellow, yellow-green, green
   - Developer 15-17: green-brown, brown, brown-gold, black
2. **Rank row.** A belt swatch (striped for striped ranks), the official Polish name, the skill, the tools, module buttons and links to public materials.
3. **Side paths.** A section after the ladder with all four; DATA1 sits under "Świat technologii dziś".
4. **Module details.** Same content as today, opened directly under the rank that was clicked instead of at the bottom of the page.
5. **Module list and progression diagram.** Both stay. The diagram keeps the Python and Web tracks visible.

## Rules

- Rank names, skills, tools and age bands are copied from `ctdojo-curriculum/curriculum-map.json` at commit `2503778`. None are made up. The commit is noted beside the data.
- Link only to public pages. The official map also lists teacher guides in a private repo; those links return 404 for visitors, so they are left out.
- A rank with no module and no public material says "Materiały na zajęciach" instead of looking broken (blue-yellow, yellow, green-brown, brown-gold, black; also the side path "Cyfrowe życie").
- WEB1 moves to the Creator level. PY2 keeps its content; only its rank name changes.
- Faint text gets a contrast of at least 4.5:1.
- Module and view buttons are real buttons that work from the keyboard.

## Not in scope

Module content, the `fundamenty` page, replacing React/Babel from unpkg, links to the platform's `/mapa`, automatic syncing with the official map.

## Done when

- Tests check: 13 ranks in official order with the official names; 4 side paths; every module under exactly one rank or side path; no link to the private repo; text contrast.
- At 375 and 1280 px there is no horizontal scroll, every module opens its details, and there are no page errors.
- `README.md` and the card in `index.html` describe the new map.

## Left to the builder

Exact spacing, swatch shape and component structure, within the page's current look.
