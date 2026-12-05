const fs=require('fs');const p='js/game.js';let s=fs.readFileSync(p,'utf8');
const a=`      if (!q.on && rects(p, { x: q.x - 40, y: q.y - 110, w: 80, h: 110 })) {`;
const b=`      if (!q.on && rects(p, { x: q.x - 52, y: q.y - 130, w: 104, h: 172 })) {`;
if(!s.includes(a)){console.error('cp box pattern missing');process.exit(1);}
s=s.replace(a,b);fs.writeFileSync(p,s);console.log('cp box patched');
