# PLAN — Website „Humanoide Roboter“

## Konzept (5 Sätze)
Fiktiver Hersteller „HELION Robotik“ stellt den humanoiden Service-Roboter **H-2 «Astrid»** vor — ruhige, hochwertige Markenseite im industriellen Dark-Look mit warmem Amber-Akzent. Eine Seite, vier Sektionen: Übersicht/Viewer (animierter 3D-Roboter), Technik (Specs/Abschnitte), Bewegung (Animationsmodi) und Kontakt (Demo-Formular). Der Roboter wird aus mehreren verbundenen Teilen (Kopf, Rumpf, Arme, Beine) in Three.js aufgebaut und kann zwischen Idle, Gehen und Winken geschaltet werden. Kamera dreht per OrbitControls (Auto-Rotation, Reset, Zoom). Alle Herstellerangaben sind als fiktiv gekennzeichnet. Ziel: wie die Seite eines echten Herstellers, nicht wie eine Demo.

## Dateistruktur
- `index.html` — Struktur: Nav, Hero mit 3D-Viewer, Technik, Bewegung, Kontakt, Footer
- `style.css` — Farbkonzept, Typografie, Layout, Karten, Formular
- `main.js` — Three.js Szenenbau (Roboter, Licht, Boden), Animationslogik, UI-Logik, Formular
- `PLAN.md`, `ABGABE.md`

## Muss-Kriterien (Abhaken)
- [ ] Startet ohne Konsolenfehler
- [ ] 3D-Roboter aus mehreren Teilen, animiert (Idle/Gehen/Winken), gut ausgeleuchtet, Teile verbunden
- [ ] ≥4 Sektionen (Übersicht, Technik, Bewegung, Kontakt) mit funktionierender Navigation
- [ ] ≥2 echte Interaktionen (Animation wechseln, Kamera drehen/reset/auto-rotate, Formular)
- [ ] Text überlagert Roboter nicht; lesbarer Kontrast

## Soll-Kriterien
- [ ] Klares Farbkonzept (Dark + Amber), Leitschrift, ruhige Bewegung, durchdachte Leerräume
- [ ] Reife, produktionsnahe Optik
