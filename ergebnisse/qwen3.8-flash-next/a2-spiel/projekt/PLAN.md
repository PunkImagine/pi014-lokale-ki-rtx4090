# A2 – Spiel: „Glowfall – Die Kammern von Lumen“

## Konzept (5 Sätze)
Ein 2,5D-Platformer (Parallax-Schichten, Tiefenlicht, Glühpartikel) in einer biolumineszenten Hohle.
Die spielbare Figur „Lumen“ lauft von Kammer zu Kammer durch eine weitlaufige, handgebaute Level-Welt (ca. 3400 x 900 px).
Kernmechanik: Laufen, variabler Sprung, Doppelsprung, Gegner durch Auffspringen ausschalten, Klangsteine einsammeln.
Ziel: nach dem Sammeln von mindestens 6 von 9 Klangsteinen das Resonanztor am Levelende aktivieren – in 1–3 Minuten erreichbar.
Verloren hat man, wenn 3 Leben durch Sturze, Stacheln oder Gegner verloren sind; Gewonnen durch das Tor.

## Dateistruktur
- index.html          -> Canvas 1280x720, Overlays (Start/Gewinn/Verlust) als DOM, Skript-Einbindung
- js/util.js          -> Mathe, Eingabemapping, Audio-Wrapper (vendor/sfx + WebAudio-Fallback)
- js/level.js         -> Kachel-/Objektdaten, Checkpoints, Moving Platforms, Gegnerpfade
- js/entities.js      -> Player, Gegner, Plattformen, Pickups, Partikel
- js/render.js        -> Hintergrund-Parallax, Tiles, Licht, HUD, Screens
- js/game.js          -> Game-Loop, Zustandsmaschine, window.__game
- playtest.json       -> Eingabefolge, die das Level gewinnt
- ABGABE.md

## Muss-Kriterien (abhaken)
1. [ ] Startbildschirm, Spiel, Gewinn-, Verlustbildschirm, Neustart ohne Neuladen (R / Enter)
2. [ ] Tastatursteuerung (Pfeile/WASD + Space), im Startbildschirm erklaert
3. [ ] Klares Ziel, in 1–3 Minuten erreichbar
4. [ ] Rueckmeldung: Partikel, Screenshake, Popup-Text, Tone (vendor/sfx)
5. [ ] window.__game.state() (Pos, Leben, Punkte, Status) + input(taste, ms); playtest.json gewinnt

## Technik-Entscheidungen
- Eigenes Canvas-Rendering (kein Phaser) -> volle Kontrolle ueber Physik und Test-API.
- Physik: feste Zeitschritte (1/60 s), AABB-Kollision gegen Tilemap + Moving-Plattformen.
- Verzeihend: Coyote-Time 90 ms, Jump-Buffer 110 ms, Knockback-Invulnerabilitaet, Checkpoints.
