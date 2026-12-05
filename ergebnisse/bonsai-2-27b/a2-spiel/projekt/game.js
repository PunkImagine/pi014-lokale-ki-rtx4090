/* ============================================================
   BLIKS' RETTUNGSSPRINT - 2D-Platformer (1280x720, Phaser 3)
   Teil 1: Audio, Zustand, Input, Texturen, Level-Daten
   ============================================================ */
  'use strict';

  var W = 1280, H = 720;
  var WORLD_W = 15500, GROUND_Y = 600, GRAV = 1800, SPEED = 240, JUMPV = 850;
  var DEATH_Y = 790, START_X = 167, START_Y = 577;
  var GAP_W = 180;
  var SPIKES = [1500, 2450, 3400, 4350, 5300, 6250, 7200, 8150, 9100, 10050, 11000, 11950, 12900, 13850];
  var EXIT_X = 14820;

  /* ---------- Audio (vendor/sfx) ---------- */
  var SFX = (function () {
    var ctx = null, cache = {}, F = { gewinn: 660, klick: 1150, muenze: 960, sprung: 420, treffer: 740, verlust: 130 };
    function ck() {
      if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
      if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { } }
      return ctx;
    }
    function beep(n, v) {
      var c = ck(); if (!c) return;
      try {
        var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
        o.type = 'triangle';
        o.frequency.setValueAtTime(F[n] || 440, t);
        if (n === 'gewinn') { o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(1040, t + 0.14); }
        if (n === 'verlust') { o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.45); }
        g.gain.setValueAtTime(v === undefined ? 0.16 : v, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.5);
      } catch (e) { }
    }
    ['sprung', 'muenze', 'treffer', 'klick', 'gewinn', 'verlust'].forEach(function (n) {
      try {
        var c = ck(); if (!c) return;
        fetch('vendor/sfx/' + n + '.ogg')
          .then(function (r) { return r.arrayBuffer(); })
          .then(function (ab) { return c.decodeAudioData(ab); })
          .then(function (b) { cache[n] = b; });
      } catch (e) { }
    });
    return {
      play: function (n, v) {
        var c = ck(); if (!c) return;
        var b = cache[n];
        if (!b) { beep(n, v); return; }
        try {
          var s = c.createBufferSource(); s.buffer = b;
          var g = c.createGain(); g.gain.value = v === undefined ? 0.55 : v;
          s.connect(g); g.connect(c.destination); s.start(0);
        } catch (e) { }
      },
      wake: function () { ck(); }
    };
  })();

  /* ---------- Globaler Spielzustand ---------- */
  var G = { status: 'start', x: START_X, y: START_Y, lives: 3, coins: 0, score: 0 };
  var currentScene = null;
  var rightUntil = 0, leftUntil = 0, lastJumpT = 0, coyoteUntil = 0, shakeT = 0;

  function resetState() {
    G.status = 'start'; G.x = START_X; G.y = START_Y; G.lives = 3; G.coins = 0; G.score = 0;
    rightUntil = leftUntil = lastJumpT = coyoteUntil = 0;
  }
  function nowT() { return currentScene ? currentScene.time.now : 0; }
  function setLives(n) { G.lives = n; }

  /* ---------- window.__game ---------- */
  window.__game = {
    state: function () {
      return { x: G.x, y: G.y, lives: G.lives, coins: G.coins, score: G.score, status: G.status };
    },
    input: function (taste, ms) {
      if (currentScene === null) return;
      if (G.status !== 'play') {
        var k = taste || '';
        if (k === 'Enter' || k === 'r' || k === 'R' || k === ' ' || k === 'Space' || k === 'ArrowUp') {
          SFX.wake(); SFX.play('klick', 0.25);
          if (G.status === 'start') { currentScene.scene.start('Play'); }
          else if (G.status === 'win' || G.status === 'lose') { currentScene.scene.start('Start'); }
        }
        return;
      }
      var t = nowT();
      if (taste === 'd' || taste === 'ArrowRight') { rightUntil = t + (ms || 0); }
      else if (taste === 'a' || taste === 'ArrowLeft') { leftUntil = t + (ms || 0); }
      else if (taste === ' ' || taste === 'Space' || taste === 'ArrowUp') {
        if (t - lastJumpT > 150) { lastJumpT = t; doJump(); }
      }
    },
    restart: function () {
      if (currentScene === null) return;
      if (currentScene.key !== 'Start') currentScene.scene.start('Start');
      resetState();
    }
  };

  /* ---------- Texturen ---------- */
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w - r, y, r, 0, Math.PI / 2);
    g.lineTo(x + w, y + h - r); g.arc(x + w, y + h - r, r, Math.PI / 2, Math.PI);
    g.lineTo(x + r, y + h); g.arc(x + r, y + h, r, Math.PI, 1.5 * Math.PI);
    g.lineTo(x, y + r); g.arc(x, y + r, r, 1.5 * Math.PI, 2 * Math.PI);
    g.closePath();
  }
  function makeTextures(s) {
    if (s.textures.has('sky')) return;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0e1030'); grad.addColorStop(0.6, '#13163c'); grad.addColorStop(1, '#1a1e4a');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,235,0.3)';
    for (var i = 0; i < 160; i++) {
      var sx = (i * 373) % W, sy = (i * 197) % H;
      g.beginPath(); g.arc(sx, sy, (i % 4) ? 1 : 2, 0, 6.283); g.fill();
    }
    g.fillStyle = '#d8d6c0'; g.beginPath(); g.arc(1080, 100, 30, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(160,160,150,0.25)';
    g.beginPath(); g.arc(1090, 90, 7, 0, 6.283); g.fill();
    g.beginPath(); g.arc(1072, 110, 4, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.2)';
    g.beginPath(); g.arc(1096, 112, 3, 0, 6.283); g.fill();
    s.textures.add('sky', c.toDataURL());

    if (s.textures.has('hills')) return;
    var c2 = document.createElement('canvas'); c2.width = W; c2.height = H;
    var g2 = c2.getContext('2d');
    g2.clearRect(0, 0, W, H);
    hillBand(g2, 560, 40, 0, '#1b1f40');
    hillBand(g2, 600, 55, 0.7, '#232755');
    s.textures.add('hills', c2.toDataURL());

    if (s.textures.has('player')) return;
    var c3 = document.createElement('canvas'); c3.width = 44; c3.height = 56;
    var g3 = c3.getContext('2d');
    g3.fillStyle = 'rgba(0,0,0,0.35)'; rr(g3, 15, 50, 14, 4, 2); g3.fill();
    g3.fillStyle = '#ff6b6b'; g3.fillRect(21, 0, 2, 9);
    g3.fillStyle = '#ff9d9d'; g3.beginPath(); g3.arc(22, 1, 3.5, 0, 6.283); g3.fill();
    g3.strokeStyle = '#1e2b55'; g3.lineWidth = 3;
    g3.fillStyle = '#5ad6ff'; g3.beginPath(); g3.arc(22, 16, 14, 0, 6.283); g3.fill(); g3.stroke();
    g3.fillStyle = '#ffffff'; g3.beginPath(); g3.arc(22, 16, 7.5, 0, 6.283); g3.fill();
    g3.fillStyle = '#0a1230'; g3.beginPath(); g3.arc(22, 16, 3.5, 0, 6.283); g3.fill();
    g3.fillStyle = 'rgba(255,255,255,0.5)'; g3.beginPath(); g3.arc(19, 13, 2.2, 0, 6.283); g3.fill();
    g3.fillStyle = '#43c1f0'; g3.fillRect(9, 31, 26, 22);
    g3.strokeStyle = '#1e2b55'; g3.lineWidth = 3; rr(g3, 9, 31, 26, 22, 6); g3.stroke();
    g3.fillStyle = '#10204a'; rr(g3, 13, 35, 18, 12, 3); g3.fill();
    g3.fillStyle = '#4ad8ff'; g3.beginPath(); g3.arc(22, 40, 3, 0, 6.283); g3.fill();
    g3.fillStyle = '#2e7cc0'; g3.fillRect(6, 36, 4, 12);
    g3.fillStyle = '#2e7cc0'; g3.fillRect(34, 36, 4, 12);
    g3.fillStyle = '#2a6ea8'; rr(g3, 14, 52, 6, 4, 2); g3.fill();
    g3.fillStyle = '#2a6ea8'; rr(g3, 24, 52, 6, 4, 2); g3.fill();
    s.textures.add('player', c3.toDataURL());

    if (s.textures.has('coin')) return;
    var c4 = document.createElement('canvas'); c4.width = 24; c4.height = 24;
    var g4 = c4.getContext('2d');
    g4.fillStyle = '#7a5a00'; g4.beginPath(); g4.arc(12, 12, 12, 0, 6.283); g4.fill();
    g4.fillStyle = '#ffd24a'; g4.beginPath(); g4.arc(12, 12, 10, 0, 6.283); g4.fill();
    g4.fillStyle = '#b89200'; g4.beginPath(); g4.arc(12, 12, 7, 0, 6.283); g4.fill();
    g4.fillStyle = '#ffe08a'; g4.beginPath(); g4.arc(12, 12, 4, 0, 6.283); g4.fill();
    g4.fillStyle = 'rgba(255,255,255,0.4)'; g4.beginPath(); g4.arc(9, 9, 2, 0, 6.283); g4.fill();
    s.textures.add('coin', c4.toDataURL());

    if (s.textures.has('spike')) return;
    var c5 = document.createElement('canvas'); c5.width = 64; c5.height = 40;
    var g5 = c5.getContext('2d');
    g5.fillStyle = '#3d4666'; g5.beginPath(); g5.moveTo(0, 40); g5.lineTo(32, 2); g5.lineTo(64, 40); g5.closePath(); g5.fill();
    g5.fillStyle = '#55628a'; g5.beginPath(); g5.moveTo(6, 40); g5.lineTo(32, 12); g5.lineTo(58, 40); g5.closePath(); g5.fill();
    g5.fillStyle = 'rgba(255,255,255,0.35)'; g5.beginPath(); g5.lineTo(32, 14); g5.lineTo(36, 34); g5.lineTo(28, 34); g5.closePath(); g5.fill();
    g5.strokeStyle = '#232c4a'; g5.lineWidth = 3;
    g5.beginPath(); g5.moveTo(0, 40); g5.lineTo(32, 2); g5.lineTo(64, 40); g5.closePath(); g5.stroke();
    s.textures.add('spike', c5.toDataURL());

    if (s.textures.has('ground')) return;
    var c6 = document.createElement('canvas'); c6.width = W; c6.height = 200;
    var g6 = c6.getContext('2d');
    var gg = g6.createLinearGradient(0, 0, 0, 200);
    gg.addColorStop(0, '#3f4a78'); gg.addColorStop(0.12, '#343f68'); gg.addColorStop(1, '#232b4d');
    g6.fillStyle = gg; g6.fillRect(0, 0, W, 200);
    g6.fillStyle = '#5f70a5'; g6.fillRect(0, 0, W, 10);
    g6.fillStyle = 'rgba(120,135,180,0.35)';
    for (var j = 0; j < 90; j++) {
      var gx = (j * 73) % W, gy = 14 + (j * 53) % 180;
      g6.fillRect(gx, gy, 2, 2);
    }
    g6.strokeStyle = '#6a7eb0'; g6.lineWidth = 2;
    for (var j2 = 0; j2 < 40; j2++) {
      g6.beginPath(); g6.moveTo((j2 * 80) % W, 26);
      g6.lineTo((j2 * 80 + 30) % W, 14);
      g6.stroke();
    }
    s.textures.add('ground', c6.toDataURL());

    if (s.textures.has('exit')) return;
    var c7 = document.createElement('canvas'); c7.width = 72; c7.height = 110;
    var g7 = c7.getContext('2d');
    g7.fillStyle = 'rgba(90,255,160,0.25)'; rr(g7, 4, 0, 64, 110, 20); g7.fill();
    g7.fillStyle = '#3fd48a'; rr(g7, 12, 4, 48, 100, 20); g7.fill();
    g7.strokeStyle = '#1e8a55'; g7.lineWidth = 4; rr(g7, 12, 4, 48, 100, 20); g7.stroke();
    g7.fillStyle = 'rgba(255,255,255,0.35)'; g7.fillRect(18, 12, 48, 84);
    g7.fillStyle = '#0a3324'; g7.fillRect(24, 34, 24, 42);
    g7.fillStyle = '#a9ffd0'; rr(g7, 27, 39, 18, 32, 6); g7.fill();
    g7.fillStyle = '#d6fff0';
    g7.fillRect(27, 43, 18, 4);
    g7.fillRect(33, 49, 4, 14);
    s.textures.add('exit', c7.toDataURL());
  }
  function hillBand(g, baseY, amp, phase, color) {
    g.fillStyle = color;
    g.beginPath(); g.moveTo(0, H);
    for (var x = 0; x <= W; x += 8) g.lineTo(x, baseY - Math.sin(x * 0.009817 + phase || 0) * amp);
    g.lineTo(W, H); g.lineTo(0, H); g.fill();
  }

  /* ---------- Level: Boden-Segmente ---------- */
  function groundSegments() {
    var segs = [[0, SPIKES[0] - GAP_W]];
    for (var i = 0; i < SPIKES.length - 1; i++) {
      segs.push([SPIKES[i] + 3, SPIKES[i + 1] - GAP_W]);
    }
    segs.push([SPIKES[SPIKES.length - 1] + 3, WORLD_W]);
    return segs;
  }

  /* ---------- Jump-Trigger ---------- */
  function doJump() {
    var p = currentScene.player;
    var t = nowT();
    if (p.body.blocked.down || t < coyoteUntil || p.body.touching.down) {
      p.setVelocityY(-JUMPV);
      p.body.allowGravity = true;
      coyoteUntil = 0;
      SFX.play('sprung');
      if (currentScene.particles) {
        currentScene.particles.emit('dust', 0, p.body.x + 0, p.body.y + 14);
      }
      G.score += 5;
    }
  }
/* ============================================================
   BLIKS' RETTUNGSSPRINT - Teil 2: Phaser-Szenen
   ============================================================ */

/* ---------- Wiedergabehilfen ---------- */
function popAt(s, x, y, color, n, r) {
  var cnt = n || 6, rad = r || 5;
  for (var i = 0; i < cnt; i++) {
    var dx = (Math.random() - 0.5) * 40;
    var dy = -Math.random() * 70 - 10;
    var sp = s.add.circle(x + dx, y + dy, rad, color);
    sp.setOrigin(0);
    s.tweens.add({
      targets: [sp],
      alpha: { start: 0.9, end: 0 },
      scale: { start: 1.4, end: 0 },
      duration: 420,
      onComplete: function () { sp.destroy(); }
    });
  }
}
function pulsePlayer(p, s) {
  s.tweens.add({
    targets: [p],
    scaleX: 1.15, scaleY: 0.85, duration: 80,
    onComplete: function () {
      s.tweens.add({
        targets: [p], scaleX: 0.9, scaleY: 1.1, duration: 80,
        onComplete: function () {
          s.tweens.add({ targets: [p], scaleX: 1, scaleY: 1, duration: 80 });
        }
      });
    }
  });
}

/* ---------- Start-Szene ---------- */
var StartScene = {
  create: function () {
    var s = this;
    s.add.rectangle(0, 0, W, H, 0x0b0c1a);
    var title = s.add.text(W / 2, 190, 'BLIKS\u2019\nRETTUNGS-SPRINT', {
      fontFamily: 'system-ui, sans-serif', fontSize: 66, fontStyle: 'bold',
      color: '#7fd6ff', lineHeight: 72, align: 'center', letterSpacing: 3
    }).setOrigin(0.5).setShadow(0, 4, 20, 0.5, '#0a3b5c');
    var sub = s.add.text(W / 2, 300,
      'Durch den Tunnel durchrutsche, Munzen sammeln,\nSto\u0e7en vermeiden - und das Ziel erreichen!', {
      fontFamily: 'system-ui, sans-serif', fontSize: 20, color: '#c9cde8',
      lineHeight: 30, align: 'center'
    }).setOrigin(0.5);
    var ctrl = s.add.text(W / 2, 385,
      'A / <-   LINKS          D / ->   RECHTS\n' +
      'SPACE / ^   SPRINGEN        ENTER / R   STARTEN', {
      fontFamily: 'Consolas, monospace', fontSize: 22, color: '#9fc4e8', lineHeight: 30
    }).setOrigin(0.5);
    var hint = s.add.text(W / 2, 545, 'Druecke ENTER (oder R) zum Starten', {
      fontFamily: 'system-ui, sans-serif', fontSize: 22, color: '#fff', align: 'center'
    }).setOrigin(0.5);
    s.tweens.add({ targets: [hint], alpha: { start: 1, end: 0.3 }, duration: 750, yoyo: true, repeat: -1 });
    s.add.text(W / 2, 645, '1280 x 720 - Phaser 3 - 2D-Platformer', {
      fontFamily: 'monospace', fontSize: 14, color: '#55608a', align: 'center'
    }).setOrigin(0.5);

    s.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).on('down', function () { window.__game.input('Enter'); });
    s.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R).on('down', function () { window.__game.input('r'); });
    s.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', function () { window.__game.input(' '); });
  }
};

/* ---------- Spiel-Szene ---------- */
var PlayScene = {
  create: function () {
    var s = this;
    G.status = 'play';
    G.lives = 3;
    G.coins = 0;
    G.score = 0;

    /* Hintergrund (Parallax) */
    s.add.image(W / 2, H / 2, 'sky').setScrollFactor(0);
    s.add.image(W / 2, H + 60, 'hills').setScrollFactor(0.18);
    s.add.image(W / 2, H + 30, 'hills').setScrollFactor(0.3).setAlpha(0.85);

    /* Boden-Segmente: statische Kollision + skaliertes Bild */
    var segs = groundSegments();
    segs.forEach(function (seg) {
      var w = seg[1] - seg[0];
      var cx = (seg[0] + seg[1]) / 2;
      s.physics.add.rectangle(cx, GROUND_Y + 100, w, 200, { static: true });
      var img = s.add.image(cx, GROUND_Y + 100, 'ground');
      img.setScaleX(w / W);
      img.setScrollFactor(1);
      img.setAlpha(1);
    });

    /* Spieler */
    var player = s.physics.add.image(START_X, START_Y, 'player');
    player.setCollideWorldBounds(false);
    player.body.setGravityY(GRAV);
    player.body.maxFallSpeed = -480;
    player.body.maxSpeedX = SPEED;
    player.body.frictionX = 0;
    player.body.frictionY = 0;
    player.body.bounce = 0;
    player.refreshBody();
    player.setDepth(10);

    /* Stoesse */
    SPIKES.forEach(function (x) {
      var sb = s.physics.add.image(x, GROUND_Y - 8, 'spike');
      sb.setImmovable(true);
      sb.body.allowGravity = false;
      sb.refreshBody();
      sb.setDepth(1);
      s.physics.add.overlap(player, sb, function () { die(); }, null, s);
    });

    /* Munzen */
    var xs = [430, 760, 1100, 1430,
      1590, 1900, 2140, 2650, 2980, 3310, 3620, 3950,
      4590, 4920, 5250, 5590, 5920, 6250, 6590, 6920,
      7590, 7920, 8250, 8590, 8920, 9250, 9590,
      10300, 10630, 10960, 11290, 11620, 11950, 12280, 12610,
      13300, 13630, 13960, 14290, 14620, 14750, 14880];
    xs.forEach(function (x) {
      var c = s.physics.add.image(x, 535, 'coin');
      c.setImmovable(true);
      c.body.allowGravity = false;
      c.refreshBody();
      c.setDepth(5);
      c.setData('collected', false);
      s.physics.add.overlap(player, c, function (p, cc) {
        if (cc.getData('collected')) return;
        cc.setData('collected', true);
        cc.setVisible(false);
        G.coins++;
        G.score += 25;
        SFX.play('muenze');
        popAt(s, cc.x, cc.y, 0xffd24a, 5, 4);
      }, null, s);
    });

    /* Ziel */
    s.add.image(14900, 545, 'exit').setScrollFactor(1).setDepth(6).setAlpha(0.9);
    var exitRect = s.physics.add.rectangle(14900, 530, 180, 180, { static: true });
    s.physics.add.overlap(player, exitRect, function () { winGame(); }, null, s);

    /* Kamera */
    s.cameras.main.setBounds(0, 0, WORLD_W, 700);
    s.cameras.main.startFollow(player, true);

    /* Eingaben (Tastatur) */
    var kb = s.input.keyboard;
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.D).on('down', function () { window.__game.input('d'); });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.A).on('down', function () { window.__game.input('a'); });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', function () { window.__game.input(' '); });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).on('down', function () { window.__game.input('Enter'); });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.R).on('down', function () { window.__game.input('r'); });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ARROW_LEFT).on('down', function () { window.__game.input('ArrowLeft'); });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ARROW_RIGHT).on('down', function () { window.__game.input('ArrowRight'); });
    kb.addKey(Phaser.Input.Keyboard.KeyCodes.ARROW_UP).on('down', function () { window.__game.input('ArrowUp'); });

    /* Referenzen */
    currentScene.player = player;
    currentScene.particles = s;
  },

  update: function () {
    var s = this, p = s.player;
    if (!p) return;
    G.x = p.body.x;
    G.y = p.body.y;
    var t = s.time.now;

    var right = (t < rightUntil);
    var left = (t < leftUntil);
    var vx = 0;
    if (right) vx = SPEED;
    else if (left) vx = -SPEED;
    p.setVelocityX(vx);
    p.setFlipX(vx < 0);

    /* Fallen in die Leere = Tod */
    if (p.body.position.y > DEATH_Y) {
      die();
    }
  }
};

/* ---------- End-Szene ---------- */
var EndScene = {
  create: function () {
    var s = this;
    s.add.rectangle(0, 0, W, H, 0x0b0c1a);
    if (G.status === 'win') {
      s.add.text(W / 2, 210, 'GEWONNEN!', {
        fontFamily: 'system-ui, sans-serif', fontSize: 80, fontStyle: 'bold',
        color: '#a9ffd0', align: 'center'
      }).setOrigin(0.5).setShadow(0, 4, 20, 0.5, '#0a4a2b');
      s.add.text(W / 2, 320, 'Du hast das Ziel erreicht und den Sprint ueberlebt.', {
        fontFamily: 'system-ui, sans-serif', fontSize: 20, color: '#c9cde8', align: 'center'
      }).setOrigin(0.5);
    } else {
      s.add.text(W / 2, 210, 'VERLOREN.', {
        fontFamily: 'system-ui, sans-serif', fontSize: 80, fontStyle: 'bold',
        color: '#ff6b6b', align: 'center'
      }).setOrigin(0.5).setShadow(0, 4, 20, 0.5, '#5a0a0a');
      s.add.text(W / 2, 320, 'Deine Leben sind aufgebraucht. Versuch es erneut!', {
        fontFamily: 'system-ui, sans-serif', fontSize: 20, color: '#c9cde8', align: 'center'
      }).setOrigin(0.5);
    }
    var hint = s.add.text(W / 2, 540, 'ENTER / R -> NEUSTART', {
      fontFamily: 'system-ui, sans-serif', fontSize: 22, color: '#fff', align: 'center'
    }).setOrigin(0.5);
    s.tweens.add({ targets: [hint], alpha: { start: 1, end: 0.3 }, duration: 750, yoyo: true, repeat: -1 });

    s.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER).on('down', function () { window.__game.input('Enter'); });
    s.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R).on('down', function () { window.__game.input('r'); });
    s.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', function () { window.__game.input(' '); });
  }
};

/* ---------- Spielinstanz ---------- */
window.__phaserGame = new Phaser.Game({
  type: Phaser.AUTO,
  width: W,
  height: H,
  parent: document.body,
  physics: { default: 'arcade', arcade: { gravity: { y: 0 } } },
  background: [0x0b0c1a],
  scene: [StartScene, PlayScene, EndScene]
});