"""Screenshot im Container: Bild, Konsolenfehler, DOM-Kurzbericht.
Aufruf: python screenshot.py <url-oder-pfad> <warten_ms> <ausgabe.png> [breite hoehe]
Gibt JSON auf stdout aus."""
import json
import sys
from playwright.sync_api import sync_playwright
from projektserver import url_fuer

ziel, warten, png = sys.argv[1], int(sys.argv[2]), sys.argv[3]
w = int(sys.argv[4]) if len(sys.argv) > 4 else 1920
h = int(sys.argv[5]) if len(sys.argv) > 5 else 1080
ziel = url_fuer(ziel)

DOM_JS = """
() => {
  const out = [];
  const vis = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  for (const el of document.querySelectorAll('h1,h2,h3,p,a,button,canvas,nav,section,img,input')) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    out.push({tag: el.tagName.toLowerCase(), text: (el.innerText || el.alt || '').trim().slice(0, 60),
              x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)});
    if (out.length >= 60) break;
  }
  const canv = [...document.querySelectorAll('canvas')].map(c => {
    try { const g = c.getContext('webgl2') || c.getContext('webgl'); return {w: c.width, h: c.height, webgl: !!g}; }
    catch (e) { return {w: c.width, h: c.height, webgl: null}; } });
  return {title: document.title, elemente: out, canvas: canv,
          scrollhoehe: document.documentElement.scrollHeight, sections: document.querySelectorAll('section').length};
}
"""

fehler = []
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": w, "height": h})
    pg.on("console", lambda m: fehler.append(f"console.{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: fehler.append(f"pageerror: {e}"))
    try:
        pg.goto(ziel, wait_until="load", timeout=30000)
    except Exception as e:  # noqa: BLE001
        fehler.append(f"goto: {e}")
    pg.wait_for_timeout(warten)
    pg.screenshot(path=png)
    try:
        dom = pg.evaluate(DOM_JS)
    except Exception as e:  # noqa: BLE001
        dom = {"fehler": str(e)}
    # leere Flaeche grob schaetzen: Anteil fast einfarbiger Pixel im Bild
    try:
        leer = pg.evaluate("""async (src) => {
          const img = new Image(); img.src = src; await img.decode();
          const c = document.createElement('canvas'); c.width = 96; c.height = 54;
          const x = c.getContext('2d'); x.drawImage(img, 0, 0, 96, 54);
          const d = x.getImageData(0, 0, 96, 54).data; const f = {};
          for (let i = 0; i < d.length; i += 4) { const k = (d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4); f[k] = (f[k]||0)+1; }
          return Math.max(...Object.values(f)) / (96*54); }""", "data:image/png;base64," + __import__("base64").b64encode(open(png, "rb").read()).decode())
    except Exception:  # noqa: BLE001
        leer = None
    b.close()

print(json.dumps({"png": png, "fehler": fehler[:30], "dom": dom, "groesste_farbflaeche": leer}, ensure_ascii=False))
