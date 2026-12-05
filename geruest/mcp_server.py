"""MCP-Server (stdio, JSON-RPC 2.0) fuer F1: dieselben Werkzeuge wie fuer die lokalen Modelle.

Start durch Claude Code ueber --mcp-config. Umgebungsvariablen:
  PT_LAUF     Laufordner (Pflicht)
  PT_AUFGABE  A1|A2|A3|PILOT
  PT_MINUTEN, PT_SCHRITTE  Budget (Standard 90 / 80)
Jeder Aufruf wird wie beim lokalen Harness in <lauf>/log.jsonl protokolliert.
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from werkzeugschicht import WERKZEUGE, Lauf  # noqa: E402

LAUF = os.environ["PT_LAUF"]
MINUTEN = float(os.environ.get("PT_MINUTEN", "90"))
SCHRITTE = int(os.environ.get("PT_SCHRITTE", "80"))
lauf = Lauf(LAUF, os.environ.get("PT_AUFGABE", "?"))
t_start = None
schritt = 0


def log(e):
    e["t"] = round(time.monotonic() - (t_start or time.monotonic()), 2)
    with open(os.path.join(LAUF, "log.jsonl"), "a", encoding="utf-8") as f:
        f.write(json.dumps(e, ensure_ascii=False) + "\n")


def antwort(id_, result=None, error=None):
    m = {"jsonrpc": "2.0", "id": id_}
    if error:
        m["error"] = error
    else:
        m["result"] = result
    sys.stdout.write(json.dumps(m) + "\n")
    sys.stdout.flush()


def tool_call(name, args):
    global t_start, schritt
    if t_start is None:
        t_start = time.monotonic()
        lauf.start()
        log({"typ": "start", "modell": "F1", "aufgabe": lauf.aufgabe, "budget": {"min": MINUTEN, "schritte": SCHRITTE}})
    vergangen = (time.monotonic() - t_start) / 60
    if schritt >= SCHRITTE or vergangen >= MINUTEN:
        return [{"type": "text", "text": "[Budget] erschoepft. Keine weiteren Werkzeugaufrufe moeglich."}], True
    schritt += 1
    text, bilder, dauer = lauf.ausfuehren(name, args)
    vergangen = (time.monotonic() - t_start) / 60
    kopf = f"[Budget] Schritt {schritt}/{SCHRITTE} · Zeit {int(vergangen)}/{int(MINUTEN)} min\n[Ergebnis] "
    if schritt == int(0.8 * SCHRITTE) or (vergangen >= 0.8 * MINUTEN and schritt % 5 == 0):
        kopf = ("Noch {} Schritte und {} Minuten. Keine neuen Funktionen mehr. Behebe offene Muss-Kriterien und "
                "schreib ABGABE.md.\n").format(SCHRITTE - schritt, int(MINUTEN - vergangen)) + kopf
    log({"typ": "werkzeug", "schritt": schritt, "name": name,
         "args": {k: (v[:300] if isinstance(v, str) else v) for k, v in args.items()},
         "dauer_s": dauer, "ergebnis": text[:1500], "bilder": bilder})
    inhalt = [{"type": "text", "text": kopf + text}]
    import base64
    for b in bilder[-2:]:
        inhalt.append({"type": "image", "mimeType": "image/png",
                       "data": base64.b64encode(open(b, "rb").read()).decode()})
    return inhalt, False


def main():
    for zeile in sys.stdin:
        zeile = zeile.strip()
        if not zeile:
            continue
        try:
            m = json.loads(zeile)
        except json.JSONDecodeError:
            continue
        meth, id_ = m.get("method"), m.get("id")
        if meth == "initialize":
            antwort(id_, {"protocolVersion": m.get("params", {}).get("protocolVersion", "2025-06-18"),
                          "capabilities": {"tools": {}},
                          "serverInfo": {"name": "praxistest", "version": "2"}})
        elif meth == "tools/list":
            antwort(id_, {"tools": [{"name": w["name"], "description": w["description"],
                                      "inputSchema": w["parameters"]} for w in WERKZEUGE]})
        elif meth == "tools/call":
            p = m.get("params", {})
            try:
                inhalt, fehler = tool_call(p.get("name"), p.get("arguments") or {})
                antwort(id_, {"content": inhalt, "isError": fehler})
            except Exception as e:  # noqa: BLE001
                antwort(id_, {"content": [{"type": "text", "text": f"Werkzeugfehler: {e}"}], "isError": True})
        elif id_ is not None:
            antwort(id_, {})
    if t_start is not None:
        log({"typ": "ende", "schritte": schritt, "minuten": round((time.monotonic() - t_start) / 60, 2)})
        lauf.stop()


if __name__ == "__main__":
    main()
