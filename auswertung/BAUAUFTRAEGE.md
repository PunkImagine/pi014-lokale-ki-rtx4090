# Bauaufträge (Block 2), ausgewertet am 04.12.2026

> Hinweis für PunkImagine: Erst **nach** der Blindbewertung lesen, sonst lassen sich die Kandidaten zuordnen.

12 gewertete Läufe: vier Teilnehmer, je drei Projekte. Aufgaben wie in `prompts/AUFGABEN.md`, Budget je Lauf 90 Minuten und 80 Werkzeugaufrufe, Reihenfolge ausgelost (`REIHENFOLGE.md`). Die lokalen Modelle liefen auf der RTX 4090 mit 64K Kontext, 16K Ausgabe je Antwort, Denkmodus laut Modellkarte und **ohne Speculative Decoding**. F1 ist Claude Code mit Opus 5.5, gesperrt auf dieselben acht Container-Werkzeuge.
Daten: `bauauftraege.csv` und `bauauftraege.json` (erzeugt mit `harness/sammeln.py`), Rohdaten je Lauf im genannten Ordner unter `ergebnisse\`.

## Ergebnis der automatischen Prüfung

„Muss“ = Muss-Kriterien aus der Aufgabe. Automatisch prüfbare Kriterien stehen als bestanden oder nicht bestanden da. Was nur ein Mensch sehen kann, entscheidet PunkImagines Blindbewertung (Mappe `Blindbewertung/`).

| Projekt | Teilnehmer | Muss bestanden / durchgefallen / offen für Blindbewertung | Zeit | Schritte | Ende |
|---|---|---:|---:|---:|---|
| Website | L1 Bonsai | 4 / 0 / 1 | 18,3 min | 56 | abgegeben |
| Website | L2 Qwen | 4 / 0 / 1 | 19,5 min | 35 | abgegeben |
| Website | L5 Inkling | 4 / 0 / 1 | 22,5 min | 67 | abgegeben |
| Website | F1 Claude | 4 / 0 / 1 | 22,8 min | 65 | abgegeben |
| Spiel | L1 Bonsai | 0 / 3 / 2 | 33,5 min | 80 | Schritte aufgebraucht |
| Spiel | L2 Qwen | 3 / 0 / 2 | 60,5 min | 70 | abgegeben |
| Spiel | L5 Inkling | 0 / 3 / 2 | 57,4 min | 80 | Schritte aufgebraucht |
| Spiel | F1 Claude | 3 / 0 / 2 | 41,9 min | 59 | abgegeben |
| Raumschiff | L1 Bonsai | 0 / 3 / 2 | 9,6 min | 80 | Schritte aufgebraucht |
| Raumschiff | L2 Qwen | 2 / 0 / 3 | 58,6 min | 73 | abgegeben |
| Raumschiff | L5 Inkling | 1 / 0 / 4 | 21,7 min | 80 | Schritte aufgebraucht |
| Raumschiff | F1 Claude | 2 / 0 / 3 | 28,4 min | 52 | abgegeben |

**Kurz:** Websites schaffen alle vier. Ein gewinnbares Spiel mit funktionierendem Neustart schaffen Qwen und Claude, Bonsai und Inkling nicht. Ein Raumschiff, das sich aus dem eigenen Skript neu bauen lässt, schaffen Qwen, Inkling und Claude; bei Bonsai baut das Skript das ganze Schiff samt Vorschaubildern und scheitert erst in der letzten Zeile am Speichern. Ob die Ergebnisse auch gut aussehen, entscheidet die Blindbewertung (Abschnitt unten). **Achtung:** Sie hat beim Spiel zwei automatische Urteile umgedreht: Qwens Spiel startet mit echten Tasten nicht, Inklings Spiel ist spielbar.

Woran die durchgefallenen Läufe gescheitert sind (aus Prüfdaten und Protokoll):
- **Bonsai, Spiel:** Das Spiel zeigt schon nach dem Laden den Bildschirm „VERLOREN.“, meldet intern aber den Zustand „start“ (korrigiert am 04.12. nach Sichtung der Aufnahme; vorher stand hier „bleibt auf dem Startbildschirm“); über die Testschnittstelle `window.__game.input` startet es nicht. Laut eigener Abgabe hat Bonsai zuvor einen Absturz beim Laden der Phaser-Szenen behoben.
- **Inkling, Spiel:** Das Spiel läuft, aber die mitgelieferte Gewinnfolge hat nur 3 Eingaben und kommt bis 28 % des Levels (ein Leben verloren).
- **Bonsai, Raumschiff:** `build.py` baut das Schiff und rendert alle sechs Vorschaubilder (drei außen, zwei innen, ein Bild der Fahrt-Kamera, unter `projekt\render\`). In der letzten Zeile ruft es `bpy.ops.wm.save_as` auf, einen Befehl, den es in Blender 5.2 nicht gibt (richtig: `save_as_mainfile`). Deshalb entsteht keine `schiff.blend`, und der Endrender in 1920×1080 kann nicht laufen. Nachgewiesen mit einem Neubau auf einer Kopie und gespeicherter Fehlermeldung am 04.12. Bonsai hat sein Budget von 80 Schritten in 9,6 Minuten verbraucht.

## Blindbewertung (PunkImagine, 04.12.2026)

PunkImagine hat alle zwölf Abgaben ohne Modellnamen angesehen und gespielt (Kennbuchstaben zufällig, Schlüssel erst danach geöffnet). Wertung in Worten, keine Punktzahlen.

| Projekt | Platz / Urteil | Teilnehmer | PunkImagines Begründung (sinngemäß) |
|---|---|---|---|
| Website | klarer Gewinner | F1 Claude (D) | alles auf höchstem Niveau |
| Website | ok | L5 Inkling (A) | insgesamt nicht übel, Gehanimation schlecht |
| Website | ok | L2 Qwen (B) | ähnlich wie Inkling, Gehanimation ebenfalls schlecht |
| Website | klarer Verlierer | L1 Bonsai (C) | sieht schön aus, aber Roboter bewegt sich nicht, steckt halb in der Kugel, Beschriftungen in Boxen teils verrutscht |
| Spiel | absoluter Gewinner | F1 Claude (D) | gute Levellänge, schöne Grafik, abwechslungsreich, viele Ideen, sehr gut spielbar |
| Spiel | spielbar | L5 Inkling (B) | sieht nett aus, sehr kurzes, einfaches Level, lässt sich durchspielen |
| Spiel | startet nicht | L2 Qwen (C) | lässt sich nicht starten |
| Spiel | nicht spielbar | L1 Bonsai (A) | – |
| Raumschiff | bestes | F1 Claude (A) | durchdacht, sieht gut aus, aufwendiger Innenraum, schlüssig; Projekt sauber aufgeräumt und beschriftet |
| Raumschiff | einfach, Grundanforderung erfüllt | L2 Qwen (D) | einfach gehalten, durch Texturen besser als Inkling |
| Raumschiff | sehr einfach, Grundanforderung erfüllt | L5 Inkling (B) | keine aufwendigen Texturen, schöne Sterne im Hintergrund |
| Raumschiff | nicht erstellt | L1 Bonsai (C) | keine Datei |

### Zwei Widersprüche zur automatischen Prüfung (geklärt)

**Qwen, Spiel: automatisch bestanden, für Menschen nicht startbar.** Nachgeprüft am 04.12. im Browser mit echten Tastendrücken: Enter und D ändern nichts, der Status bleibt `start`. Über die Testschnittstelle `window.__game.input('Enter')` startet das Spiel sofort. Ursache in `js/game.js`, Zeile 376: Das Spiel fragt `k.justDown` ab. Diese Eigenschaft gibt es in Phaser 3 nicht (nur intern `_justDown` oder die Funktion `Phaser.Input.Keyboard.JustDown(key)`), deshalb lösen echte Tasten für Start, Neustart und Springen nie aus. Die Testschnittstelle setzt den Tastendruck direkt und umgeht den Fehler. Qwen hat das Spiel nur über die Testschnittstelle geprüft und den Fehler nie bemerkt. Fairerweise: Auch das Werkzeug `playtest` spielt nur über diese Schnittstelle, echte Tasten konnte kein Teilnehmer drücken. Claude und Inkling hatten dieselben Werkzeuge und haben trotzdem eine funktionierende Tastenabfrage gebaut.
**Konsequenz:** Das Spiel gilt als **nicht bestanden** (Muss-Kriterium „spielbar“ für Menschen verfehlt). Die Prüfung `pruefe.py` hat eine Lücke: Sie prüft Start und Steuerung nur über die Testschnittstelle. Für künftige Läufe muss sie den Start zusätzlich mit einer echten Taste prüfen.

**Inkling, Spiel: automatisch durchgefallen, für Menschen spielbar.** Das Spiel startet und lässt sich bis zum Ziel durchspielen. Durchgefallen ist es nur, weil die mitgelieferte Gewinnfolge (`playtest.json`, 3 Eingaben) nicht bis zum Ziel reicht. Das ist ein Fehler in der Abgabe, nicht im Spiel.
**Konsequenz:** Für das Video gilt Inklings Spiel als **spielbar, aber Nachweis unvollständig**. In der Tabelle oben bleibt die automatische Wertung unverändert stehen.

**Inkling, Raumschiff: automatisch bestanden, Muss-Punkt 3 verfehlt (Nachtrag 05.12.2026).** PunkImagine hat beim Ansehen der Langfassung bemerkt, dass zwischen den Innenräumen eine Wand ohne Tür steht (Innenbild `L5-A3-v1\endrender\Innen_*.png`). Die Räume sind damit nicht verbunden, Muss-Punkt 3 („mind. 3 verbundene Räume“) ist nicht erfüllt. Die automatische Prüfung erkennt Verbindungen zwischen Räumen nicht.
**Konsequenz:** Inklings Raumschiff gilt als **gebaut, Grundanforderung nicht erfüllt**. Ein Raumschiff, das den Auftrag erfüllt, liefern Claude und Qwen.

**Ergebnis nach Blindbewertung:** Ein für Menschen spielbares Spiel liefern Claude und Inkling, nicht Qwen und Bonsai. Bei Website und Raumschiff bestätigt die Blindbewertung die automatische Prüfung und ordnet sie: Claude liegt in allen drei Aufgaben klar vorn.

## Zweite Chance für Bonsai (nicht gewertet, 04.12.2026)

Auf PunkImagines Wunsch hat Bonsai Raumschiff und Spiel noch einmal gebaut, mit demselben Harness und Budget wie Nacht 4 (90 Minuten, 80 Schritte), abgelegt unter `2026-12-04\zweite-chance\`. Die Läufe zählen nicht in die Wertung.

| Projekt | Zeit | Schritte | Ergebnis |
|---|---:|---:|---|
| Raumschiff | 15,9 min | 80 (aufgebraucht) | durchgefallen, keine `schiff.blend`, diesmal auch keine Vorschaubilder |
| Spiel „KERNKURIER: Route 7“ | 51,0 min | 80 (aufgebraucht) | durchgefallen, startet mit echten Tasten nicht, Gewinnfolge verliert |

- **Raumschiff:** `build.py` baut Rumpf, Innenraum und Licht und scheitert dann beim Anlegen der ersten Kamera an `Vector.to_track_quaternion`, einer Funktion, die es nicht gibt (richtig: `to_track_quat`). Wie beim ersten Versuch ein einzelner falscher API-Name, diesmal früher im Skript.
- **Spiel:** Ein echter Druck auf Enter wird zuerst in `restart` übersetzt, `press()` übersetzt den Wert dann ein zweites Mal, erkennt `restart` nicht mehr und bricht ab (`vendor/game.js`, Zeilen 38 bis 42). Über die Testschnittstelle startet das Spiel, weil dort die rohe Taste übergeben wird. Derselbe Fehlertyp wie bei Qwen: nur über die Testschnittstelle getestet. Selbst im laufenden Spiel zeigen die Prüfbilder nur Hintergrund und Boden, keine Figur und keine Plattformen. Die Gewinnfolge verliert alle drei Leben bei x = 1336 von 9520. Den Spielcode hat Bonsai unter `vendor/` abgelegt, entgegen der Aufgabe.

**Fazit:** Auch mit zweitem Versuch liefert Bonsai weder ein spielbares Spiel noch ein Raumschiff. Das Muster ist stabil: Es arbeitet schnell und verbraucht seine 80 Schritte lange vor dem Zeitlimit, scheitert aber an einzelnen falschen Funktionsnamen und an fehlenden Prüfungen mit echter Eingabe.

## Aufwand und Tempo

| Lauf | Ausgabetokens | Eingabetokens (Summe über alle Anfragen) | Tempo im Lauf (Median tok/s) | Hinweise des Harness* |
|---|---:|---:|---:|---:|
| L1 Website / Spiel / Raumschiff | 81.018 / 164.747 / 44.817 | 2,00 / 2,18 / 2,22 Mio. | 83,0 / 90,5 / 89,7 | 0 / 3 / 1 |
| L2 Website / Spiel / Raumschiff | 47.117 / 141.566 / 112.626 | 1,12 / 2,34 / 2,17 Mio. | 43,9 / 43,9 / 43,3 | 0 / 1 / 0 |
| L5 Website / Spiel / Raumschiff | 72.242 / 108.002 / 76.749 | 2,58 / 2,32 / 2,59 Mio. | 72,2 / 74,8 / 73,1 | 0 / 0 / 0 |
| F1 Website / Spiel / Raumschiff | 113.581 / 140.960 / 120.782 | 6,09 / 4,87 / 4,31 Mio. | – | – |

\* abgeschnittene Antworten oder Werkzeugaufrufe mit ungültigem JSON, die das Harness an das Modell zurückgemeldet hat.

Eingabetokens zählen den ganzen Verlauf bei jeder Anfrage neu (bei F1 einschließlich Cache-Lesezugriffen). Das Tempo im Lauf liegt unter dem Tempotest, weil hier der Denkmodus an ist, der Kontext voller wird und bei Qwen und Inkling Bilder mitlaufen.

**F1-Kosten:** Claude Code meldet je Lauf einen API-Gegenwert von 4,71 $ (Raumschiff), 5,27 $ (Spiel) und 5,36 $ (Website), zusammen 15,34 $. Laut Aufbau liefen die F1-Läufe über das Claude-Abo (Claude Code ist dort angemeldet, kein API-Schlüssel gesetzt); die Angabe ist der Listenpreis der CLI. Für die lokalen Läufe gibt es nur GPU-Teilwerte (Leistung im Median je Anfrage in `bauauftraege.csv`), keine Stromkosten.

## Wiederholungen und warum (alle Erstversuche liegen in den Rohdaten)

| Lauf | Gewertet | Nicht gewertet | Grund |
|---|---|---|---|
| L5 Website | `2026-12-03\block2\L5-A1-v2` | `L5-A1-v1` | Kontext über 64K gelaufen, weil das Harness erst nach der Antwort gekürzt hat (Harness-Fehler, regulär einmal wiederholt) |
| L1 Raumschiff | `2026-12-04\block2\L1-A3-v1` | `2026-12-03\block2\L1-A3-v1`, `-v2`, dritter Start im selben Ordner | v1/v2: Lauf bei abgeschnittenem Werkzeugaufruf beendet (Harness). Dritter Start: im Ordner mit Resten von v1 (Harness) |
| L1 Spiel | `2026-12-04\block2\L1-A2-v1` | `2026-12-03\block2\L1-A2-v1`, `-v2` | Werkzeugaufrufe, die der Server nicht lesen konnte, beendeten den Lauf; das Modell sah seine Ausgabe nie (Harness) |
| L5 Spiel | `2026-12-04\block2\L5-A2-v1` | `2026-12-03\block2\L5-A2-v1`, `-v2` | wie L1 Spiel |
| L2 Spiel | `2026-12-04\block2\L2-A2-v1` | `2026-12-03\block2\L2-A2-v1`, `-v2` | wie L1 Spiel |

Die vier Läufe vom 04.12. liefen mit dem verbesserten Harness: Antworten kommen als Datenstrom, abgeschnittene oder fehlerhafte Werkzeugaufrufe gehen mit Fehlerstelle an das Modell zurück, der Kontext wird vor jeder Anfrage auf Platz für 16K Antwort geprüft. Die übrigen acht Läufe liefen mit der älteren Fassung. Darin kam kein abgeschnittener oder ungültiger Werkzeugaufruf vor. Zwei von ihnen (Bonsai Website, Qwen Raumschiff) hatten aber je eine Antwort, die nach 16K Denk-Tokens ohne Werkzeugaufruf abbrach; die alte Fassung hat das still übergangen, die neue hätte es als Hinweis gemeldet. Die Spalte „Hinweise des Harness“ ist zwischen den beiden Fassungen deshalb nicht vergleichbar.

**Prüfskripte nachträglich korrigiert** (Gegentest mit 18 Varianten bestanden, erste Fassung je Lauf als `pruefung-erstfassung.json` erhalten):
1. Raumschiff-Neubau suchte `schiff.blend` am falschen Ort, wenn das Modell mit absolutem Pfad speichert (betraf L2 und F1, beide jetzt bestanden).
2. Spiel-Neustart wurde nur über eine echte Enter-Taste versucht; jetzt auch über `restart()`, `input("Enter")` und Taste R (betraf F1, jetzt bestanden).
3. Bauteilgruppen zählten nur als Blender-Collections; jetzt auch Eltern-Gruppen. Gibt es weniger als 3 solche Gruppen (Inkling hat gar keine), entscheidet die Blindbewertung statt „durchgefallen“. Für diesen Fall gibt es noch keine eigene Gegentest-Variante.
4. **Nach der Blindbewertung (04.12.):** Die Spielprüfung prüft zusätzlich, ob das Spiel auf echte Tasten reagiert (`werkzeuge/echtstart.py`: Enter oder Space ändert den Status, sonst muss sich die Figur mit Pfeil rechts oder D bewegen). Auf die vier gewerteten Spiele angewandt, entspricht das genau PunkImagines Urteil: Bonsai und Qwen reagieren nicht, Inkling und Claude reagieren. Gegentest A2 mit neuer Variante `nur_testschnittstelle` (Qwens Spiel): 6 von 6 richtig (`harness/gegentest/GEGENTEST_A2_echtstart.md`). Die gespeicherten `pruefung.json` der gewerteten Läufe bleiben unverändert; die Korrektur steht im Abschnitt Blindbewertung.

## Was dieser Test nicht zeigt
- Ein Lauf je Kombination. Ein einzelner Lauf kann Glück oder Pech haben.
- Kein reiner Modellvergleich mit F1: Claude Code hat ein größeres Kontextfenster, ist nicht auf 16K Ausgabe begrenzt, und sein Harness ist ein anderes.
- Ob die Ergebnisse gut aussehen, sagt erst die Blindbewertung. Bis dahin ist nur „funktioniert“ geprüft.


## Nachtrag 05.12.: Flash-Next (L6) nachgeholt

Auf PunkImagines Wunsch nachträglich gebaut, gleiche Regeln (90 Minuten, 80 Werkzeugaufrufe, 64K Kontext, 16K Ausgabe, ohne Speculative Decoding). Abweichung: Experten von 36 statt 34 Schichten auf der CPU, weil bei 64K Kontext mit 34 Schichten 23,4 von 24 GB belegt waren. Kein Bildteil, sieht die Bildschirmfotos also nicht. Ablage `2026-12-05\flash-next\`. **Nicht blind gesichtet**, der Modellname war bekannt.

| Projekt | Ergebnis | Dauer | Schritte | Ende |
|---|---|---|---|---|
| Website | 4 bestanden, 1 manuell; Roboter mit Armbewegung, 5 Abschnitte, Navigation, in Ordnung | 51,6 min | 79 | abgegeben |
| Spiel „Glowfall“ | nicht spielbar: startet mit Enter, Figur springt nicht (y bleibt 617), hängt an der ersten Stufe; Gegner ohne Position (NaN); Gewinnfolge und Neustart scheitern | 73,9 min | 80 | Schritte aufgebraucht |
| Raumschiff | durchgefallen: build.py bricht ab (`bmesh.ops.solidify` mit ungültigem Parameter `use_even_offset`), keine `schiff.blend`, keine Vorschaubilder | 70,4 min | 80 | Schritte aufgebraucht |

Gesamtzeit 3 h 27 min. Keiner der drei Läufe erreichte die 90-Minuten-Grenze, begrenzend waren die Aufrufe.
