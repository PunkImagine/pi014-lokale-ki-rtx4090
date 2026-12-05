# ABGABE — A1 „Humanoide Roboter“

**Produkt:** Eos E‑1, fiktiver humanoider Roboter des fiktiven Herstellers *Arqon Robotic Systems*.
**Dateien:** `index.html` · `style.css` · `main.js` · Three.js r2026 aus `vendor/three/` (einzige Abhängigkeit, kein Internet).

## Muss-Kriterien

| # | Kriterium | Status | Umsetzung / Nachweis |
|---|-----------|--------|----------------------|
| M1 | Start ohne Konsole-Fehler | ✅ | Screenshot-Läufe ohne Fehler. Zwei Deprecation-Warnings (Clock, PCFSoftShadowMap) erkannt und behoben (performance.now-Loop, PCFShadowMap). |
| M2 | 3D-Roboter aus mehreren Teilen, animiert, gut ausgeleuchtet, nichts schwebt | ✅ | ~30 Meshes in einer Hierarchie (Wurzel→Rumpf→Hals/Kopf, Rumpf→Schulter→Ellbogen→Hand, Rumpf→Hüfte→Knie→Fuß) — alle Teile über gemeinsame Gelenk-Gruppen verbunden, Füße stehen auf der Bühne. Animationen: **Idle** (Atmen, Kopfneigung, Blinzeln), **Winken** (Arm heben + Ellenbogen-Schwenk), **Gehen** (Stand-Schrittfolge, gegenläufige Schultern), weich überblendet (smoothstep, 0,7 s). Licht: Hemisphere + Key (2048er Schatten, PCF), kühles Rim-Licht, Fill, warme Brustleuchte. |
| M3 | ≥4 Abschnitte mit funktionierender Navigation | ✅ | 01 Übersicht · 02 Technik · 03 Bewegung · 04 Kontakt; feste Header-Nav, Anker-Scroll (smooth, scroll-margin), aktive Markierung per IntersectionObserver (je Screenshot mit `#technik`, `#kontakt` geprüft: korrekter aktiver Link, korrektes Scrollziel). |
| M4 | ≥2 echte Interaktionen | ✅ (3) | 1) **Animation wechseln** (Segment-Buttons + HUD-Hint, sichtbarer Pose-Wechsel, URL-teilbar via `?anim=`). 2) **Kamera drehen** (Pointer-Drag mit Dämpfung, Auto-Drehung + Schalter, HUD-Zustand). 3) **Finish wechseln** (Kondens/Graphit/Sande, Material live, HUD + Swatch-Ring). Zusätzlich: funktionierendes Kontaktformular mit Validierung + Statusmeldung (Demo, sendet nichts). |
| M5 | Text überlagert den Roboter nicht, lesbarer Kontrast | ✅ | Strikte 50/50-Spalten: Content (linke, opake Spalte) und 3D-Stage (rechte, feste Spalte) berühren sich nie; Screenshot-DOM zeigt canvas x≥960, Content x≤960. Kontraste: #e9eae4 auf #0f1013 (≈13:1), Sekundärtext #a0a6ae (≈7:1), Akzent-Amber nur für Labels ≥12px; HUD-Text hell auf dunklem Bühnenbereich. |

## Soll-Kriterien

- ✅ **Farbkonzept:** Kohle #0f1013, Signal-Amber #e8a33d (ein einziger Akzent, nur für Interaktion/Akzente), kühles Blau als Gegenlicht + Datenwerte; Finish-Varianten des Roboters passen in das System.
- ✅ **Leitschrift:** Geometrische Display-Sans (Avenir/Futura-Stack) für Headlines/Buttons, Serif (Iowan/Palatino) für Fließtext, Monospace für Zahlen/Labels/HUD — konsistent gesetzt.
- ✅ **Ruhige Bewegung:** Auto-Drehung 0,11 rad/s mit Dämpfung, Animationen langsam, Mikro-Leben nur subtil (Blinken, Leuchten-Puls). `prefers-reduced-motion` wird respektiert (Auto-Drehung aus, kein Smooth-Scroll).
- ✅ **Leerräume:** 120px Sektions-Padding, max. 2 Spalten, großzügiger Zeilenabstand, Panels mit klaren Rhythmen.
- ✅ **Wirkt wie Herstellerseite, nicht Demo:** durchgängiges Design-System, Kennzahlen als *Höchstdaten*, Impressum-Hinweis „fiktive Designstudie“, plausible Kontaktdaten auf `example`-Domainen, keine Marken, keine erfundenen echten Firmen.

## Daten & Fiktion
Alle Messwerte (Greifreichweite, Akkulaufzeit, DOF, Nm, TOPS, dB …) sind **Höchstdaten einer fiktiven Designstudie** und im Text als „illustrativ“ bzw. „fiktiv“ gekennzeichnet. Adressen/Telefon/E-Mail nutzen `example`-Reservierungen bzw. sind als fiktiv markiert.

## Bedienung (Kurz)
- Rechts: Ziehen = Kamera drehen (Auto-Drehung pausiert bei Interaktion).
- Links, Abschnitt 03: Animation (Idle/Winken/Gehen), Auto-Drehung-Schalter, Finish-Swatch.
- Zustand teilbar: `index.html?anim=winken&finish=graphit`.

## Bekannte Grenzen (bewusst)
- Kein Wheel-Zoom über der Stage (würde Seiten-Scroll blockieren); Distanz ist auf Produkt-View fixiert.
- Gehen ist eine Stand-Schrittfolge (Bühne), kein Weg-Loop über die Bühne — bewusste Inszenierungsentscheidung.
- Zielauflösung 1920×1080 Desktop; ein schmaler-Fall-Breakpoint existiert nur als Sicherheitsnetz.
