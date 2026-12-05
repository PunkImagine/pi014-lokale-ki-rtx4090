/* GLOWFALL – utility: Mathe, Eingabe, Audio */
(function (global) {
  'use strict';

  var U = {};

  U.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  U.lerp = function (a, b, t) { return a + (b - a) * t; };
  U.rand = function (a, b) { return a + Math.random() * (b - a); };
  U.randInt = function (a, b) { return Math.floor(U.rand(a, b + 1)); };
  U.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };

  // ---------------------------------------------------------------- Eingabe
  var KEYMAP = {
    left: 'left', a: 'left', arrowleft: 'left',
    right: 'right', d: 'right', arrowright: 'right',
    up: 'jump', w: 'jump', uparrow: 'jump', space: 'jump', ' ': 'jump', jump: 'jump',
    down: 'down', s: 'down', arrowdown: 'down',
    enter: 'enter', return: 'enter',
    r: 'restart', neustart: 'restart',
    m: 'mute',
    escape: 'pause', p: 'pause'
  };

  function normalize(name) {
    if (typeof name !== 'string') return null;
    var k = name.trim().toLowerCase().replace(/[-_]/g, '');
    return KEYMAP[k] || KEYMAP[name.trim().toLowerCase()] || null;
  }

  var Input = {
    down: {},          // logischer Name -> true
    pressed: {},       // Flanke in diesem Frame
    released: {},
    order: [],
    normalize: normalize
  };

  Input.set = function (logical, on) {
    if (!logical) return;
    if (on && !Input.down[logical]) Input.pressed[logical] = true;
    if (!on && Input.down[logical]) Input.released[logical] = true;
    Input.down[logical] = !!on;
  };

  Input.consumePressed = function (logical) {
    if (Input.pressed[logical]) { Input.pressed[logical] = false; return true; }
    return false;
  };
  Input.consumeReleased = function (logical) {
    if (Input.released[logical]) { Input.released[logical] = false; return true; }
    return false;
  };
  Input.endFrame = function () {
    Input.pressed = {};
    Input.released = {};
  };
  Input.clear = function () {
    Input.down = {}; Input.pressed = {}; Input.released = {};
  };

  var MOVE_KEYS = ['left', 'right', 'jump', 'down'];

  // true, wenn eine Spieltaste gerade gehalten wird (auch per __game.input)
  Input.anyHeld = function () {
    for (var i = 0; i < MOVE_KEYS.length; i++) if (Input.down[MOVE_KEYS[i]]) return true;
    return false;
  };

  // Physische Tastatur
  window.addEventListener('keydown', function (e) {
    var l = normalize(e.key);
    if (l === null) return;
    if (l === 'jump' || l === 'left' || l === 'right' || l === 'down' || l === 'enter') e.preventDefault();
    if (!e.repeat) Input.set(l, true);
  }, true);
  window.addEventListener('keyup', function (e) {
    var l = normalize(e.key);
    if (l === null) return;
    Input.set(l, false);
  }, true);
  window.addEventListener('blur', function () { Input.clear(); });

  // -------------------------------------------------------------- Audio
  var Audio = {
    base: 'vendor/sfx/',
    names: { jump: 'sprung', coin: 'muenze', hit: 'treffer', win: 'gewinn', lose: 'verlust', ui: 'klick', stomp: 'treffer' },
    ok: {},
    muted: false,
    ctx: null,
    preload: function () {
      for (var n in Audio.names) {
        (function (n) {
          var f = Audio.names[n] + '.wav';
          var probe = new Audio2();
          probe.preload = 'auto';
          probe.src = Audio.base + f;
          probe.onerror = function () { Audio.ok[n] = false; };
          probe.oncanplaythrough = function () { Audio.ok[n] = true; };
          Audio.ok[n] = null; // unbekannt
          Audio['el_' + n] = probe;
        })(n);
      }
    },
    unlock: function () {
      try {
        if (!Audio.ctx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (AC) Audio.ctx = new AC();
        }
        if (Audio.ctx && Audio.ctx.state === 'suspended') Audio.ctx.resume();
      } catch (err) { /* egal */ }
    },
    play: function (name, opts) {
      if (Audio.muted) return;
      opts = opts || {};
      var file = Audio.names[name];
      if (!file) return;
      var src = Audio.base + file + (opts.wave ? '.wav' : '.wav');
      var a = new Audio2();
      a.src = src;
      a.volume = (opts.volume === undefined ? 0.55 : opts.volume);
      try { a.playbackRate = opts.rate || 1; } catch (e) {}
      var p = a.play();
      if (p && p.catch) {
        p.catch(function () {
          if (Audio.ok[name] !== false) Audio.synth(name, opts);
        });
      }
    },
    // Fallback, falls die Dateien nicht geladen werden koennen
    synth: function (name, opts) {
      if (!Audio.ctx) return;
      opts = opts || {};
      var t = Audio.ctx.currentTime;
      var o = Audio.ctx.createOscillator();
      var g = Audio.ctx.createGain();
      var spec = {
        jump: [440, 780, 0.13, 'square'], coin: [880, 1320, 0.14, 'triangle'],
        stomp: [220, 90, 0.16, 'sawtooth'], hit: [180, 60, 0.25, 'sawtooth'],
        win: [520, 1040, 0.7, 'triangle'], lose: [300, 90, 0.8, 'square'], ui: [620, 620, 0.06, 'square']
      }[name] || [400, 400, 0.1, 'sine'];
      o.type = spec[3];
      o.frequency.setValueAtTime(spec[0], t);
      o.frequency.exponentialRampToValueAtTime(Math.max(40, spec[1]), t + spec[2]);
      g.gain.setValueAtTime(opts.volume === undefined ? 0.2 : opts.volume * 0.4, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + spec[2]);
      o.connect(g); g.connect(Audio.ctx.destination);
      o.start(t); o.stop(t + spec[2] + 0.02);
    }
  };
  var Audio2 = window.Audio;

  U.Input = Input;
  U.Audio = Audio;
  global.U = U;
})(window);
