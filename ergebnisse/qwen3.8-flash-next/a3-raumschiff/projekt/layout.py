"""Massstabskonstante der MERIDIAN KV-9 (Meter).

Achsen: +Y = Bug, +Z = oben, +X = Steuerbord.
Der Druckkoerper ist eine Rotationsflaeche (Ellipsquerschnitt) laengs Y,
darin liegt eine durchgehende Innenraumroehre: Cockpit - Gang - Maschinenraum.
"""

# --- Aussenhuellenprofil: (y, radius), Querschnitt elliptisch skaliert -----
HULL_PROFILE = [
    (30.0, 0.0), (27.0, 1.7), (23.5, 3.0), (19.5, 4.05), (14.0, 4.70),
    (4.0, 5.00), (-8.0, 5.00), (-18.0, 4.60), (-26.0, 3.90),
    (-31.0, 2.80), (-33.0, 1.50),
]
HULL_SX = 0.86      # Breite des Querschnitts
HULL_SZ = 0.78      # Hoehe des Querschnitts

# --- Innenraum -------------------------------------------------------------
FLOOR = -1.90
CEIL = 2.50
H = CEIL - FLOOR           # 4.40 m Nutzhohe
WALL_T = 0.22              # Innenwandstaerke

# (Name, y_vorn, y_hinten, halbe_breite)
SECTIONS = [
    ("cockpit", 5.8, 19.5, 3.20),
    ("gang", 4.0, -8.0, 3.35),
    ("technik", -8.0, -20.0, 3.30),
]

# Tueren: (Name, y, x_Mitte, Durchgangshoehe, Durchgangsbreite)
DOORS = [
    ("cockpit_gang", 4.90, 0.0, 1.60, 2.80),
    ("gang_technik", -8.00, 0.0, 1.80, 2.90),
]

# Fahrtkamera: (t, Ort, Blickpunkt, Blende)
FAHRT = [
    (0.000, (0.00, 18.20, -0.15), (0.00, 8.00, -0.55), 29.0),
    (0.110, (0.55, 13.60, -0.05), (-1.20, 7.00, -1.05), 28.0),
    (0.230, (-0.35, 8.40, -0.10), (1.20, 4.00, 0.30), 30.0),
    (0.350, (0.00, 4.40, -0.20), (0.00, -2.00, -0.20), 31.0),
    (0.470, (0.85, -1.40, -0.05), (-1.80, -6.00, 0.60), 29.0),
    (0.580, (-0.55, -6.90, -0.10), (0.00, -11.00, -0.60), 32.0),
    (0.700, (-1.30, -11.60, 0.15), (2.40, -15.00, 0.90), 29.0),
    (0.830, (1.60, -13.60, 0.35), (-2.40, -17.50, 0.55), 28.0),
    (1.000, (-0.20, -16.20, -0.05), (0.00, -19.60, -0.70), 29.0),
]
