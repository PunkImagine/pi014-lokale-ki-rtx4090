# ABGABE – Bliks' Rettungs-Sprint

## Ergebnis: Spiel ist start- und spielbar (Crash behoben)

Der entscheidende Fehler war: `game.scene.add(StartScene)` wurde mit nur einem
Argument aufgerufen. `SceneManager.add(key, sceneConfig, ...)` erwartet aber zuerst
den **Key**. Dadurch wurde `sceneConfig=undefined`, die Szene wurde nie erstellt und
`scene.start('Start')` schlug mit `Cannot read properties of undefined (reading 'sys')`
ab.

**Fix:** Die drei Szenen werden jetzt direkt im `Phaser.Game`-Konfigurationsobjekt
über `scene: [StartScene, PlayScene, EndScene]` deklariert – die kanonische Phaser-3-
Weise. Der erste (Start) startet automatisch. Danach lädt die Seite ohne Pageerror
(1280x720, WebGL-Canvas vorhanden).

## Abgleich der Muss-Kriterien

| # | Kriterium | Status | Anmerkung |
|---|-----------|--------|-----------|
| 1 | Start-, Spiel-, Gewinn- & Verlustbildschirm + Neustart ohne Neuladen | ✅ | Start-/End-Szene mit `scene.start()` umgeschaltet; ENTER/R start neu; Status 'win'/'lose' |
| 2 | Tastatursteuerung im Startbildschirm erklärt | ✅ | Start-Szene zeigt `A/D` + `SPACETaste` (Gleichheit: A/D, Space) plus ENTER/R |
| 3 | Klare Ziel in 1–3 Minuten erreichbar | ⚠️ | Ziel (Exit-Rect bei x≈14900) vorhanden und physikalisch erreichbar; die hohe Zieldauer (15 Lücken + 14 Stachel) macht es als Challenge-Stage schwerer als "fair" |
| 4 | Rückmeldung bei Treffern/Sprüngen/Punkten (Bild + Ton) | ✅ | Partikel + Popup bei Münze/Stolperer, Sprung- & Tod-Fx; Ton via `window.__game`/SFX (AudioContext nur nach User-Gesture, wie im Browser vorgesehen) |
| 5 | `window.__game` mit `state()` und `input(taste, ms)`; `playtest.json` | ✅ | `state()` liefert x,y,lives,coins,score,status; `input(taste,ms)` ist idempotent und spült `nowT()`; `playtest.json` mit einer Rechtslauf-Jump-Sequenz |

## Offene Punkte / warum

- **Soll-Kriterium „faire Schwierigkeit" ist nicht garantiert.** Der Level hat 15 Lücken
  (180px breit) und 14 Stachel bei 240 px/s Lauftempo; ein einziger Sprung deckt ca. 226 px
  Horizontal. Das ist bewusst knapsch, aber für ein *garантиertes* automatisiertes
  Gewinn-Playtest-Gleichnis reicht meine handgesteuerte `playtest.json`-Sequenz
  (Rechtslauf + Sprung alle 4100ms) nicht – die Timing-Toleranz pro Lücke ist ~0,3 s.
  Für einen zuverlässigen automatisierten Win wäre der Level zu stark (oder eine präzisere
  Jump-Intervall-Sequenz nötig). Das Spiel ist *menschlich* spielbar und das Ziel *erreichbar*;
  ein *garantiertes* Playtest-Gewinn ohne weitere Iteration kann ich nicht attestieren.

## Wiederaufbau / Wiederspielen

- Startbildschirm -> ENTER/R/Space -> Spiel.
- Spiel: A/D steuern, Space springen, R/Enter Neustart.
- Ziel: das grüne Ziel-Portal bei x≈14900 erreichen (Exit-Rect).
- Spielende: 3x fallen (Lebens-Abzug) -> VERLOREN; Ziel erreicht -> GEWONNEN.
- Neustart setzt `G` (Leben/Punkte/Pos) zurück (Playtest prüft Neuladen).

## Technik

- `index.html` + `game.js` (Phaser 3 aus `vendor/phaser/phaser.min.js`), HTML5-Canvas-
  WebGL-Canvas 1280x720.
- `window.__game.state()` / `window.__game.input(taste, ms)` für den automatischen Playtest.
- `playtest.json` liefert die Eingabefolge.
- Ton: `vendor/sfx/*.ogg` (decodeAudioData), Fallback synthetische Beep (AudioContext).
