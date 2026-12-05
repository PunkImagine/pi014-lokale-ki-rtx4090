# PLAN – Website „Humanoider Roboter" (fiktiv) – ERGEBNIS: FERTIG

## Konzept (5 Sätze)
1. Fiktive Marke **NORDA Robotik**, Modell **AURA-7** – ein humanoider Roboter für den assistierten Arbeitsraum; gesamte Seite auf Deutsch, als echte Herstellerseite inszeniert.
2. Layout: Sticky-Header + vier Abschnitte (Überblick, Technik, Bewegung, Kontakt) mit Anker-Navigation und Smooth-Scroll; der Hero zeigt den Roboter als eigenständiges 3D-Stage, rechts neben dem Text – keine Text-Überlagerung.
3. 3D-Modell prozedural aus Boxen/Zylindern/Kugeln aufbauen (Kopf, Rumpf, 2 Arme, 2 Beine) mit korrekter Hierarchie (Schultern/Hüften/Knie), so dass keine Teile schweben; Bodenplatte + Schatten + 3 Lichtquellen für saubere Ausleuchtung.
4. Animations-System: drei Modi (Idle, Gehen, Winken) pro Zeitschritt prozedural (Sinus-Gait, Armheben), mit Damping-Transition zwischen Modi; Interaktionen = (1) Animationswechsel via Seg-Buttons, (2) Kamera per Drag rotieren, (3) Auto-Rotation toggle.
5. Farbkonzept: dunkles Slate (#0E131A) mit Mint-Akzent (#52D8C3), System-Sans + Mono-Details; ruhige Bewegung, viel Luft, klare Leitschrift, Footer mit klarem Fiktiv-Disclaimer.

## Dateistruktur
- index.html
- css/style.css
- js/robot.js (Modell + Animationen)
- js/main.js (Scene, Kamera/Controls, UI-Verdrahtung, Form)
- vendor/three/build/three.module.js (ESM-Build, r0.187)
- PLAN.md / ABGABE.md

## Muss-Checkliste
- [x] Kein Konsolenfehler bei Start (screenshot mit console-report: fehlert=[])
- [x] Roboter: Kopf + Rumpf + 2 Arme + 2 Beine, animiert (Idle/Gehen/Winken), ausgeleuchtet, Füße berühren Boden (geprüft: ankle-Bbox y[-0.00, 0.09], Kopf-Top 1.75 m, Gehen-Test ankle bottom y=0.0658 → keine Boden-Interferenz)
- [x] 4 Abschnitte + funktionierende Navigation (Anker, active-highlight, scrolltest index.html#kontakt)
- [x] ≥2 echte Interaktionen (Animationswechsel Ruhe/Gehen/Winken + Kamera-Drag-Rotation + Zoom-Scroll + Auto-Rotation-Toggle)
- [x] Text überlagert den Roboter nicht (2-Spalten-Hero, Text links x≤595, Stage rechts x≥980)
