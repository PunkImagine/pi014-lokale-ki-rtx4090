"""Playtest im Container. Spielt index.html mit einer Eingabefolge ueber window.__game.
Aufruf: python playtest.py <eingaben.json> <bildordner>
eingaben.json: [["ArrowRight", 500], ["Space", 100], ...]
Prueft zusaetzlich: leere Eingabefolge gewinnt nicht, Neustart setzt den Zustand zurueck.
Gibt JSON auf stdout aus."""
import json
import os
import sys
from playwright.sync_api import sync_playwright
from projektserver import url_fuer

eingaben = json.load(open(sys.argv[1], encoding="utf-8"))
ordner = sys.argv[2]
os.makedirs(ordner, exist_ok=True)
URL = url_fuer("index.html")


def lauf(pg, folge, praefix):
    zust = []
    pg.goto(URL, wait_until="load", timeout=30000)
    pg.wait_for_timeout(1500)
    if not pg.evaluate("typeof window.__game === 'object' && typeof window.__game.input === 'function'"):
        return {"fehler": "window.__game.input fehlt"}
    zust.append(pg.evaluate("window.__game.state()"))
    for i, (taste, ms) in enumerate(folge):
        pg.evaluate(f"window.__game.input({json.dumps(taste)}, {int(ms)})")
        pg.wait_for_timeout(int(ms) + 50)
        if i % max(1, len(folge) // 6) == 0:
            pg.screenshot(path=os.path.join(ordner, f"{praefix}_{i:03d}.png"))
        zust.append(pg.evaluate("window.__game.state()"))
    pg.wait_for_timeout(1000)
    zust.append(pg.evaluate("window.__game.state()"))
    pg.screenshot(path=os.path.join(ordner, f"{praefix}_ende.png"))
    return {"start": zust[0], "ende": zust[-1], "schritte": len(zust)}


fehler = []
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.on("pageerror", lambda e: fehler.append(f"pageerror: {e}"))
    pg.on("console", lambda m: fehler.append(f"console.error: {m.text}") if m.type == "error" else None)
    erg = {}
    try:
        erg["gewinnfolge"] = lauf(pg, eingaben, "gewinn")
        erg["leere_folge"] = lauf(pg, [["__nichts__", 3000]], "leer")
        # Neustart ohne Neuladen: nach Gewinnfolge restart() oder Taste R/Enter, dann Zustand vergleichen
        g = lauf(pg, eingaben, "neustart")
        if "fehler" not in g:
            # Neustart ueber die Wege, die ein Spiel anbieten kann, der Reihe nach. Festgehalten wird, welcher wirkte.
            endstatus = json.dumps(pg.evaluate("window.__game.state()"), sort_keys=True, default=str)
            wege = [
                ("restart()", "typeof window.__game.restart === 'function' && (window.__game.restart(), true)"),
                ("input(Enter)", "(window.__game.input('Enter', 300), true)"),
                ("Taste Enter", None),
                ("Taste R", None),
            ]
            erg["neustart_weg"] = None
            for name, js in wege:
                if js:
                    if not pg.evaluate(js):
                        continue
                elif name == "Taste Enter":
                    pg.keyboard.press("Enter")
                else:
                    pg.keyboard.press("r")
                pg.wait_for_timeout(1000)
                jetzt = pg.evaluate("window.__game.state()")
                if json.dumps(jetzt, sort_keys=True, default=str) != endstatus:
                    erg["neustart_weg"] = name
                    break
            erg["nach_neustart"] = pg.evaluate("window.__game.state()")
    except Exception as e:  # noqa: BLE001
        erg["ausnahme"] = str(e)
    b.close()
erg["konsolenfehler"] = fehler[:30]
print(json.dumps(erg, ensure_ascii=False, default=str))
