// Spielt playtest.json mit derselben Semantik wie window.__game.input in Node durch
'use strict';
const fs = require('fs');
const path = require('path');
const Sim = require('../js/sim.js');
const seq = JSON.parse(fs.readFileSync(path.join(__dirname, '..', process.argv[2] || 'playtest.json'), 'utf8'));
const S = Sim.newState('start');
let t = 0;
const counts = {};
for (const [taste, ms] of seq) {
  const evs = Sim.runTask(S, Sim.parseKeys(taste), Sim.msToSteps(ms), true, null);
  for (const e of evs) { counts[e.type] = (counts[e.type] || 0) + 1; if (e.type === 'hurt' || e.type === 'fall') console.log('!', e.type, 'bei t=', (t / 1000).toFixed(1), 's x=', Math.round(e.x)); }
  t += ms;
}
console.log('Ereignisse', JSON.stringify(counts));
console.log('Ende', JSON.stringify(Sim.publicState(S)), 'Eingaben', seq.length, 'Dauer', (t / 1000).toFixed(1), 's');
process.exit(S.mode === 'gewonnen' ? 0 : 1);
