// Deterministischer Simulator: spiegelt js/game.js tickPhysics + Harness-Input-Modell
'use strict';
// Konstanten (mussen mit js/core.js uebereinstimmen)
const GROUND_Y = 640, WORLD_W = 3700, PLAYER_V = 280, GRAV = 1400, JUMP_V = -620, STEP = 1/60;
const SEGMENTS = [[0,3700]];
const SPIKES = [{x:1500,w:60},{x:2400,w:60}];
const FIREFLIES = [[260,560],[430,510],[620,560],[1160,540],[1330,495],[1660,545],[2050,520],[2350,500],[2650,560],[3020,545],[3300,505],[3440,560]];
const GOAL = { x: 3560 };
const START = { x: 120, y: GROUND_Y - 14 };
const GAP = 0.115; // gemessene Pause zwischen Harness-Eingaben (s)

function simulate(seq, verbose=false) {
  const log = [];
  const note = (m) => log.push(m);
  // Zustand
  let st = { x: START.x, y: START.y, pvx: 0, pvy: 0, wasGrounded: false,
    jumpQueued: false, jumpQueueUntil: -1, jumpCut: false, jumpHeldPrev: false,
    coyoteUntil: -1, invulnUntil: -1, checkpoint: { x: START.x, y: START.y },
    status: 'start', leben: 3, punkte: 0, t: 0,
    ff: FIREFLIES.map(() => false) };
  let down = { left:false, right:false, jump:false };
  let keydownEdge = null; // Taste, die gerade gedrueckt wurde (fuer justDown)

  function startGame() {
    st.status='playing'; st.leben=3; st.punkte=0;
    st.x=START.x; st.y=START.y; st.pvx=0; st.pvy=0;
    st.wasGrounded=false; st.checkpoint={x:START.x,y:START.y};
    st.ff = FIREFLIES.map(()=>false); st.invulnUntil=-1;
    note(st.t.toFixed(2)+'s start');
  }
  function doJump() { st.pvy = JUMP_V; st.jumpQueued=false; st.jumpCut=false; st.coyoteUntil=-1; note(st.t.toFixed(2)+'s x='+Math.round(st.x)+' y='+Math.round(st.y)+' sprung'); }
  function takeHit() {
    if (st.t < st.invulnUntil || st.status!=='playing') return;
    st.leben--;
    if (st.leben<=0) { st.status='verlust'; note(st.t.toFixed(2)+'s x='+Math.round(st.x)+' y='+Math.round(st.y)+' TOT cp='+st.checkpoint.x); }
    else { const c=st.checkpoint; st.x=c.x; st.y=c.y; st.pvx=0; st.pvy=0; st.invulnUntil=st.t+1.6; st.wasGrounded=false; note(st.t.toFixed(2)+'s respawn @'+Math.round(st.x)); }
  }

  function tick(dt) {
    st.t += dt;
    if (st.status==='gewinn' || st.status==='verlust') return;
    if (st.status!=='playing') return;
    const dir = (down.right?1:0) - (down.left?1:0);
    if (dir!==0) {
      const target = dir*PLAYER_V, acc=3000*dt;
      if (st.pvx<target) st.pvx=Math.min(target, st.pvx+acc);
      else if (st.pvx>target) st.pvx=Math.max(target, st.pvx-acc);
    } else if (st.wasGrounded) {
      const f=520*dt; if (Math.abs(st.pvx)<=f) st.pvx=0; else st.pvx-=Math.sign(st.pvx)*f;
    }
    if (st.jumpQueued && st.t < st.jumpQueueUntil) {
      if (st.wasGrounded || st.t <= st.coyoteUntil) doJump();
    }
    if (st.jumpHeldPrev && !(down.jump||down.space) && !st.jumpCut && st.pvy<0) { st.pvy*=0.55; st.jumpCut=true; }
    st.pvy = Math.min(st.pvy + GRAV*dt, 1100);
    st.x += st.pvx*dt; st.y += st.pvy*dt;
    const pw=24, ph=26; let onGround=false;
    for (const [x1,x2] of SEGMENTS) {
      if (st.x+pw/2 > x1 && st.x-pw/2 < x2) {
        if (st.y+ph/2 >= GROUND_Y && st.y-ph/2 < GROUND_Y+40 && st.pvy>=0) {
          st.y = GROUND_Y - ph/2; st.pvy=0; onGround=true;
        }
      }
    }
    if (onGround && !st.wasGrounded) st.coyoteUntil = st.t + 110/1000;
    st.wasGrounded = onGround;
    if (st.x<12) st.x=12; if (st.x>WORLD_W-12) st.x=WORLD_W-12;
    if (st.y > 780) { takeHit(); return; }
    const pl=st.x-pw/2+4, pr=st.x+pw/2-4, pt=st.y-ph/2+4, pb=st.y+ph/2-2;
    for (const s of SPIKES) {
      const sl=s.x-s.w/2+8, sr=s.x+s.w/2-8;
      if (pr>sl && pl<sr && pb>GROUND_Y-30 && pt<GROUND_Y) { takeHit(); return; }
    }
    for (let i=0;i<FIREFLIES.length;i++) {
      if (!st.ff[i] && Math.abs(st.x-FIREFLIES[i][0])<26 && Math.abs(st.y-FIREFLIES[i][1])<30) { st.ff[i]=true; st.punkte++; note(st.t.toFixed(2)+'s x='+Math.round(st.x)+' glimmer #'+i); }
    }
    if (st.x>GOAL.x-24 && st.y>GROUND_Y-240) {
      st.status='gewinn'; note(st.t.toFixed(2)+'s x='+Math.round(st.x)+' GEWONNEN');
      return;
    }
    if (onGround) {
      let safe=true; for (const s of SPIKES) if (Math.abs(st.x-s.x)<90){safe=false;break;}
      if (safe) st.checkpoint={x:st.x,y:st.y};
    }
    st.jumpHeldPrev = (down.jump||down.space);
  }

  // ---- Harness-Input-Modell: jede [taste, ms] wird nacheinander gehalten, dann GAP ----
  // Zeit in s, Physik in festen STEP-Substeps
  function press(name) {
    const nm = (name==='space'?'jump':name);
    if (nm==='enter' || nm==='r') { if (st.status!=='playing') startGame(); }
    if (nm==='jump') { st.jumpQueued=true; st.jumpQueueUntil=st.t+0.14; }
  }
  function release(name) {}

  let t = 0;
  for (const [name, ms] of seq) {
    const dur = ms/1000;
    press(name);
    down[name]=true;
    const endT = t + dur;
    while (t < endT) {
      const step = Math.min(STEP, endT - t);
      tick(step); t += step;
      if (st.status==='gewinn' || st.status==='verlust') break;
    }
    down[name]=false;
    if (st.status==='gewinn' || st.status==='verlust') break;
    // GAP
    const gapEnd = t + GAP;
    while (t < gapEnd) { const step=Math.min(STEP, gapEnd-t); tick(step); t+=step; if (st.status==='gewinn'||st.status==='verlust') break; }
  }
  return { status: st.status, x: Math.round(st.x), y: Math.round(st.y), leben: st.leben, punkte: st.punkte, log };
}

if (require.main === module) {
  const seq = JSON.parse(require('fs').readFileSync('playtest.json','utf8'));
  const r = simulate(seq, true);
  console.log('ERGEBNIS:', r.status, 'x='+r.x, 'leben='+r.leben, 'punkte='+r.punkte);
  r.log.forEach(l=>console.log('  '+l));
}
module.exports = { simulate };
