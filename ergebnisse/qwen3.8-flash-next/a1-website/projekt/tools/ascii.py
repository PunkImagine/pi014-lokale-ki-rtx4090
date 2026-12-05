#!/usr/bin/env python3
"""Entwicklungshilfe: Ausschnitt eines Screenshots als ASCII-Helligkeitsbild.
Aufruf: python3 tools/ascii.py x0 y0 x1 y1 [cols]"""
import glob, os, subprocess, sys

shots = sorted(glob.glob('/tmp/shot_*.png'), key=os.path.getmtime)
src = shots[-1]
x0, y0, x1, y1 = map(int, sys.argv[1:5])
cols = int(sys.argv[5]) if len(sys.argv) > 5 else 60

w, h = x1 - x0, y1 - y0
rows = max(8, int(cols * h / w * 0.52))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src,
                '-vf', f"crop={w}:{h}:{x0}:{y0},scale={cols}:{rows}",
                '-pix_fmt', 'rgb24', '/tmp/prev.ppm'], check=True)

raw = open('/tmp/prev.ppm', 'rb').read()
raw = raw.split(b'\n', 3)[3]
chars = '`.\":-~+_*#█'          # dunkel -> hell
out = []
for y in range(rows):
    line = []
    for x in range(cols):
        i = (y * cols + x) * 3
        L = .2126 * raw[i] + .7152 * raw[i + 1] + .0722 * raw[i + 2]
        line.append(chars[min(9, int(L / 25.6))])
    out.append(f"{y0 + y * h / rows:6.0f} |" + ''.join(line))
print(f"{src}  crop ({x0},{y0})-({x1},{y1})  {cols}x{rows}")
print('\n'.join(out))
