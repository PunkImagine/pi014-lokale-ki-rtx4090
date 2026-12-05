/* GLOWFALL – Spiellogik: Physikalik,/entities, Zustandsmaschine, Test-API */
(function (global) {
  'use strict';

  var L = global.LEVEL, U = global.U;
  var Input = U.Input, Audio = U.Audio;

  var STEP = 1 / 120;
  var P = { w: 34, h: 46 };

  var PHYS = {
    gravity: 2000, maxFall: 940,
    runMax: 340, accelG: 3000, accelA: 2100,
    frictionG: 3400, frictionA: 700,
    jumpV: 720, doubleJumpV: 660,
    coyote: 0.10, buffer: 0.12, cutFactor: 0.5, cutGrace: 0.12, cutHold: 0.45
  };

  var game = {
    status: 'start',          // start | playing | paused | won | lost
    time: 0, score: 0, lives: L.RULES.lives,
    crystals: 0, needed: L.RULES.neededCrystals,
    shake: 0, freeze: 0, flash: 0, hurtFlash: 0,
    cam: { x: 0, y: 0 },
    particles: [], popups: [], dust: [],
    checkpoint: { x: L.SPAWN.x, y: L.SPAWN.y },
    finalScore: 0, bonus: { time: 0, lives: 0, crystal: 0 },
    gateHint: 0, deaths: 0, stomps: 0,
    started: false, elapsedFrames: 0
  };

  var player = null;
  var solids = [], movers = [], spikes = [], crystals = [], crawlers = [], checkpoints = [], gate = null;
  var decor = [];

  // ---------------------------------------------------------------- Aufbau
  function buildWorld() {
    solids = L.SOLIDS.map(function (s) { return { x: s.x, y: s.y, w: s.w, h: s.h, id: s.id, kind: s.kind || 'rock' }; });
    movers = L.MOVERS.map(function (m) {
      return { id: m.id, x: m.x, y: m.y, w: m.w, h: m.h, bx: m.x, by: m.y, dx: 0, dy: 0, axis: m.axis, amp: m.amp, period: m.period, phase: m.phase };
    });
    spikes = L.SPIKES.map(function (s) { return { x: s.x, y: s.y, w: s.w, h: s.h }; });
    crystals = L.CRYSTALS.map(function (c) { return { x: c.x, y: c.y, taken: false, t: Math.random() * 6.28 }; });
    crawlers = L.CRAWLERS.map(function (c) {
      return { x: (c.x1 + c.x2) / 2, y: c.y - 30, w: 40, h: 30, x1: c.x1, x2: c.x2, speed: c.speed, dir: c.dir, alive: true, anim: Math.random() * 6, squash: 0 };
    });
    checkpoints = L.CHECKPOINTS.map(function (c) { return { x: c.x, y: c.y, on: false, t: 0 }; });
    checkpoints[0].on = true;
    gate = { x: L.GATE.x, y: L.GATE.y, w: L.GATE.w, h: L.GATE.h, t: 0, pulse: 0 };
    player = {
      x: L.SPAWN.x, y: L.SPAWN.y, w: P.w, h: P.h, vx: 0, vy: 0,
      onGround: false, onPlat: null, coyote: 0, buffer: 0, jumps: 0, jumpHeld: 0, cutTimer: 0,
      face: 1, invuln: 0, squash: 1, anim: 0, alive: true, trail: []
    };
    game.checkpoint = { x: L.SPAWN.x, y: L.SPAWN.y };
    decor = [];
    for (i = 0; i < 90; i++) {
      decor.push({ x: U.rand(-100, L.WORLD.w + 100), y: U.rand(80, L.WORLD.h - 60), r: U.rand(1.2, 3.4), p: U.rand(0, 6.28), s: U.rand(0.25, 0.9), layer: U.rand(0.3, 0.8) });
    }
  }
  var i;

  function resetGame() {
    buildWorld();
    game.time = 0; game.score = 0; game.lives = L.RULES.lives; game.crystals = 0;
    game.shake = 0; game.freeze = 0; game.flash = 0; game.hurtFlash = 0;
    game.particles = []; game.popups = [];
    game.finalScore = 0; game.gateHint = 0; game.deaths = 0; game.stomps = 0;
    game.cam.x = U.clamp(player.x - 640, 0, L.WORLD.w - 1280);
    game.cam.y = U.clamp(player.y - 360, 0, L.WORLD.h - 720);
    game.status = 'playing';
  }

  // ---------------------------------------------------------------- Helfer
  function rects(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function allSolids() {
    var all = solids.slice();
    for (var k = 0; k < movers.length; k++) all.push(movers[k]);
    return all;
  }

  function addParticle(o) {
    if (game.particles.length > 420) game.particles.shift();
    game.particles.push({
      x: o.x, y: o.y, vx: o.vx || 0, vy: o.vy || 0, life: o.life || 0.5, max: o.life || 0.5,
      size: o.size || 3, col: o.col || '140,240,255', grav: o.grav === undefined ? 600 : o.grav,
      shape: o.shape || 'dot', spin: o.spin || 0, rot: 0
    });
  }

  function burst(x, y, n, col, spd, life, size) {
    for (var k = 0; k < n; k++) {
      var a = U.rand(0, 6.283), s = U.rand(spd * 0.35, spd);
      addParticle({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.25, life: U.rand(life * 0.6, life), col: col, size: U.rand(size * 0.5, size), grav: 500 });
    }
  }

  function popup(x, y, text, col, big) {
    game.popups.push({ x: x, y: y, text: text, col: col || '180,255,240', life: big ? 1.5 : 1.0, max: big ? 1.5 : 1.0, big: !!big });
  }

  function shake(v) { game.shake = Math.min(26, game.shake + v); }

  // ---------------------------------------------------------------- Spieler
  function updatePlayer(dt) {
    var p = player;
    var left = Input.down.left, right = Input.down.right;
    var accel = p.onGround ? PHYS.accelG : PHYS.accelA;

    if (left && !right) { p.vx -= accel * dt; p.face = -1; }
    else if (right && !left) { p.vx += accel * dt; p.face = 1; }
    else {
      var fr = (p.onGround ? PHYS.frictionG : PHYS.frictionA) * dt;
      if (Math.abs(p.vx) <= fr) p.vx = 0; else p.vx -= Math.sign(p.vx) * fr;
    }
    p.vx = U.clamp(p.vx, -PHYS.runMax, PHYS.runMax);

    // Sprungfenster
    if (p.onGround) { p.coyote = PHYS.coyote; p.jumps = 0; }
    else p.coyote -= dt;
    if (Input.consumePressed('jump')) p.buffer = PHYS.buffer;
    else p.buffer -= dt;

    if (p.buffer > 0) {
      if (p.coyote > 0) {
        p.vy = -PHYS.jumpV; p.jumps = 1; p.buffer = 0; p.coyote = 0; p.onGround = false;
        p.jumpHeld = 0; p.cutTimer = 0;
        p.squash = 0.72; Audio.play('jump', { volume: 0.5, rate: 1 });
        burst(p.x + p.w / 2, p.y + p.h, 8, '150,230,255', 220, 0.35, 4);
      } else if (p.jumps < 2) {
        p.vy = -PHYS.doubleJumpV; p.jumps = 2; p.buffer = 0; p.squash = 0.7;
        p.jumpHeld = 0; p.cutTimer = 0;
        Audio.play('jump', { volume: 0.42, rate: 1.32 });
        for (var k = 0; k < 12; k++) {
          var a = (k / 12) * 6.283;
          addParticle({ x: p.x + p.w / 2 + Math.cos(a) * 18, y: p.y + p.h / 2 + Math.sin(a) * 14, vx: Math.cos(a) * 160, vy: Math.sin(a) * 120, life: 0.4, col: '180,255,220', size: 3.5, grav: 60 });
        }
      }
    }
    /* Sprungabbruch (variable Sprunghoehe): erst wirksam, wenn Sprungtaste
       laenger als cutGrace losgelassen bleibt. Dadurch bleibt ein voller Sprung
       auch erhalten, wenn die Taste in kurzen Stoesen gehalten wird
       (z. B. getaktete Eingaben aus dem automatischen Playtest). */
    if (Input.consumeReleased('jump')) p.cutTimer = PHYS.cutGrace;
    if (p.cutTimer > 0) {
      if (Input.down.jump) { p.cutTimer = 0; }
      else {
        p.cutTimer -= dt;
        if (p.cutTimer <= 0 && p.jumpHeld < PHYS.cutHold && p.vy < -350) p.vy *= PHYS.cutFactor;
      }
    }
    if (p.jumps > 0 && Input.down.jump) p.jumpHeld += dt;

    p.vy += PHYS.gravity * dt;
    if (p.vy > PHYS.maxFall) p.vy = PHYS.maxFall;

    var list = allSolids();

    // horizontal
    p.x += p.vx * dt;
    for (var s = 0; s < list.length; s++) {
      var b = list[s];
      if (!rects(p, b)) continue;
      if (p.vx > 0) p.x = b.x - p.w; else if (p.vx < 0) p.x = b.x + b.w;
      p.vx = 0;
    }
    // vertikal
    p.y += p.vy * dt;
    var wasAir = !p.onGround;
    p.onGround = false; var plat = null;
    for (var s2 = 0; s2 < list.length; s2++) {
      var c = list[s2];
      if (!rects(p, c)) continue;
      if (p.vy >= 0) {
        p.y = c.y - p.h; p.vy = 0; p.onGround = true;
        plat = c.id && c.axis ? c : null;
      } else { p.y = c.y + c.h; p.vy = 40; }
    }
    if (p.onGround && wasAir) {
      p.squash = 1.32;
      burst(p.x + p.w / 2, p.y + p.h, 7, '130,210,235', 190, 0.3, 3.5);
    }
    p.onPlat = plat;
    p.squash = U.lerp(p.squash, 1, 1 - Math.pow(0.001, dt));
    p.anim += dt * (2 + Math.abs(p.vx) / 60);

    // Spur / Leuchtspuren
    p.trail.unshift({ x: p.x + p.w / 2, y: p.y + p.h / 2, a: 1 });
    if (p.trail.length > 10) p.trail.pop();
    for (var t = 0; t < p.trail.length; t++) p.trail[t].a *= 0.82;

    if (p.invuln > 0) p.invuln -= dt;
  }

  // ---------------------------------------------------------------- Welt
  function updateMovers(dt) {
    for (var m = 0; m < movers.length; m++) {
      var mv = movers[m];
      var t = game.time;
      var off = Math.sin((t / mv.period) * 6.283 + mv.phase) * mv.amp;
      var nx = mv.bx + (mv.axis === 'x' ? off : 0);
      var ny = mv.by + (mv.axis === 'y' ? off : 0);
      mv.dx = nx - mv.x; mv.dy = ny - mv.y; mv.x = nx; mv.y = ny;
      if (player.onPlat === mv && player.onGround) { player.x += mv.dx; player.y += mv.dy; }
      if (Math.abs(mv.dy) > 0.4 && Math.random() < 0.15) {
        addParticle({ x: mv.x + U.rand(0, mv.w), y: mv.y + mv.h, vx: 0, vy: 30, life: 0.7, col: '120,200,255', size: 2, grav: 20 });
      }
    }
  }

  function updateCrawlers(dt) {
    for (var k = 0; k < crawlers.length; k++) {
      var c = crawlers[k];
      if (!c.alive) { c.squash += dt; continue; }
      c.x += c.dir * c.speed * dt;
      if (c.x < c.x1) { c.x = c.x1; c.dir = 1; }
      if (c.x + c.w > c.x2) { c.x = c.x2 - c.w; c.dir = -1; }
      c.anim += dt * 6;
      if (Math.random() < 0.06) addParticle({ x: c.x + c.w / 2, y: c.y + c.h - 2, vx: U.rand(-20, 20), vy: -30, life: 0.5, col: '255,150,90', size: 2, grav: 40 });

      if (player.invuln <= 0 && rects(player, c)) {
        var feet = player.y + player.h;
        if (player.vy > 80 && feet - c.y < 26) {
          c.alive = false; c.squash = 0;
          player.vy = -520; player.jumps = 1; player.squash = 0.75;
          game.score += 150; game.stomps++;
          popup(c.x + c.w / 2, c.y - 10, '+150', '255,210,120');
          burst(c.x + c.w / 2, c.y + c.h / 2, 20, '255,170,90', 320, 0.55, 5);
          shake(9); game.freeze = 0.07; Audio.play('stomp', { volume: 0.5, rate: 0.85 });
        } else {
          hurt(c.x + c.w / 2 < player.x + player.w / 2 ? 1 : -1);
        }
      }
    }
  }

  function hurt(knock) {
    var p = player;
    game.lives--; game.deaths++;
    game.hurtFlash = 1; shake(16); game.freeze = 0.09;
    Audio.play('hit', { volume: 0.6 });
    burst(p.x + p.w / 2, p.y + p.h / 2, 26, '255,90,110', 340, 0.6, 5);
    if (game.lives <= 0) { lose(); return; }
    p.invuln = 1.7;
    p.vx = knock * 320; p.vy = -420;
    popup(p.x + p.w / 2, p.y - 6, '-1 Leben', '255,120,130');
  }

  function respawn() {
    var p = player;
    p.x = game.checkpoint.x; p.y = game.checkpoint.y;   // checkpoint.y = Spawn-Oberkante
    p.vx = 0; p.vy = 0; p.invuln = 1.8; p.onGround = false; p.trail = [];
    p.jumps = 0; p.buffer = 0; p.coyote = 0; p.jumpHeld = 0; p.cutTimer = 0; p.squash = 1;
    burst(p.x + p.w / 2, p.y + p.h / 2, 22, '120,220,255', 260, 0.6, 4);
  }

  function updatePickups(dt) {
    var p = player;
    for (var k = 0; k < crystals.length; k++) {
      var c = crystals[k];
      if (c.taken) continue;
      c.t += dt * 2.2;
      var box = { x: c.x - 20, y: c.y - 20, w: 40, h: 40 };
      if (rects(p, box)) {
        c.taken = true; game.crystals++; game.score += 100;
        Audio.play('coin', { volume: 0.5, rate: 1 + game.crystals * 0.05 });
        popup(c.x, c.y - 16, '+100', '170,255,230');
        burst(c.x, c.y, 18, '160,255,230', 260, 0.6, 4);
        game.flash = 0.25;
        if (game.crystals === game.needed) popup(1280 * 0.5 + game.cam.x, game.cam.y + 120, 'Das Resonanztor ist offen!', '190,255,220', true);
      }
    }
    for (var s = 0; s < spikes.length; s++) {
      var sp = spikes[s];
      if (rects(p, { x: sp.x + 4, y: sp.y - 16, w: sp.w - 8, h: 20 }) && p.invuln <= 0) {
        hurt(p.x + p.w / 2 < sp.x + sp.w / 2 ? -1 : 1);
      }
    }
    for (var cp = 0; cp < checkpoints.length; cp++) {
      var q = checkpoints[cp];
      q.t += dt;
      if (!q.on && rects(p, { x: q.x - 52, y: q.y - 130, w: 104, h: 172 })) {
        q.on = true; game.checkpoint = { x: q.x - p.w / 2, y: q.y };
        Audio.play('ui', { volume: 0.45, rate: 1.4 });
        popup(q.x, q.y - 120, 'Kontrollpunkt aktiv', '190,255,210');
        burst(q.x, q.y - 60, 24, '150,255,200', 240, 0.8, 4);
      }
    }
  }

  function updateGate(dt) {
    gate.t += dt;
    var open = game.crystals >= game.needed;
    gate.pulse = U.lerp(gate.pulse, open ? 1 : 0, 1 - Math.pow(0.05, dt));
    game.gateHint -= dt;
    if (rects(player, { x: gate.x, y: gate.y - gate.h, w: gate.w, h: gate.h })) {
      if (open) win();
      else if (game.gateHint <= 0) {
        game.gateHint = 1.6;
        popup(gate.x + gate.w / 2, gate.y - gate.h - 14, 'Gesucht: ' + (game.needed - game.crystals) + ' Klangstein(e)', '255,170,150', true);
        Audio.play('ui', { volume: 0.4, rate: 0.7 });
      }
    }
  }

  function updateParticles(dt) {
    var ps = game.particles;
    for (var k = ps.length - 1; k >= 0; k--) {
      var p = ps[k];
      p.life -= dt;
      if (p.life <= 0) { ps.splice(k, 1); continue; }
      p.vy += p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
    var pp = game.popups;
    for (var j = pp.length - 1; j >= 0; j--) {
      var o = pp[j];
      o.life -= dt; o.y -= 34 * dt;
      if (o.life <= 0) pp.splice(j, 1);
    }
  }

  function updateCamera(dt) {
    var tx = player.x + player.w / 2 + player.vx * 0.28 - 640;
    var ty = player.y + player.h / 2 - 380;
    var k = 1 - Math.pow(0.0016, dt);
    game.cam.x = U.lerp(game.cam.x, tx, k);
    game.cam.y = U.lerp(game.cam.y, ty, k);
    game.cam.x = U.clamp(game.cam.x, 0, L.WORLD.w - 1280);
    game.cam.y = U.clamp(game.cam.y, -40, L.WORLD.h - 720);
  }

  // ---------------------------------------------------------------- Ende
  function win() {
    if (game.status !== 'playing') return;
    game.status = 'won';
    game.bonus.crystal = (game.crystals - game.needed) * 120;
    game.bonus.time = Math.max(0, Math.round(700 - game.time * 3));
    game.bonus.lives = game.lives * 250;
    game.finalScore = game.score + game.bonus.crystal + game.bonus.time + game.bonus.lives;
    game.flash = 1; shake(10);
    Audio.play('win', { volume: 0.7 });
    for (var k = 0; k < 90; k++) {
      addParticle({ x: gate.x + gate.w / 2 + U.rand(-60, 60), y: gate.y - U.rand(0, gate.h), vx: U.rand(-260, 260), vy: U.rand(-420, -80), life: U.rand(0.8, 1.8), col: '150,255,230', size: U.rand(2, 6), grav: 300 });
    }
  }

  function lose() {
    if (game.status !== 'playing') return;
    game.status = 'lost';
    game.finalScore = game.score;
    shake(22); game.hurtFlash = 1;
    Audio.play('lose', { volume: 0.7 });
  }

  // ---------------------------------------------------------------- Schritt
  function step(dt) {
    if (game.status !== 'playing') { updateParticles(dt); return; }
    game.time += dt;
    updateMovers(dt);
    updatePlayer(dt);
    if (player.y > L.WORLD.deathY) {
      game.lives--; game.deaths++; game.hurtFlash = 1; shake(14);
      Audio.play('hit', { volume: 0.55, rate: 0.8 });
      if (game.lives <= 0) { lose(); return; }
      popup(game.checkpoint.x, game.checkpoint.y - 120, 'Sturz! -1 Leben', '255,120,130');
      respawn();
    }
    updateCrawlers(dt);
    updatePickups(dt);
    updateGate(dt);
    updateParticles(dt);
    updateCamera(dt);
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 42);
    if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 2.4);
    if (game.hurtFlash > 0) game.hurtFlash = Math.max(0, game.hurtFlash - dt * 2.0);
  }

  // uebergreifender Loop (auch auf den Screens)
  function ambient(dt) {
    for (var d = 0; d < decor.length; d++) {
      var o = decor[d];
      o.p += dt * o.s;
      o.y -= dt * 8 * o.layer;
      if (o.y < -20) o.y = L.WORLD.h - 20;
    }
  }

  // ---------------------------------------------------------------- Screens
  function showScreen(name) {
    var s = document.getElementById('screenStart');
    var e = document.getElementById('screenEnd');
    if (s) s.classList.toggle('hide', name !== 'start');
    if (e) {
      e.classList.toggle('hide', name !== 'won' && name !== 'lost');
      if (name === 'won' || name === 'lost') global.Render.fillEndScreen(e, game, name);
    }
  }

  var lastStatus = null;
  function syncUI() {
    if (game.status === lastStatus) return;
    lastStatus = game.status;
    if (game.status === 'playing') showScreen('none');
    else showScreen(game.status);
  }

  function handleMenuInput() {
    var st = game.status;

    if (st === 'start' || st === 'won' || st === 'lost') {
      var any = Input.consumePressed('enter') || Input.consumePressed('restart') ||
        Input.consumePressed('jump') || Input.consumePressed('left') ||
        Input.consumePressed('right') || Input.consumePressed('down');
      if (any) { Audio.unlock(); Audio.play('ui', { volume: 0.5 }); resetGame(); }
      return;
    }

    if (st === 'playing') {
      // hier werden KEINE Bewegungs-/Sprungeingaben verbraucht, sonst fehlt
      // sie im eigentlichen Spieler-Update (wichtig auch fuer __game.input)
      if (Input.consumePressed('pause')) { game.status = 'paused'; }
      else if (Input.consumePressed('restart')) { Audio.play('ui', { volume: 0.4 }); resetGame(); }
      else if (Input.consumePressed('mute')) { Audio.muted = !Audio.muted; }
      return;
    }

    if (st === 'paused') {
      var any2 = Input.consumePressed('enter') || Input.consumePressed('restart') ||
        Input.consumePressed('jump') || Input.consumePressed('pause');
      if (any2) { game.status = 'playing'; Audio.unlock(); }
      if (Input.consumePressed('mute')) Audio.muted = !Audio.muted;
    }
  }

  // ---------------------------------------------------------------- Loop
  var last = 0, acc = 0;
  function frame(now) {
    if (!last) last = now;
    var real = Math.min(0.05, (now - last) / 1000);
    last = now;
    handleMenuInput();
    ambient(real);
    if (game.freeze > 0) { game.freeze -= real; }
    else {
      acc += real;
      var guard = 0;
      while (acc >= STEP && guard < 20) { step(STEP); acc -= STEP; guard++; }
      if (acc > STEP * 20) acc = 0;
    }
    global.Render.draw(game, player, { solids: solids, movers: movers, spikes: spikes, crystals: crystals, crawlers: crawlers, checkpoints: checkpoints, gate: gate, decor: decor });
    syncUI();
    Input.endFrame();
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- Test-API
  var pending = [];
  function press(name) { Input.set(Input.normalize(name), true); }
  function release(name) { Input.set(Input.normalize(name), false); }

  window.__game = {
    version: 1,
    state: function () {
      return {
        status: game.status,
        state: game.status,
        player: {
          x: Math.round(player.x + player.w / 2), y: Math.round(player.y + player.h / 2),
          vx: Math.round(player.vx), vy: Math.round(player.vy),
          onGround: player.onGround, jumps: player.jumps, invuln: +player.invuln.toFixed(2)
        },
        lives: game.lives, score: game.score, finalScore: game.finalScore,
        crystals: game.crystals, crystalsTotal: crystals.length, needed: game.needed,
        time: +game.time.toFixed(2), deaths: game.deaths, stomps: game.stomps,
        camera: { x: Math.round(game.cam.x), y: Math.round(game.cam.y) },
        movers: movers.map(function (m) { return { x: Math.round(m.x), y: Math.round(m.y), w: m.w, h: m.h }; }),
        crawlers: crawlers.map(function (c) { return { x: Math.round(c.x), y: Math.round(c.y), alive: c.alive }; }),
        goal: L.RULES.hint,
        particles: game.particles.length
      };
    },
    input: function (taste, ms) {
      var l = Input.normalize(taste);
      if (l === null) return Promise.resolve(window.__game.state());
      Audio.unlock();
      press(l);
      var wait = Math.max(0, ms || 0);
      return new Promise(function (res) {
        var id = setTimeout(function () {
          release(l);
          var idx = pending.indexOf(id); if (idx >= 0) pending.splice(idx, 1);
          res(window.__game.state());
        }, wait);
        pending.push(id);
      });
    },
    press: press, release: release,
    start: function () { if (game.status !== 'playing') resetGame(); return window.__game.state(); },
    restart: function () { resetGame(); return window.__game.state(); },
    info: { controls: 'Pfeile / A D = laufen, Space / W / Pfeil hoch = springen (Doppelsprung), R = Neustart, P = Pause, M = Ton', level: 'Die Kammern von Lumen', world: L.WORLD }
  };

  // Start
  buildWorld();
  game.status = 'start';
  showScreen('start');
  Audio.preload();
  requestAnimationFrame(frame);
})(window);
