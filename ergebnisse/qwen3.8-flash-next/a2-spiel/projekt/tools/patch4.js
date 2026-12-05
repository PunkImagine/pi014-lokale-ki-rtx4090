const fs=require('fs');const p='js/game.js';let s=fs.readFileSync(p,'utf8');
const from=`  function handleMenuInput() {
    var any = Input.consumePressed('enter') || Input.consumePressed('restart') ||
      Input.consumePressed('jump') || Input.consumePressed('left') ||
      Input.consumePressed('right') || Input.consumePressed('down');

    if (game.status === 'start' || game.status === 'won' || game.status === 'lost') {
      if (any) {
        Audio.unlock();
        Audio.play('ui', { volume: 0.5 });
        resetGame();
      }
    } else if (game.status === 'playing') {
      if (Input.consumePressed('pause')) { game.status = 'paused'; showScreen('paused'); }
      if (Input.consumePressed('restart')) resetGame();
      if (Input.consumePressed('mute')) { Audio.muted = !Audio.muted; }
    } else if (game.status === 'paused') {
      if (any || Input.consumePressed('pause')) { game.status = 'playing'; showScreen('none'); Audio.unlock(); }
    }
    if (Input.consumePressed('mute')) Audio.muted = !Audio.muted;
  }`;
const to=`  function handleMenuInput() {
    var st = game.status;

    if (st === 'start' || st === 'won' || st === 'lost') {
      var any = Input.consumePressed('enter') || Input.consumePressed('restart') ||
        Input.consumePressed('jump') || Input.consumePressed('left') ||
        Input.consumePressed('right') || Input.consumePressed('down');
      if (any) { Audio.unlock(); Audio.play('ui', { volume: 0.5 }); resetGame(); }
      return;
    }

    if (st === 'playing') {
      // hier werden KEINE Bewegungs-/Sprungeingaben verbraucht, sonst fehlt
      // sie im eigentlichen Spieler-Update (wichtig auch fuer __game.input)
      if (Input.consumePressed('pause')) { game.status = 'paused'; }
      else if (Input.consumePressed('restart')) { Audio.play('ui', { volume: 0.4 }); resetGame(); }
      else if (Input.consumePressed('mute')) { Audio.muted = !Audio.muted; }
      return;
    }

    if (st === 'paused') {
      var any2 = Input.consumePressed('enter') || Input.consumePressed('restart') ||
        Input.consumePressed('jump') || Input.consumePressed('pause');
      if (any2) { game.status = 'playing'; Audio.unlock(); }
      if (Input.consumePressed('mute')) Audio.muted = !Audio.muted;
    }
  }`;
if(!s.includes(from)){console.error('menu pattern missing');process.exit(1);}
s=s.replace(from,to);fs.writeFileSync(p,s);console.log('patched handleMenuInput');
