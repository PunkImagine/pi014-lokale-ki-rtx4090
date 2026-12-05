# ABGABE – FERROLUND ASTER (fiktiver humanoider Roboter)

Start: `index.html` über einen lokalen Webserver öffnen (ES-Module + Importmap auf `vendor/three/`).
Dateien: `index.html`, `css/style.css`, `js/main.js` (Szene, Kamera, UI), `js/robot.js` (Roboter, Posen, Bein-IK).

## Muss-Kriterien

| # | Kriterium | Status | Nachweis |
|---|-----------|--------|----------|
| 1 | Startet ohne Konsolenfehler | ✅ erfüllt | Screenshot-Werkzeug: `fehler: []` bei allen Aufrufen; Playwright-Lauf: keine `error`/`pageerror`, keine three.js-Warnungen (veraltete APIs wie `Clock`/`PCFSoftShadowMap` bewusst vermieden). Einzige Meldung ist ein Treiberhinweis des Software-Renderers („GPU stall due to ReadPixels“), der vom Test-Screenshot stammt. |
| 2 | 3D-Roboter aus Kopf, Rumpf, Armen, Beinen; animiert; gut ausgeleuchtet; nichts schwebt | ✅ erfüllt | 79 Bauteile in einer Gelenk-Hierarchie (Becken → Taille → Brust → Hals/Kopf, Schultern → Ellbogen → Handgelenk → Finger, Hüfte → Knie → Knöchel). 4 Bewegungsmodi (Ruhe, Gehen, Winken, Hocke) mit weicher Überblendung; Beine per analytischer 2-Knochen-IK, Füße bleiben auf der Plattform (automatisch gemessen: Fuß-Unterkante nie unter 0, im Gehen immer mindestens ein Fuß auf dem Boden). Verbundenheit automatisch geprüft: in allen 4 Posen über die Zeit bilden alle 79 Teile genau **eine** zusammenhängende Komponente. Licht: warmes Hauptlicht mit Schatten, kühles + warmes Gegenlicht, Aufhellung, Umgebungs-Reflexionen (RoomEnvironment). |
| 3 | ≥ 4 Abschnitte mit funktionierender Navigation | ✅ erfüllt | 6 Abschnitte: Übersicht, Technik, Bewegung, Einsatz, Datenblatt, Kontakt. Ankernavigation mit sanftem Scrollen; jeder Sprung landet exakt unter der Kopfleiste (getestet: Oberkante 76 px = Leistenhöhe); aktiver Menüpunkt wird beim Scrollen markiert. |
| 4 | ≥ 2 echte Interaktionen | ✅ erfüllt | (a) Bewegungsmodus wechseln per Klick oder Taste 1–4, (b) Kamera drehen per Ziehen + Auto-Drehung an/aus + Ansicht zurücksetzen, (c) Bauteil wählen → Kamera fährt hin, Bauteil wird messingfarben getönt, (d) Ausführung Elfenbein/Graphit/Salbei, (e) Tempo-Regler, (f) Kopf folgt dem Mauszeiger, (g) Kontaktformular mit Prüfung und Bestätigung. Alles per Playwright geklickt und Zustand geprüft. |
| 5 | Text überlagert Roboter nicht; lesbarer Kontrast | ✅ erfüllt | Text steht ausschließlich in der linken Spalte, der Roboter in einer eigenen Bühne rechts; alle Bedienelemente der Bühne liegen in einer separaten Leiste unter der Zeichenfläche. Automatischer Test an 5 Scrollpositionen: kein Textelement schneidet die Zeichenfläche – außer der fixierten Kopfleiste, wenn die Bühne am Ende nach oben hinausscrollt; die Leiste ist dann deckend, der Roboter liegt also darunter und wird nicht überlagert. Kontraste: Fließtext #ECE7DE bzw. #ABA59B auf #0E0F11 (≈ 15:1 bzw. ≈ 7,6:1), Messing #C9A46A ≈ 8:1, Fußnoten #8E897F ≈ 5,4:1. |

## Soll-Kriterien
- **Farbkonzept:** Graphit (#0E0F11 / #141518), Elfenbein (#ECE7DE) und ein einziger Akzent Messing (#C9A46A) – auch im Roboter (Augen, Lichtleisten, Plattformring).
- **Leitschrift:** eine Grotesk (Helvetica-Familie, Rückfall Arial/Liberation Sans). Hierarchie nur über Größe, Laufweite und Farbe.
- **Ruhige Bewegung:** langsame Auto-Drehung (~2 min pro Umlauf), gedämpfte Kamerafahrten, weiche Modus-Überblendung, `prefers-reduced-motion` wird respektiert (keine Auto-Drehung, keine Animationsübergänge).
- **Leerräume:** großzügige Ränder (120 px), Abschnitte in Bildschirmhöhe, klare Linienraster in Technik, Einsatz und Datenblatt.
- **Hersteller-Anmutung:** eigene Marke mit Signet, Produktbühne, Datenblatt, Einsatzbereiche, Anfrageformular.

## Ehrliche Hinweise / Einschränkungen
- Marke, Produkt und alle Zahlen sind **fiktiv** und auf der Seite mehrfach so gekennzeichnet (Übersicht, Datenblatt, Formular, Fußzeile). Das Formular sendet nichts.
- Keine Webfonts im `vendor/`-Ordner vorhanden → Systemschrift; je nach System leicht anderes Schriftbild.
- Im Software-Renderer der Testumgebung erscheinen auf den runden Schalen vereinzelt einzelne dunkle Pixel. Schatten, Clearcoat und Dreiecksform habe ich nacheinander als Ursache ausgeschlossen bzw. entschärft; die Punkte sind seltener geworden, aber nicht ganz verschwunden. Auf einer echten GPU erwarte ich sie nicht, konnte das hier aber nicht prüfen.
- Die Seite ist für Desktop 1920×1080 gebaut; für kleinere Desktops gibt es eine Anpassung ab 1500 px, eine echte Mobilansicht nicht.
- Direktlinks für Vorführungen/Tests: `?modus=gehen|winken|hocke`, `?teil=kopf|rumpf|arme|beine`, `?ausfuehrung=graphit|salbei`, `?statisch=1` (ohne Auto-Drehung).
