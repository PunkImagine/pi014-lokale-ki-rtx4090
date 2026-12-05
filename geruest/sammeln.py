"""Sammelt die 12 gewerteten Bauauftraege in eine Tabelle (JSON und CSV).
Aufruf: python sammeln.py <ziel-ordner>"""
import csv
import json
import os
import statistics
import sys

E = r"<repo>\ergebnisse"
# gueltiger Versuch je Lauf; Begruendung fuer Wiederholungen in BAUAUFTRAEGE.md
GEWERTET = {
    "L2-A3": r"2026-12-03\block2\L2-A3-v1", "F1-A3": r"2026-12-03\block2\F1-A3-v1",
    "L1-A3": r"2026-12-04\block2\L1-A3-v1", "L1-A1": r"2026-12-03\block2\L1-A1-v1",
    "F1-A2": r"2026-12-03\block2\F1-A2-v1", "L2-A1": r"2026-12-03\block2\L2-A1-v1",
    "L5-A1": r"2026-12-03\block2\L5-A1-v2", "L1-A2": r"2026-12-04\block2\L1-A2-v1",
    "L5-A2": r"2026-12-04\block2\L5-A2-v1", "L5-A3": r"2026-12-03\block2\L5-A3-v1",
    "F1-A1": r"2026-12-03\block2\F1-A1-v1", "L2-A2": r"2026-12-04\block2\L2-A2-v1",
}
NAMEN = {"L1": "Bonsai 2 27B PTQ1_0", "L2": "Qwen3.8 27B Q4_K_M", "L5": "Inkling 2 Mini IQ4_NL", "F1": "Claude Code, Opus 5.5"}
AUFG = {"A1": "Website", "A2": "Spiel", "A3": "Raumschiff"}

zeilen = []
for lauf, rel in GEWERTET.items():
    m, a = lauf.split("-")
    d = os.path.join(E, rel)
    z = {"lauf": lauf, "modell": NAMEN[m], "aufgabe": AUFG[a], "ordner": rel}
    log = [json.loads(l) for l in open(os.path.join(d, "log.jsonl"), encoding="utf-8") if l.strip()]
    starts = [i for i, e in enumerate(log) if e.get("typ") == "start"]
    log = log[starts[-1]:]  # nur der letzte Start in dieser Datei
    ende = next((e for e in reversed(log) if e.get("typ") == "ende"), {})
    z["ende"] = ende.get("grund") or ("beendet" if m == "F1" else None)
    z["schritte"] = ende.get("schritte")
    z["minuten"] = ende.get("minuten")
    antw = [e for e in log if e.get("typ") == "antwort"]
    if antw:
        z["antworten"] = len(antw)
        z["tokens_ein"] = sum((e.get("usage") or {}).get("prompt_tokens") or 0 for e in antw)
        z["tokens_aus"] = sum((e.get("usage") or {}).get("completion_tokens") or e.get("predicted_n") or 0 for e in antw)
        tps = [e["tg_tps"] for e in antw if e.get("tg_tps")]
        z["tok_s_median"] = round(statistics.median(tps), 1) if tps else None
        tt = [e["ttft_s"] for e in antw if e.get("ttft_s")]
        z["erstes_token_median_s"] = round(statistics.median(tt), 1) if tt else None
        g = [e["gpu"]["leistung_w"] for e in antw if e.get("gpu")]
        z["gpu_w_median"] = round(statistics.median(g)) if g else None
    z["harness_hinweise"] = sum(1 for e in log if e.get("typ") in ("ungueltige_argumente", "abgeschnitten"))
    z["festgefahren_hinweise"] = sum(1 for e in log if e.get("typ") == "hinweis" and e.get("art") == "festgefahren")
    if m == "F1":
        st = os.path.join(d, "claude-stream.jsonl")
        if os.path.exists(st):
            for l in open(st, encoding="utf-8", errors="replace"):
                try:
                    o = json.loads(l)
                except Exception:  # noqa: BLE001
                    continue
                if o.get("type") == "result":
                    u = o.get("usage") or {}
                    z["tokens_ein"] = (u.get("input_tokens") or 0) + (u.get("cache_read_input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0)
                    z["tokens_aus"] = u.get("output_tokens")
                    z["f1_kosten_usd_laut_cli"] = o.get("total_cost_usd")
    p = os.path.join(d, "pruefung.json")
    if os.path.exists(p):
        roh = open(p, "rb").read()
        txt = roh.decode("utf-16") if roh[:2] in (b"\xff\xfe", b"\xfe\xff") else roh.decode("utf-8-sig")
        pr = json.loads(txt.strip().splitlines()[-1])
        for k in sorted(x for x in pr if not x.startswith("_")):
            z[f"k{k}"] = pr[k]["status"]
        st = [pr[k]["status"] for k in pr if not k.startswith("_")]
        z["muss_bestanden"] = sum(s == "bestanden" for s in st)
        z["muss_nicht_bestanden"] = sum(s == "nicht bestanden" for s in st)
        z["muss_manuell"] = sum(s in ("manuell", "nach Endrender") for s in st)
    er = os.path.join(d, "endrender")
    if os.path.isdir(er):
        z["endbilder"] = len([f for f in os.listdir(er) if f.endswith(".png")])
        fa = os.path.join(er, "fahrt")
        z["fahrt_bilder"] = len(os.listdir(fa)) if os.path.isdir(fa) else 0
    vids = []
    for root, _, files in os.walk(os.path.join(d, "video")):
        vids += [os.path.join(root, f) for f in files]
    z["videos"] = ";".join(os.path.relpath(v, E) for v in vids)
    zeilen.append(z)

ziel = sys.argv[1]
os.makedirs(ziel, exist_ok=True)
json.dump(zeilen, open(os.path.join(ziel, "bauauftraege.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
felder = sorted({k for z in zeilen for k in z}, key=lambda k: (k not in ("lauf", "modell", "aufgabe"), k))
with open(os.path.join(ziel, "bauauftraege.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=felder)
    w.writeheader()
    w.writerows(zeilen)
for z in sorted(zeilen, key=lambda z: (z["aufgabe"], z["lauf"])):
    print(f"{z['lauf']:6} {z['aufgabe']:10} ende={z.get('ende')!s:10} min={z.get('minuten')!s:6} schritte={z.get('schritte')!s:3} "
          f"ein={z.get('tokens_ein')!s:8} aus={z.get('tokens_aus')!s:7} tps={z.get('tok_s_median')!s:6} "
          f"bestanden={z.get('muss_bestanden')} nicht={z.get('muss_nicht_bestanden')} manuell={z.get('muss_manuell')} "
          f"hinweise={z['harness_hinweise']} endbilder={z.get('endbilder', '-')} kosten={z.get('f1_kosten_usd_laut_cli', '-')}")
