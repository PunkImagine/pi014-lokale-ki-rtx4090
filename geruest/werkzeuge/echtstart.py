"""Prueft wie ein Mensch, ob das Spiel auf echte Tasten reagiert (seit 04.12.2026).
Klick ins Bild, dann echte Taste Enter, ersatzweise Space. Aendert sich der Status nicht (z. B. Spiel ohne
Startbildschirm), wird Pfeil rechts bzw. D gehalten: Bewegt sich die Figur, reagiert das Spiel.
Keine Testschnittstelle zum Ausloesen, window.__game.state() nur zum Ablesen.
Ausgabe (letzte Zeile, JSON): {"vorher", "nachher", "taste", "x_vorher", "x_nachher", "startet"}"""
import json
import sys

sys.path.insert(0, "/werkzeuge")
from playwright.sync_api import sync_playwright  # noqa: E402
from projektserver import url_fuer  # noqa: E402

STATUS = ("(() => { try { const s = window.__game.state(); "
          "return String(s.status ?? s.state ?? s.screen ?? s.scene ?? s.mode ?? JSON.stringify(s)); } catch (e) { return 'unlesbar'; } })()")
X = ("(() => { try { const s = window.__game.state(); const x = s.x ?? (s.position || {}).x ?? (s.player || {}).x ?? (s.spieler || {}).x; "
     "return typeof x === 'number' ? x : null; } catch (e) { return null; } })()")

erg = {"vorher": None, "nachher": None, "taste": None, "x_vorher": None, "x_nachher": None, "startet": False}


def druecken(pg, taste, ms):
    pg.keyboard.down(taste)
    pg.wait_for_timeout(ms)
    pg.keyboard.up(taste)


with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.goto(url_fuer("index.html"), wait_until="load")
    pg.wait_for_timeout(2000)
    erg["vorher"] = pg.evaluate(STATUS)
    pg.mouse.click(640, 360)
    pg.wait_for_timeout(300)
    for taste in ("Enter", "Space"):
        druecken(pg, taste, 150)
        pg.wait_for_timeout(1000)
        erg["nachher"], erg["taste"] = pg.evaluate(STATUS), taste
        if erg["nachher"] != erg["vorher"]:
            erg["startet"] = True
            break
    if not erg["startet"]:
        for taste in ("ArrowRight", "KeyD"):
            x0 = pg.evaluate(X)
            druecken(pg, taste, 800)
            pg.wait_for_timeout(200)
            x1 = pg.evaluate(X)
            erg["x_vorher"], erg["x_nachher"], erg["taste"] = x0, x1, taste
            if x0 is not None and x1 is not None and abs(x1 - x0) > 2:
                erg["startet"] = True
                break
    b.close()
print(json.dumps(erg, ensure_ascii=False))
