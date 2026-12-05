# ABGABE – GLIMMERPFAD

Eigenständiges 2,5D-Seitenscroll-Game (Phaser, HTML5-Canvas, 1280×720).
Ein leuchtendes Glühwesen durchquert einen nächtlichen Wald, sammelt
Glimmerlichter, springt über Dornen und erreicht die Große Blume.

## Technik
- `index.html` + `js/core.js` (Konstanten, generierte Texturen, Level, Partikel) + `js/game.js` (Szenen, Physik, HUD, `window.__game`)
- Phaser aus `vendor/phaser/`, SFX aus `vendor/sfx/` (geladen in `preload()`)
- Reine Custom-Physik mit festem 60-Hz-Substep → deterministisch (Playtest-tauglich)
- Alle Grafiken prozedural generiert (einheitlicher Nachtpalette-Stil)

## Muss-Kriterien – erfüllt

**1. Start-, Spiel-, Gewinn- und Verlustbildschirm, Neustart ohne Neuladen** – ✅
- Startbildschirm mit Titel + Steuerungs-Erklärung; Spielszene; Gewinn- und
  Verlust-Bildschirm (eigener Endbild mit Titel, Glimmer-Score, Zeit, Neustart-Hinweis).
- Neustart per `enter`/`r` ohne Reload: `startGame()` setzt Leben/Punkte/Checkpoint/Spieler zurück.
  Per Playtest mehrfach bestätigt (Neustart → Sieg → Sieg; Neustart → Sieg → Verlust).

**2. Steuerung per Tastatur, im Startbildschirm erklärt** – ✅
- Pfeiltasten / WASD (links, rechts), Leertaste (springen), Enter (Start/Neustart).
- Erklärung im Startbildschirm: „Pfeiltasten / A-D laufen · Leertaste springen · Enter starten".

**3. Klares Ziel, in 1–3 Minuten erreichbar** – ✅
- Ziel: die Große Blume am Level-Ende erreichen (x ≈ 3560).
- Erreichbar in ~13,6 s (weit unter der 3-Min-Grenze); 12 Glimmerlichter als Bonus-Punkte.

**4. Rückmeldung bei Treffern, Sprüngen, Punkten** – ✅
- Bild: Partikel-Burst (Sammlung, Treffer, Ziel), Screen-Shake, +1-Pop, Unverwundbarkeits-Blink,
  Lauf- und Sprung-Schweif.
- Ton aus `vendor/sfx/`: `sprung`, `treffer`, `muenze`, `gewinn`, `verlust`, `klick`.

**5. `window.__game` mit `state()` und `input(taste, ms)` + `playtest.json`** – ✅
- `state()` liefert `status, playing, win, lose, x, y, position, leben, punkte, gesamt` (+ `log` für Fehlersuche).
- `input(taste, ms)` hält eine Taste für `ms` ms (virtuelle Tasten, deterministisch).
- `playtest.json` = Sieg-Folge (rechts laufen + gelegentlich springen). Der automatische Playtest
  erreicht **gewinn** (x≈3581, 1 Leben übrig, Glimmer gesammelt).
- Verlust ist ebenfalls erreichbar (nur rechts laufen → 3 Dornentreffer → 0 Leben → **verlust**),
  d. h. das Verlustbildschirm ist ein echter, erreichbarer Zustand – kein Dead-End.

## Soll
- **Macht beim Zuschauen Spaß:** Leuchtendes Wesen mit Schweif und Partikeln, sanfte Kamera,
  vereinzelte Dornen statt tödlicher Fallen → flüssiges, fairlesbares Gameplay.
- **Einheitlicher Grafikstil:** Vollständig prozedural generiert, konsistente dunkle Palette
  (Nachtblau + warmes Glimmergold), Silhouetten-Bäume, Sterne.
- **Faire Schwierigkeit:** 3 Leben, Unverwundbarkeitsfenster nach Treffer, Checkpoint-Respawn,
  Dornen klar erkennbar, Level kontinuierlich begehbar (kein Sturz-Tod).

## Bewusst nicht / Grenzen
- Fiktive Spielwerte (Punkte, Leben) sind als solche im Spiel markiert; keine echten Messdaten.
- Keine externe Marke/keine kopierte Assets – alles eigen generiert.
