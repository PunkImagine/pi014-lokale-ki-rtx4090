r"""Kopiert die 12 Abgaben anonymisiert nach Blindbewertung\live\<Aufgabe>-<Buchstabe> und baut eine Startseite.
Aufruf: python blind_live.py <bauauftraege.json> <schluessel.json> <mappe>"""
import html
import json
import os
import shutil
import sys

E = r"<repo>\ergebnisse"
laeufe = {z["lauf"]: z for z in json.load(open(sys.argv[1], encoding="utf-8"))}
schluessel = json.load(open(sys.argv[2], encoding="utf-8"))
mappe = sys.argv[3]
live = os.path.join(mappe, "live")
WEG = {"ABGABE.md", "PLAN.md", ".playtest_eingaben.json", "verify.py", "pruefen.py", "check_png.py", "fromblender.txt"}

def ignorieren(ordner, namen):
    return [n for n in namen if n in WEG or n.startswith(".schiff") or n.endswith(".blend1") or n == "__pycache__"]

zeilen = []
for kenn in sorted(schluessel):
    z = laeufe[schluessel[kenn]]
    quelle = os.path.join(E, z["ordner"], "projekt")
    ziel = os.path.join(live, kenn)
    if os.path.exists(ziel):
        shutil.rmtree(ziel)
    shutil.copytree(quelle, ziel, ignore=ignorieren)
    aufgabe = kenn.split("-")[0]
    if aufgabe == "Raumschiff":
        blend = os.path.exists(os.path.join(ziel, "schiff.blend"))
        teil = (f'<a href="{kenn}/schiff.blend">schiff.blend herunterladen und in Blender öffnen</a>' if blend
                else "keine schiff.blend in der Abgabe (nur Vorschaubilder in der Mappe)")
    else:
        teil = f'<a href="{kenn}/index.html" target="_blank">öffnen</a>'
        if aufgabe == "Spiel":
            teil += " (Steuerung steht im Startbildschirm des Spiels)"
    zeilen.append(f"<tr><td>{html.escape(kenn)}</td><td>{teil}</td></tr>")

with open(os.path.join(live, "index.html"), "w", encoding="utf-8") as f:
    f.write("<!doctype html><html lang='de'><meta charset='utf-8'><title>Selbst ansehen</title>"
            "<style>body{font-family:sans-serif;background:#111114;color:#eee;margin:40px}a{color:#3CFF8F}"
            "td{padding:8px 20px;border-bottom:1px solid #333}</style><h1>Abgaben selbst ansehen</h1>"
            "<p>Gleiche Kennbuchstaben wie im Bewertungsbogen. Jede Seite öffnet in einem neuen Tab.</p><table>"
            + "\n".join(zeilen) + "</table></html>")
print("live:", live)
