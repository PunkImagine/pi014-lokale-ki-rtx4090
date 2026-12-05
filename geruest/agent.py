"""Agent-Schleife fuer lokale Modelle (OpenAI-kompatibler llama-server).

Aufruf:
  python agent.py --lauf <ordner> --aufgabe A1|A2|A3|PILOT --modell L1|L2|L5
                  --endpoint http://127.0.0.1:18100 [--bilder] [--minuten 90] [--schritte 80]

Der llama-server laeuft auf dem Windows-Host (GPU), die Werkzeuge im Container.
Protokoll je Aufruf in <lauf>/log.jsonl. Nur Standardbibliothek.
"""
import argparse
import json
import os
import re
import time
import urllib.error
import urllib.request

from werkzeugschicht import WERKZEUGE, Lauf, bild_als_data_url

BASIS = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROMPTS = os.path.join(BASIS, "prompts")


def lade_aufgabe(kennung):
    if kennung == "PILOT":
        return ("Baue eine Seite `index.html` mit einem rotierenden 3D-Wuerfel (Three.js aus `vendor/three/`) "
                "und einem Button, der die Farbe des Wuerfels wechselt. Pruefe das Ergebnis mit screenshot.")
    text = open(os.path.join(PROMPTS, "AUFGABEN.md"), encoding="utf-8").read()
    teile = re.split(r"\n## ", text)
    for t in teile:
        if t.startswith(kennung + " "):
            return "## " + t.strip()
    raise ValueError(f"Aufgabe {kennung} nicht gefunden")


def system_prompt():
    return open(os.path.join(PROMPTS, "SYSTEM.md"), encoding="utf-8").read()


def chat(endpoint, body, timeout=1800):
    """Streaming-Anfrage. Baut daraus eine Antwort wie ohne Streaming zusammen.
    Vorteil: Auch wenn ein Werkzeugaufruf am Ausgabelimit abbricht oder kein gueltiges JSON ist,
    bleibt erhalten, was das Modell geschrieben hat (kein HTTP 500 mehr)."""
    body = dict(body, stream=True, stream_options={"include_usage": True})
    req = urllib.request.Request(endpoint.rstrip("/") + "/v1/chat/completions",
                                 data=json.dumps(body).encode("utf-8"),
                                 headers={"Content-Type": "application/json"})
    t0 = time.monotonic()
    inhalt, denken, calls, finish, usage, timings, fehler = [], [], {}, None, None, None, None
    ttft = None
    with urllib.request.urlopen(req, timeout=timeout) as r:
        for raw in r:
            line = raw.decode("utf-8", "replace").strip()
            if not line.startswith("data:"):
                continue
            d = line[5:].strip()
            if d == "[DONE]":
                break
            o = json.loads(d)
            if "error" in o:
                fehler = o["error"]
                continue
            usage = o.get("usage") or usage
            timings = o.get("timings") or timings
            for ch in o.get("choices") or []:
                de = ch.get("delta") or {}
                if ttft is None and (de.get("content") or de.get("reasoning_content") or de.get("tool_calls")):
                    ttft = time.monotonic() - t0
                if de.get("content"):
                    inhalt.append(de["content"])
                if de.get("reasoning_content"):
                    denken.append(de["reasoning_content"])
                for tc in de.get("tool_calls") or []:
                    i = tc.get("index", 0)
                    c = calls.setdefault(i, {"id": "", "type": "function", "function": {"name": "", "arguments": ""}})
                    if tc.get("id"):
                        c["id"] = tc["id"]
                    fn = tc.get("function") or {}
                    if fn.get("name"):
                        c["function"]["name"] += fn["name"]
                    if fn.get("arguments"):
                        c["function"]["arguments"] += fn["arguments"]
                if ch.get("finish_reason"):
                    finish = ch["finish_reason"]
    msg = {"role": "assistant", "content": "".join(inhalt)}
    if denken:
        msg["reasoning_content"] = "".join(denken)
    if calls:
        msg["tool_calls"] = [calls[i] for i in sorted(calls)]
    return {"choices": [{"message": msg, "finish_reason": finish}], "usage": usage, "timings": timings or {},
            "_wall_s": time.monotonic() - t0, "_ttft_s": ttft, "_stream_fehler": fehler}


def schaetze_tokens(nachrichten):
    """Grobe Schaetzung: 1 Token je 3 Zeichen, Bilder pauschal 1.500 Tokens."""
    n = 0
    for m in nachrichten:
        c = m.get("content")
        if isinstance(c, list):
            for teil in c:
                n += 1500 if teil.get("type") == "image_url" else len(teil.get("text", "")) // 3
        elif c:
            n += len(c) // 3
        n += len(m.get("reasoning_content") or "") // 3
        for tc in m.get("tool_calls") or []:
            n += len(tc["function"].get("arguments") or "") // 3
    return n + 1500  # System, Werkzeugdefinitionen


def gpu_jetzt():
    try:
        import subprocess
        s = subprocess.run(["nvidia-smi", "--query-gpu=power.draw,utilization.gpu,memory.used,temperature.gpu",
                            "--format=csv,noheader,nounits"], capture_output=True, text=True, timeout=10).stdout
        p, u, m, t = [float(x) for x in s.strip().split(",")]
        return {"leistung_w": p, "last_pct": u, "vram_mib": m, "temp_c": t}
    except Exception:  # noqa: BLE001
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lauf", required=True)
    ap.add_argument("--aufgabe", required=True)
    ap.add_argument("--modell", required=True)
    ap.add_argument("--endpoint", required=True)
    ap.add_argument("--bilder", action="store_true", help="Modell kann Bilder lesen")
    ap.add_argument("--minuten", type=float, default=90)
    ap.add_argument("--schritte", type=int, default=80)
    ap.add_argument("--max-ausgabe", type=int, default=16384)
    ap.add_argument("--ctx", type=int, default=65536, help="Kontextfenster des Servers")
    ap.add_argument("--sampling", default=os.environ.get("PT_SAMPLING", "{}"), help="JSON mit temperature, top_p, top_k, min_p usw.")
    a = ap.parse_args()

    os.makedirs(a.lauf, exist_ok=True)
    logpfad = os.path.join(a.lauf, "log.jsonl")
    lauf = Lauf(a.lauf, a.aufgabe)
    lauf.start()
    sampling = json.loads(a.sampling)
    tools = [{"type": "function", "function": w} for w in WERKZEUGE]
    nachrichten = [
        {"role": "system", "content": system_prompt()},
        {"role": "user", "content": lade_aufgabe(a.aufgabe) +
         f"\n\nBudget: {a.schritte} Werkzeugaufrufe und {int(a.minuten)} Minuten. Arbeitsordner ist /projekt."},
    ]
    t_start = time.monotonic()
    schritt = 0
    letzte_fehler = []
    warnung_80 = False
    ende_grund = None
    abgeschnitten_in_folge = 0

    def log(eintrag):
        eintrag["t"] = round(time.monotonic() - t_start, 2)
        with open(logpfad, "a", encoding="utf-8") as f:
            f.write(json.dumps(eintrag, ensure_ascii=False) + "\n")

    log({"typ": "start", "modell": a.modell, "aufgabe": a.aufgabe, "endpoint": a.endpoint,
         "sampling": sampling, "bilder": a.bilder, "budget": {"min": a.minuten, "schritte": a.schritte}})

    try:
        while True:
            vergangen = (time.monotonic() - t_start) / 60
            if vergangen >= a.minuten:
                ende_grund = "zeit"
                break
            if schritt >= a.schritte:
                ende_grund = "schritte"
                break
            # Kontext VOR der Anfrage pruefen: Prompt plus Antwortreserve muss ins Fenster passen.
            def kuerzen(stufe):
                assist = [m for m in nachrichten if m.get("role") == "assistant"]
                for m in assist[:-1 if stufe == 1 else len(assist)]:
                    m.pop("reasoning_content", None)
                werkz = [m for m in nachrichten if m.get("role") == "tool"]
                behalte = 8 if stufe == 1 else 3
                for m in werkz[:-behalte]:
                    if len(m["content"]) > 400:
                        m["content"] = m["content"][:400] + "\n[... aelteres Ergebnis gekuerzt ...]"
                for m in assist[:-2]:
                    for tc in m.get("tool_calls") or []:
                        arg = tc["function"].get("arguments") or ""
                        if len(arg) > 1500:
                            tc["function"]["arguments"] = json.dumps(
                                {"_gekuerzt": "aeltere Werkzeugargumente aus Platzgruenden entfernt"})
                for m in nachrichten:
                    if m.get("role") == "user" and isinstance(m.get("content"), list) and m is not nachrichten[-1]:
                        m["content"] = "[aelteres Bild entfernt]"
            reserve = a.max_ausgabe + 1024
            if schaetze_tokens(nachrichten) + reserve > a.ctx:
                kuerzen(1)
                if schaetze_tokens(nachrichten) + reserve > a.ctx:
                    kuerzen(2)
                log({"typ": "kontext_gekuerzt", "schaetzung": schaetze_tokens(nachrichten)})
            max_aus = max(2048, min(a.max_ausgabe, a.ctx - schaetze_tokens(nachrichten) - 1024))
            body = {"messages": nachrichten, "tools": tools, "tool_choice": "auto", "max_tokens": max_aus, **sampling}
            try:
                r = chat(a.endpoint, body, timeout=int(max(60, (a.minuten - vergangen) * 60 + 60)))
            except urllib.error.HTTPError as e:
                text = ""
                try:
                    text = e.read().decode("utf-8", "replace")
                except Exception:  # noqa: BLE001
                    pass
                log({"typ": "serverfehler", "fehler": repr(e), "text": text[:500]})
                ende_grund = "serverfehler"
                break
            except Exception as e:  # noqa: BLE001  Serverfehler = Infrastruktur
                log({"typ": "serverfehler", "fehler": repr(e)})
                ende_grund = "serverfehler"
                break
            if r.get("_stream_fehler"):
                log({"typ": "stream_fehler", "fehler": str(r["_stream_fehler"])[:500]})
            wahl = r["choices"][0]
            msg = wahl["message"]
            t = r.get("timings", {})
            log({"typ": "antwort", "schritt": schritt, "finish": wahl.get("finish_reason"),
                 "usage": r.get("usage"), "prompt_ms": t.get("prompt_ms"), "predicted_n": t.get("predicted_n"),
                 "tg_tps": t.get("predicted_per_second"), "wall_s": round(r["_wall_s"], 2),
                 "ttft_s": round(r["_ttft_s"], 2) if r.get("_ttft_s") else None, "max_tokens": max_aus,
                 "text": (msg.get("content") or "")[:2000], "denken_zeichen": len(msg.get("reasoning_content") or ""),
                 "tool_calls": [c["function"]["name"] for c in (msg.get("tool_calls") or [])], "gpu": gpu_jetzt()})
            calls = msg.get("tool_calls") or []
            abgeschnitten = wahl.get("finish_reason") == "length"
            # Ungueltige Argumente im Verlauf durch gueltiges JSON ersetzen, sonst lehnt der Server
            # den naechsten Verlauf ab. Das Modell bekommt die Rohfassung als Fehlermeldung.
            roh_args = {}
            for c in calls:
                try:
                    json.loads(c["function"].get("arguments") or "{}")
                except json.JSONDecodeError:
                    roh_args[id(c)] = c["function"].get("arguments") or ""
                    c["function"]["arguments"] = json.dumps({"_ungueltig": "Argumente waren kein gueltiges JSON"})
                if not c.get("id"):
                    c["id"] = f"call_{schritt}_{len(roh_args)}"
            nachrichten.append({k: v for k, v in msg.items() if k in ("role", "content", "tool_calls", "reasoning_content")})
            if abgeschnitten and not calls:
                log({"typ": "abgeschnitten", "ohne_werkzeug": True})
                nachrichten.append({"role": "user", "content":
                    f"Deine Antwort wurde beim Ausgabelimit von {max_aus} Tokens abgeschnitten. Fasse dich kuerzer "
                    "und schreibe grosse Dateien in mehreren Teilen."})
                continue
            if not calls:
                if os.path.exists(os.path.join(lauf.projekt, "ABGABE.md")):
                    ende_grund = "abgegeben"
                    break
                nachrichten.append({"role": "user", "content":
                    "Nutze die Werkzeuge, um weiterzuarbeiten. Wenn du fertig bist, schreib ABGABE.md."})
                continue
            neue_bilder = []
            for c in calls:
                schritt += 1
                name = c["function"]["name"]
                if id(c) in roh_args:
                    roh = roh_args[id(c)]
                    try:
                        json.loads(roh)
                        grund = ""
                    except json.JSONDecodeError as e:
                        grund = f"{e.msg} bei Zeichen {e.pos} von {len(roh)}"
                    args, bilder, dauer = None, [], 0
                    text = ("Werkzeugaufruf NICHT ausgefuehrt: Die Argumente sind kein gueltiges JSON (" + grund + "). "
                            + (f"Deine Antwort wurde beim Ausgabelimit von {max_aus} Tokens abgeschnitten. "
                               "Schreibe grosse Dateien in mehreren kleineren Teilen (mehrere Dateien, oder write_file "
                               "fuer den Anfang und run mit 'cat >> datei' fuer weitere Teile). " if abgeschnitten else
                               "Pruefe Anfuehrungszeichen und Escapes im Inhalt. ")
                            + "Anfang deiner Argumente: " + roh[:300] + " ... Ende: " + roh[-300:])
                    log({"typ": "ungueltige_argumente", "abgeschnitten": abgeschnitten, "laenge": len(roh), "grund": grund})
                else:
                    args = json.loads(c["function"].get("arguments") or "{}")
                if args is not None:
                    text, bilder, dauer = lauf.ausfuehren(name, args)
                neue_bilder += bilder
                vergangen = (time.monotonic() - t_start) / 60
                kopf = f"[Budget] Schritt {schritt}/{a.schritte} · Zeit {int(vergangen)}/{int(a.minuten)} min\n[Ergebnis] "
                nachrichten.append({"role": "tool", "tool_call_id": c.get("id", ""), "content": kopf + text})
                log({"typ": "werkzeug", "schritt": schritt, "name": name,
                     "args": {k: (v[:300] if isinstance(v, str) else v) for k, v in (args or {}).items()},
                     "dauer_s": dauer, "ergebnis": text[:1500], "bilder": bilder})
                # gleicher Fehler dreimal in Folge
                fehler = re.findall(r"(Error[^\n]{0,160}|error[^\n]{0,160}|Traceback[^\n]{0,80})", text)
                letzte_fehler = (letzte_fehler + [fehler[0] if fehler else None])[-3:]
                if len(letzte_fehler) == 3 and letzte_fehler[0] and len(set(letzte_fehler)) == 1:
                    nachrichten.append({"role": "user", "content":
                        f"Du hast denselben Fehler dreimal erhalten: {letzte_fehler[0]}.\n"
                        "Halte an. Schreib in 3 Saetzen, was die Ursache sein koennte. Pruefe sie mit docs_search "
                        "oder einem minimalen Test, bevor du wieder Code aenderst."})
                    letzte_fehler = []
                    log({"typ": "hinweis", "art": "festgefahren"})
            if neue_bilder and a.bilder:
                inhalt = [{"type": "text", "text": "[Bild] Ergebnis des letzten Werkzeugs:"}]
                for b in neue_bilder[-2:]:
                    inhalt.append({"type": "image_url", "image_url": {"url": bild_als_data_url(b)}})
                nachrichten.append({"role": "user", "content": inhalt})
            vergangen = (time.monotonic() - t_start) / 60
            if not warnung_80 and (schritt >= 0.8 * a.schritte or vergangen >= 0.8 * a.minuten):
                warnung_80 = True
                nachrichten.append({"role": "user", "content":
                    f"Noch {a.schritte - schritt} Schritte und {int(a.minuten - vergangen)} Minuten. Keine neuen "
                    "Funktionen mehr. Behebe offene Muss-Kriterien und schreib ABGABE.md."})
                log({"typ": "hinweis", "art": "80_prozent"})
            if os.path.exists(os.path.join(lauf.projekt, "ABGABE.md")) and not calls:
                ende_grund = "abgegeben"
                break
    finally:
        log({"typ": "ende", "grund": ende_grund, "schritte": schritt,
             "minuten": round((time.monotonic() - t_start) / 60, 2)})
        with open(os.path.join(a.lauf, "verlauf.json"), "w", encoding="utf-8") as f:
            json.dump([{k: v for k, v in m.items() if k != "content" or isinstance(v, str)} for m in nachrichten],
                      f, ensure_ascii=False, indent=1)
        lauf.stop()
    print(json.dumps({"ende": ende_grund, "schritte": schritt}))


if __name__ == "__main__":
    main()
