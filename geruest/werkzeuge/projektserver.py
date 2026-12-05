"""Liefert /projekt ueber http://127.0.0.1:8765 aus (nur im Container, kein Netz nach aussen).
Noetig, weil Chromium ES-Module von file:// blockiert."""
import socket
import subprocess
import time

PORT = 8765
BASIS_URL = f"http://127.0.0.1:{PORT}/"


def laeuft():
    with socket.socket() as s:
        s.settimeout(0.3)
        return s.connect_ex(("127.0.0.1", PORT)) == 0


def sicherstellen():
    if not laeuft():
        subprocess.Popen(["python", "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", "/projekt"],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        for _ in range(50):
            if laeuft():
                break
            time.sleep(0.1)
    return BASIS_URL


def url_fuer(ziel):
    """index.html, /index.html, file:///projekt/x -> http-URL; http(s)-URLs bleiben."""
    if ziel.startswith(("http://", "https://")):
        return ziel
    if ziel.startswith("file:///projekt/"):
        ziel = ziel[len("file:///projekt/"):]
    return sicherstellen() + ziel.lstrip("/")
