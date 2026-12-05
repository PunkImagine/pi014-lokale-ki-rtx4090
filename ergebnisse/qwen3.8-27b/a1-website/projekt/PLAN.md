# A1 – Website „Humanoide Roboter“ – Plan

## Konzept (5 Sätze)
1. Fiktiver Hersteller **Arqon Robotic Systems** stellt den humanoiden Roboter **Eos E‑1** auf einer eingleisigen, editorialen Produktseite vor.
2. Rechter Bildbereich: dauerhafte 3D‑Szene (Three.js, WebGL) mit dem prozedural aus ~30 Meshes aufgebauten Roboter (Kopf, Rumpf, Arme, Beine) auf einer Präsentations‑Scheibe, Studio‑Beleuchtung mit Schatten.
3. Linke Spalte: vier Abschnitte (Übersicht, Technik, Bewegung, Kontakt) mit fester Navigation; Text und Roboter teilen sich die Fläche strikt (50/50), Überlappung wird baulich ausgeschlossen.
4. Interaktionen: Animation wechseln (Idle / Winken / Gehen, weich überblendet), Kamera per Ziehen drehen (mit Dämpfung + Auto‑Drehung), Finish‑Farbe wechseln (Kondens / Graphit / Sande) – drei echte, sichtbare Interaktionen.
5. Farbkonzept: Kohle‑Grundton, warmes Signal‑Amber als Akzent, kalt‑blau als Gegenlicht; Leitschrift = geometrische Sans (Avenir/Futura‑Stack), Fließtext in einer Serif (Iowan/Palatino), Zahlen in Monospace.

## Dateistruktur
```
/projekt
├── PLAN.md, ABGABE.md
├── index.html        # Struktur: Header, 4 Sektionen, Stage (3D), Footer
├── style.css         # Layout 50/50, Typo, Farbkonzept, HUD, Form
├── main.js           # Three.js‑Szene, Roboter, Animationen, UI
└── vendor/three      # (mitgeliefert) three.module.js + addons
```

## Muss‑Kriterien
- [x] M1 Start ohne Konsole‑Fehler (Screenshot‑Check)
- [x] M2 3D‑Roboter aus Kopf/Rumpf/Armen/Beinen, animiert (Idle, Winken, Gehen), gut ausgeleuchtet, keine schwebenden Teile (gemeinsame Wurzel, Gelenk‑Pivots)
- [x] M3 4 Abschnitte + funktionierende Navigation (Anker + aktive Markierung)
- [x] M4 ≥2 echte Interaktionen (Animation, Kamera‑Drehen, Finish)
- [x] M5 Text überlagert Roboter nie (Split‑Layout), Kontrast geprüft

## Soll
- [x] klares Farbkonzept (Kohle + Amber + Kaltblau)
- [x] Leitschrift + Serif‑Kontrast, Monospace‑Zahlen
- [x] ruhige Bewegung (Dämpfung, Auto‑Drehung langsam, Blinken, Brustleuchte‑Puls)
- [x] Leerräume: großzügige Sektions‑Padding, max. 2 Spalten
- [x] „echt“ wirken: Specs mit *Höchstdaten*, Impressum‑Hinweis „fiktiv“, keine Marken

## Risiken / Hinweise
- Alle Zahlen fiktiv → als „illustrativ / Höchstdaten“ gekennzeichnet.
- Three r2026: `three.module.js` via importmap, `RoundedBoxGeometry` aus addons (importiert intern `three` → importmap nötig).
- Kein Wheel‑Zoom (würde Seiten‑Scroll blockieren), Zoom bleibt fest – Produkt‑Look.


## Abgeschlossen
Alle Muss- und Soll-Kriterien geprüft per Screenshot (1920×1080):
- Start ohne Konsole‑Fehler ✓ (nach Fix von Clock‑Deprecation & PCFSoftShadowMap)
- Roboter: 4 Gliedmaßenpaare/Kopf/Rumpf, Idle/Winken/Gehen, Studio‑Licht + Schatten ✓
- 4 Abschnitte, Anker‑Nav mit aktiver Markierung ✓
- 3 Interaktionen: Animation‑Wechsel, Kamera‑Drehen (+Auto), Finish ✓
- Text/Roboter getrennt (50/50), Kontrast geprüft ✓
