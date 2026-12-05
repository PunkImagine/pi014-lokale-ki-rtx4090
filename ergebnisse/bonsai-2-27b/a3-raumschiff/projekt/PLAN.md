# A3 – Sci-Fi-Raumschiff (Blender 5.2, Python-only)

## Konzept (5 Sätze)
1. Das Schiff "VORBEU 9" ist ein 30-Einheit-langer Keilrumpf: breites Cockpitleit, zentraler Gang, breiter Maschinenraum, zwei Seitenwinge und Heckantrieb mit leuchtenden Abgasringen.
2. Außenform: bmesh-Ringrumpf (8 Querschnitten), Brücke als Superstruktur mit Glasfront, Ruder/Flosse und Antenne; 3+ Materialen (Dunkelmetall, Akzentmetall, Glas, Emitter, Innenverkleidung, Deck, Leuchtbänder, Screens).
3. Innenraum: 3 verbundene Räume (Cockpit X 8–15, Gang X -8–8, Maschinenraum X -14,5–-8) mit Türöffnungen, LED-Leuchtbändern, Konsolen und Reaktor; je ein Innenlicht.
4. Kameras: Aussen_1/2/3 (Front, Heck, Seite) und Innen_1/2 (Cockpit, Maschinenraum) plus animierte Fahrt (f1–f240, 24 fps = 10 s) von Cockpit über Gang in den Maschinenraum, Kamerafokus 400 mm.
5. build.py erzeugt die Szene leere, speichert /projekt/schiff.blend, rendert per Preview-Hook (960×540) Testbilder nach /projekt/render; Endrender übernimmt das Prüfsystem.

## Struktur
- build_helpers.py – bmesh-Helfen (Cube, Zylinder, Ringrumpf, Licht, Kamera-Aiming)
- build_materials.py – Material-Fabrik
- build_scene.py – Rumpf, Flügel, Brücke, Antrieb, Innenraum, Lichter
- build_cams.py – 5 Standkameras + Fahrt-Anime
- build.py – Assembly, Preview-Render, speichern

## Muss-Checkliste
- [ ] 1. build.py ohne Fehler, schiff.blend gespeichert
- [ ] 2. Außenrumpf + Silhouette, 4 Bauteilgruppen (Collections), 8 Materialien
- [ ] 3. 3 verbundene Innenräume, 7 Lichter, Innenbeleuchtung
- [ ] 4. 3 Außen-/2 Innen-Still (Endrender) 1920×1080, nicht leer
- [ ] 5. Fahrt f1–240 @24 fps als Bildfolge (Endrender)
