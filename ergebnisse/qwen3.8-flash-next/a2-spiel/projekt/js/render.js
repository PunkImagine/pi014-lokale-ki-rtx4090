/* GLOWFALL – Rendering: Parallax-Hoehle, Leuchten, HUD, Endbildschirm */
(function (global) {
  'use strict';

  var U = global.U, L = global.LEVEL;
  var W = 1280, H = 720;
  var canvas, ctx, bgCanvas;
  var geo = { far: [], mid: [], near: [], orbs: [], veins: [] };
  var PAL = {
    skyTop: '#070c1c', skyBot: '#0d2436',
    rock: '#101d2b', rockHi: '#1b3346', rim: '90,235,215',
    warm: '255,196,120', cool: '120,225,255', bad: '255,96,110', good: '150,255,215'
  };

  function mulberry(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function buildBackdrop() {
    var rnd = mulberry(1337);
    var span = L.WORLD.w + 1200;
    // felsen reihen (weit weg)
    for (var x = -400; x < span; x += 150 + rnd() * 160) {
      var h = 190 + rnd() * 340;
      geo.far.push({ x: x, w: 160 + rnd() * 240, h: h, top: L.WORLD.h - h - rnd() * 120 });
    }
    // mittelgrund: tropfsteine oben und unten
    for (var i = 0; i < 120; i++) {
      var px = -300 + rnd() * span;
      var up = rnd() < 0.55;
      geo.mid.push({ x: px, up: up, w: 26 + rnd() * 68, h: 70 + rnd() * 240, s: rnd() });
    }
    // naehe: leuchtende kristallbuschel
    for (var j = 0; j < 70; j++) {
      geo.near.push({ x: -200 + rnd() * span, y: 120 + rnd() * (L.WORLD.h - 200), r: 8 + rnd() * 26, hue: rnd() < 0.3 ? PAL.warm : PAL.cool, a: 0.25 + rnd() * 0.45 });
    }
    for (var o = 0; o < 26; o++) {
      geo.orbs.push({ x: -200 + rnd() * span, y: 60 + rnd() * 700, r: 90 + rnd() * 220, a: 0.05 + rnd() * 0.12, hue: rnd() < 0.35 ? '255,150,90' : '90,210,255' });
    }
    for (var v = 0; v < 60; v++) {
      var vx = -200 + rnd() * span, vy = 60 + rnd() * (L.WORLD.h - 120);
      var pts = [];
      var cx = vx, cy = vy;
      for (var k = 0; k < 4; k++) { cx += (rnd() - 0.5) * 160; cy += (rnd() - 0.5) * 130; pts.push([cx, cy]); }
      geo.veins.push({ pts: pts, a: 0.12 + rnd() * 0.3 });
    }
  }

  function radial(x, y, r, col, a) {
    if (!isFinite(x) || !isFinite(y) || !isFinite(r) || !isFinite(a) || r <= 0) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + col + ',' + a + ')');
    g.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function rr(x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ------------------------------------------------------------ Hintergrund
  function drawBackground(g) {
    var camX = g.cam.x, camY = g.cam.y;
    var grd = ctx.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, PAL.skyTop);
    grd.addColorStop(0.55, '#0a1b2c');
    grd.addColorStop(1, PAL.skyBot);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);

    // grosse weiche Lichtquellen
    ctx.globalCompositeOperation = 'lighter';
    for (var o = 0; o < geo.orbs.length; o++) {
      var ob = geo.orbs[o];
      var x = ob.x - camX * 0.25, y = ob.y - camY * 0.2;
      if (x < -ob.r || x > W + ob.r) continue;
      radial(x, y, ob.r, ob.hue, ob.a);
    }
    ctx.globalCompositeOperation = 'source-over';

    // felsen weit weg
    ctx.fillStyle = 'rgba(14,32,48,0.85)';
    for (var f = 0; f < geo.far.length; f++) {
      var r1 = geo.far[f];
      var fx = r1.x - camX * 0.22, fy = r1.top - camY * 0.18;
      if (fx + r1.w < -60 || fx > W + 60) continue;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + r1.w * 0.32, fy - r1.h * 0.35);
      ctx.lineTo(fx + r1.w * 0.55, fy - r1.h);
      ctx.lineTo(fx + r1.w * 0.78, fy - r1.h * 0.4);
      ctx.lineTo(fx + r1.w, fy);
      ctx.closePath();
      ctx.fill();
    }

    // mittelgrund tropfsteine
    for (var m = 0; m < geo.mid.length; m++) {
      var s = geo.mid[m];
      var mx = s.x - camX * 0.45;
      if (mx < -120 || mx > W + 120) continue;
      var topY = s.up ? -camY * 0.35 - 10 : L.WORLD.h - camY * 0.35 + 10;
      ctx.fillStyle = 'rgba(11,26,40,0.9)';
      ctx.beginPath();
      ctx.moveTo(mx, topY);
      ctx.lineTo(mx + s.w, topY);
      ctx.lineTo(mx + s.w * 0.5, topY + (s.up ? s.h : -s.h));
      ctx.closePath();
      ctx.fill();
    }

    // ader-artige leuchtspuren
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 2;
    for (var v = 0; v < geo.veins.length; v++) {
      var vn = geo.veins[v];
      var vx = vn.pts[0][0] - camX * 0.6;
      if (vx < -300 || vx > W + 300) continue;
      ctx.strokeStyle = 'rgba(' + PAL.rim + ',' + (vn.a * (0.6 + 0.4 * Math.sin(g.time * 1.4 + v))) + ')';
      ctx.beginPath();
      ctx.moveTo(vx - camX * 0.0, vn.pts[0][1] - camY * 0.55);
      for (var q = 1; q < vn.pts.length; q++) ctx.lineTo(vn.pts[q][0] - camX * 0.6, vn.pts[q][1] - camY * 0.55);
      ctx.stroke();
    }
    // kristallbuschel nahe
    for (var n = 0; n < geo.near.length; n++) {
      var c = geo.near[n];
      var nx = c.x - camX * 0.72, ny = c.y - camY * 0.72;
      if (nx < -60 || nx > W + 60) continue;
      var pulse = 0.6 + 0.4 * Math.sin(g.time * 1.1 + c.x * 0.01);
      radial(nx, ny, c.r * 3.2, c.hue, c.a * 0.35 * pulse);
      ctx.fillStyle = 'rgba(' + c.hue + ',' + (0.5 + 0.3 * pulse) + ')';
      ctx.beginPath();
      ctx.moveTo(nx, ny - c.r); ctx.lineTo(nx + c.r * 0.35, ny); ctx.lineTo(nx, ny + c.r * 0.7); ctx.lineTo(nx - c.r * 0.35, ny);
      ctx.closePath(); ctx.fill();
    }
    // schwebende staubpartikel
    var dec = g.decorRef || [];
    for (var d = 0; d < dec.length; d++) {
      var p = dec[d];
      var dx = p.x - camX * p.layer, dy = p.y - camY * p.layer;
      if (dx < -20 || dx > W + 20 || dy < -20 || dy > H + 20) continue;
      var al = 0.25 + 0.35 * Math.sin(p.p);
      ctx.fillStyle = 'rgba(180,240,255,' + Math.max(0, al) + ')';
      ctx.beginPath(); ctx.arc(dx, dy, p.r, 0, 6.283); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // ------------------------------------------------------------ Weltobjekte
  function drawSolid(s, g) {
    var x = s.x, y = s.y;
    var grd = ctx.createLinearGradient(0, y, 0, y + s.h);
    grd.addColorStop(0, PAL.rockHi);
    grd.addColorStop(0.35, PAL.rock);
    grd.addColorStop(1, '#08131d');
    ctx.fillStyle = grd;
    rr(x, y, s.w, s.h, 10);
    ctx.fill();

    // oberkante: leuchtender rand
    ctx.strokeStyle = 'rgba(' + PAL.rim + ',0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 6, y + 1.5); ctx.lineTo(x + s.w - 6, y + 1.5); ctx.stroke();
    ctx.fillStyle = 'rgba(' + PAL.rim + ',0.10)';
    ctx.fillRect(x, y, s.w, 12);

    // moos-punkte
    ctx.fillStyle = 'rgba(' + PAL.rim + ',0.5)';
    for (var i = 8; i < s.w - 8; i += 46) {
      var yy = y + 10 + ((i * 7919) % 17);
      ctx.beginPath(); ctx.arc(x + i + ((i * 31) % 13), yy, 1.8 + ((i * 13) % 3) * 0.7, 0, 6.283); ctx.fill();
    }
    // riss-textur
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1;
    for (var k = 24; k < s.w; k += 88) {
      ctx.beginPath();
      ctx.moveTo(x + k, y + 16);
      ctx.lineTo(x + k + 16, y + Math.min(s.h - 6, 60));
      ctx.stroke();
    }
  }

  function drawMover(m) {
    ctx.globalCompositeOperation = 'lighter';
    radial(m.x + m.w / 2, m.y + m.h / 2, m.w * 0.9, '120,210,255', 0.18);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#14293b';
    rr(m.x, m.y, m.w, m.h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(150,240,255,0.95)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(m.x + 5, m.y + 1.5); ctx.lineTo(m.x + m.w - 5, m.y + 1.5); ctx.stroke();
    ctx.fillStyle = 'rgba(150,240,255,0.35)';
    for (var i = 0; i < 3; i++) ctx.fillRect(m.x + 14 + i * (m.w - 40) / 2, m.y + m.h - 8, 12, 3);
  }

  function drawSpikes(sp) {
    ctx.globalCompositeOperation = 'lighter';
    radial(sp.x + sp.w / 2, sp.y - 6, sp.w, '255,90,120', 0.22);
    ctx.globalCompositeOperation = 'source-over';
    var n = Math.max(2, Math.round(sp.w / 20));
    for (var i = 0; i < n; i++) {
      var bx = sp.x + i * (sp.w / n);
      var bw = sp.w / n;
      var g2 = ctx.createLinearGradient(0, sp.y - 24, 0, sp.y);
      g2.addColorStop(0, 'rgba(255,150,170,0.95)');
      g2.addColorStop(1, 'rgba(120,25,50,0.95)');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.moveTo(bx, sp.y);
      ctx.lineTo(bx + bw * 0.5, sp.y - 26 - (i % 2) * 6);
      ctx.lineTo(bx + bw, sp.y);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(60,12,26,0.9)';
    ctx.fillRect(sp.x - 2, sp.y, sp.w + 4, 10);
  }

  function drawCrystal(c) {
    if (c.taken) return;
    var bob = Math.sin(c.t) * 5;
    var x = c.x, y = c.y + bob;
    var pulse = 0.65 + 0.35 * Math.sin(c.t * 1.6);
    ctx.globalCompositeOperation = 'lighter';
    radial(x, y, 46, '140,255,215', 0.35 * pulse);
    ctx.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(c.t * 0.7) * 0.25);
    var g2 = ctx.createLinearGradient(0, -18, 0, 18);
    g2.addColorStop(0, 'rgba(220,255,245,0.98)');
    g2.addColorStop(0.5, 'rgba(110,240,200,0.95)');
    g2.addColorStop(1, 'rgba(40,140,140,0.9)');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.moveTo(0, -19); ctx.lineTo(13, 0); ctx.lineTo(0, 19); ctx.lineTo(-13, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(240,255,250,0.9)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.moveTo(-2, -12); ctx.lineTo(4, -2); ctx.lineTo(-3, 2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawCheckpoint(cp) {
    var h = 96;
    var base = cp.y + 46;           // cp.y = Spawn-Oberkante, +46 = Boden
    ctx.fillStyle = '#132433';
    rr(cp.x - 7, base - h, 14, h, 6); ctx.fill();
    ctx.strokeStyle = cp.on ? 'rgba(150,255,205,0.9)' : 'rgba(90,120,140,0.7)';
    ctx.lineWidth = 2; ctx.stroke();
    var pulse = cp.on ? 0.7 + 0.3 * Math.sin(cp.t * 3) : 0.25;
    ctx.globalCompositeOperation = 'lighter';
    radial(cp.x, base - h - 6, cp.on ? 60 : 24, cp.on ? '150,255,205' : '120,150,170', 0.5 * pulse);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = cp.on ? 'rgba(210,255,230,' + (0.6 + 0.4 * pulse) + ')' : 'rgba(150,180,200,0.5)';
    ctx.beginPath(); ctx.arc(cp.x, base - h - 6, cp.on ? 11 : 7, 0, 6.283); ctx.fill();
    if (cp.on) {
      ctx.strokeStyle = 'rgba(150,255,205,' + (0.35 + 0.2 * Math.sin(cp.t * 2)) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cp.x, base - 4, 26 + Math.sin(cp.t * 2) * 4, 8, 0, 0, 6.283); ctx.stroke();
      // ziel-markierung: der naechste Kontrollpunkt zeigt die Richtung zum Tor
      ctx.globalCompositeOperation = 'lighter';
      var bob = Math.sin(cp.t * 2.4) * 6;
      ctx.fillStyle = 'rgba(150,255,210,0.55)';
      ctx.beginPath();
      ctx.moveTo(cp.x, base - h - 34 + bob);
      ctx.lineTo(cp.x - 11, base - h - 50 + bob);
      ctx.lineTo(cp.x + 11, base - h - 50 + bob);
      ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  function drawGate(g) {
    var gx = gateX(g), gy = g.y, gw = L.GATE.w, gh = L.GATE.h;
    var open = g.pulse;
    ctx.globalCompositeOperation = 'lighter';
    radial(gx + gw / 2, gy - gh / 2, 220, open ? '140,255,220' : '255,120,90', 0.16 + 0.22 * open);
    ctx.globalCompositeOperation = 'source-over';
    // pfeiler
    ctx.fillStyle = '#16293a';
    rr(gx - 12, gy - gh - 14, 18, gh + 14, 8); ctx.fill();
    rr(gx + gw - 6, gy - gh - 14, 18, gh + 14, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(' + (open ? '150,255,215' : '255,150,120') + ',0.8)'; ctx.lineWidth = 2;
    rr(gx - 12, gy - gh - 14, 18, gh + 14, 8); ctx.stroke();
    rr(gx + gw - 6, gy - gh - 14, 18, gh + 14, 8); ctx.stroke();
    // energie-feld
    var grad = ctx.createLinearGradient(gx, gy - gh, gx, gy);
    var a1 = 0.10 + 0.35 * open, a2 = 0.35 + 0.4 * open;
    grad.addColorStop(0, 'rgba(' + (open ? '150,255,220,' : '255,130,110,') + a1 + ')');
    grad.addColorStop(1, 'rgba(' + (open ? '90,220,255,' : '255,90,90,') + a2 + ')');
    ctx.fillStyle = grad;
    ctx.fillRect(gx + 6, gy - gh - 6, gw - 12, gh + 6);
    // wellenlinien
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.12 + 0.25 * open) + ')';
    ctx.lineWidth = 1.5;
    for (var k = 0; k < 4; k++) {
      ctx.beginPath();
      for (var yy = gy - gh; yy <= gy; yy += 8) {
        var xx = gx + gw / 2 + Math.sin((yy * 0.05) + g.time * (2 + k * 0.6) + k) * (10 + k * 6);
        if (yy === gy - gh) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
    // bogen oben
    ctx.strokeStyle = 'rgba(' + (open ? '190,255,230' : '255,170,140') + ',0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(gx + gw / 2, gy - gh - 6, gw / 2 + 8, Math.PI, 0);
    ctx.stroke();
  }
  function gateX() { return L.GATE.x; }

  function drawCrawler(c) {
    if (!c.alive) {
      var t = Math.min(1, c.squash * 3);
      if (t >= 1) return;
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = 'rgba(255,150,90,0.8)';
      ctx.beginPath(); ctx.ellipse(c.x + c.w / 2, c.y + c.h - 4, c.w * (0.5 + t * 0.7), 6 * (1 - t), 0, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    var x = c.x, y = c.y, wob = Math.sin(c.anim) * 2;
    ctx.globalCompositeOperation = 'lighter';
    radial(x + c.w / 2, y + c.h / 2, 48, '255,140,80', 0.22);
    ctx.globalCompositeOperation = 'source-over';
    // beine
    ctx.strokeStyle = 'rgba(70,30,30,0.95)'; ctx.lineWidth = 3;
    for (var i = 0; i < 3; i++) {
      var lx = x + 8 + i * 12;
      var ph = Math.sin(c.anim * 1.6 + i * 1.7) * 4;
      ctx.beginPath(); ctx.moveTo(lx, y + c.h - 6); ctx.lineTo(lx - 4, y + c.h + 2 + ph * 0.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lx + 6, y + c.h - 6); ctx.lineTo(lx + 10, y + c.h + 2 - ph * 0.2); ctx.stroke();
    }
    var g2 = ctx.createLinearGradient(0, y, 0, y + c.h);
    g2.addColorStop(0, '#5c2a22');
    g2.addColorStop(1, '#2a1114');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.ellipse(x + c.w / 2, y + c.h / 2 + wob * 0.3, c.w / 2, c.h / 2, 0, 0, 6.283); ctx.fill();
    // panzersegmente
    ctx.strokeStyle = 'rgba(255,170,110,0.55)'; ctx.lineWidth = 1.5;
    for (var s = -1; s <= 1; s++) {
      ctx.beginPath();
      ctx.ellipse(x + c.w / 2 + s * 8, y + c.h / 2 + wob * 0.3, 5, c.h / 2 - 3, 0, 0, 6.283);
      ctx.stroke();
    }
    // augen
    var ex = x + c.w / 2 + c.dir * 12;
    ctx.fillStyle = 'rgba(255,240,200,0.95)';
    ctx.beginPath(); ctx.arc(ex, y + c.h / 2 - 3, 3, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(ex - c.dir * 6, y + c.h / 2 + 2, 2.2, 0, 6.283); ctx.fill();
  }

  function drawPlayer(p, g) {
    if (p.invuln > 0 && Math.floor(g.time * 22) % 2 === 0) return;
    var cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    var sq = p.squash;
    var hw = p.w / 2 / sq, hh = p.h / 2 * sq;

    // spur
    ctx.globalCompositeOperation = 'lighter';
    for (var t = 0; t < p.trail.length; t++) {
      var tr = p.trail[t];
      ctx.fillStyle = 'rgba(120,225,255,' + (tr.a * 0.16) + ')';
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 12 * tr.a + 3, 0, 6.283); ctx.fill();
    }
    radial(cx, cy, 90, '120,225,255', 0.3);
    ctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.translate(cx, cy);
    // koerper
    var bg = ctx.createLinearGradient(0, -hh, 0, hh);
    bg.addColorStop(0, '#e9fbff');
    bg.addColorStop(0.45, '#6fd4ee');
    bg.addColorStop(1, '#245a7c');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 0, hw, hh, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,70,0.75)'; ctx.lineWidth = 2; ctx.stroke();
    // leuchte auf dem kopf
    var lampY = -hh - 4;
    ctx.strokeStyle = 'rgba(210,255,250,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -hh + 3); ctx.lineTo(p.face * 3, lampY - 6); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    radial(p.face * 3, lampY - 9, 30, '255,220,140', 0.75);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff2c8';
    ctx.beginPath(); ctx.arc(p.face * 3, lampY - 9, 5.2, 0, 6.283); ctx.fill();
    // augen
    var blink = (Math.sin(p.anim * 0.9) > 0.98) ? 0.15 : 1;
    for (var e = -1; e <= 1; e += 2) {
      var ex = p.face * 5 + e * 6, ey = -3;
      ctx.fillStyle = 'rgba(18,40,60,0.95)';
      ctx.beginPath(); ctx.ellipse(ex, ey, 3.1, 3.6 * blink, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(ex + p.face * 0.9, ey - 1.2, 1.1, 0, 6.283); ctx.fill();
    }
    // schal/mund
    ctx.strokeStyle = 'rgba(30,60,80,0.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(p.face * 3, 6, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.restore();
  }

  function drawParticles(g) {
    ctx.globalCompositeOperation = 'lighter';
    for (var k = 0; k < g.particles.length; k++) {
      var p = g.particles[k];
      var a = Math.max(0, p.life / p.max);
      ctx.fillStyle = 'rgba(' + p.col + ',' + (a * 0.9) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + a * 0.9), 0, 6.283); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawPopups(g) {
    ctx.textAlign = 'center';
    for (var k = 0; k < g.popups.length; k++) {
      var o = g.popups[k];
      var a = Math.min(1, o.life / o.max * 1.6);
      ctx.font = (o.big ? '700 26px' : '700 20px') + ' system-ui, sans-serif';
      ctx.fillStyle = 'rgba(0,0,0,' + (0.5 * a) + ')';
      ctx.fillText(o.text, o.x + 1, o.y + 2);
      ctx.fillStyle = 'rgba(' + o.col + ',' + a + ')';
      ctx.fillText(o.text, o.x, o.y);
    }
    ctx.textAlign = 'left';
  }

  // ------------------------------------------------------------------- HUD
  function drawHUD(g) {
    ctx.save();
    ctx.fillStyle = 'rgba(6,14,24,0.55)';
    rr(18, 16, 330, 54, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(120,220,255,0.25)'; ctx.lineWidth = 1; ctx.stroke();

    // leben
    for (var i = 0; i < L.RULES.lives; i++) {
      var x = 42 + i * 34, y = 43;
      var on = i < g.lives;
      ctx.fillStyle = on ? 'rgba(255,110,130,0.95)' : 'rgba(90,110,130,0.5)';
      ctx.beginPath();
      ctx.moveTo(x, y + 6);
      ctx.bezierCurveTo(x - 12, y - 6, x - 4, y - 14, x, y - 6);
      ctx.bezierCurveTo(x + 4, y - 14, x + 12, y - 6, x, y + 6);
      ctx.fill();
    }
    // klangsteine
    ctx.save();
    ctx.translate(170, 43);
    ctx.fillStyle = 'rgba(140,255,215,0.95)';
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 0); ctx.lineTo(0, 11); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(230,255,250,0.95)';
    ctx.fillText(g.crystals + ' / ' + g.crystalsNeededTxt, 186, 50);
    ctx.fillStyle = 'rgba(150,200,230,0.8)';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('PUNKTE ' + g.score, 276, 50);

    // zeit oben rechts
    var t = g.time;
    var mm = Math.floor(t / 60), ss = Math.floor(t % 60), cs = Math.floor((t % 1) * 100);
    var txt = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss + '.' + (cs < 10 ? '0' : '') + cs;
    ctx.textAlign = 'right';
    ctx.font = '700 22px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(200,240,255,0.9)';
    ctx.fillText(txt, W - 26, 44);
    ctx.textAlign = 'left';

    // fortschrittsleiste
    var bx = W / 2 - 190, by = 26, bw = 380;
    ctx.fillStyle = 'rgba(6,14,24,0.5)';
    rr(bx, by, bw, 10, 5); ctx.fill();
    var prog = U.clamp((g.playerX - 60) / (L.GATE.x - 60), 0, 1);
    ctx.fillStyle = 'rgba(140,240,255,0.85)';
    rr(bx + 2, by + 2, (bw - 4) * prog, 6, 3); ctx.fill();
    // tor-markierung
    ctx.fillStyle = 'rgba(190,255,230,0.9)';
    ctx.beginPath(); ctx.arc(bx + bw, by + 5, 5, 0, 6.283); ctx.fill();
    for (var c = 0; c < g.crystalMarkers.length; c++) {
      var m = g.crystalMarkers[c];
      ctx.fillStyle = m.taken ? 'rgba(140,255,215,0.9)' : 'rgba(120,160,190,0.55)';
      ctx.beginPath(); ctx.arc(bx + bw * m.pos, by + 5, 3, 0, 6.283); ctx.fill();
    }

    if (g.time < 8 && g.status === 'playing') {
      ctx.globalAlpha = U.clamp((8 - g.time) / 2, 0, 1);
      ctx.textAlign = 'center';
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(190,230,250,0.85)';
      ctx.fillText('Pfeile / WASD bewegen  ·  Space springen (zweimal = Doppelsprung)  ·  R Neustart', W / 2, H - 28);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
    ctx.restore();
  }

  // ------------------------------------------------------------- Hauptzeichen
  var first = true;
  function draw(g, player, world) {
    if (first) {
      canvas = document.getElementById('c');
      ctx = canvas.getContext('2d');
      buildBackdrop();
      first = false;
    }
    g.decorRef = world.decor;
    g.crystalsNeededTxt = L.CRYSTALS.length;
    g.playerX = player.x + player.w / 2;
    g.crystalMarkers = world.crystals.map(function (c) {
      return { taken: c.taken, pos: U.clamp(c.x / L.GATE.x, 0, 1) };
    });

    var sh = g.shake;
    var ox = sh ? (Math.random() - 0.5) * sh : 0;
    var oy = sh ? (Math.random() - 0.5) * sh : 0;

    drawBackground(g);

    ctx.save();
    ctx.translate(Math.round(-g.cam.x + ox), Math.round(-g.cam.y + oy));

    for (var i = 0; i < world.solids.length; i++) {
      var s = world.solids[i];
      if (s.x - g.cam.x > W + 60 || s.x + s.w - g.cam.x < -60) continue;
      drawSolid(s, g);
    }
    for (var k = 0; k < world.checkpoints.length; k++) drawCheckpoint(world.checkpoints[k]);
    for (var m = 0; m < world.movers.length; m++) drawMover(world.movers[m]);
    for (var sp = 0; sp < world.spikes.length; sp++) drawSpikes(world.spikes[sp]);
    for (var c = 0; c < world.crystals.length; c++) drawCrystal(world.crystals[c]);
    drawGate2(world.gate, g);
    for (var e = 0; e < world.crawlers.length; e++) drawCrawler(world.crawlers[e]);
    drawPlayer(player, g);
    drawParticles(g);
    drawPopups(g);
    ctx.restore();

    // vignette
    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,10,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    if (g.flash > 0) { ctx.fillStyle = 'rgba(180,255,235,' + (g.flash * 0.25) + ')'; ctx.fillRect(0, 0, W, H); }
    if (g.hurtFlash > 0) { ctx.fillStyle = 'rgba(255,60,80,' + (g.hurtFlash * 0.22) + ')'; ctx.fillRect(0, 0, W, H); }

    if (g.status !== 'start') drawHUD(g);

    if (g.status === 'paused') {
      ctx.fillStyle = 'rgba(4,10,18,0.72)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#cfefff';
      ctx.font = '700 46px system-ui, sans-serif';
      ctx.fillText('PAUSE', W / 2, H / 2 - 10);
      ctx.font = '500 19px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(190,225,245,0.85)';
      ctx.fillText('P oder Enter zum Weiterspielen', W / 2, H / 2 + 30);
      ctx.textAlign = 'left';
    }
  }

  function drawGate2(gate, g) {
    var gx = L.GATE.x, gy = L.GATE.y, gw = L.GATE.w, gh = L.GATE.h;
    var open = gate.pulse;
    ctx.globalCompositeOperation = 'lighter';
    radial(gx + gw / 2, gy - gh / 2, 200, open ? '140,255,220' : '255,120,90', 0.14 + 0.2 * open);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#16293a';
    rr(gx - 14, gy - gh - 14, 18, gh + 14, 8); ctx.fill();
    rr(gx + gw - 4, gy - gh - 14, 18, gh + 14, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(' + (open ? '150,255,215' : '255,150,120') + ',0.85)'; ctx.lineWidth = 2;
    rr(gx - 14, gy - gh - 14, 18, gh + 14, 8); ctx.stroke();
    rr(gx + gw - 4, gy - gh - 14, 18, gh + 14, 8); ctx.stroke();
    var grad = ctx.createLinearGradient(gx, gy - gh, gx, gy);
    var a1 = 0.12 + 0.3 * open, a2 = 0.30 + 0.35 * open;
    if (open) {
      grad.addColorStop(0, 'rgba(150,255,220,' + a1 + ')');
      grad.addColorStop(1, 'rgba(90,220,255,' + a2 + ')');
    } else {
      grad.addColorStop(0, 'rgba(255,130,110,' + a1 + ')');
      grad.addColorStop(1, 'rgba(255,90,90,' + a2 + ')');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(gx + 4, gy - gh - 6, gw - 8, gh + 6);
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.10 + 0.22 * open) + ')';
    ctx.lineWidth = 1.5;
    for (var k = 0; k < 4; k++) {
      ctx.beginPath();
      for (var yy = gy - gh; yy <= gy; yy += 10) {
        var xx = gx + gw / 2 + Math.sin(yy * 0.05 + gate.t * (2 + k * 0.6) + k) * (8 + k * 7);
        if (yy === gy - gh) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(' + (open ? '190,255,230' : '255,170,140') + ',0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(gx + gw / 2, gy - gh - 6, gw / 2 + 10, Math.PI, 0);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillStyle = open ? 'rgba(190,255,230,0.9)' : 'rgba(255,170,150,0.85)';
    ctx.fillText(open ? 'TOR OFFEN' : 'TOR ZU (' + g.crystals + '/' + L.RULES.neededCrystals + ')', gx + gw / 2, gy - gh - 26);
    ctx.textAlign = 'left';
  }

  // ------------------------------------------------------- Endbildschirm-Text
  function fillEndScreen(el, g, name) {
    var title = el.querySelector('[data-t="title"]');
    var sub = el.querySelector('[data-t="sub"]');
    var stats = el.querySelector('[data-t="stats"]');
    var t = g.time;
    var mm = Math.floor(t / 60), ss = Math.floor(t % 60);
    var zeit = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
    if (name === 'won') {
      title.textContent = 'Resonanz erreicht';
      sub.textContent = 'Du hast das Tor von Lumen geöffnet.';
      stats.innerHTML =
        '<div><b>' + g.finalScore + '</b><span>Punkte</span></div>' +
        '<div><b>' + zeit + '</b><span>Zeit</span></div>' +
        '<div><b>' + g.crystals + '/' + L.CRYSTALS.length + '</b><span>Klangsteine</span></div>' +
        '<div><b>' + g.lives + '</b><span>Leben übrig (+' + g.bonus.lives + ')</span></div>' +
        '<div><b>' + g.stomps + '</b><span>besiegte Kriecher (+' + (g.stomps * 150) + ')</span></div>' +
        '<div><b>' + g.bonus.time + '</b><span>Zeitbonus</span></div>';
    } else {
      title.textContent = 'Das Licht erlischt';
      sub.textContent = 'Alle drei Leben sind verloren. Die Kammern warten noch.';
      stats.innerHTML =
        '<div><b>' + g.finalScore + '</b><span>Punkte</span></div>' +
        '<div><b>' + zeit + '</b><span>Zeit</span></div>' +
        '<div><b>' + g.crystals + '/' + L.CRYSTALS.length + '</b><span>Klangsteine</span></div>' +
        '<div><b>' + g.deaths + '</b><span>Verluste</span></div>';
    }
  }

  global.Render = { draw: draw, fillEndScreen: fillEndScreen };
})(window);
