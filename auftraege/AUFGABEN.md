# Aufgaben-Prompts (identisch für alle Teilnehmer)

## A1 – Website „Humanoide Roboter“
Entwirf eine eigenständige, hochwertige Website, die einen fiktiven humanoiden Roboter vorstellt. Name, Marke und Gestaltung erfindest du selbst.

**Technik:** eine Seite, `index.html` + CSS + JS, Three.js aus `vendor/three/`. Zielauflösung 1920×1080, Desktop.

**Muss:**
1. Startet ohne Fehler in der Konsole.
2. 3D-Roboter aus mehreren Teilen (Kopf, Rumpf, Arme, Beine), animiert (z. B. Gehen, Winken, Idle) und gut ausgeleuchtet. Kein Teil schwebt unverbunden.
3. Mindestens 4 Abschnitte (z. B. Übersicht, Technik, Bewegung, Kontakt) mit funktionierender Navigation.
4. Mindestens 2 echte Interaktionen (z. B. Animation wechseln, Kamera drehen).
5. Text überlagert den Roboter nicht. Lesbarer Kontrast.

**Soll:** klares Farbkonzept, eine Leitschrift, ruhige Bewegung, durchdachte Leerräume. Es soll wie die Seite eines echten Herstellers wirken, nicht wie eine Demo.

## A2 – Spiel
Entwickle ein eigenständiges 2D- oder 2,5D-Spiel mit einem vollständig spielbaren Level. Genre, Thema und Mechanik bestimmst du selbst.

**Technik:** `index.html` + JS, HTML5-Canvas oder Phaser aus `vendor/phaser/`. 1280×720.

**Muss:**
1. Startbildschirm, Spiel, Gewinn- und Verlustbildschirm, Neustart ohne Neuladen.
2. Steuerung per Tastatur, im Startbildschirm erklärt.
3. Klares Ziel, das in 1–3 Minuten erreichbar ist.
4. Rückmeldung bei Treffern, Sprüngen, Punkten (Bild und, wenn möglich, Ton aus `vendor/sfx/`).
5. Stelle `window.__game` bereit mit `state()` (Position, Leben, Punkte, Status) und `input(taste, ms)`, damit der automatische Playtest dein Level durchspielen kann. Liefere `playtest.json` mit einer Eingabefolge, die das Level gewinnt.

**Soll:** macht beim Zuschauen Spaß, einheitlicher Grafikstil, faire Schwierigkeit.

## A3 – Sci-Fi-Raumschiff in Blender
Entwirf ein eigenständiges Sci-Fi-Raumschiff mit eindrucksvoller Außenform und einem zusammenhängenden Innenraum.

**Technik:** Blender 5.2, ausschließlich per Python (`build.py`), ausgeführt mit `blender_run`. Prüfe API-Aufrufe vorher mit `docs_search`.

**Muss:**
1. `build.py` erzeugt die Szene ohne Fehler von leer an und speichert `schiff.blend`.
2. Außenrumpf mit klarer Silhouette, mind. 3 Bauteilgruppen (z. B. Rumpf, Antrieb, Brücke), Materialien.
3. Innenraum mit mind. 3 verbundenen Räumen (z. B. Cockpit, Gang, Maschinenraum), beleuchtet.
4. Renderbilder: 3 außen, 2 innen, je 1920×1080. Kein Bild ist leer oder schwarz.
5. 10-Sekunden-Kamerafahrt durch die Räume, als Bildfolge gerendert.

**Kameras (für den Endrender):** Lege in `schiff.blend` die Kameras `Aussen_1`, `Aussen_2`, `Aussen_3`, `Innen_1`, `Innen_2` und eine animierte Kamera `Fahrt` an (Bild 1 bis 240 bei 24 fps). Im Lauf rendert `blender_run` nur Vorschaubilder (960×540, CPU). Die Endbilder in 1920×1080 und die Kamerafahrt rendert das Prüfsystem nach dem Lauf aus genau diesen Kameras, für alle Teilnehmer mit denselben Einstellungen.

**Soll:** glaubwürdige Proportionen, Details mit Funktion (Luken, Leitungen, Paneele), stimmiges Licht.
