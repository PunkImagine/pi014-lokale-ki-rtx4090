"""Erzeugt die Blindbewertungs-Mappe (ohne Modellnamen) und den getrennten Schluessel.
Aufruf: python blindmappe.py <bauauftraege.json> <mappe-ordner> <schluessel.json>"""
import csv
import html
import json
import os
import random
import shutil
import sys

E = r"<repo>\ergebnisse"
laeufe = json.load(open(sys.argv[1], encoding="utf-8"))
mappe, schluessel_pfad = sys.argv[2], sys.argv[3]
os.makedirs(mappe, exist_ok=True)
rng = random.Random(20261204)
schluessel = {}
MANUELL = {
    "Website": ["K2: Roboter aus verbundenen Teilen, kein Teil schwebt", "K5: Text liegt nicht über dem Roboter, Kontrast lesbar"],
    "Spiel": ["K2: Steuerung im Startbildschirm erklärt", "K4: sichtbare Rückmeldung bei Treffern, Sprüngen, Punkten"],
    "Raumschiff": ["K2: mind. 3 erkennbare Bauteilgruppen, klare Silhouette", "K3: Innenraum mit mind. 3 verbundenen, beleuchteten Räumen",
                   "K4: 3 Außen- und 2 Innenbilder, keins leer oder schwarz", "K5: Kamerafahrt durch die Räume"],
}
RUBRIK = ["Hierarchie", "Kontrast", "Material und Form", "Bewegung und Kamera", "Gesamtbild"]
bogen = []
seiten = []
for aufgabe in ("Website", "Spiel", "Raumschiff"):
    gruppe = [z for z in laeufe if z["aufgabe"] == aufgabe]
    rng.shuffle(gruppe)
    abschnitt = [f"<h2>{aufgabe}</h2>"]
    for buchst, z in zip("ABCD", gruppe):
        kenn = f"{aufgabe}-{buchst}"
        schluessel[kenn] = z["lauf"]
        ziel = os.path.join(mappe, aufgabe, buchst)
        os.makedirs(ziel, exist_ok=True)
        quelle = os.path.join(E, z["ordner"])
        dateien = []
        if aufgabe == "Raumschiff":
            er = os.path.join(quelle, "endrender")
            for n in ("Aussen_1", "Aussen_2", "Aussen_3", "Innen_1", "Innen_2"):
                p = os.path.join(er, n + ".png")
                if os.path.exists(p):
                    shutil.copy(p, os.path.join(ziel, n + ".png"))
                    dateien.append(n + ".png")
            if not dateien:
                vr = os.path.join(quelle, "projekt", "render")
                if os.path.isdir(vr):
                    for n in sorted(os.listdir(vr)):
                        if n.endswith(".png"):
                            shutil.copy(os.path.join(vr, n), os.path.join(ziel, "vorschau_" + n))
                            dateien.append("vorschau_" + n)
            fv = os.path.join(quelle, "video", "raumschiff-fahrt.mp4")
            if os.path.exists(fv):
                shutil.copy(fv, os.path.join(ziel, "fahrt.mp4"))
                dateien.append("fahrt.mp4")
        else:
            pb = os.path.join(quelle, "pruefbilder")
            if os.path.isdir(pb):
                bilder = sorted(f for f in os.listdir(pb) if f.endswith(".png"))
                if aufgabe == "Spiel":
                    bilder = [b for b in bilder if b.startswith("gewinn")][:6] + [b for b in bilder if b.startswith("neustart_ende")]
                for b in bilder:
                    shutil.copy(os.path.join(pb, b), os.path.join(ziel, b))
                    dateien.append(b)
            for v in ("website.webm", "spiel.webm"):
                p = os.path.join(quelle, "video", v)
                if os.path.exists(p):
                    shutil.copy(p, os.path.join(ziel, v))
                    dateien.append(v)
        abschnitt.append(f"<h3>Kandidat {buchst}</h3>")
        if any(d.startswith("vorschau_") for d in dateien):
            abschnitt.append("<p><em>Nur Vorschaubilder 960×540 aus dem Lauf: Die Abgabe enthält keine schiff.blend, deshalb gibt es keinen Endrender und keine Kamerafahrt.</em></p>")
        if not dateien:
            abschnitt.append("<p><em>Keine Bilder: Die Abgabe hat kein Ergebnis erzeugt, das sich darstellen lässt.</em></p>")
        for d in dateien:
            pfad = f"{aufgabe}/{buchst}/{d}"
            if d.endswith((".webm", ".mp4")):
                abschnitt.append(f'<video src="{html.escape(pfad)}" controls width="960"></video>')
            else:
                abschnitt.append(f'<a href="{html.escape(pfad)}"><img src="{html.escape(pfad)}" width="470"></a>')
        bogen.append({"kandidat": kenn, **{r: "" for r in RUBRIK},
                      **{m: "" for m in MANUELL[aufgabe]}, "ein_satz_begruendung": ""})
    seiten.append("\n".join(abschnitt))

with open(os.path.join(mappe, "index.html"), "w", encoding="utf-8") as f:
    f.write("<!doctype html><html lang='de'><meta charset='utf-8'><title>Blindbewertung Praxistest v2</title>"
            "<style>body{font-family:sans-serif;background:#111114;color:#eee;margin:32px}img,video{margin:4px;border:1px solid #333}"
            "h2{color:#3CFF8F;margin-top:48px}</style><h1>Blindbewertung Bauaufträge</h1>"
            "<p>Je Aufgabe vier Kandidaten, Reihenfolge zufällig, keine Modellnamen. Bewertung in <code>BEWERTUNGSBOGEN.csv</code>: "
            "fünf Dimensionen je 0 bis 4 (Hierarchie, Kontrast, Material und Form, Bewegung und Kamera, Gesamtbild), "
            "dazu die manuellen Muss-Kriterien mit ja/nein und ein Satz Begründung.</p>" + "\n".join(seiten) + "</html>")
with open(os.path.join(mappe, "BEWERTUNGSBOGEN.csv"), "w", newline="", encoding="utf-8-sig") as f:
    felder = ["kandidat"] + RUBRIK + sorted({m for v in MANUELL.values() for m in v}) + ["ein_satz_begruendung"]
    w = csv.DictWriter(f, fieldnames=felder, delimiter=";")
    w.writeheader()
    for b in bogen:
        w.writerow({k: b.get(k, "") for k in felder})
json.dump(schluessel, open(schluessel_pfad, "w", encoding="utf-8"), indent=1)
print("Mappe:", mappe, "Kandidaten:", len(schluessel))
