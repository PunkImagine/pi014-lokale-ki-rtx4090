import io

# ---------------- interior.py ----------------
p = "interior.py"
s = io.open(p, encoding="utf-8").read()
reps = [
 ('out += space_window("Fenster_front", 0.0, 19.36, 0.75, 6.2, 1.75, m,\n                        rotz=math.radians(90))',
  'out += space_window("Fenster_front", 0.0, 19.36, 1.05, 6.2, 1.70, m,\n                        rotz=0.0)'),
 ('out += space_window("Fenster_seit", s * 4.55, 14.0, 0.85, 3.4, 1.5, m,\n                            rotz=0.0)',
  'out += space_window("Fenster_seit", s * 4.55, 14.0, 0.85, 3.4, 1.5, m,\n                            rotz=math.radians(90))'),
 ('out += space_window("Fenster_seit", s * 4.55, 9.2, 0.85, 3.0, 1.5, m,\n                            rotz=0.0)',
  'out += space_window("Fenster_seit", s * 4.55, 9.2, 0.85, 3.0, 1.5, m,\n                            rotz=math.radians(90))'),
 ('    for (nm, y0, y1, hw) in L.SECTIONS:\n        out += room_shell(nm, y1, y0, hw, m["innen_wand"], m["boden"],\n                          m["innen_wand_dunkel"])',
  '    fenster_cockpit = [(12.3, 15.7, 0.05, 1.65), (7.7, 10.7, 0.05, 1.65)]\n    for (nm, y0, y1, hw) in L.SECTIONS:\n        out += room_shell(nm, y1, y0, hw, m["innen_wand"], m["boden"],\n                          m["innen_wand_dunkel"],\n                          holes_side=fenster_cockpit if nm == "cockpit" else None)'),
 ('    out += end_wall("technik_hinten", -20.0, 5.00, m["innen_wand"],\n                    holes=[(-2.4, 2.4, -0.6, 1.6)])',
  '    out += end_wall("technik_hinten", -20.0, 5.00, m["innen_wand"])\n    out.append(wall_grid("Boden_tuer", "Z", F, -5.0, 5.0, 4.0, 5.8, [],\n                         m["boden"], 0.14))\n    out.append(wall_grid("Decke_tuer", "Z", C, -5.0, 5.0, 4.0, 5.8, [],\n                         m["innen_wand_dunkel"], 0.14))'),
 ('    out.append(H.cyl("Cockpit_Tuer", 0.0, 0.0, loc=(0, 0, 0), seg=6,\n                     mat=m["metall_dunkel"], coll="Inneneinr", scale=(0, 0, 0)))\n', ''),
]
for old, new in reps:
    if old not in s:
        print("NOT FOUND:", old[:70].replace("\n", "\\n"))
    s = s.replace(old, new, 1)
io.open(p, "w", encoding="utf-8").write(s)
print("interior ok", "fenster_cockpit" in s, "Boden_tuer" in s)
