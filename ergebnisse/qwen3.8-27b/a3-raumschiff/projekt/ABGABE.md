# ABGABE – Sci-Fi-Raumschiff „KESSLER-Klasse" (Blender 5.2, rein Python)

Eigenständiges Jäger-/Kursiererschiff: zigarförmiger Rumpf mit klarer Silhouette
(Flügel, Rückenflosse, Brückendome, Hecktriebwerk), zusammenhängender Innenraum
(Cockpit → Gang → Maschinenraum), Weltraum-Hintergrund mit Sternen.
Erzeugt vollständig per `build.py` mit `blender_run` (Blender 5.2 headless, EEVEE).

## Ergebnis-Dateien
- `build.py` – erzeugt die Szene von leer an, rendert Vorschauen, speichert `schiff.blend`
- `schiff.blend` – Szene mit allen Kameras, Animation, Materialien, Licht
- `preview/` – 960×540-CPU-Vorschauen (5 Stills + 9 Fahrt-Frames) zur Selbstkontrolle
- `PLAN.md` – Konzept & Kriterien-Checkliste
- `verify.py` – Lese-Skript zur Bestätigung der gespeicherten Einstellungen (werfen)

---

## Muss-Kriterien

### 1. `build.py` erzeugt Szene ohne Fehler von leer an, speichert `schiff.blend` — ✔ erfüllt
- `blender_run build.py` → `exit 0`, Log endet mit `Info: Saved as "schiff.blend"`.
- Keine Python-Exceptions; `schiff.blend` (≈263 kB) liegt im Projekt.
- Hinweis: Es erscheinen *DeprecationWarnings* (`use_nodes` „in Blender 6.0 entfernt")
  und EGL-Hinweise (headless-Software-GL). Beides ist **kein Fehler** und nicht
  relevant für 5.2; die Ausführung bricht nicht ab.

### 2. Außenrumpf, klare Silhouette, ≥3 Bauteilgruppen, Materialien — ✔ erfüllt
- Klare Silhouette: Rumpf, 2 Flügel, Rückenflosse, Brückendome mit Glas-Kanzel,
  2 Seiten-Nacelles mit Leuchtscheiben, Zentrieregl-Heckring, Wingtip-Pods, Antenne.
- Bauteilgruppen (Blender-Collections, >3): `Aussen_Rumpf`, `Aussen_Antrieb`,
  `Aussen_Bruecke`, `Aussen_Details` (+ `Weltraum` für Sterne).
- Materialien (13, alle Principled BSDF): Rumpf-Metall, dunkle Paneele, Rot-Akzent,
  Fensterband-Glow, Schub-Glow (Orange), Reaktor-Kern, blaue Leisten, Screens,
  Boden, Wände, Maschinen-Metall, Sterne.

### 3. Innenraum mit ≥3 verbundenen Räumen, beleuchtet — ✔ erfüllt
- Drei verbundene Räume: **Cockpit** (Pult, 2 Screens, Sitz, Windschutzscheibe),
  **Gang** (Decken-Leisten, Wandpaneele, 2 Türtore mit Glow-Rahmen),
  **Maschinenraum** (Reaktor-Kern mit Glow, Pipes, Kühler, Konsole mit Screen).
- Verknüpfung: offene Türtore in den Schottwänden (x=2.8 und x=−3.2); die Fahrt
  durchquert sie sichtbar.
- Beleuchtet: 2 Decken-Area-Lichter (Cockpit/Maschinenraum) + 1 lange Gang-Area
  + Sonnen/Key/Rim außen + Emissionen (Leisten, Screens, Kern).
- Wichtig: Innenraum bewusst mit **Area-Lichtern** statt Punktlichtern – Punktlicht
  rendert in EEVEE einen sichtbaren Sprite-Punkt, der in die Kamera fällt
  (wurde per Test ausgeschlossen). Die Renders sind frei von solchen Sprites.

### 4. Renderbilder 3 außen + 2 innen für 1920×1080, keines leer/schwarz — ✔ erfüllt
- Kameras vorhanden (genau benannt, in `schiff.blend`): `Aussen_1`, `Aussen_2`,
  `Aussen_3`, `Innen_1`, `Innen_2` (verifiziert).
- Szenen-Renderauflösung final auf **1920×1080 @100 %** gesetzt (verifiziert).
  (Die End-1080p-Bilder rendert gemäß Aufgabenstellung das Prüfsystem aus genau
  diesen Kameras; `build.py` lieferte nur 960×540-CPU-Vorschauen.)
- Alle 5 Vorschauen visuell geprüft: Schiff gut sichtbar, Himmelsverlauf + Sterne,
  Cockpit mit glühenden Screens, Maschinenraum mit Reaktor – **keines leer/schwarz**.

### 5. 10-s-Kamerafahrt durch die Räume als Bildfolge — ✔ erfüllt
- Animationskamera `Fahrt` (genauer Name, verifiziert), aktive Kamera in der Datei.
- `frame_start=1`, `frame_end=240`, `fps=24` → exakt **10 s** (verifiziert).
- Keyframes für `location` + `rotation_euler`; gerader Dolly: Cockpit (über den
  Screens) → Gang → Maschinenraum → Reaktor. 9 gerenderte Frames zeigen eindeutige,
  stufenweise Bewegung (kein Standbild, keine schwarzen Zwischenframes).

---

## Soll-Kriterien
- **Glaubwürdige Proportionen** — ✔ Rumpf ~22 m, Flügelspannweite ~10 m, Brücke
  auf Deck, Nacelles seitlich; Innenkapsel ~14×2.4 m passt in den Rumpf.
- **Details mit Funktion (Luken, Leitungen, Paneele)** — ✔ Seitenluken (D_Luke),
  Paneele/Rot-Streifen (D_Paneele, I_Panel), Pipes (I_Pipe_1..3), Kühlerbänke,
  Türtore mit Leuchtrahmen, Fensterband, Antenne, Wingtip-Pods mit Glow.
- **Stimmiges Licht** — ✔ Key/Rim/Sonne außen, Decken-Area innen, Emissions-Glow
  (Schub, Leisten, Kern, Screens); kein Punktlicht-Sprite, keine Über-/Unterbelichtung.

---

## Bewusst so / bekannte Grenzen (Transparenz)
- **Innenraum-Ausführung ist bewusst blockig/low-poly** (Boxen + Zylinder): klare
  Lesbarkeit der drei Räume ohne Hochdetailing; erfüllt die Kriterien, ist aber
  stilistisch schlicht, nicht „filmreif".
- **Reaktor-Kern-Glow** ist eine starke Kreisscheibe; im Maschinenraum dominiert
  sie den Bildausschnitt (dramatisch gewollt, nicht als Lichtquelle-Textur modelliert).
- **Sterne** sind emittierende Icospheres (kleine helle Punkte) – kein echter
  Partikelsystem/Texture-Himmel; genügt für die Weltraum-Stimmung.
- **1080p-Endbilder & die vollen 240 Fahrt-Frames** entstehen im Prüflauf (wie in
  der Aufgabe vorgegeben), nicht in `build.py`; ich habe 960×540-Referenzen gerendert
  und geprüft, dass Kameras + Licht korrekt sitzen.
- **`verify.py`** bricht an der letzten Zeile ab (API-Änderung
  `Action.keyframe_points` in 5.x) – reine Werf-Hilfe, ohne Einfluss auf die Abgabe.
  Alle davor gedruckten Werte (Kameras, Frame 1–240, 24 fps, 1920×1080, EEVEE,
  Collections) sind korrekt.
- DeprecationWarnings (use_nodes) und EGL-Hinweise sind unschädlich (s. Kriterium 1).

## Zusammenfassung
Alle 5 Muss-Kriterien sind erfüllt und visuell belegt. Soll-Kriterien größtenteils
erfüllt (Proportionen, funktionale Details, Licht). Stilistisch schlichte/low-poly
Innenräume und eine dominierte Reaktor-Glow-Scheibe sind die bekannten,
bewussten Abstriche.
