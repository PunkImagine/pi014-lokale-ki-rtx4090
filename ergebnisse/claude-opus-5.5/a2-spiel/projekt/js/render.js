// Laternenlauf – Darstellung: Hintergrund, Kacheln, Figuren, Partikel, HUD, Bildschirme
(function (root) {
  'use strict';
  const Sim = root.LaternSim, L = Sim.L, T = L.T;
  const VW = 1280, VH = 720;
  const LW = L.W * T;
  const FONT = '"Trebuchet MS", "Segoe UI", "DejaVu Sans", sans-serif';
  const ARL = String.fromCharCode(8592), ARR = String.fromCharCode(8594), ARU = String.fromCharCode(8593);
  let ctx, lvl, far, mid, vign, skyC, startC = null, endC = null, endKey = '';
  let cam = 0, shake = 0, flash = 0, flashCol = '255,70,70', time = 0, squash = 0, fwT = 0;
  const parts = [], texts = [], stars = [];

  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function hash(c, r) { let h = (c * 374761393 + r * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return h / 4294967296; }
  function tile(c, r) { if (c < 0 || c >= L.W) return 1; if (r < 0 || r >= L.H) return 0; return L.grid[r][c]; }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const glowCache = {};
  function glow(g, x, y, r, col, a) {
    let s = glowCache[col];
    if (!s) {
      s = mk(128, 128); const h = s.getContext('2d');
      const gr = h.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(' + col + ',1)'); gr.addColorStop(1, 'rgba(' + col + ',0)');
      h.fillStyle = gr; h.fillRect(0, 0, 128, 128); glowCache[col] = s;
    }
    const ga = g.globalAlpha; g.globalAlpha = ga * Math.min(1, a);
    g.drawImage(s, x - r, y - r, r * 2, r * 2);
    g.globalAlpha = ga;
  }

  // ---------- Vorab gezeichnete Ebenen
  function buildSkyline(factor, seed, base, var_, col, winCol, lights) {
    const w = Math.ceil(VW + (LW - VW) * factor) + 40;
    const c = mk(w, VH), g = c.getContext('2d');
    const R = rng(seed);
    let x = -20; const peaks = [];
    while (x < w) {
      const bw = 70 + R() * 110, top = base - R() * var_;
      g.fillStyle = col;
      g.fillRect(x, top, bw, VH - top);
      if (R() < 0.55) { g.beginPath(); g.moveTo(x - 6, top); g.lineTo(x + bw / 2, top - 26 - R() * 30); g.lineTo(x + bw + 6, top); g.fill(); peaks.push([x + bw / 2, top - 30]); }
      else peaks.push([x + bw / 2, top]);
      if (R() < 0.5) g.fillRect(x + bw * 0.7, top - 34, 14, 40);
      for (let wy = top + 18; wy < VH - 20; wy += 34) for (let wx = x + 12; wx < x + bw - 18; wx += 26) {
        if (R() < 0.28) { g.fillStyle = winCol; g.fillRect(wx, wy, 10, 14); }
      }
      g.fillStyle = col;
      x += bw + R() * 16;
    }
    if (lights) {
      const cols = ['#ff7a59', '#ffd36b', '#7fd6c2', '#e86fa8'];
      for (let i = 0; i + 1 < peaks.length; i += 2) {
        const [x1, y1] = peaks[i], [x2, y2] = peaks[i + 1];
        const sag = 30 + R() * 30, mx = (x1 + x2) / 2, my = Math.max(y1, y2) + sag;
        g.strokeStyle = 'rgba(20,16,40,0.9)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2); g.stroke();
        for (let k = 1; k < 8; k++) {
          const t = k / 8;
          const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
          const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
          g.fillStyle = cols[(i + k) % 4];
          g.globalAlpha = 0.35; g.beginPath(); g.arc(px, py + 5, 9, 0, 7); g.fill();
          g.globalAlpha = 1; rr(g, px - 4, py, 8, 10, 3); g.fill();
        }
      }
    }
    return c;
  }

  function buildLevel() {
    const c = mk(LW, VH), g = c.getContext('2d');
    for (let r = 0; r < L.H; r++) for (let cc = 0; cc < L.W; cc++) {
      const t = L.grid[r][cc], x = cc * T, y = r * T;
      if (t === 1) {
        const cap = tile(cc, r - 1) !== 1;
        g.fillStyle = '#35284d'; g.fillRect(x, y, T, T);
        g.fillStyle = '#2b2040';
        for (let by = 0; by < T; by += 10) { g.fillRect(x, y + by, T, 1.5); const off = ((by / 10) % 2) * 20; g.fillRect(x + off + 10, y + by, 1.5, 10); }
        if (!cap && r < L.H - 1 && hash(cc, r) < 0.13) {
          const lit = hash(r, cc) < 0.6;
          if (lit) glow(g, x + 20, y + 20, 34, '255,190,90', 0.25);
          g.fillStyle = '#1a1428'; g.fillRect(x + 11, y + 8, 18, 24);
          g.fillStyle = lit ? '#ffcb6b' : '#3b3358'; g.fillRect(x + 13, y + 10, 14, 20);
          g.fillStyle = '#1a1428'; g.fillRect(x + 19, y + 10, 2, 20); g.fillRect(x + 13, y + 19, 14, 2);
        }
        if (tile(cc - 1, r) !== 1) { g.fillStyle = '#1b152b'; g.fillRect(x, y, 4, T); }
        if (tile(cc + 1, r) !== 1) { g.fillStyle = '#1b152b'; g.fillRect(x + T - 4, y, 4, T); }
        if (cap) {
          const ol = tile(cc - 1, r) !== 1 ? 5 : 0, or = tile(cc + 1, r) !== 1 ? 5 : 0;
          g.fillStyle = '#7d3140'; g.fillRect(x - ol, y, T + ol + or, 18);
          g.fillStyle = '#9c4150';
          for (let sx = 0; sx < T; sx += 10) { g.beginPath(); g.arc(x + sx + 5, y + 8, 5, 0, Math.PI); g.fill(); }
          g.fillStyle = '#6a2735';
          for (let sx = 0; sx < T; sx += 10) { g.beginPath(); g.arc(x + sx + 5, y + 15, 5, 0, Math.PI); g.fill(); }
          g.fillStyle = '#d8695e'; g.fillRect(x - ol, y, T + ol + or, 4);
          g.fillStyle = '#4a1d2b'; g.fillRect(x - ol, y + 18, T + ol + or, 3);
        }
      } else if (t === 3) {
        g.fillStyle = '#5a3a2c';
        g.beginPath(); g.moveTo(x + 6, y + 12); g.lineTo(x + 14, y + 12); g.lineTo(x + 8, y + 30); g.closePath(); g.fill();
        g.fillStyle = '#8b5a3c'; g.fillRect(x, y, T, 12);
        g.fillStyle = '#b07a4f'; g.fillRect(x, y, T, 3);
        g.fillStyle = '#5a3a2c'; g.fillRect(x + T - 2, y + 3, 2, 9); g.fillRect(x, y + 10, T, 2);
      } else if (t === 2) {
        for (let k = 0; k < 3; k++) {
          const bx = x + 2 + k * 12;
          g.fillStyle = '#c9cbe0'; g.strokeStyle = '#2a2440'; g.lineWidth = 2;
          g.beginPath(); g.moveTo(bx, y + T); g.lineTo(bx + 6, y + 12); g.lineTo(bx + 12, y + T); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = '#ff6a5a'; g.beginPath(); g.moveTo(bx + 4.2, y + 16); g.lineTo(bx + 6, y + 12); g.lineTo(bx + 7.8, y + 16); g.fill();
        }
      }
    }
    return c;
  }

  function init(context) {
    ctx = context;
    lvl = buildLevel();
    far = buildSkyline(0.2, 7, 470, 120, '#1c1a3c', 'rgba(150,130,90,0.35)', false);
    mid = buildSkyline(0.45, 21, 540, 140, '#251e44', 'rgba(255,190,96,0.42)', true);
    const R = rng(3);
    for (let i = 0; i < 140; i++) stars.push([R() * VW, R() * 420, R() * 1.6 + 0.4, R() * 6]);
    skyC = mk(VW, VH);
    { const h = skyC.getContext('2d');
      const sky = h.createLinearGradient(0, 0, 0, VH);
      sky.addColorStop(0, '#090c26'); sky.addColorStop(0.55, '#231a4a'); sky.addColorStop(1, '#4a2850');
      h.fillStyle = sky; h.fillRect(0, 0, VW, VH);
      for (const s of stars) { h.globalAlpha = 0.35 + 0.6 * (s[3] / 6); h.fillStyle = '#fff'; h.fillRect(s[0], s[1], s[2], s[2]); }
      h.globalAlpha = 1; }
    vign = mk(VW, VH);
    const g = vign.getContext('2d');
    const gr = g.createRadialGradient(VW / 2, VH / 2, 260, VW / 2, VH / 2, 820);
    gr.addColorStop(0, 'rgba(6,4,20,0)'); gr.addColorStop(1, 'rgba(6,4,20,0.6)');
    g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
  }

  // ---------- Partikel
  function burst(x, y, n, cols, sp, life, g, size) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = sp * (0.35 + Math.random() * 0.65);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g, life: life * (0.6 + Math.random() * 0.4), max: life, col: cols[i % cols.length], size: size * (0.6 + Math.random() * 0.6) });
    }
  }
  function text(x, y, s, col, size) { texts.push({ x, y, s, col, size: size || 22, life: 1.0 }); }
  function firework(x, y) {
    const cols = [['#ffd36b', '#fff3c2'], ['#ff7a59', '#ffc2a8'], ['#7fd6c2', '#d8fff6'], ['#e86fa8', '#ffd0e6']][Math.floor(Math.random() * 4)];
    burst(x, y, 46, cols, 330, 1.3, 260, 3.2);
  }

  function targetCam(S) { return clamp(S.p.x + 13 - VW * 0.4, 0, LW - VW); }

  function onEvents(evs, S) {
    for (const e of evs) {
      switch (e.type) {
        case 'start': parts.length = 0; texts.length = 0; cam = targetCam(S); flash = 0; break;
        case 'jump': burst(e.x, e.y, 8, ['#8f85b8', '#b9b0dd'], 110, 0.35, 200, 3); squash = -0.14; break;
        case 'land': burst(e.x, e.y, 6, ['#8f85b8', '#b9b0dd'], 90, 0.3, 100, 2.5); squash = 0.16; break;
        case 'coin': burst(e.x, e.y, 12, ['#ffe08a', '#ffb347', '#fff6d0'], 190, 0.5, 120, 2.6); text(e.x, e.y - 18, '+10', '#ffe08a', 20); break;
        case 'stomp': burst(e.x, e.y, 22, ['#1a1426', '#3b2f55', '#ff9d4a'], 260, 0.6, 400, 4); text(e.x, e.y - 24, '+50', '#ffb36b', 26); shake = Math.max(shake, 7); break;
        case 'hurt': burst(e.x, e.y, 20, ['#ff5a5a', '#ffb0a0'], 260, 0.5, 300, 3.5); flash = 0.45; flashCol = '255,60,70'; shake = 14; text(e.x, e.y - 30, '-1 Leben', '#ff7b7b', 24); break;
        case 'fall': flash = 0.55; flashCol = '40,20,80'; shake = 10; break;
        case 'respawn': burst(e.x, e.y, 24, ['#ffcf7a', '#ff8a3d'], 200, 0.6, 0, 3); break;
        case 'checkpoint': burst(e.x, e.y, 26, ['#ffcf7a', '#ff8a3d', '#fff3c2'], 220, 0.8, 80, 3); text(e.x, e.y - 30, 'Kontrollpunkt!', '#ffe3a6', 24); break;
        case 'win': for (let i = 0; i < 4; i++) firework(L.tower.x + 40 + Math.random() * 200, 120 + Math.random() * 160); flash = 0.4; flashCol = '255,220,140'; break;
        case 'lose': flash = 0.6; flashCol = '10,5,30'; break;
      }
    }
  }

  // ---------- Figuren
  function drawLantern(g, cx, by, face, run, sx, sy, lit, alpha) {
    g.save(); g.globalAlpha = alpha; g.translate(cx, by); g.scale(sx, sy);
    g.strokeStyle = '#2a1830'; g.lineWidth = 3; g.lineCap = 'round';
    const sw = Math.sin(run) * 5;
    g.beginPath(); g.moveTo(-5, -6); g.lineTo(-5 + sw, 0); g.moveTo(5, -6); g.lineTo(5 - sw, 0); g.stroke();
    const gr = g.createLinearGradient(-15, 0, 15, 0);
    gr.addColorStop(0, '#d9472a'); gr.addColorStop(0.5, lit ? '#ffb84f' : '#8a6a70'); gr.addColorStop(1, '#d9472a');
    g.fillStyle = gr; rr(g, -15, -33, 30, 27, 11); g.fill();
    g.strokeStyle = 'rgba(130,35,20,0.55)'; g.lineWidth = 1.5;
    for (const yy of [-26, -19.5, -13]) { g.beginPath(); g.moveTo(-14, yy); g.quadraticCurveTo(0, yy + 3, 14, yy); g.stroke(); }
    if (lit) { g.globalAlpha = alpha * (0.75 + 0.25 * Math.sin(time * 13)); g.fillStyle = '#fff3b0'; g.beginPath(); g.ellipse(0, -18, 6, 7, 0, 0, 7); g.fill(); g.globalAlpha = alpha; }
    g.fillStyle = '#3b2443'; rr(g, -10, -38, 20, 6, 2); g.fill(); rr(g, -9, -8, 18, 5, 2); g.fill();
    g.strokeStyle = '#3b2443'; g.lineWidth = 2; g.beginPath(); g.arc(0, -39, 5, Math.PI, 0); g.stroke();
    const blink = (time % 3.7) < 0.12 ? 0.2 : 1;
    g.fillStyle = '#2a1530';
    g.beginPath(); g.ellipse(face * 3 - 5, -22, 2.4, 3.6 * blink, 0, 0, 7); g.ellipse(face * 3 + 5, -22, 2.4, 3.6 * blink, 0, 0, 7); g.fill();
    g.restore();
  }

  function drawWalker(g, e) {
    const cx = e.x + e.w / 2;
    let sy = 1, a = 1;
    if (!e.alive) { if (e.dead > 0.45) return; sy = Math.max(0.15, 1 - e.dead * 4); a = 1 - e.dead * 2.2; }
    g.save(); g.globalAlpha = clamp(a, 0, 1);
    g.translate(cx, e.y + e.h); g.scale(1 + (1 - sy) * 0.6, sy);
    const hop = e.alive ? Math.abs(Math.sin(time * 9 + e.x * 0.01)) * 2 : 0;
    g.translate(0, -e.h / 2 - hop);
    g.fillStyle = '#14101e';
    g.beginPath();
    for (let i = 0; i < 28; i++) {
      const ang = i / 28 * Math.PI * 2 + Math.sin(time * 4) * 0.05, rad = i % 2 ? 13 : 17;
      g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.9);
    }
    g.closePath(); g.fill();
    g.fillStyle = '#2b2240'; g.beginPath(); g.ellipse(-3, -4, 7, 5, -0.4, 0, 7); g.fill();
    const d = e.vx > 0 ? 1 : -1;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-6 + d * 2, -1, 5, 0, 7); g.arc(6 + d * 2, -1, 5, 0, 7); g.fill();
    g.fillStyle = '#ff5a3c'; g.beginPath(); g.arc(-6 + d * 4, 0, 2.2, 0, 7); g.arc(6 + d * 4, 0, 2.2, 0, 7); g.fill();
    g.strokeStyle = '#000'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-11 + d * 2, -9); g.lineTo(-2 + d * 2, -6); g.moveTo(11 + d * 2, -9); g.lineTo(2 + d * 2, -6); g.stroke();
    g.restore();
  }

  function drawFlyer(g, e) {
    const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    let a = 1, s = 1;
    if (!e.alive) { if (e.dead > 0.45) return; a = 1 - e.dead * 2.2; s = 1 + e.dead; }
    g.save(); g.globalAlpha = clamp(a, 0, 1); g.translate(cx, cy); g.scale(s, s);
    const f = Math.abs(Math.sin(time * 16));
    g.fillStyle = '#4b2a6b'; g.strokeStyle = '#8a5bb5'; g.lineWidth = 2;
    for (const sd of [-1, 1]) {
      g.save(); g.scale(sd, 0.35 + 0.65 * f);
      g.beginPath(); g.ellipse(13, -6, 14, 11, -0.5, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(10, 7, 9, 7, 0.4, 0, 7); g.fill(); g.stroke();
      g.restore();
    }
    g.fillStyle = '#221430'; g.beginPath(); g.ellipse(0, 0, 6, 12, 0, 0, 7); g.fill();
    g.strokeStyle = '#221430'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-2, -10); g.lineTo(-7, -18); g.moveTo(2, -10); g.lineTo(7, -18); g.stroke();
    glow(g, 0, -5, 10, '255,90,170', 0.6);
    g.fillStyle = '#ff7cc0'; g.beginPath(); g.arc(-2.5, -5, 1.8, 0, 7); g.arc(2.5, -5, 1.8, 0, 7); g.fill();
    g.restore();
  }

  function drawTower(g, S) {
    const x0 = L.tower.x, base = L.tower.base, won = S.mode === 'gewonnen';
    const bx = x0 + 30, bw = 220, top = 200;
    g.fillStyle = '#342a4e'; g.fillRect(bx, top, bw, base - top);
    g.fillStyle = '#2a2140';
    for (let y = top + 8; y < base; y += 22) for (let x = bx + (Math.round(y / 22) % 2) * 18; x < bx + bw - 10; x += 36) g.fillRect(x, y, 28, 3);
    g.fillStyle = '#1e1830'; g.fillRect(bx - 10, top - 14, bw + 20, 16); g.fillRect(bx - 6, base - 160, bw + 12, 10);
    g.fillStyle = '#120d1e'; rr(g, bx + 60, top + 30, 100, 110, 40); g.fill();
    const sw = won ? Math.sin(time * 6) * 0.35 : Math.sin(time * 1.2) * 0.04;
    g.save(); g.translate(bx + 110, top + 44); g.rotate(sw);
    g.fillStyle = '#d9a441'; g.beginPath(); g.moveTo(-10, 6); g.quadraticCurveTo(-12, 40, -28, 62); g.lineTo(28, 62); g.quadraticCurveTo(12, 40, 10, 6); g.closePath(); g.fill();
    g.fillStyle = '#f3cc6e'; g.fillRect(-4, 6, 4, 52); g.fillStyle = '#8a6420'; g.beginPath(); g.arc(0, 66, 6, 0, 7); g.fill();
    g.restore();
    g.fillStyle = '#7d3140'; g.beginPath(); g.moveTo(bx - 22, top - 14); g.lineTo(bx + bw / 2, top - 130); g.lineTo(bx + bw + 22, top - 14); g.closePath(); g.fill();
    g.fillStyle = '#d8695e'; g.fillRect(bx - 22, top - 18, bw + 44, 5);
    const fx = bx + bw / 2, fy = top - 138;
    g.fillStyle = '#3b2443'; g.fillRect(fx - 18, fy, 36, 10);
    if (won) {
      g.save(); g.globalCompositeOperation = 'lighter';
      glow(g, fx, fy - 10, 260, '255,170,70', 0.5);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2 + time * 0.4;
        g.fillStyle = 'rgba(255,200,110,0.08)'; g.beginPath(); g.moveTo(fx, fy - 10);
        g.lineTo(fx + Math.cos(a) * 420, fy - 10 + Math.sin(a) * 420); g.lineTo(fx + Math.cos(a + 0.12) * 420, fy - 10 + Math.sin(a + 0.12) * 420); g.fill();
      }
      g.restore();
      for (let i = 0; i < 3; i++) {
        const h = 30 + 10 * Math.sin(time * 14 + i * 2);
        g.fillStyle = ['#ff6a2a', '#ffb347', '#fff1b0'][i];
        g.beginPath(); g.moveTo(fx - 16 + i * 5, fy); g.quadraticCurveTo(fx, fy - h - 10 + i * 8, fx + 16 - i * 5, fy); g.fill();
      }
    } else {
      g.fillStyle = 'rgba(120,110,150,0.5)';
      for (let i = 0; i < 3; i++) { const k = (time * 0.4 + i / 3) % 1; g.beginPath(); g.arc(fx + Math.sin(k * 6 + i) * 8, fy - 8 - k * 60, 5 + k * 8, 0, 7); g.fill(); }
    }
    const G = L.goal;
    if (!won) glow(g, G.x + G.w / 2, G.y + 60, 90, '255,190,90', 0.35 + 0.15 * Math.sin(time * 3));
    g.fillStyle = won ? '#ffcf6e' : '#1a1222'; rr(g, G.x, G.y, G.w, G.h + 12, 40); g.fill();
    g.strokeStyle = '#6b5a8a'; g.lineWidth = 4; rr(g, G.x, G.y, G.w, G.h + 12, 40); g.stroke();
    if (!won) {
      const ay = G.y - 70 + Math.sin(time * 4) * 6;
      g.fillStyle = '#ffe08a'; g.font = 'bold 26px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('ZIEL', G.x + G.w / 2, ay - 14);
      g.beginPath(); g.moveTo(G.x + G.w / 2 - 14, ay + 2); g.lineTo(G.x + G.w / 2 + 14, ay + 2); g.lineTo(G.x + G.w / 2, ay + 20); g.fill();
    }
  }

  function drawCheckpoints(g, S) {
    L.checkpoints.forEach((cp, i) => {
      const on = i <= S.cpIdx, x = cp.x + 14, y = cp.y;
      g.fillStyle = '#4b3a5a'; g.fillRect(x, y - 78, 5, 78); g.fillRect(x, y - 78, 26, 4);
      g.strokeStyle = '#4b3a5a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 22, y - 74); g.lineTo(x + 22, y - 66); g.stroke();
      if (on) glow(g, x + 22, y - 55, 60, '255,170,80', 0.45 + 0.1 * Math.sin(time * 8 + i));
      g.fillStyle = on ? '#ff9a3c' : '#5c5778'; rr(g, x + 13, y - 66, 18, 22, 7); g.fill();
      g.fillStyle = on ? '#fff0a8' : '#77729a'; g.beginPath(); g.ellipse(x + 22, y - 55, 4, 6, 0, 0, 7); g.fill();
    });
  }

  const SIGNS = [
    { c: 5, h: 3, t: ['Laufen', ARL + ' ' + ARR + '  oder  A D'] },
    { c: 19, h: 3, t: ['Springen', 'Leertaste / ' + ARU + ' / W'] },
    { c: 26, h: 3, t: ['Rußlinge?', 'Draufspringen!'] },
    { c: 138, h: 7, t: ['Mauer zu hoch?', 'Aufzug nehmen ' + ARU] }
  ];
  function drawSigns(g) {
    for (const s of SIGNS) {
      const x = s.c * T + 20, y = (L.H - s.h) * T;
      if (x < cam - 200 || x > cam + VW + 200) continue;
      g.fillStyle = '#4b3226'; g.fillRect(x - 3, y - 64, 6, 64);
      g.fillStyle = '#8b5a3c'; rr(g, x - 92, y - 120, 184, 60, 8); g.fill();
      g.strokeStyle = '#5a3a2c'; g.lineWidth = 3; rr(g, x - 92, y - 120, 184, 60, 8); g.stroke();
      g.font = 'bold 17px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffe3a6'; g.fillText(s.t[0], x, y - 103);
      g.fillStyle = '#ffffff'; g.fillText(s.t[1], x, y - 79);
    }
  }

  function drawPlats(g, S) {
    L.plats.forEach(pl => {
      const q = Sim.platPos(pl, S.t);
      g.strokeStyle = '#6d5a4a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(q.x + 10, q.y); g.lineTo(q.x + 10, -10); g.moveTo(q.x + pl.w - 10, q.y); g.lineTo(q.x + pl.w - 10, -10); g.stroke();
      g.fillStyle = '#8b5a3c'; rr(g, q.x, q.y, pl.w, pl.h, 3); g.fill();
      g.fillStyle = '#b07a4f'; g.fillRect(q.x + 2, q.y, pl.w - 4, 3);
      g.fillStyle = '#5a3a2c'; for (let k = 30; k < pl.w; k += 30) g.fillRect(q.x + k, q.y + 3, 2, pl.h - 3);
      if (pl.ay) { g.fillStyle = '#ffcf6e'; g.beginPath(); g.arc(q.x + pl.w / 2, q.y + 8, 3, 0, 7); g.fill(); }
    });
  }

  function drawCoins(g, S) {
    for (let i = 0; i < L.coins.length; i++) {
      if (S.taken[i]) continue;
      const c = L.coins[i];
      if (c.x < cam - 40 || c.x > cam + VW + 40) continue;
      const y = c.y + Math.sin(time * 3 + i * 0.7) * 3;
      glow(g, c.x, y, 18, '255,190,80', 0.5);
      g.save(); g.translate(c.x, y); g.scale(Math.cos(time * 2.5 + i) * 0.35 + 0.75, 1);
      g.fillStyle = '#ffe08a'; g.strokeStyle = '#ff9d2e'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 0); g.lineTo(0, 10); g.lineTo(-7, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#fffbe6'; g.fillRect(-1.5, -4, 3, 6);
      g.restore();
    }
  }

  // ---------- HUD und Bildschirme
  function label(g, s, x, y, size, col, align, glowCol) {
    g.font = 'bold ' + size + 'px ' + FONT; g.textAlign = align || 'left'; g.textBaseline = 'middle';
    if (glowCol) { g.shadowColor = glowCol; g.shadowBlur = 24; g.fillStyle = col; g.fillText(s, x, y); g.shadowBlur = 0; return; }
    g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillText(s, x + 2, y + 2);
    g.fillStyle = col; g.fillText(s, x, y);
  }

  function drawHUD(g, S) {
    g.fillStyle = 'rgba(10,8,26,0.55)'; rr(g, 16, 14, 490, 56, 14); g.fill();
    for (let i = 0; i < 3; i++) drawLantern(g, 46 + i * 34, 62, 1, 0, 0.75, 0.75, i < S.lives, i < S.lives ? 1 : 0.35);
    g.save(); g.translate(170, 42); g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 0); g.lineTo(0, 11); g.lineTo(-8, 0); g.fill(); g.restore();
    label(g, S.sparks + '/' + L.coins.length, 186, 43, 24, '#ffe8b0');
    label(g, 'Punkte ' + S.score, 322, 43, 24, '#ffffff');
    const px = 544, pw = 270;
    g.fillStyle = 'rgba(10,8,26,0.55)'; rr(g, px - 14, 22, pw + 60, 40, 12); g.fill();
    g.fillStyle = '#3a3158'; g.fillRect(px, 40, pw, 4);
    L.checkpoints.forEach((cp, i) => { g.fillStyle = i <= S.cpIdx ? '#ff9a3c' : '#77729a'; g.fillRect(px + pw * cp.x / L.goal.x - 1, 34, 3, 16); });
    g.fillStyle = '#d9a441'; g.beginPath(); g.moveTo(px + pw + 18, 28); g.lineTo(px + pw + 10, 54); g.lineTo(px + pw + 26, 54); g.fill();
    const fr = clamp(S.p.x / L.goal.x, 0, 1);
    glow(g, px + pw * fr, 42, 14, '255,160,70', 0.8);
    g.fillStyle = '#ffb84f'; g.beginPath(); g.arc(px + pw * fr, 42, 6, 0, 7); g.fill();
    const tl = Math.ceil(S.time), mm = Math.floor(tl / 60), ss = String(tl % 60).padStart(2, '0');
    g.fillStyle = 'rgba(10,8,26,0.55)'; rr(g, VW - 196, 14, 180, 56, 14); g.fill();
    label(g, 'Zeit ' + mm + ':' + ss, VW - 106, 43, 28, tl <= 30 && Math.floor(time * 4) % 2 ? '#ff6b6b' : '#ffffff', 'center');
  }

  function overlay(g, a) { g.fillStyle = 'rgba(8,6,24,' + a + ')'; g.fillRect(0, 0, VW, VH); }

  function buildStart() {
    const g = mk(VW, VH).getContext('2d');
    overlay(g, 0.55);
    label(g, 'LATERNENLAUF', VW / 2, 245, 84, '#ffd27a', 'center', '#ff8a3d');
    label(g, 'Die Rußlinge haben das Leuchtfeuer gelöscht. Trag das letzte Licht über die Dächer zum Glockenturm!', VW / 2, 310, 19, '#e9e2ff', 'center');
    g.fillStyle = 'rgba(20,16,44,0.85)'; rr(g, 180, 345, 920, 250, 18); g.fill();
    g.strokeStyle = 'rgba(255,190,110,0.5)'; g.lineWidth = 2; rr(g, 180, 345, 920, 250, 18); g.stroke();
    const rows = [
      [ARL + ' ' + ARR + '  oder  A D', 'laufen'],
      ['Leertaste / ' + ARU + ' / W', 'springen – länger halten = höher'],
      ['Auf Gegner springen', 'Rußlinge & Schattenmotten besiegen (+50)'],
      ['Glühfunken', 'einsammeln (+10) · Eisenspitzen & Abgründe meiden'],
      ['Ziel', 'Glockenturm erreichen – 3 Leben, 3:00 Minuten'],
      ['Enter', 'starten · nach Sieg/Niederlage neu starten']
    ];
    rows.forEach((r, i) => { label(g, r[0], 450, 382 + i * 36, 21, '#ffcf7a', 'right'); label(g, r[1], 472, 382 + i * 36, 21, '#ffffff', 'left'); });
    return g.canvas;
  }

  function drawStart(g) {
    if (!startC) startC = buildStart();
    g.drawImage(startC, 0, 0);
    drawLantern(g, VW / 2, 185 + Math.sin(time * 2) * 6, Math.sin(time) > 0 ? 1 : -1, time * 6, 2.2, 2.2, true, 1);
    if (Math.floor(time * 2) % 2 === 0) label(g, 'Enter drücken zum Starten', VW / 2, 640, 34, '#ffffff', 'center');
  }

  function buildEnd(S) {
    const g = mk(VW, VH).getContext('2d');
    const won = S.mode === 'gewonnen';
    overlay(g, won ? 0.35 : 0.6);
    g.fillStyle = 'rgba(20,16,44,0.88)'; rr(g, 290, 170, 700, 380, 22); g.fill();
    g.strokeStyle = won ? 'rgba(255,200,110,0.8)' : 'rgba(150,140,200,0.6)'; g.lineWidth = 3; rr(g, 290, 170, 700, 380, 22); g.stroke();
    if (won) {
      label(g, 'Das Leuchtfeuer brennt!', VW / 2, 225, 42, '#ffd27a', 'center', '#ff8a3d');
      label(g, 'Du hast das Licht zum Glockenturm gebracht.', VW / 2, 278, 22, '#e9e2ff', 'center');
    } else {
      label(g, 'Dein Licht ist erloschen', VW / 2, 225, 42, '#b9b0dd', 'center', '#4b3a8a');
      label(g, S.reason, VW / 2, 278, 22, '#e9e2ff', 'center');
    }
    const used = Sim.TIME_LIMIT - Math.ceil(S.time);
    const lines = [
      ['Punkte', String(S.score)],
      ['Glühfunken', S.sparks + ' / ' + L.coins.length],
      ['Besiegte Gegner', String(S.stomps)],
      ['Gespielte Zeit', Math.floor(used / 60) + ':' + String(used % 60).padStart(2, '0')]
    ];
    if (won) lines.push(['Bonus (Zeit + Leben)', '+' + S.bonus]);
    lines.forEach((l, i) => { label(g, l[0], 620, 326 + i * 34, 24, '#ffcf7a', 'right'); label(g, l[1], 660, 326 + i * 34, 24, '#ffffff', 'left'); });
    return g.canvas;
  }

  function drawEnd(g, S) {
    const won = S.mode === 'gewonnen';
    const key = S.mode + S.score + '|' + S.sparks + '|' + S.stomps + '|' + Math.ceil(S.time) + S.reason;
    if (!endC || key !== endKey) { endC = buildEnd(S); endKey = key; }
    g.drawImage(endC, 0, 0);
    if (Math.floor(time * 2) % 2 === 0) label(g, 'Enter – ' + (won ? 'nochmal spielen' : 'neu versuchen'), VW / 2, 515, 30, '#ffffff', 'center');
  }

  // ---------- Hauptzeichnung
  function draw(S, dt) {
    time += dt;
    const g = ctx, p = S.p;
    if (S.mode === 'start') cam = (0.5 - 0.5 * Math.cos(time * 0.06)) * (LW - VW);
    else if (S.mode === 'spiel') cam += (targetCam(S) - cam) * Math.min(1, dt * 7);
    shake = Math.max(0, shake - dt * 40); flash = Math.max(0, flash - dt * 1.6);
    squash *= Math.pow(0.0005, dt);
    const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
    const c = Math.round(cam);

    g.drawImage(skyC, 0, 0);
    const mx = 1010 - c * 0.03;
    glow(g, mx, 130, 140, '255,240,200', 0.25);
    g.fillStyle = '#fff1cf'; g.beginPath(); g.arc(mx, 130, 52, 0, 7); g.fill();
    g.fillStyle = 'rgba(200,180,150,0.35)'; g.beginPath(); g.arc(mx - 16, 118, 10, 0, 7); g.arc(mx + 14, 146, 7, 0, 7); g.fill();
    g.drawImage(far, -Math.round(c * 0.2), 0);
    g.drawImage(mid, -Math.round(c * 0.45), 0);

    g.save();
    g.translate(sx, sy);
    g.drawImage(lvl, c, 0, VW, VH, 0, 0, VW, VH);
    g.translate(-c, 0);
    if (L.tower.x + 400 > c && L.tower.x < c + VW) drawTower(g, S);
    drawSigns(g);
    drawCheckpoints(g, S);
    drawPlats(g, S);
    drawCoins(g, S);
    for (const e of S.en) { if (e.x < c - 60 || e.x > c + VW + 60) continue; if (e.type === 'w') drawWalker(g, e); else drawFlyer(g, e); }
    if (S.mode !== 'start') {
      g.save(); g.globalCompositeOperation = 'lighter';
      glow(g, p.x + 13, p.y + 15, 150, '255,150,60', 0.22);
      g.restore();
      const blinkHide = p.inv > 0 && S.mode === 'spiel' && Math.floor(p.inv * 14) % 2 === 0;
      if (!blinkHide) {
        const airSt = p.onGround ? 0 : clamp(-p.vy / 4000, -0.08, 0.12);
        const sq = squash - airSt;
        drawLantern(g, p.x + 13, p.y + p.h, p.face, p.onGround ? p.x * 0.09 : 1.2, 1 + sq, 1 - sq, true, 1);
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i];
      q.life -= dt; if (q.life <= 0) { parts.splice(i, 1); continue; }
      q.vy += q.g * dt; q.vx *= Math.pow(0.3, dt); q.x += q.vx * dt; q.y += q.vy * dt;
      g.globalAlpha = clamp(q.life / q.max, 0, 1); g.fillStyle = q.col;
      g.beginPath(); g.arc(q.x, q.y, q.size, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i]; t.life -= dt * 0.9; t.y -= dt * 50;
      if (t.life <= 0) { texts.splice(i, 1); continue; }
      g.globalAlpha = clamp(t.life * 2, 0, 1); label(g, t.s, t.x, t.y, t.size, t.col, 'center'); g.globalAlpha = 1;
    }
    g.restore();

    g.drawImage(vign, 0, 0);
    if (flash > 0) { g.fillStyle = 'rgba(' + flashCol + ',' + Math.min(0.6, flash) + ')'; g.fillRect(0, 0, VW, VH); }

    if (S.mode === 'start') drawStart(g);
    else {
      drawHUD(g, S);
      if (S.mode === 'gewonnen' || S.mode === 'verloren') {
        if (S.mode === 'gewonnen') { fwT -= dt; if (fwT <= 0) { fwT = 0.45; firework(c + 200 + Math.random() * 880, 90 + Math.random() * 200); } }
        drawEnd(g, S);
      }
    }
  }

  root.LaternRender = { init, draw, onEvents };
})(this);
