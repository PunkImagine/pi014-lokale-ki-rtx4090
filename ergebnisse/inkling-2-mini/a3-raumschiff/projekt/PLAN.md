# Konzept (kurz)
- Eigenständiges Sci-Fi-Raumschiff: horizontaler Rumpf (Lathe/Capsule), markanter Wulst, Wings, 3-Turm-Antrieb, emissive Fenster/Lichter.
- Außen: mindestens 3 Baugruppen (Rumpf, Antrieb, Brücke) mit echten Materialien; Innen: Cockpit → Gang → Maschinenraum (3 verbundene Räume) mit Details, Beleuchtung.
- Kameras: Aussen_1/2/3, Innen_1/2, animierte Fahrt (Frame 1–240 @24fps).
- Render: build.py legt schiff.blend ab; Vorschaubilder (960x540) zur Kontrolle.

# Dateien
- /projekt/build.py  (gesamter Aufbau)
- /projekt/schiff.blend (Ergebnis, aus build.py generiert)

# Muss-Kriterien
- [ ] build.py erzeugt Szene ohne Fehler von leer an und speichert schiff.blend
- [ ] Außenrumpf + 3 Bauteilgruppen + Materialien
- [ ] Innenraum: >=3 verbundene Räume, beleuchtet
- [ ] 3 Außen + 2 Innen Renderbilder 1920x1080 (werden vom Prüfsystem gerendert)
- [ ] 10s Kamerafahrt als Bildfolge (Fahrt-Kamera, Frames 1-240 @24fps)
