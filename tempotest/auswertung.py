"""Wertet Block 1 aus: Server-Messungen, llama-bench, Ollama-Nachbau, GPU-Log.
Aufruf: python auswertung.py <block1-ordner> <ziel-csv>
Gibt eine Markdown-Tabelle auf stdout aus."""
import csv
import glob
import json
import os
import statistics
import sys

roh, ziel = sys.argv[1], sys.argv[2]
NAMEN = {
    "R1-Bonsai": "Bonsai PTQ1_0, alter Prism-Build (wie Runde 1)",
    "T1": "Bonsai 2 27B PTQ1_0", "T2": "Bonsai 2 27B PQ2_0", "T3": "Qwen3.8 27B Q4_K_M",
    "T4": "Qwen3.8 27B Q4_K_M mit MTP", "T6": "Qwen3.8-Flash-Next IQ3_S (34 MoE-Schichten CPU)",
    "T7": "Inkling 2 Mini IQ4_NL",
}
zeilen = []
for zid, name in NAMEN.items():
    z = {"zeile": zid, "modell": name}
    s = os.path.join(roh, f"{zid}.summary.json")
    if os.path.exists(s):
        d = json.load(open(s, encoding="utf-8"))
        for k in ("code", "erklaer"):
            t = d.get(f"tg_{k}") or {}
            z[f"server_{k}_median"] = t.get("median")
            z[f"server_{k}_min"] = t.get("min")
            z[f"server_{k}_max"] = t.get("max")
            z[f"server_{k}_n"] = t.get("n")
            a = d.get(f"accept_{k}")
            z[f"annahme_{k}"] = a.get("median") if a else None
        tt = d.get("ttft32k") or {}
        z["ttft32k_s"] = tt.get("ttft_s")
        z["ttft32k_prompt_tokens"] = tt.get("prompt_tokens")
        z["ttft32k_prefill_tps"] = round(tt["pp_tps"], 1) if tt.get("pp_tps") else None
        z["laden_s"] = d.get("load_s")
        z["fehler"] = d.get("error")
    b = os.path.join(roh, f"{zid}.bench.json")
    if os.path.exists(b):
        try:
            txt = open(b, encoding="utf-8-sig").read()
            for e in json.loads(txt):
                test = f"pp{e['n_prompt']}" if e["n_prompt"] else f"tg{e['n_gen']}"
                z[f"bench_{test}"] = round(e["avg_ts"], 2)
                z[f"bench_{test}_sd"] = round(e["stddev_ts"], 2)
        except Exception as ex:  # noqa: BLE001
            z["bench_fehler"] = repr(ex)
    zeilen.append(z)

ol = os.path.join(roh, "R1-Qwen-ollama.csv")
if os.path.exists(ol):
    werte = [float(r["tg_tps"].replace(",", ".")) for r in csv.DictReader(open(ol, encoding="utf-8-sig"))]
    zeilen.append({"zeile": "R1-Qwen", "modell": "Qwen3.8 27B Q4_K_M ueber Ollama (wie Runde 1)",
                   "server_erklaer_median": round(statistics.median(werte), 2), "server_erklaer_min": min(werte),
                   "server_erklaer_max": max(werte), "server_erklaer_n": len(werte)})

# GPU-Log: Spitzenwerte
smi = os.path.join(roh, "nvidia-smi.csv")
gpu = {}
if os.path.exists(smi):
    rows = list(csv.reader(open(smi, encoding="utf-8-sig")))
    kopf = [h.strip() for h in rows[0]]
    def spalte(teil):
        i = next(i for i, h in enumerate(kopf) if teil in h)
        out = []
        for r in rows[1:]:
            try:
                out.append(float(r[i].strip().split()[0]))
            except Exception:  # noqa: BLE001
                pass
        return out
    for k, teil in (("temp_c", "temperature"), ("leistung_w", "power.draw"), ("takt_mhz", "clocks.current.sm"), ("vram_mib", "memory.used")):
        v = spalte(teil)
        gpu[k] = {"max": max(v), "median": statistics.median(v)} if v else None
    gpu["sekunden"] = len(rows) - 1

felder = sorted({k for z in zeilen for k in z}, key=lambda k: (k not in ("zeile", "modell"), k))
with open(ziel, "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=felder)
    w.writeheader()
    w.writerows(zeilen)

print("| Zeile | Modell | Code tok/s | Text tok/s | Annahme Code/Text | bench tg1024 | bench pp4096 | 32K: erstes Token |")
print("|---|---|---:|---:|---:|---:|---:|---:|")
for z in zeilen:
    ann = f"{z['annahme_code']} / {z['annahme_erklaer']}" if z.get("annahme_code") else "–"
    def f(k):
        v = z.get(k)
        return "–" if v is None else (f"{v:.1f}" if isinstance(v, (int, float)) and not isinstance(v, bool) else str(v))
    tt = f"{z['ttft32k_s']} s ({z['ttft32k_prompt_tokens']} Tok)" if z.get("ttft32k_s") else "–"
    print(f"| {z['zeile']} | {z['modell']} | {f('server_code_median')} | {f('server_erklaer_median')} | {ann} | "
          f"{f('bench_tg1024')} ± {f('bench_tg1024_sd')} | {f('bench_pp4096')} | {tt} |")
print()
print("GPU:", json.dumps(gpu))
for z in zeilen:
    if z.get("fehler") or z.get("bench_fehler"):
        print("FEHLER", z["zeile"], z.get("fehler"), z.get("bench_fehler"))
