# PLAN – Website „NOVUM T-9“ (fiktiver humanoider Roboter)

## Konzept in 5 Saetzen
Die Seite stellt den fiktiven humanoiden Arbeitroboter **NOVUM T-9** der Firma **Novum Robotics** vor.
Der Look ist eine ruhige, technische Hersteller-Site: dunkles Graphit, Signalorange als einziger Akzent,
Mono-Labels fuer Messwerte, serifoese Leitschrift als Leitmotiv („Bewegung braucht Verstehen“).
Der 3D-Roboter haelt als fixierte Studienseite rechts durchgehend die Bildschirmhaelfte, der Text fliesst
links in einer schmalen Spalte, ueberlagerungen sind damit ausgeschlossen.
Interaktionen: Animation wechseln (Idle/Gehen/Winken/Kalibrieren), Kamera per Drag + Scroll, Gelenkmarkierungen
ein-/ausblenden, Kamera-Reset, Kontaktformular mit Pruefung.

## Dateistruktur
```
index.html          Struktur, Abschnitte, Navigation
css/style.css       Farb- und Typokonzept, Layout 1920x1080
js/scene.js         Three.js: Roboteraufbau, Licht, Kamerasteuerung
js/anim.js          Pose-Keyframes (idle, walk, wave, calibrate), Blender
js/ui.js            Navigation, Scroll-Reveals, Buttons, Formular
vendor/three/...    (vorhanden, Module via Importmap)
```

## Muss-Kriterien (abhaken)
- [ ] 1 Start ohne Konsolenfehler (Importmap, keine fehlenden Dateien)
- [ ] 2 Roboter aus mehreren verbundenen Teilen: Kopf, Hals, Rumpf, Becken, 2 Arme (Oberarm, Elle, Hand, Finger), 2 Beine (Oberschenkel, Schaft, Fuss) – nichts schwebt
- [ ] 3 animation: Idle (Atmen/Blick), Gehen (Schrittzyklus), Winken, Kalibrieren
- [ ] 4 Beleuchtung: Key + Fill + Rim (orange/mint) + Hemisphere + Weichschatten + Bodening
- [ ] 5 >= 4 Abschnitte: Uebersicht, Technik, Bewegung, Einsatz, Kontakt – Navigation mit Active-State
- [ ] 6 >= 2 echte Interaktionen: Animationswechsel, Kameradrehung (Drag/Zoom), Gelenkmarkierungen, Formular
- [ ] 7 Text ueberlagert den Roboter nie (fixe Studienseite rechts, schmale Textspalte links)
- [ ] 8 Lesbarer Kontrast (mind. 7:1 fuer Fliesstext)

## Gestalt (Soll)
Klares Farbkonzept, eine Leitschrift, ruhige Kamerabewegung, grosse Leerraeume, Seriennummern-/Spekticker-Details.
