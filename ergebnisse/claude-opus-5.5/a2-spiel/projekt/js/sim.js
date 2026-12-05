// Laternenlauf – reine, deterministische Spiellogik (Browser + Node)
(function (root) {
  'use strict';
  const LV = (typeof module !== 'undefined' && module.exports) ? require('./level.js') : root.LaternLevel;
  const L = LV.build();
  const DT = 1 / 60;
  const TIME_LIMIT = 180;
  const P = {
    ACC_G: 2600, ACC_A: 1800, MAXV: 290, FRIC: 3000, G: 2100, JV: 780, JCUT: 280,
    MAXFALL: 950, COYOTE: 0.09, BUF: 0.12, STOMP: 620
  };
  const T = L.T;

  function newState(mode) {
    return {
      mode, t: 0, time: TIME_LIMIT, endT: 0, lives: 3, score: 0, sparks: 0, stomps: 0, bonus: 0, reason: '',
      p: { x: L.spawn.x, y: L.spawn.y, w: 26, h: 34, vx: 0, vy: 0, onGround: true, coyote: 0, buf: 0, face: 1, inv: 0, on: -1, jumping: false },
      cp: { x: L.spawn.x, y: L.spawn.y }, cpIdx: -1,
      taken: new Uint8Array(L.coins.length),
      en: L.enemies.map(e => Object.assign({}, e, { alive: true, dead: 0 })),
      ev: []
    };
  }

  function reset(S, mode) { Object.assign(S, newState(mode)); }

  function clone(S) {
    const n = Object.assign({}, S);
    n.p = Object.assign({}, S.p);
    n.cp = Object.assign({}, S.cp);
    n.taken = S.taken.slice();
    n.en = S.en.map(e => Object.assign({}, e));
    n.ev = [];
    return n;
  }

  function tile(c, r) {
    if (c < 0 || c >= L.W) return 1;
    if (r < 0 || r >= L.H) return 0;
    return L.grid[r][c];
  }
  const solid = (c, r) => tile(c, r) === 1;
  const approach = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);

  function platPos(pl, t) {
    const a = 2 * Math.PI * (t * DT / pl.per) + pl.ph;
    return { x: pl.bx + pl.ax * Math.sin(a), y: pl.by + pl.ay * Math.sin(a) };
  }

  function overlap(a, b, shrink) {
    return a.x < b.x + b.w - shrink && a.x + a.w > b.x + shrink && a.y < b.y + b.h - shrink && a.y + a.h > b.y + shrink;
  }

  function lose(S, reason) {
    S.mode = 'verloren'; S.endT = 0; S.reason = reason;
    S.ev.push({ type: 'lose' });
  }

  function hurt(S, fromX) {
    const p = S.p;
    if (p.inv > 0 || S.mode !== 'spiel') return;
    S.lives--;
    p.inv = 1.5;
    p.vy = -480; p.vx = (p.x + p.w / 2 < fromX ? -1 : 1) * 260;
    p.onGround = false; p.jumping = false; p.on = -1;
    S.ev.push({ type: 'hurt', x: p.x + p.w / 2, y: p.y + p.h / 2 });
    if (S.lives <= 0) lose(S, 'Ein Treffer zu viel – alle drei Lichter sind aus.');
  }

  function step(S, k, pr) {
    S.ev = [];
    if (S.mode === 'start') {
      if (pr.enter) { reset(S, 'spiel'); S.ev.push({ type: 'start' }); }
      return;
    }
    if (S.mode === 'gewonnen' || S.mode === 'verloren') {
      S.endT += DT;
      if (pr.enter && S.endT > 0.3) { reset(S, 'spiel'); S.ev.push({ type: 'start' }); }
      return;
    }

    const p = S.p;
    const tOld = S.t;
    S.t++;
    S.time = Math.max(0, TIME_LIMIT - S.t * DT);
    p.inv = Math.max(0, p.inv - DT);

    // --- Eingabe / Laufen
    const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    if (dir) { p.vx = approach(p.vx, dir * P.MAXV, (p.onGround ? P.ACC_G : P.ACC_A) * DT); p.face = dir; }
    else p.vx = approach(p.vx, 0, (p.onGround ? P.FRIC : P.ACC_A * 0.6) * DT);

    // --- Springen (Puffer + Kojotenzeit, Höhe über Halten)
    if (pr.jump) p.buf = P.BUF;
    if (p.onGround) p.coyote = P.COYOTE; else p.coyote = Math.max(0, p.coyote - DT);
    if (p.buf > 0 && p.coyote > 0) {
      p.vy = -P.JV; p.onGround = false; p.coyote = 0; p.buf = 0; p.on = -1; p.jumping = true;
      S.ev.push({ type: 'jump', x: p.x + p.w / 2, y: p.y + p.h });
    }
    p.buf = Math.max(0, p.buf - DT);
    if (!k.jump && p.jumping && p.vy < -P.JCUT) p.vy = -P.JCUT;
    if (p.vy >= 0) p.jumping = false;
    p.vy = Math.min(P.MAXFALL, p.vy + P.G * DT);

    // --- Mitfahren auf beweglichem Brett
    const platOld = L.plats.map(pl => platPos(pl, tOld));
    const platNew = L.plats.map(pl => platPos(pl, S.t));
    if (p.on >= 0) {
      p.x += platNew[p.on].x - platOld[p.on].x;
      p.y += platNew[p.on].y - platOld[p.on].y;
    }

    // --- Bewegung X
    p.x += p.vx * DT;
    {
      const r0 = Math.floor(p.y / T), r1 = Math.floor((p.y + p.h - 0.01) / T);
      if (p.vx > 0) {
        const c = Math.floor((p.x + p.w) / T);
        for (let r = r0; r <= r1; r++) if (solid(c, r)) { p.x = c * T - p.w - 0.01; p.vx = 0; break; }
      } else if (p.vx < 0) {
        const c = Math.floor(p.x / T);
        for (let r = r0; r <= r1; r++) if (solid(c, r)) { p.x = (c + 1) * T + 0.01; p.vx = 0; break; }
      }
    }

    // --- Bewegung Y
    const prevBottom = p.y + p.h;
    const vyBefore = p.vy;
    p.y += p.vy * DT;
    const wasGround = p.onGround;
    p.onGround = false; p.on = -1;
    {
      const c0 = Math.floor(p.x / T), c1 = Math.floor((p.x + p.w - 0.01) / T);
      if (p.vy > 0) {
        const r = Math.floor((p.y + p.h) / T);
        for (let c = c0; c <= c1; c++) {
          const tt = tile(c, r);
          if (tt === 1 || (tt === 3 && prevBottom <= r * T + 0.5)) { p.y = r * T - p.h; p.vy = 0; p.onGround = true; break; }
        }
      } else if (p.vy < 0) {
        const r = Math.floor(p.y / T);
        for (let c = c0; c <= c1; c++) if (solid(c, r)) { p.y = (r + 1) * T; p.vy = 0; break; }
      }
    }
    if (!p.onGround && p.vy >= 0) {
      for (let i = 0; i < L.plats.length; i++) {
        const o = platOld[i], n = platNew[i], pl = L.plats[i];
        if (p.x + p.w > n.x + 2 && p.x < n.x + pl.w - 2 && prevBottom <= Math.max(o.y, n.y) + 1 && p.y + p.h >= n.y) {
          p.y = n.y - p.h; p.vy = 0; p.onGround = true; p.on = i; break;
        }
      }
    }
    if (p.onGround && !wasGround && vyBefore > 300) S.ev.push({ type: 'land', x: p.x + p.w / 2, y: p.y + p.h });

    // --- Spitzen
    {
      const c0 = Math.floor(p.x / T), c1 = Math.floor((p.x + p.w - 0.01) / T);
      const r0 = Math.floor(p.y / T), r1 = Math.floor((p.y + p.h - 0.01) / T);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        if (tile(c, r) === 2 && overlap(p, { x: c * T + 8, y: r * T + 16, w: T - 16, h: T - 16 }, 0)) {
          if (p.inv <= 0) { hurt(S, c * T + 20); p.vy = -620; }
        }
      }
    }

    // --- Gegner
    for (const e of S.en) {
      if (!e.alive) { e.dead += DT; continue; }
      if (e.type === 'w') {
        const nx = e.x + e.vx * DT;
        const front = e.vx > 0 ? nx + e.w : nx;
        const c = Math.floor(front / T);
        const rBody = Math.floor((e.y + e.h - 1) / T), rFeet = Math.floor((e.y + e.h + 1) / T);
        if (solid(c, rBody) || !solid(c, rFeet)) e.vx = -e.vx; else e.x = nx;
      } else {
        const a = 2 * Math.PI * (S.t * DT / e.per) + e.ph;
        e.x = e.bx + 12 * Math.sin(a * 0.5);
        e.y = e.by + e.amp * Math.sin(a);
      }
      if (S.mode === 'spiel' && overlap(p, e, 4)) {
        if (vyBefore > 0 && prevBottom <= e.y + 14) {
          e.alive = false; e.dead = 0;
          S.score += 50; S.stomps++;
          p.vy = -P.STOMP; p.jumping = true; p.onGround = false; p.on = -1;
          S.ev.push({ type: 'stomp', x: e.x + e.w / 2, y: e.y + e.h / 2, kind: e.type });
        } else hurt(S, e.x + e.w / 2);
      }
    }

    // --- Funken
    const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
    for (let i = 0; i < L.coins.length; i++) {
      if (S.taken[i]) continue;
      const c = L.coins[i];
      if (Math.abs(c.x - pcx) < 24 && Math.abs(c.y - pcy) < 28) {
        S.taken[i] = 1; S.sparks++; S.score += 10;
        S.ev.push({ type: 'coin', x: c.x, y: c.y });
      }
    }

    // --- Kontrollpunkte
    for (let i = S.cpIdx + 1; i < L.checkpoints.length; i++) {
      const cp = L.checkpoints[i];
      if (pcx >= cp.x + 10 && p.y + p.h <= cp.y + 4) {
        S.cpIdx = i; S.cp = { x: cp.x + 7, y: cp.y - p.h };
        S.ev.push({ type: 'checkpoint', x: cp.x + 20, y: cp.y - 60 });
      }
    }

    // --- Absturz
    if (S.mode === 'spiel' && p.y > L.H * T + 80) {
      S.lives--;
      S.ev.push({ type: 'fall', x: pcx, y: L.H * T });
      if (S.lives <= 0) lose(S, 'In die Tiefe gefallen – alle drei Lichter sind aus.');
      else {
        p.x = S.cp.x; p.y = S.cp.y; p.vx = 0; p.vy = 0; p.inv = 1.5; p.onGround = true; p.on = -1; p.jumping = false;
        S.ev.push({ type: 'respawn', x: p.x + p.w / 2, y: p.y + p.h / 2 });
      }
    }

    // --- Ziel
    if (S.mode === 'spiel' && overlap(p, L.goal, 0)) {
      S.bonus = Math.ceil(S.time) * 5 + S.lives * 100;
      S.score += S.bonus;
      S.mode = 'gewonnen'; S.endT = 0;
      S.ev.push({ type: 'win', x: L.goal.x + L.goal.w / 2, y: L.goal.y });
    }

    // --- Zeit
    if (S.mode === 'spiel' && S.time <= 0) lose(S, 'Die Zeit ist abgelaufen – das Fest ist vorbei.');
  }

  // Eine Eingabe "taste" (z. B. "ArrowRight+Space") in Tastenzustand übersetzen
  function parseKeys(taste) {
    const k = { left: false, right: false, jump: false, enter: false };
    const raw = String(taste == null ? '' : taste);
    if (raw === ' ') { k.jump = true; return k; }
    for (let tok of raw.split(/[+,]/)) {
      tok = tok.trim().toLowerCase();
      if (['arrowleft', 'left', 'links', 'a', 'keya'].includes(tok)) k.left = true;
      else if (['arrowright', 'right', 'rechts', 'd', 'keyd'].includes(tok)) k.right = true;
      else if (['arrowup', 'up', 'w', 'keyw', 'space', 'spacebar', 'leertaste', 'jump', 'sprung', 'springen', 'spring'].includes(tok)) k.jump = true;
      else if (['enter', 'return', 'start', 'r', 'keyr', 'neustart', 'restart'].includes(tok)) k.enter = true;
    }
    return k;
  }

  // Führt eine Eingabe über n Schritte aus. Neue Eingabe = Tasten frisch gedrückt.
  function runTask(S, k, steps, fresh, prevIn) {
    let prev = fresh ? { left: false, right: false, jump: false, enter: false } : prevIn;
    const evs = [];
    for (let i = 0; i < steps; i++) {
      const pr = { left: k.left && !prev.left, right: k.right && !prev.right, jump: k.jump && !prev.jump, enter: k.enter && !prev.enter };
      step(S, k, pr);
      for (const e of S.ev) evs.push(e);
      prev = k;
    }
    return evs;
  }

  function msToSteps(ms) { return Math.max(1, Math.round((+ms || 0) / (1000 / 60))); }

  function publicState(S) {
    return {
      status: S.mode,
      position: { x: Math.round(S.p.x), y: Math.round(S.p.y) },
      x: Math.round(S.p.x), y: Math.round(S.p.y),
      leben: S.lives, punkte: S.score,
      funken: S.sparks, funken_gesamt: L.coins.length,
      besiegt: S.stomps,
      zeit_rest_s: Math.ceil(S.time),
      ziel_x: L.goal.x,
      fortschritt_prozent: Math.min(100, Math.round(100 * S.p.x / L.goal.x)),
      gewonnen: S.mode === 'gewonnen', verloren: S.mode === 'verloren'
    };
  }

  const api = { L, DT, P, TIME_LIMIT, newState, reset, clone, step, parseKeys, runTask, msToSteps, publicState, platPos };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LaternSim = api;
})(this);
