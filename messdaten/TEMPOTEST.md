# Tempotest (Block 1), 03.12.2026

Gelaufen 07:20:14 bis 07:57:02 Uhr (2.208 s), gestartet von PunkImagine mit `Start-Nachtlauf.ps1`. Ein erster Start um 07:19 brach in der Vorprüfung ab (Fehler im Skript beim Wachhalten und ein Fehlalarm wegen `Video.UI`, beides behoben). Vorprüfung dann bestanden: Störprogramme geschlossen, Leerlauf CPU 8,1 %, GPU 0,5 %, VRAM 986 MiB. Ollama wurde beendet und danach wieder gestartet. Cassian lief laut Prozessprüfung nicht (nicht eigens protokolliert).
Rohdaten: `block1\` (je Zeile `*.jsonl`, `*.summary.json`, `*.bench.json`, Server-Log, `nvidia-smi.csv` im Sekundentakt, `ablauf.log`). Tabelle: `tempotest.csv`, erzeugt mit `nacht\tempotest\auswertung.py`. Messparameter stehen im Skript `nacht\tempotest\servertest.py`.

**Geprüft:** Ein unabhängiger Opus-Agent hat jede Zahl gegen die Rohdaten nachgerechnet (Mediane aus den Einzelwerten, llama-bench-JSON, GPU-Log). Alle Messwerte stimmen. Die von ihm gefundenen Fehler in der Einordnung sind in dieser Fassung korrigiert.

## Ergebnis

Server-Messung: warm, je Prompt 5 Wiederholungen, 1.024 erzeugte Tokens, Temperatur 0,6, Denkmodus aus, Median. „Code“ = Python-Modul mit Tests, „Text“ = deutscher Erklärtext. llama-bench: 5 Wiederholungen, Mittel ± Streuung. Erstes Token: frisch gefülltes 32K-Fenster (31.487 Tokens Prompt, bei Inkling 31.459).

| Zeile | Modell | Code tok/s | Text tok/s | llama-bench tg1024 | Einlesen pp4096 | 32K: erstes Token |
|---|---|---:|---:|---:|---:|---:|
| T1 | Bonsai 2 27B PTQ1_0 | **112,8** | **112,4** | 114,9 ± 0,1 | 3.485 | 10,2 s |
| T2 | Bonsai 2 27B PQ2_0 | 98,6 | 98,5 | 99,6 ± 0,2 | 3.371 | 10,5 s |
| T3 | Qwen3.8 27B Q4_K_M | **50,0** | **50,0** | 50,8 ± 0,0 | 3.480 | 10,4 s |
| T4 | Qwen3.8 27B Q4_K_M **mit MTP** („mit Trick“) | **125,2** | **83,7** | – | – | 11,1 s |
| T6 | Qwen3.8-Flash-Next IQ3_S, 34 MoE-Schichten auf der CPU | 35,5 | 35,6 | 35,3 ± 0,1 | 662 | 60,6 s |
| T7 | Inkling 2 Mini IQ4_NL | **95,4** | **95,4** | 97,6 ± 0,1 | **5.214** | 10,8 s |

Annahmequote der MTP-Entwürfe bei T4: 86 % beim Code, 46 % beim Text. T5 und T8 (Bonsai und Inkling mit Trick) entfallen, Begründung in `SETUP-AUDIT.md`.

Zum Vergleich der alte Aufbau aus Runde 1, heute mit derselben Methode wie oben gemessen:

| Zeile | Aufbau wie Runde 1 | heute gemessen |
|---|---|---:|
| R1-Bonsai | Bonsai PTQ1_0 mit dem alten Prism-Build b10743 (CUDA 13.x) | 93,4 tok/s (Code), 96,4 llama-bench, 32K: 11,1 s |
| R1-Qwen | Qwen3.8 27B Q4_K_M über Ollama (mit Flash Attention) | 48,1 tok/s (Text, 5 Wiederholungen, 48,07 bis 48,12) |

GPU während der Messungen (Aufzeichnung 07:21:33 bis 07:56:40, rund 2.107 s): höchstens 68 °C, höchstens 460 W (Grenze 450 W, nur 4 Messwerte darüber), Takt im Median 2.715 MHz, VRAM höchstens 23.077 MiB (22,5 GiB).

## Stimmten die alten Zahlen?

**Ja, für ihren damaligen Aufbau. Die Karte kann aber mehr, vor allem bei Bonsai.**

Der saubere Vergleich ist der zwischen altem und neuem Aufbau, beide heute mit derselben Methode gemessen:

| | alter Aufbau heute | bester Aufbau heute | Gewinn |
|---|---:|---:|---:|
| Bonsai PTQ, Schreiben | 93,4 tok/s | **112,8** | **+21 %** |
| Bonsai PTQ, 32K erstes Token | 11,1 s | **10,2 s** | −8 % |
| Qwen 27B Q4, Schreiben | 48,1 tok/s | **50,0** | +4 % |
| Qwen 27B Q4 mit MTP, Code | – | **125,2** | Faktor 2,5 gegenüber ohne |

Woher der Unterschied kommt:
1. **Neuer Prism-Fork für Bonsai** (b10743 → b12232, CUDA 13.x → 12.4): +21 % beim Schreiben. Das ist der größte Einzelgewinn.
2. **llama.cpp b12939 statt Ollama für Qwen:** +4 %. Beide liefen mit Flash Attention, der Gewinn kommt also aus Laufzeit und Build, nicht aus Flash Attention.
3. **Speculative Decoding (MTP) bei Qwen:** Das Modell bringt eigene Vorhersageköpfe mit. Beim Code werden 86 % der Entwürfe angenommen, das ergibt 125 tok/s und damit mehr als Bonsai. Beim deutschen Fließtext nur 46 %, das ergibt 84 tok/s.

Zu den Zahlen aus Runde 1 (Quelle: `05_Media\…\review\FAKTENCHECK.md`, Nr. 20 und 22): Bonsai 89,9 tok/s, Qwen 45,8 tok/s, 32K erstes Token 11,31 s (Bonsai) und 12,73 s (Qwen). Runde 1 hat anders gemessen (128 erzeugte Tokens, Temperatur 0, 8K-Kontext). Die Abstände zu heute (Bonsai rund +25 %, Qwen rund +9 % im besten Aufbau) sind deshalb nur ungefähr. Ob der kleine Unterschied zwischen Runde 1 und dem heute nachgebauten alten Aufbau (89,9 zu 93,4, 45,8 zu 48,1) am Rechnerzustand oder an der Messmethode liegt, lässt sich nicht trennen. Mit Ollama wurde heute bei 32K nicht gemessen; warum Qwen beim ersten Token jetzt schneller ist (12,7 → 10,4 s), ist deshalb nicht eindeutig zuzuordnen.

## Was das fürs Video heißt (Vorschlag, keine Messung)
- Ohne Trick schreibt Bonsai gut doppelt so schnell wie Qwen (112,8 zu 50,0, Faktor 2,26).
- Mit Trick dreht sich das Bild beim Code: Qwen 125 gegen Bonsai 113.
- Inkling 2 Mini ist der neue Gegner in derselben Größenklasse: schreibt etwa so schnell wie Bonsai PQ2 (95 zu 99), 15 % langsamer als Bonsai PTQ, und liest am schnellsten ein (5.214 tok/s bei 4K).
- Beim vollen 32K-Fenster liegen die Modelle der 27B-Klasse und Inkling alle bei 10 bis 11 Sekunden. Das lange Warten aus Runde 1 betrifft vor allem die sehr großen Fenster ab 128K; die wurden in dieser Runde nicht neu gemessen.
- Flash-Next (das große MoE-Modell, laut llama-bench 176,9 Mrd. gespeicherte Parameter) schafft mit Experten im Arbeitsspeicher 35 tok/s, braucht aber eine Minute bis zum ersten Token bei 32K.

## Grenzen
- Ein Messdurchgang pro Zeile mit 5 Wiederholungen. Bei den meisten Zeilen ist die Streuung klein (Spanne höchstens 1,5 %). **Ausnahmen:** Bei T6 war die jeweils erste Wiederholung rund 20 % langsamer (28,5 bzw. 29,6 tok/s gegen sonst rund 35,5), bei T7 der erste Text-Lauf 4 % (91,5). Das kurze Aufwärmen mit 64 Tokens reicht dort offenbar nicht. Die Mediane sind davon kaum berührt. Für künftige Läufe ist das Aufwärmen verlängert.
- Gemessen am Morgen bei angemeldetem Benutzer, nicht in der Nacht. Die Leerlaufregel war erfüllt.
- Lange Fenster (64K bis 256K) und Qualität der Antworten sind nicht Teil dieses Blocks.
