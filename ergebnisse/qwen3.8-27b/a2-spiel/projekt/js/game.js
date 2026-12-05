// GLIMMERPFAD – Hauptspiel (reine Custom-Physik, deterministisch)
'use strict';

class Game extends Phaser.Scene {
  constructor() { super('game'); }

  preload() {
    this.load.audio('spring', ['vendor/sfx/sprung.ogg', 'vendor/sfx/sprung.wav']);
    this.load.audio('treffer', ['vendor/sfx/treffer.ogg', 'vendor/sfx/treffer.wav']);
    this.load.audio('muenze', ['vendor/sfx/muenze.ogg', 'vendor/sfx/muenze.wav']);
    this.load.audio('gewinn', ['vendor/sfx/gewinn.ogg', 'vendor/sfx/gewinn.wav']);
    this.load.audio('verlust', ['vendor/sfx/verlust.ogg', 'vendor/sfx/verlust.wav']);
    this.load.audio('klick', ['vendor/sfx/klick.ogg', 'vendor/sfx/klick.wav']);
  }

  create() {
    buildTextures(this);
    this.particles = new Particles(this);

    this.sounds = {};
    for (const n of ['spring','treffer','muenze','gewinn','verlust','klick']) {
      this.sounds[n] = this.sound.add(n);
    }

    // ---- Zustand ----
    this.status = 'start';
    this.leben = 3;
    this.punkte = 0;
    this.gesamt = FIREFLIES.length;
    this.zeitStart = 0;
    this.invulnUntil = 0;
    this.checkpoint = { x: START.x, y: START.y };
    this.pv = { x: 0, y: 0 };
    this.wasGrounded = false;
    this.coyoteUntil = 0;
    this.jumpQueued = false;
    this.jumpQueueUntil = 0;
    this.jumpCut = false;
    this.jumpHeldPrev = false;
    this.virt = {};
    this.virtPress = {};
    this.log = [];


    // ---- Tastatur (jede Taste einzeln) ----
    this.keysets = {
      left: [this.input.keyboard.addKey('A'), this.input.keyboard.addKey('LEFT')],
      right: [this.input.keyboard.addKey('D'), this.input.keyboard.addKey('RIGHT')],
      jump: [this.input.keyboard.addKey('SPACE'), this.input.keyboard.addKey('W'), this.input.keyboard.addKey('UP')],
      enter: [this.input.keyboard.addKey('ENTER')],
      r: [this.input.keyboard.addKey('R')]
    };

    // ---- Welt ----
    this.bgFar = this.add.tileSprite(W / 2, H / 2, W, H, 'bg_far').setDepth(-10);
    this.bgNear = this.add.tileSprite(W / 2, H / 2, W, H, 'bg_near').setDepth(-5);

    for (const [x1, x2] of SEGMENTS) {
      const w = x2 - x1;
      this.add.tileSprite((x1 + x2) / 2, GROUND_Y + 60, w, 120, 'ground').setDepth(0);
    }

    for (const s of SPIKES) {
      this.add.image(s.x, GROUND_Y - 22, 'spike').setDepth(1);
    }

    this.fireflies = [];
    for (const f of FIREFLIES) {
      const ff = this.add.image(f.x, f.y, 'firefly').setDepth(2);
      ff.data = { taken: false, baseY: f.y, t: Math.random() * 6 };
      this.fireflies.push(ff);
    }

    this.flower = this.add.image(GOAL.x, GROUND_Y - 50, 'flower').setDepth(2);

    this.player = this.add.image(START.x, START.y, 'player').setDepth(10);

    // Kamera
    this.cameras.main.setBounds(0, 0, WORLD_W, H);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    // ---- HUD & Panels ----
    this.buildUI();

    // Umgebungs-Glimmer (Deko)
    this.ambients = [];
    const rnd = makeRng(55);
    for (let i = 0; i < 26; i++) {
      const im = this.add.image(rnd() * WORLD_W, 200 + rnd() * 420, 'dot')
        .setTint(0xffe98a).setScale(0.7 + rnd() * 0.8).setAlpha(0.12 + rnd() * 0.25).setDepth(3);
      im.data = { t: rnd() * 10, amp: 8 + rnd() * 22, bx: im.x, by: im.y };
      this.ambients.push(im);
    }

    this.setStartScreen();
  }

  buildUI() {
    this.hudItems = [];
    for (let i = 0; i < 3; i++) {
      this.hudItems.push(
        this.add.image(28 + i * 30, 30, 'firefly').setScale(0.9).setDepth(100));
    }
    this.hudScore = this.add.text(W - 24, 18, '0 / ' + this.gesamt, {
      fontFamily: 'monospace', fontSize: '22px', color: '#ffe9c2', align: 'right'
    }).setOrigin(1, 0).setDepth(100);
    this.hudItems.push(this.hudScore);

    const mk = () => {
      const g = this.add.graphics().setDepth(99);
      g.fillStyle(0x0d1428, 0.9);
      g.fillRoundedRect(W / 2 - 340, 120, 680, 440, 18);
      g.lineStyle(3, 0xffe9a0, 0.85);
      g.strokeRoundedRect(W / 2 - 340, 120, 680, 440, 18);
      return g;
    };
    this.startPanelGfx = mk();
    this.endPanelGfx = mk();

    this.startText = this.add.text(W / 2, 340, '', {
      fontFamily: 'monospace', fontSize: '19px', color: '#cfd8ff', align: 'center', lineSpacing: 7
    }).setOrigin(0.5).setDepth(101);

    this.endTitle = this.add.text(W / 2, 240, '', {
      fontFamily: 'monospace', fontSize: '42px', color: '#ffe9a0'
    }).setOrigin(0.5).setDepth(101);
    this.endSub = this.add.text(W / 2, 350, '', {
      fontFamily: 'monospace', fontSize: '21px', color: '#cfd8ff', align: 'center', lineSpacing: 8
    }).setOrigin(0.5).setDepth(101);
  }

  setStartScreen() {
    this.status = 'start';
    this.startText.setText(
      'GLIMMERPFAD\n\n' +
      'Flieg als Feuerflügel durch den Nachtwald\nund bring den Glimmer zur Großen Blume.\n\n' +
      'STEUERUNG\n' +
      'A / ←        links\n' +
      'D / →        rechts\n' +
      'LEER / W     springen\n' +
      'R            neu starten\n\n' +
      'Sammle Glimmerlichter, meide Dornen und Lücken.\n' +
      'Drei Leben – dann ist die Nacht zu Ende.\n\n' +
      'ENTER – Start'
    );
    this.startPanelGfx.setVisible(true);
    this.startText.setVisible(true);
    this.endPanelGfx.setVisible(false);
    this.endTitle.setVisible(false);
    this.endSub.setVisible(false);
    this.hudItems.forEach(i => i.setVisible(false));
  }

  setEndScreen(won) {
    this.status = won ? 'gewinn' : 'verlust';
    this.endTitle.setText(won ? 'DIE BLUME STRAHLT' : 'DIE NACHT IST ZU ENDE');
    const secs = Math.max(0, Math.round((this.time.now - this.zeitStart) / 1000));
    this.endSub.setText(
      (won ? 'Glückwunsch!' : 'Alle Leben verloren.') + '\n' +
      'Glimmer: ' + this.punkte + ' / ' + this.gesamt + '     Zeit: ' + secs + ' s\n\n' +
      'ENTER – nochmal      R – neu'
    );
    this.startPanelGfx.setVisible(false);
    this.startText.setVisible(false);
    this.endPanelGfx.setVisible(true);
    this.endTitle.setVisible(true);
    this.endSub.setVisible(true);
    this.hudItems.forEach(i => i.setVisible(false));
  }

  note(m) {
    const t = (this.time.now / 1000).toFixed(2);
    const x = Math.round(this.player ? this.player.x : 0);
    const y = this.player ? Math.round(this.player.y) : 0;
    const e = t + 's x=' + x + ' y=' + y + ' ' + m;
    this.log.push(e);
    if (this.log.length > 80) this.log.shift();
  }

  // ---- Eingaben ----
  keyDown(name) {
    for (const k of this.keysets[name]) if (k.isDown) return true;
    return !!this.virt[name];
  }

  startGame() {
    this.leben = 3;
    this.punkte = 0;
    this.invulnUntil = 0;
    this.checkpoint = { x: START.x, y: START.y };
    this.pv.x = 0; this.pv.y = 0;
    this.player.setPosition(START.x, START.y);
    this.player.setAlpha(1);
    this.wasGrounded = false;
    for (const ff of this.fireflies) {
      ff.data.taken = false;
      ff.setVisible(true);
    }
    this.particles.clear();
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.updateHud();
    this.status = 'playing';
    this.zeitStart = this.time.now;
    this.note('start');
    this.startPanelGfx.setVisible(false);
    this.startText.setVisible(false);
    this.endPanelGfx.setVisible(false);
    this.endTitle.setVisible(false);
    this.endSub.setVisible(false);
    this.hudItems.forEach(i => i.setVisible(true));
    this.sounds.klick.setVolume(0.5).play();
  }

  doJump() {
    this.pv.y = JUMP_V;
    this.jumpQueued = false;
    this.jumpCut = false;
    this.coyoteUntil = 0;
    this.particles.burst(this.player.x, this.player.y + 12, 0xbfd8ff, 8, 120, 0.4, 0.8);
    this.sounds.spring.setVolume(0.7).play();
    this.note('sprung');
  }

  takeHit() {
    if (this.time.now < this.invulnUntil || this.status !== 'playing') return;
    this.note('HIT Leben=' + (this.leben - 1) + ' cp=' + Math.round(this.checkpoint.x) + ',' + Math.round(this.checkpoint.y));
    this.leben--;
    this.particles.burst(this.player.x, this.player.y, 0xff6a6a, 18, 260, 0.6, 1.1);
    this.cameras.main.shake(280, 0.012);
    this.sounds.treffer.setVolume(0.8).play();
    this.updateHud();
    if (this.leben <= 0) {
      this.status = 'verlust_wait';
      this.player.setAlpha(0.4);
      this.sounds.verlust.setVolume(0.8).play();
      this.time.delayedCall(700, () => this.setEndScreen(false));
    } else {
      this.respawn();
    }
  }

  respawn() {
    this.player.setPosition(this.checkpoint.x, this.checkpoint.y);
    this.pv.x = 0; this.pv.y = 0;
    this.invulnUntil = this.time.now + 1600;
    this.player.setAlpha(1);
    this.note('respawn');
  }

  collectFirefly(ff) {
    ff.data.taken = true;
    ff.setVisible(false);
    this.punkte++;
    this.particles.burst(ff.x, ff.y, 0xffe98a, 14, 200, 0.5, 0.9);
    const t = this.add.text(ff.x, ff.y - 10, '+1', {
      fontFamily: 'monospace', fontSize: '18px', color: '#ffe98a'
    }).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, duration: 700, onComplete: () => t.destroy() });
    this.sounds.muenze.setVolume(0.7).play();
    this.updateHud();
    this.note('glimmer');
  }

  reachGoal() {
    if (this.status !== 'playing') return;
    this.status = 'gewinn_wait';
    this.particles.burst(GOAL.x, GOAL.y - 60, 0xffe9a0, 40, 320, 1.1, 1.4);
    this.particles.burst(GOAL.x, GOAL.y - 60, 0xf7c948, 30, 260, 1.3, 1.2);
    this.cameras.main.shake(200, 0.008);
    this.sounds.gewinn.setVolume(0.9).play();
    this.time.delayedCall(900, () => this.setEndScreen(true));
    this.note('ZIEL');
  }

  updateHud() {
    for (let i = 0; i < 3; i++) this.hudItems[i].setAlpha(i < this.leben ? 1 : 0.18);
    this.hudScore.setText(this.punkte + ' / ' + this.gesamt);
  }

  // ---- Physik-Substep ----
  tickPhysics(dt) {
    const p = this.player;
    if (this.status === 'gewinn_wait' || this.status === 'verlust_wait') {
      this.pv.x *= 0.95;
      this.pv.y = Math.min(this.pv.y + GRAV * dt, 900);
      p.x += this.pv.x * dt;
      p.y += this.pv.y * dt;
      return;
    }
    if (this.status !== 'playing') return;

    const dir = (this.keyDown('right') ? 1 : 0) - (this.keyDown('left') ? 1 : 0);
    if (dir !== 0) {
      const target = dir * PLAYER_V;
      const acc = 3000 * dt;
      if (this.pv.x < target) this.pv.x = Math.min(target, this.pv.x + acc);
      else if (this.pv.x > target) this.pv.x = Math.max(target, this.pv.x - acc);
    } else if (this.wasGrounded) {
      const f = 520 * dt;
      if (Math.abs(this.pv.x) <= f) this.pv.x = 0; else this.pv.x -= Math.sign(this.pv.x) * f;
    }
    // Luft: Impuls bleibt erhalten (Momentum)

    // Sprung-Buffer auslösen
    if (this.jumpQueued && this.time.now < this.jumpQueueUntil) {
      if (this.wasGrounded || this.time.now <= this.coyoteUntil) {
        this.doJump();
      }
    }
    // Variabler Sprung (früh loslassen)
    if (this.jumpHeldPrev && !this.keyDown('jump') && !this.jumpCut && this.pv.y < 0) {
      this.pv.y *= 0.55;
      this.jumpCut = true;
    }

    this.pv.y = Math.min(this.pv.y + GRAV * dt, 1100);
    p.x += this.pv.x * dt;
    p.y += this.pv.y * dt;

    // Boden
    const pw = 24, ph = 26;
    let onGround = false;
    for (const [x1, x2] of SEGMENTS) {
      if (p.x + pw / 2 > x1 && p.x - pw / 2 < x2) {
        if (p.y + ph / 2 >= GROUND_Y && p.y - ph / 2 < GROUND_Y + 40 && this.pv.y >= 0) {
          p.y = GROUND_Y - ph / 2;
          this.pv.y = 0;
          onGround = true;
        }
      }
    }
    if (onGround && !this.wasGrounded) this.coyoteUntil = this.time.now + 110;
    this.wasGrounded = onGround;

    // Weltrand
    if (p.x < 12) p.x = 12;
    if (p.x > WORLD_W - 12) p.x = WORLD_W - 12;

    // Sturz
    if (p.y > H + 60) { this.takeHit(); return; }

    // Dornen
    const pl = p.x - pw / 2 + 4, pr = p.x + pw / 2 - 4;
    const pt = p.y - ph / 2 + 4, pb = p.y + ph / 2 - 2;
    for (const s of SPIKES) {
      const sl = s.x - s.w / 2 + 8, sr = s.x + s.w / 2 - 8;
      if (pr > sl && pl < sr && pb > GROUND_Y - 30 && pt < GROUND_Y) {
        this.takeHit();
        return;
      }
    }

    // Glimmerlichter
    for (const ff of this.fireflies) {
      if (!ff.data.taken && Math.abs(p.x - ff.x) < 26 && Math.abs(p.y - ff.y) < 30) {
        this.collectFirefly(ff);
      }
    }

    // Ziel
    // Ziel: robust – reicht ueber die Blume (x-basiert, groesse y-Toleranz)
    if (p.x > GOAL.x - 24 && p.y > GROUND_Y - 240) {
      this.reachGoal();
    }

    // Checkpoint
    if (onGround) {
      let safe = true;
      for (const s of SPIKES) if (Math.abs(p.x - s.x) < 90) { safe = false; break; }
      if (safe) this.checkpoint = { x: p.x, y: p.y };
    }
    this.jumpHeldPrev = this.keyDown('jump');
  }

  update() {
    const just = (name) => this.keysets[name].some(k => k.justDown) || this.virtPress[name];

    // Enter / R je nach Status
    if (this.status === 'start' || this.status === 'gewinn' || this.status === 'verlust') {
      if (just('enter') || just('r')) {
        this.virtPress.enter = this.virtPress.r = false;
        this.startGame();
      }
    } else if (this.status === 'playing') {
      if (just('r')) { this.virtPress.r = false; this.startGame(); }
      if (just('jump')) {
        this.virtPress.jump = false;
        this.jumpQueued = true;
        this.jumpQueueUntil = this.time.now + 140;
      }
    }

    // Physik (feste Substeps)
    const dt = Math.min((this.time.deltaMS || 16.7) / 1000, 0.1);
    let acc = dt;
    while (acc > 1e-6) {
      const step = Math.min(STEP, acc);
      this.tickPhysics(step);
      acc -= step;
    }

    if (this.status === 'gewinn_wait' || this.status === 'verlust_wait' || this.status === 'playing') {
      this.particles.update(dt);
    }

    // Animationen
    const now = this.time.now;
    if (this.status !== 'start') {
      for (const ff of this.fireflies) {
        if (ff.data.taken) continue;
        ff.data.t += dt;
        ff.y = ff.data.baseY + Math.sin(ff.data.t * 2) * 5;
        ff.setScale(0.9 + Math.sin(ff.data.t * 3) * 0.12);
      }
      this.flower.setScale(1 + Math.sin(now / 400) * 0.03);
      this.flower.setAngle(Math.sin(now / 700) * 3);
      for (const im of this.ambients) {
        im.data.t += dt * 0.4;
        im.x = im.data.bx + Math.sin(im.data.t) * im.data.amp;
        im.y = im.data.by + Math.cos(im.data.t * 0.7) * im.data.amp * 0.6;
      }
      if (this.time.now < this.invulnUntil) {
        this.player.setAlpha(Math.floor(now / 90) % 2 === 0 ? 1 : 0.35);
      } else if (this.status === 'playing') {
        this.player.setAlpha(1);
      }
      this.player.setAngle(Phaser.Math.Clamp(this.pv.x * 0.03, -12, 12));
      this.player.setScale(1 + Phaser.Math.Clamp(Math.abs(this.pv.y) / 3000, 0, 0.25));
    }

    const camX = this.cameras.main.scrollX;
    this.bgFar.tilePositionX = -(camX * 0.25) % 2560;
    this.bgNear.tilePositionX = -(camX * 0.5) % 2560;
  }
}

const config = {
  type: Phaser.AUTO,
  width: W,
  height: H,
  parent: 'wrap',
  backgroundColor: '#05070f',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Game]
};
const GAME = new Phaser.Game(config);

// ---- Playtest-Schnittstelle ----
function normTaste(t) {
  let s = String(t || '').toLowerCase().trim();
  s = s.replace(/^key/, '').replace(/^arrow/, '');
  if (['a', 'left', 'link'].includes(s)) return 'left';
  if (['d', 'right', 'rechts'].includes(s)) return 'right';
  if (['space', 'spacebar', 'w', 'up', 'jump', 'sprung'].includes(s)) return 'jump';
  if (['enter', 'return', 'start'].includes(s)) return 'enter';
  if (['r', 'restart', 'neu'].includes(s)) return 'r';
  return null;
}

window.__game = {
  state() {
    const g = GAME.scene.getScene('game');
    if (!g) return { status: 'loading' };
    return {
      status: g.status,
      playing: g.status === 'playing',
      win: g.status === 'gewinn',
      lose: g.status === 'verlust',
      x: Math.round(g.player.x),
      y: Math.round(g.player.y),
      position: { x: Math.round(g.player.x), y: Math.round(g.player.y) },
      leben: g.leben,
      punkte: g.punkte,
      gesamt: g.gesamt,
      log: g.log.slice(-14)
    };
  },
  input(taste, ms) {
    const g = GAME.scene.getScene('game');
    if (!g) return;
    const name = normTaste(taste);
    if (!name) return;
    g.virt[name] = true;
    if (name === 'jump') {
      g.jumpQueued = true;
      g.jumpQueueUntil = g.time.now + 140;
    }
    if (name === 'enter' || name === 'r') g.virtPress[name] = true;
    if (ms && ms > 0) {
      setTimeout(() => { g.virt[name] = false; }, ms);
    }
  }
};
