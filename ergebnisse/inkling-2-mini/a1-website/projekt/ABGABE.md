# ABGABE — Website „Humanoide Roboter"

**Ergebnis:** fertige Konzeptseite für den fiktiven humanoiden Service-Roboter **H-2 «Astrid»** von «HELION Robotik» (fiktive Marke; alle Werte als fiktiv gekennzeichnet).

## Technische Umsetzung
- Einseitige Website: `index.html` + `style.css` + `main.js`, Three.js aus `vendor/three/` (Importmap, ES-Modules).
- 1920×1080 Desktop, responsive bis 640px; Start ohne Konsolenfehler (keine Fehler, keine verbleibenden Warnungen — frühere Deprecated-Warnungen durch `THREE.Timer` und `PCFShadowMap` behoben).

## Muss-Kriterien — Status
1. **Startet ohne Fehler** ✅ — Konsole fehlerfrei (Geprüft via Screenshot-Renderer, fehlerliste leer).
2. **3D-Roboter aus mehreren Teilen, animiert, gut ausgeleuchtet, Teile verbunden** ✅ — Aufbau: Kopf (Visier, Ohroffen, Antenne), Rumpf (Brustplatte, Brustlicht, Korpus), zwei Arme (Schulter, Oberarm, Ellenbogen, Unterarm, Hand), zwei Beine (Hüfte, Oberschenkel, Knie, Unterschenkel, Fuß), Becken; alle kinematisch verschachtelt, keine schwebenden Teile. Ausleuchtung: 3-Punkt-Licht (Key mit Schatten, Cool-Rim, Fill), Hemi-Light, Environment-Reflexionen für Roboter, Emissive-Visier/Brustlicht. Animation: Idle (Atmen, Kopf, Atem-Blink), Gehen (Beine, Knie, Arme, Körperschwerpunkt), Winken (Arm hoch, Handwinken, Kopfneigung).
3. **≥4 Sektionen mit Navigation** ✅ — Übersicht (Hero), Technik (4 Karten + Spec-Tabelle), Bewegung (3 Zustandskarten), Kontakt (Formular mit Demo-Ablauf + Kontaktlinien). Navigation: fixed Top-Nav mit IntersectionObserver-Aktiv-Markierung, Smooth Scroll, Logo-Link.
4. **≥2 echte Interaktionen** ✅ — (a) Animation wechseln via Viewer-Buttons und via Bewegung-Karten (synchron, inkl. Hinweis auf Viewer); (b) Kamera: OrbitControls-Drehung, Scroll-Zoom, Reset-Button (weicher Tween) und Auto-Rotation-Umschalter; zusätzlich kontakt-Formular mit echtem Input-Validierung + Erfolgsdialog (Demo-Modus, kein Versand).
5. **Text überlagert Roboter nicht** ✅ — Hero als 2-Spalten-Grid: links Text/CTAs/Specs, rechts Viewer; Seitentext bleibt klar aus dem Canvas. Textfarben: warmes Weiss auf schwarzem Grund, Amber-Kontraste, Kontrast lesbar.

## Soll-Kriterien — Status
- Klares Farbkonzept (Schwarzblau + Amber + warmes Weiss) ✅, Leitschrift (systematische Font-Stack + mono Accents) ✅, ruhige Bewegung (Idle atmet langsam; Gehen moderat) ✅, durchdachte Leerräume (respektierte Margins, section-padding) ✅
- Wie eine Herstellerseite: Badge/Status-Pillen («Idle», Blink-Dot), Viewer-Topbar mit Live-Label, Spec-Tabelle mit Fiktion-Tag, Kontaktformular-Demo, Footer mit Fiktionshinweis ✅
- Echtheit-Hinweis: alle Angaben (Werte, Daten, Adressen, Telefon, E-Mail) sind als **fiktiv** gekennzeichnet (Hinweis im Hero, Spec-Tabelle, Formular-Note, Footer) ✅

## Einschränkungen / bekannte Unstimmigkeiten
- Kontakt-Formular sendet **nicht** (Demo) — `is-done`-Zustand markiert nach Validierung, Formular-Button deaktiviert.
- Gehen/Winken werden prozedural per Rotation generiert — Fuß-Boden-Kontakt ist vereinfacht (keine IK), daher Zustände optisch glaubhaft, aber ohne echte Laufphysik.
- Anwesenheit einer unabhängigen Benutzerführung über Rotationen; Bewegung via URL-Parameter `?freeze` und `?mode` ist für Tests gedacht und im normalen Browsing unsichtbar.

## Geprüfte Szenarien
- Screenshot-Pipeline in 1920×1080: Idle, Gehen, Winken jeweils geprüft — alle rendern fehlerfrei mit kontrastreicher Text/Viewer-Aufteilung.
- Formular-Validierung (Name/E-Mail/Nachricht) funktioniert (Felder färbt auf Fehler, Erfolgsbox nach erfolgreicher Validierung).
