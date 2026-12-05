# PLAN – Website „FERROLUND ASTER“

## Konzept (5 Sätze)
Ferrolund ist ein fiktiver Hersteller aus dem Norden, ASTER sein humanoider Assistenzroboter für Werkstatt, Lager und Pflegealltag.
Die Seite wirkt wie eine echte Produktseite: ruhiges, dunkles Graphit mit warmem Elfenbein für Text und einem einzigen Messing-Akzent.
Der 3D-Roboter (Three.js, prozedural aus Grundkörpern, hierarchisch mit Gelenken, Beine per 2-Knochen-IK) steht in einer eigenen Bühne in der rechten Spalte, die beim Scrollen durch Übersicht, Technik und Bewegung „sticky“ mitläuft – Text liegt immer in der linken Spalte, nie über dem Roboter.
Besucher können Bewegungsmodi wechseln (Ruhe, Gehen, Winken, Hocke), die Kamera per Ziehen drehen, Bauteile anwählen (Kamera fährt hin, Bauteil wird getönt) und die Ausführung (Farbe der Schale) wählen.
Danach folgen in voller Breite: Einsatzbereiche, Datenblatt (als fiktiv gekennzeichnet) und Kontaktformular mit Prüfung.

## Dateistruktur
- `index.html` – Struktur, Importmap für `vendor/three`
- `css/style.css` – Layout, Farben, Typografie
- `js/robot.js` – Roboter-Aufbau, Materialien, Posen, Animation, IK
- `js/main.js` – Szene, Licht, Kamera/Steuerung, UI-Anbindung, Navigation
- `PLAN.md`, `ABGABE.md`

## Muss-Kriterien
- [x] 1. Startet ohne Konsolenfehler
- [x] 2. 3D-Roboter aus Kopf, Rumpf, Armen, Beinen; animiert (Ruhe/Gehen/Winken/Hocke); gut ausgeleuchtet; nichts schwebt (automatisch geprüft: 1 zusammenhängende Komponente)
- [x] 3. ≥ 4 Abschnitte (Übersicht, Technik, Bewegung, Einsatz, Datenblatt, Kontakt) mit funktionierender Navigation (Anker, aktiver Zustand)
- [x] 4. ≥ 2 echte Interaktionen (Modus wechseln, Kamera drehen, Bauteil-Fokus, Ausführung, Tempo, Formular)
- [x] 5. Text überlagert Roboter nicht; lesbarer Kontrast (WCAG AA)

## Soll
- [x] Farbkonzept: Graphit #0E0F11 / Elfenbein #ECE7DE / Messing #C9A46A
- [x] Eine Leitschrift (System-Grotesk: Helvetica/Arial/Liberation Sans)
- [x] Ruhige Bewegung (gedämpfte Übergänge, reduzierte Bewegung respektieren)
- [x] Großzügige Leerräume
