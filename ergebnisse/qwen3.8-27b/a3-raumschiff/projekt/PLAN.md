# PLAN – Sci-Fi-Raumschiff (Blender 5.2, rein Python)

## Konzept (5 Sätze)
1. Ein eigener Jäger-/Kursiererschiff-Typ „KESSLER-Klasse": zigarförmiger Hauptkörper (skalierte UV-Kugel) mit klarer Silhouette durch Brückenturm mit Glas, geswepte Flügel mit Spitzpods, Rückenflosse und Hecktriebwerk.
2. Antrieb als eigene Gruppe: zwei Seiten-Nacelles mit Leuchtscheiben, Zentrieregl-Heckring und orangefarbenen Schub-Glow-Lichtern.
3. Innenraum als zusammenhängende Kapsel: Cockpit (Pult, Screens, Sitz) – Gang (Lichtleisten, Türrahmen, Paneele) – Maschinenraum (Motorblock, Pipes, Kühler), verbunden durch zwei offene Türtore.
4. Materialmodell auf Principled BSDF: Rumpf-Metall, dunkle Panels, Akzentrot, Glas (Transmission), Emission für Glow/Screens; Weltraum-Hintergrund als Farbverlauf + Sterne.
5. Kameras: Aussen_1..3 (3/4-Vorder-, 3/4-Hinter-/Antrieb-, Seitenprofil), Innen_1 (Cockpit nach vorn), Innen_2 (Gang → Maschinenraum), plus animierte `Fahrt` (240 Frames @ 24 fps) von Cockpit durch den Gang in den Maschinenraum.

## Dateistruktur
- `PLAN.md` – dieses Dokument
- `build.py` – erzeugt die komplette Szene, Kameras, Animation, rendert 960×540-Vorschauen, speichert `schiff.blend`
- `schiff.blend` – Ergebnis-Datei mit allen Kameras + `Fahrt`
- `preview/` – 960×540-Vorschau-Stills + Fahrt-Frames (nur zur Selbstkontrolle)
- `ABGABE.md` – Kriterien-Check

## Muss-Kriterien (Abhaken)
- [x] 1. `build.py` erzeugt Szene ohne Fehler von leer, speichert `schiff.blend`
- [x] 2. Außenrumpf, klare Silhouette, ≥3 Bauteilgruppen (Aussen_Rumpf, Aussen_Antrieb, Aussen_Bruecke, Aussen_Details), Materialien
- [x] 3. Innenraum ≥3 verbundene Räume (Cockpit, Gang, Maschinenraum), beleuchtet
- [x] 4. Kameras Aussen_1..3, Innen_1..2 für 1920×1080-Endrender vorhanden, Vorschauen nicht leer/schwarz
- [x] 5. `Fahrt`-Kamera animiert, Frames 1–240 @ 24 fps (10 s)

## Soll (Gestaltung)
- [x] Proportionen stimmig (Länge ~22 m, Breite ~10 m inkl. Flügel)
- [x] Details mit Funktion: Luken, Paneele, Pipes, Türrahmen, Kanzel, Antenne
- [x] Licht: Sonne + Key/Rim-Area + Innenraum-Punktleuchten + Glow-Emissionen

## Bau-Schritte
1. Grundgerüst + Materialien + Rumpf/Vorschau prüfen
2. Antrieb/Flügel/Brücke/Details
3. Innenraum + Innenbeleuchtung
4. Kameras + Fahrt-Animation
5. Render-Vorschauen (960×540), Nachjustierung (Framing, Licht)
6. `schiff.blend` speichern, ABGABE.md
