import bpy
# Lichter (Blender 5.2)
from build_helpers import make_light


def bau_lichter(K_L):
    make_light("Sonne", (45.0, -55.0, 35.0), (0.0, 0.0, 0.0), power=28000.0, size=25.0,
               color=(1.0, 0.95, 0.88))
    make_light("Licht_Cockpit", (11.0, 0.0, 0.95), (11.0, 0.0, 0.0), power=450.0, size=1.3,
               color=(1.0, 0.9, 0.85))
    make_light("Licht_Gang_F", (4.0, 0.0, 0.95), (4.0, 0.0, 0.0), power=450.0, size=1.4,
               color=(0.85, 0.95, 1.0))
    make_light("Licht_Gang_H", (-4.0, 0.0, 0.95), (-4.0, 0.0, 0.0), power=450.0, size=1.4,
               color=(0.85, 0.95, 1.0))
    make_light("Licht_Maschine", (-11.5, 0.0, 0.95), (-11.5, 0.0, 0.0), power=550.0,
               size=1.5, color=(1.0, 0.85, 0.75))
    return None
