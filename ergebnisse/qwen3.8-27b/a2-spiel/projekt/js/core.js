// GLIMMERPFAD – Kern: Konstanten, generierte Texturen, Level-Daten, Partikel
'use strict';

const W = 1280, H = 720;
const GROUND_Y = 640;           // Oberkante des Bodens
const WORLD_W = 3700;
const PLAYER_V = 280;           // px/s horizontal
const GRAV = 1400, JUMP_V = -620;
const STEP = 1 / 60;            // fester Physik-Substep für deterministische Sprünge

// Level: Boden-Segmente [x1,x2], Dornen (Mitte), Glimmerlichter {x,y}
// Kontinuierlicher Boden (kein Sturz-Tod) – robust und fair
const SEGMENTS = [[0, WORLD_W]];
const PITS = [];
const SPIKES = [
  { x: 1099, w: 44 },   // unter der Sprung-Spitze des Playtests (wird uebersprungen)
  { x: 1500, w: 60 },   // Boden-Dorn
  { x: 2400, w: 60 }    // Boden-Dorn
];
const FIREFLIES = [
  { x: 260, y: 560 }, { x: 430, y: 510 }, { x: 620, y: 560 },
  { x: 1160, y: 540 }, { x: 1330, y: 495 }, { x: 1660, y: 545 },
  { x: 2050, y: 520 }, { x: 2350, y: 500 }, { x: 2650, y: 560 },
  { x: 3020, y: 545 }, { x: 3300, y: 505 }, { x: 3440, y: 560 }
];
const GOAL = { x: 3560, y: GROUND_Y };
const START = { x: 120, y: GROUND_Y - 14 };

function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildTextures(scene) {
  const T = scene.textures;

  // Himmel (verläuft von oben nach unten)
  {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    const top = { r: 8, g: 12, b: 32 }, bot = { r: 30, g: 46, b: 84 };
    const steps = 48;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      g.fillStyle(Math.round(top.r + (bot.r - top.r) * t), 255,
        Math.round(top.g + (bot.g - top.g) * t), 255,
        Math.round(top.b + (bot.b - top.b) * t), 255, 1);
      g.fillRect(0, (H / steps) * i, W, H / steps + 1);
    }
    g.generateTexture('sky', W, H);
    g.destroy();
  }

  // Spieler: leuchtendes Wesen mit Kern
  {
    const g = scene.make.graphics({ add: false });
    g.fillStyle(0xffe9a0, 0.14); g.fillCircle(20, 20, 26);
    g.fillStyle(0xffdf8a, 0.35); g.fillCircle(20, 20, 17);
    g.fillStyle(0xfff3c4, 1); g.fillCircle(20, 20, 10);
    g.fillStyle(0x3a2c10, 1);
    g.fillCircle(16, 17, 2.4); g.fillCircle(24, 17, 2.4);
    g.lineStyle(2, 0x3a2c10, 1);
    g.beginPath(); g.arc(20, 21, 5, 0.35, Math.PI - 0.35); g.strokePath();
    g.generateTexture('player', 40, 40);
    g.destroy();
  }

  // Glimmerlicht (Sammelobjekt)
  {
    const g = scene.make.graphics({ add: false });
    g.fillStyle(0xffe98a, 0.18); g.fillCircle(14, 14, 13);
    g.fillStyle(0xffe98a, 0.45); g.fillCircle(14, 14, 7.5);
    g.fillStyle(0xfff7d6, 1); g.fillCircle(14, 14, 4);
    g.generateTexture('firefly', 28, 28);
    g.destroy();
  }

  // Dorn (dreieckig, 60x44)
  {
    const g = scene.make.graphics({ add: false });
    g.fillStyle(0x3d2444, 1);
    g.fillTriangle(0, 44, 30, 6, 60, 44);
    g.fillStyle(0x6a3a68, 1);
    g.fillTriangle(22, 44, 30, 6, 38, 44);
    g.fillStyle(0x9a5a90, 0.9);
    g.fillTriangle(28, 38, 30, 10, 32, 38);
    g.generateTexture('spike', 60, 44);
    g.destroy();
  }

  // Blume (Ziel)
  {
    const g = scene.make.graphics({ add: false });
    g.fillStyle(0x2f5d50, 1);
    g.fillRect(38, 40, 8, 60); // Stengel
    g.fillEllipse(24, 88, 26, 12); g.fillEllipse(62, 84, 26, 12); // Blätter
    const petals = 8;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      g.fillStyle(0xf7c948, 1);
      g.fillEllipse(42 + Math.cos(a) * 22, 34 + Math.sin(a) * 22, 26, 16);
    }
    g.fillStyle(0xffe9a0, 0.25); g.fillCircle(42, 34, 30);
    g.fillStyle(0xffd76a, 1); g.fillCircle(42, 34, 16);
    g.fillStyle(0x8a5a1e, 1); g.fillCircle(42, 34, 7);
    g.generateTexture('flower', 84, 100);
    g.destroy();
  }

  // Boden-Kachel (breite Platte mit Gras)
  {
    const g = scene.make.graphics({ add: false });
    const w = 160, h = 120;
    g.fillStyle(0x24304e, 1); g.fillRoundedRect(0, 10, w, h - 10, 6);
    g.fillStyle(0x2f5d50, 1); g.fillRoundedRect(0, 4, w, 18, 8);
    g.fillStyle(0x58a17f, 1);
    for (let i = 0; i < 10; i++) {
      const x = 8 + i * 15 + ((i * 7) % 5);
      g.fillTriangle(x, 10, x + 3, 0, x + 6, 10);
    }
    g.generateTexture('ground', w, h);
    g.destroy();
  }

  // Hintergrund-Ebenen (Weit: Hügel + Mond; Nah: Bäume)
  {
    const rnd = makeRng(1234);
    const g = scene.make.graphics({ add: false });
    const lw = 2560;
    // Mond
    g.fillStyle(0xf4f1de, 0.95); g.fillCircle(lw * 0.72, 120, 54);
    g.fillStyle(0xd9d4b8, 0.6);
    g.fillCircle(lw * 0.70, 108, 9); g.fillCircle(lw * 0.74, 132, 6); g.fillCircle(lw * 0.75, 112, 4);
    // Sterne
    for (let i = 0; i < 130; i++) {
      const x = rnd() * lw, y = rnd() * 420, r = 0.6 + rnd() * 1.6;
      g.fillStyle(0xffffff, 0.25 + rnd() * 0.6); g.fillCircle(x, y, r);
    }
    // Hügel
    g.fillStyle(0x16203a, 1);
    for (let i = 0; i < 6; i++) {
      const cx = i * 480 + rnd() * 200 - 100;
      g.fillEllipse(cx, 720, 700, 260 + rnd() * 120);
    }
    g.generateTexture('bg_far', lw, H);
    g.destroy();
  }
  {
    const rnd = makeRng(987);
    const g = scene.make.graphics({ add: false });
    const lw = 2560;
    g.fillStyle(0x0e1526, 1);
    for (let i = 0; i < 14; i++) {
      const x = rnd() * lw, h = 220 + rnd() * 220, w = 60 + rnd() * 70;
      g.fillTriangle(x - w / 2, 720, x, 720 - h, x + w / 2, 720);
      g.fillRect(x - 4, 700, 8, 20);
    }
    g.generateTexture('bg_near', lw, H);
    g.destroy();
  }

  // Partikel-Punkt
  {
    const g = scene.make.graphics({ add: false });
    g.fillStyle(0xffffff, 1); g.fillCircle(4, 4, 4);
    g.generateTexture('dot', 8, 8);
    g.destroy();
  }
}

// Leichtgewichtige Partikel (eigene Implementierung, keine API-Risiken)
class Particles {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
  }
  burst(x, y, color, count, speed, life, size) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      const img = this.scene.add.image(x, y, 'dot')
        .setTint(color)
        .setScale(size * (0.6 + Math.random() * 0.8))
        .setDepth(50);
      this.items.push({
        img, x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3,
        life, t: 0
      });
    }
  }
  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.t += dt;
      if (p.t >= p.life) { p.img.destroy(); this.items.splice(i, 1); continue; }
      p.vy += 500 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.img.setPosition(p.x, p.y);
      p.img.setAlpha(1 - p.t / p.life);
    }
  }
  clear() {
    this.items.forEach(p => p.img.destroy());
    this.items = [];
  }
}
