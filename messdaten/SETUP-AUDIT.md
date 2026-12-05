# Setup-Audit Tempotest (Teil A), 03.12.2026

Tageswerte, gemessen bei offenem Chrome und Desktop-Programmen. Sie vergleichen Einstellungen untereinander. Die gültigen Zahlen fürs Video kommen aus dem Nachtlauf (Block 1). Rohdaten: `ergebnisse\2026-12-03\teilA\`.

## A1 Wie Runde 1 gemessen hat
Quelle: `<stack>\MEASUREMENT_METHOD.md`, `results\runtime_manifest.json`, `results\prism-version.txt`.

| Punkt | Runde 1 |
|---|---|
| Laufzeit Qwen, Llama | Ollama (portabel unter `<stack>\tools\ollama`) |
| Laufzeit Bonsai | PrismML-Fork b10743 (commit adfffbe), CUDA-13.3-Build |
| Kurzer Durchsatztest | 128 Ausgabetokens, Temperatur 0, 8.192 Kontext, F16-KV, 3 Wiederholungen je Zustand |
| GPU-Schichten | alle auf der GPU (laut Runtime-Logs) |
| Zustand | Erste Serie vor dem Schließen von Chrome und Epic (206 GiB Commit), Nachkontrolle danach |

## Was gebremst hat und was jetzt anders ist

| Stellschraube | Vorher | Nachher | Gewinn |
|---|---:|---:|---|
| Bonsai PTQ1_0: Prism b10743 (CUDA 13.3) → b12232 (CUDA 12.4), llama-bench tg1024 | 96,1 tok/s | 113,5 tok/s | **+18 %** |
| Bonsai PQ2_0 auf b12232 | – | 99,4 tok/s | neu gemessen |
| Bonsai Prefill pp4096 | 3.374 tok/s | 3.663 tok/s | +9 % |
| Qwen3.8 27B Q4_K_M: Ollama (Runde 1: 46) → llama.cpp b12521, Flash Attention aus | 46 | 45,9 | 0 |
| … Flash Attention an | 45,9 | 49,4 | +8 % |
| … llama.cpp b12939 | 49,4 | 50,8 | +3 % |
| Qwen Micro-Batch 512 → 1024 (pp4096) | 3.370 | 3.466 | +3 % beim Einlesen |
| Qwen KV-Cache Q8 statt F16 (K und V gleich) | 50,5 | 50,2 | kein Unterschied; gemischt K/V kostet bei 16K Tiefe 5 % |

**Theorie als Plausibilität:** Die 4090 liest rund 1.008 GB/s. Qwen Q4_K_M hat 16,8 GB, die Obergrenze liegt also bei rund 60 tok/s. Mit 50,8 sind wir bei 85 %, mehr ist ohne Trick kaum drin. Bonsai PTQ hat 5,9 GB, die Obergrenze läge bei rund 170 tok/s. Mit 113,5 sind es 67 %. Bei so kleinen Gewichten zählt der Aufwand je Token stärker (Kernelstarts, Entpacken der ternären Gewichte, Attention, Sampling). Der neue Fork hat davon schon einen Teil geholt.

**Rechnerzustand:** Treiber 621.40 (im Auftrag stand 621.24, inzwischen aktualisiert), Leistungsgrenze 450 W (Standard, maximal 520 W, nicht verändert), Ollama lief mit leerem VRAM, Cassian lief nicht. Ollama startet über `Startup\Ollama.lnk`.

## A2 Speculative Decoding

| Modell | Verfahren | Code tok/s | Text tok/s | Annahme Code / Text | Urteil |
|---|---|---:|---:|---:|---|
| Qwen3.8 27B | ohne | 49,6 | 49,7 | – | Ausgangswert |
| Qwen3.8 27B | **MTP** (Köpfe stecken im Modell, kein Download) | **123,9** | **82,4** | 0,86 / 0,46 | T4 „mit Trick“ |
| Qwen3.8 27B | NVIDIA-Entwurf Qwen3.5-0.8B (0,76 GB) | 60,1 | 25,7 | 0,56 / 0,16 | schlechter als MTP, beim Text sogar langsamer |
| Bonsai PTQ | ngram-mod (ohne Modell) | 99,4 | 93,8 | 0,38 / 0,69 | kaum Gewinn |
| Bonsai PTQ | NVIDIA-Entwurf | – | – | – | Prism-Fork lädt den Entwurf nicht (`ssm_beta` fehlt) |
| Inkling 2 Mini | – | – | – | – | keine MTP-Köpfe im GGUF, kein Entwurf derselben Familie |

**Folge:** T5 (Bonsai mit Trick) und T8 (Inkling mit Trick) entfallen. Im Video ehrlich sagen: Der Trick wirkt nur bei Qwen, und beim Code stärker als beim Fließtext. Das Entwurfsmodell bleibt unter `<modelle>\draft-qwen3.8` (Lizenz in `LIZENZ.md`), wird im Tempotest aber nicht gebraucht.

Für die Bauaufträge heißt das: MTP läuft stabil, betrifft aber nur L2 (Qwen). Laut Auftrag nur einsetzen, wenn L1 und L2 gleich behandelt werden können. Das geht nicht, die Bauaufträge laufen also **ohne Trick**, und das steht im Bericht.

## Inkling 2 Mini (L5)
- Läuft unter Windows mit CUDA in llama.cpp b12939 (Architektur `inkling2_loop`). Ollama und LM Studio sind nicht nötig.
- Datei: `ggml-org/Inkling-2-Mini-GGUF`, IQ4_NL (16,4 GB), Bildteil `mmproj` Q8_0 (0,3 GB). Lizenz Apache-2.0. Prüfsummen in `models\inkling2mini\SHA256.txt`.
- Mit 64K Kontext und Bildteil geladen: 95 tok/s, das erste Token bei einem 29K-Prompt nach 11 s. llama-bench: tg1024 97,1, pp4096 4.530 tok/s.
- NVFP4 (gleich groß) wurde nicht genommen, weil die 4090 kein natives FP4 hat.

## Qwen3.8-Flash-Next (T6)
- Läuft auch in llama.cpp b12939 mit dem vorhandenen IQ3_S (77,9 GiB), Experten teils im Arbeitsspeicher.
- 34 MoE-Schichten auf der CPU ist das Optimum: 31,6 tok/s, pp4096 377 tok/s. Bei 30 Schichten wird der Grafikspeicher zu knapp (Prefill fällt auf 177).
- Zum Vergleich der Strata-Test vom 19.11.: 44,5 tok/s mit MTP über die Strata-Engine. Im Tempotest steht llama.cpp ohne MTP, damit alle Zeilen dieselbe Laufzeit haben.

## Laufzeiten (Downloads vom 03.12.2026, Freigabe PunkImagine im Chat)
- `01_Runtime\prism-b12232-cuda12.4` (PrismML-Eng/llama.cpp, MIT)
- `01_Runtime\llama.cpp-b12939-cuda12.4` (ggml-org/llama.cpp, MIT)
- Prüfsummen: `01_Runtime\DOWNLOADS-2026-12-03.json`

## Für den Nachtlauf festgelegt
- Alle Server mit `-ngl 99 -fa on -ub 1024`, F16-KV. Kontext 36.864 (T7: 65.536), damit das 32K-Fenster samt Antwort passt.
- Bonsai über Prism b12232, alle anderen über llama.cpp b12939.
- Zwei Zeilen „wie Runde 1“: Bonsai über den alten Prism-Build und Qwen über Ollama. Damit lässt sich sauber beantworten, ob die alten Zahlen stimmten.
- Antworten laufen bis zum natürlichen Ende (höchstens 1.024 Tokens), Temperatur 0,6, Seed 1234, Denkmodus aus. Die echte Tokenzahl je Antwort wird mitgeschrieben.
