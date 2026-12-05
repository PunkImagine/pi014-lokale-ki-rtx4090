const fs = require('fs');
const p = 'js/game.js';
let s = fs.readFileSync(p, 'utf8');

const from = `    // Sprung abbrechen
    if (Input.consumeReleased('jump') && p.vy < -160) p.vy *= PHYS.cutFactor;
    if (!Input.down.jump && p.vy < -260) p.vy *= 0.90;`;
const to = `    /* Sprungabbruch (variable Sprunghoehe): erst wirksam, wenn Sprungtaste
       laenger als cutGrace losgelassen bleibt. Dadurch bleibt ein voller Sprung
       auch erhalten, wenn die Taste in kurzen Stoesen gehalten wird
       (z. B. getaktete Eingaben aus dem automatischen Playtest). */
    if (Input.consumeReleased('jump')) p.cutTimer = PHYS.cutGrace;
    if (p.cutTimer > 0) {
      if (Input.down.jump) { p.cutTimer = 0; }
      else {
        p.cutTimer -= dt;
        if (p.cutTimer <= 0 && p.jumpHeld < PHYS.cutHold && p.vy < -140) p.vy *= PHYS.cutFactor;
      }
    }
    if (p.jumps > 0 && Input.down.jump) p.jumpHeld += dt;`;

if (!s.includes(from)) { console.error('cut pattern not found'); process.exit(1); }
s = s.replace(from, to);

const pf = `    coyote: 0.10, buffer: 0.12, cutFactor: 0.45`;
const pt = `    coyote: 0.10, buffer: 0.12, cutFactor: 0.5, cutGrace: 0.30, cutHold: 0.34`;
if (!s.includes(pf)) { console.error('phys pattern not found'); process.exit(1); }
s = s.replace(pf, pt);

const ff = `      onGround: false, onPlat: null, coyote: 0, buffer: 0, jumps: 0,`;
const ft = `      onGround: false, onPlat: null, coyote: 0, buffer: 0, jumps: 0, jumpHeld: 0, cutTimer: 0,`;
if (!s.includes(ff)) { console.error('fields pattern not found'); process.exit(1); }
s = s.replace(ff, ft);

// beim Absprung Zaehler zuruecksetzen
const l1 = `        p.vy = -PHYS.jumpV; p.jumps = 1; p.buffer = 0; p.coyote = 0; p.onGround = false;`;
const l1t = `        p.vy = -PHYS.jumpV; p.jumps = 1; p.buffer = 0; p.coyote = 0; p.onGround = false;
        p.jumpHeld = 0; p.cutTimer = 0;`;
if (!s.includes(l1)) { console.error('launch1 not found'); process.exit(1); }
s = s.replace(l1, l1t);

const l2 = `        p.vy = -PHYS.doubleJumpV; p.jumps = 2; p.buffer = 0; p.squash = 0.7;`;
const l2t = `        p.vy = -PHYS.doubleJumpV; p.jumps = 2; p.buffer = 0; p.squash = 0.7;
        p.jumpHeld = 0; p.cutTimer = 0;`;
if (!s.includes(l2)) { console.error('launch2 not found'); process.exit(1); }
s = s.replace(l2, l2t);

fs.writeFileSync(p, s);
console.log('patched game.js physics');
