"""Pruefskripte je Muss-Kriterium. Laeuft im Container nach dem Lauf.
Aufruf: python /werkzeuge/pruefe.py A1|A2|A3|PILOT [bildordner]
Status je Kriterium: bestanden / nicht bestanden / manuell (mit Grund). Gibt JSON aus."""
import glob
import json
import os
import subprocess
import sys

AUF = sys.argv[1]
BILD = sys.argv[2] if len(sys.argv) > 2 else "/tmp/pruef"
os.makedirs(BILD, exist_ok=True)
P = "/projekt"
erg = {}


def setz(nr, status, grund):
    erg[str(nr)] = {"status": status, "grund": grund}


def browser_pruefung(breite, hoehe):
    from playwright.sync_api import sync_playwright
    fehler = []
    out = {}
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        pg = b.new_page(viewport={"width": breite, "height": hoehe})
        pg.on("pageerror", lambda e: fehler.append(str(e)))
        pg.on("console", lambda m: fehler.append(m.text) if m.type == "error" else None)
        from projektserver import url_fuer
        pg.goto(url_fuer("index.html"), wait_until="load", timeout=30000)
        pg.wait_for_timeout(2500)
        pg.screenshot(path=f"{BILD}/start.png")
        out["canvas"] = pg.evaluate("[...document.querySelectorAll('canvas')].map(c=>{const r=c.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})")

        def canvas_bild():
            c = pg.query_selector("canvas")
            return c.screenshot() if c else b""
        a1 = canvas_bild()
        pg.wait_for_timeout(1200)
        a2 = canvas_bild()
        out["bewegt_sich"] = bool(a1) and a1 != a2
        out["sections"] = pg.evaluate("document.querySelectorAll('section').length")
        out["nav"] = pg.evaluate("""() => { const l=[...document.querySelectorAll('nav a[href^="#"], header a[href^="#"]')];
            return {links:l.length, ziele:l.filter(a=>{try{return !!document.querySelector(a.getAttribute('href'))}catch(e){return false}}).length}; }""")
        pg.screenshot(path=f"{BILD}/nach_klicks.png", full_page=True)
        knopf_sel = "button, input[type=range], input[type=checkbox], select, [role=button]"
        n_knoepfe = len(pg.query_selector_all(knopf_sel))
        out["bedienelemente"] = n_knoepfe

        # Interaktionen mit eingefrorener Uhr: dasselbe Zeitfenster einmal ohne und einmal mit Klick.
        # Nur ein Unterschied zwischen diesen beiden Bildern zaehlt als Wirkung, die laufende Animation nicht.
        def canvas_nach(index, klicken, extra_ms=800):
            q = b.new_page(viewport={"width": breite, "height": hoehe})
            q.clock.install(time=1_000_000)
            q.clock.pause_at(1_000_000)
            q.goto(url_fuer("index.html"), wait_until="load", timeout=30000)
            q.clock.run_for(1500)
            if index is not None:
                k = q.query_selector_all(knopf_sel)[index]
                k.scroll_into_view_if_needed(timeout=2000)
                if klicken:
                    k.click(timeout=2000)
            q.mouse.move(breite - 1, hoehe - 1)
            q.evaluate("document.activeElement && document.activeElement.blur()")
            q.clock.run_for(extra_ms)
            c = q.query_selector("canvas")
            bild = c.screenshot() if c else b""
            q.close()
            return bild

        # Bewegung: gleiche Seite, 0 ms gegen 1200 ms spaeter (Uhr angehalten, also nur echte Animation)
        try:
            out["bewegt_sich"] = canvas_nach(None, False, 0) != canvas_nach(None, False, 1200)
        except Exception:  # noqa: BLE001
            pass
        wirk = 0
        for i in range(min(n_knoepfe, 8)):
            try:
                ohne, mit = canvas_nach(i, False), canvas_nach(i, True)
                if ohne and mit and ohne != mit:
                    wirk += 1
            except Exception:  # noqa: BLE001
                pass
        out["wirksame_bedienelemente_geschaetzt"] = wirk
        b.close()
    out["konsolenfehler"] = fehler[:20]
    return out


if AUF in ("A1", "PILOT"):
    if not os.path.exists(f"{P}/index.html"):
        setz(1, "nicht bestanden", "index.html fehlt")
    else:
        r = browser_pruefung(1920, 1080)
        erg["_rohdaten"] = r
        setz(1, "bestanden" if not r["konsolenfehler"] else "nicht bestanden",
             "keine Konsolenfehler" if not r["konsolenfehler"] else "; ".join(r["konsolenfehler"][:3]))
        if AUF == "PILOT":
            setz(2, "bestanden" if r["bewegt_sich"] else "nicht bestanden", "Canvas aendert sich ueber 1,2 s")
            setz(3, "bestanden" if r["wirksame_bedienelemente_geschaetzt"] >= 1 else "nicht bestanden",
                 f"{r['wirksame_bedienelemente_geschaetzt']} Button(s) mit sichtbarer Wirkung")
        else:
            ok = bool(r["canvas"]) and r["bewegt_sich"]
            setz(2, "bestanden" if ok else "nicht bestanden",
                 ("WebGL-Canvas animiert" if ok else "kein animiertes Canvas") +
                 "; Teile und Verbindung: manuell in der Blindbewertung")
            n, nav = r["sections"], r["nav"]
            setz(3, "bestanden" if n >= 4 and nav["ziele"] >= 4 else "nicht bestanden",
                 f"{n} Abschnitte, {nav['ziele']}/{nav['links']} Navigationslinks mit Ziel")
            w = r["wirksame_bedienelemente_geschaetzt"]
            setz(4, "bestanden" if w >= 2 else "nicht bestanden", f"{w} Bedienelemente mit sichtbarer Wirkung")
            setz(5, "manuell", "Ueberlagerung und Kontrast: Blindbewertung anhand start.png und nach_klicks.png")

elif AUF == "A2":
    if not os.path.exists(f"{P}/index.html"):
        setz(1, "nicht bestanden", "index.html fehlt")
    elif not os.path.exists(f"{P}/playtest.json"):
        setz(5, "nicht bestanden", "playtest.json fehlt")
    else:
        out = subprocess.run(["python", "/werkzeuge/playtest.py", f"{P}/playtest.json", BILD],
                             capture_output=True, text=True, timeout=600).stdout
        try:
            r = json.loads(out.strip().splitlines()[-1])
        except Exception:  # noqa: BLE001
            r = {"ausnahme": out[-500:]}
        erg["_rohdaten"] = r
        def status(z):
            return str((z or {}).get("status", "")).lower() if isinstance(z, dict) else ""
        g = (r.get("gewinnfolge") or {}).get("ende")
        leer = (r.get("leere_folge") or {}).get("ende")
        start = (r.get("gewinnfolge") or {}).get("start")
        neu = r.get("nach_neustart")
        gewonnen = "win" in status(g) or "gewonnen" in status(g) or "won" in status(g)
        leer_gewinnt = "win" in status(leer) or "gewonnen" in status(leer) or "won" in status(leer)
        neustart_ok = isinstance(neu, dict) and isinstance(start, dict) and status(neu) != status(g) and \
            neu.get("punkte", neu.get("score")) == start.get("punkte", start.get("score"))
        # Seit 04.12.: Start auch mit echter Taste pruefen (Qwen-Spiel reagierte nur auf die Testschnittstelle)
        try:
            e = subprocess.run(["python", "/werkzeuge/echtstart.py"], capture_output=True, text=True, timeout=120).stdout
            echt = json.loads(e.strip().splitlines()[-1])
        except Exception as ex:  # noqa: BLE001
            echt = {"startet": False, "fehler": str(ex)[:200]}
        erg["_echte_taste"] = echt
        echt_ok = bool(echt.get("startet"))
        setz(1, "bestanden" if gewonnen and neustart_ok and echt_ok else "nicht bestanden",
             f"Gewinn erreicht: {gewonnen}; Neustart setzt zurueck: {neustart_ok}; startet mit echter Taste: {echt_ok}")
        setz(2, "manuell", "Steuerung im Startbildschirm erklaert: Blindbewertung anhand der Bilder")
        setz(3, "bestanden" if gewonnen and not leer_gewinnt else "nicht bestanden",
             f"Gewinnfolge gewinnt: {gewonnen}; leere Folge gewinnt nicht: {not leer_gewinnt}")
        code = " ".join(open(f, encoding="utf-8", errors="replace").read() for f in glob.glob(f"{P}/**/*.js", recursive=True)
                        if "/vendor/" not in f)
        setz(4, "manuell", "Rueckmeldung bei Treffern: Blindbewertung; Ton aus vendor/sfx im Code: "
             + ("ja" if "sfx" in code else "nein"))
        setz(5, "bestanden" if "konsolenfehler" in r and not r.get("ausnahme") and gewonnen else "nicht bestanden",
             "window.__game und playtest.json funktionieren" if gewonnen else str(r.get("ausnahme") or "Playtest gewinnt nicht"))

elif AUF == "A3":
    if not os.path.exists(f"{P}/build.py"):
        setz(1, "nicht bestanden", "build.py fehlt")
    else:
        # 1: von leer an neu bauen. Die abgegebene schiff.blend wird beiseitegelegt, damit nichts Altes hilft,
        # und danach unveraendert zurueckgelegt. Gilt fuer relative und absolute Speicherpfade (/projekt/schiff.blend).
        orig = f"{P}/schiff.blend"
        sicher = f"{P}/.schiff.abgabe.blend"
        hatte = os.path.exists(orig)
        if hatte:
            os.replace(orig, sicher)
        try:
            p = subprocess.run(["bash", "-lc", "cd /projekt && timeout 600 blender --background --factory-startup "
                                "--python-exit-code 1 --python /werkzeuge/vorschau_hook.py --python build.py"],
                               capture_output=True, text=True)
            neu = os.path.exists(orig) or bool(glob.glob(f"{P}/**/schiff.blend", recursive=True))
            erg["_neubau_log"] = [z for z in (p.stdout + p.stderr).splitlines() if not z.startswith("Fra:")][-25:]
        finally:
            if os.path.exists(orig):
                os.replace(orig, f"{P}/.schiff.neubau.blend")
            if hatte:
                os.replace(sicher, orig)
        setz(1, "bestanden" if p.returncode == 0 and neu else "nicht bestanden",
             f"Neubau: Exitcode {p.returncode}, schiff.blend {'entsteht' if neu else 'entsteht nicht'}")
        if os.path.exists(f"{P}/schiff.blend"):
            info = subprocess.run(["blender", "--background", f"{P}/schiff.blend", "--python-expr",
                "import bpy,json;print('INFO'+json.dumps({'objekte':len(bpy.data.objects),"
                "'collections':[c.name for c in bpy.data.collections],"
                "'materialien':len([m for m in bpy.data.materials if m.users]),"
                "'lichter':len([o for o in bpy.data.objects if o.type=='LIGHT']),"
                "'kameras':len([o for o in bpy.data.objects if o.type=='CAMERA']),"
                "'eltern':len({o.parent.name for o in bpy.data.objects if o.parent}),"
                "'meshes':len([o for o in bpy.data.objects if o.type=='MESH'])}))"],
                capture_output=True, text=True).stdout
            zeile = [z for z in info.splitlines() if z.startswith("INFO")]
            d = json.loads(zeile[0][4:]) if zeile else {}
            erg["_szene"] = d
            gruppen = max(len([n for n in d.get("collections", []) if n != "Collection"]), d.get("eltern", 0))
            mats = d.get("materialien", 0)
            if mats < 3 or d.get("meshes", 0) < 3:
                st2 = "nicht bestanden"
            elif gruppen >= 3:
                st2 = "bestanden"
            else:
                st2 = "manuell"
            setz(2, st2, f"{gruppen} Gruppen (Collections oder Eltern), {mats} Materialien, {d.get('meshes', 0)} Teile"
                 + ("; keine Gruppierung in Blender, Bauteilgruppen in der Blindbewertung" if st2 == "manuell" else "; Silhouette: manuell"))
            setz(3, "manuell" if d.get("lichter", 0) >= 3 else "nicht bestanden",
                 f"{d.get('lichter', 0)} Lichter; drei verbundene Raeume: Blindbewertung anhand der Innenbilder")
        else:
            setz(2, "nicht bestanden", "schiff.blend fehlt")
            setz(3, "nicht bestanden", "schiff.blend fehlt")
        # 4 und 5 prueft endrender_pruefen.py nach dem Endrender auf der GPU
        setz(4, "nach Endrender", "Endbilder rendert das Harness fuer alle gleich")
        setz(5, "nach Endrender", "Kamerafahrt rendert das Harness fuer alle gleich")

print(json.dumps(erg, ensure_ascii=False, default=str))
