"""Tempotest gegen einen llama-server (nur Standardbibliothek).

Startet llama-server mit den angegebenen Argumenten, wartet auf /health,
schickt warme Anfragen (Code-Prompt, deutscher Erklaertext) mit je ~1000
Ausgabetokens und schreibt Rohdaten als JSONL plus eine Zusammenfassung.

Aufruf:
  python servertest.py --name T3 --out <ordner> --server <llama-server.exe>
      --reps 5 --n-predict 1024 [--ttft32k] -- <llama-server-Argumente...>
"""
import argparse
import json
import os
import statistics
import subprocess
import sys
import time
import urllib.request

PORT = 18090
IGNORE_EOS = False  # per --ignore-eos umschaltbar

PROMPTS = {
    "code": (
        "Write a complete, well-commented Python module that implements an LRU cache "
        "class with get, put, delete and resize methods, thread safety via a lock, "
        "type hints, and a set of unittest test cases covering all methods and edge cases. "
        "Output only the code."
    ),
    "erklaer": (
        "Erklaere ausfuehrlich auf Deutsch, wie ein Sprachmodell auf einer Grafikkarte "
        "Text erzeugt: was beim Einlesen des Prompts passiert, warum der Grafikspeicher "
        "so wichtig ist, was der KV-Cache ist und warum Quantisierung Speicher spart. "
        "Schreibe in ganzen Saetzen, ohne Listen, mindestens 800 Woerter."
    ),
}


def http_json(url, payload=None, timeout=1800):
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def wait_health(proc, timeout=600):
    t0 = time.monotonic()
    while time.monotonic() - t0 < timeout:
        if proc.poll() is not None:
            raise RuntimeError(f"llama-server beendet mit Code {proc.returncode}")
        try:
            if http_json(f"http://127.0.0.1:{PORT}/health", timeout=5).get("status") == "ok":
                return time.monotonic() - t0
        except Exception:
            pass
        time.sleep(1)
    raise TimeoutError("llama-server nicht bereit")


def completion(prompt, n_predict, extra=None, stream=False):
    body = {
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": n_predict,
        "temperature": 0.6,
        "top_p": 0.95,
        "top_k": 20,
        "seed": 1234,
        "stream": stream,
        "cache_prompt": False,
        "chat_template_kwargs": {"enable_thinking": False},
        "ignore_eos": IGNORE_EOS,
        "timings_per_token": False,
    }
    if extra:
        body.update(extra)
    url = f"http://127.0.0.1:{PORT}/v1/chat/completions"
    if not stream:
        t0 = time.monotonic()
        r = http_json(url, body)
        r["_wall_s"] = time.monotonic() - t0
        return r
    # Streaming: Zeit bis zum ersten Inhalt
    data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    t0 = time.monotonic()
    ttft = None
    last = None
    with urllib.request.urlopen(req, timeout=3600) as r:
        for raw in r:
            line = raw.decode("utf-8", "replace").strip()
            if not line.startswith("data:"):
                continue
            chunk = line[5:].strip()
            if chunk == "[DONE]":
                break
            obj = json.loads(chunk)
            if ttft is None:
                ch = (obj.get("choices") or [{}])[0].get("delta", {})
                if ch.get("content") or ch.get("reasoning_content"):
                    ttft = time.monotonic() - t0
            last = obj
    return {"ttft_s": ttft, "wall_s": time.monotonic() - t0, "timings": (last or {}).get("timings")}


def filler_prompt(target_tokens):
    # Deterministischer Fuelltext, grob 1 Token je 4 Zeichen; Feinabgleich ueber /tokenize.
    base = (
        "Im Archiv liegt ein weiterer Bericht ueber Lagerbestaende, Lieferzeiten und Wartungsintervalle "
        "der Anlage {i}. Die Messreihe {i} zeigt Werte zwischen {a} und {b}, die Abweichung bleibt gering. "
    )
    parts = []
    i = 0
    while len("".join(parts)) < target_tokens * 4:
        parts.append(base.format(i=i, a=(i * 37) % 997, b=(i * 53) % 991))
        i += 1
    return "".join(parts)


def count_tokens(text):
    r = http_json(f"http://127.0.0.1:{PORT}/tokenize", {"content": text})
    return len(r.get("tokens", []))


def fit_filler(target):
    """Binaere Suche ueber die Zeichenlaenge: groesster Text mit <= target Tokens."""
    full = filler_prompt(int(target * 1.6))
    lo, hi = 0, len(full)
    best = ("", 0)
    for _ in range(18):
        mid = (lo + hi) // 2
        n = count_tokens(full[:mid])
        if n <= target:
            best = (full[:mid], n)
            lo = mid + 1
        else:
            hi = mid - 1
        if target - best[1] < 32:
            break
    return best


def summarize(vals):
    vals = [v for v in vals if v is not None]
    if not vals:
        return None
    return {
        "median": round(statistics.median(vals), 2),
        "min": round(min(vals), 2),
        "max": round(max(vals), 2),
        "stdev": round(statistics.stdev(vals), 2) if len(vals) > 1 else 0.0,
        "n": len(vals),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--server", required=True)
    ap.add_argument("--reps", type=int, default=5)
    ap.add_argument("--n-predict", type=int, default=1024)
    ap.add_argument("--ttft32k", action="store_true")
    ap.add_argument("--thinking", action="store_true", help="Denkmodus an (Standard aus)")
    ap.add_argument("--ignore-eos", action="store_true", help="immer genau n-predict Tokens erzeugen")
    ap.add_argument("server_args", nargs=argparse.REMAINDER)
    a = ap.parse_args()
    global IGNORE_EOS
    IGNORE_EOS = a.ignore_eos
    sargs = [x for x in a.server_args if x != "--"]

    os.makedirs(a.out, exist_ok=True)
    raw_path = os.path.join(a.out, f"{a.name}.jsonl")
    log_path = os.path.join(a.out, f"{a.name}.server.log")
    cmd = [a.server, "--host", "127.0.0.1", "--port", str(PORT), "--no-webui", "--metrics"] + sargs
    logf = open(log_path, "w", encoding="utf-8")
    proc = subprocess.Popen(cmd, stdout=logf, stderr=subprocess.STDOUT)
    result = {"name": a.name, "cmd": cmd, "started": time.strftime("%Y-%m-%d %H:%M:%S")}
    try:
        result["load_s"] = round(wait_health(proc), 1)
        extra = {"chat_template_kwargs": {"enable_thinking": bool(a.thinking)}}
        # Aufwaermen
        completion(PROMPTS["code"], 512, extra)
        completion(PROMPTS["erklaer"], 512, extra)
        rows = []
        with open(raw_path, "a", encoding="utf-8") as f:
            for kind, prompt in PROMPTS.items():
                for rep in range(a.reps):
                    r = completion(prompt, a.n_predict, extra)
                    t = r.get("timings", {})
                    row = {
                        "name": a.name, "prompt": kind, "rep": rep,
                        "predicted_n": t.get("predicted_n"),
                        "tg_tps": t.get("predicted_per_second"),
                        "pp_tps": t.get("prompt_per_second"),
                        "prompt_n": t.get("prompt_n"),
                        "draft_n": t.get("draft_n"),
                        "draft_accepted": t.get("draft_n_accepted"),
                        "wall_s": round(r["_wall_s"], 2),
                    }
                    rows.append(row)
                    f.write(json.dumps(row) + "\n")
                    f.flush()
                    print(json.dumps(row), flush=True)
        for kind in PROMPTS:
            sel = [x for x in rows if x["prompt"] == kind]
            result[f"tg_{kind}"] = summarize([x["tg_tps"] for x in sel])
            result[f"tokens_{kind}"] = summarize([x["predicted_n"] for x in sel])
            acc = [x["draft_accepted"] / x["draft_n"] for x in sel if x.get("draft_n")]
            if acc:
                result[f"accept_{kind}"] = summarize(acc)
        if a.ttft32k:
            text, n = fit_filler(32768 - 1024 - 256)
            q = text + "\n\nFasse den Text in einem Satz zusammen."
            r = completion(q, 64, extra, stream=True)
            result["ttft32k"] = {"prompt_tokens": n, "ttft_s": round(r["ttft_s"], 2) if r["ttft_s"] else None,
                                  "pp_tps": (r.get("timings") or {}).get("prompt_per_second")}
            print(json.dumps(result["ttft32k"]), flush=True)
    except Exception as e:  # Absturz eines Laufs beendet nicht die Nacht
        result["error"] = repr(e)
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=30)
        except Exception:
            proc.kill()
        logf.close()
    with open(os.path.join(a.out, f"{a.name}.summary.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)
    print(json.dumps(result, ensure_ascii=False))
    return 0 if "error" not in result else 1


if __name__ == "__main__":
    sys.exit(main())
