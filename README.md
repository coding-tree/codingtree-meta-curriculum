# Meta Curriculum — Coding Tree

Materiały meta-strukturalne dla szkoły programowania Coding Tree,
opublikowane pod adresem **https://meta.codingtree.pl/**.

## Strony

| Katalog | Tytuł | Co to jest |
|---------|-------|------------|
| `meta-struktura/` | Curriculum Map | Droga pasów Coding Tree: 13 stopni od Baby Bird do czarnego pasa w 4 poziomach wiekowych, 4 ścieżki boczne i 10 modułów z prerekwizytami i efektami kształcenia. |
| `fundamenty/` | Fundamenty myślenia | 123 kluczowe pojęcia z nauki, matematyki i programowania dla dzieci 11-14 lat, w 20 działach: analogie z gier, zadania i 5 gier do powtarzania. |

`index.html` to strona główna z kartą dla każdej z nich.

Wszystkie strony mają wspólny wygląd z `fundamenty/styl.css` (fonty, górna linia,
kolorowy nagłówek, kafelki). W `meta-struktura/index.html` są tylko kolory poziomów.
Pilnuje tego test `scripts/wyglad.test.mjs`.

## Fundamenty: podstrony

| Adres | Strona |
|-------|--------|
| `/fundamenty/` | strona główna |
| `/fundamenty/dzialy/` | lista 20 działów |
| `/fundamenty/dzialy/logika/` | jeden dział |
| `/fundamenty/dzialy/logika/#negacja` | jedno pojęcie, od razu otwarte |
| `/fundamenty/gry/` | lista gier |
| `/fundamenty/gry/fiszki/#logika` | jedna gra, z wybranym działem |
| `/fundamenty/gry/fiszki/druk/#logika` | materiały tej gry do druku |

Działy są w 6 grupach (`groups`). Pole `group` działu wskazuje jego grupę,
a kolejność działów w `sections` to kolejność na stronie i w linkach
„poprzedni / następny”; działy jednej grupy muszą stać obok siebie.

Treść jest w `fundamenty/tresc.json`. Po każdej zmianie wygeneruj strony
i dodaj je do commita razem z treścią:

    node scripts/build-fundamenty.mjs

Nie zmieniaj ręcznie plików `index.html` w `fundamenty/`, bo skrypt je
nadpisze. Wygląd jest w `fundamenty/styl.css`. Pole `slug` to adres działu
albo pojęcia; jego zmiana psuje linki, które ktoś już dostał. Test
`scripts/fundamenty.test.mjs` sprawdza, czy strony są aktualne.

Gdy przenosisz pojęcie do innego działu, dopisz mu `"movedFrom": "<stary dział>"`. Wtedy stary link do pojęcia dalej działa.
Przykłady kodu piszemy w Pythonie albo w Scratchu.

Prezentacje są na https://prez.codingtree.pl/. Ich tytuły i poziomy są w polu `presentations` pliku
`tresc.json`, a każdy dział ma własną listę `presentations` z jednym zdaniem, co w prezentacji dotyczy tego działu.

Dział może mieć na końcu jeden projekt: pole `project` z krokami i listą `concepts` w postaci `dział/pojęcie`.
To małe ćwiczenie na pojęcia z działu. Projekty końcowe modułów są w `meta-struktura/`, a instrukcje krok po kroku na prez.codingtree.pl.
Stary adres `/fundamenty/projekt/` przekierowuje do projektu „Pole wpływu”.

## Gry

Strona jest dla uczniów i dla prowadzących. Każda gra działa online dla jednej osoby, ma zasady dla grupy i osobną stronę HTML do druku (`druk/`).
Kod gier jest w `fundamenty/gry.js`. Pytania i karty są te same w grze i na stronie do druku. W `tresc.json`:

- `games`: opisy i zasady 5 gier,
- `clue` przy pojęciu: własne pytanie do quizu, gdy wyjaśnienie z zasłoniętą nazwą nie ma sensu,
- `hint` przy pojęciu: własna podpowiedź do quizu, gdy analogia z zasłoniętą nazwą nie ma sensu albo zdradza odpowiedź,
- `forbidden` przy pojęciu: 3 zakazane słowa; pojęcie trafia wtedy do „Łańcucha pojęć”,
- `systems`: zestawy do „Buduj system”, po 10 elementów i przykład,
- `phenomena`: zjawiska do „Naukowca i programisty”.

Postęp w fiszkach zapisuje się tylko w przeglądarce ucznia (`localStorage`), bez kont i danych osobowych.

Starsze adresy działów (np. `/fundamenty/logika/`) przekierowują na nowe. Nie usuwaj ich, bo ktoś mógł już dostać taki link.

## Testy

    npm install
    npm test

Testy działają też na GitHubie: przy każdym PR-ze i przed publikacją. Gdy któryś nie przejdzie, strona się nie opublikuje.
`scripts/gry-dzialanie.test.mjs` klika w gry tak jak uczeń. Potrzebuje do tego `jsdom`, jedynej zależności; sama strona nie ma żadnych.

## Stopnie i moduły

`meta-struktura/index.html` ma trzy listy danych:

- `RANKS`: 13 stopni w oficjalnej kolejności,
- `SIDE_PATHS`: 4 ścieżki boczne,
- `MODULES`: 10 modułów; pole `step` wskazuje stopień albo ścieżkę boczną.

Nazwy, umiejętności, narzędzia i poziomy wiekowe w `RANKS` oraz nazwy w
`SIDE_PATHS` są skopiowane z `curriculum-map.json` w repozytorium
`ctdojo-curriculum` (commit `2503778`). Nie wymyślamy ich tutaj. Gdy
oficjalna mapa się zmieni, trzeba ręcznie poprawić dane na stronie, listy
w teście i numer commita w obu miejscach oraz tutaj.

Linkujemy tylko do publicznych stron. Stopień bez modułu i bez publicznych
materiałów pokazuje „Materiały na zajęciach”. Na razie bez linku do strony
`/mapa` platformy, bo nie ma jeszcze publicznego adresu.

Test `scripts/belt-map.test.mjs` sprawdza stopnie, przypisanie modułów,
linki i kontrast tekstu.

| Moduł | Krok |
|-------|------|
| CT1 | `belt.baby-bird.how-a-computer-thinks` |
| S1 | `belt.white.first-programs` |
| S2 | `belt.orange.games-with-logic` |
| PY1 | `belt.blue.first-real-language` |
| PY2 | `belt.yellow-green.scripts-and-history` |
| WEB1, WEB2 | `belt.green.the-web` |
| PY3, WEB3 | `belt.brown.servers-and-apps` |
| DATA1 | `side.tech-world` |

## Użycie

Otwórz https://meta.codingtree.pl/. Lokalnie uruchom w tym katalogu
`python3 -m http.server` i otwórz http://localhost:8000/. Strony to
statyczny HTML; publikacja nie wymaga budowania.

## Publikacja

Każdy push na `main` publikuje stronę na GitHub Pages przez
`.github/workflows/deploy.yml`.

## Licencja

CC BY-NC 4.0, zobacz `LICENSE`.
