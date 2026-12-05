// Laternenlauf – Spielschleife, Tastatur, Ton, Playtest-Schnittstelle window.__game
(function () {
  'use strict';
  const Sim = window.LaternSim, R = window.LaternRender;
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  const S = Sim.newState('start');
  R.init(ctx);

  // ---------- Ton (vendor/sfx)
  const probe = document.createElement('audio');
  const ext = probe.canPlayType && probe.canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'wav';
  const SFX = {};
  ['sprung', 'muenze', 'treffer', 'verlust', 'gewinn', 'klick'].forEach(n => {
    try { const a = new Audio('vendor/sfx/' + n + '.' + ext); a.preload = 'auto'; SFX[n] = a; } catch (e) { /* kein Ton */ }
  });
  let lastPlay = {};
  function play(n, vol) {
    const a = SFX[n]; if (!a) return;
    const now = performance.now();
    if (lastPlay[n] && now - lastPlay[n] < 45) return;
    lastPlay[n] = now;
    try { const b = a.cloneNode(); b.volume = vol == null ? 0.6 : vol; const pr = b.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* ignorieren */ }
  }
  const SOUND = { jump: ['sprung', 0.45], coin: ['muenze', 0.5], stomp: ['treffer', 0.6], hurt: ['treffer', 0.8], fall: ['verlust', 0.5], checkpoint: ['klick', 0.7], start: ['klick', 0.7], win: ['gewinn', 0.8], lose: ['verlust', 0.8] };

  function handle(evs) {
    if (!evs.length) return;
    R.onEvents(evs, S);
    for (const e of evs) { const s = SOUND[e.type]; if (s) play(s[0], s[1]); }
  }

  // ---------- Tastatur
  const kb = { left: false, right: false, jump: false, enter: false };
  const MAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', Enter: 'enter', NumpadEnter: 'enter', KeyR: 'enter'
  };
  function keyName(e) { return MAP[e.code] || MAP[e.key] || (e.key === ' ' ? 'jump' : null); }
  window.addEventListener('keydown', e => {
    const k = keyName(e); if (!k) return;
    e.preventDefault();
    if (scripted && !cur && !queue.length) { scripted = false; acc = 0; }
    kb[k] = true;
  });
  window.addEventListener('keyup', e => { const k = keyName(e); if (!k) return; e.preventDefault(); kb[k] = false; });
  window.addEventListener('blur', () => { kb.left = kb.right = kb.jump = kb.enter = false; });

  // ---------- Schleife: feste 60 Schritte/s
  const DT = Sim.DT;
  let acc = 0, last = performance.now(), prevKb = { left: false, right: false, jump: false, enter: false };
  let scripted = false, queue = [], cur = null;

  function stepReal() {
    const k = { left: kb.left, right: kb.right, jump: kb.jump, enter: kb.enter };
    const pr = { left: k.left && !prevKb.left, right: k.right && !prevKb.right, jump: k.jump && !prevKb.jump, enter: k.enter && !prevKb.enter };
    prevKb = k;
    Sim.step(S, k, pr);
    handle(S.ev);
  }

  // Playtest: jede Eingabe läuft exakt msToSteps(ms) Simulationsschritte (deterministisch)
  function advanceTask(task, upto) {
    while (task.done < upto) {
      const evs = Sim.runTask(S, task.k, 1, task.done === 0, task.k);
      task.done++;
      handle(evs);
    }
    if (task.done >= task.steps && !task.resolved) {
      task.resolved = true;
      R.draw(S, drawAcc); drawAcc = 0;
      if (cur === task) cur = null;
      task.res(Sim.publicState(S));
    }
  }
  function processScript(now) {
    if (!cur && queue.length) { cur = queue.shift(); cur.start = now; }
    if (!cur) return;
    const due = Math.min(cur.steps, Math.floor((now - cur.start) / (1000 / 60)) + 1);
    advanceTask(cur, due);
  }

  let frames = 0, drawAcc = 0;
  function frame(now) {
    frames++;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (scripted) processScript(now);
    else {
      acc += dt;
      let n = 0;
      while (acc >= DT && n < 6) { stepReal(); acc -= DT; n++; }
      if (n >= 6) acc = 0;
    }
    drawAcc += dt;
    if (!scripted || frames % 8 === 0) { R.draw(S, drawAcc); drawAcc = 0; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.__game = {
    state() { return Sim.publicState(S); },
    input(taste, ms) {
      scripted = true;
      kb.left = kb.right = kb.jump = kb.enter = false;
      const task = { k: Sim.parseKeys(taste), steps: Sim.msToSteps(ms), done: 0, resolved: false };
      return new Promise(res => {
        task.res = res;
        queue.push(task);
        // Sicherheitsnetz, falls requestAnimationFrame gedrosselt ist
        const guard = () => {
          if (task.resolved) return;
          if (cur !== task && queue[0] === task && !cur) { cur = queue.shift(); cur.start = performance.now(); }
          if (cur === task && performance.now() - task.start > (+ms || 0) + 250) advanceTask(task, task.steps);
          else setTimeout(guard, 100);
        };
        setTimeout(guard, (+ms || 0) + 300);
      });
    }
  };
})();
