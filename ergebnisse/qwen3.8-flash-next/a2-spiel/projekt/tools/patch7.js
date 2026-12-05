const fs=require('fs');const p='js/game.js';let s=fs.readFileSync(p,'utf8');
const a="        camera: { x: Math.round(game.cam.x), y: Math.round(game.cam.y) },";
const b=a+"\n        movers: movers.map(function (m) { return { x: Math.round(m.x), y: Math.round(m.y), w: m.w, h: m.h }; }),\n        crawlers: crawlers.map(function (c) { return { x: Math.round(c.x), y: Math.round(c.y), alive: c.alive }; }),";
if(!s.includes(a)){console.error('state pattern missing');process.exit(1);}
fs.writeFileSync(p,s.replace(a,b));console.log('state extended');
