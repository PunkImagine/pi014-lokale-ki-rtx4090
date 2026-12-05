#!/usr/bin/env python3
"""Entwicklungshilfe: neuesten Screenshot als ASCII-Preview ausgeben.
Aufruf: python3 tools/inspect.py [x0 y0 x1 y1 cols]"""
import glob, os, subprocess, sys

shots = sorted(glob.glob('/tmp/shot_*.png'), key=os.path.getmtime)
if not shots:
    print('kein screenshot gefunden'); sys.exit(1)
src = shots[-1]

x0, y0, x1, y1, cols = 0, 0, 1920, 1080, 100
if len(sys.argv) == 6:
    x0, y0, x1, y1, cols = map(int, sys.argv[1:6])

w, h = x1 - x0, y1 - y0
CW = cols
rows = max(8, int(CW * h / w * 0.5))          # Aspectkorrektur fuer Terminalzeichen
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src,
                '-vf', f"crop={w}:{h}:{x0}:{y0},scale={CW}:{rows}",
                '-pix_fmt', 'rgb24', '/tmp/prev.ppm'], check=True)

data = open('/tmp/prev.ppm', 'rb').read()
p = data.split(b'\n', 3)
raw = p[3]
chars = ' .:-=+*#%@'
out = []
for y in range(rows):
    row = []
    for x in range(CW):
        i = (y * CW + x) * 3
        r, g, b = raw[i], raw[i + 1], raw[i + 2]
        lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
        row.append(chars[min(9, int(lum / 25.6))])
    out.append(''.join(row))
print('bild:', src, f'crop=({x0},{y0})-({x1},{y1})')
print('\n'.join(out))
