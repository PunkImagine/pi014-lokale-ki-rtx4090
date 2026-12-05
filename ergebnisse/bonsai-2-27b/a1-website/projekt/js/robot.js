/* =========================================================
   AURA-7 – humanoider Roboter (prozedural)
   Welt: +Y hoch, +Z nach vorne (Robotfront), Boden bei Y=0
   ========================================================= */
import * as THREE from '../vendor/three/build/three.module.js';

var matBody   = new THREE.MeshStandardMaterial({ color: 0x313B47, metalness: 0.30, roughness: 0.45 });
var matDark   = new THREE.MeshStandardMaterial({ color: 0x1E2630, metalness: 0.30, roughness: 0.55 });
var matAccent = new THREE.MeshStandardMaterial({ color: 0x103B36, emissive: 0x52D8C3, emissiveIntensity: 0.9, roughness: 0.4 });
var matVisor  = new THREE.MeshStandardMaterial({ color: 0x06131A, emissive: 0x6CF6DF, emissiveIntensity: 1.5, roughness: 0.2 });
var matAmber  = new THREE.MeshStandardMaterial({ color: 0x331B05, emissive: 0xF0B454, emissiveIntensity: 0.8, roughness: 0.5 });

var root = new THREE.Group();
root.name = 'aura7';

function box(w, h, d, x, y, z, mat, opts) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (opts && opts.shadow === false) { m.castShadow = false; m.receiveShadow = false; }
  return m;
}
function cyl(rTop, rBot, h, x, y, z, mat) {
  var m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 24), mat);
  m.position.set(x, y, z);
  return m;
}

/* ---------------- Rumpf ---------------- */
var pelvis = new THREE.Group();
pelvis.name = 'pelvis';
pelvis.position.set(0, 0.815, 0);
pelvis.add(box(0.34, 0.19, 0.21, 0, 0, 0, matBody));
root.add(pelvis);

var torso = new THREE.Group();
torso.name = 'torso';
torso.position.set(0, 0.33, 0);
pelvis.add(torso);
torso.add(box(0.38, 0.47, 0.24, 0, 0, 0, matBody));
torso.add(box(0.26, 0.22, 0.01, 0, 0.03, 0.121, matDark, { shadow: false })); // Brustplatte
var chestRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.062, 0.0055, 40, 20),
  matAccent
);
chestRing.position.set(0, 0.03, 0.122);
chestRing.castShadow = false; chestRing.receiveShadow = false;
torso.add(chestRing);

/* ---------------- Hals + Kopf ---------------- */
var neck = new THREE.Group();
neck.position.set(0, 0.235, 0);
torso.add(neck);
neck.add(cyl(0.05, 0.05, 0.07, 0, 0.035, 0, matDark));

var head = new THREE.Group();
head.name = 'head';
head.position.set(0, 0.22, 0);
neck.add(head);
head.add(box(0.26, 0.30, 0.22, 0, 0, 0, matBody));
head.add(box(0.18, 0.03, 0.16, 0, 0.135, 0, matAccent, { shadow: false }));
var visor = box(0.22, 0.045, 0.02, 0, 0.05, 0.115, matVisor, { shadow: false });
head.add(visor);
head.add(box(0.05, 0.07, 0.05, -0.128, 0.03, 0, matDark));
head.add(box(0.05, 0.07, 0.05, 0.128, 0.03, 0, matDark));

/* ---------------- Beine ---------------- */
function makeLeg(side) {
  var sx = side === 'l' ? -1 : 1;
  var hip = new THREE.Group();
  hip.name = 'hip' + side;
  hip.position.set(sx * 0.16, -0.095, 0);
  pelvis.add(hip);
  hip.add(cyl(0.075, 0.075, 0.37, 0, -0.185, 0, matBody));
  var knee = new THREE.Group();
  knee.name = 'knee' + side;
  knee.position.set(0, -0.37, 0);
  hip.add(knee);
  knee.add(cyl(0.06, 0.06, 0.28, 0, -0.14, 0, matBody));
  var ankle = new THREE.Group();
  ankle.name = 'ankle' + side;
  ankle.position.set(0, -0.28, 0);
  knee.add(ankle);
  ankle.add(box(0.23, 0.07, 0.19, 0, -0.035, 0, matDark));
  ankle.add(box(0.16, 0.03, 0.05, 0, 0.01, 0.07, matAmber, { shadow: false }));
  return { hip: hip, knee: knee, ankle: ankle };
}
var legL = makeLeg('l');
var legR = makeLeg('r');

/* ---------------- Arme ---------------- */
function makeArm(side) {
  var sx = side === 'l' ? -1 : 1;
  var shoulder = new THREE.Group();
  shoulder.name = 'shoulder' + side;
  shoulder.position.set(sx * 0.20, 0.155, 0);
  torso.add(shoulder);
  shoulder.add(box(0.09, 0.10, 0.09, 0, 0.01, 0, matDark));
  shoulder.add(cyl(0.055, 0.055, 0.31, 0, -0.155, 0, matBody));
  var elbow = new THREE.Group();
  elbow.name = 'elbow' + side;
  elbow.position.set(0, -0.31, 0);
  shoulder.add(elbow);
  elbow.add(cyl(0.045, 0.045, 0.29, 0, -0.145, 0, matBody));
  var hand = new THREE.Group();
  hand.name = 'hand' + side;
  hand.position.set(0, -0.29, 0);
  elbow.add(hand);
  hand.add(box(0.08, 0.10, 0.06, 0, -0.06, 0, matDark));
  return { shoulder: shoulder, elbow: elbow, hand: hand };
}
var armL = makeArm('l');
var armR = makeArm('r');

/* ---------------- Boden ---------------- */
var floor = new THREE.Mesh(
  new THREE.CylinderGeometry(3.4, 3.4, 0.02, 64),
  new THREE.MeshStandardMaterial({ color: 0x10151D, roughness: 0.7, metalness: 0.0 })
);
floor.position.set(0, -0.01, 0);
floor.receiveShadow = true;
floor.castShadow = false;
root.add(floor);

/* ---------------- Animationen ---------------- */
function idle(t) {
  var b = Math.sin(t * 1.3);
  return {
    rootY: 0,
    pelvisX: 0.012 * Math.sin(t * 0.7),
    pelvisY: 0.006 * b,
    torsoX: 0.01 * b,
    headX: 0.015 * b,
    headY: 0.03 * Math.sin(t * 0.5),
    headZ: 0.02 * Math.sin(t * 0.75),
    shoulderLX: 0.08 + 0.02 * b,
    shoulderRX: 0.08 + 0.02 * b,
    elbowLX: 0.05,
    elbowRX: 0.05,
    hipLX: 0.05,
    hipRX: 0.05,
    kneeLX: 0.10,
    kneeRX: 0.10
  };
}
function walk(t) {
  var p = t * 4.5;
  var s = Math.sin(p);
  var kL = 0.12 + 0.62 * Math.max(0, -s);
  var kR = 0.12 + 0.62 * Math.max(0, s);
  return {
    rootY: 0.012 + 0.022 * (1 + Math.cos(2 * p)) / 2,
    pelvisX: 0,
    pelvisY: 0,
    torsoX: 0.03,
    headX: 0,
    headY: 0.02 * Math.sin(p),
    headZ: 0,
    shoulderLX: -0.32 * Math.sin(p),
    shoulderRX: -0.32 * Math.sin(p + Math.PI),
    elbowLX: 0.38,
    elbowRX: 0.38,
    hipLX: 0.32 * Math.sin(p),
    hipRX: 0.32 * Math.sin(p + Math.PI),
    kneeLX: kL,
    kneeRX: kR
  };
}
function wave(t) {
  var w = t * 3.2;
  return {
    rootY: 0,
    pelvisX: 0.012 * Math.sin(t * 0.7),
    pelvisY: 0,
    torsoX: 0,
    headX: 0,
    headY: 0,
    headZ: -0.05 + 0.02 * Math.sin(t * 2),
    shoulderLX: 0.08,
    shoulderRX: -1.15 + 0.35 * Math.sin(w),
    elbowLX: 0.05,
    elbowRX: 0.55,
    hipLX: 0.05,
    hipRX: 0.05,
    kneeLX: 0.10,
    kneeRX: 0.10
  };
}

export function buildRobot() {
  return {
    group: root,
    joints: {
      head: head,
      shoulderL: armL.shoulder,
      shoulderR: armR.shoulder,
      elbowL: armL.elbow,
      elbowR: armR.elbow,
      hipL: legL.hip,
      hipR: legR.hip,
      kneeL: legL.knee,
      kneeR: legR.knee,
      ankleL: legL.ankle,
      ankleR: legR.ankle
    },
    animatable: {
      root: root,
      pelvis: pelvis,
      torso: torso,
      chestRing: chestRing,
      visor: visor
    },
    modes: { idle: idle, walk: walk, wave: wave }
  };
}
