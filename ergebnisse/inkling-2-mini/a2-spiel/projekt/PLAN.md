# PLAN – Sternenfänger

2D-Plattformer (Canvas, 1280x720): kleiner Roboter sammelt Münzen, weicht Feinden und Spikes aus, erreicht das Sprungtor.

## Technik
- index.html + game.js, HTML5-Canvas, Sounds aus vendor/sfx (ogg)

## Struktur
- index.html (Gerüst, Overlays Start/Gewinn/Verlust)
- style.css (Layout + Screens)
- game.js (Loop, Physik, Level, Render, window.__game)
- playtest.json (gewinnt das Level)

## Muss-Kriterien
- Startbildschirm mit Steuerungserklärung (Enter/Click)
- Spiel: laufen, springen inkl. Doppelsprung + Puffer
- Gewinn-/Verlustbildschirm + Neustart ohne Neuladen (R / Enter / Button)
- Rückmeldung: Partikel, Shake, Popups, Treffer-/Sprung-/Münze-/Gewinn-/Verlust-Sounds
- window.__game mit state() + input(taste, ms); playtest.json gewinnt
