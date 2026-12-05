/* =========================================================
   NORDA – AURA-7: Szene, Kamera/Controls, UI-Verdrahtung
   ========================================================= */
import * as THREE from '../vendor/three/build/three.module.js';
import { buildRobot } from './robot.js';

var canvas   = document.getElementById('stage');
var stage    = canvas.parentElement;
var robot    = buildRobot();
var joints   = robot.joints;
var animable = robot.animatable;
var modes    = robot.modes;

/* ---------------- Renderer ---------------- */
var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

/* ---------------- Szene ---------------- */
var scene = new THREE.Scene();
scene.background = new THREE.Color(0x0E131A);
scene.fog = new THREE.Fog(0x0E131A, 8.5, 18);

scene.add(robot.group);

/* ---------------- Licht ---------------- */
scene.add(new THREE.AmbientLight(0x8FA3B8, 0.34));
var hemi = new THREE.HemisphereLight(0x9DB2C6, 0x0A0E13, 0.5);
scene.add(hemi);

var key = new THREE.DirectionalLight(0xEFF2F8, 1.35);
key.position.set(4.2, 6.5, 2.6);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.bias = -0.0006;
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 22;
key.shadow.camera.left = -4; key.shadow.camera.right = 4;
key.shadow.camera.top = 5;   key.shadow.camera.bottom = -4;
scene.add(key);

var fill = new THREE.DirectionalLight(0x7FA0B5, 0.45);
fill.position.set(-3.8, 2.8, 1.4);
scene.add(fill);

var rim = new THREE.DirectionalLight(0x9FD8E8, 0.55);
rim.position.set(-1.2, 3.2, -4.6);
scene.add(rim);

var glow = new THREE.PointLight(0x52D8C3, 0.5, 6);
glow.position.set(0, 1.3, 0.8);
scene.add(glow);

/* ---------------- Kamera + Orbit ---------------- */
var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
var target = new THREE.Vector3(0, 0.95, 0);
var azimuth = 0.55, polar = 0.95, distance = 5.4;
var autoSpin = true, dragging = false;
var lastPx = 0, lastPy = 0;

function updateCamera() {
  var s = Math.sin(polar);
  camera.position.set(
    target.x + distance * s * Math.sin(azimuth),
    target.y + distance * Math.cos(polar),
    target.z + distance * s * Math.cos(azimuth)
  );
  camera.lookAt(target);
}
updateCamera();

stage.addEventListener('pointerdown', function (e) {
  dragging = true;
  lastPx = e.clientX; lastPy = e.clientY;
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', function (e) {
  if (!dragging) return;
  var dx = e.clientX - lastPx, dy = e.clientY - lastPy;
  lastPx = e.clientX; lastPy = e.clientY;
  azimuth -= dx * 0.0042;
  polar = Math.min(1.58, Math.max(0.42, polar + dy * 0.0042));
  autoSpin = false;
});
window.addEventListener('pointerup', function () { dragging = false; });
window.addEventListener('pointercancel', function () { dragging = false; });
stage.addEventListener('wheel', function (e) {
  e.preventDefault();
  autoSpin = false;
  distance = Math.min(8.5, Math.max(3.2, distance + e.deltaY * 0.004));
}, { passive: false });

/* ---------------- Animation ---------------- */
var t = 0, lastT = performance.now();
var currentMode = 'idle';
var targetAngles = modes.idle(t);

function blink(t) {
  var p = t % 3.4;
  var tri = Math.max(0, 1 - Math.abs((p - 2.0) / 0.14));
  var r = 1 - tri;
  return r * r * (3 - 2 * r);
}

function frame(now) {
  var dt = Math.min((now - lastT) / 1000, 0.05);
  lastT = now;
  t += dt;
  if (autoSpin && !dragging) azimuth += dt * 0.07;

  var tgt = modes[currentMode](t);
  var k = 1 - Math.exp(-6 * dt);
  function lerp(a, b) { return a + (b - a) * k; }

  joints.head.rotation.x  = lerp(joints.head.rotation.x,  tgt.headX);
  joints.head.rotation.y  = lerp(joints.head.rotation.y,  tgt.headY);
  joints.head.rotation.z  = lerp(joints.head.rotation.z,  tgt.headZ);
  joints.shoulderL.rotation.x = lerp(joints.shoulderL.rotation.x, tgt.shoulderLX);
  joints.shoulderR.rotation.x = lerp(joints.shoulderR.rotation.x, tgt.shoulderRX);
  joints.elbowL.rotation.x  = lerp(joints.elbowL.rotation.x,  tgt.elbowLX);
  joints.elbowR.rotation.x  = lerp(joints.elbowR.rotation.x,  tgt.elbowRX);
  joints.hipL.rotation.x    = lerp(joints.hipL.rotation.x,   tgt.hipLX);
  joints.hipR.rotation.x    = lerp(joints.hipR.rotation.x,   tgt.hipRX);
  joints.kneeL.rotation.x   = lerp(joints.kneeL.rotation.x,  tgt.kneeLX);
  joints.kneeR.rotation.x   = lerp(joints.kneeR.rotation.x,  tgt.kneeRX);

  // Fuß flach halten: Schenkel-Knie-Drehung kompensieren
  joints.ankleL.rotation.x = -(joints.hipL.rotation.x + joints.kneeL.rotation.x);
  joints.ankleR.rotation.x = -(joints.hipR.rotation.x + joints.kneeR.rotation.x);

  animable.root.position.y   = lerp(animable.root.position.y,   tgt.rootY);
  animable.pelvis.position.x = lerp(animable.pelvis.position.x, tgt.pelvisX);
  animable.pelvis.position.y = lerp(animable.pelvis.position.y, tgt.pelvisY);
  animable.torso.rotation.x  = lerp(animable.torso.rotation.x,  tgt.torsoX);

  var eI = 0.7 + 0.25 * Math.sin(t * 2.4);
  animable.chestRing.material.emissiveIntensity = lerp(
    animable.chestRing.material.emissiveIntensity, eI);
  animable.visor.scale.y = lerp(animable.visor.scale.y, 0.12 + 0.88 * blink(t));

  updateCamera();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------------- Resize ---------------- */
function resize() {
  var w = stage.clientWidth, h = stage.clientHeight;
  if (w === 0 || h === 0) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
var ro = new ResizeObserver(resize);
ro.observe(stage);
resize();

/* ---------------- UI ---------------- */
var segBtns = Array.prototype.slice.call(document.querySelectorAll('.seg-btn[data-mode]'));
var spinBtn = document.getElementById('btn-spin');
var form = document.getElementById('contact-form');
var formNote = document.getElementById('form-note');

function setMode(m) {
  currentMode = m;
  segBtns.forEach(function (b) {
    var on = b.dataset.mode === m;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
segBtns.forEach(function (b) {
  b.addEventListener('click', function () { setMode(b.dataset.mode); });
});

function setSpin(on) {
  autoSpin = on;
  spinBtn.classList.toggle('is-on', on);
  spinBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
}
spinBtn.addEventListener('click', function () { setSpin(!autoSpin); });

var q = new URLSearchParams(window.location.search);
if (q.has('mode')) setMode(q.get('mode'));
if (q.has('aut')) setSpin(q.get('aut') === '1');

form.addEventListener('submit', function (e) {
  e.preventDefault();
  if (form.checkValidity()) {
    formNote.hidden = false;
    formNote.classList.add('form-note-shown');
  } else {
    formNote.hidden = true;
  }
});

/* ---------------- Navigation Highlight ---------------- */
var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
var navIds = navLinks.map(function (a) { return a.getAttribute('href').slice(1); });
var sections = navIds.map(function (id) { return document.getElementById(id); }).filter(Boolean);
var io = new IntersectionObserver(function (entries) {
  entries.forEach(function (en) {
    if (en.isIntersecting) {
      var id = en.target.id;
      navLinks.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + id);
      });
    }
  });
}, { rootMargin: '-45% 0px -45% 0px' });
sections.forEach(function (s) { io.observe(s); });
