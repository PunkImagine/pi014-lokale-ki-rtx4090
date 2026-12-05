const fs = require('fs');
const p = 'js/render.js';
let s = fs.readFileSync(p, 'utf8');
const from = `  function drawCheckpoint(cp) {
    var h = 96;
    ctx.fillStyle = '#132433';
    rr(cp.x - 7, cp.y - h, 14, h, 6); ctx.fill();`;
const to = `  function drawCheckpoint(cp) {
    var h = 96;
    var base = cp.y + 46;           // cp.y = Spawn-Oberkante, +46 = Boden
    ctx.fillStyle = '#132433';
    rr(cp.x - 7, base - h, 14, h, 6); ctx.fill();`;
if (!s.includes(from)) { console.error('pattern1 not found'); process.exit(1); }
s = s.replace(from, to);
const rep = [
  ["radial(cp.x, cp.y - h - 6,", "radial(cp.x, base - h - 6,"],
  ["ctx.beginPath(); ctx.arc(cp.x, cp.y - h - 6,", "ctx.beginPath(); ctx.arc(cp.x, base - h - 6,"],
  ["ctx.beginPath(); ctx.ellipse(cp.x, cp.y - 4,", "ctx.beginPath(); ctx.ellipse(cp.x, base - 4,"]
];
for (const [a, b] of rep) {
  if (!s.includes(a)) { console.error('missing ' + a); process.exit(1); }
  s = s.replace(a, b);
}
const goalFrom = `      ctx.beginPath(); ctx.ellipse(cp.x, base - 4, 26 + Math.sin(cp.t * 2) * 4, 8, 0, 0, 6.283); ctx.stroke();
    }
  }`;
const goalTo = `      ctx.beginPath(); ctx.ellipse(cp.x, base - 4, 26 + Math.sin(cp.t * 2) * 4, 8, 0, 0, 6.283); ctx.stroke();
      // ziel-markierung: der naechste Kontrollpunkt zeigt die Richtung zum Tor
      ctx.globalCompositeOperation = 'lighter';
      var bob = Math.sin(cp.t * 2.4) * 6;
      ctx.fillStyle = 'rgba(150,255,210,0.55)';
      ctx.beginPath();
      ctx.moveTo(cp.x, base - h - 34 + bob);
      ctx.lineTo(cp.x - 11, base - h - 50 + bob);
      ctx.lineTo(cp.x + 11, base - h - 50 + bob);
      ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
  }`;
if (!s.includes(goalFrom)) { console.error('pattern goal not found'); process.exit(1); }
s = s.replace(goalFrom, goalTo);
fs.writeFileSync(p, s);
console.log('patched render.js');
