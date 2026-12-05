"""Projekte aus dem PI-014-Test ansehen.

python starten.py                 kopiert vendor/ in alle Web-Projekte (Website und Spiel)
python starten.py <projektordner> kopiert vendor/ und startet dort einen lokalen Server (http://127.0.0.1:8000)

Die Projekte erwarten three.js, Phaser und die Soundeffekte unter vendor/ im eigenen Ordner,
so wie sie den Modellen im Test zur Verfügung standen. Im Repo liegen sie nur einmal.
"""
import functools, http.server, shutil, sys
from pathlib import Path

HIER = Path(__file__).resolve().parent
VENDOR = HIER / "vendor"


def einrichten(projekt: Path):
    ziel = projekt / "vendor"
    if not ziel.exists():
        shutil.copytree(VENDOR, ziel)
        print("vendor/ kopiert nach", projekt.relative_to(HIER))


def main():
    if len(sys.argv) > 1:
        projekt = (HIER / sys.argv[1]).resolve()
        if not (projekt / "index.html").exists():
            sys.exit(f"Kein index.html in {projekt}")
        einrichten(projekt)
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(projekt))
        print("Läuft auf http://127.0.0.1:8000  (Strg+C beendet)")
        http.server.ThreadingHTTPServer(("127.0.0.1", 8000), handler).serve_forever()
    else:
        for index in sorted(HIER.glob("ergebnisse/*/*/projekt/index.html")):
            einrichten(index.parent)


if __name__ == "__main__":
    main()
