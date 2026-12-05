"""Wandelt die Blender-API-Doku (HTML) in Textdateien fuer docs_search um.
Aufruf: python html_zu_text.py <html-ordner> <ziel-ordner>"""
import os
import re
import sys
from html.parser import HTMLParser


class Text(HTMLParser):
    SKIP = {"script", "style", "nav", "footer", "header"}

    def __init__(self):
        super().__init__()
        self.teile, self.tiefe = [], 0

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.tiefe += 1
        elif tag in ("p", "div", "dt", "dd", "li", "pre", "h1", "h2", "h3", "tr", "br"):
            self.teile.append("\n")

    def handle_endtag(self, tag):
        if tag in self.SKIP and self.tiefe:
            self.tiefe -= 1

    def handle_data(self, d):
        if not self.tiefe:
            self.teile.append(d)


quelle, ziel = sys.argv[1], sys.argv[2]
n = 0
for wurzel, _, dateien in os.walk(quelle):
    for d in dateien:
        if not d.endswith(".html") or d in ("genindex.html", "search.html", "py-modindex.html"):
            continue
        p = Text()
        p.feed(open(os.path.join(wurzel, d), encoding="utf-8", errors="replace").read())
        t = re.sub(r"\n\s*\n+", "\n\n", "".join(p.teile)).strip()
        if len(t) < 40:
            continue
        with open(os.path.join(ziel, d[:-5] + ".txt"), "w", encoding="utf-8") as f:
            f.write(t)
        n += 1
print(n, "Seiten")
