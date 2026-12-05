# ABGABE — A1 „Humanoide Roboter" (NOVUM T-9)

## Abgehakte Muss-Kriterien

**1. Startet ohne Fehler in der Konsole** — erfüllt.
Letzter Screenshot-Durchlauf (`index.html#bewegung`, 3,5 s Ladezeit) liefert `fehler: []`.
Vorher behobene Fehler:
- WebGLRenderer erhielt `width` von einem Canvas, das vor dem Skript im DOM stand → Canvas wird in `js/scene.js` erzeugt und in `#stage` gehängt.
- `net::ERR_INTERNET_DISCONNECTED` durch Google-Fonts-Links → entfernt, Schriftstapel nutzt nur lokale Systeme (Space Grotesk / IBM Plex mit Fallbacks auf Liberation Sans, DejaVu).
- Warnung `THREE.Clock deprecated` → eigener Delta-Zeitgeber.
- Warnung `PCFSoftShadowMap has been removed` → `PCFShadowMap`.
- Aufruf einer nicht existierenden API-Methode `setGait` → `setAnim`.
Die einzige Ausgabe im Test war die des Entwicklungswerkzeugs in `js/scene.js` (Block hinter `?debug=1`: Begrenzungsbox + Teilanzahl in der Konsole). Ohne `?debug` erscheint nichts.

**2. Roboter aus mehreren Teilen, animiert, ausgeleuchtet, nichts schwebt** — erfüllt.
Hierarchie in `js/scene.js`: `root → pelvis → torso → (head, schuldertag → armL/armR → ellenboeg → handgelenke → finger)` und `pelvis → hueftL/R → knieL/R → knoechelL/R → fusse`. Jede Teilgruppe ist an der Obergruppe aufgehängt, Hüfte an Becken, Schultern am Rumpf, Kopf am Nacken — kein Teil steht frei im Raum. 178 Object3D (`robot.traverse`).
Vier Bewegungen in `js/anim.js` (Idle, Gehen, Winken, Kalibrieren), über Kanal-Blending (`CHANNELS`, exponentielle Annäherung) weich übergeblendet; Gang enthält Schrittzyklus mit Knie-, Sprunggelenks- und Beckenbewegung, Arme schwingen gegenphasig.
Licht: Key (Orangton) von vorn rechts, kühler Fill, Mint-Rim von hinten, Bodenspot, dazu `PMREMGenerator`/`RoomEnvironment` für Metallreflexionen; Schatten auf Boden und Podest.

**3. Mindestens 4 Abschnitte mit Navigation** — erfüllt: `uebersicht`, `technik`, `bewegung`, `einsatz`, `kontakt` (5).
Fixierte Topbar mit Index-Nummern; `IntersectionObserver` setzt `is-active` auf dem Link und fährt Kamera/Gangart des Abschnitts an; Klicks scrollen sanft (`scrollIntoView`, `history.replaceState`), Anker `#technik` etc. funktionieren auch ohne JS (nativer Ankersprung).

**4. Mindestens 2 echte Interaktionen** — erfüllt, fünf:
- Gangart umschalten: Chips Idle/Gehen/Winken/Kalibrieren (auch Tasten 1–4) — blendet die Bewegung am Modell live um.
- Kamera ziehen (Zeiger auf der Bühne: Gier/Kennung) und Zoom (Scroll), `R` bzw. „Zurücksetzen" nimmt die Abschnittskamera wieder ein.
- Kamerablickwinkel Vorne / Seite / Vogel (setzt Zielwerte der Kamera).
- Tempo-Regler 40–150 % skaliert die Animationszeit und rechnet die angezeigten Schrittfrequenzen der Gangart-Kurven um (kein Fake: die Kurve der aktiven Gangart läuft, die anderen stehen).
- Kontaktformular mit Validierung und Statusmeldung (demoflutig, ohne Versand — im Text als Demonstration gekennzeichnet).

**5. Text überlagert den Roboter nicht, lesbarer Kontrast** — erfüllt.
Bühne `position: fixed; right: 0; width: 46 vw` (883 px bei 1920), Inhaltskolumne 880 px bei 112 px Rand → rechte Textkante 992 px. Gemessene Roboterbox im Screenshot: x 1266–1679, also 274 px Abstand; in allen Abschnittskameras bleibt der Roboter rechts der Kolumne. Der linke Rand der Bühne liegt unter einem Verlaufsschleier (`.stage-vignette`), damit kein Text auf heller Fläche steht.
Kontrast: Fließtext `#a4b0bd` auf `#05070a` ≈ 8:1, Headlines `#eef2f6` ≈ 18:1, Orange nur als Akzent/Linie, Bedienelemente mit 1-px-Rahmen und Helles-Text.

## Erfüllte Soll-Punkte
- Farbkonzept: Graphit/Anthrazit, ein Signalorange (#ff6a2b) für Führung und Akzente, Mint (#57d6c4) für Messwerte und Gelenke.
- Leitschrift „Bewegung braucht Verstehen." als Claim im Hero, im Fließtext und im Kontaktbereich wieder aufgenommen.
- Ruhige Bewegung: Kameras werden exponentiell gefahren, Abschnitte blenden sanft ein, HUD-Balken atmen langsam; `prefers-reduced-motion` schaltet Animationen aus.
- Leerräume: 112 px Raster, Abschnittshöhe 100 vh, Trennlinien statt Flächen, Tabellen- und Kurvenzeilen mit Luft.
- Herstellerwirkung statt Demo: Kennzahlenleiste, Telemetrie-Kasten, Datenblatt, Gangart-Kurven, Einsatzfelder, Adresse/Öffnungszeiten, Fusszeile.

## Nicht / teilweise erfüllt
- **Kein echtes Backend**: Das Formular prüft und bestätigt nur (kein Versand). Absichtlich, weil die Aufgabe keine Serverseite vorsieht; im Text und in der Fusszeile als Demonstration ausgewiesen.
- **Kein echtes Gang-/Simulationsmodell**: Die Bewegungen sind handgesetzte Sinuskurven pro Gelenk, keine Physik. Für die Präsentation ausreichend, aber keine Motion-Capturing-Daten.
- **Fiktive Zahlen**: Alle Kennwerte (340 Kisten/Schicht, ±0,4 mm, 8,5 h u. a.) sind erfunden und im Fließtext, im Telemetrie-Kasten und in der Fusszeile ausdrücklich als fiktiv gekennzeichnet.
- **Layout nur für 1920 × 1080 geprüft**; unter 1500 px Breite greift eine Notfall- Medienabfrage (schmälere Kolumne), weitere Breakpoints gibt es nicht — Desktop war Zielvorgabe.
- **Optische Qualitätskontrolle erfolgte numerisch** (Helligkeitsprofil des gerenderten Bildes, Kontrastwerte, gemessene Begrenzungsbox), nicht am Farbbild — Feinheiten der Materialwirkung sind damit nur begrenzt beurteilt.

## Dateien
`index.html` · `css/style.css` · `js/scene.js` (Studio, Roboter-Rig, Licht, Kamera, Loop) · `js/anim.js` (Posen, Kanäle, Blending) · `js/ui.js` (Navigation, Chips, Regler, Kamerablicke, Formular) · `tools/ascii.py`, `tools/inspect.py` (eigene Prüfhilfe für Screenshots, kein Teil der Seite) · `PLAN.md`.
