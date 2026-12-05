const fs=require('fs');
let g=fs.readFileSync('js/game.js','utf8');
const a='    coyote: 0.10, buffer: 0.12, cutFactor: 0.5, cutGrace: 0.30, cutHold: 0.34';
const b='    coyote: 0.10, buffer: 0.12, cutFactor: 0.5, cutGrace: 0.12, cutHold: 0.45';
if(!g.includes(a)){console.error('phys miss');process.exit(1);}
g=g.replace(a,b);fs.writeFileSync('js/game.js',g);
let l=fs.readFileSync('js/level.js','utf8');
const cmap=[
 ['{ x: 280,  y: 545 }','{ x: 280,  y: 588 }'],
 ['{ x: 770,  y: 430 }','{ x: 770,  y: 400 }'],
 ['{ x: 1050, y: 450 }','{ x: 1050, y: 430 }'],
 ['{ x: 1550, y: 430 }','{ x: 1550, y: 420 }'],
 ['{ x: 1760, y: 380 }','{ x: 1760, y: 350 }'],
 ['{ x: 2350, y: 470 }','{ x: 2350, y: 450 }'],
 ['{ x: 2790, y: 400 }','{ x: 2790, y: 380 }'],
 ['{ x: 3030, y: 300 }','{ x: 3030, y: 280 }'],
 ['{ x: 3560, y: 170 }','{ x: 3560, y: 150 }'],
 ['{ x: 1060, y: 700 }','{ x: 1060, y: 710 }'],
 ['{ x: 1760, y: 660 }','{ x: 1760, y: 670 }']
];
for(const [a2,b2] of cmap){ if(!l.includes(a2)){console.error('miss '+a2);process.exit(1);} l=l.replace(a2,b2); }
fs.writeFileSync('js/level.js',l);
console.log('patch5 ok');
