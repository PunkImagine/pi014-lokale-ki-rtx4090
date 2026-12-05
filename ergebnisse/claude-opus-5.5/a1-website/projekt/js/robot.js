// FERROLUND ASTER – prozeduraler humanoider Roboter
// Aufbau aus Grundkörpern, hierarchisch über Gelenk-Gruppen verbunden.
// Beine werden per analytischer 2-Knochen-IK auf Fußziele gelöst,
// damit die Füße in jeder Pose sauber auf der Plattform stehen.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const L1 = 0.42;      // Oberschenkel
const L2 = 0.42;      // Unterschenkel
const ANKLE = 0.08;   // Knöchelhöhe über Boden
const TAU = Math.PI * 2;

export const FINISHES = {
  elfenbein: { shell: 0xe7e2d8, frame: 0x2b2e33 },
  graphit:   { shell: 0x2e3135, frame: 0x17181b },
  salbei:    { shell: 0xa3ae9c, frame: 0x2a2d2f },
};

export const MODES = ['ruhe', 'gehen', 'winken', 'hocke'];

const POSE_KEYS = [
  'px', 'py', 'pz', 'prx', 'pry', 'prz',
  'crx', 'cry', 'crz',
  'hrx', 'hry', 'hrz',
  'lsx', 'lsy', 'lsz', 'lex', 'lez', 'lwx', 'lwy', 'lcurl',
  'rsx', 'rsy', 'rsz', 'rex', 'rez', 'rwx', 'rwy', 'rcurl',
  'lfx', 'lfy', 'lfz', 'lfp',
  'rfx', 'rfy', 'rfz', 'rfp',
  'grid',
];

function emptyPose() {
  const p = {};
  for (const k of POSE_KEYS) p[k] = 0;
  return p;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (x) => x * x * (3 - 2 * x);

// Kapsel mit unterschiedlichem Radius oben/unten (LatheGeometry)
function taperCapsule(rTop, rBot, yTop, yBot, radial = 36) {
  const pts = [];
  const n = 10;
  const cb = yBot + rBot;
  const ct = yTop - rTop;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + (i / n) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * rBot), cb + Math.sin(a) * rBot));
  }
  // Konus fein unterteilen (keine langen, dünnen Dreiecke)
  const m = 14;
  for (let i = 1; i < m; i++) {
    const t = i / m;
    pts.push(new THREE.Vector2(rBot + (rTop - rBot) * t, cb + (ct - cb) * t));
  }
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * rTop), ct + Math.sin(a) * rTop));
  }
  return new THREE.LatheGeometry(pts, radial);
}

function rbox(w, h, d, r, seg = 4) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
}

export class Robot {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'ASTER';
    this.time = 0;
    this.tempo = 1;
    this.mode = 'ruhe';
    this.weights = { ruhe: 1, gehen: 0, winken: 0, hocke: 0 };
    this.poses = { ruhe: emptyPose(), gehen: emptyPose(), winken: emptyPose(), hocke: emptyPose() };
    this.pose = emptyPose();
    this.look = new THREE.Vector2();
    this.lookTarget = new THREE.Vector2();
    this.highlight = null;
    this.finishColor = new THREE.Color(FINISHES.elfenbein.shell);
    this.accentColor = new THREE.Color(0xc9a46a);
    this.mix = { kopf: 0, rumpf: 0, arme: 0, beine: 0 };
    this.blinkTimer = 2.5;
    this.blink = 0;

    this._v = new THREE.Vector3();
    this._q1 = new THREE.Quaternion();
    this._q2 = new THREE.Quaternion();
    this._q3 = new THREE.Quaternion();
    this._x = new THREE.Vector3(1, 0, 0);

    this.createMaterials();
    this.build();
    this.update(0);
  }

  createMaterials() {
    const shellBase = new THREE.MeshPhysicalMaterial({
      color: FINISHES.elfenbein.shell,
      roughness: 0.38,
      metalness: 0.0,
      clearcoat: 0.5,
      clearcoatRoughness: 0.3,
      emissive: 0xc9a46a,
      emissiveIntensity: 0,
    });
    this.shell = {
      kopf: shellBase.clone(),
      rumpf: shellBase.clone(),
      arme: shellBase.clone(),
      beine: shellBase.clone(),
    };
    this.frame = new THREE.MeshStandardMaterial({ color: FINISHES.elfenbein.frame, metalness: 0.65, roughness: 0.42 });
    this.joint = new THREE.MeshStandardMaterial({ color: 0x1b1d21, metalness: 0.85, roughness: 0.3 });
    this.visor = new THREE.MeshPhysicalMaterial({ color: 0x07080a, metalness: 0.2, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04 });
    this.accent = new THREE.MeshStandardMaterial({ color: 0xc9a46a, emissive: 0xf0c27a, emissiveIntensity: 1.8, roughness: 0.4 });
    this.accentDim = new THREE.MeshStandardMaterial({ color: 0x8a7148, emissive: 0xc9a46a, emissiveIntensity: 0.5, roughness: 0.5, metalness: 0.4 });
  }

  mk(geo, mat, parent, pos = [0, 0, 0], rot = null, scale = null) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scale) m.scale.set(scale[0], scale[1], scale[2]);
    m.castShadow = true;
    m.receiveShadow = false;
    parent.add(m);
    return m;
  }

  build() {
    const S = this.shell;
    const mk = this.mk.bind(this);

    // ---------- Becken ----------
    const pelvis = this.pelvis = new THREE.Group();
    this.root.add(pelvis);
    mk(rbox(0.30, 0.15, 0.19, 0.055), this.frame, pelvis);
    mk(rbox(0.25, 0.05, 0.2, 0.022), S.rumpf, pelvis, [0, 0.05, 0]);
    mk(rbox(0.09, 0.012, 0.012, 0.005, 2), this.accentDim, pelvis, [0, 0.0, 0.097]);

    // ---------- Taille / Wirbelsäule ----------
    const waist = new THREE.Group();
    waist.position.set(0, 0.06, 0);
    pelvis.add(waist);
    mk(new THREE.CylinderGeometry(0.078, 0.092, 0.2, 40), this.joint, waist, [0, 0.07, 0]);
    for (const y of [0.04, 0.085, 0.13]) {
      mk(new THREE.TorusGeometry(0.086, 0.009, 10, 48), this.frame, waist, [0, y, 0], [Math.PI / 2, 0, 0]);
    }

    // ---------- Brustkorb ----------
    const chest = this.chest = new THREE.Group();
    chest.position.set(0, 0.14, 0);
    waist.add(chest);
    mk(new THREE.SphereGeometry(0.1, 32, 16), this.joint, chest, [0, 0.02, 0], null, [1.25, 0.7, 0.95]);
    mk(rbox(0.31, 0.2, 0.2, 0.07), S.rumpf, chest, [0, 0.11, 0]);
    mk(rbox(0.40, 0.23, 0.23, 0.085), S.rumpf, chest, [0, 0.25, 0]);
    mk(rbox(0.13, 0.12, 0.03, 0.014), this.frame, chest, [0, 0.235, 0.105]);
    mk(rbox(0.07, 0.009, 0.008, 0.004, 2), this.accent, chest, [0, 0.27, 0.122]);
    // Akku im Rücken
    mk(rbox(0.27, 0.25, 0.08, 0.03), this.frame, chest, [0, 0.21, -0.13]);
    for (let i = 0; i < 3; i++) {
      mk(rbox(0.03, 0.008, 0.008, 0.003, 2), this.accent, chest, [-0.04 + i * 0.04, 0.3, -0.171]);
    }
    // Schultergelenke (fest am Rumpf)
    for (const s of [1, -1]) {
      mk(new THREE.SphereGeometry(0.052, 28, 16), this.joint, chest, [s * 0.215, 0.3, 0]);
    }

    // ---------- Hals & Kopf ----------
    const neck = this.neck = new THREE.Group();
    neck.position.set(0, 0.365, 0);
    chest.add(neck);
    mk(new THREE.CylinderGeometry(0.036, 0.044, 0.11, 28), this.joint, neck, [0, 0.03, 0]);
    mk(new THREE.TorusGeometry(0.042, 0.007, 8, 32), this.frame, neck, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
    mk(rbox(0.21, 0.235, 0.235, 0.088, 5), S.kopf, neck, [0, 0.15, 0]);
    mk(rbox(0.188, 0.098, 0.06, 0.03, 4), this.visor, neck, [0, 0.155, 0.093]);
    this.eyes = [];
    for (const s of [1, -1]) {
      const e = mk(rbox(0.046, 0.014, 0.01, 0.005, 2), this.accent, neck, [s * 0.042, 0.16, 0.122]);
      e.castShadow = false;
      this.eyes.push(e);
      // Ohr-Sensoren
      mk(new THREE.CylinderGeometry(0.042, 0.042, 0.026, 32), this.frame, neck, [s * 0.106, 0.14, -0.005], [0, 0, Math.PI / 2]);
      mk(new THREE.TorusGeometry(0.03, 0.004, 8, 32), this.accentDim, neck, [s * 0.12, 0.14, -0.005], [0, Math.PI / 2, 0]);
    }
    mk(rbox(0.05, 0.022, 0.13, 0.01, 2), this.frame, neck, [0, 0.27, -0.01]);

    // ---------- Arme ----------
    this.arms = {};
    for (const [key, s] of [['l', 1], ['r', -1]]) {
      const shoulder = new THREE.Group();
      shoulder.position.set(s * 0.215, 0.3, 0);
      chest.add(shoulder);
      mk(new THREE.SphereGeometry(0.072, 32, 18), S.arme, shoulder, [s * 0.006, 0.0, 0], null, [1, 0.9, 1]);
      mk(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 20), this.frame, shoulder, [0, -0.15, 0]);
      mk(taperCapsule(0.056, 0.046, -0.04, -0.285), S.arme, shoulder);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.3, 0);
      shoulder.add(elbow);
      mk(new THREE.SphereGeometry(0.046, 24, 14), this.joint, elbow);
      mk(new THREE.CylinderGeometry(0.026, 0.024, 0.27, 20), this.frame, elbow, [0, -0.135, 0]);
      mk(taperCapsule(0.047, 0.036, -0.035, -0.245), S.arme, elbow);

      const wrist = new THREE.Group();
      wrist.position.set(0, -0.27, 0);
      elbow.add(wrist);
      mk(new THREE.SphereGeometry(0.031, 20, 12), this.joint, wrist);
      mk(rbox(0.034, 0.092, 0.08, 0.013, 3), this.frame, wrist, [0, -0.056, 0.003]);
      mk(rbox(0.012, 0.07, 0.068, 0.005, 2), S.arme, wrist, [s * 0.018, -0.052, 0.003]);
      const fingers = [];
      for (let i = 0; i < 4; i++) {
        const f = new THREE.Group();
        f.position.set(0, -0.098, -0.026 + i * 0.0175);
        wrist.add(f);
        mk(new THREE.CapsuleGeometry(0.0085, 0.036, 4, 10), this.frame, f, [0, -0.026, 0]).castShadow = false;
        fingers.push(f);
      }
      const thumb = new THREE.Group();
      thumb.position.set(-s * 0.004, -0.035, 0.04);
      thumb.rotation.set(-0.7, 0, 0);
      wrist.add(thumb);
      mk(new THREE.CapsuleGeometry(0.0095, 0.03, 4, 10), this.frame, thumb, [0, -0.024, 0]).castShadow = false;

      this.arms[key] = { s, shoulder, elbow, wrist, fingers, thumb };
    }

    // ---------- Beine ----------
    this.legs = {};
    for (const [key, s] of [['l', 1], ['r', -1]]) {
      const hip = new THREE.Group();
      hip.position.set(s * 0.105, -0.05, 0);
      hip.rotation.order = 'ZXY';
      pelvis.add(hip);
      mk(new THREE.SphereGeometry(0.064, 28, 16), this.joint, hip);
      mk(new THREE.CylinderGeometry(0.034, 0.03, 0.42, 20), this.frame, hip, [0, -0.21, 0]);
      mk(taperCapsule(0.079, 0.058, -0.035, -0.39), S.beine, hip);

      const knee = new THREE.Group();
      knee.position.set(0, -L1, 0);
      hip.add(knee);
      mk(new THREE.SphereGeometry(0.054, 24, 14), this.joint, knee);
      mk(rbox(0.082, 0.13, 0.05, 0.022, 4), S.beine, knee, [0, -0.01, 0.034]);
      mk(new THREE.CylinderGeometry(0.03, 0.026, 0.42, 20), this.frame, knee, [0, -0.21, 0]);
      mk(taperCapsule(0.063, 0.044, -0.045, -0.38), S.beine, knee, [0, 0, -0.004]);

      const ankle = new THREE.Group();
      ankle.position.set(0, -L2, 0);
      knee.add(ankle);
      mk(new THREE.SphereGeometry(0.039, 20, 12), this.joint, ankle);
      mk(rbox(0.106, 0.055, 0.245, 0.022, 3), this.frame, ankle, [0, -0.0525, 0.04]);
      mk(rbox(0.088, 0.028, 0.15, 0.012, 3), S.beine, ankle, [0, -0.02, 0.07]);
      mk(rbox(0.07, 0.006, 0.006, 0.003, 2), this.accentDim, ankle, [0, -0.06, 0.163]);

      this.legs[key] = { s, hip, knee, ankle };
    }
  }

  setMode(mode) {
    if (MODES.includes(mode)) this.mode = mode;
  }

  snap() {
    for (const m of MODES) this.weights[m] = m === this.mode ? 1 : 0;
  }

  setFinish(name) {
    const f = FINISHES[name];
    if (!f) return;
    this.finishColor.setHex(f.shell);
    for (const m of Object.values(this.shell)) m.color.setHex(f.shell);
    this.frame.color.setHex(f.frame);
  }

  setHighlight(part) {
    this.highlight = part && this.shell[part] ? part : null;
  }

  // ---------------- Posen ----------------
  poseRuhe(t, P) {
    const sway = Math.sin(t * 0.55);
    const breath = Math.sin(t * 1.35);
    P.px = 0.016 * sway;
    P.py = 0.94 + 0.004 * breath;
    P.pz = 0;
    P.prx = 0;
    P.pry = 0.03 * Math.sin(t * 0.3);
    P.prz = -0.02 * sway;
    P.crx = 0.015 * breath;
    P.cry = -0.025 * Math.sin(t * 0.3);
    P.crz = 0.024 * sway;
    P.hrx = 0.04 * Math.sin(t * 0.47) - 0.02;
    P.hry = 0.26 * Math.sin(t * 0.33) + 0.06 * Math.sin(t * 0.91);
    P.hrz = 0.03 * Math.sin(t * 0.29);
    for (const [k, s] of [['l', 1], ['r', -1]]) {
      P[k + 'sx'] = 0.04 * Math.sin(t * 0.6 + s);
      P[k + 'sy'] = 0;
      P[k + 'sz'] = s * (0.1 + 0.012 * breath);
      P[k + 'ex'] = -0.2 - 0.03 * Math.sin(t * 0.6 + s);
      P[k + 'ez'] = 0;
      P[k + 'wx'] = 0;
      P[k + 'wy'] = 0;
      P[k + 'curl'] = 0.35;
      P[k + 'fx'] = s * 0.12;
      P[k + 'fy'] = ANKLE;
      P[k + 'fz'] = 0;
      P[k + 'fp'] = 0;
    }
    P.grid = 0;
  }

  poseGehen(t, P) {
    const T = 1.2;
    const S = 0.34;
    const ph = (t / T) % 1;
    const c = Math.cos(TAU * ph);
    P.px = 0.02 * Math.cos(TAU * (ph - 0.3));
    P.py = 0.915 + 0.012 * Math.cos(2 * TAU * (ph - 0.3));
    P.pz = 0;
    P.prx = 0.03;
    P.pry = -0.08 * c;
    P.prz = -0.02 * Math.cos(TAU * (ph - 0.3));
    P.crx = 0.03;
    P.cry = 0.12 * c;
    P.crz = 0.015 * Math.cos(TAU * (ph - 0.3));
    P.hrx = 0.0;
    P.hry = -0.04 * c;
    P.hrz = 0;
    for (const [k, s, off] of [['l', 1, 0], ['r', -1, 0.5]]) {
      const swing = 0.36 * Math.cos(TAU * (ph + off));
      P[k + 'sx'] = swing;
      P[k + 'sy'] = 0;
      P[k + 'sz'] = s * 0.1;
      P[k + 'ex'] = -0.3 - 0.35 * Math.max(0, -swing) / 0.36;
      P[k + 'ez'] = 0;
      P[k + 'wx'] = 0;
      P[k + 'wy'] = 0;
      P[k + 'curl'] = 0.45;
      // Fuß: Standphase 60 %, Schwungphase 40 %
      const p = (ph + off) % 1;
      let z, y, pitch;
      if (p < 0.6) {
        const q = p / 0.6;
        z = S / 2 - S * q;
        y = ANKLE;
        pitch = 0;
      } else {
        const q = (p - 0.6) / 0.4;
        const e = 0.5 - 0.5 * Math.cos(Math.PI * q);
        z = -S / 2 + S * e;
        y = ANKLE + 0.075 * Math.sin(Math.PI * q);
        pitch = 0.45 * Math.sin(Math.PI * q) * (1 - q) - 0.18 * Math.sin(Math.PI * q) * q;
      }
      P[k + 'fx'] = s * 0.11;
      P[k + 'fy'] = y;
      P[k + 'fz'] = z;
      P[k + 'fp'] = pitch;
    }
    P.grid = S / (0.6 * T);
  }

  poseWinken(t, P) {
    this.poseRuhe(t, P);
    P.hry = 0.06 * Math.sin(t * 0.8);
    P.hrx = -0.04;
    P.hrz = 0.07 * Math.sin(t * 1.1);
    P.crz = -0.035;
    P.rsx = -0.28;
    P.rsy = 0;
    P.rsz = -1.42;
    P.rex = 0;
    P.rez = -(1.55 + 0.32 * Math.sin(t * 6.2));
    P.rwx = 0;
    P.rwy = -Math.PI / 2;
    P.rcurl = 0.05;
  }

  poseHocke(t, P) {
    this.poseRuhe(t, P);
    const cyc = (t / 4.2) % 1;
    // tief – halten – hoch – halten
    let k;
    if (cyc < 0.35) k = smooth(cyc / 0.35);
    else if (cyc < 0.5) k = 1;
    else if (cyc < 0.85) k = 1 - smooth((cyc - 0.5) / 0.35);
    else k = 0;
    P.px = 0;
    P.py = 0.94 - 0.33 * k;
    P.pz = -0.09 * k;
    P.prx = 0.2 * k;
    P.pry = 0;
    P.prz = 0;
    P.crx = 0.22 * k;
    P.cry = 0;
    P.crz = 0;
    P.hrx = -0.3 * k;
    P.hry = 0.08 * Math.sin(t * 0.4);
    for (const [kk, s] of [['l', 1], ['r', -1]]) {
      P[kk + 'sx'] = -1.25 * k;
      P[kk + 'sz'] = s * (0.1 - 0.04 * k);
      P[kk + 'ex'] = -0.2 - 0.1 * k;
      P[kk + 'wy'] = 0;
      P[kk + 'curl'] = 0.35 - 0.25 * k;
      P[kk + 'fx'] = s * 0.14;
      P[kk + 'fz'] = 0.02;
    }
  }

  // ---------------- IK ----------------
  solveLeg(leg, tx, ty, tz, pitch) {
    const v = this._v.set(tx, ty, tz);
    this.root.localToWorld(v);
    this.pelvis.worldToLocal(v);
    v.sub(leg.hip.position);
    const phi = Math.atan2(v.x, -v.y);
    const down = Math.hypot(v.x, v.y);
    const D = clamp(Math.hypot(down, v.z), 0.2, L1 + L2 - 1e-4);
    const alpha = Math.atan2(v.z, down);
    const beta = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
    const gamma = Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
    leg.hip.rotation.set(-(alpha + beta), 0, phi);
    leg.knee.rotation.set(Math.PI - gamma, 0, 0);
    leg.hip.updateMatrixWorld(true);
    leg.knee.getWorldQuaternion(this._q1);
    this.root.getWorldQuaternion(this._q2);
    this._q3.setFromAxisAngle(this._x, pitch);
    leg.ankle.quaternion.copy(this._q1.invert()).multiply(this._q2).multiply(this._q3);
  }

  // ---------------- Update ----------------
  update(dt) {
    const t = (this.time += dt * this.tempo);

    // Gewichte weich zum Zielmodus überblenden
    const k = 1 - Math.exp(-dt * 2.6);
    let sum = 0;
    for (const m of MODES) {
      const target = m === this.mode ? 1 : 0;
      this.weights[m] += (target - this.weights[m]) * (dt === 0 ? 1 : k);
      sum += this.weights[m];
    }
    this.poseRuhe(t, this.poses.ruhe);
    this.poseGehen(t, this.poses.gehen);
    this.poseWinken(t, this.poses.winken);
    this.poseHocke(t, this.poses.hocke);
    const P = this.pose;
    for (const key of POSE_KEYS) {
      let v = 0;
      for (const m of MODES) v += this.poses[m][key] * this.weights[m];
      P[key] = v / sum;
    }

    // Kopf folgt dem Zeiger (gedämpft)
    this.look.lerp(this.lookTarget, 1 - Math.exp(-dt * 3));

    this.pelvis.position.set(P.px, P.py, P.pz);
    this.pelvis.rotation.set(P.prx, P.pry, P.prz);
    this.chest.rotation.set(P.crx, P.cry, P.crz);
    this.neck.rotation.set(P.hrx - this.look.y * 0.25, P.hry + this.look.x * 0.45, P.hrz);

    for (const key of ['l', 'r']) {
      const a = this.arms[key];
      a.shoulder.rotation.set(P[key + 'sx'], P[key + 'sy'], P[key + 'sz']);
      a.elbow.rotation.set(P[key + 'ex'], 0, P[key + 'ez']);
      a.wrist.rotation.set(P[key + 'wx'], P[key + 'wy'], 0);
      const curl = P[key + 'curl'];
      a.fingers.forEach((f, i) => { f.rotation.set(0, 0, -a.s * curl * (0.9 + i * 0.08)); });
      a.thumb.rotation.set(-0.7 + curl * 0.3, 0, -a.s * curl * 0.4);
    }

    this.root.updateMatrixWorld(true);
    this.solveLeg(this.legs.l, P.lfx, P.lfy, P.lfz, P.lfp);
    this.solveLeg(this.legs.r, P.rfx, P.rfy, P.rfz, P.rfp);

    // Blinzeln
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) { this.blink = 0.16; this.blinkTimer = 3 + Math.random() * 3; }
    this.blink = Math.max(0, this.blink - dt);
    const eyeY = this.blink > 0 ? 0.15 : 1;
    for (const e of this.eyes) e.scale.y = eyeY;

    // Hervorhebung eines Bauteils
    for (const [part, m] of Object.entries(this.shell)) {
      const on = part === this.highlight;
      const target = on ? 0.8 + 0.08 * Math.sin(performance.now() * 0.0028) : 0;
      this.mix[part] += (target - this.mix[part]) * (dt === 0 ? 1 : Math.min(1, dt * 5));
      m.color.copy(this.finishColor).lerp(this.accentColor, this.mix[part]);
      m.emissiveIntensity = this.mix[part] * 0.18;
    }

    return P.grid;
  }

  get walkWeight() {
    return this.weights.gehen;
  }
}
