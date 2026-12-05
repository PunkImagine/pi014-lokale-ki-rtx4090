// js/scene.js — Studio, Roboter, Licht, Kamera, Animationsblending
import * as THREE from 'three';
import { CHANNELS, poses, MODE_LABEL } from './anim.js';
import { initUI } from './ui.js';

const stage = document.getElementById('stage');
const canvas = document.createElement('canvas');
canvas.className = 'scene';
canvas.setAttribute('aria-label', '3D-Ansicht des humanoiden Roboters NOVUM T-9');
canvas.setAttribute('role', 'img');
stage.appendChild(canvas);

/* -------------------------------- Renderer */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x05070a, 0.055);

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

/* -------------------------------- Materialien */
const M = {
  shell: new THREE.MeshStandardMaterial({ color: 0xd6dade, metalness: 0.40, roughness: 0.38 }),
  shellSoft: new THREE.MeshStandardMaterial({ color: 0xe4e7ea, metalness: 0.18, roughness: 0.55 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1b212a, metalness: 0.55, roughness: 0.48 }),
  darkMatte: new THREE.MeshStandardMaterial({ color: 0x141920, metalness: 0.20, roughness: 0.82 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x99a1a9, metalness: 0.95, roughness: 0.26 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x0c0f13, metalness: 0.0, roughness: 1.0 }),
  visor: new THREE.MeshStandardMaterial({ color: 0x080b0f, metalness: 0.35, roughness: 0.18 }),
  glow: new THREE.MeshStandardMaterial({ color: 0x0d0f12, emissive: 0xff6a2b, emissiveIntensity: 2.1, roughness: 0.5 }),
  glowMint: new THREE.MeshStandardMaterial({ color: 0x0d0f12, emissive: 0x57d6c4, emissiveIntensity: 1.4, roughness: 0.5 })
};

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function group(x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  return g;
}

/* -------------------------------- Roboter */
const rig = {};
const robot = new THREE.Group();

// Wurzel: liegt auf dem Boden, nur dieses Teil wird angehoben
rig.root = group(0, 0, 0);
robot.add(rig.root);

// Becken
rig.pelvis = group(0, 0.98, 0);
rig.root.add(rig.pelvis);
{
  const pelvis = mesh(new THREE.CapsuleGeometry(0.155, 0.075, 8, 24), M.shell, 0, 0, 0);
  pelvis.scale.set(1.02, 1, 0.74);
  rig.pelvis.add(pelvis);
  rig.pelvis.add(mesh(new THREE.BoxGeometry(0.36, 0.075, 0.15), M.dark, 0, 0.075, 0));       // Huftjoch
  rig.pelvis.add(mesh(new THREE.BoxGeometry(0.20, 0.055, 0.035), M.metal, 0, -0.02, -0.135)); // Servicestecker hinten
  rig.pelvis.add(mesh(new THREE.BoxGeometry(0.05, 0.03, 0.02), M.glowMint, 0.115, -0.02, -0.145));
  rig.pelvis.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.10, 20), M.dark, 0.095, -0.02, 0));
  rig.pelvis.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.10, 20), M.dark, -0.095, -0.02, 0));
}

// Rumpf
rig.torso = group(0, 0.12, 0);
rig.pelvis.add(rig.torso);
{
  const spine = mesh(new THREE.CylinderGeometry(0.062, 0.075, 0.52, 20), M.metal, 0, 0.22, -0.01);
  rig.torso.add(spine);
  for (let i = 0; i < 4; i++) {
    rig.torso.add(mesh(new THREE.TorusGeometry(0.072, 0.011, 8, 22), M.dark, 0, 0.10 + i * 0.085, -0.01));
  }
  const chest = mesh(new THREE.CapsuleGeometry(0.185, 0.20, 8, 26), M.shell, 0, 0.24, 0.01);
  chest.scale.set(1.04, 1, 0.80);
  rig.torso.add(chest);
  rig.torso.add(mesh(new THREE.BoxGeometry(0.30, 0.25, 0.055), M.dark, 0, 0.245, 0.145));      // Frontplatte
  rig.torso.add(mesh(new THREE.BoxGeometry(0.24, 0.02, 0.02), M.metal, 0, 0.36, 0.168));
  const ring = mesh(new THREE.TorusGeometry(0.062, 0.010, 10, 34), M.glow, 0, 0.215, 0.175);
  rig.torso.add(ring);
  const core = mesh(new THREE.CircleGeometry(0.055, 30), M.glowMint, 0, 0.215, 0.1745);
  core.castShadow = false;
  rig.torso.add(core);
  rig.coreMat = M.glowMint;
  rig.torso.add(mesh(new THREE.BoxGeometry(0.34, 0.16, 0.05), M.shellSoft, 0, 0.36, -0.10));   // Ruckschild
  rig.torso.add(mesh(new THREE.BoxGeometry(0.40, 0.045, 0.19), M.dark, 0, 0.415, 0));          // Schulterbruecke
  rig.torso.add(mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.10, 20), M.metal, 0, 0.47, 0)); // Hals
  rig.torso.add(mesh(new THREE.TorusGeometry(0.05, 0.009, 8, 22), M.dark, 0, 0.50, 0));
}

// Kopf
rig.head = group(0, 0.53, 0.005);
rig.torso.add(rig.head);
{
  const skull = mesh(new THREE.SphereGeometry(0.115, 36, 28), M.shell, 0, 0.085, 0);
  skull.scale.set(0.94, 1.06, 1.0);
  rig.head.add(skull);
  const jaw = mesh(new THREE.SphereGeometry(0.095, 26, 20), M.shellSoft, 0, 0.045, 0.012);
  jaw.scale.set(0.9, 0.72, 0.96);
  rig.head.add(jaw);
  rig.head.add(mesh(new THREE.BoxGeometry(0.152, 0.052, 0.055), M.visor, 0, 0.098, 0.096));    // Visier
  const eye = mesh(new THREE.BoxGeometry(0.104, 0.010, 0.012), M.glow, 0, 0.098, 0.124);
  eye.castShadow = false;
  rig.head.add(eye);
  rig.head.add(mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.024, 22), M.metal, 0.108, 0.085, 0));
  rig.head.add(mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.024, 22), M.metal, -0.108, 0.085, 0));
  rig.head.add(mesh(new THREE.BoxGeometry(0.05, 0.014, 0.09), M.dark, 0, 0.186, -0.012));      // Sensorleiste
  rig.head.add(mesh(new THREE.SphereGeometry(0.011, 14, 12), M.glowMint, 0, 0.19, 0.02));
  rig.head.add(mesh(new THREE.CylinderGeometry(0.062, 0.07, 0.055, 20), M.dark, 0, -0.005, 0)); // Halsblende
}

/* Arme */
function buildArm(side) {
  // side: +1 = links (Positiv x), -1 = rechts
  const s = side;
  const sh = group(0.245 * s, 0.395, 0);
  rig.torso.add(sh);
  sh.add(mesh(new THREE.SphereGeometry(0.082, 26, 20), M.metal));
  sh.add(mesh(new THREE.CylinderGeometry(0.086, 0.075, 0.075, 22), M.shell, 0.02 * s, 0.01, 0));
  sh.add(mesh(new THREE.BoxGeometry(0.055, 0.09, 0.075), M.shellSoft, 0.055 * s, -0.055, 0));   // Schulterkappe
  sh.add(mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 22), M.darkMatte, 0, -0.16, 0));   // Oberarm
  sh.add(mesh(new THREE.CapsuleGeometry(0.046, 0.10, 6, 16), M.shell, 0, -0.13, 0.012));
  sh.add(mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.045, 20), M.metal, 0, -0.05, 0));

  const el = group(0, -0.30, 0);
  sh.add(el);
  el.add(mesh(new THREE.SphereGeometry(0.056, 22, 16), M.metal));
  el.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 22), M.darkMatte, 0, -0.15, 0));     // Elle
  el.add(mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.15, 6), M.shell, 0, -0.12, 0));        // Sechskant Schutz
  el.add(mesh(new THREE.BoxGeometry(0.014, 0.11, 0.014), M.glowMint, 0.058 * s, -0.14, 0.012));

  const wr = group(0, -0.30, 0);
  el.add(wr);
  wr.add(mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.05, 18), M.metal, 0, -0.025, 0));
  wr.add(mesh(new THREE.BoxGeometry(0.072, 0.092, 0.036), M.shell, 0, -0.088, 0));              // Handteller
  wr.add(mesh(new THREE.BoxGeometry(0.05, 0.02, 0.03), M.dark, 0, -0.055, 0));
  wr.add(mesh(new THREE.SphereGeometry(0.008, 12, 10), M.glow, 0, -0.075, 0.021));

  const fingers = [];
  const finger = (px, pz, len, bend) => {
    const f = group(px, -0.136, pz);
    wr.add(f);
    f.add(mesh(new THREE.CapsuleGeometry(0.010, len * 0.5, 4, 10), M.shellSoft, 0, -len * 0.3, 0));
    const f2 = group(0, -len * 0.62, 0);
    f.add(f2);
    f2.add(mesh(new THREE.CapsuleGeometry(0.0085, len * 0.42, 4, 10), M.shellSoft, 0, -len * 0.25, 0));
    f.userData.bend = bend;
    f2.userData.bend = bend * 0.8;
    fingers.push(f, f2);
    return f;
  };
  finger(-0.026, 0.004, 0.062, 1.0);
  finger(-0.0085, 0.006, 0.070, 1.0);
  finger(0.009, 0.005, 0.066, 1.0);
  finger(0.026, 0.002, 0.055, 1.0);
  // Daumen
  const th = group(0.036 * s, -0.098, 0.014);
  wr.add(th);
  th.rotation.z = -0.55 * s;
  th.add(mesh(new THREE.CapsuleGeometry(0.011, 0.034, 4, 10), M.shellSoft, 0, -0.022, 0.004));
  const th2 = group(0, -0.045, 0);
  th.add(th2);
  th2.add(mesh(new THREE.CapsuleGeometry(0.0095, 0.028, 4, 10), M.shellSoft, 0, -0.018, 0));
  th2.userData.bend = 0.9;
  fingers.push(th, th2);
  return { sh, el, wr, fingers };
}
const armL = buildArm(1);
const armR = buildArm(-1);
rig.lSh = armL.sh; rig.lEl = armL.el; rig.lWr = armL.wr; rig.lFin = armL.fingers;
rig.rSh = armR.sh; rig.rEl = armR.el; rig.rWr = armR.wr; rig.rFin = armR.fingers;

/* Beine */
function buildLeg(side) {
  const s = side;
  const hip = group(0.095 * s, -0.02, 0);
  rig.pelvis.add(hip);
  hip.add(mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 22), M.metal, 0, 0, 0));
  hip.add(mesh(new THREE.BoxGeometry(0.075, 0.10, 0.085), M.shell, 0, -0.06, 0));               // Huftgehaeuse
  hip.add(mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.42, 24), M.darkMatte, 0, -0.26, 0));  // Oberschenkel
  hip.add(mesh(new THREE.CapsuleGeometry(0.058, 0.14, 6, 16), M.shell, 0, -0.22, 0.014));
  hip.add(mesh(new THREE.BoxGeometry(0.035, 0.13, 0.03), M.shellSoft, 0.062 * s, -0.20, 0));

  const kn = group(0, -0.48, 0);
  hip.add(kn);
  kn.add(mesh(new THREE.SphereGeometry(0.07, 24, 18), M.metal));
  kn.add(mesh(new THREE.BoxGeometry(0.095, 0.075, 0.055), M.shell, 0, -0.01, 0.052));           // Kniescheibe
  kn.add(mesh(new THREE.CylinderGeometry(0.058, 0.046, 0.40, 24), M.darkMatte, 0, -0.24, 0));   // Schaft
  kn.add(mesh(new THREE.CapsuleGeometry(0.052, 0.13, 6, 16), M.shell, 0, -0.19, -0.022));       // Wadenpanzer
  kn.add(mesh(new THREE.BoxGeometry(0.03, 0.12, 0.022), M.glowMint, -0.055 * s, -0.22, 0.0));

  const an = group(0, -0.44, 0);
  kn.add(an);
  an.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.05, 18), M.metal, 0, -0.02, 0));

  const foot = group(0, -0.07, 0.035);
  an.add(foot);
  foot.add(mesh(new THREE.BoxGeometry(0.115, 0.055, 0.245), M.dark, 0, -0.028, 0.01));
  foot.add(mesh(new THREE.BoxGeometry(0.104, 0.045, 0.075), M.shell, 0, -0.030, 0.155));        // Fussspitze
  foot.add(mesh(new THREE.BoxGeometry(0.098, 0.042, 0.06), M.shell, 0, -0.028, -0.10));         // Ferse
  foot.add(mesh(new THREE.BoxGeometry(0.118, 0.016, 0.26), M.rubber, 0, -0.062, 0.01));         // Sohle
  foot.add(mesh(new THREE.BoxGeometry(0.06, 0.008, 0.012), M.glow, 0, -0.010, 0.145));
  return { hip, kn, an };
}
const legL = buildLeg(1);
const legR = buildLeg(-1);
rig.lHip = legL.hip; rig.lKn = legL.kn; rig.lAn = legL.an;
rig.rHip = legR.hip; rig.rKn = legR.kn; rig.rAn = legR.an;

scene.add(robot);

/* -------------------------------- Gelenkmarkierungen */
const markerParts = [];
const markerMat = new THREE.MeshBasicMaterial({ color: 0x57d6c4, wireframe: true, depthTest: false, transparent: true, opacity: 0.85 });
const axisMatX = new THREE.LineBasicMaterial({ color: 0xff6a2b, depthTest: false, transparent: true, opacity: 0.9 });
const jointNodes = [rig.pelvis, rig.torso, rig.head, armL.sh, armL.el, armL.wr, armR.sh, armR.el, armR.wr,
  legL.hip, legL.kn, legL.an, legR.hip, legR.kn, legR.an];
jointNodes.forEach((j) => {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.033, 16, 12), markerMat);
  ball.renderOrder = 999;
  ball.visible = false;
  j.add(ball);
  markerParts.push(ball);
  const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.16, 0, 0), new THREE.Vector3(0.16, 0, 0)]);
  const line = new THREE.Line(g, axisMatX);
  line.renderOrder = 999;
  line.visible = false;
  j.add(line);
  markerParts.push(line);
});

/* -------------------------------- Boden, Podium, Hintergrund */
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(9, 72),
  new THREE.MeshStandardMaterial({ color: 0x0a0e13, roughness: 0.85, metalness: 0.10 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const ring = new THREE.Mesh(
  new THREE.TorusGeometry(1.05, 0.0055, 8, 120),
  new THREE.MeshStandardMaterial({ color: 0x0b0f14, emissive: 0x57d6c4, emissiveIntensity: 0.9, roughness: 0.6 })
);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.004;
scene.add(ring);

const grid = new THREE.GridHelper(30, 60, 0x18212b, 0x10161e);
grid.position.y = 0.002;
grid.material.transparent = true;
grid.material.opacity = 0.55;
scene.add(grid);

const barGeo = new THREE.BoxGeometry(0.02, 4.4, 0.02);
[[-2.5, -3.0, 0x243244], [2.7, -3.3, 0x1c2b38], [-3.3, -1.6, 0x1a2530]].forEach(([x, z, c]) => {
  const b = new THREE.Mesh(barGeo, new THREE.MeshBasicMaterial({ color: c }));
  b.position.set(x, 2.2, z);
  scene.add(b);
});

/* -------------------------------- Licht */
scene.add(new THREE.HemisphereLight(0x35485e, 0x04060a, 1.15));

const key = new THREE.DirectionalLight(0xfff3e8, 2.7);
key.position.set(3.3, 5.0, 3.1);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 1;
key.shadow.camera.far = 14;
key.shadow.camera.left = -2.4;
key.shadow.camera.right = 2.4;
key.shadow.camera.top = 3.0;
key.shadow.camera.bottom = -0.4;
key.shadow.bias = -0.0009;
key.shadow.normalBias = 0.02;
key.shadow.radius = 3;
scene.add(key);

const fill = new THREE.DirectionalLight(0x6c8ba8, 0.95);
fill.position.set(-4.2, 2.4, 2.6);
scene.add(fill);

const rimA = new THREE.SpotLight(0xff6a2b, 240, 13, 0.55, 0.85, 2);
rimA.position.set(-2.6, 3.2, -2.6);
rimA.target.position.set(0, 1.0, 0);
scene.add(rimA, rimA.target);

const rimB = new THREE.SpotLight(0x57d6c4, 170, 13, 0.6, 0.9, 2);
rimB.position.set(3.1, 1.7, -3.0);
rimB.target.position.set(0, 1.1, 0);
scene.add(rimB, rimB.target);

/* -------------------------------- Kamera-Steuerung */
const cam = {
  yaw: 0.22, pitch: 0.14, dist: 5.1,
  tYaw: 0.22, tPitch: 0.14, tDist: 5.1,
  targetY: 1.16, tTargetY: 1.16,
  baseYaw: 0.22, dragging: false, lastInput: 0
};
let lastInteract = -10;

function pointerToCam(dx, dy) {
  cam.tYaw = THREE.MathUtils.clamp(cam.tYaw - dx * 0.006, -1.15, 1.15);
  cam.tPitch = THREE.MathUtils.clamp(cam.tPitch + dy * 0.004, -0.10, 0.50);
}
canvas.addEventListener('pointerdown', (e) => {
  cam.dragging = true;
  canvas.classList.add('dragging');
  canvas.setPointerCapture(e.pointerId);
  lastInteract = clock.getElapsedTime();
  hint.classList.add('dim');
});
canvas.addEventListener('pointermove', (e) => {
  if (!cam.dragging) return;
  pointerToCam(e.movementX ?? 0, e.movementY ?? 0);
});
const endDrag = () => { cam.dragging = false; canvas.classList.remove('dragging'); };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  cam.tDist = THREE.MathUtils.clamp(cam.tDist + e.deltaY * 0.0016, 3.4, 8.0);
  lastInteract = clock.getElapsedTime();
  hint.classList.add('dim');
}, { passive: false });

function updateCamera(t, dt) {
  if (!cam.dragging && t - lastInteract > 4.5) {
    cam.tYaw = cam.baseYaw + Math.sin(t * 0.11) * 0.30;
    cam.tPitch = 0.13 + Math.sin(t * 0.07) * 0.05;
  }
  const k = 1 - Math.exp(-dt * 4.5);
  cam.yaw += (cam.tYaw - cam.yaw) * k;
  cam.pitch += (cam.tPitch - cam.pitch) * k;
  cam.dist += (cam.tDist - cam.dist) * k;
  cam.targetY += (cam.tTargetY - cam.targetY) * k;
  const cp = Math.cos(cam.pitch);
  camera.position.set(
    cam.dist * Math.sin(cam.yaw) * cp,
    cam.targetY + cam.dist * Math.sin(cam.pitch),
    cam.dist * Math.cos(cam.yaw) * cp
  );
  camera.lookAt(0, cam.targetY, 0);
}

/* -------------------------------- Zustand und Loop */
let mode = 'idle';
let modeListener = () => {};
let tempo = 1;
let animT = 0;
const cur = {};
const first = poses.idle(0);
CHANNELS.forEach((k) => { cur[k] = first[k] ?? 0; });

const clock = { t0: performance.now(), e: 0, last: performance.now(),
  getDelta() { const n = performance.now(); const d = (n - this.last) / 1000; this.last = n; return d; },
  getElapsedTime() { return (performance.now() - this.t0) / 1000; } };
const hudMode = document.getElementById('hud-mode');
const hudCam = document.getElementById('hud-cam');
const hint = document.getElementById('hint');
let frames = 0;

function applyRig(t) {
  const p = poses[mode](t);
  const k = 1 - Math.exp(-lastDt * 12);
  for (const c of CHANNELS) cur[c] += ((p[c] ?? 0) - cur[c]) * k;

  rig.root.position.y = cur.rootY;
  rig.root.rotation.set(0, cur.rootYaw, cur.rootRoll);
  rig.pelvis.rotation.set(cur.pelX, cur.pelY, cur.pelZ);
  rig.torso.rotation.set(cur.torX, cur.torY, cur.torZ);
  rig.head.rotation.set(cur.heaX, cur.heaY, cur.heaZ);
  rig.lSh.rotation.set(cur.lShX, cur.lShY, cur.lShZ);
  rig.lEl.rotation.set(cur.lElX, 0, 0);
  rig.lWr.rotation.set(cur.lWrX, cur.lWrY, 0);
  rig.rSh.rotation.set(cur.rShX, cur.rShY, cur.rShZ);
  rig.rEl.rotation.set(cur.rElX, 0, 0);
  rig.rWr.rotation.set(cur.rWrX, cur.rWrY, 0);
  rig.lFin.forEach((f) => { f.rotation.x = -cur.lFin * (f.userData.bend ?? 1) * 0.95; });
  rig.rFin.forEach((f) => { f.rotation.x = -cur.rFin * (f.userData.bend ?? 1) * 0.95; });
  rig.lHip.rotation.set(cur.lHipX, cur.lHipY, cur.lHipZ);
  rig.lKn.rotation.x = cur.lKnX;
  rig.lAn.rotation.x = cur.lAnX;
  rig.rHip.rotation.set(cur.rHipX, cur.rHipY, cur.rHipZ);
  rig.rKn.rotation.x = cur.rKnX;
  rig.rAn.rotation.x = cur.rAnX;
}

let lastDt = 1 / 60;

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  lastDt = dt;
  const t = clock.getElapsedTime();
  animT += dt * tempo;
  applyRig(animT);
  updateCamera(t, dt);
  M.glowMint.emissiveIntensity = 1.15 + Math.sin(t * 1.6) * 0.35;
  renderer.render(scene, camera);
  if (frames++ === 1) document.body.classList.add('ready');
  hudCam.textContent = Math.round(THREE.MathUtils.radToDeg(cam.yaw)) + '\u00B0 · ' + cam.dist.toFixed(1) + ' m';
  requestAnimationFrame(frame);
}

/* -------------------------------- Groessen */
function resize() {
  const w = stage.clientWidth || window.innerWidth;
  const h = stage.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
resize();

/* -------------------------------- oeffentliche Schnittstelle fuer ui.js */
initUI({
  setSection(id, camSpec) {
    document.body.dataset.sec = id;
    const [d, ty] = (camSpec || '5.1|1.16').split('|');
    cam.tDist = parseFloat(d);
    cam.tTargetY = parseFloat(ty);
    cam.baseYaw = { uebersicht: 0.22, technik: -0.45, bewegung: 0.55, einsatz: 0.15, kontakt: -0.2 }[id] ?? 0.2;
    lastInteract = clock.getElapsedTime();
  },
  setAnim(name) {
    if (!poses[name]) return;
    mode = name;
    hudMode.textContent = MODE_LABEL[name];
    modeListener(name);
  },
  resetCamera() {
    cam.tYaw = cam.baseYaw;
    cam.tPitch = 0.14;
    cam.tDist = 5.1;
    lastInteract = clock.getElapsedTime();
  },
  toggleMarkers(on) { markerParts.forEach((m) => { m.visible = on; }); },
  setTempo(percent) {
    tempo = THREE.MathUtils.clamp(percent / 100, 0.25, 2.2);
  },
  setView(name) {
    const views = {
      front: { yaw: 0.02, pitch: 0.12, dist: 5.0 },
      side: { yaw: 1.5, pitch: 0.10, dist: 5.4 },
      top: { yaw: 0.55, pitch: 0.72, dist: 5.8 }
    };
    const v = views[name];
    if (!v) { this.resetCamera(); return; }
    cam.tYaw = v.yaw; cam.tPitch = v.pitch; cam.tDist = v.dist;
    cam.tTargetY = name === 'top' ? 0.95 : 1.1;
    lastInteract = clock.getElapsedTime();
  },
  onAnimChange(fn) { modeListener = fn; },
  currentAnim() { return mode; }
});


/* ---- Entwicklungswerkzeug: nur mit ?debug=1 in der Konsole ----
   meldet Begrenzungsbox des Roboters in Bildschirmkoordinaten und
   Helligkeitsverteilung des Frames (Kontrolle von Bildaufbau und Belichtung) */
if (location.search.includes('debug')) {
  setTimeout(() => {
    const box = new THREE.Box3().setFromObject(robot);
    const pts = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const v = new THREE.Vector3(x, y, z).project(camera);
      if (Number.isFinite(v.x) && Number.isFinite(v.y)) pts.push([(v.x * .5 + .5) * stage.clientWidth, (-v.y * .5 + .5) * stage.clientHeight]);
    }
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    let parts = 0; robot.traverse(() => parts++);
    console.warn('T9 ' + JSON.stringify({
      box: { l: Math.round(Math.min(...xs)), r: Math.round(Math.max(...xs)), t: Math.round(Math.min(...ys)), b: Math.round(Math.max(ys)) },
      parts: parts
    }));
  }, 1400);
}

hudMode.textContent = MODE_LABEL[mode];
frame();
