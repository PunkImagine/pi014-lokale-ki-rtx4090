const spikes = L.SPIKES;/* Bot: faehrt die Spiellogik headless und erzeugt eine Eingabefolge,
const spikes = L.SPIKES;   die das Level durchspielt -> schreibt playtest.json.
const spikes = L.SPIKES;   Aufruf: node tools/bot.js [--dry] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const spikes = L.SPIKES;
const spikes = L.SPIKES;function makeGame() {
const spikes = L.SPIKES;  const root = path.resolve(__dirname, '..');
const spikes = L.SPIKES;  const timers = []; let simTime = 0;
const spikes = L.SPIKES;  const win = {}; win.window = win; win.self = win;
const spikes = L.SPIKES;  win.performance = { now: () => simTime };
const spikes = L.SPIKES;  win.document = { getElementById: () => null };
const spikes = L.SPIKES;  win.Audio = function () { return { play: () => Promise.reject(new Error('na')), pause() {}, load() {} }; };
const spikes = L.SPIKES;  win.requestAnimationFrame = (fn) => { win.__raf = fn; return 1; };
const spikes = L.SPIKES;  win.addEventListener = () => {};
const spikes = L.SPIKES;  win.setTimeout = (fn, ms) => { const t = { at: simTime + (ms || 0), fn }; timers.push(t); return t; };
const spikes = L.SPIKES;  win.clearTimeout = (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); };
const spikes = L.SPIKES;  win.setInterval = () => 0;
const spikes = L.SPIKES;  const ctx = vm.createContext(win);
const spikes = L.SPIKES;  for (const f of ['js/util.js', 'js/level.js', 'js/game.js'])
const spikes = L.SPIKES;    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const spikes = L.SPIKES;  win.Render = { draw() {}, fillEndScreen() {} };
const spikes = L.SPIKES;  function runTimers() {
const spikes = L.SPIKES;    let did = true;
const spikes = L.SPIKES;    while (did) { did = false;
const spikes = L.SPIKES;      for (let i = timers.length - 1; i >= 0; i--)
const spikes = L.SPIKES;        if (timers[i].at <= simTime) { const t = timers.splice(i, 1)[0]; t.fn(); did = true; } }
const spikes = L.SPIKES;  }
const spikes = L.SPIKES;  function advance(ms) {
const spikes = L.SPIKES;    const end = simTime + ms;
const spikes = L.SPIKES;    while (simTime < end) {
const spikes = L.SPIKES;      simTime += 1000 / 60; runTimers();
const spikes = L.SPIKES;      const t = Math.min(simTime, end);
const spikes = L.SPIKES;      if (win.__raf) { const f = win.__raf; win.__raf = null; f(t); }
const spikes = L.SPIKES;    }
const spikes = L.SPIKES;  }
const spikes = L.SPIKES;  return { api: win.__game, advance, win };
const spikes = L.SPIKES;}
const spikes = L.SPIKES;
const spikes = L.SPIKES;const g = makeGame(), L = g.win.LEVEL;
const spikes = L.SPIKES;
const spikes = L.SPIKES;const surf = () => L.SOLIDS.concat(g.api.state().movers || []);
const spikes = L.SPIKES;|| [];
const spikes = L.SPIKES;
const spikes = L.SPIKES;function support(px, feet, from, to) {
const spikes = L.SPIKES;  for (const s of surf()) {
const spikes = L.SPIKES;    if (Math.abs(feet - s.y) < 16 && s.x + s.w > px + from && s.x < px + to) return true;
const spikes = L.SPIKES;  }
const spikes = L.SPIKES;  return false;
const spikes = L.SPIKES;}
const spikes = L.SPIKES;function wallAhead(px, feet) {
const spikes = L.SPIKES;  for (const s of surf()) {
const spikes = L.SPIKES;    if (s.y < feet - 26 && s.y > feet - 118 && s.x + s.w > px + 14 && s.x < px + 66) return true;
const spikes = L.SPIKES;  }
const spikes = L.SPIKES;  return false;
const spikes = L.SPIKES;}
const spikes = L.SPIKES;function spikeAhead(px, feet) {
const spikes = L.SPIKES;  for (const s of spikes) if (s.x + s.w > px + 16 && s.x < px + 80 && Math.abs(feet - s.y) < 30) return true;
const spikes = L.SPIKES;  return false;
const spikes = L.SPIKES;}
const spikes = L.SPIKES;function crawlerAhead(px, feet) {
const spikes = L.SPIKES;  for (const c of (g.api.state().crawlers||[])) if (c.alive !== false && c.x > px + 6 && c.x < px + 70 && Math.abs(c.y - feet) < 40) return true;
const spikes = L.SPIKES;  return false;
const spikes = L.SPIKES;}
const spikes = L.SPIKES;function willDie(s) {
const spikes = L.SPIKES;  let px = s.player.x, py = s.player.y + 23, vx = s.player.vx || 0, vy = s.player.vy || 0;
const spikes = L.SPIKES;  for (let t = 0.02; t < 1.4; t += 0.02) {
const spikes = L.SPIKES;    const x = px + vx * t, y = py + vy * t + 1000 * t * t;
const spikes = L.SPIKES;    if (y > L.WORLD.deathY - 40) return true;
const spikes = L.SPIKES;    for (const q of surf()) if (y >= q.y && y < q.y + 26 && x > q.x - 10 && x < q.x + q.w + 10) return false;
const spikes = L.SPIKES;  }
const spikes = L.SPIKES;  return true;
const spikes = L.SPIKES;}
const spikes = L.SPIKES;
const spikes = L.SPIKES;const seq = [['Enter', 260]];
const spikes = L.SPIKES;g.api.input('Enter', 260); g.advance(260);
const spikes = L.SPIKES;let jumpsUsed = 0;
const spikes = L.SPIKES;for (let i = 0; i < 300; i++) {
const spikes = L.SPIKES;  const s = g.api.state();
const spikes = L.SPIKES;  if (s.status !== 'playing') { console.log('status', s.status, 'nach', i, 'Segmente'); break; }
const spikes = L.SPIKES;  const px = s.player.x, feet = s.player.y + 23;
const spikes = L.SPIKES;  let act = ['d', 100];
const spikes = L.SPIKES;  const onG = s.player.onGround;
const spikes = L.SPIKES;  if (onG && (!support(px, feet, 12, 70) || wallAhead(px, feet) || spikeAhead(px, feet) || crawlerAhead(px, feet))) {
const spikes = L.SPIKES;    act = ['space', 190]; jumpsUsed++;
const spikes = L.SPIKES;  } else if (!onG && (s.player.jumps || 0) < 2 && (s.player.vy || 0) > 120 && willDie(s)) {
const spikes = L.SPIKES;    act = ['space', 160]; jumpsUsed++;
const spikes = L.SPIKES;  } else if (onG && support(px, feet, 12, 70) && !wallAhead(px, feet) && px > 90 && (jumpsUsed < 4) && Math.random() < 0) {
const spikes = L.SPIKES;    act = ['space', 190];
const spikes = L.SPIKES;  }
const spikes = L.SPIKES;  seq.push(act); g.api.input(act[0], act[1]); g.advance(act[1]);
const spikes = L.SPIKES;}
const spikes = L.SPIKES;const fin = g.api.state();
const spikes = L.SPIKES;console.log('END', fin.status, 'score', fin.score, 'crystals', fin.crystals + '/' + fin.crystalsTotal,
const spikes = L.SPIKES;  'deaths', fin.deaths, 'jumps', jumpsUsed, 'x', Math.round(fin.player.x));
const spikes = L.SPIKES;console.log(seq.map(a => a[0]).join(' '));
const spikes = L.SPIKES;if (!process.argv.includes('--dry')) {
const spikes = L.SPIKES;  fs.writeFileSync('playtest.json', JSON.stringify(seq, null, 1) + '\n');
const spikes = L.SPIKES;  console.log('playtest.json geschrieben (' + seq.length + ' Eingaben)');
const spikes = L.SPIKES;}
