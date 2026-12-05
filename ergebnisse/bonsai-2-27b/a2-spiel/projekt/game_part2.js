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
  background: [0x0b0c1a]
});
window.__phaserGame.scene.add(StartScene);
window.__phaserGame.scene.add(PlayScene);
window.__phaserGame.scene.add(EndScene);
window.__phaserGame.scene.start('Start');