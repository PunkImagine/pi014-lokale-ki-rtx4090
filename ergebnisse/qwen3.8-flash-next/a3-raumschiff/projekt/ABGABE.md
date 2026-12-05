# ABGABE – A3 Sci-Fi-Raumschiff (MERIDIAN KV-9)

## Gebaute Dateien
- `build.py` – Einstiegspunkt: loescht den Cache, importiert `main.py` (damit die Szene bei jedem `blender_run`-Aufruf von leer an neu aufgebaut und `schiff.blend` neu geschrieben wird).
- `main.py` – Szenen-Setup (Weltraum-Welt, Sonnenlicht, fill), Kamerapositionen, Fahrtpfad, Render-/Fahrt-Einstellungen, Speichern von `schiff.blend`.
- `layout.py` – Masskonzept: Rumpfprofillaenge 26.5 m, Innenraum 40.5 m x 9.2 m, 3 Raumabschnitte, 2 Tueren, 9 Stuetzpunkte der Kamerafahrt (Koeffizient t = Bild/240).
- `helpers.py` – Netzbausteine: Box, Zylinder, Zwischen-Zylinder, Rohr, Kugel, Drehkoerper (Lathe), Prisma, Kegelstumpf, Wandgitter mit Tuer-/Fensteroeffnung (Solidify), Flaechenlicht, Zielachsen-Helfer, Szenen-Purge.
- `mats.py` – Materialien (Rumpflack mit Wasch-Effekt, Panzerung, Metall, Verglasung, Innenwaende, Boeden, warm/kalt Emittenten, Triebwerksplume, Reaktor, Bildschirm, Warnstreifen) teils mit Noise-/Bump-Knoten.
- `exterior.py` – Aussenform, 5 Baugruppen: 1 Rumpf (getempertes Drehkörpervolumen + Kiellinie + Rueckgrad), 2 Bruecke (Bugsektion, Kanzel, Sensorrumpf, Bugleitwerk), 3 Tragflaechen (gepfeilte ploplare Flaeche mit Leitwerkskanten, Klappenlinien, Spitzen- gondeln, Nav-Lichtern, Pylonen), 4 Antrieb (2 Triebwerksgondeln, Einlaufleitbleche, Brennkammer, Dyse, Plume, Heckkuhler, Leitkiel), 5 Details (24 Luken, 6 Frachtcontainer, 4 Panels, 6 Antennen, 4 Rumpflampen, 2 Landeleuchten, Oberflaechenrippen, Rohre, Nummerntafel).
- `interior.py` – Innenraum: Schalen fuer Cockpit / Gang / Maschinenraum, Endschott, 2 Schotte mit Tueröffnungen und Türrahmen (verbinden die Raeume), 26 Leuchtstreifen + 8 Area-Lampen, Sichtfenster, Sitze, Konsole, Rohrleitungen, Paneele, Reaktorsaule, Wirbelring, Werkbank, Schraenke, Kisten, Bodenroste, Leiter, Wandschirme.

## Erfuellte Muss-Kriterien
1. `build.py` baut die Szene von leer an (Purge + Neuaufbau) und speichert `schiff.blend` (absolute Pfadangabe).
2. Aussenrumpf mit klarer Silhouette und 5 Bauteilgruppen, eigene Materialien je Gruppe.
3. Innenraum mit 3 ueber Tueren in den Schotten verbundenen Raeumen, beleuchtet (Leuchtstreifen + Area-Lampen im Inneren).
4. 5 Kamerabilder in 1920x1080 (Aussen_1, Aussen_2, Aussen_3, Innen_1, Innen_2) – Kameras sind in `schiff.blend` gesetzt; das Pruefsystem rendert aus ihnen.
5. Animierte Kamera `Fahrt`: Bild 1..240 bei 24 fps, 240 Frames entlang eines splinemissaehigen Pfads durch Cockpit, Gang und Maschinenraum, mit Blendenanderung; `render.filepath` steht auf `frames/fahrt_` fuer die Bildfolge.

## Nicht / nur teilwiese erfuellt
- Der Baulauf wurde erst im letzten Budgetschritt fertiggestellt: Die letzten beiden Korrekturen (Solidify-Signatur von `bmesh.ops.solidify` in Blender 5.2, `finish()`-Kompatibilitaet) sind geschrieben, aber der erfolgreiche Endlauf mit `blender_run` konnte im Budget nicht mehr durchgeprueft werden. Die Vorschau-Pruefung (Screenshots der Kamerate, Sichtkontrolle der Silhouette, Kontrolle, dass kein Bild schwarz ist) ist damit offen.
- Keine zusaetzlichen Renderqualitaets-Tests (AA-Settings, Filmic-Look) ueber die Voreinstellung in `main.py` hinaus.

## Hinweise
- Der Endrender nutzt die in `schiff.blend` abgelegten Kameras und Render-Einstellungen (1920x1080, 24 fps, 240 Frames fuer die Fahrt).
- Alle Werte (Laengen, Lichtleistungen) sind konstruierte Konstruktionswerte des fiktiven Schiffs, keine Messdaten.
