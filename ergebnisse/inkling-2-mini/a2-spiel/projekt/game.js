"use strict";
/* ============================================================
   Sternenfänger – 2D-Plattformer (Vanilla Canvas)
   window.__game: { state(), input(taste, ms), restart() }
   ============================================================ */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = 1280, H = 720;

/* ---------------- Audio ---------------- */
function playSfx(name) {
  try {
    const a = new Audio("vendor/sfx/" + name + ".ogg");
    a.volume = 0.4;
    a.play().catch(() => {});
  } catch (e) { /* leise ignorieren */ }
}

/* ---------------- Level ---------------- */
const GROUND_Y = 620;
const LEVEL = {
  worldWidth: 2560,
  groundSegments: [
    { x: 0,    w: 680 },
    { x: 900,  w: 780 },
    { x: 1900, w: 660 },
  ],
  coins: [
    { x: 350, y: 545 },
    { x: 640, y: 460 }, { x: 780, y: 395 }, { x: 860, y: 460 },
    { x: 1010, y: 545 }, { x: 1500, y: 545 },
    { x: 2050, y: 545 }, { x: 2350, y: 545 },
  ],
  spikes: [
    { x: 2380, y: GROUND_Y - 22, w: 90, h: 22 },
  ],
  enemies: [
    { x1: 980,  x2: 1250, y: GROUND_Y, speed: 90 },
    { x1: 2080, x2: 2260, y: GROUND_Y, speed: 100 },
  ],
  portal: { x: 2450, y: GROUND_Y, w: 74, h: 120 },
};
const WORLD_W = LEVEL.worldWidth;
const START_POS = { x: 110, y: GROUND_Y - 46 };

/* ---------------- Zustand ---------------- */
let screen = "start"; // start | playing | win | lose
let player, enemies, coins, particles, popups, confetti, stars, mountainsFar, mountainsNear;
let camX = 0, camShake = 0, camShakeMag = 0;
let score, hearts, coinsGot, time, lastSafe, won, hintFlash;
let skyGrad = null;

function reset() {
  player = {
    x: START_POS.x, y: START_POS.y, w: 34, h: 46,
    vx: 0, vy: 0, face: 1,
    onGround: false, coyote: 0, buffer: 0, jumpsLeft: 2,
    invuln: 0, animTime: 0, squash: 0, landSquash: 0, prevJump: false,
  };
  enemies = LEVEL.enemies.map(e => ({
    x: (e.x1 + e.x2) / 2, y: e.y, x1: e.x1, x2: e.x2, speed: e.speed, dir: 1, anim: Math.random() * 6,
  }));
  coins = LEVEL.coins.map(c => ({ x: c.x, y: c.y, taken: false, anim: Math.random() * 6 }));
  particles = []; popups = []; confetti = [];
  score = 0; hearts = 3; coinsGot = 0; time = 0;
  camX = 0; camShake = 0; won = false; hintFlash = 0;
  lastSafe = { x: START_POS.x, y: START_POS.y };
  buildBackground();
}

function buildBackground() {
  stars = [];
  for (let i = 0; i < 90; i++)
    stars.push({ x: Math.random() * WORLD_W, y: Math.random() * 360, r: Math.random() * 1.8 + 0.6, tw: Math.random() * 6 });
  mountainsFar = [];
  for (let x = -100; x < WORLD_W + 200; x += 140)
    mountainsFar.push({ x, h: 120 + (Math.sin(x * 0.017) * 0.5 + 0.5) * 150 });
  mountainsNear = [];
  for (let x = -100; x < WORLD_W + 200; x += 110)
    mountainsNear.push({ x, h: 60 + (Math.sin(x * 0.023 + 2) * 0.5 + 0.5) * 90 });
}

/* ---------------- Eingabe ---------------- */
const kbKeys = {}, aiKeys = {};
let inputQueue = [], currentInput = null;

function normalizeTaste(t) { return String(t).toLowerCase(); }

const KEYMAP = {
  ArrowLeft: "left", a: "left", A: "left",
  ArrowRight: "right", d: "right", D: "right",
  ArrowUp: "jump", w: "jump", W: "jump", " ": "jump",
  ArrowDown: "down", s: "down", S: "down",
};

window.addEventListener("keydown", e => {
  if (e.repeat) return;
  const k = KEYMAP[e.key];
  if (k) { kbKeys[k] = true; e.preventDefault(); return; }
  if (e.key === "Enter") { confirm(); e.preventDefault(); return; }
  if (e.key === "r" || e.key === "R") { doRestart(); e.preventDefault(); return; }
});
window.addEventListener("keyup", e => {
  const k = KEYMAP[e.key];
  if (k) kbKeys[k] = false;
});

function keyState(k) { return !!(kbKeys[k] || aiKeys[k]); }

function pressPart(part) {
  part = normalizeTaste(part);
  if (part === "enter" || part === "space" || part === "return") { confirm(); return; }
  if (part === "r" || part === "restart") { doRestart(); return; }
  const k = part.replace("arrow", "").replace("down", "down");
  const map = { left: "left", right: "right", jump: "jump", up: "jump", space: "jump", down: "down", w: "jump", a: "left", d: "right" };
  const kk = map[k] || map[part];
  if (kk) aiKeys[kk] = true;
}
function releasePart(part) {
  part = normalizeTaste(part);
  const map = { left: "left", right: "right", jump: "jump", up: "jump", space: "jump", down: "down", w: "jump", a: "left", d: "right" };
  const kk = map[part] || map[part.replace("arrow", "")];
  if (kk) aiKeys[kk] = false;
}

function confirm() {
  if (screen === "start") startGame();
  else if (screen === "win" || screen === "lose") doRestart();
}
function doRestart() {
  if (screen === "start") return;
  startGame();
}
function startGame() {
  reset();
  screen = "playing";
  setOverlay(null);
  playSfx("klick");
}

/* ---------------- __game API ---------------- */
function levelProgressX() {
  return Math.min(player.x, LEVEL.portal.x);
}
window.__game = {
  state() {
    return {
      screen: screen,
      x: Math.round(player.x + player.w / 2),
      y: Math.round(player.y + player.h / 2),
      hearts: hearts, maxHearts: 3,
      score: score, coins: coinsGot, totalCoins: coins.length,
      time: Math.round(time * 10) / 10,
      progress: Math.round((levelProgressX() / LEVEL.portal.x) * 100),
    };
  },
  input(taste, ms) {
    const dur = typeof ms === "number" ? ms : 150;
    inputQueue.push({ taste: normalizeTaste(taste), ms: dur, start: null });
  },
  restart() {
    if (screen === "start") return;
    startGame();
  },
};

function processInput(now) {
  if (currentInput) {
    if (now - currentInput.start >= currentInput.ms) {
      releaseAll(currentInput.taste);
      currentInput = null;
    }
  }
  if (!currentInput && inputQueue.length) {
    currentInput = inputQueue.shift();
    currentInput.start = now;
    pressAll(currentInput.taste);
  }
}

function pressAll(taste) {
  for (const part of taste.split("+")) pressPart(part);
}
function releaseAll(taste) {
  for (const part of taste.split("+")) releasePart(part);
}

/* ---------------- Overlay / Screens ---------------- */
const overlayEl = { start: document.getElementById("screen-start"), win: document.getElementById("screen-win"), lose: document.getElementById("screen-lose") };
function setOverlay(name) {
  for (const key of Object.keys(overlayEl)) overlayEl[key].classList.toggle("hidden", key !== name);
  if (!name) overlayEl.start.classList.add("hidden");
}
function statHtml(label, num) { return `<div class="stat"><div class="num">${num}</div><div class="lbl">${label}</div></div>`; }

function showWin() {
  screen = "win"; won = true;
  playSfx("gewinn");
  burst(player.x + player.w / 2, player.y, "#ffd75e", 26);
  confetti = [];
  for (let i = 0; i < 130; i++)
    confetti.push({ x: Math.random() * W, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 120, vy: 140 + Math.random() * 220, size: 5 + Math.random() * 6, color: ["#ffd75e", "#ff8fb0", "#8ef07a", "#6ee7ff", "#d9c8ff"][i % 5], rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 7 });
  document.getElementById("win-stats").innerHTML =
    statHtml("PUNKTE", score) + statHtml("MÜNZEN", coinsGot + "/" + coins.length) + statHtml("ZEIT", time.toFixed(1) + "s");
  setOverlay("win");
}
function showLose() {
  screen = "lose";
  playSfx("verlust");
  document.getElementById("lose-stats").innerHTML =
    statHtml("PUNKTE", score) + statHtml("MÜNZEN", coinsGot + "/" + coins.length) + statHtml("FORTSCHRITT", Math.round((levelProgressX() / LEVEL.portal.x) * 100) + "%");
  setOverlay("lose");
}
function winCondition() {
  const p = LEVEL.portal;
  const pr = { x: player.x, y: player.y, w: player.w, h: player.h };
  const portalRect = { x: p.x, y: p.y - p.h, w: p.w, h: p.h };
  if (rectsOverlap(pr, portalRect)) {
    const bonus = hearts * 250;
    score += bonus;
    showWin();
  }
}

/* ---------------- Physik ---------------- */
const GRAV = 2300;
const MOVE = 400;
const JUMP_VEL = 1080;
const MAX_FALL = 1300;

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function doJump() {
  player.vy = -JUMP_VEL;
  player.jumpsLeft = 1;
  player.squash = 0.35;
  playSfx("sprung");
  burst(player.x + player.w / 2, player.y + player.h, "#d9c8ff", 8);
}

function damage(cause) {
  if (player.invuln > 0 || screen !== "playing") return;
  hearts--;
  player.invuln = 1.6;
  player.vx = 0;
  player.vy = -420;
  camShake = 0.35; camShakeMag = 14;
  playSfx("treffer");
  burst(player.x + player.w / 2, player.y + player.h / 2, "#ff8fa0", 12);
  popup("-1 ❤", player.x + player.w / 2, player.y - 10, "#ff8fa0");
  if (hearts <= 0) {
    showLose();
  }
}

function update(dt) {
  if (screen !== "playing") {
    // Ambient-Animation laufen lassen
    for (const c of coins) c.anim += dt;
    for (const e of enemies) e.anim += dt;
    return;
  }
  time += dt;
  const p = player;

  // Eingabe
  const left = keyState("left"), right = keyState("right");
  const jumpHeld = keyState("jump");

  // Horizontal
  if (right) { p.vx = MOVE; p.face = 1; }
  else if (left) { p.vx = -MOVE; p.face = -1; }
  else {
    const fr = p.onGround ? 1500 : 550;
    if (Math.abs(p.vx) <= fr * dt) p.vx = 0; else p.vx -= Math.sign(p.vx) * fr * dt;
  }

  // Sprung puffern / coyote
  const jumpPressed = jumpHeld && !p.prevJump;
  p.prevJump = jumpHeld;
  if (jumpPressed) p.buffer = 0.12;
  else p.buffer = Math.max(0, p.buffer - dt);

  p.coyote = p.onGround ? 0.12 : Math.max(0, p.coyote - dt);

  if (p.buffer > 0 && p.coyote > 0 && p.jumpsLeft > 0) {
    doJump(); p.buffer = 0; p.coyote = 0;
  } else if (p.buffer > 0 && !p.onGround && p.jumpsLeft > 0) {
    // Doppelsprung
    p.vy = -JUMP_VEL * 0.92;
    p.jumpsLeft--; p.buffer = 0; p.squash = 0.3;
    playSfx("sprung");
    burst(p.x + p.w / 2, p.y + p.h, "#d9c8ff", 8);
  }

  // Variable Sprunghöhe
  if (!jumpHeld && p.vy < -420) p.vy = -420;

  // Schwerkraft
  p.vy = Math.min(p.vy + GRAV * dt, MAX_FALL);

  const wasFalling = p.vy > 0;
  const wasOnGround = p.onGround;

  // X bewegen + Kollision
  p.x += p.vx * dt;
  p.x = Math.max(0, Math.min(p.x, WORLD_W - p.w));

  // Y bewegen + Kollision
  p.y += p.vy * dt;
  p.onGround = false;
  const allRects = [];
  for (const seg of LEVEL.groundSegments) allRects.push({ x: seg.x, y: GROUND_Y, w: seg.w, h: 140 });
  for (const r of allRects) {
    const pr = { x: p.x, y: p.y, w: p.w, h: p.h };
    if (rectsOverlap(pr, r)) {
      if (p.vy > 0 && p.y + p.h - p.vy * dt <= r.y + 8) {
        p.y = r.y - p.h; p.vy = 0; p.onGround = true;
        if (!wasOnGround && wasFalling) { p.landSquash = 0.28; dust(p.x + p.w / 2, p.y + p.h, 6); }
        p.jumpsLeft = 2; p.coyote = 0.12;
      } else if (p.vy < 0) {
        p.y = r.y + r.h; p.vy = 0;
      }
    }
  }

  // Fallen
  if (p.y > H + 80) {
    damage("fall");
    if (screen === "playing" && hearts > 0) {
      p.x = lastSafe.x; p.y = lastSafe.y; p.vx = 0; p.vy = 0;
      p.invuln = Math.max(p.invuln, 1.4);
    }
  }
  if (p.onGround) lastSafe = { x: p.x, y: p.y };

  // Animationen / Timer
  p.animTime += dt;
  p.invuln = Math.max(0, p.invuln - dt);
  p.squash = Math.max(0, p.squash - dt);
  p.landSquash = Math.max(0, p.landSquash - dt);

  // Gegner
  for (const e of enemies) {
    e.x += e.dir * e.speed * dt;
    if (e.x < e.x1) { e.x = e.x1; e.dir = 1; }
    if (e.x > e.x2) { e.x = e.x2; e.dir = -1; }
    e.anim += dt;
    const er = { x: e.x - 18, y: e.y - 34, w: 36, h: 34 };
    const pr = { x: p.x, y: p.y, w: p.w, h: p.h };
    if (rectsOverlap(pr, er)) damage("enemy");
  }

  // Münzen
  for (const c of coins) {
    if (c.taken) continue;
    c.anim += dt;
    const d2 = (p.x + p.w / 2 - c.x) ** 2 + (p.y + p.h / 2 - c.y) ** 2;
    if (d2 < (p.w / 2 + 18) ** 2) {
      c.taken = true; coinsGot++; score += 100;
      playSfx("muenze");
      popup("+100", c.x, c.y - 16, "#ffd75e");
      burst(c.x, c.y, "#ffd75e", 10);
    }
  }

  // Spikes
  const pr = { x: p.x, y: p.y, w: p.w, h: p.h };
  for (const s of LEVEL.spikes) {
    if (rectsOverlap(pr, { x: s.x + 6, y: s.y + 4, w: s.w - 12, h: s.h - 4 })) damage("spike");
  }

  // Tor
  winCondition();

  // Kamera
  const targetCamX = Math.max(0, Math.min(p.x + p.w / 2 - W / 2, WORLD_W - W));
  camX += (targetCamX - camX) * Math.min(1, dt * 8);
  camShake = Math.max(0, camShake - dt);

  // Partikel / Popups
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt; if (pt.life <= 0) { particles.splice(i, 1); continue; }
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 600 * dt;
  }
  for (let i = popups.length - 1; i >= 0; i--) {
    const pp = popups[i];
    pp.life -= dt; if (pp.life <= 0) { popups.splice(i, 1); continue; }
    pp.y -= 46 * dt;
  }
  for (let i = confetti.length - 1; i >= 0; i--) {
    const c = confetti[i];
    c.y += c.vy * dt; c.x += c.vx * dt; c.rot += c.vr * dt;
    if (c.y > H + 30) confetti.splice(i, 1);
  }
}

/* ---------------- Effekte ---------------- */
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 190;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.4 + Math.random() * 0.4, max: 0.8, size: 2 + Math.random() * 3.5, color });
  }
}
function dust(x, y, n) {
  for (let i = 0; i < n; i++)
    particles.push({ x, y, vx: (Math.random() - 0.5) * 110, vy: -Math.random() * 80 - 20, life: 0.35 + Math.random() * 0.25, max: 0.6, size: 2 + Math.random() * 3, color: "#cbb8f0" });
}
function popup(text, x, y, color) {
  popups.push({ text, x, y, color, life: 0.9 });
}

/* ---------------- Rendering ---------------- */
function roundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky() {
  if (!skyGrad) {
    skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0, "#160b30");
    skyGrad.addColorStop(0.45, "#2c1650");
    skyGrad.addColorStop(0.78, "#4a2378");
    skyGrad.addColorStop(1, "#6e349e");
  }
  ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, W, H);
  // Mond
  ctx.save();
  ctx.translate(1020, 130);
  const mg = ctx.createRadialGradient(0, 0, 12, 0, 0, 74);
  mg.addColorStop(0, "rgba(255,244,214,0.95)");
  mg.addColorStop(0.6, "rgba(255,236,190,0.5)");
  mg.addColorStop(1, "rgba(255,236,190,0)");
  ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(0, 0, 74, 0, 7); ctx.fill();
  ctx.fillStyle = "#fdf3d8"; ctx.beginPath(); ctx.arc(0, 0, 38, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(214,190,160,0.55)";
  ctx.beginPath(); ctx.arc(-10, -8, 8, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(9, 12, 6, 0, 7); ctx.fill();
  ctx.restore();
}

function drawStars() {
  for (const s of stars) {
    const sx = s.x - camX * 0.15;
    if (sx < -10 || sx > W + 10) continue;
    const tw = 0.5 + 0.5 * Math.sin(time * 2 + s.tw);
    ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.55 * tw})`;
    ctx.beginPath(); ctx.arc(sx, s.y, s.r, 0, 7); ctx.fill();
  }
}

function drawMountains(mountains, color, parallax, baseOffset) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (const m of mountains) {
    const mx = m.x - camX * parallax;
    if (mx < -200 || mx > W + 200) continue;
    ctx.lineTo(mx, GROUND_Y + 20 + baseOffset - m.h);
    ctx.lineTo(mx + 70, GROUND_Y + 20 + baseOffset);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

function drawGround() {
  for (const seg of LEVEL.groundSegments) {
    const y = GROUND_Y;
    const g = ctx.createLinearGradient(0, y, 0, y + 140);
    g.addColorStop(0, "#3a2a14");
    g.addColorStop(1, "#241a0e");
    ctx.fillStyle = g;
    ctx.fillRect(seg.x, y, seg.w, 140);
    const tg = ctx.createLinearGradient(0, y, 0, y + 22);
    tg.addColorStop(0, "#8ef07a");
    tg.addColorStop(1, "#3da347");
    ctx.fillStyle = tg;
    ctx.fillRect(seg.x, y, seg.w, 22);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(seg.x, y, seg.w, 3);
  }
}

function drawCoins() {
  for (const c of coins) {
    if (c.taken) continue;
    const bob = Math.sin(c.anim * 3) * 4;
    const sq = Math.abs(Math.sin(c.anim * 2.5));
    const wCoin = 14 * (0.35 + 0.65 * sq);
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    const cg = ctx.createRadialGradient(-3, -3, 2, 0, 0, 16);
    cg.addColorStop(0, "#fff3b8");
    cg.addColorStop(0.55, "#ffd75e");
    cg.addColorStop(1, "#d89a1e");
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.ellipse(0, 0, wCoin, 14, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#a86f0c"; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
}

function drawEnemies() {
  for (const e of enemies) {
    const wob = Math.sin(e.anim * 6) * 2;
    ctx.save();
    ctx.translate(e.x, e.y);
    // Beine
    ctx.strokeStyle = "#4b2a63"; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath(); ctx.moveTo(i * 10, -12); ctx.lineTo(i * 16, 0); ctx.stroke();
    }
    // Körper
    const bg = ctx.createLinearGradient(0, -36, 0, 0);
    bg.addColorStop(0, "#7a4bbd"); bg.addColorStop(1, "#3c2255");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, -18 + wob * 0.4, 19, 17, 0, 0, 7); ctx.fill();
    // Augen
    const look = e.dir * 3;
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(-6 + look, -22, 4.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(6 + look, -22, 4.6, 0, 7); ctx.fill();
    ctx.fillStyle = "#23132e";
    ctx.beginPath(); ctx.arc(-5 + look, -22, 2.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(7 + look, -22, 2.2, 0, 7); ctx.fill();
    // Mund
    ctx.strokeStyle = "#23132e"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0 + look, -12, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.restore();
  }
}

function drawSpikes() {
  for (const s of LEVEL.spikes) {
    const n = Math.floor(s.w / 18);
    for (let i = 0; i < n; i++) {
      const sx = s.x + i * 18;
      const g = ctx.createLinearGradient(0, s.y, 0, s.y + s.h);
      g.addColorStop(0, "#f4f4fb"); g.addColorStop(1, "#8d8fa8");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sx, s.y + s.h);
      ctx.lineTo(sx + 9, s.y);
      ctx.lineTo(sx + 18, s.y + s.h);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#3b3c4e"; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,80,105,0.9)";
    ctx.fillRect(s.x, s.y + s.h + 2, s.w, 4);
  }
}

function drawPortal(t) {
  const p = LEVEL.portal;
  const cy = p.y - p.h;
  const pulse = 0.75 + 0.25 * Math.sin(t * 3);
  ctx.save();
  ctx.translate(p.x + p.w / 2, p.y);
  // Aura
  const aura = ctx.createRadialGradient(0, -p.h / 2, 10, 0, -p.h / 2, 130);
  aura.addColorStop(0, `rgba(140, 235, 255, ${0.4 * pulse})`);
  aura.addColorStop(1, "rgba(140, 235, 255, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(0, -p.h / 2, 130, 0, 7); ctx.fill();
  // Säulen
  ctx.fillStyle = "#2c3a6e";
  roundedRect(-p.w / 2 - 14, -p.h - 6, 16, p.h + 6, 6); ctx.fill();
  roundedRect(p.w / 2 - 2, -p.h - 6, 16, p.h + 6, 6); ctx.fill();
  ctx.fillStyle = "#ffd75e";
  ctx.fillRect(-p.w / 2 - 14, -p.h - 10, 16, 6);
  ctx.fillRect(p.w / 2 - 2, -p.h - 10, 16, 6);
  // Energie
  const eg = ctx.createLinearGradient(0, -p.h, 0, 0);
  eg.addColorStop(0, "rgba(160,245,255,0.95)");
  eg.addColorStop(1, "rgba(110,120,255,0.85)");
  ctx.fillStyle = eg;
  roundedRect(-p.w / 2 + 2, -p.h, p.w - 4, p.h, 12); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  roundedRect(-p.w / 2 + 10, -p.h + 8, p.w - 20, p.h - 28, 8); ctx.fill();
  ctx.restore();
}

function drawPlayer(t) {
  const p = player;
  if (screen === "start") { /* noch nicht gezeigt */ }
  const moving = Math.abs(p.vx) > 20 && p.onGround;
  const run = moving ? Math.sin(t * 14) * 6 : 0;
  const squashX = p.squash > 0 ? 1.18 : (p.landSquash > 0 ? 1.2 : 1);
  const squashY = p.squash > 0 ? 0.82 : (p.landSquash > 0 ? 0.8 : 1);
  ctx.save();
  ctx.translate(p.x + p.w / 2, p.y + p.h);
  ctx.scale(p.face * squashX, squashY);
  if (p.invuln > 0 && Math.floor(t * 16) % 2 === 0) ctx.globalAlpha = 0.45;

  // Bein
  ctx.fillStyle = "#2f2745";
  const legSwing = moving ? Math.sin(t * 16) * 7 : 0;
  ctx.fillRect(-12, -12 + Math.max(0, legSwing), 9, 12 - Math.max(0, legSwing) * 0.5);
  ctx.fillRect(4, -12 + Math.max(0, -legSwing), 9, 12 - Math.max(0, -legSwing) * 0.5);
  // Körper
  const body = ctx.createLinearGradient(0, -42, 0, -8);
  body.addColorStop(0, "#b9a8f5");
  body.addColorStop(0.5, "#7d63d8");
  body.addColorStop(1, "#4a3a86");
  ctx.fillStyle = body;
  roundedRect(-17, -42, 34, 32, 9); ctx.fill();
  ctx.strokeStyle = "#2c2149"; ctx.lineWidth = 2.5; ctx.stroke();
  // Brustlicht
  ctx.fillStyle = "#8ef07a";
  ctx.beginPath(); ctx.arc(3, -26, 5, 0, 7); ctx.fill();
  // Visier
  ctx.fillStyle = "#1c1330";
  roundedRect(-11, -38, 22, 12, 6); ctx.fill();
  const eye = 1.5 + Math.sin(t * 2) * 0.6;
  ctx.fillStyle = "#6ee7ff";
  ctx.beginPath(); ctx.arc(4, -32, 3.4 + eye * 0.3, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath(); ctx.arc(5.4, -33.2, 1.3, 0, 7); ctx.fill();
  // Antenne
  ctx.strokeStyle = "#2c2149"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(0, -50); ctx.stroke();
  const glow = 0.6 + 0.4 * Math.sin(t * 5);
  ctx.fillStyle = `rgba(255, 200, 90, ${glow})`;
  ctx.beginPath(); ctx.arc(0, -52, 4, 0, 7); ctx.fill();
  ctx.restore();
}

function drawParticles() {
  for (const pt of particles) {
    const a = Math.max(0, pt.life / pt.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawPopups() {
  ctx.textAlign = "center";
  ctx.font = "800 22px 'Trebuchet MS', sans-serif";
  for (const pp of popups) {
    ctx.globalAlpha = Math.min(1, pp.life * 2);
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,10,40,0.85)";
    ctx.strokeText(pp.text, pp.x, pp.y);
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;
}
function drawConfetti() {
  for (const c of confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

function drawHUD() {
  // Leben
  ctx.textAlign = "left";
  ctx.font = "700 20px 'Trebuchet MS', sans-serif";
  for (let i = 0; i < 3; i++) {
    const x = 24 + i * 40, y = 32;
    ctx.save();
    ctx.translate(x, y);
    const filled = i < hearts;
    ctx.fillStyle = filled ? "#ff5d73" : "rgba(255,255,255,0.18)";
    ctx.strokeStyle = filled ? "#ffb3bf" : "rgba(255,255,255,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-14, -8, -28, 6, 0, 20);
    ctx.bezierCurveTo(28, 6, 14, -8, 0, 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // Münzen
  ctx.fillStyle = "#ffd75e";
  ctx.beginPath(); ctx.arc(24, 66, 9, 0, 7); ctx.fill();
  ctx.fillStyle = "#a86f0c";
  ctx.beginPath(); ctx.arc(24, 66, 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#f2eaff";
  ctx.font = "800 20px 'Trebuchet MS', sans-serif";
  ctx.fillText(`${coinsGot}/${coins.length}`, 40, 73);
  // Punkte (rechts oben)
  ctx.textAlign = "right";
  ctx.fillStyle = "#efe9ff";
  ctx.font = "900 26px 'Trebuchet MS', sans-serif";
  ctx.fillText("★ " + score, W - 24, 42);
  ctx.font = "600 14px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#b8abd8";
  ctx.fillText("⏱ " + time.toFixed(1) + "s", W - 24, 64);
  // Fortschritt
  const pct = Math.max(0, Math.min(1, levelProgressX() / LEVEL.portal.x));
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundedRect(W / 2 - 170, 14, 340, 10, 5); ctx.fill();
  ctx.fillStyle = "#6ee7ff";
  if (pct > 0) { roundedRect(W / 2 - 170, 14, 340 * pct, 10, 5); ctx.fill(); }
  ctx.beginPath(); ctx.arc(W / 2 + 170 + 4, 19, 6, 0, 7); ctx.fillStyle = "#ffd75e"; ctx.fill();
}

function draw() {
  const t = performance.now() / 1000;
  ctx.save();
  const shX = camShake > 0 ? (Math.random() - 0.5) * camShakeMag : 0;
  const shY = camShake > 0 ? (Math.random() - 0.5) * camShakeMag : 0;

  drawSky();
  drawStars();
  drawMountains(mountainsFar, "#241743", 0.22, 0);
  drawMountains(mountainsNear, "#2f1d4a", 0.45, 40);

  ctx.translate(-camX + shX, shY);

  drawGround();
  drawPortal(t);
  drawCoins();
  drawSpikes();
  drawEnemies();
  drawPlayer(t);

  ctx.restore();

  // Weltsprachen-Effekte (bilden Weltansicht)
  ctx.save();
  ctx.translate(-camX, 0);
  drawParticles();
  drawPopups();
  ctx.restore();

  drawConfetti();
  if (screen !== "start") drawHUD();
}

/* ---------------- Loop ---------------- */
let lastTs = 0;
function loop(ts) {
  if (!lastTs) lastTs = ts;
  let dt = (ts - lastTs) / 1000;
  lastTs = ts;
  dt = Math.min(dt, 1 / 30);
  const now = performance.now();

  processInput(now);
  update(dt);
  draw();

  requestAnimationFrame(loop);
}

/* ---------------- Start ---------------- */
reset();
screen = "start";
setOverlay("start");
document.getElementById("btn-start").addEventListener("click", () => { confirm(); });
document.getElementById("btn-win-again").addEventListener("click", () => { doRestart(); });
document.getElementById("btn-lose-again").addEventListener("click", () => { doRestart(); });
requestAnimationFrame(loop);
