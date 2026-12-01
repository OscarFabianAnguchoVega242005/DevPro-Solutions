/* fx.js — efectos de la página pública (index.html). Se carga con defer después
   de index.js. Todo respeta prefers-reduced-motion y solo usa el ratón para los
   efectos de puntero (en táctil no se activan).
   Contenido:
     1. Sonidos de interfaz (Web Audio, desactivados por defecto)
     2. Intro: logo + anillo de progreso + telón
     3. Titular que se descifra + contadores animados
     4. Botones magnéticos e inclinación 3D de tarjetas
     5. Cursor con anillo y estela
     6. Menú: resalta la sección visible */
(() => {
  'use strict';
  const d = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = p => 1 - Math.pow(1 - p, 3);
  const div = cls => { const el = document.createElement('div'); el.className = cls; el.setAttribute('aria-hidden', 'true'); return el; };

  /* ---------------------------------------------------------------------------
     1. Sonidos sintetizados: sin archivos, solo si el usuario los activa.
     El navegador exige un gesto (clic/tecla) antes de crear el audio.
     --------------------------------------------------------------------------- */
  const Sound = (() => {
    let ctx = null, on = false, unlocked = false;
    try { on = localStorage.getItem('dp_sound') === '1'; } catch { /* sin almacenamiento */ }
    const unlock = () => { unlocked = true; };
    addEventListener('pointerdown', unlock, { once: true, capture: true });
    addEventListener('keydown', unlock, { once: true, capture: true });
    const audio = () => {
      if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    };
    const tone = (f, dur, type = 'sine', vol = .05, slide = 0, at = 0) => {
      if (!on || !unlocked || !audio()) return;
      const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t0 + dur);
      g.gain.setValueAtTime(.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + .008);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t0); o.stop(t0 + dur + .03);
    };
    const fx = {
      hover: () => tone(1320, .05, 'sine', .016),
      click: () => tone(520, .09, 'triangle', .04, 180),
      ok: () => { tone(523, .12, 'sine', .05); tone(659, .12, 'sine', .05, 0, .09); tone(784, .22, 'sine', .05, 0, .18); },
      err: () => tone(220, .2, 'sawtooth', .03, -90)
    };
    return {
      play: k => { if (fx[k]) fx[k](); },
      isOn: () => on,
      set(v) {
        on = v;
        try { localStorage.setItem('dp_sound', v ? '1' : '0'); } catch { /* sin almacenamiento */ }
        if (v) fx.click();
      }
    };
  })();

  const HOVER_SND = '.btn, .tile, .spot-card, .links a, .svc-chip, .spot-nav, .um-item';
  document.addEventListener('mouseover', e => {
    const t = e.target.closest?.(HOVER_SND);
    if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) Sound.play('hover');
  });
  document.addEventListener('click', e => {
    if (e.target.closest?.('#sfxToggle')) return;
    if (e.target.closest?.('button, a[href], .svc-chip')) Sound.play('click');
  });

  const sfxBtn = $('#sfxToggle');
  const paintSfx = () => {
    if (!sfxBtn) return;
    const on = Sound.isOn();
    sfxBtn.setAttribute('aria-pressed', String(on));
    const t = sfxBtn.querySelector('.sfx-txt');
    if (t) t.textContent = on ? 'Sonido activado' : 'Sonido desactivado';
  };
  if (sfxBtn) sfxBtn.addEventListener('click', () => { Sound.set(!Sound.isOn()); paintSfx(); });
  paintSfx();

  /* API mínima para index.js (sonido al enviar el formulario) */
  window.FX = Object.freeze({ play: Sound.play });

  /* ---------------------------------------------------------------------------
     3a. Preparación del hero (detrás de la intro, antes de que se vea)
     --------------------------------------------------------------------------- */
  const GLYPHS = '</>{}[]#$%&*+=01';
  const scrambles = [];
  const h1 = $('.hero h1');
  const em = $('.hero h1 em');
  if (!reduce) {
    if (h1) h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
    if (em) scrambles.push({ el: em, delay: 260, caret: true });
    $$('[data-scramble]').forEach((el, i) => scrambles.push({ el, delay: 950 + i * 220 }));
    for (const s of scrambles) {
      s.txt = s.el.textContent;
      if (s.el === em) {
        s.el.classList.add('scr');
        s.el.style.width = (s.el.offsetWidth + 1) + 'px';   /* ancho fijo: el titular no salta */
      }
      s.el.textContent = s.txt.replace(/\S/g, ' ');
    }
  }

  function scramble({ el, txt, delay, caret }) {
    let mark = null;
    if (caret) {
      mark = document.createElement('span');
      mark.className = 'caret'; mark.setAttribute('aria-hidden', 'true');
      el.after(mark);
    }
    setTimeout(() => {
      let f = 0;
      const iv = setInterval(() => {
        let out = '';
        for (let i = 0; i < txt.length; i++) {
          const c = txt[i];
          if (c === ' ' || f > i * 2 + 10) out += c;
          else if (f > i * 2) out += GLYPHS[Math.random() * GLYPHS.length | 0];
          else out += ' ';
        }
        el.textContent = out;
        if (++f > txt.length * 2 + 12) {
          clearInterval(iv);
          el.textContent = txt;
          el.style.width = '';
          el.classList.remove('scr');
          if (mark) {
            setTimeout(() => mark.classList.add('out'), 2200);
            setTimeout(() => mark.remove(), 2900);
          }
        }
      }, 32);
    }, delay);
  }

  /* 3b. Contadores: el HTML trae el valor final (sin JS se ve igual) */
  const counters = reduce ? [] : $$('[data-count]');
  const countText = (el, v) => (el.dataset.prefix || '') + v + (el.dataset.suffix || '');
  counters.forEach(el => { el.dataset.final = el.textContent; el.textContent = countText(el, 0); });

  function runCounters() {
    if (!counters.length) return;
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, to = parseFloat(el.dataset.count) || 0, t0 = performance.now(), DUR = 1600;
      const tick = now => {
        const p = Math.min(1, (now - t0) / DUR);
        el.textContent = p < 1 ? countText(el, Math.round(to * easeOut(p))) : el.dataset.final;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: .5 });
    counters.forEach(el => io.observe(el));
  }

  function heroIn() {
    scrambles.forEach(scramble);
    runCounters();
  }

  /* ---------------------------------------------------------------------------
     2. Intro: el progreso sube hasta ~90 % mientras carga la página y llega a
     100 % al terminar (mínimo ~1 s para que se vea, máximo 3 s). Solo una vez
     por pestaña (sessionStorage), nunca con movimiento reducido.
     --------------------------------------------------------------------------- */
  function intro(done) {
    const loader = $('#loader'), pct = $('#ldPct');
    const ready = () => { d.classList.add('fx-ready'); d.classList.remove('fx-loading'); };
    if (!loader || !pct || d.classList.contains('fx-skip')) { if (loader) loader.remove(); ready(); done(); return; }

    const t0 = performance.now(), MIN = 950, MAX = 3000;
    let shown = 0, loaded = document.readyState === 'complete', ended = false;
    if (!loaded) addEventListener('load', () => { loaded = true; }, { once: true });

    const finish = () => {
      if (ended) return;
      ended = true;
      try { sessionStorage.setItem('dp_intro', '1'); } catch { /* sin almacenamiento */ }
      ready();                                   /* sube el telón (CSS) */
      setTimeout(done, 140);                     /* el hero entra mientras sube */
      setTimeout(() => loader.remove(), 1300);
    };
    const frame = now => {
      if (ended) return;
      if (d.classList.contains('fx-ready')) { finish(); return; }   /* respaldo de boot.js */
      const t = now - t0;
      const target = (loaded && t >= MIN) || t >= MAX ? 100 : Math.min(92, (t / MIN) * 80 + (loaded ? 12 : 0));
      shown += (target - shown) * .1;
      if (target === 100 && shown > 99.4) shown = 100;
      loader.style.setProperty('--p', (shown / 100).toFixed(3));
      pct.textContent = String(Math.round(shown)).padStart(3, '0') + '%';
      if (shown >= 100) setTimeout(finish, 220);
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  intro(heroIn);

  /* ---------------------------------------------------------------------------
     6. Menú: subraya el enlace de la sección que está en pantalla
     --------------------------------------------------------------------------- */
  const navLinks = $$('.links a[href^="#"], .nm-links a[href^="#"]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const href = '#' + e.target.id;
      navLinks.forEach(a => {
        const on = a.getAttribute('href') === href;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    }), { rootMargin: '-45% 0px -50% 0px' });
    ['top', 'servicios', 'proceso', 'apps', 'contacto']
      .map(id => document.getElementById(id)).filter(Boolean).forEach(s => spy.observe(s));
  }

  if (reduce || !fine) return;   /* lo de abajo es solo para ratón y con animaciones */

  /* ---------------------------------------------------------------------------
     4a. Botones magnéticos: se desplazan hacia el cursor (propiedad CSS
     `translate`, que se suma al transform del hover sin pisarlo)
     --------------------------------------------------------------------------- */
  $$('[data-magnetic]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = Math.max(-12, Math.min(12, (e.clientX - r.left - r.width / 2) * .3));
      const y = Math.max(-9, Math.min(9, (e.clientY - r.top - r.height / 2) * .4));
      el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    });
    el.addEventListener('pointerleave', () => { el.style.translate = ''; });
  });

  /* 4b. Inclinación 3D de tarjetas (servicios y mini apps, también las que
     index.js crea después): solo define --rx/--ry, el CSS hace el resto */
  const TILT = '.tile, .spot-card';
  let tilted = null;
  const untilt = c => { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); };
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const c = e.target.closest?.(TILT) || null;
    if (tilted && tilted !== c) untilt(tilted);
    tilted = c;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg');
    c.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
  }, { passive: true });

  /* ---------------------------------------------------------------------------
     5. Cursor: punto + anillo con retraso + estela de 10 puntos que se siguen
     unos a otros. El bucle se detiene solo cuando todo está quieto.
     El cursor del sistema se mantiene (accesibilidad).
     --------------------------------------------------------------------------- */
  const wrap = div('fx-cursor');
  const ring = div('fx-cur fx-ring'), dot = div('fx-cur fx-dot');
  const N = 10, COLORS = ['168,85,247', '6,182,212', '236,72,153'];
  const trail = Array.from({ length: N }, (_, i) => {
    const t = div('fx-cur fx-trail');
    const c = COLORS[Math.floor(i / N * COLORS.length)];
    t.style.background = `rgba(${c},${(.55 * (1 - i / N)).toFixed(2)})`;
    wrap.append(t);
    return { el: t, x: -100, y: -100, s: 1 - i / N };
  });
  wrap.append(ring, dot);
  document.body.append(wrap);

  let mx = -100, my = -100, rx = -100, ry = -100, raf = 0, shown = false;
  const place = (el, x, y, s = 1) => { el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${s})`; };
  const loop = () => {
    rx = lerp(rx, mx, .18); ry = lerp(ry, my, .18);
    place(ring, rx, ry);
    let px = mx, py = my, moving = Math.abs(rx - mx) + Math.abs(ry - my) > .2;
    for (const p of trail) {
      p.x = lerp(p.x, px, .45); p.y = lerp(p.y, py, .45);
      place(p.el, p.x, p.y, p.s);
      px = p.x; py = p.y;
      if (Math.abs(p.x - mx) + Math.abs(p.y - my) > .4) moving = true;
    }
    raf = moving ? requestAnimationFrame(loop) : 0;
  };

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX; my = e.clientY;
    if (!shown) {
      shown = true;
      rx = mx; ry = my;
      trail.forEach(p => { p.x = mx; p.y = my; });
      d.classList.add('fx-cursor-on');
    }
    place(dot, mx, my);
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });

  d.addEventListener('mouseleave', () => { shown = false; d.classList.remove('fx-cursor-on'); });

  const HOT = 'a[href], button, label, select, summary, .tile, .spot-card, [role="button"]';
  const TEXT = 'input:not([type="radio"]):not([type="checkbox"]), textarea';
  document.addEventListener('mouseover', e => {
    const t = e.target;
    ring.classList.toggle('is-text', !!t.closest?.(TEXT));
    ring.classList.toggle('is-hover', !t.closest?.(TEXT) && !!t.closest?.(HOT));
  });
  addEventListener('mousedown', () => ring.classList.add('is-down'));
  addEventListener('mouseup', () => ring.classList.remove('is-down'));
})();
