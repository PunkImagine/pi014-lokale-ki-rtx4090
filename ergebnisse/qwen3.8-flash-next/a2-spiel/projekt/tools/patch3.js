const fs=require('fs');const p='js/game.js';let s=fs.readFileSync(p,'utf8');
const from=`    p.x = game.checkpoint.x; p.y = game.checkpoint.y - p.h;
    p.vx = 0; p.vy = 0; p.invuln = 1.6; p.onGround = false; p.trail = [];`;
const to=`    p.x = game.checkpoint.x; p.y = game.checkpoint.y;   // checkpoint.y = Spawn-Oberkante
    p.vx = 0; p.vy = 0; p.invuln = 1.8; p.onGround = false; p.trail = [];
    p.jumps = 0; p.buffer = 0; p.coyote = 0; p.jumpHeld = 0; p.cutTimer = 0; p.squash = 1;`;
if(!s.includes(from)){console.error('respawn pattern missing');process.exit(1);}
s=s.replace(from,to);fs.writeFileSync(p,s);console.log('patched respawn');
