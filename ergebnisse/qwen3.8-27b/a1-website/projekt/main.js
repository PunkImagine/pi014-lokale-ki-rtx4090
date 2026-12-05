/* ==========================================================================
   ARQON — Eos E-1 · 3D-Szene, Animationen, Interaktionen
   ========================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- Renderer ---------- */
const canvas = document.getElementById('gl');
const stage = document.getElementById('stage');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
const CAM_TARGET = new THREE.Vector3(0, 1.04, 0);
const CAM_RADIUS = 4.25;

/* ---------- Materialien ---------- */
const M = {
  body:   new THREE.MeshStandardMaterial({ color: 0xd8d9db, metalness: 0.30, roughness: 0.42 }),
  joint:  new THREE.MeshStandardMaterial({ color: 0x1d2025, metalness: 0.72, roughness: 0.38 }),
  accent: new THREE.MeshStandardMaterial({ color: 0xe8a33d, metalness: 0.55, roughness: 0.32 }),
  face:   new THREE.MeshStandardMaterial({ color: 0x121417, metalness: 0.40, roughness: 0.35 }),
  eye:    new THREE.MeshStandardMaterial({ color: 0x1a1408, emissive: 0xffd9a0, emissiveIntensity: 2.4, metalness: 0.1, roughness: 0.4 }),
  chest:  new THREE.MeshStandardMaterial({ color: 0x241a0c, emissive: 0xffc97e, emissiveIntensity: 2.0, metalness: 0.2, roughness: 0.5 }),
  beacon: new THREE.MeshStandardMaterial({ color: 0x2a1a08, emissive: 0xffb35c, emissiveIntensity: 2.2, metalness: 0.2, roughness: 0.5 }),
};

const FINISHES = {
  kondens: { label: 'Kondens', color: 0xd8d9db, metal: 0.30, rough: 0.42 },
  graphit: { label: 'Graphit', color: 0x3a3e45, metal: 0.48, rough: 0.50 },
  sande:   { label: 'Sande',   color: 0xc9b28d, metal: 0.28, rough: 0.55 },
};

/* ---------- Bausteine ---------- */
const PLATFORM_H = 0.035;

function mesh(geo, mat, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
const RB = (w, h, d, r = 0.03, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, Math.min(w, h, d) / 2 - 0.001));
const CAP = (r, l, seg = 5) => new THREE.CapsuleGeometry(r, l, seg, 18);
const SPH = (r, seg = 20) => new THREE.SphereGeometry(r, seg, seg);
const CIL = (rt, rb, h, seg = 22) => new THREE.CylinderGeometry(rt, rb, h, seg);

/* ---------- Roboter ---------- */
function buildRobot() {
  const root = new THREE.Group();
  root.position.y = PLATFORM_H;
  const J = {};

  /* --- Beine (±x), Hüfte y=0.92, Knie y=0.50 --- */
  for (const side of [1, -1]) {
    const hip = new THREE.Group(); hip.position.set(0.10 * side, 0.92, 0); root.add(hip);
    mesh(RB(0.16, 0.14, 0.16, 0.05), M.joint, 0, 0.01, 0, hip);                 // Hüftgelenk
    mesh(CAP(0.068, 0.30), M.body, 0, -0.21, 0, hip);                           // Oberschenkel
    const knee = new THREE.Group(); knee.position.set(0, -0.42, 0); hip.add(knee);
    mesh(SPH(0.062), M.joint, 0, 0, 0, knee);                                   // Knie
    mesh(CAP(0.052, 0.28), M.body, 0, -0.22, 0, knee);                          // Schienbein
    const ankle = new THREE.Group(); ankle.position.set(0, -0.42, 0); knee.add(ankle);
    mesh(SPH(0.05), M.joint, 0, -0.01, 0, ankle);
    mesh(RB(0.10, 0.062, 0.235, 0.024), M.joint, 0, -0.045, 0.05, ankle);      // Fuß
    mesh(RB(0.104, 0.012, 0.239, 0.006), M.accent, 0, -0.008, 0.05, ankle);    // Fußring

    J['hip' + (side > 0 ? 'L' : 'R')] = hip;
    J['knee' + (side > 0 ? 'L' : 'R')] = knee;
  }

  /* --- Rumpf --- */
  const spine = new THREE.Group(); spine.position.set(0, 1.0, 0); root.add(spine);
  const pelvisMesh = mesh(RB(0.30, 0.17, 0.20, 0.06), M.body, 0, -0.03, 0, spine);
  mesh(CIL(0.15, 0.17, 0.022, 28), M.accent, 0, 0.055, 0, spine);              // Taillenkranz
  mesh(RB(0.40, 0.44, 0.24, 0.09), M.body, 0, 0.28, 0, spine);                 // Brust
  mesh(RB(0.30, 0.10, 0.06, 0.03), M.face, 0, 0.10, 0.105, spine);             // Bauchplatte
  mesh(CIL(0.047, 0.047, 0.014, 26), M.chest, 0, 0.335, 0.121, spine).rotation.x = Math.PI / 2; // Brustleuchte
  J.pelvisMesh = pelvisMesh;

  /* --- Arme (±x), Schulter y=1.42 --- */
  for (const side of [1, -1]) {
    const tag = side > 0 ? 'L' : 'R';
    const sh = new THREE.Group(); sh.position.set(0.24 * side, 0.42, 0); spine.add(sh);
    mesh(SPH(0.085), M.joint, 0, 0, 0, sh);                                     // Schulter
    mesh(CAP(0.050, 0.20), M.body, 0, -0.16, 0, sh);                           // Oberarm
    const el = new THREE.Group(); el.position.set(0, -0.30, 0); sh.add(el);
    mesh(SPH(0.055), M.joint, 0, 0, 0, el);                                    // Ellbogen
    mesh(CAP(0.042, 0.20), M.body, 0, -0.16, 0, el);                           // Unterarm
    mesh(CIL(0.048, 0.052, 0.03, 20), M.accent, 0, -0.055, 0, el);             // Armring
    const wr = new THREE.Group(); wr.position.set(0, -0.30, 0); el.add(wr);
    mesh(SPH(0.048), M.joint, 0, 0, 0, wr);                                    // Handgelenk
    mesh(RB(0.055, 0.10, 0.075, 0.02), M.body, 0, -0.075, 0.008, wr);          // Hand
    J['sh' + tag] = sh; J['el' + tag] = el;
  }

  /* --- Kopf --- */
  const neck = new THREE.Group(); neck.position.set(0, 0.47, 0); spine.add(neck);
  mesh(CIL(0.038, 0.044, 0.06, 20), M.joint, 0, 0.02, 0, neck);
  const head = new THREE.Group(); head.position.set(0, 0.06, 0); neck.add(head);
  mesh(RB(0.21, 0.21, 0.21, 0.06), M.body, 0, 0.13, 0, head);                  // Schädel
  mesh(RB(0.165, 0.125, 0.03, 0.02), M.face, 0, 0.135, 0.098, head);           // Gesicht
  J.eyeL = mesh(RB(0.050, 0.018, 0.014, 0.008), M.eye, 0.042, 0.150, 0.112, head);
  J.eyeR = mesh(RB(0.050, 0.018, 0.014, 0.008), M.eye, -0.042, 0.150, 0.112, head);
  mesh(RB(0.085, 0.011, 0.010, 0.005), M.face, 0, 0.092, 0.110, head);         // Lautsprecher
  mesh(CIL(0.010, 0.014, 0.018, 14), M.joint, 0, 0.242, -0.03, head);          // Antennensitz
  J.beacon = mesh(SPH(0.016, 16), M.beacon, 0, 0.258, -0.03, head);
  mesh(CIL(0.075, 0.085, 0.02, 24), M.accent, 0, 0.035, 0, head);              // Nackenkranz

  J.root = root; J.spine = spine; J.neck = neck; J.head = head;
  scene.add(root);
  return J;
}

/* ---------- Bühne & Licht ---------- */
{
  const plat = new THREE.Mesh(CIL(0.88, 0.92, PLATFORM_H, 56), new THREE.MeshStandardMaterial({ color: 0x17181d, metalness: 0.15, roughness: 0.82 }));
  plat.position.y = PLATFORM_H / 2; plat.receiveShadow = true; plat.castShadow = true;
  scene.add(plat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.006, 10, 90), M.accent);
  ring.rotation.x = Math.PI / 2; ring.position.y = PLATFORM_H - 0.004;
  scene.add(ring);

  const shadowFloor = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.ShadowMaterial({ opacity: 0.32 }));
  shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.position.y = 0.001; shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  scene.add(new THREE.HemisphereLight(0xdfe6ee, 0x14151a, 0.55));

  const key = new THREE.DirectionalLight(0xfff1dc, 2.4);
  key.position.set(2.6, 4.2, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 14;
  key.shadow.camera.left = -2.4; key.shadow.camera.right = 2.4;
  key.shadow.camera.top = 2.6; key.shadow.camera.bottom = -1.2;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x86b8d8, 1.0);
  rim.position.set(-3.2, 2.6, -3.4); scene.add(rim);

  const fill = new THREE.DirectionalLight(0xffffff, 0.32);
  fill.position.set(-2.2, 1.2, 2.6); scene.add(fill);

  const chestGlow = new THREE.PointLight(0xffb35c, 1.0, 2.2);
  chestGlow.intensity = 0.42; chestGlow.position.set(0, 1.34, 0.2); scene.add(chestGlow);
}

/* ---------- Animationen (prozedural, mit Weichblende) ---------- */
const TAU = Math.PI * 2;

function animIdle(t) {
  return {
    hipL: 0.02 * Math.sin(t * 0.9), hipR: 0.02 * Math.sin(t * 0.9 + Math.PI),
    kneeL: 0.03, kneeR: 0.03,
    shLx: 0.02 * Math.sin(t * 1.4), shLz: 0.12, shRx: 0.02 * Math.sin(t * 1.4 + 1), shRz: -0.12,
    elL: 0.22, elR: 0.22,
    neckYaw: 0.16 * Math.sin(t * 0.55), neckPitch: 0.05 * Math.sin(t * 0.8 + 1),
    torsoY: 0.011 * Math.sin(t * 1.4), torsoLeanX: 0.015, pelvisRoll: 0.015 * Math.sin(t * 0.7),
  };
}
function animWinken(t) {
  const b = Math.sin(t * 6.5);
  return {
    hipL: 0.015, hipR: -0.015, kneeL: 0.04, kneeR: 0.04,
    shLx: 0.28, shLz: 2.12, shRx: 0.02, shRz: -0.14,
    elL: 0.42 + 0.42 * b, elR: 0.24,
    neckYaw: 0.24 * Math.sin(t * 0.9 + 0.4), neckPitch: 0.12,
    torsoY: 0.008 * Math.sin(t * 1.4), torsoLeanX: -0.04, pelvisRoll: -0.02,
  };
}
function animGehen(t) {
  const p = t * 2.1;
  const s = Math.sin(p), c = Math.cos(p);
  return {
    hipL: 0.55 * s, hipR: -0.55 * s,
    kneeL: Math.max(0, -s) * 0.75 + 0.08, kneeR: Math.max(0, s) * 0.75 + 0.08,
    shLx: -0.40 * s, shLz: 0.06, shRx: 0.40 * s, shRz: -0.06,
    elL: 0.38, elR: 0.38,
    neckYaw: -0.07 * s, neckPitch: 0.03,
    torsoY: 0.024 * (1 + Math.cos(2 * p)) * 0.5, torsoLeanX: 0.08, pelvisRoll: 0.03 * s,
  };
}

const ANIMATIONS = {
  idle:   { fn: animIdle,   label: 'Idle',   hint: 'Eos atmet, schaut in den Raum und hält die Hände bereit.' },
  winken: { fn: animWinken, label: 'Winken', hint: 'Eos hebt die linke Hand und grüßt — bereit für Ihre Ankunft.' },
  gehen:  { fn: animGehen,  label: 'Gehen',  hint: 'Schrittfolge im Stand: Hüfte und Schultern arbeiten gegenläufig.' },
};

let animCur = 'idle', animPrev = 'idle', animBlend = 1;
const smooth = (x) => x * x * (3 - 2 * x);

function applyPose(J, t) {
  const a = ANIMATIONS[animPrev].fn(t);
  const b = ANIMATIONS[animCur].fn(t);
  const k = smooth(Math.min(1, animBlend));
  const v = {};
  for (const key in b) v[key] = a[key] + (b[key] - a[key]) * k;

  J.hipL.rotation.x = v.hipL;  J.hipR.rotation.x = v.hipR;
  J.kneeL.rotation.x = v.kneeL; J.kneeR.rotation.x = v.kneeR;
  J.shL.rotation.set(v.shLx, 0, v.shLz); J.shR.rotation.set(v.shRx, 0, v.shRz);
  J.elL.rotation.x = v.elL;  J.elR.rotation.x = v.elR;
  J.neck.rotation.set(v.neckPitch, v.neckYaw, 0);
  J.spine.position.y = 1.0 + v.torsoY;
  J.spine.rotation.x = v.torsoLeanX;
  J.pelvisMesh.rotation.z = v.pelvisRoll;

  // Mikro-Leben: Blinzeln, Leuchten
  const bl = t % 3.6;
  const eyeK = bl < 0.13 ? (0.13 - bl) / 0.13 : 1;
  J.eyeL.scale.y = 0.12 + 0.88 * eyeK;
  J.eyeR.scale.y = J.eyeL.scale.y;
  M.beacon.emissiveIntensity = 1.7 + 1.1 * Math.sin(t * 2.2);
  M.chest.emissiveIntensity = 1.25 + 0.30 * Math.sin(t * 1.4);
}

/* ---------- Kamera (Orbit per Ziehen, gedämpft) ---------- */
let yaw = 0.55, pitch = 0.15;
let tYaw = yaw, tPitch = pitch;
let dragging = false, lastPointer = { x: 0, y: 0 };
let autoRotate = true;
let lastInteract = -10;

function updateCamera(dt) {
  if (autoRotate && !dragging && (performance.now() / 1000 - lastInteract) > 2.5) tYaw += 0.11 * dt;
  yaw += (tYaw - yaw) * Math.min(1, dt * 7);
  pitch += (tPitch - pitch) * Math.min(1, dt * 7);
  const cp = Math.cos(pitch);
  camera.position.set(
    CAM_TARGET.x + Math.sin(yaw) * cp * CAM_RADIUS,
    CAM_TARGET.y + Math.sin(pitch) * CAM_RADIUS,
    CAM_TARGET.z + Math.cos(yaw) * cp * CAM_RADIUS,
  );
  camera.lookAt(CAM_TARGET);
}

function bindPointer() {
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastInteract = performance.now() / 1000;
    lastPointer = { x: e.clientX, y: e.clientY };
    canvas.classList.add('dragging');
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastPointer.x, dy = e.clientY - lastPointer.y;
    lastPointer = { x: e.clientX, y: e.clientY };
    lastInteract = performance.now() / 1000;
    tYaw += dx * 0.0046;
    tPitch = THREE.MathUtils.clamp(tPitch + dy * 0.0034, -0.04, 0.62);
  });
  const up = (e) => {
    dragging = false; canvas.classList.remove('dragging');
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) { /* ok */ }
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', () => { lastInteract = performance.now() / 1000; }, { passive: true });
}

/* ---------- UI ---------- */
const $ = (sel) => document.querySelector(sel);
const hudAnim = $('#hud-anim'), hudFinish = $('#hud-finish'), hudRotate = $('#hud-rotate');
const animHint = $('#anim-hint');

function setAnim(name) {
  if (name === animCur) return;
  animPrev = animCur; animCur = name; animBlend = 0;
  document.querySelectorAll('#anim-seg .seg-btn').forEach((b) => {
    const on = b.dataset.anim === name;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  hudAnim.textContent = ANIMATIONS[name].label;
  animHint.textContent = ANIMATIONS[name].hint;
}

function setFinish(name) {
  const f = FINISHES[name];
  M.body.color.set(f.color); M.body.metalness = f.metal; M.body.roughness = f.rough;
  hudFinish.textContent = f.label; $('#finish-val').textContent = f.label;
  document.querySelectorAll('.swatch').forEach((s) => {
    const on = s.dataset.finish === name;
    s.classList.toggle('is-on', on);
    s.setAttribute('aria-pressed', String(on));
  });
}

function bindUI() {
  document.querySelectorAll('#anim-seg .seg-btn').forEach((b) =>
    b.addEventListener('click', () => setAnim(b.dataset.anim)));

  const sw = $('#auto-rotate');
  const syncSwitch = () => {
    sw.classList.toggle('is-on', autoRotate);
    sw.setAttribute('aria-checked', String(autoRotate));
    hudRotate.textContent = autoRotate ? '⟲ Auto-Drehung an' : '⟳ Auto-Drehung aus';
  };
  sw.addEventListener('click', () => { autoRotate = !autoRotate; syncSwitch(); });
  syncSwitch();

  document.querySelectorAll('.swatch').forEach((s) =>
    s.addEventListener('click', () => setFinish(s.dataset.finish)));

  // Aktive Navigation
  const links = [...document.querySelectorAll('.nav-link')];
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      links.forEach((l) => l.classList.toggle('is-active', l.dataset.target === en.target.id));
    }
  }, { rootMargin: '-42% 0px -42% 0px' });
  document.querySelectorAll('section.sec').forEach((s) => io.observe(s));

  // Formular (Demo, nichts wird gesendet)
  const form = $('#kontakt-form'), note = $('#form-note');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const name = (d.get('name') || '').toString().trim();
    const email = (d.get('email') || '').toString().trim();
    const msg = (d.get('nachricht') || '').toString().trim();
    const okMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    if (!name || !okMail || !msg) {
      note.textContent = 'Bitte Name, gültige E-Mail und Anliegen ausfüllen.';
      note.className = 'form-note err';
      return;
    }
    note.textContent = `Danke, ${name.split(' ')[0]} — wir melden uns (Demo: es wird nichts gesendet).`;
    note.className = 'form-note ok';
    form.reset();
  });
}

/* ---------- Größe ---------- */
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

/* ---------- Loop ---------- */
let __t0 = performance.now() / 1000, __tPrev = __t0;
const J = buildRobot();
bindPointer();
bindUI();
setFinish('kondens');

/* Zustand über URL teilbar (z. B. ?anim=winken&finish=graphit) */
{
  const q = new URLSearchParams(location.search);
  if (q.has('finish') && FINISHES[q.get('finish')]) setFinish(q.get('finish'));
  if (q.has('anim') && ANIMATIONS[q.get('anim')]) setAnim(q.get('anim'));
}

if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  autoRotate = false;
  $('#auto-rotate').classList.remove('is-on');
  $('#auto-rotate').setAttribute('aria-checked', 'false');
  hudRotate.textContent = '⟳ Auto-Drehung aus';
}

renderer.setAnimationLoop(() => {
  const now = performance.now() / 1000;
  const dt = Math.min(now - __tPrev, 0.05);
  __tPrev = now;
  const t = now - __t0;
  if (animBlend < 1) animBlend = Math.min(1, animBlend + dt / 0.7);
  applyPose(J, t);
  updateCamera(dt);
  renderer.render(scene, camera);
});
