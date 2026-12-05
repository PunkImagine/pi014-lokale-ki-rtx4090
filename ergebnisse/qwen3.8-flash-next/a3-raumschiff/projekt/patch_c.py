import io

p = "exterior.py"
s = io.open(p, encoding="utf-8").read()
reps = [
 # Tragflaechen tief legen (unter dem Innenraum-Boden)
 ('    plan = [(2.0, 6.5), (14.6, -5.2), (14.6, -10.0), (2.0, -9.2)]\n    for sx, dih in ((1, -7.0), (-1, 7.0)):',
  '    plan = [(2.0, 6.5), (14.6, -5.2), (14.6, -10.0), (2.0, -9.2)]\n    WZ = -2.40\n    for sx, dih in ((1, 0.0), (-1, 0.0)):'),
 ('        add(H.prism("Tragflaeche", pts, -0.30, 0.30, axis="Z",',
  '        add(H.prism("Tragflaeche", pts, WZ - 0.30, WZ + 0.30, axis="Z",'),
 ('        a = Vector((sx * 2.0, 6.5, 0))\n        b = Vector((sx * 14.6, -5.2, 0))',
  '        a = Vector((sx * 2.0, 6.5, WZ))\n        b = Vector((sx * 14.6, -5.2, WZ))'),
 ('        add(H.cyl_between("Anlaufkante", a + Vector((0, 0, 0.16)),\n                          b + Vector((0, 0, 0.16)), 0.32, mat=m["rumpf"],',
  '        add(H.cyl_between("Anlaufkante", a,\n                          b, 0.34, mat=m["rumpf"],'),
 ('            p0 = a.lerp(b, t0) + Vector((0, -2.6, -0.31))\n            p1 = a.lerp(b, t1) + Vector((0, -2.6, -0.31))',
  '            p0 = a.lerp(b, t0) + Vector((0, -2.6, -0.31))\n            p1 = a.lerp(b, t1) + Vector((0, -2.6, -0.31))'),
 ('        add(H.cyl("Fluegelspitze", 0.62, 5.6, loc=(sx * 14.3, -6.4, 0),',
  '        add(H.cyl("Fluegelspitze", 0.62, 5.6, loc=(sx * 14.3, -6.4, WZ),'),
 ('        add(H.torus("Spitzenring", 0.62, 0.12, loc=(sx * 14.3, -9.1, 0),',
  '        add(H.torus("Spitzenring", 0.62, 0.12, loc=(sx * 14.3, -9.1, WZ),'),
 ('        add(H.sphere("Nav_Licht", 0.2, loc=(sx * 14.3, -9.35, 0), u=10, v=8,',
  '        add(H.sphere("Nav_Licht", 0.2, loc=(sx * 14.3, -9.35, WZ), u=10, v=8,'),
 ('        add(H.sphere("Wurzelverkleidung", 1.5, loc=(sx * 3.1, -1.5, 0.0),\n                     u=18, v=12, mat=m["rumpf"],\n                     scale=(0.9, 2.6, 1.15)))',
  '        add(H.sphere("Wurzelverkleidung", 1.0, loc=(sx * 4.6, -1.5, -2.85),\n                     u=18, v=12, mat=m["rumpf"],\n                     scale=(0.9, 2.8, 1.0)))'),
 ('        add(H.box("Pylon", (2.6, 3.0, 0.9), loc=(sx * 4.2, -1.6, -1.2),',
  '        add(H.box("Pylon", (2.6, 3.0, 1.2), loc=(sx * 4.2, -1.6, -2.55),'),
 # Canards vor das vordere Schott legen
 ('        add(H.prism("Canard", [(2.2, 24.0), (6.6, 20.2), (6.6, 18.4),\n                              (2.2, 21.0)], -0.16, 0.16, axis="Z",',
  '        add(H.prism("Canard", [(1.7, 24.6), (6.2, 21.2), (6.2, 19.9),\n                              (1.7, 23.3)], -0.16, 0.16, axis="Z",'),
 # Rueckgrat hoeher als die Innenraumdecke
 ('                loc=(0, 0, 2.45), mat=m["rumpf_dunkel"], coll="Aussen"))',
  '                loc=(0, 0, 2.72), mat=m["rumpf_dunkel"], coll="Aussen"))'),
]
for old, new in reps:
    if old not in s:
        print("NOT FOUND:", old[:60].replace("\n", "\\n"))
    s = s.replace(old, new, 1)
io.open(p, "w", encoding="utf-8").write(s)
print("ext1 ok", "WZ = -2.40" in s)
