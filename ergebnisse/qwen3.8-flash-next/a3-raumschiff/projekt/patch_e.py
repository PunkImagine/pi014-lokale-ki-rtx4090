import io

p = "exterior.py"
s = io.open(p, encoding="utf-8").read()
reps = [
 # Rumpfquerschnitt um 35% verzoegert, damit der Innenraum Platz hat
 ('                for x, z in zip(xs, [p0.z, p1.z, p2.z, p3.z, p4.z])])',
  '                for x, z in zip(xs, [p0.z, p1.z, p2.z, p3.z, p4.z])]\n'
  '        pts = [Vector((v.x * 1.35, v.y, v.z * 1.35)) for v in pts]\n'
  '        pts = [Vector((max(v.x, 0.02), v.y, v.z)) for v in pts]'),
 # Heckflosse an die neue Rumpfgroesse anpassen
 ('''    add(H.prism("Heckflosse", [(-25.8, prof[(-25.8, -25.8)][1].z),
                              (-12.0, 3.60), (-2.0, 3.60),
                              (2.0, 2.60), (2.0, -1.60),
                              (-10.0, -2.40), (-25.8, prof[(-25.8, -25.8)][0].z)],
               -0.42, 0.42, axis="X", mat=m["rumpf"], coll="Aussen", smooth=True))''',
  '''    add(H.prism("Heckflosse", [(-25.8, -4.28), (-10.0, -2.40), (2.0, -1.60),
                              (2.0, 2.60), (-2.0, 3.60), (-12.0, 3.90),
                              (-25.8, 4.28)],
               -0.42, 0.42, axis="X", mat=m["rumpf"], coll="Aussen", smooth=True))'''),
 # Seitentriebwerke naeher an den Rumpf
 ('        x = s * 7.05\n        z = 0.10 if s > 0 else -1.50',
  '        x = s * 6.40\n        z = 0.30 if s > 0 else -1.60'),
 ('        add(H.box("Verbindung", (1.6, 3.6, 1.5), loc=(s * 3.4, -22.6, z),',
  '        add(H.box("Verbindung", (3.2, 3.6, 1.9), loc=(s * 3.9, -23.2, z),'),
]
for old, new in reps:
    if old not in s:
        print("NOT FOUND:", old[:60].replace("\n", "\\n"))
    s = s.replace(old, new, 1)
io.open(p, "w", encoding="utf-8").read() if False else io.open(p, "w", encoding="utf-8").write(s)
print("ext3 ok", "v.x * 1.35" in s, "Heckflosse\", [(-25.8, -4.28)" in s)

L = "layout.py"
t = io.open(L, encoding="utf-8").read()
t = t.replace('("cockpit", 5.8, 19.5, 4.60)', '("cockpit", 5.8, 19.5, 3.60)')
t = t.replace('("gang", 4.0, -8.0, 5.00)', '("gang", 4.0, -8.0, 3.40)')
t = t.replace('("technik", -8.0, -20.0, 5.00)', '("technik", -8.0, -20.0, 3.30)')
t = t.replace('("cockpit_gang", 4.90, 0.0, 1.50, 3.20)', '("cockpit_gang", 4.90, 0.0, 1.60, 2.80)')
t = t.replace('("gang_technik", -8.00, 0.0, 1.70, 3.40)', '("gang_technik", -8.00, 0.0, 1.80, 2.80)')
io.open(L, "w", encoding="utf-8").write(t)
print("layout ok", "3.60)" in t)

I = "interior.py"
u = io.open(I, encoding="utf-8").read()
u = u.replace('loc=(sx * 4.12, fy + 0.22, 2.70), rot=(0, 0, math.radians(-9.5 * sx)),',
              'loc=(sx * 3.30, fy + 0.10, 2.30), rot=(0, 0, math.radians(-7.0 * sx)),')
u = u.replace('mat=m["fenster_licht"], coll="Inneneinr",\n                         scale=(1.0, 1.0, 1.5))',
              'mat=m["fenster_licht"], coll="Inneneinr",\n                         scale=(1.0, 1.0, 1.25))')
io.open(I, "w", encoding="utf-8").write(u)
print("int ok", "3.30" in u)
