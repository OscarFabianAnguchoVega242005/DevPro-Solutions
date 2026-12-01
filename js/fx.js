/* fx.js — efectos de la página pública (index.html), con la identidad de DevPro:
   galaxia, constelaciones, tipografía serif y foco en microempresas.
   Se carga con defer después de index.js y respeta prefers-reduced-motion.
     1. Intro: logo con anillo de progreso y porcentaje; al llegar a 100 %
        sube el telón (en cada carga y recarga)
     2. Titular: "Tu negocio …" recorre lo que hacemos (en internet, en Android,
        vendiendo online) y termina en "digitalizado." con un trazo a mano
     3. "Ideal para": filas de tipos de negocio en movimiento continuo
     4. Menú: resalta la sección visible */
(() => {
  'use strict';
  const d = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const withIntro = !d.classList.contains('fx-skip');
  const SVG = 'http://www.w3.org/2000/svg';

  /* La página ya no tiene sonido: borra la preferencia que guardó una versión anterior */
  try { localStorage.removeItem('dp_sound'); } catch { /* sin almacenamiento */ }

  /* ---------------------------------------------------------------------------
     2a. Titular: se prepara detrás de la intro para que no haya saltos
     --------------------------------------------------------------------------- */
  const h1 = $('.hero h1');
  const em = $('.hero h1 em');
  const ROTATE = ['en internet.', 'en Android.', 'vendiendo online.'];
  const rotating = !!(em && withIntro && !reduce);
  let probe = null, finalWord = '';

  const widthOf = txt => { probe.textContent = txt; return probe.offsetWidth + 2; };

  if (h1) h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
  if (rotating) {
    finalWord = em.textContent;
    probe = em.cloneNode(false);
    probe.className = 'rot-probe';
    probe.setAttribute('aria-hidden', 'true');
    em.parentNode.append(probe);
    em.classList.add('rot');
    em.textContent = ROTATE[0];
    em.style.width = widthOf(ROTATE[0]) + 'px';
  }

  /* Trazo a mano bajo la palabra final (SVG con degradado de la marca) */
  function swash(animate) {
    if (!em || em.querySelector('.swash')) return;
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'swash');
    svg.setAttribute('viewBox', '0 0 400 24');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const defs = document.createElementNS(SVG, 'defs');
    const grad = document.createElementNS(SVG, 'linearGradient');
    grad.setAttribute('id', 'dpSwash');
    [['0', '#a855f7'], ['.5', '#06b6d4'], ['1', '#ec4899']].forEach(([o, c]) => {
      const s = document.createElementNS(SVG, 'stop');
      s.setAttribute('offset', o); s.setAttribute('stop-color', c);
      grad.append(s);
    });
    defs.append(grad);
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', 'M6 15 C 70 5, 150 3, 214 9 S 330 19, 394 7');
    path.setAttribute('pathLength', '1');
    path.setAttribute('stroke', 'url(#dpSwash)');
    svg.append(defs, path);
    em.append(svg);
    if (!animate) { svg.classList.add('on'); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => svg.classList.add('on')));
  }

  /* 2b. Rotación: sale hacia arriba con desenfoque, entra desde abajo; el
     ancho se anima para que "Tu negocio" se desplace con suavidad */
  function rotate(done) {
    const seq = [...ROTATE, finalWord];
    let i = 0;
    const next = () => {
      i++;
      em.classList.add('out');
      setTimeout(() => {
        em.textContent = seq[i];
        em.style.width = widthOf(seq[i]) + 'px';
        em.classList.remove('out');
        em.classList.add('pre');
        void em.offsetWidth;               /* aplica el estado inicial antes de animar */
        em.classList.remove('pre');
        if (i < seq.length - 1) { setTimeout(next, 900); return; }
        setTimeout(() => {
          em.style.width = '';
          probe.remove();
          done();
        }, 520);
      }, 260);
    };
    setTimeout(next, 1250);                /* la primera palabra se lee tras la entrada */
  }

  /* ---------------------------------------------------------------------------
     3. "Ideal para": se clonan los chips hasta cubrir la pantalla y se duplica
     el grupo para un bucle sin cortes; velocidad constante (px/s)
     --------------------------------------------------------------------------- */
  function fitLoop() {
    const fit = $('.fit');
    if (!fit || reduce) return;
    const need = Math.max(innerWidth, screen.width || 0) * 1.05;
    $$('.fit-row', fit).forEach((row, r) => {
      const g = $('.fit-group', row);
      if (!g) return;
      const items = [...g.children];
      for (let guard = 0; g.offsetWidth < need && guard < 8; guard++) items.forEach(li => g.append(li.cloneNode(true)));
      row.append(g.cloneNode(true));
      row.style.animationDuration = (g.offsetWidth / (r % 2 ? 30 : 36)).toFixed(1) + 's';
    });
    fit.classList.add('is-live');
  }

  /* ---------------------------------------------------------------------------
     1. Intro: el progreso sube hasta ~90 % mientras carga la página y llega a
     100 % al terminar (mínimo ~1 s para que se vea, máximo 3 s). Luego sube el
     telón. En cada carga y recarga; boot.js tiene un respaldo de 4 s.
     --------------------------------------------------------------------------- */
  function intro(done) {
    const loader = $('#loader'), pct = $('#ldPct');
    const ready = () => { d.classList.add('fx-ready'); d.classList.remove('fx-loading'); };
    if (!loader || !pct || !withIntro) { if (loader) loader.remove(); ready(); done(); return; }

    const t0 = performance.now(), MIN = 950, MAX = 3000;
    let shown = 0, loaded = document.readyState === 'complete', ended = false;
    if (!loaded) addEventListener('load', () => { loaded = true; }, { once: true });

    const finish = () => {
      if (ended) return;
      ended = true;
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

  intro(() => {
    if (rotating) rotate(() => swash(true));
    else if (reduce) swash(false);
    else setTimeout(() => swash(true), 900);   /* tras la entrada palabra a palabra */
  });
  fitLoop();

  /* ---------------------------------------------------------------------------
     4. Menú: subraya el enlace de la sección que está en pantalla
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
})();
