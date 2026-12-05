# ABGABE â€“ Vermessungskreuzer â€žKR-4 Kranichâ€œ (eigener Entwurf)

## Dateien
- `build.py` â€“ baut die Szene von leer an (`read_factory_settings(use_empty=True)`) und speichert `schiff.blend`
- `schiff.blend` â€“ fertige Szene mit allen Kameras
- `vorschau.py`, `pruefen.py` â€“ nur Hilfsskripte fÃ¼r die Vorschau (bauen + 960Ã—540-Cycles-Render nach `vorschau/`)
- `vorschau/*.png`, `vorschau/index.html` â€“ zuletzt geprÃ¼fte Vorschaubilder

## Muss-Kriterien
| # | Kriterium | Status | Nachweis |
|---|-----------|--------|----------|
| 1 | build.py lÃ¤uft fehlerfrei von leer an, speichert schiff.blend | âœ… erfÃ¼llt | Log: `Saved as "schiff.blend"`, keine Fehler und keine Warnungen |
| 2 | AuÃŸenrumpf mit klarer Silhouette, â‰¥3 Bauteilgruppen, Materialien | âœ… erfÃ¼llt | Collections `Aussen_Rumpf` (gelofteter Rumpf mit Achteck-Querschnitt), `Aussen_Antrieb` (Haupttriebwerk, 2 NebendÃ¼sen, 2 Gondeln, FlÃ¼gel, Leitwerke, RÃ¼ckenfinne, Abgasfahnen), `Aussen_Bruecke` (aufgesetzte BrÃ¼cke mit Frontscheibe, Seitenfenstern, Sensorkuppel, AntennenschÃ¼ssel), `Aussen_Details`; 34 Materialien |
| 3 | â‰¥3 verbundene, beleuchtete RÃ¤ume | âœ… erfÃ¼llt | Cockpit (6,5Ã—5,2Ã—2,7 m) â†’ TÃ¼r â†’ Gang (13Ã—2,4Ã—2,4 m) â†’ TÃ¼r â†’ Maschinenraum (10Ã—8Ã—3,4 m); 10 Innenlichter plus leuchtende Lichtleisten und Schirme |
| 4 | Kameras Aussen_1â€“3 und Innen_1â€“2, 1920Ã—1080, kein Bild leer oder schwarz | âœ… erfÃ¼llt | AuflÃ¶sung in der Datei: 1920Ã—1080 bei 100 %. Alle 5 Vorschauen mit Cycles gerendert und angesehen, alle hell und gefÃ¼llt. ZusÃ¤tzlich mit EEVEE gegengeprÃ¼ft, ebenfalls korrekt |
| 5 | Kamerafahrt `Fahrt`, Bild 1â€“240, 24 fps | âœ… erfÃ¼llt | 240 Keyframes (Position + Quaternion). Die Fahrt fÃ¼hrt vom Cockpit durch die TÃ¼r und den Gang in den Maschinenraum und schwenkt dort um den Reaktor. Das Skript prÃ¼ft automatisch, dass jedes Bild in einem begehbaren Raum oder TÃ¼rdurchgang liegt (Ergebnis â€žkeineâ€œ VerstÃ¶ÃŸe). 12 Bilder der Fahrt habe ich als Vorschau gerendert |

## Soll
- **Proportionen:** Schiff 50 m lang, RaumhÃ¶hen 2,4â€“3,4 m, TÃ¼ren 1,3Ã—2,1 m, Sitze, Konsolen und GelÃ¤nderhÃ¶hen in MenschengrÃ¶ÃŸe. Der Innenraum passt in den Rumpf, das habe ich an den Querschnitten nachgerechnet.
- **Details mit Funktion:**
  - Luftschleuse mit Warnrahmen, auÃŸen und innen an derselben Stelle (x = 2 m)
  - Bullaugen auf GanghÃ¶he
  - Treibstoff- und KÃ¼hlleitungen mit Schellen
  - KÃ¼hlradiatoren auf den FlÃ¼geln mit glÃ¼hender Grundplatte
  - RCS-DÃ¼senblÃ¶cke
  - Positionslichter: Backbord rot, Steuerbord grÃ¼n, weiÃŸe Blitzer
  - Fahrwerksklappen, Frachtrampe, Wartungsluke, LÃ¼ftungsgitter
  - Plattenfugen Ã¼ber ein normalenabhÃ¤ngiges, versetztes Shader-Raster
  - innen: Rohrleitungen, Spanten, Bodenleitlichter, SchaltkÃ¤sten, ReaktorkÃ¤fig mit KÃ¼hlleitungen und ein Triebwerksflansch
- **Licht:**
  - auÃŸen: warme Sonne als Hauptlicht, warmes FÃ¼lllicht vom Planeten, kÃ¼hles Kantenlicht, dazu Sternenhimmel mit leichtem Nebel und ein Gasriese
  - innen: neutral-warm im Cockpit, kÃ¼hl im Gang, warm im Maschinenraum mit cyanfarbenem Reaktorkern

## Hinweise
- Die Render-Engine in der Datei ist Cycles (64 Samples, Denoising, persistente Daten). EEVEE habe ich ebenfalls getestet: Es rendert headless korrekt, die Abgasfahnen sind dafÃ¼r auf â€žBlendedâ€œ gestellt.
- Die Lichtobjekte sind fÃ¼r die Kamera unsichtbar. Die Leuchtmaterialien der Lampen bleiben sichtbar.
- Endbilder und Kamerafahrt in 1920Ã—1080 habe ich nicht selbst gerendert, das Ã¼bernimmt laut Aufgabe das PrÃ¼fsystem. Die Vorschauen sind 960Ã—540.
- Den Planeten und die Bildschirminhalte habe ich frei erfunden. Messwerte gibt es keine.

## Nicht erfÃ¼llt / EinschrÃ¤nkungen
- Das Cockpitfenster ist innen ein leuchtender Panoramaschirm und kein echter Durchblick. So bleibt das Bild unabhÃ¤ngig von der Render-Engine stabil.
- Die Abgasfahnen sind stilisierte, halbtransparente Kegel und keine Volumen.
