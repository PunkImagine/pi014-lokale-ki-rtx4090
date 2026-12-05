# ABGABE – AURA-7 / NORDA Robotik

## Fiktive Marken-/Modell-Prämisse
Alle Angaben (Hersteller NORDA Robotik, Modell AURA-7, technische Daten) sind **fiktiv**.
Keine echten Marken, Figuren, Spiele, Filme oder Webseiten nachgebaut – eigene Idee.
Fiktive Messwerte sind als fiktiv gekennzeichnet (Footer + Tabelle).

## Muss-Kriterien – Abnahme

| # | Kriterium | Status | Nachweis |
|---|-----------|--------|----------|
| 1 | Startet ohne Fehler in der Konsole | ✅ erfüllt | Mehrere Screenshots (idle, walk, wave, #kontakt): `fehler: []` (kein console.error, kein pageerror). WebGL-Canvas aktiv (`webgl: true`). |
| 2 | 3D-Roboter aus mehreren Teilen (Kopf, Rumpf, 2 Arme, 2 Beine), animiert (Gehen/Winken/Idle), gut ausgeleuchtet, keine schwebenden Teile | ✅ erfüllt | Prozedural aufgebaut: Kopf, Rumpf (pelvis+torso), 2 Arme (Schulter/Ellbogen/Hand), 2 Beine (Hüfte/Knie/Fuß). Ausleuchtung: Ambient + Hemisphäre + Key-Directional (Schatten) + Fill + Rim + Glow-PointLight. Geometrie-Test: Kopf-Top y=1.75 m (1,75 m stature), Füße berühren Boden (ankle-Bbox y[-0.00,0.09]), beim Gehen steigen Füße bis ~6,6 cm (keine Boden-Interferenz, ankle bottom y=0.0658). |
| 3 | ≥4 Abschnitte (Überblick, Technik, Bewegung, Kontakt) mit funktionierender Navigation | ✅ erfüllt | 5 Sektionen (Hero + 4). Anker `#uebersicht #technik #bewegung #kontakt`, Sticky-Header, Smooth-Scroll + `scroll-padding-top`, Active-Highlight via IntersectionObserver. Test: `index.html#kontakt` scrollt korrekt zum Kontakt-Formular. |
| 4 | ≥2 echte Interaktionen | ✅ erfüllt | 3+ echte Interaktionen: (1) Animationswechsel Ruhe/Gehen/Winken per Seg-Buttons (dämpfungsgesteuert, aria-pressed), (2) Kamera-Drag-Rotation (Pointer-Events) + Scroll-Zoom, (3) Auto-Rotation Toggle (Button). Zusätzlich: Hover-Focus-States, Form-Validierung. |
| 5 | Text überlagert den Roboter nicht, lesbarer Kontrast | ✅ erfüllt | Hero als 2-Spalten-Grid (Text links, 3D-Stage rechts, keine Überlagerung). Text-Ende x≤595, Canvas-Starte x≥980. Kontrast: helles Text (#E9EFF5) auf dunklem BG (#0E131A) = ca. 12:1 (AAA). |

## Soll-Kriterien (gestaltet)
- **Farbkonzept:** Dunkles Slate #0E131A, Mint-Akzent #52D8C3, Amber-Detail #F0B454 – konsistent durchgehend.
- **Leitschrift:** Kicker (mono, akzentiert) → Headline (h1/h2) → Body, klare Hierarchie, much air (Leerraum).
- **Ruhige Bewegung:** Damping-Transition zwischen Animationen, sanfte Auto-Rotation, Pulse-Animation auf Statuslicht.
- **Leerraum:** Generöse Padding, 3-Spalten-Grid, viel Abstand.
- **Echter-Hersteller-Eindruck:** Sticky-Header, Footer mit Fiktiv-Disclaimer, 3-Karten-Übersicht, Tech-Spezifikationstabelle, Feature-Liste, Kontaktformular mit Validierung, Accessibility (skip-link, aria-labels, focus-visible, reduced-motion).

## Technische Entscheidungen
- **three.js r0.187 ESM-Build** (`three.module.js`) per `type="module"` – das CommonJS-Build (`three.cjs`) re-exportiert das ES-Modul und wirft `Unexpected token 'export'` als plain script.
- **Prozeduraler Roboter** statt fertiger 3D-Datei (keine externen Assets, kein Internet): Boxen/Zylinder/Kugeln mit korrekter Joint-Hierarchie, Füße berühren Boden.
- **Eigene Kamera** (azimuth/polar/distance, Pointer-Events) statt OrbitControls-Addon, um Abhängigkeiten zu vermeiden.

## Verbleibende Einschränkungen (bewusst)
- Kein echtes Backend: Kontaktformular simulierte Bestätigung ("Die Demoseite speichert keine Daten.").
- Desktop-optimiert (Ziel 1920×1080); responsiv bis ~980 px, aber primary-target ist Desktop.
- Gait-Animation ist stilisiert (Sinus-Gait), kein physisch exakter Lauf – ausreichend für die Darstellung "Gehen".

## Budget
~54/80 Werkzeugaufrufe, ~17/90 min – abgeschlossen mit Reserve.
