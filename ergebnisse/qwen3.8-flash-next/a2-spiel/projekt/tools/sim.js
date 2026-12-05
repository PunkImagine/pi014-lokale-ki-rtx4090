/* Node-Harness: faehrt die echte Spiel-Logik (js/game.js) headless,
   damit Spielbarkeit und playtest.json ohne Browser geprueft werden koennen.
   Aufruf: node tools/sim.js [playtest.json] */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function makeGame() {
  const root = path.resolve(__dirname, '..');
  const timers = [];
  const win = {};
  win.window = win;
  win.self = win;
  win.performance = { now: () => simTime };
  win.document = { getElementById: () => null };
  win.Audio = function () { return { play: () => Promise.reject(new Error('no audio')), pause() {}, load() {} }; };
  win.requestAnimationFrame = (fn) => { win.__raf = fn; return 1; };
  win.addEventListener = () => {};
  win.setTimeout = (fn, ms) => { const t = { at: simTime + (ms || 0), fn }; timers.push(t); return t; };
  win.clearTimeout = (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); };
  win.setInterval = () => 0;
  let simTime = 0;

  const ctx = vm.createContext(win);
  for (const f of ['js/util.js', 'js/level.js', 'js/game.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  }
  win.Render = { draw() {}, fillEndScreen() {} };

  function runTimers() {
    let did = true;
    while (did) {
      did = false;
      for (let i = timers.length - 1; i >= 0; i--) {
        if (timers[i].at <= simTime) { const t = timers.splice(i, 1)[0]; t.fn(); did = true; }
      }
    }
  }

  // startet den Loop, simuliert 'now' in Millisekunden realer Zeit
  win.__game;
  let last = 0;
  function advance(ms) {
    const end = simTime + ms;
    while (simTime < end) {
      simTime += 1000 / 60;
      runTimers();
      const t = Math.min(simTime, end);
      if (win.__raf) { const f = win.__raf; win.__raf = null; f(t); }
    }
  }

  return {
    api: win.__game,
    advance,
    timers,
    now: () => simTime
  };
}

async function runScript(file) {
  const seq = JSON.parse(fs.readFileSync(file, 'utf8'));
  const g = makeGame();
  const api = g.api;
  const log = [];
  const t0 = Date.now();
  const trail = [];
  for (const [key, ms] of seq) {
    api.input(key, ms);          // nicht awaiten: der Sim laeuft in echter Simulationszeit
    const steps = Math.max(1, Math.round(ms / 120));
    for (let i = 0; i < steps; i++) {
      g.advance(ms / steps);
      const st = api.state();
      trail.push(`${key}/${ms}  t=${st.time.toFixed(2)} x=${st.player.x} y=${st.player.y} vy=${st.player.vy} g=${st.player.onGround?1:0} j=${st.player.jumps} ${st.status}`);
    }
    const s = api.state();
    log.push({ key, ms, status: s.status, x: s.player.x, y: s.player.y, lives: s.lives, crystals: s.crystals, score: s.score });
    if (s.status === 'won' || s.status === 'lost') break;
  }
  const s = api.state();
  console.log(log.map(l => `${l.key.padEnd(6)} ${String(l.ms).padStart(4)}ms  ${l.status.padEnd(8)} x=${String(l.x).padStart(5)} y=${String(l.y).padStart(4)} lives=${l.lives} crystals=${l.crystals} score=${l.score}`).join('\n'));
  if (process.env.TRAIL) console.log(trail.join('\n'));
  console.log('FINAL:', s.status, 'score', s.finalScore, 'crystals', s.crystals + '/' + s.crystalsTotal,
    'time', s.time, 'deaths', s.deaths, 'stomps', s.stomps, 'realms', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  return s;
}

const file = process.argv[2] || 'playtest.json';
runScript(file).then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
