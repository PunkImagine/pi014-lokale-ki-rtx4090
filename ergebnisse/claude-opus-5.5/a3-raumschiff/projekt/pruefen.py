# pruefen.py - baut die Szene (build.py) und rendert danach die Vorschau (vorschau.py)
import os

BASE = "/projekt" if os.path.isdir("/projekt") else os.path.dirname(os.path.abspath(__file__))
for skript in ("build.py", "vorschau.py"):
    pfad = os.path.join(BASE, skript)
    with open(pfad, encoding="utf-8") as fh:
        code = compile(fh.read(), pfad, "exec")
    exec(code, {"__name__": "__main__", "__file__": pfad})
