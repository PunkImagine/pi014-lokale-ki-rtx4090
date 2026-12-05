import io

p = "exterior.py"
s = io.open(p, encoding="utf-8").read()
reps = [
 # Bruecke ueber die Innenraumdecke setzen
 ('    add(H.prism("Bruecke", [(7.0, 2.30), (18.6, 2.30), (16.7, 5.05),\n                            (8.7, 5.05)], -2.35, 2.35, axis="X",',
  '    add(H.prism("Bruecke", [(7.0, 2.78), (18.6, 2.78), (16.7, 5.35),\n                            (8.7, 5.35)], -2.35, 2.35, axis="X",'),
 ('    slant = math.radians(124.0)', '    slant = math.radians(126.0)'),
 ('                  loc=(x, 17.55, 3.72), rot=(slant, 0, 0), mat=m["glas"],',
  '                  loc=(x, 17.50, 4.07), rot=(slant, 0, 0), mat=m["glas"],'),
 ('        add(H.box("Steg", (0.10, 3.05, 0.16), loc=(x, 17.42, 3.72),',
  '        add(H.box("Steg", (0.10, 3.05, 0.16), loc=(x, 17.37, 4.07),'),
 ('        add(H.box(" Seitenfenster", (0.07, 3.4, 0.9), loc=(sx * 2.42, 14.6, 3.9),',
  '        add(H.box("Seitenfenster", (0.07, 3.4, 0.9), loc=(sx * 2.42, 14.6, 4.2),'),
 ('    add(H.box("Brueckendach", (4.4, 11.0, 0.38), loc=(0, 12.9, 5.2),',
  '    add(H.box("Brueckendach", (4.4, 11.0, 0.38), loc=(0, 12.9, 5.52),'),
 ('    add(H.cyl("Mast", 0.11, 4.2, loc=(0, 11.2, 7.4), seg=10,',
  '    add(H.cyl("Mast", 0.11, 4.2, loc=(0, 11.2, 7.7), seg=10,'),
 ('    add(H.sphere("Schuessel", 1.0, loc=(0, 11.2, 9.4), u=20, v=10,',
  '    add(H.sphere("Schuessel", 1.0, loc=(0, 11.2, 9.7), u=20, v=10,'),
 ('    add(H.cyl("Mastspitze", 0.06, 2.4, loc=(0, 11.2, 10.6), seg=8,',
  '    add(H.cyl("Mastspitze", 0.06, 2.4, loc=(0, 11.2, 10.9), seg=8,'),
 ('    add(H.sphere("Nav_Licht", 0.16, loc=(0, 11.2, 11.9), u=10, v=8,',
  '    add(H.sphere("Nav_Licht", 0.16, loc=(0, 11.2, 12.2), u=10, v=8,'),
 ('    add(H.box("Sensorbalken", (7.2, 0.30, 0.30), loc=(0, 13.6, 5.6),',
  '    add(H.box("Sensorbalken", (7.2, 0.30, 0.30), loc=(0, 13.6, 5.9),'),
 # Seitentriebwerke hinter das achtere Schott (y < -20) legen
 ('        add(H.cyl("Trieb_Seite", 1.28, 12.5, loc=(x, -26.0, z),',
  '        add(H.cyl("Trieb_Seite", 1.28, 11.6, loc=(x, -26.45, z),'),
 ('        add(H.cone("Trieb_Seite_Kappe", 1.28, 0.55, 2.6,\n                   loc=(x, -19.6, z), rot=(math.radians(90), 0, 0), seg=26,\n                   mat=m["rumpf_dunkel"], coll="Aussen"))',
  '        add(H.cyl("Trieb_Seite_Ring", 1.33, 0.30,\n                   loc=(x, -20.9, z), rot=(math.radians(90), 0, 0), seg=26,\n                   mat=m["metall_meta"], coll="Aussen"))'),
 ('        add(H.box("Verbindung", (1.6, 5.2, 1.5), loc=(s * 3.4, -21.0, z),',
  '        add(H.box("Verbindung", (1.6, 3.6, 1.5), loc=(s * 3.4, -22.6, z),'),
 # Fracht unter die Tragflaechen
 ('''    # Frachtpaletten am Bauch
    for i, y in enumerate((-4.0, -9.5, -15.0)):
        add(H.box("Frachtbox", (3.0, 4.2, 1.5), loc=(0, y, -3.75),
                  mat=m["panzer"], coll="Aussen"))
        add(H.box("Frachtband", (3.06, 0.55, 1.56), loc=(0, y + 1.3, -3.75),
                  mat=m["akzent"], coll="Aussen"))
        add(H.box("Frachtband", (3.06, 0.55, 1.56), loc=(0, y - 1.3, -3.75),
                  mat=m["akzent"], coll="Aussen"))
        for s in (1, -1):
            add(H.box("Spanngurt", (0.24, 0.5, 2.2), loc=(s * 1.2, y, -3.4),
                      mat=m["metall_dunkel"], coll="Aussen"))''',
  '''    # Frachtpaletten unter den Tragflaechen
    for sgn in (1, -1):
        for y in (-5.5, -10.5):
            x = sgn * 3.5
            add(H.box("Frachtbox", (2.4, 4.2, 1.5), loc=(x, y, -3.35),
                      mat=m["panzer"], coll="Aussen"))
            add(H.box("Frachtband", (2.46, 0.55, 1.56), loc=(x, y + 1.3, -3.35),
                      mat=m["akzent"], coll="Aussen"))
            add(H.box("Frachtband", (2.46, 0.55, 1.56), loc=(x, y - 1.3, -3.35),
                      mat=m["akzent"], coll="Aussen"))
            add(H.box("Spanngurt", (0.26, 0.5, 1.4), loc=(x, y, -2.45),
                      mat=m["metall_dunkel"], coll="Aussen"))'''),
]
for old, new in reps:
    if old not in s:
        print("NOT FOUND:", old[:60].replace("\n", "\\n"))
    s = s.replace(old, new, 1)
io.open(p, "w", encoding="utf-8").write(s)
print("ext2 ok", "Trieb_Seite_Ring" in s, "Seitenfenster" in s)
