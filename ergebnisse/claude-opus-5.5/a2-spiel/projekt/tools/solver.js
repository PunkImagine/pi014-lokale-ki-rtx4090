// Strahlsuche über die echte Simulation -> playtest.json
// Aufruf: node tools/solver.js [beamBreite]
'use strict';
const fs = require('fs');
const path = require('path');
const Sim = require('../js/sim.js');

const BEAM = +(process.argv[2] || 160);
const CH = 6; // Schritte pro Baustein (100 ms)
const SWITCH = +(process.argv[3] || 40);
const ACTIONS = [
  { name: 'ArrowRight', k: Sim.parseKeys('ArrowRight') },
  { name: 'ArrowRight+Space', k: Sim.parseKeys('ArrowRight+Space') },
  { name: '__nichts__', k: Sim.parseKeys('') },
  { name: 'ArrowLeft', k: Sim.parseKeys('ArrowLeft') },
  { name: 'Space', k: Sim.parseKeys('Space') },
  { name: 'ArrowLeft+Space', k: Sim.parseKeys('ArrowLeft+Space') }
];

function score(S) {
  if (S.mode === 'gewonnen') return 1e9;
  let s = S.p.x + S.sparks * 18 + S.stomps * 10 - (3 - S.lives) * 6000;
  if (S.p.y > 650) s -= 4000; // im Abgrund -> verloren
  return s;
}

let start = Sim.newState('start');
Sim.runTask(start, Sim.parseKeys('Enter'), CH, true, null);
let beam = [{ S: start, seq: [], last: -1 }];
let winner = null;
const maxDepth = 1500;
for (let d = 0; d < maxDepth && !winner; d++) {
  const next = [];
  for (const node of beam) {
    for (let ai = 0; ai < ACTIONS.length; ai++) {
      const a = ACTIONS[ai];
      const S = Sim.clone(node.S);
      Sim.runTask(S, a.k, CH, ai !== node.last, a.k);
      if (S.mode === 'verloren') continue;
      const sw = (node.sw || 0) + (ai !== node.last ? 1 : 0);
      const n = { S, ai, parent: node, last: ai, sw, sc: score(S) - sw * SWITCH };
      if (S.mode === 'gewonnen') { winner = n; break; }
      next.push(n);
    }
    if (winner) break;
  }
  if (winner) break;
  next.sort((a, b) => b.sc - a.sc);
  const seen = new Set();
  beam = [];
  for (const n of next) {
    const p = n.S.p;
    const key = Math.round(p.x / 5) + ',' + Math.round(p.y / 5) + ',' + Math.round(p.vx / 50) + ',' + Math.round(p.vy / 80) + ',' + n.S.lives + ',' + n.S.sparks;
    if (seen.has(key)) continue;
    seen.add(key);
    beam.push(n);
    if (beam.length >= BEAM) break;
  }
  if (!beam.length) { console.log('Sackgasse bei Tiefe', d); break; }
  if (d % 50 === 0) { const b = beam[0].S; console.log('t', d, 'x', Math.round(b.p.x), 'y', Math.round(b.p.y), 'leben', b.lives, 'funken', b.sparks, 'punkte', b.score); }
}
if (!winner) { console.log('KEIN SIEG gefunden'); process.exit(1); }

// Pfad rekonstruieren und gleiche Bausteine zusammenfassen
const acts = [];
for (let n = winner; n && n.parent; n = n.parent) acts.push(n.ai);
acts.reverse();
const out = [['Enter', 100]];
for (const ai of acts) {
  const last = out[out.length - 1];
  if (out.length > 1 && last[0] === ACTIONS[ai].name) last[1] += 100;
  else out.push([ACTIONS[ai].name, 100]);
}
out.push(['__nichts__', 1500]);
fs.writeFileSync(path.join(__dirname, '..', 'playtest.json'), JSON.stringify(out));
const W = winner.S;
console.log('SIEG nach', acts.length * 0.1, 's Spielzeit;', out.length, 'Eingaben; Punkte', W.score, 'Leben', W.lives, 'Funken', W.sparks + '/' + Sim.L.coins.length, 'besiegt', W.stomps);
