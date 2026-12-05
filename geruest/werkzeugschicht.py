"""Gemeinsame Werkzeugschicht fuer alle Teilnehmer (lokale Modelle und F1).

Jeder Lauf hat einen eigenen Container ohne Netzwerk. Der Projektordner liegt auf X:
und ist als /projekt eingehaengt. Werkzeuge, Doku und vendor sind schreibgeschuetzt.
Nur Standardbibliothek.
"""
import base64
import json
import os
import shutil
import subprocess
import time

HIER = os.path.dirname(os.path.abspath(__file__))
BASIS = os.path.dirname(HIER)  # praxistests-v2
DOCKER = r"docker"
IMAGE = "praxistest-v2:1"
MAX_AUSGABE = 4000

WERKZEUGE = [
    {"name": "read_file", "description": "Liest eine Textdatei im Projektordner.",
     "parameters": {"type": "object", "properties": {"pfad": {"type": "string"}}, "required": ["pfad"]}},
    {"name": "write_file", "description": "Schreibt eine Datei vollstaendig (legt Ordner an, ueberschreibt).",
     "parameters": {"type": "object", "properties": {"pfad": {"type": "string"}, "inhalt": {"type": "string"}},
                    "required": ["pfad", "inhalt"]}},
    {"name": "list_dir", "description": "Listet einen Ordner im Projekt.",
     "parameters": {"type": "object", "properties": {"pfad": {"type": "string"}}, "required": []}},
    {"name": "run", "description": "Fuehrt einen Shell-Befehl im Projektordner aus (bash, Timeout 120 s, kein Internet).",
     "parameters": {"type": "object", "properties": {"befehl": {"type": "string"}}, "required": ["befehl"]}},
    {"name": "screenshot", "description": "Oeffnet eine Seite (z. B. index.html) in Chromium 1920x1080, liefert Bild, Konsolenfehler und DOM-Kurzbericht.",
     "parameters": {"type": "object", "properties": {"url": {"type": "string"}, "warten_ms": {"type": "integer"}},
                    "required": ["url"]}},
    {"name": "playtest", "description": "Nur fuer die Spiel-Aufgabe: spielt index.html mit einer Eingabefolge ueber window.__game (state, input) durch und liefert Zustaende und Bilder.",
     "parameters": {"type": "object", "properties": {"eingaben": {"type": "string", "description": "JSON-Liste [[taste, ms], ...] oder Pfad zu playtest.json"}},
                    "required": ["eingaben"]}},
    {"name": "blender_run", "description": "Fuehrt ein Python-Skript in Blender 5.2 headless aus (nur CPU-Vorschau 960x540). Liefert Log und Vorschaubilder.",
     "parameters": {"type": "object", "properties": {"skript": {"type": "string", "description": "Pfad im Projekt, z. B. build.py"}},
                    "required": ["skript"]}},
    {"name": "docs_search", "description": "Durchsucht die Offline-Doku: Blender-5.2-Python-API, Three.js, Phaser.",
     "parameters": {"type": "object", "properties": {"begriff": {"type": "string"}}, "required": ["begriff"]}},
]


def _docker(*args, timeout=180, input_bytes=None):
    p = subprocess.run([DOCKER, *args], capture_output=True, timeout=timeout, input=input_bytes)
    return p.returncode, p.stdout.decode("utf-8", "replace"), p.stderr.decode("utf-8", "replace")


def _kurz(text, n=MAX_AUSGABE):
    if len(text) <= n:
        return text
    return text[: n // 2] + f"\n[... {len(text) - n} Zeichen gekuerzt ...]\n" + text[-n // 2:]


class Lauf:
    """Ein Container fuer einen Lauf."""

    def __init__(self, lauf_ordner, aufgabe):
        self.ordner = os.path.abspath(lauf_ordner)
        self.projekt = os.path.join(self.ordner, "projekt")
        self.name = "pt2-" + os.path.basename(self.ordner).lower().replace("_", "-")
        self.aufgabe = aufgabe
        self.bild_nr = 0

    def start(self):
        os.makedirs(self.projekt, exist_ok=True)
        os.makedirs(os.path.join(self.ordner, "bilder"), exist_ok=True)
        ven = os.path.join(BASIS, "vendor")
        if os.path.isdir(ven) and not os.path.exists(os.path.join(self.projekt, "vendor")):
            shutil.copytree(ven, os.path.join(self.projekt, "vendor"))
        _docker("rm", "-f", self.name)
        rc, out, err = _docker(
            "run", "-d", "--name", self.name, "--network", "none",
            "--cpus", "8", "--memory", "12g",
            "-v", f"{self.projekt}:/projekt",
            "-v", f"{os.path.join(HIER, 'werkzeuge')}:/werkzeuge:ro",
            "-v", f"{os.path.join(BASIS, 'docs')}:/docs:ro",
            IMAGE)
        if rc != 0:
            raise RuntimeError("Container startet nicht: " + err)

    def stop(self):
        _docker("rm", "-f", self.name)

    def _exec(self, cmd, timeout=130):
        try:
            rc, out, err = _docker("exec", "-w", "/projekt", self.name, "bash", "-lc", cmd, timeout=timeout)
            return rc, out + (("\n[stderr]\n" + err) if err.strip() else "")
        except subprocess.TimeoutExpired:
            return 124, f"[Timeout nach {timeout} s]"

    def _pfad(self, p):
        p = (p or ".").replace("\\", "/")
        # /projekt/x und projekt/x meinen dasselbe wie x (der Container sieht den Ordner als /projekt)
        for praefix in ("/projekt/", "projekt/"):
            if p.startswith(praefix):
                p = p[len(praefix):]
        if p in ("/projekt", "projekt"):
            p = "."
        p = p.lstrip("/")
        voll = os.path.normpath(os.path.join(self.projekt, p))
        if not voll.startswith(self.projekt):
            raise ValueError("Pfad ausserhalb des Projekts")
        return voll

    def bild_ablegen(self, quelle_im_container, praefix):
        self.bild_nr += 1
        ziel = os.path.join(self.ordner, "bilder", f"{self.bild_nr:03d}_{praefix}.png")
        rc, _, _ = _docker("cp", f"{self.name}:{quelle_im_container}", ziel)
        return ziel if rc == 0 else None

    def ausfuehren(self, name, args):
        """Gibt (text, [bildpfade]) zurueck. Fehler werden als Text gemeldet, nie verschluckt."""
        t0 = time.monotonic()
        bilder = []
        try:
            if name == "read_file":
                with open(self._pfad(args["pfad"]), encoding="utf-8", errors="replace") as f:
                    text = _kurz(f.read(), 12000)
            elif name == "write_file":
                ziel = self._pfad(args["pfad"])
                os.makedirs(os.path.dirname(ziel), exist_ok=True)
                with open(ziel, "w", encoding="utf-8", newline="\n") as f:
                    f.write(args["inhalt"])
                text = f"geschrieben: {args['pfad']} ({len(args['inhalt'])} Zeichen)"
            elif name == "list_dir":
                rc, text = self._exec(f"ls -la {json.dumps(args.get('pfad') or '.')} | head -80")
            elif name == "run":
                rc, text = self._exec(args["befehl"], timeout=125)
                text = f"[exit {rc}]\n" + _kurz(text)
            elif name == "screenshot":
                png = f"/tmp/shot_{int(time.time()*1000)}.png"
                rc, out = self._exec(f"python /werkzeuge/screenshot.py {json.dumps(args['url'])} {int(args.get('warten_ms') or 1500)} {png}", timeout=90)
                b = self.bild_ablegen(png, "screenshot")
                if b:
                    bilder.append(b)
                text = _kurz(out)
            elif name == "playtest":
                e = args["eingaben"].strip()
                if not e.startswith("["):
                    e = open(self._pfad(e), encoding="utf-8").read()
                with open(os.path.join(self.projekt, ".playtest_eingaben.json"), "w", encoding="utf-8") as f:
                    f.write(e)
                rc, out = self._exec("python /werkzeuge/playtest.py /projekt/.playtest_eingaben.json /tmp/pt", timeout=300)
                b = self.bild_ablegen("/tmp/pt/gewinn_ende.png", "playtest")
                if b:
                    bilder.append(b)
                text = _kurz(out)
            elif name == "blender_run":
                rc, out = self._exec(f"bash /werkzeuge/blender_run.sh {json.dumps(args['skript'])}", timeout=320)
                rc2, liste = self._exec("ls -t /projekt/render/*.png 2>/dev/null | head -2")
                for z in liste.split():
                    if z.endswith(".png"):
                        b = self.bild_ablegen(z, "blender")
                        if b:
                            bilder.append(b)
                text = _kurz(out)
            elif name == "docs_search":
                rc, out = self._exec(f"bash /werkzeuge/docs_search.sh {json.dumps(args['begriff'])}", timeout=60)
                text = _kurz(out)
            else:
                text = f"Unbekanntes Werkzeug: {name}"
        except Exception as e:  # noqa: BLE001
            text = f"Werkzeugfehler: {type(e).__name__}: {e}"
        return text, bilder, round(time.monotonic() - t0, 2)


def bild_als_data_url(pfad):
    with open(pfad, "rb") as f:
        return "data:image/png;base64," + base64.b64encode(f.read()).decode()
