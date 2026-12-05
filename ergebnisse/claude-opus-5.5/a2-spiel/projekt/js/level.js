// Laternenlauf – Levelaufbau (ein Level, handgebaut aus Abschnitten)
(function (root) {
  'use strict';

  function build() {
    const W = 291, H = 18, T = 40;
    const grid = [];
    for (let r = 0; r < H; r++) grid.push(new Array(W).fill(0));
    const coins = [], enemies = [], plats = [], checkpoints = [];

    const set = (c, r, v) => { if (c >= 0 && c < W && r >= 0 && r < H) grid[r][c] = v; };
    // Dach/Boden: Spalten c0..c1 (inklusive), Höhe h Kacheln vom unteren Rand
    const ground = (c0, c1, h) => { for (let c = c0; c <= c1; c++) for (let r = H - h; r < H; r++) set(c, r, 1); };
    // Einweg-Brett: Oberkante in Zeile H-h
    const plank = (c0, c1, h) => { for (let c = c0; c <= c1; c++) set(c, H - h, 3); };
    // Eisenspitzen auf einer Fläche der Höhe h
    const spikes = (c0, c1, h) => { for (let c = c0; c <= c1; c++) set(c, H - h - 1, 2); };
    const coin = (c, r) => coins.push({ x: c * T + 20, y: r * T + 20 });
    const coinRow = (c0, c1, r) => { for (let c = c0; c <= c1; c++) coin(c, r); };
    const walker = (c, h) => enemies.push({ type: 'w', x: c * T + 4, y: (H - h) * T - 28, w: 32, h: 28, vx: -70 });
    const flyer = (c, r, amp, per, ph) => enemies.push({ type: 'f', bx: c * T + 3, by: r * T + 7, x: c * T + 3, y: r * T + 7, w: 34, h: 26, amp, per, ph });
    // Bewegliches Brett: Grundposition (bx,by), Ausschlag ax/ay, Periode per (s)
    const plat = (bx, by, w, ax, ay, per, ph) => plats.push({ bx, by, w, h: 16, ax, ay, per, ph });
    const checkpoint = (c, h) => checkpoints.push({ x: c * T, y: (H - h) * T });

    // A – Start
    ground(0, 21, 3);
    coinRow(8, 12, 14);
    ground(14, 17, 4);
    coinRow(14, 17, 13);
    // B – erste Lücke
    coin(22, 12); coin(23, 11); coin(24, 12);
    // C – erster Rußling, Schornstein
    ground(25, 40, 3);
    walker(31, 3);
    ground(36, 37, 5);
    coinRow(36, 37, 12);
    // D – Lücke
    coin(41, 12); coin(42, 11); coin(43, 12);
    // E – Spitzen, Stufe, Kontrollpunkt
    ground(44, 49, 3);
    spikes(47, 48, 3);
    coin(47, 11); coin(48, 11);
    ground(50, 55, 5);
    coinRow(51, 54, 12);
    checkpoint(53, 5);
    ground(56, 60, 3);
    walker(59, 3);
    // F – Hängebrett über dem Abgrund
    plat(2520, 580, 120, 80, 0, 3.2, 0);
    coinRow(62, 66, 13);
    // G – lange Dachreihe, Balkon, Motte
    ground(68, 90, 3);
    walker(74, 3);
    plank(76, 80, 6);
    coinRow(76, 80, 11);
    walker(85, 3);
    flyer(88, 12, 62, 2.2, 0);
    // H – Lücke, erhöhtes Dach
    coin(91, 12); coin(92, 11); coin(93, 12);
    ground(94, 100, 4);
    coinRow(95, 99, 13);
    // I – Spitzenfeld mit Brettern
    ground(101, 110, 2);
    spikes(104, 107, 2);
    plank(103, 108, 5);
    coinRow(103, 108, 12);
    // J – Treppe nach oben
    ground(111, 114, 4);
    coinRow(112, 113, 13);
    ground(115, 118, 6);
    coinRow(116, 117, 11);
    ground(119, 128, 8);
    checkpoint(121, 8);
    walker(126, 8);
    // K – Lücke mit Motte, Dach
    coin(129, 8); coin(130, 7); coin(131, 8);
    flyer(130, 8, 60, 2.0, 1.5);
    ground(132, 140, 7);
    coinRow(133, 139, 10);
    // L – Lastenaufzug zur hohen Mauer
    ground(141, 146, 3);
    plat(5720, 485, 80, 0, 107, 3.0, 0);
    coin(143, 13); coin(144, 10); coin(144, 7);
    ground(147, 160, 8);
    coinRow(149, 152, 9);
    walker(156, 8);
    // M – Pfeiler über Abgründen
    ground(163, 164, 6);
    coinRow(163, 164, 11);
    ground(167, 168, 5);
    coinRow(167, 168, 12);
    // Q - Hof mit Trittbrett und Haengebrett
    ground(171, 176, 3);
    checkpoint(173, 3);
    plank(179, 180, 4);
    coinRow(179, 180, 13);
    plat(7280, 540, 120, 40, 0, 2.6, 1.0);
    coinRow(182, 185, 12);
    ground(188, 196, 4);
    coinRow(189, 195, 13);
    // R - Spitzendach mit Balkon
    ground(197, 215, 3);
    spikes(200, 201, 3);
    coin(200, 11); coin(201, 11);
    plank(203, 207, 6);
    coinRow(203, 207, 11);
    walker(206, 3);
    spikes(210, 210, 3);
    walker(213, 3);
    flyer(215, 12, 60, 2.3, 2.0);
    // S - Schornsteintreppe ueber Abgruenden
    ground(216, 217, 5);
    coinRow(216, 217, 12);
    ground(220, 221, 7);
    coinRow(220, 221, 10);
    ground(224, 236, 9);
    coinRow(226, 235, 8);
    walker(231, 9);
    ground(237, 246, 3);
    coinRow(239, 245, 14);
    const o = 76;
    // N - Schlussgerade
    ground(171 + o, 190 + o, 3);
    checkpoint(173 + o, 3);
    flyer(177 + o, 12, 62, 2.4, 0.8);
    walker(181 + o, 3);
    spikes(184 + o, 185 + o, 3);
    coin(184 + o, 11); coin(185 + o, 11);
    walker(188 + o, 3);
    // O - Trittbrett in der Luecke
    plank(192 + o, 193 + o, 4);
    coin(192 + o, 12); coin(193 + o, 12);
    // P - Glockenturm
    ground(195 + o, 214 + o, 3);
    coinRow(196 + o, 203 + o, 14);
    ground(212 + o, 214 + o, 18);

    const groundY = (H - 3) * T;
    return {
      W, H, T, grid, coins, enemies, plats, checkpoints,
      spawn: { x: 3 * T + 7, y: groundY - 34 },
      tower: { x: (204 + o) * T, w: 7 * T, base: groundY },
      goal: { x: (206 + o) * T + 10, y: groundY - 110, w: 3 * T - 20, h: 110 }
    };
  }

  const api = { build };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LaternLevel = api;
})(this);
