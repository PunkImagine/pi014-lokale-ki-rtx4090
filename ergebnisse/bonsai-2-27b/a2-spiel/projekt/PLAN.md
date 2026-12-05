# PLAN – „Bliks' Rettungs-Sprint" (A2 Spiel)

**Konzept:** Einseitig 2D-Platformer: Bliks, ein kleiner Roboter auf Mond KX-4, muss Energiekernchen sammeln und die Flucht-Kapsel erreichen. 3 Leben, 16 Hindernisse (Spikes/Gaps), Ziel in ~2 Minuten.

**Dateistruktur:**
- index.html – Phaser 3.90 (vendor/phaser/phaser.min.js) + Audio via AudioContext (vendor/sfx/*.ogg) + window.__game API + playtest-Support.
- playtest.json – Gewinnfolge: Enter (Start), 16 d-Halbe + 16 Space-Sprünge (150 ms), d bis Ende.

**Muss-Kriterien (Abhaken):**
1. [ ] Start-/Spiel-/Gewinn-/Verlust-Bildschirm + Neustart ohne Neuladen (restart() + Enter/R).
2. [ ] Tastatursteuerung, im Startbildschirm erklärt (Pfeil/WASD, Enter).
3. [ ] Ziel: Kapsel bei x=17200, ~2 Min. (18000 px Welt, v=240 px/s, 16 Sprünge).
4. [ ] Feedback: Treffer (muenze.ogg + Partikel + +10), Sprung (sprung.ogg + Staub), Gewinn (gewinn.ogg), Verlust (verlust.ogg), Klick (klick.ogg).
5. [ ] window.__game = { state(), input(taste, ms), restart() }; playtest.json gewinnt; leere Folge gewinnt nicht.

**Phy­si­k (deteministisch, für Playtest):** v=240 px/s, g=1800, Sprung -850 → Flug 0.944 s = 226 px, Spitze 198 px. Sprung 60 px vor Hindernis-Start; Fenster ~380 ms (driftsicher).

**Hindernisse:** Spikes [900,990], [1900,1990]... Schritt 1000 (auch), Gaps alternierend Breite 90. Welt 18000×720, Boden y=600. 30 Münzen (ground+Platformen).

**Audio:** AudioContext lazily auf Enter/Click, Decodes von .ogg, Silent-Fallback.
