# PLAN â€“ Vermessungskreuzer â€žKR-4 Kranichâ€œ (eigener Entwurf)

## Konzept (5 SÃ¤tze)
Ein ca. 45 m langes Vermessungs- und Frachtschiff mit facettiertem, keilfÃ¶rmigem Rumpf, der sich zum Bug hin verjÃ¼ngt.
Drei Bauteilgruppen bestimmen die Silhouette: Rumpf (gelofteter Achteck-Querschnitt mit Paneelen), Antrieb (Zentraltriebwerk + zwei Gondeln an gepfeilten FlÃ¼geln mit KÃ¼hlrippen) und eine aufgesetzte BrÃ¼cke mit Fensterband.
Funktionale Details: Luftschleuse mit Warnstreifen, Treibstoffleitungen, KÃ¼hlpaneele, RCS-DÃ¼sen, Positionslichter, Antennen, Fahrwerksklappen.
Innen liegen Cockpit â†’ Gang â†’ Maschinenraum hintereinander auf einer Ebene, durch TÃ¼rÃ¶ffnungen verbunden, jeweils mit Lampen und leuchtenden Bildschirmen/Lichtleisten.
Die Kamera â€žFahrtâ€œ startet im Cockpit, dreht sich zur TÃ¼r, fÃ¤hrt durch den Gang und umkreist den Reaktor im Maschinenraum (240 Bilder, 24 fps).

## Dateistruktur
- `build.py` â€“ baut die komplette Szene von leer an, speichert `schiff.blend`
- `schiff.blend` â€“ Ergebnis
- `PLAN.md`, `ABGABE.md`

## Muss-Kriterien
- [x] 1. build.py lÃ¤uft fehlerfrei von leer an, speichert schiff.blend
- [x] 2. AuÃŸenrumpf, klare Silhouette, â‰¥3 Bauteilgruppen (Rumpf, Antrieb, BrÃ¼cke, + FlÃ¼gel/Details), Materialien
- [x] 3. Innenraum: Cockpit, Gang, Maschinenraum verbunden, beleuchtet
- [x] 4. Kameras Aussen_1..3, Innen_1..2, 1920Ã—1080, kein Bild leer/schwarz (Vorschau prÃ¼fen)
- [x] 5. Kamera â€žFahrtâ€œ animiert, Bild 1â€“240, 24 fps, durch alle RÃ¤ume

## Soll
- glaubwÃ¼rdige Proportionen (RaumhÃ¶he 2,4â€“3,4 m, TÃ¼ren 2,1 m)
- Details mit Funktion (Luken, Leitungen, Paneele)
- stimmiges Licht (Sonne + kÃ¼hles FÃ¼lllicht auÃŸen, warme/kÃ¼hle Akzente innen)
