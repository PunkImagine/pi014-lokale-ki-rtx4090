/* ===================================================================
   HELION Robotik — H-2 «Astrid»
   Three.js-Szene: Roboter, Licht, Boden, Steuerung, UI
   =================================================================== */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ---------- Konstanten ---------- */
const ACCENT = 0xffab4a;
const TAU = Math.PI * 2;

/* ---------- Canvas / Renderer ---------- */
const canvas = document.getElementById('robot-canvas');
const wrap = canvas.parentElement;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1016);
scene.fog = new THREE.Fog(0x0d1016, 7, 16);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
const CAM_HOME = new THREE.Vector3(1.95, 1.62, 3.45);
const TARGET_HOME = new THREE.Vector3(0, 1.04, 0);
camera.position.copy(CAM_HOME);

/* ---------- Environment (PBR-Reflexionen) ---------- */
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

/* ---------- Licht ---------- */
const hemi = new THREE.HemisphereLight(0xbcc7d6, 0x14110c, 0.45);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xfff1de, 1.65);
key.position.set(4.5, 6.5, 4.2);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -4; key.shadow.camera.right = 4;
key.shadow.camera.top = 5; key.shadow.camera.bottom = -2;
key.shadow.camera.near = 1; key.shadow.camera.far = 20;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
scene.add(key);

const rim = new THREE.DirectionalLight(0x86a8e8, 1.9);
rim.position.set(-5.5, 3.8, -4.5);
scene.add(rim);

const fill = new THREE.DirectionalLight(0xffffff, 0.35);
fill.position.set(-2, 2.2, 5);
scene.add(fill);

/* ---------- Boden & Plattform ---------- */
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(34, 64),
  new THREE.MeshStandardMaterial({ color: 0x090c12, roughness: 0.96, metalness: 0.02 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.14;
ground.receiveShadow = true;
scene.add(ground);

const platform = new THREE.Mesh(
  new THREE.CylinderGeometry(1.95, 2.06, 0.14, 72),
  new THREE.MeshStandardMaterial({ color: 0x13161d, roughness: 0.75, metalness: 0.08, envMapIntensity: 0.18 })
);
platform.position.y = -0.07;
platform.receiveShadow = true;
scene.add(platform);

const rimRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.95, 0.02, 12, 96),
  new THREE.MeshStandardMaterial({ color: 0x0e0e10, emissive: ACCENT, emissiveIntensity: 1.35, roughness: 0.55, metalness: 0.2 })
);
rimRing.rotation.x = Math.PI / 2;
rimRing.position.y = 0.002;
rimRing.visible = true;
scene.add(rimRing);

/* ---------- Materialien ---------- */
const matPearl  = new THREE.MeshStandardMaterial({ color: 0xe9e6de, metalness: 0.45, roughness: 0.32, envMap: envTex, envMapIntensity: 0.72 });
const matDark   = new THREE.MeshStandardMaterial({ color: 0x22252c, metalness: 0.72, roughness: 0.42, envMap: envTex, envMapIntensity: 0.5 });
const matMid    = new THREE.MeshStandardMaterial({ color: 0x6d727c, metalness: 0.85, roughness: 0.35, envMap: envTex, envMapIntensity: 0.7 });
const matRubber = new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0.2,  roughness: 0.85 });
const matVisor  = new THREE.MeshStandardMaterial({ color: 0x241704, emissive: ACCENT, emissiveIntensity: 1.7, metalness: 0.4, roughness: 0.3 });
const matChest  = new THREE.MeshStandardMaterial({ color: 0x1a1204, emissive: ACCENT, emissiveIntensity: 1.25, metalness: 0.4, roughness: 0.3 });
const matEye    = new THREE.MeshStandardMaterial({ color: 0x1a1204, emissive: 0xffb24a, emissiveIntensity: 2.1, roughness: 0.3 });

/* ---------- Roboter-Aufbau ----------
   Einheiten in Metern; Roboter stehend, Füße auf y = 0.                    */
const robot = new THREE.Group();
scene.add(robot);

const body = new THREE.Group();          // Rumpf-Teil (kann schweben/atmen)
robot.add(body);

function part(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/* Beine (Root im Roboter, nicht in der Body-Gruppe) */
function buildLeg(side) {
  //  side: +1 (Beine links?) — wir verwenden side = +1 für die Rechte-seite im Bild
  const hip = new THREE.Group();
  hip.position.set(0.16 * side, 0.98, 0);
  robot.add(hip);

  part(hip, new RoundedBoxGeometry(0.21, 0.46, 0.24, 4, 0.06), matPearl, 0, -0.23, 0);   // Oberschenkel
  part(hip, new THREE.SphereGeometry(0.085, 24, 18), matDark, 0, 0.0, 0);                // Hüftkugel

  const knee = new THREE.Group();
  knee.position.set(0, -0.46, 0);
  hip.add(knee);

  part(knee, new THREE.CylinderGeometry(0.055, 0.055, 0.22, 16), matMid, 0, 0, 0, 0, 0, Math.PI / 2); // Kniewelle
  part(knee, new RoundedBoxGeometry(0.17, 0.42, 0.19, 4, 0.055), matPearl, 0, -0.22, 0);  // Unterschenkel
  part(knee, new RoundedBoxGeometry(0.20, 0.10, 0.22, 4, 0.03), matDark, 0, -0.44, 0);    // Schienbein-Abdeckung

  const ankle = new THREE.Group();
  ankle.position.set(0, -0.44, 0);
  knee.add(ankle);

  part(ankle, new RoundedBoxGeometry(0.25, 0.11, 0.40, 4, 0.035), matRubber, 0, -0.055, 0.06); // Fuß
  part(ankle, new RoundedBoxGeometry(0.23, 0.05, 0.36, 4, 0.02), matPearl, 0, 0.005, 0.05);   // Fußkappe

  return { hip, knee };
}
const legL = buildLeg(-1);   // Welt-x negativ = sichtbar links? (Roboter schaut Richtung +z)
const legR = buildLeg(+1);

/* Pelvis */
const pelvis = part(body, new RoundedBoxGeometry(0.42, 0.21, 0.28, 4, 0.06), matDark, 0, 1.03, 0);
part(body, new RoundedBoxGeometry(0.46, 0.07, 0.30, 4, 0.03), matMid, 0, 1.135, 0);           // Gürtelband

/* Rumpf */
const torso = new THREE.Group();
torso.position.set(0, 1.14, 0);
body.add(torso);
part(torso, new RoundedBoxGeometry(0.44, 0.14, 0.26, 4, 0.04), matDark, 0, 0.06, 0);          // Unterkorb
const chestMesh = part(torso, new RoundedBoxGeometry(0.54, 0.46, 0.34, 5, 0.09), matPearl, 0, 0.36, 0);
part(torso, new RoundedBoxGeometry(0.34, 0.10, 0.06, 4, 0.025), matDark, 0, 0.44, 0.155);      // Brustplatten-unten
const chestLight = part(torso, new RoundedBoxGeometry(0.2, 0.06, 0.035, 3, 0.014), matChest, 0, 0.36, 0.172);
const chestVst = part(torso, new THREE.CylinderGeometry(0.035, 0.035, 0.1, 12), matMid, 0, 0.585, 0);

/* Nacken & Kopf */
const neck = new THREE.Group();
neck.position.set(0, 1.66, 0);
body.add(neck);
part(neck, new THREE.CylinderGeometry(0.075, 0.09, 0.10, 20), matDark, 0, -0.03, 0);

const head = new THREE.Group();
head.position.set(0, 0.05, 0);
neck.add(head);
part(head, new RoundedBoxGeometry(0.30, 0.30, 0.28, 4, 0.09), matPearl, 0, 0.19, 0);           // Kopf
const visor = part(head, new RoundedBoxGeometry(0.26, 0.13, 0.06, 4, 0.045), matVisor, 0, 0.225, 0.135);
part(head, new RoundedBoxGeometry(0.055, 0.14, 0.12, 3, 0.02), matDark, -0.175, 0.20, 0);     // Ohroffen links
part(head, new RoundedBoxGeometry(0.055, 0.14, 0.12, 3, 0.02), matDark,  0.175, 0.20, 0);     // rechts
part(head, new THREE.CylinderGeometry(0.012, 0.012, 0.12, 10), matMid, 0.10, 0.40, -0.02);    // Antenne
const antennaTip = part(head, new THREE.SphereGeometry(0.025, 12, 10), matEye, 0.10, 0.465, -0.02);

/* Schultern & Arme */
function buildArm(side) {
  const shoulder = new THREE.Group();
  shoulder.position.set(0.36 * side, 1.47, 0);
  body.add(shoulder);

  part(shoulder, new RoundedBoxGeometry(0.19, 0.17, 0.19, 4, 0.06), matPearl, 0, 0, 0);        // Schulterpolster
  part(shoulder, new THREE.SphereGeometry(0.095, 24, 18), matDark, 0, 0, 0);                   // Schulterkugel

  part(shoulder, new RoundedBoxGeometry(0.135, 0.34, 0.15, 4, 0.045), matPearl, 0, -0.235, 0); // Oberarm

  const elbow = new THREE.Group();
  elbow.position.set(0, -0.41, 0);
  shoulder.add(elbow);

  part(elbow, new THREE.SphereGeometry(0.085, 22, 16), matDark, 0, 0, 0);                      // Ellenkugel
  part(elbow, new RoundedBoxGeometry(0.115, 0.33, 0.13, 4, 0.04), matPearl, 0, -0.175, 0);     // Unterarm
  part(elbow, new RoundedBoxGeometry(0.12, 0.09, 0.14, 3, 0.03), matDark, 0, -0.39, 0);       // Handgelenke
  part(elbow, new RoundedBoxGeometry(0.105, 0.10, 0.15, 3, 0.035), matDark, 0, -0.475, 0.015); // Hand

  return { shoulder, elbow };
}
const armL = buildArm(-1);
const armR = buildArm(+1);

/* Zielpunkt für Kamera — Robotermitte */
const robotMidY = 1.0;

/* ---------- Steuerung ---------- */
const params = new URLSearchParams(location.search);
const FREEZE = params.has('freeze') ? parseFloat(params.get('freeze')) : null;
const AUTO_ON = params.get('auto') !== '0' && FREEZE === null;

const controls = new OrbitControls(camera, canvas);
controls.target.copy(TARGET_HOME);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 2.1;
controls.maxDistance = 8;
controls.maxPolarAngle = 1.52;
controls.autoRotate = AUTO_ON;
controls.autoRotateSpeed = 0.85;
controls.update();

/* ---------- Zustand / Animations-Logik ---------- */
let mode = 'idle';
let phase = 0;          // Gehen-Phasen
let visorBlink = 0;
let visorBlinkTimer = 2.6;
const clock = new THREE.Timer();
clock.connect(document);

const badge = document.getElementById('mode-badge');
const animBtns = [...document.querySelectorAll('.anim-btn')];
const motionCards = [...document.querySelectorAll('.motion-card')];
const motionHint = document.getElementById('motion-hint');

const badgeLabel = { idle: 'Idle', walk: 'Gehen', wave: 'Winken' };

function setMode(next) {
  if (!badgeLabel[next]) return;
  mode = next;
  animBtns.forEach(b => b.classList.toggle('is-active', b.dataset.anim === next));
  motionCards.forEach(c => {
    const active = c.dataset.motion === next;
    c.classList.toggle('is-active', active);
    c.querySelector('.motion-status').textContent = active ? 'Aktiv' : 'Bereit';
  });
  badge.innerHTML = `<i class="dot"></i>${badgeLabel[next]}`;
}

animBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.anim)));

const initialMode = new URLSearchParams(location.search).get('mode');
if (initialMode && badgeLabel[initialMode]) setMode(initialMode);

motionCards.forEach(card => card.addEventListener('click', () => {
  setMode(card.dataset.motion);
  motionHint.hidden = false;
  motionHint.textContent = `Animation „${badgeLabel[card.dataset.motion]}" angewählt — schauen Sie in den Viewer oben.`;
  clearTimeout(motionHint._t);
  motionHint._t = setTimeout(() => { motionHint.hidden = true; }, 3200);
  document.getElementById('uebersicht').scrollIntoView({ behavior: 'smooth', block: 'start' });
}));

/* Kamera-Reset mit weicher Überblendung */
const btnReset = document.getElementById('btn-reset');
let camTween = null;
btnReset.addEventListener('click', () => {
  camTween = {
    t: 0,
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
    toPos: CAM_HOME.clone(),
    toTarget: TARGET_HOME.clone()
  };
});

const btnRotate = document.getElementById('btn-rotate');
btnRotate.classList.toggle('is-on', controls.autoRotate);
btnRotate.setAttribute('aria-pressed', String(controls.autoRotate));
btnRotate.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  const on = controls.autoRotate;
  btnRotate.classList.toggle('is-on', on);
  btnRotate.setAttribute('aria-pressed', String(on));
});

/* ---------- Canvas-Größe ---------- */
function resize() {
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  if (w === 0 || h === 0) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(wrap);
window.addEventListener('resize', resize);
resize();

/* ---------- Render-Loop ---------- */
function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

function update(dt, t) {
  // Deterministischer Test-Modus: T fest, kein Phasen-Fortschritt
  const frozen = FREEZE !== null;
  const tt = frozen ? FREEZE : t;

  // Leichtgewicht-Dämpfung der Kamera-Tween
  if (camTween) {
    camTween.t += dt / 0.7;
    const k = easeInOut(Math.min(camTween.t, 1));
    camera.position.lerpVectors(camTween.fromPos, camTween.toPos, k);
    controls.target.lerpVectors(camTween.fromTarget, camTween.toTarget, k);
    if (camTween.t >= 1) camTween = null;
  }

  // Visier-Blink
  visorBlinkTimer -= dt;
  if (visorBlinkTimer <= 0) { visorBlink = 0.16; visorBlinkTimer = 2.4 + Math.random() * 2.2; }
  if (visorBlink > 0) visorBlink -= dt;
  const blink = visorBlink > 0 ? 0.25 : 1.0;

  const breath = Math.sin(tt * 1.5);
  const visorBase = (mode === 'wave' ? 2.1 : 1.7) + 0.25 * Math.sin(tt * 2.3);
  matVisor.emissiveIntensity = visorBase * blink;
  matChest.emissiveIntensity = (1.25 + 0.2 * Math.sin(tt * 3.1)) * blink;

  if (mode === 'idle') {
    body.position.y = 0.018 * breath;
    body.rotation.z = 0.018 * Math.sin(tt * 0.85);
    body.rotation.y = 0.06 * Math.sin(tt * 0.45);
    head.rotation.y = 0.14 * Math.sin(tt * 0.55);
    head.rotation.x = 0.04 * Math.sin(tt * 0.9);
    head.rotation.z = 0;
    armL.shoulder.rotation.set(0.03 * Math.sin(tt * 1.5), 0, 0.05 + 0.02 * Math.sin(tt * 1.1));
    armR.shoulder.rotation.set(0.03 * Math.sin(tt * 1.5 + 1.4), 0, -0.05 - 0.02 * Math.sin(tt * 1.3));
    armL.elbow.rotation.set(0.06 * Math.sin(tt * 1.5 + 0.6), 0, 0);
    armR.elbow.rotation.set(0.06 * Math.sin(tt * 1.5 + 2.1), 0, 0);
    legL.hip.rotation.set(0, 0, 0);
    legR.hip.rotation.set(0, 0, 0);
    legL.knee.rotation.set(0, 0, 0);
    legR.knee.rotation.set(0, 0, 0);
  }

  else if (mode === 'walk') {
    if (!frozen) phase += dt * 4.6;
    const p = frozen ? FREEZE : phase;
    const bob = Math.abs(Math.sin(2 * p)) * 0.05;
    body.position.y = bob;
    body.rotation.z = 0.06 * Math.sin(2 * p);
    body.rotation.y = Math.sin(p * 2) * 0.05;
    head.rotation.y = 0.08 * Math.sin(p);
    head.rotation.x = 0.03 * Math.sin(2 * p);
    head.rotation.z = 0;

    const legSwing = Math.sin(p) * 0.62;
    const opposite = Math.sin(p + Math.PI) * 0.62;
    legL.hip.rotation.x = legSwing;
    legR.hip.rotation.x = opposite;
    legL.knee.rotation.x = Math.max(0, -Math.sin(p)) * 1.3;
    legR.knee.rotation.x = Math.max(0, Math.sin(p)) * 1.3;

    armL.shoulder.rotation.set(-legSwing * 1.05, 0, 0.08);
    armR.shoulder.rotation.set(-opposite * 1.05, 0, -0.08);
    armL.elbow.rotation.set(0.45 + 0.25 * Math.sin(p), 0, 0);
    armR.elbow.rotation.set(0.45 + 0.25 * Math.sin(p + Math.PI), 0, 0);
  }

  else if (mode === 'wave') {
    if (!frozen) phase += dt * 1.6;
    body.position.y = 0.02 * Math.sin(tt * 1.4);
    body.rotation.y = 0.1 * Math.sin(tt * 0.8);
    armR.shoulder.rotation.z = 2.35 + 0.05 * Math.sin(tt * 7);   // rechter Arm (Bild-rechts) hoch
    armR.shoulder.rotation.x = 0.14 * Math.sin(tt * 7 + 0.5);
    armR.elbow.rotation.z = 0.75 + 0.45 * Math.sin(tt * 7); // Hand winkt
    armR.elbow.rotation.x = 0.18 * Math.sin(tt * 7 + 0.4);
    armL.shoulder.rotation.set(0.05, 0, 0.12 + 0.03 * Math.sin(tt * 1.9));
    armL.elbow.rotation.set(0.4, 0, 0);
    head.rotation.y = 0.24;       // Kopf neigt sich zum winkenden Arm
    head.rotation.x = 0.06 + 0.03 * Math.sin(tt * 7);
    head.rotation.z = -0.12;
    legL.hip.rotation.set(0, 0, 0);
    legR.hip.rotation.set(0, 0, 0);
    legL.knee.rotation.set(0, 0, 0);
    legR.knee.rotation.set(0, 0, 0);
  }

  controls.update();
}

function loop(timestamp) {
  requestAnimationFrame(loop);
  clock.update(timestamp);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsed();
  update(dt, t);
  renderer.render(scene, camera);
}
loop();

/* ---------- Navigation: aktive Sektion markieren ---------- */
const navLinks = [...document.querySelectorAll('.nav-link')];
const sections = [...document.querySelectorAll('main section[id]')];
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      navLinks.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + e.target.id));
    }
  });
}, { rootMargin: '-40% 0px -55% 0px' });
sections.forEach(s => io.observe(s));

/* ---------- Kontakt-Formular (Demo) ---------- */
const form = document.getElementById('contact-form');
const nameInput = document.getElementById('f-name');
const emailInput = document.getElementById('f-email');
const msgInput = document.getElementById('f-msg');

function setFieldState(input, valid, errorId) {
  const field = input.closest('.field');
  field.classList.toggle('has-error', !valid);
}

function validate(input, test) {
  // Der Fehlerzustand liegt on der .field-Knospe
  const ok = test(input.value);
  setFieldState(input, ok);
  return ok;
}

[nameInput, emailInput, msgInput].forEach(input => {
  input.addEventListener('input', () => {
    if (input === nameInput) validate(input, v => v.trim().length >= 2);
    if (input === emailInput) validate(input, v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v));
    if (input === msgInput) validate(input, v => v.trim().length >= 10);
  });
});

form.addEventListener('submit', e => {
  e.preventDefault();
  const okName = validate(nameInput, v => v.trim().length >= 2);
  const okEmail = validate(emailInput, v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v));
  const okMsg = validate(msgInput, v => v.trim().length >= 10);
  if (okName && okEmail && okMsg) {
    document.getElementById('form-success').hidden = false;
    form.querySelector('button[type="submit"]').disabled = true;
    form.querySelector('button[type="submit"]').textContent = 'Gesendet';
    form.classList.add('is-done');
  }
});
