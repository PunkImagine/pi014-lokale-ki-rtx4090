"""Videoaufnahme einer fertigen Website oder eines Spiels (Block 3).
2560x1440, Playwright-Video, ohne Taskleiste und Dateipfade (Chromium headless, nur der Seiteninhalt).
Website: langsam durchscrollen, alle Bedienelemente einmal klicken. Spiel: playtest.json abspielen.
Aufruf: python aufnahme.py <ausgabeordner>"""
import json
import os
import shutil
import sys

from playwright.sync_api import sync_playwright
from projektserver import url_fuer

aus = sys.argv[1]
os.makedirs(aus, exist_ok=True)
spiel = (sys.argv[2] == "spiel") if len(sys.argv) > 2 else os.path.exists("/projekt/playtest.json")
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = b.new_context(viewport={"width": 2560, "height": 1440}, device_scale_factor=1,
                        record_video_dir="/tmp/vid", record_video_size={"width": 2560, "height": 1440})
    pg = ctx.new_page()
    pg.goto(url_fuer("index.html"), wait_until="load", timeout=30000)
    pg.wait_for_timeout(3000)
    if spiel:
        folge = json.load(open("/projekt/playtest.json", encoding="utf-8")) if os.path.exists("/projekt/playtest.json") else []
        if pg.evaluate("typeof window.__game === 'object'"):
            for taste, ms in folge:
                pg.evaluate(f"window.__game.input({json.dumps(taste)}, {int(ms)})")
                pg.wait_for_timeout(int(ms) + 50)
        pg.wait_for_timeout(3000)
    else:
        hoehe = pg.evaluate("document.documentElement.scrollHeight")
        y = 0
        while y < hoehe:
            y += 6
            pg.evaluate(f"window.scrollTo(0, {y})")
            pg.wait_for_timeout(16)
        pg.evaluate("window.scrollTo(0, 0)")
        pg.wait_for_timeout(1500)
        for k in pg.query_selector_all("button")[:6]:
            try:
                k.scroll_into_view_if_needed(timeout=2000)
                k.click(timeout=2000)
                pg.wait_for_timeout(2500)
            except Exception:  # noqa: BLE001
                pass
    pfad = pg.video.path()
    ctx.close()
    b.close()
ziel = os.path.join(aus, "spiel.webm" if spiel else "website.webm")
shutil.move(pfad, ziel)
print(json.dumps({"video": ziel}))
