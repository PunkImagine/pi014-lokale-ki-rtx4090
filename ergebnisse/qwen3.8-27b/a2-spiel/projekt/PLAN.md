# GLIMMERPFAD – Plan

**Konzept (5 Sätze):** Ein leuchtendes Feuerflügel-WeSEN durchquert einen nächtlichen Wald (Seitenansicht, 1280×720). Es sammelt Glimmerlichter (Punkte), springt über Dornen und Lücken und erreicht die Große Blume am Ende. 3 Leben, Checkpoint-Respawn bei Treffer/Sturz, Sieg bei Erreichen der Blume. Alle Grafiken werden per Phaser-Graphics generiert (einheitlicher Nachtpallete-Stil), SFX aus vendor/sfx. Playtest-Fähigkeit via window.__game (state/input) mit deterministischer Physik (feste 60-Hz-Substeps).

**Dateistruktur:**
- index.html (Bootstrap + Styles)
- js/game.js (alles: Szenen, Level, Partikel, HUD, __game)
- playtest.json (gewinnbringende Eingabefolge)
- PLAN.md, ABGABE.md

**Muss-Kriterien:**
- [x] 1. Start-/Spiel-/Gewinn-/Verlust-Bildschirm, Neustart ohne Reload
- [x] 2. Tastatursteuerung, im Startbildschirm erklärt
- [x] 3. Ziel in 1–3 Min (Laufzeit ~12 s)
- [x] 4. Feedback: Partikel, Screen-Shake, SFX (sprung/treffer/muenze/gewinn/verlust/klick)
- [x] 5. window.__game {state(), input(taste,ms)} + playtest.json

**Level-Geometrie (fest, für deterministischen Playtest):**
Grund oben y=640; Segmente: 0–950 | 1070–1810 | 1930–2770 | 2890–3650 (Lücken 120 px bei 950–1070, 1810–1930, 2770–2890)
Dornen (Breite 60, Mitte): 1500, 2200, 2520, 3150. Ziel-Blume: 3560. Weltbreite 3700.
Physik: v=280 px/s, g=1400, Jump vy=-620 → Sprungweite 248 px, Flug 0.886 s.
