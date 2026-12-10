# Lokale KI auf der RTX 4090: der Praxistest zum Video

Alles, was zum PunkImagine-Video „Lokale KI auf der RTX 4090“ gehört: das Testgerüst, die drei Bauaufträge im Wortlaut, die Tempomessung, die Auswertung und alle 15 gebauten Projekte. Damit lässt sich jedes Ergebnis aus dem Video ansehen, starten und nachprüfen.

**Video:** [Lokale KI auf der RTX 4090 (YouTube)](https://www.youtube.com/watch?v=2T-ssLR38rQ)  
**Folgevideo:** [Qwen 4 lokal auf der RTX 4090 (YouTube)](https://www.youtube.com/watch?v=woEFOY6lmy8)

[English version below](#english)

## Was getestet wurde

Rechner: Intel Core i9-13900K, 128 GB Arbeitsspeicher, NVIDIA RTX 4090 mit 24 GB VRAM, Windows 11.

| Teilnehmer | Datei / Zugang | Lizenz des Modells |
|---|---|---|
| Qwen3.8 27B | Q4_K_M, llama.cpp b12939 | Apache-2.0 |
| Inkling 2 Mini | IQ4_NL, llama.cpp b12939 | Apache-2.0 |
| Bonsai 2 27B (PrismML) | PTQ1_0 (ternär), PrismML-Fork von llama.cpp | Apache-2.0 |
| Qwen3.8 Flash-Next | IQ3_S, Experten teils im Arbeitsspeicher | Qwen Community License 1.0 |
| Claude Opus 5.5 | Claude Code, als Messlatte aus der Cloud | – |

Jedes Modell bekam drei Aufträge im selben Wortlaut (`auftraege/AUFGABEN.md`): eine Website mit animiertem 3D-Roboter, ein Spiel mit einem spielbaren Level und ein Raumschiff in Blender. Gearbeitet wurde als Agent in einem Container ohne Internet, mit acht Werkzeugen, höchstens 80 Werkzeugaufrufen und 90 Minuten je Auftrag. Die lokalen Modelle liefen mit 64K Kontext, höchstens 16K Tokens pro Antwort und ohne Speculative Decoding.

Bewertet wurde zweimal: automatisch mit `geruest/werkzeuge/pruefe.py` und in einer Blindbewertung ohne Modellnamen (`auswertung/blind-bewertungsbogen.csv`, Zuordnung in `auswertung/blind-schluessel.json`). Flash-Next kam nachträglich dazu und wurde nicht blind gesichtet. Je Modell und Auftrag gibt es einen gewerteten Lauf. Das Ergebnis ist eine Einschätzung, keine Rangliste.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `ergebnisse/<modell>/<auftrag>/projekt` | das gebaute Projekt, unverändert bis auf ersetzte lokale Pfade |
| `ergebnisse/.../protokoll` | Prüfergebnis und Verlauf des Agenten (Werkzeugaufrufe, Antworten) |
| `ergebnisse/.../pruefbilder`, `bilder`, `endrender` | Bildschirmfotos der Prüfung, des Agenten und die Endbilder der Raumschiffe |
| `geruest/` | Agent-Schleife, Werkzeuge, Prüf- und Aufnahmeskripte, Startskripte |
| `auftraege/` | Aufgabentexte, Systemprompt, ausgeloste Reihenfolge |
| `tempotest/`, `messdaten/` | Tempomessung (Skripte, Rohwerte, Bericht) |
| `auswertung/` | Bericht zu den Bauaufträgen, Tabellen, Blindbewertung |
| `vendor/` | three.js 0.187.0, Phaser 3.90.0 und Soundeffekte, die allen Modellen zur Verfügung standen |

## Projekte ansehen

Die Websites und Spiele erwarten die Bibliotheken unter `vendor/` im Projektordner. Sie liegen im Repo nur einmal. Mit Python 3:

```
python starten.py                      # kopiert vendor/ in alle Web-Projekte
python starten.py ergebnisse/claude-opus-5.5/a2-spiel/projekt   # und startet einen lokalen Server dafür
```

Die Raumschiffe sind Blender-Skripte (`build.py`), getestet mit Blender 5.2. Wo ein Lauf eine `schiff.blend` erzeugt hat, liegt sie im Projektordner.

## Hinweise

- Lokale Pfade sind durch Platzhalter wie `<repo>` oder `<modelle>` ersetzt. Die Startskripte zeigen den Aufbau, laufen aber erst nach Anpassen der Pfade.
- Namen, Firmen und E-Mail-Adressen in den gebauten Websites haben sich die Modelle ausgedacht.
- Die Langkontext- und Denkaufgaben-Werte im Video stammen aus einer früheren Messung mit Qwen und Bonsai und sind nicht Teil dieses Pakets.

## Lizenz

Eigene Teile (Testgerüst, Skripte, Aufgabentexte, Berichte, Messdaten): MIT, siehe `LICENSE`. Die gebauten Projekte sind Modellausgaben; für sie gilt derselbe Hinweis. Fremde Bestandteile behalten ihre eigenen Lizenzen, siehe `DRITTLIZENZEN.md`.

---

<a id="english"></a>
# Local AI on the RTX 4090: the hands-on test behind the video

Everything behind the PunkImagine video "Local AI on the RTX 4090" (German): the test harness, the three build tasks verbatim, the speed test, the evaluation and all 15 projects the models built.

**Video (German):** [Local AI on the RTX 4090](https://www.youtube.com/watch?v=2T-ssLR38rQ), follow-up: [Qwen 4 locally on the RTX 4090](https://www.youtube.com/watch?v=woEFOY6lmy8)

**Tested:** Qwen3.8 27B, Inkling 2 Mini, Bonsai 2 27B and Qwen3.8 Flash-Next locally on one RTX 4090 (24 GB VRAM), Claude Opus 5.5 via Claude Code as a cloud baseline. Each model got the same three tasks (website with an animated 3D robot, a playable game level, a spaceship in Blender) as an agent in an offline container: eight tools, at most 80 tool calls and 90 minutes per task, 64K context, 16K tokens per answer, no speculative decoding for the local runs. Results were checked automatically and in a blind review; Flash-Next was added later and reviewed without blinding. One scored run per model and task, so read it as an assessment, not a ranking.

**View the projects:** `python starten.py` copies the shared `vendor/` libraries into every web project; `python starten.py <project folder>` also starts a local server. Spaceships are Blender 5.2 scripts (`build.py`).

**Notes:** local paths are replaced by placeholders such as `<repo>`. Names and e-mail addresses inside the generated websites are invented by the models. Documents and code comments are in German.

**License:** our own parts are MIT (`LICENSE`). Third-party parts keep their licenses (`DRITTLIZENZEN.md`).
