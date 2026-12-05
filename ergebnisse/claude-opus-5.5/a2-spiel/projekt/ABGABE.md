# ABGABE – „Laternenlauf“

2D-Plattformer in HTML5-Canvas (ohne Fremdbibliothek, Töne aus `vendor/sfx/`), 1280×720.
Du bist eine Papierlaterne und trägst das letzte Licht über die Dächer einer erfundenen Festtagsstadt zum Glockenturm.
Starten: `index.html` öffnen.

## Muss-Kriterien

| # | Kriterium | Status | Nachweis |
|---|-----------|--------|----------|
| 1 | Start-, Spiel-, Gewinn-, Verlustbildschirm, Neustart ohne Neuladen | erfüllt | Zustände `start`, `spiel`, `gewonnen`, `verloren`; Enter (oder R) startet aus beiden Endbildschirmen sofort ein frisches Spiel. Geprüft im Browser (Sieg- und Verlustbild) und in Node (Neustart nach Verlust: 3 Leben, 0 Punkte, Startposition). |
| 2 | Tastatursteuerung, im Startbildschirm erklärt | erfüllt | Pfeil links/rechts oder A/D laufen, Leertaste / Pfeil hoch / W springen (halten = höher), Enter starten. Tafel im Startbildschirm, zusätzlich vier Hinweisschilder im Level. |
| 3 | Klares Ziel, in 1–3 Minuten erreichbar | erfüllt | Ziel: Tür des Glockenturms (mit „ZIEL“-Pfeil, Fortschrittsbalken im HUD). Zeitlimit 3:00. Der Solver schafft es in 38 s; für Menschen sind ungefähr 1–2 Minuten zu erwarten (geschätzt, nicht mit Testpersonen gemessen). |
| 4 | Rückmeldung bei Treffern, Sprüngen, Punkten | erfüllt (Ton nur eingebunden, nicht hörbar geprüft) | Sprung: Staubwolke + Streckung + `sprung`; Landung: Staub + Stauchung; Funken: Glitzer + „+10“ + `muenze`; Gegner besiegt: Rußwolke + „+50“ + Wackeln + `treffer`; Treffer: roter Blitz + Wackeln + „-1 Leben“ + Blinken + `treffer`; Kontrollpunkt: Laterne leuchtet + Text + `klick`; Sieg: Leuchtfeuer, Glocke, Feuerwerk + `gewinn`; Verlust: Abdunkeln + `verlust`. |
| 5 | `window.__game` mit `state()` / `input(taste, ms)` + `playtest.json` | erfüllt | Letzter Playtest: **gewinnfolge: `gewonnen`** (3 Leben, 2510 Punkte, 120/125 Funken, 6 Gegner), **leere_folge: bleibt `start`**, **nach_neustart: `gewonnen`**, keine Konsolenfehler. |

## Soll-Kriterien
- **Zuschauen:** Parallax-Skyline mit Lichterketten, Mond, leuchtende Laterne, Feuerwerk am Ende. Die Gewinnfolge springt auf Gegner, fährt Hängebrett und Aufzug und sammelt fast alle Funken.
- **Einheitlicher Stil:** alles selbst als Vektorformen gezeichnet, eine Palette (warmes Laternen-Orange gegen kühles Nachtviolett).
- **Faire Schwierigkeit:** 3 Leben, 4 Kontrollpunkte, 1,5 s Unverwundbarkeit nach einem Treffer, Kojotenzeit und Sprungpuffer, Gegner und Spitzen sind gut zu sehen. Ob es wirklich fair ist, habe ich nur selbst eingeschätzt; Testpersonen gab es keine.

## Technik
- `js/sim.js` ist reine Logik mit festen 60 Schritten/s. Sie läuft gleich im Browser und in Node.
- `__game.input(taste, ms)` führt genau `round(ms / 16,67)` Simulationsschritte aus und gibt ein Promise zurück. Jede Eingabe gilt als frisch gedrückt. Tasten lassen sich mit `+` kombinieren, z. B. `"ArrowRight+Space"`. `"__nichts__"` heißt: keine Taste. Gibt es keine Eingabe, pausiert die Simulation. Deshalb ist der Playtest deterministisch: Browser und Node haben identische Endzustände geliefert.
- `state()` liefert `status`, `position{x,y}`, `x`, `y`, `leben`, `punkte`, `funken`, `zeit_rest_s`, `fortschritt_prozent`, `gewonnen` und `verloren`.
- `playtest.json` (48 Eingaben) hat `tools/solver.js` erzeugt, eine Strahlsuche über die echte Simulation. `node tools/verify.js` prüft die Datei, `tools/verlust.json` prüft den Verlustweg.
- `tools/vorschau.html?t=5,10,20,30` zeigt vier Spielmomente der Gewinnfolge nebeneinander.

## Einschränkungen / Hinweise
- **Ton:** Die Dateien aus `vendor/sfx/` werden geladen (ogg, sonst wav) und zu den Ereignissen abgespielt. Ob man sie hört, ließ sich in der Headless-Umgebung nicht prüfen. Fehler gab es keine.
- **Echte Tastatur:** Automatisch geprüft ist nur der Weg über `__game.input`. Er nutzt dieselbe Schrittfunktion wie die Tastatur, aber die Tastaturbelegung selbst habe ich nicht mit echten Tastendrücken getestet.
- **Leistung:** Ohne GPU (CPU-Vorschau) kommt die volle Darstellung nur auf etwa 20–28 Bilder/s, und das hat den Playtest-Treiber stark ausgebremst. Deshalb zeichnet das Spiel im Playtest-Modus nur jedes 8. Bild neu und zusätzlich am Ende jeder Eingabe. Die Simulation selbst läuft dabei vollständig. Beim normalen Spielen wird jedes Bild gezeichnet.
- **Werkzeug-Eigenheit:** Das Schreibwerkzeug hat Umlaute doppelt kodiert. `tools/fix_enc.py` repariert das, alle Dateien sind jetzt sauberes UTF-8.
