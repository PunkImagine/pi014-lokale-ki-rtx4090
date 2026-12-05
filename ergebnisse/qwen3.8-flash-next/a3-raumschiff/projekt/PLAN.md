# PLAN – A3 Sci-Fi-Raumschiff (Blender 5.2, nur Python)

## Konzept in 5 Saetzen
Das Schiff "MERIDIAN KV-9" ist ein langer, abgeflachter Forschungs- und Frachtkreuzer: ein gedrechselter
Rumpf mit spitzem Bug, ein Rueckenaufbau mit verglaster Bruecke, zwei pfeilfoermige Tragflaechen mit
Spitzen-Gondeln und ein Heckantrieb aus drei Nacellen mit gluehenden Auslaessen.
Die Silhouette ist bewusst eindeutig: flacher, breiter Rumpf, hohe Bruecke vorn, weit ausschwingende
Fluegel, drei Hecktriebe, dazu Dockring, Antenn mast und Frachtpaletten als erkennbare Details.
Im Inneren fuehrt ein durchgaengiges Deck vom Cockpit ueber einen schmalen Gang und eine Zentrale
(Kreuzung mit Kabine) in den Maschinenraum mit Reaktorkern – alle Raeume sind durch Tueren verbunden.
Die Kamerafahrt fliegt diese Achse von vorn nach hinten ab und endet in einer Umfahrung des Reaktors.

## Dateistruktur
- `build.py`  – orchestriert: Szene leer starten, Aussenhaut, Innenraum, Licht, 6 Kameras, Render-Settings, speichert `schiff.blend`
- `layout.py` – Masse des Schiffs / Raeume (Rumpfprofil, Raumboxen, Wegpunkte der Fahrt)
- `helpers.py`– Netz-Helfer (Box, Zylinder, Kegel, Kugel, Torus, Lathe/Drehkoerper, Prisma, Wand mit Tueröffnung)
- `mats.py`   – Materialien (Hull, Panzerung, Akzent, Glas, Emission, Innenwaende, Boden, Screens)
- `exterior.py` – Rumpf, Bruecke, Tragflaechen, Antrieb, Details (Greebles, Lukring, Mast, Fracht)
- `interior.py` – Cockpit, Gang, Zentrale + Kabine, Maschinenraum, Lampen, Leitungen, Tueren
- `rig.py`     – Welt (Sternenfeld), Sonnen, Innenlicht, Kameras Aussen_1..3, Innen_1..2, animierte Fahrt

## Muss-Kriterien (abhaken)
1. [ ] `build.py` erzeugt die Szene fehlerfrei von leer und speichert `schiff.blend`
2. [ ] Aussenrumpf mit klarer Silhouette, >= 3 Bauteilgruppen, Materialien
3. [ ] Innenraum mit >= 3 verbundenen Raeumen, beleuchtet
4. [ ] Renderbilder: 3 aussen, 2 innen, je 1920x1080, keines leer/schwarz
5. [ ] 10-Sekunden-Kamerafahrt (Frames 1-240 @ 24 fps) als Bildfolge
6. [ ] Kamernamed in `schiff.blend`: Aussen_1, Aussen_2, Aussen_3, Innen_1, Innen_2, Fahrt

## Soll
Glaubwuerdige Proportionen (1 Unit = 1 m), Lukringe, Leitungen, Paneele, Warnstreifen,
Leitwerks- und RCS-Details, stimmiges Licht (Sonne + Planetenfuellung + Innenlampen).
