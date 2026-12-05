import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Robot, MODES, FINISHES } from './robot.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);

// ================= Szene =================
const host = document.getElementById('buehne-canvas');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearColor(0x000000, 0);
host.appendChild(renderer.domElement);
renderer.domElement.setAttribute('aria-label', '3D-Ansicht des Roboters ASTER. Ziehen zum Drehen.');
renderer.domElement.setAttribute('role', 'img');

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

// Licht: warmes Hauptlicht, kühles Gegenlicht, weiche Aufhellung
const hemi = new THREE.HemisphereLight(0xe6ebf2, 0x2a251e, 0.55);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xfff3e4, 2.6);
key.position.set(2.6, 4.2, 3.2);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -1.6;
key.shadow.camera.right = 1.6;
key.shadow.camera.top = 2.2;
key.shadow.camera.bottom = -1.0;
key.shadow.camera.near = 1;
key.shadow.camera.far = 12;
key.shadow.bias = -0.0008;
key.shadow.normalBias = 0.045;
key.shadow.radius = 1;
scene.add(key);

const rim = new THREE.DirectionalLight(0xd9e4ff, 1.7);
rim.position.set(-3.2, 2.8, -3.0);
scene.add(rim);

const warmRim = new THREE.DirectionalLight(0xe8c08a, 0.9);
warmRim.position.set(3.4, 1.6, -2.6);
scene.add(warmRim);

const fill = new THREE.DirectionalLight(0xffffff, 0.45);
fill.position.set(-2.5, 1.2, 3.5);
scene.add(fill);

// Plattform
const platform = new THREE.Mesh(
  new THREE.CylinderGeometry(1.15, 1.19, 0.06, 128),
  new THREE.MeshStandardMaterial({ color: 0x111215, metalness: 0.0, roughness: 0.92, envMapIntensity: 0.08 })
);
platform.position.y = -0.03;
platform.receiveShadow = true;
scene.add(platform);

const ring = new THREE.Mesh(
  new THREE.RingGeometry(1.085, 1.095, 160),
  new THREE.MeshBasicMaterial({ color: 0xc9a46a, transparent: true, opacity: 0.65 })
);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.002;
scene.add(ring);

// Laufband-Linien (nur sichtbar beim Gehen)
function makeLinesTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 256);
  g.fillStyle = 'rgba(236,231,222,1)';
  for (let i = 0; i < 8; i++) g.fillRect(0, i * 32, 64, 2);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 4);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function makeRadialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.55, '#888888');
  gr.addColorStop(1, '#000000');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
const linesTex = makeLinesTexture();
const lines = new THREE.Mesh(
  new THREE.CircleGeometry(1.06, 96),
  new THREE.MeshBasicMaterial({ map: linesTex, alphaMap: makeRadialTexture(), transparent: true, opacity: 0, depthWrite: false })
);
lines.rotation.x = -Math.PI / 2;
lines.position.y = 0.003;
scene.add(lines);

// Roboter
const robot = new Robot();
scene.add(robot.root);

// ================= Kamera & Steuerung =================
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.enablePan = false;
controls.enableZoom = false;
controls.rotateSpeed = 0.55;
controls.minPolarAngle = 0.95;
controls.maxPolarAngle = 1.62;
controls.autoRotate = !reduceMotion;
controls.autoRotateSpeed = 0.45;

const VIEWS = {
  uebersicht: { target: [0, 0.82, 0], dist: 5.35, phi: 1.39, theta: 0.42 },
  technik:    { target: [0, 0.84, 0], dist: 5.3, phi: 1.38, theta: -0.5 },
  bewegung:   { target: [0, 0.82, 0], dist: 5.35, phi: 1.40, theta: 0.62 },
  kopf:       { target: [0, 1.6, 0], dist: 2.1, phi: 1.42, theta: 0.48 },
  rumpf:      { target: [0, 1.2, 0], dist: 2.8, phi: 1.36, theta: -2.45 },
  arme:       { target: [0, 1.12, 0], dist: 3.1, phi: 1.38, theta: -0.75 },
  beine:      { target: [0, 0.55, 0], dist: 2.9, phi: 1.30, theta: 0.55 },
};

const sph = new THREE.Spherical();
function placeCamera(v) {
  controls.target.set(...v.target);
  sph.set(v.dist, v.phi, v.theta);
  camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph));
  controls.update();
}

let tween = null;
function flyTo(name) {
  const v = VIEWS[name];
  if (!v) return;
  tween = { target: new THREE.Vector3(...v.target), dist: v.dist, phi: v.phi, theta: v.theta };
  if (reduceMotion) { placeCamera(v); tween = null; }
}
function stepTween(dt) {
  if (!tween) return;
  const k = 1 - Math.exp(-dt * 2.4);
  const off = camera.position.clone().sub(controls.target);
  sph.setFromVector3(off);
  controls.target.lerp(tween.target, k);
  let dTheta = tween.theta - sph.theta;
  dTheta = Math.atan2(Math.sin(dTheta), Math.cos(dTheta));
  sph.theta += dTheta * k;
  sph.phi += (tween.phi - sph.phi) * k;
  sph.radius += (tween.dist - sph.radius) * k;
  camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph));
  if (Math.abs(dTheta) < 0.002 && Math.abs(tween.dist - sph.radius) < 0.003 && controls.target.distanceTo(tween.target) < 0.002) tween = null;
}
controls.addEventListener('start', () => { tween = null; host.classList.add('is-dragging'); });
controls.addEventListener('end', () => host.classList.remove('is-dragging'));

placeCamera(VIEWS.uebersicht);

// Größe an Bühne anpassen
function resize() {
  const w = host.clientWidth;
  const h = host.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px';
  renderer.domElement.style.height = h + 'px';
  camera.aspect = w / h;
  // bei schmaler Bühne etwas mehr Abstand
  camera.zoom = Math.min(1, camera.aspect / 0.95);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);
resize();

// Kopf folgt dem Zeiger
host.addEventListener('pointermove', (e) => {
  const r = host.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 2 - 1;
  const y = ((e.clientY - r.top) / r.height) * 2 - 1;
  robot.lookTarget.set(THREE.MathUtils.clamp(x, -1, 1), THREE.MathUtils.clamp(y, -1, 1));
});
host.addEventListener('pointerleave', () => robot.lookTarget.set(0, 0));

// Rendern nur, wenn die Bühne sichtbar ist
let stageVisible = true;
new IntersectionObserver((entries) => {
  stageVisible = entries[0].isIntersecting;
}).observe(host);

const timer = new THREE.Timer();
timer.connect(document);
function loop(ts) {
  timer.update(ts);
  const dt = Math.min(timer.getDelta(), 0.05);
  if (stageVisible && !document.hidden) {
    const gridSpeed = robot.update(dt);
    linesTex.offset.y -= gridSpeed * robot.tempo * dt * (linesTex.repeat.y / 2.12);
    lines.material.opacity = 0.16 * robot.walkWeight;
    stepTween(dt);
    controls.update(dt);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ================= Oberfläche =================
const statusMode = document.getElementById('status-modus');
const MODE_LABEL = { ruhe: 'Ruhe', gehen: 'Gehen', winken: 'Winken', hocke: 'Hocke' };

function setMode(mode) {
  if (!MODES.includes(mode)) return;
  robot.setMode(mode);
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  statusMode.textContent = MODE_LABEL[mode];
}
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

window.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select')) return;
  const idx = ['1', '2', '3', '4'].indexOf(e.key);
  if (idx >= 0) setMode(MODES[idx]);
});

const tempo = document.getElementById('tempo');
const tempoOut = document.getElementById('tempo-wert');
tempo.addEventListener('input', () => {
  robot.tempo = Number(tempo.value);
  tempoOut.textContent = Number(tempo.value).toFixed(2).replace('.', ',') + '×';
});

// Ausführung
const finishLabel = document.getElementById('status-ausfuehrung');
document.querySelectorAll('[data-finish]').forEach((b) => b.addEventListener('click', () => {
  const name = b.dataset.finish;
  if (!FINISHES[name]) return;
  robot.setFinish(name);
  document.querySelectorAll('[data-finish]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  finishLabel.textContent = b.getAttribute('aria-label');
}));

// Auto-Drehung & Ansicht
const autoBtn = document.getElementById('auto-drehung');
function setAuto(on) {
  controls.autoRotate = on;
  autoBtn.setAttribute('aria-pressed', String(on));
}
setAuto(controls.autoRotate);
autoBtn.addEventListener('click', () => setAuto(!controls.autoRotate));

let currentSection = 'uebersicht';
let selectedPart = null;
document.getElementById('ansicht-reset').addEventListener('click', () => {
  flyTo(selectedPart || (VIEWS[currentSection] ? currentSection : 'uebersicht'));
});

// Bauteile (Technik)
const parts = document.querySelectorAll('[data-part]');
function selectPart(part) {
  selectedPart = part;
  robot.setHighlight(part);
  parts.forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.part === part)));
  if (part) {
    setAuto(false);
    flyTo(part);
  } else {
    flyTo(VIEWS[currentSection] ? currentSection : 'uebersicht');
  }
}
parts.forEach((p) => p.addEventListener('click', () => {
  selectPart(selectedPart === p.dataset.part ? null : p.dataset.part);
}));

// Navigation: aktiver Abschnitt
const navLinks = document.querySelectorAll('.nav__links a');
const sections = document.querySelectorAll('main section[id]');
function onSection(id) {
  if (id === currentSection) return;
  const prev = currentSection;
  currentSection = id;
  navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + id));
  if (prev === 'technik' && selectedPart) {
    selectedPart = null;
    robot.setHighlight(null);
    parts.forEach((p) => p.setAttribute('aria-pressed', 'false'));
  }
  if (VIEWS[id] && !selectedPart) flyTo(id);
}
const so = new IntersectionObserver((entries) => {
  entries.forEach((en) => { if (en.isIntersecting) onSection(en.target.id); });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach((s) => so.observe(s));

// Header-Schatten beim Scrollen
const nav = document.querySelector('.nav');
const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Direktlinks (?modus=gehen, ?teil=kopf, ?ausfuehrung=graphit)
if (params.get('modus')) setMode(params.get('modus'));
if (params.get('ausfuehrung')) document.querySelector(`[data-finish="${params.get('ausfuehrung')}"]`)?.click();
if (params.get('teil')) {
  const p = params.get('teil');
  setTimeout(() => selectPart(p), 50);
}
if (params.get('statisch') === '1') { setAuto(false); }
if (params.get('zeit')) robot.time = Number(params.get('zeit')) || 0;
if (params.get('tempo') !== null) robot.tempo = Math.max(0, Number(params.get('tempo')) || 0);
if (params.get('modus')) robot.snap();

// ================= Kontaktformular =================
const form = document.getElementById('kontakt-form');
const okBox = document.getElementById('form-ok');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  let valid = true;
  form.querySelectorAll('[data-pflicht]').forEach((field) => {
    const wrap = field.closest('.feld');
    let ok = field.type === 'checkbox' ? field.checked : field.value.trim().length > 1;
    if (field.type === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(field.value.trim());
    wrap.classList.toggle('is-fehler', !ok);
    field.setAttribute('aria-invalid', String(!ok));
    if (!ok) valid = false;
  });
  if (!valid) {
    form.querySelector('[aria-invalid="true"]')?.focus();
    okBox.hidden = true;
    return;
  }
  const name = form.querySelector('#f-name').value.trim().split(' ')[0];
  okBox.querySelector('strong').textContent = `Danke, ${name}.`;
  okBox.hidden = false;
  form.reset();
});
form.querySelectorAll('[data-pflicht]').forEach((f) => f.addEventListener('input', () => {
  f.closest('.feld').classList.remove('is-fehler');
  f.removeAttribute('aria-invalid');
}));

window.__aster = { robot, setMode, selectPart, flyTo, controls };
