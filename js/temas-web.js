/* temas-web.js — aplica el tema activo a la web y al panel del cliente.
   Se carga SIN defer en <head>, después de temas.js: aplica al instante el último
   tema conocido (guardado en el navegador) para que no se vea un cambio de color.
   Después, index.js / panel.js llaman a TemaWeb.recibir() con lo que dice Supabase.
   Cada 30 s comprueba la fecha: al terminar el plazo vuelve solo al diseño original. */
(() => {
  'use strict';
  const T = window.Temas, raiz = document.documentElement, CLAVE = 'dp_tema';
  if (!T) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SVG = 'http://www.w3.org/2000/svg';

  let guardado = '';
  try { guardado = localStorage.getItem(CLAVE) || ''; } catch { /* sin almacenamiento */ }
  let cfg = T.leer(guardado), puesto = '', actual = null, vars = [], fondoOriginal = '';

  /* ?tema=halloween → vista previa desde el panel admin (solo la ve quien abre el enlace) */
  const previa = new URLSearchParams(location.search).get('tema');
  const esPrevia = !!T.tema(cfg, previa);

  /* ── aplicar / quitar ── */
  function aplicar() {
    const id = esPrevia ? previa : T.activo(cfg).id;
    const t = id ? T.tema(cfg, id) : null, firma = t ? JSON.stringify(t) : '';
    if (firma === puesto) return;
    puesto = firma; actual = t;
    vars.forEach(k => raiz.style.removeProperty(k));
    vars = [];
    if (t) {
      const v = T.variables(t);
      vars = Object.keys(v);
      vars.forEach(k => raiz.style.setProperty(k, v[k]));
      raiz.dataset.tema = t.id;
    } else delete raiz.dataset.tema;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) { fondoOriginal = fondoOriginal || meta.content; meta.content = t ? t.bg : fondoOriginal; }
    if (window.App && App.paletaFondo) App.paletaFondo(paleta());
    if (document.body) decorar();
  }
  const paleta = () => actual ? { colores: [actual.a, actual.c, actual.p, actual.i], fondo: actual.bg } : null;

  /* ── saludo y guirnalda (solo existen en la web pública) ── */
  const svg = (tag, attrs) => {
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };
  /* Figuras centradas en 0,0; cuelgan del cordel */
  const FIGURAS = {
    luz: [['rect', { x: -2, y: 0, width: 4, height: 4, rx: 1, class: 'gx' }], ['path', { d: 'M0 3.5c4 3 4.6 8 0 13-4.600-5-4-10 0-13z' }]],
    estrella: [['path', { d: 'M0 2l2.300 4.900 5.300.7-3.900 3.700 1 5.300L0 14l-4.700 2.600 1-5.300L-7.600 7.600l5.300-.7z' }]],
    corazon: [['path', { d: 'M0 16C-9 9.500-7 3-3.400 3-1.500 3-.4 4.200 0 5.500.4 4.200 1.500 3 3.400 3 7 3 9 9.500 0 16z' }]],
    flor: [['circle', { cx: 0, cy: 5.5, r: 3.4 }], ['circle', { cx: -4, cy: 8.6, r: 3.4 }], ['circle', { cx: 4, cy: 8.6, r: 3.4 }], ['circle', { cx: -2.5, cy: 13, r: 3.4 }], ['circle', { cx: 2.5, cy: 13, r: 3.4 }], ['circle', { cx: 0, cy: 9.6, r: 2.4, class: 'gx' }]],
    banderin: [['path', { d: 'M-8 0H8L0 17z' }]],
    calabaza: [['path', { d: 'M-1 1h2.400v4H-1z', class: 'gx' }], ['ellipse', { cx: 0, cy: 10, rx: 8.5, ry: 6.5 }], ['path', { d: 'M-5 9l2.500-3 2 3zM.5 9l2-3L5 9zM-5 11.500l2 1.300 1.500-1 1.500 1 1.500-1 1.500 1 2-1.300c-1 3.500-9 3.500-10 0z', class: 'gh' }]],
    etiqueta: [['path', { d: 'M0 1l6 5v11H-6V6z' }], ['circle', { cx: 0, cy: 6.5, r: 1.5, class: 'gh' }]]
  };
  function guirnalda(figura) {
    const caja = document.createElement('div');
    caja.className = 'guirnalda'; caja.setAttribute('aria-hidden', 'true');
    for (let s = 0; s < 7; s++) {
      const g = svg('svg', { viewBox: '0 0 160 48', width: 160, height: 48 });
      g.append(svg('path', { d: 'M0 2Q80 36 160 2', class: 'cordel' }));
      [20, 60, 100, 140].forEach((x, i) => {
        const u = x / 160, y = 2 * (1 - u) ** 2 + 72 * u * (1 - u) + 2 * u * u;
        const pos = svg('g', { transform: `translate(${x} ${y.toFixed(1)})` });
        const item = svg('g', { class: 'adorno ad' + (s * 4 + i) % 3 });
        FIGURAS[figura].forEach(([tag, at]) => item.append(svg(tag, at)));
        pos.append(item); g.append(pos);
      });
      caja.append(g);
    }
    return caja;
  }

  function decorar() {
    document.querySelectorAll('.guirnalda, .tema-saludo').forEach(el => el.remove());
    const nav = document.getElementById('topnav'), hero = document.querySelector('.hero');
    if (actual && nav && actual.adorno && FIGURAS[actual.adorno]) nav.append(guirnalda(actual.adorno));
    if (actual && hero && actual.saludo) {
      const p = document.createElement('p');
      p.className = 'tema-saludo'; p.textContent = actual.saludo;
      hero.prepend(p);
    }
    efecto(actual && !quieto ? actual.efecto : null);
  }

  /* ── efecto animado: un canvas detrás del contenido, pocas partículas y 30 fps ── */
  let cv = null, x = null, raf = 0, ultimo = 0, W = 0, H = 0, parts = [], tipo = null, siguiente = 0;
  const az = (a, b) => Math.random() * (b - a) + a;
  const CUANTAS = { nieve: 90, corazones: 26, petalos: 34, confeti: 46, chispas: 44, murcielagos: 11, fuegos: 0 };
  const CORAZON = new Path2D('M0 .9C-1.300-.1-1-.9-.5-.9-.2-.9 0-.65 0-.5 0-.65.2-.9.5-.9 1-.9 1.300-.1 0 .9z');
  const PETALO = new Path2D('M0-1C.8-.5.7.6 0 1-.7.6-.8-.5 0-1z');
  const MURCI = new Path2D('M0-.15L.12-.35.2-.15C.4-.3.7-.4 1.300-.35 1.100-.1 1.050.1 1.050.3.85.12.7.15.6.35.4.2.2.25 0 .5-.2.25-.4.2-.6.35-.7.15-.85.12-1.050.3-1.050.1-1.100-.1-1.300-.35-.7-.4-.4-.3-.2-.15L-.12-.35z');

  const color = () => { const t = actual; return [t.a, t.c, t.p][Math.floor(Math.random() * 3)]; };
  const nueva = alAzar => {
    const sube = tipo === 'corazones' || tipo === 'chispas';
    const p = { x: az(0, W), y: alAzar ? az(0, H) : sube ? H + 20 : -20, r: 2, vx: 0, vy: 1, g: az(0, 6.28), vg: 0, f: az(0, 6.28), o: .7, c: color() };
    if (tipo === 'nieve') { p.r = az(1, 3.4); p.vy = p.r * .38; p.o = az(.35, .85); p.c = '#ffffff'; }
    else if (tipo === 'corazones') { p.r = az(6, 15); p.vy = -az(.4, 1); p.o = az(.25, .6); p.g = az(-.3, .3); }
    else if (tipo === 'petalos') { p.r = az(5, 11); p.vy = az(.5, 1.1); p.vg = az(-.02, .02); p.o = az(.35, .7); }
    else if (tipo === 'confeti') { p.r = az(3, 6); p.vy = az(.8, 1.7); p.vg = az(-.08, .08); p.o = az(.5, .85); }
    else if (tipo === 'chispas') { p.r = az(.8, 2.4); p.vy = -az(.3, 1.1); p.o = az(.35, .9); }
    else if (tipo === 'murcielagos') {
      const d = Math.random() < .5 ? 1 : -1;
      p.r = az(10, 24); p.vx = az(.8, 1.9) * d; p.vy = 0; p.g = 0; p.y = az(0, H * .8); p.o = az(.5, .85); p.c = Math.random() < .3 ? actual.a : '#6d4f9c';
      if (!alAzar) p.x = d > 0 ? -40 : W + 40;
    }
    return p;
  };
  function estallido() {
    const cx = az(W * .1, W * .9), cy = az(H * .1, H * .5), c = color(), n = 38;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283, v = az(1.6, 3.6);
      parts.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: az(1, 2.2), c, o: 1, vida: 1, f: 0, g: 0, vg: 0 });
    }
  }
  function pintar(p) {
    x.globalAlpha = Math.max(0, p.o); x.fillStyle = p.c;
    if (tipo === 'nieve' || tipo === 'chispas' || tipo === 'fuegos') { x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill(); return; }
    x.save(); x.translate(p.x, p.y); x.rotate(p.g);
    if (tipo === 'confeti') { x.scale(1, Math.cos(p.f)); x.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); }
    else if (tipo === 'murcielagos') { x.scale(p.r, p.r * (.75 + Math.sin(p.f * 5) * .35)); x.fill(MURCI); }
    else { x.scale(p.r, p.r); x.fill(tipo === 'corazones' ? CORAZON : PETALO); }
    x.restore();
  }
  function cuadro(ts) {
    raf = 0;
    if (!tipo || document.hidden) return;
    raf = requestAnimationFrame(cuadro);
    if (ultimo && ts - ultimo < 32) return;
    const dt = ultimo ? Math.min(3, (ts - ultimo) / 16.67) : 1; ultimo = ts;
    x.clearRect(0, 0, W, H);
    if (tipo === 'fuegos' && ts > siguiente) { estallido(); siguiente = ts + az(900, 2400); }
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.f += .03 * dt; p.g += p.vg * dt;
      if (tipo === 'fuegos') {
        p.vx *= .975; p.vy = p.vy * .975 + .025 * dt; p.vida -= .013 * dt; p.o = p.vida;
        p.x += p.vx * dt; p.y += p.vy * dt;
      } else {
        p.x += (p.vx + (tipo === 'murcielagos' ? 0 : Math.sin(p.f) * .45)) * dt;
        p.y += (p.vy + (tipo === 'murcielagos' ? Math.sin(p.f) * .6 : 0)) * dt;
        if (p.y > H + 30 || p.y < -30 || p.x > W + 50 || p.x < -50) parts[i] = nueva(false);
      }
      pintar(p);
    }
    if (tipo === 'fuegos') parts = parts.filter(p => p.vida > 0);
    x.globalAlpha = 1;
  }
  const medir = () => { W = innerWidth; H = innerHeight; cv.width = W; cv.height = H; };
  const arrancar = () => { if (tipo && !raf && !document.hidden) { ultimo = 0; raf = requestAnimationFrame(cuadro); } };
  function efecto(nombre) {
    cancelAnimationFrame(raf); raf = 0; parts = [];
    tipo = nombre && nombre in CUANTAS ? nombre : null;
    if (!tipo) { if (cv) cv.remove(); cv = null; return; }
    if (!cv) {
      cv = document.createElement('canvas');
      cv.className = 'fx-tema'; cv.setAttribute('aria-hidden', 'true');
      const bg = document.getElementById('bg');
      if (bg) bg.after(cv); else document.body.prepend(cv);
      x = cv.getContext('2d');
    }
    medir();
    const n = Math.round(CUANTAS[tipo] * (W < 760 ? .45 : 1));
    parts = Array.from({ length: n }, () => nueva(true));
    arrancar();
  }
  addEventListener('resize', () => { if (cv && (innerWidth !== W || Math.abs(innerHeight - H) > 160)) medir(); }, { passive: true });

  /* ── API para index.js, panel.js y core.js ── */
  window.TemaWeb = {
    paleta,
    recibir(valor) {
      const txt = typeof valor === 'string' ? valor : '';
      try { if (txt) localStorage.setItem(CLAVE, txt); else localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
      cfg = T.leer(txt);
      aplicar();
    }
  };

  aplicar();
  document.addEventListener('DOMContentLoaded', () => { if (actual) decorar(); });
  setInterval(aplicar, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { aplicar(); arrancar(); } });
})();
