// js/ui.js — Navigation, Abschnitte, Steuerung, Formular, Einblendungen
export function initUI(api) {
  const sections = [...document.querySelectorAll('.sec')];
  const navLinks = [...document.querySelectorAll('.navlink')];
  const chips = [...document.querySelectorAll('.chip[data-mode]')];
  const camBtns = [...document.querySelectorAll('.cams button[data-view]')];

  /* ---------- aktiver Abschnitt: Navigation, Kamera, Gangart ---------- */
  let current = 'uebersicht';
  let lockUntil = 0;

  function activate(el) {
    if (el.id === current) return;
    current = el.id;
    navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + el.id));
    api.setSection(el.id, el.dataset.cam);
    if (el.dataset.anim) api.setAnim(el.dataset.anim);
    document.querySelectorAll('.gait-row').forEach((r) => r.classList.remove('is-live'));
    const live = document.querySelector('.sec.is-active .gait-row');
    if (live) live.classList.add('is-live');
  }

  const secObserver = new IntersectionObserver((entries) => {
    if (performance.now() < lockUntil) return;
    let best = null;
    entries.forEach((en) => { if (en.isIntersecting && (!best || en.intersectionRatio > best.intersectionRatio)) best = en; });
    if (best) activate(best.target);
  }, { threshold: [0.25, 0.6], rootMargin: '-14% 0px -14% 0px' });
  sections.forEach((s) => secObserver.observe(s));

  /* ---------- Navigation: sanft scrollen, Abschnitts-Gangart respektieren ---------- */
  navLinks.forEach((a) => {
    a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lockUntil = performance.now() + 900;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', a.getAttribute('href'));
      activate(target);
    });
  });
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    if (a.classList.contains('navlink')) return;
    a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lockUntil = performance.now() + 900;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ---------- Gangarten ---------- */
  function syncChips(name) {
    chips.forEach((b) => {
      const on = b.dataset.mode === name;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', String(on));
    });
  }
  api.onAnimChange(syncChips);
  chips.forEach((b) => {
    b.addEventListener('click', () => {
      api.setAnim(b.dataset.mode);
      document.querySelectorAll('.gait-row').forEach((r) => r.classList.remove('is-live'));
      document.querySelectorAll('.gait-row').forEach((r) => { if (r.dataset.curve === b.dataset.mode) r.classList.add('is-live'); });
    });
  });
  syncChips(api.currentAnim());

  /* ---------- Tempo ---------- */
  const tempo = document.getElementById('tempo');
  const tempoOut = document.getElementById('tempoOut');
  function pushTempo() {
    const v = parseInt(tempo.value, 10);
    tempoOut.textContent = v + ' %';
    api.setTempo(v);
  }
  tempo.addEventListener('input', pushTempo);
  pushTempo();

  /* ---------- Kamerablickwinkel ---------- */
  camBtns.forEach((b) => {
    b.addEventListener('click', () => {
      api.setView(b.dataset.view);
      camBtns.forEach((o) => o.classList.toggle('is-on', o === b));
    });
  });

  /* ---------- Tastatur: 1-4 Gangart, R Kamera zurück ---------- */
  window.addEventListener('keydown', (e) => {
    if (!(e.target instanceof Element) || e.target.matches('input, textarea')) return;
    const map = { 1: 'idle', 2: 'walk', 3: 'wave', 4: 'calibrate' };
    if (map[e.key]) { api.setAnim(map[e.key]); return; }
    if (e.key === 'r' || e.key === 'R') { api.resetCamera(); camBtns.forEach((o) => o.classList.toggle('is-on', o.dataset.view === 'reset')); }
  });

  /* ---------- sanftes Einblenden ---------- */
  const revealables = [...document.querySelectorAll(
    '.eyebrow, .h-display, .claim, .lead, .h2, .ticker, .spec, .hinweis, .control, .gait, .usecases, .form, .contact-meta, .hero-card, .scroll-hint'
  )];
  revealables.forEach((el) => el.classList.add('reveal'));
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      revealObserver.unobserve(en.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
  revealables.forEach((el, i) => {
    el.style.transitionDelay = ((i % 6) * 60) + 'ms';
    revealObserver.observe(el);
  });

  /* ---------- Formular pruefen ---------- */
  const form = document.querySelector('.form');
  const msg = document.getElementById('form-msg');
  const fields = [...form.querySelectorAll('input, textarea')];
  fields.forEach((f) => f.addEventListener('input', () => f.closest('label').classList.remove('bad')));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    let firstBad = null;
    fields.forEach((f) => {
      const valid = f.value.trim().length > 1 && f.checkValidity();
      f.closest('label').classList.toggle('bad', !valid);
      if (!valid) { ok = false; if (!firstBad) firstBad = f; }
    });
    msg.classList.remove('ok', 'err');
    if (ok) {
      msg.textContent = 'Danke. Anfrage vorgemerkt — Demo, es wurde nichts versendet.';
      msg.classList.add('ok');
      form.reset();
    } else {
      msg.textContent = 'Bitte die markierten Felder ausfüllen.';
      msg.classList.add('err');
      if (firstBad) firstBad.focus();
    }
  });

  /* ---------- Startzustand ---------- */
  const start = sections.find((s) => s.id === (location.hash || '#uebersicht').slice(1)) || sections[0];
  navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + start.id));
  api.setSection(start.id, start.dataset.cam);
  if (start.dataset.anim) api.setAnim(start.dataset.anim);
}
