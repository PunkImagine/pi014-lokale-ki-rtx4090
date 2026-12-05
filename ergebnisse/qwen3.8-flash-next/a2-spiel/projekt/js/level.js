/* LEVELDATEN – Die Kammern von Lumen
   y zeigt nach unten. Koordinaten in Weltpixeln. */
(function (global) {
  'use strict';

  var SOLIDS = [
    { x: 40, y: 640, w: 620, h: 240, tone: 0 },      // A1 Startboden
    { x: 660, y: 530, w: 320, h: 350, tone: 1 },     // A2 Felsstufe
    { x: 1120, y: 560, w: 360, h: 320, tone: 0 },    // B1
    { x: 1580, y: 500, w: 320, h: 380, tone: 1 },     // B2
    { x: 1960, y: 300, w: 860, h: 60, tone: 2 },     // D1 Schwebesteg
    { x: 2930, y: 420, w: 200, h: 460, tone: 1 },    // L1
    { x: 3380, y: 250, w: 440, h: 630, tone: 3 },    // HL Zielplateau

    { x: 300, y: 760, w: 300, h: 200, tone: 2 },     // N1 Unterwelt
    { x: 640, y: 860, w: 560, h: 140, tone: 2 },     // N2
    { x: 1240, y: 840, w: 380, h: 160, tone: 2 }     // N3
  ];

  var MOVERS = [
    { x: 1600, y: 560, w: 130, h: 26, axis: 'y', amp: 54, period: 2.6, phase: 1.2 },
    { x: 2640, y: 500, w: 150, h: 26, axis: 'y', amp: 34, period: 2.9, phase: 0.4 },
    { x: 3140, y: 330, w: 190, h: 26, axis: 'y', amp: 26, period: 3.2, phase: 1.8 }
  ];

  var SPIKES = [
    { x: 470, y: 640, w: 90, h: 26 },
    { x: 2260, y: 580, w: 100, h: 26 },
    { x: 1820, y: 500, w: 70 }
  ];

  var CRAWLERS = [
    { x1: 1160, x2: 1440, y: 560, speed: 78 },
    { x1: 2000, x2: 2210, y: 580, speed: 96 },
    { x1: 2950, x2: 3100, y: 420, speed: 88 },
    { x1: 3470, x2: 3620, y: 250, speed: 104 }
  ];

  var CRYSTALS = [
    { x: 280, y: 588 },    // A1 laufen
    { x: 820, y: 498 },    // A2 laufen
    { x: 1050, y: 430 },   // Sprung A2 -> B1
    { x: 1560, y: 420 },   // Sprung B1 -> B2
    { x: 1720, y: 468 },   // B2 laufen
    { x: 2350, y: 450 },   // Sprung ueber Stacheln
    { x: 2790, y: 380 },   // Sprung Steg -> L1
    { x: 3030, y: 280 },   // L1 -> M2
    { x: 3560, y: 150 },   // Zielplateau (Bonus)
    { x: 1060, y: 710 },   // N1 Unterwelt
    { x: 1320, y: 790 }    // N3 Unterwelt
  ];

  var CHECKPOINTS = [
    { x: 1250, y: 514, id: 1 },
    { x: 2440, y: 534, id: 2 },
    { x: 3050, y: 374, id: 3 }
  ];

  var GATE = { x: 3650, y: 110, w: 96, h: 140, cy: 180 };

  global.LEVEL = {
    SOLIDS: SOLIDS, MOVERS: MOVERS, SPIKES: SPIKES, CRYSTALS: CRYSTALS,
    CHECKPOINTS: CHECKPOINTS, CRAWLERS: CRAWLERS, GATE: GATE,
    SPAWN: { x: 120, y: 594 },
    WORLD: { w: 3900, h: 1080, deathY: 1000 },
    RULES: {
      lives: 3, neededCrystals: 5,
      hint: 'Sammle 5 von 11 Klangsteinen, erreiche das Tor. Doppelsprung nutzen!'
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
