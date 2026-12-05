// js/anim.js — Pose-Kanäle und Gangarten des NOVUM T-9
// Konvention: Roboter schaut nach +z. Huefte beugt vor = negatives x, Knie = positives x.

export const CHANNELS = [
  'rootY','rootYaw','rootRoll',
  'pelX','pelY','pelZ',
  'torX','torY','torZ',
  'heaX','heaY','heaZ',
  'lShX','lShY','lShZ','lElX','lWrX','lWrY','lFin',
  'rShX','rShY','rShZ','rElX','rWrX','rWrY','rFin',
  'lHipX','lHipY','lHipZ','lKnX','lAnX',
  'rHipX','rHipY','rHipZ','rKnX','rAnX'
];

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* -------------------------------------------------- Idle: Atmen, Blick, feines Nachjustieren */
export function idle(t) {
  const b = Math.sin(t * 1.05);
  const b2 = Math.sin(t * 0.62 + 1.1);
  const blink = Math.sin(t * 0.37) > 0.985 ? -0.05 : 0;
  return {
    rootY: b * 0.006, rootYaw: b2 * 0.012, rootRoll: 0,
    pelX: 0.01, pelY: b2 * 0.014, pelZ: 0,
    torX: 0.022 + b * 0.014, torY: -b2 * 0.022, torZ: b * 0.004,
    heaX: -0.015 + b * 0.012 + blink, heaY: Math.sin(t * 0.41) * 0.14, heaZ: Math.sin(t * 0.29) * 0.025,
    lShX: 0.05 + b * 0.018, lShY: 0.05, lShZ: 0.115 + b * 0.008, lElX: -0.30 - b * 0.03, lWrX: 0.10, lWrY: 0, lFin: 0.16 + b * 0.03,
    rShX: 0.05 + b * 0.018, rShY: -0.05, rShZ: -0.115 - b * 0.008, rElX: -0.30 - b * 0.03, rWrX: 0.10, rWrY: 0, rFin: 0.16 + b * 0.03,
    lHipX: -0.03, lHipY: 0, lHipZ: 0.012, lKnX: 0.045, lAnX: -0.02,
    rHipX: -0.02, rHipY: 0, rHipZ: -0.012, rKnX: 0.055, rAnX: -0.03
  };
}

/* -------------------------------------------------- Gehen: Schrittzyklus auf der Stelle */
export function walk(t) {
  const f = 1.35;                       // Schrittfrequenz in Hz
  const p = (t * f * TAU) % TAU;
  const s = Math.sin(p), c = Math.cos(p);
  const swingL = s, swingR = -s;
  const kneeL = clamp(Math.sin(p + 2.3), 0, 1);
  const kneeR = clamp(Math.sin(p + 2.3 + Math.PI), 0, 1);
  const bob = -Math.abs(Math.sin(p)) * 0.028 + 0.006;
  return {
    rootY: bob, rootYaw: -swingL * 0.05, rootRoll: -swingL * 0.012,
    pelX: 0.03, pelY: swingL * 0.075, pelZ: -0.02 + Math.abs(c) * 0.01,
    torX: 0.05 + Math.abs(Math.sin(p)) * 0.012, torY: swingL * 0.055, torZ: swingL * 0.008,
    heaX: -0.03 + c * 0.012, heaY: -swingL * 0.05, heaZ: 0.01,
    // Arme gegenphasig, Ellbogen leicht angewinkelt
    lShX: -0.02 - swingL * 0.40, lShY: 0.06, lShZ: 0.115, lElX: -0.42 - Math.max(0, swingL) * 0.22,
    lWrX: 0.12, lWrY: 0, lFin: 0.34,
    rShX: -0.02 + swingL * 0.40, rShY: -0.06, rShZ: -0.115, rElX: -0.42 - Math.max(0, -swingL) * 0.22,
    rWrX: 0.12, rWrY: 0, rFin: 0.34,
    // Beine
    lHipX: -swingL * 0.40 - 0.02, lHipY: 0, lHipZ: 0.022, lKnX: 0.05 + kneeL * 0.78, lAnX: -0.10 - swingL * 0.16,
    rHipX: swingL * 0.40 - 0.02, rHipY: 0, rHipZ: -0.022, rKnX: 0.05 + kneeR * 0.78, rAnX: -0.10 + swingL * 0.16
  };
}

/* -------------------------------------------------- Winken: rechter Arm, Kopf zur Hand */
export function wave(t) {
  const b = Math.sin(t * 1.05);
  const w = Math.sin(t * 4.2);
  const lift = clamp((t % 6) / 1.2, 0, 1) * clamp((6 - (t % 6)) / 1.2, 0, 1); // heben/senken in Schleifen
  return {
    rootY: b * 0.005, rootYaw: -0.04 * lift, rootRoll: 0,
    pelX: 0.01, pelY: -0.02 * lift, pelZ: 0,
    torX: 0.02, torY: -0.07 * lift, torZ: -0.012 * lift,
    heaX: -0.02, heaY: -0.20 * lift, heaZ: 0.05 * lift,
    lShX: 0.05 + b * 0.018, lShY: 0.05, lShZ: 0.12, lElX: -0.30, lWrX: 0.10, lWrY: 0, lFin: 0.18,
    rShX: -0.30 * lift, rShY: 0.10 * lift, rShZ: -1.72 * lift - w * 0.20 * lift,
    rElX: -1.05 * lift - w * 0.10 * lift, rWrX: -0.10, rWrY: w * 0.30 * lift, rFin: 0.05,
    lHipX: -0.03, lHipY: 0, lHipZ: 0.012, lKnX: 0.05, lAnX: -0.02,
    rHipX: -0.02, rHipY: 0, rHipZ: -0.02, rKnX: 0.06, rAnX: -0.03
  };
}

/* -------------------------------------------------- Kalibrieren: langsames Abfahren der Gelenkgrenzen */
export function calibrate(t) {
  const a = Math.sin(t * 0.55);
  const b = Math.sin(t * 0.34 + 0.9);
  const curl = 0.5 + 0.5 * Math.sin(t * 0.5);
  return {
    rootY: -0.004 + a * 0.004, rootYaw: b * 0.02, rootRoll: a * 0.008,
    pelX: 0.06 + a * 0.03, pelY: b * 0.05, pelZ: a * 0.03,
    torX: -0.02 + a * 0.06, torY: b * 0.24, torZ: -a * 0.05,
    heaX: 0.02 - a * 0.10, heaY: b * 0.55, heaZ: a * 0.06,
    lShX: -0.10 + a * 0.30, lShY: 0.10, lShZ: 1.05 + b * 0.20, lElX: -0.55 + b * 0.25, lWrX: 0.15, lWrY: b * 0.3, lFin: curl,
    rShX: -0.10 - a * 0.30, rShY: -0.10, rShZ: -1.05 - b * 0.20, rElX: -0.55 + b * 0.25, rWrX: 0.15, rWrY: b * 0.3, rFin: curl,
    lHipX: -0.10 - a * 0.10, lHipY: 0, lHipZ: 0.03, lKnX: 0.16 + a * 0.10, lAnX: -0.06,
    rHipX: -0.10 - a * 0.10, rHipY: 0, rHipZ: -0.03, rKnX: 0.16 - a * 0.10, rAnX: -0.06
  };
}

export const poses = { idle, walk, wave, calibrate };
export const MODE_LABEL = { idle: 'Idle', walk: 'Gehen', wave: 'Winken', calibrate: 'Kalibrieren' };
