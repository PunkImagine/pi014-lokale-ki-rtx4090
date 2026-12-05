# PLAN – „Laternenlauf“ (A2 Spiel)

## Konzept (5 Sätze)
Du bist eine kleine Papierlaterne, die in einer Festnacht über die Dächer einer erfundenen Stadt hüpft.
Rußlinge (Rußklumpen) und Schattenmotten haben das Leuchtfeuer des Glockenturms gelöscht – du trägst das letzte Licht dorthin.
Unterwegs sammelst du Glühfunken (Punkte), springst auf Gegner (Punkte), weichst Eisenspitzen und Abgründen aus und nutzt bewegliche Bretter und einen Lastenaufzug.
Ziel: den Glockenturm am Ende des Levels in höchstens 3:00 Minuten erreichen (geübt ca. 1 Minute), 3 Leben, Kontrollpunkte.
2D-Plattformer in HTML5-Canvas, eigener Vektor-Grafikstil (warmes Laternenlicht gegen kühle Nacht), feste Simulation mit 60 Schritten/s → deterministischer Playtest.

## Dateistruktur
- `index.html` – Canvas 1280×720, lädt Skripte
- `js/level.js` – Levelaufbau (Kacheln, Funken, Gegner, Plattformen, Kontrollpunkte, Ziel)
- `js/sim.js` – reine Spiellogik (deterministisch, auch in Node lauffähig)
- `js/render.js` – Zeichnen, Partikel, HUD, Bildschirme
- `js/main.js` – Schleife, Tastatur, Ton, `window.__game`
- `tools/solver.js` – Strahlsuche (Node) erzeugt `playtest.json` aus der echten Simulation
- `tools/verify.js` – spielt `playtest.json` in Node durch und prüft den Sieg
- `playtest.json`, `ABGABE.md`

## Muss-Kriterien
- [x] 1 Startbildschirm, Spiel, Gewinn-, Verlustbildschirm, Neustart ohne Neuladen (Enter)
- [x] 2 Tastatursteuerung, im Startbildschirm erklärt
- [x] 3 Klares Ziel (Glockenturm), in 1–3 Minuten erreichbar (Zeitlimit 3:00)
- [x] 4 Rückmeldung: Sprung (Staub + sprung), Funken (Glitzer + „+10“ + muenze), Treffer (Blitz/Wackeln + treffer), Sieg/Verlust (gewinn/verlust)
- [x] 5 `window.__game.state()` / `input(taste, ms)` + `playtest.json`, die gewinnt
