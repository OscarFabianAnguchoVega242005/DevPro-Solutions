/* temas-web.js — decora la web (y el panel del cliente) con el tema activo.
   Añade la escena del tema y marca <html data-tema>; con eso site.css (18.8) adapta
   la composición de la página. El fondo de galaxia y la marca se conservan.
   Se carga SIN defer en <head>, después de temas.js: aplica al instante el último
   tema conocido (guardado en el navegador) para que no aparezca de golpe.
   Después, index.js / panel.js llaman a TemaWeb.recibir() con lo que dice Supabase.
   Cada 30 s comprueba la fecha: al terminar el plazo vuelve solo al diseño original. */
(() => {
  'use strict';
  const T = window.Temas, raiz = document.documentElement, CLAVE = 'dp_tema';
  if (!T) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let guardado = '';
  try { guardado = localStorage.getItem(CLAVE) || ''; } catch { /* sin almacenamiento */ }
  let cfg = T.leer(guardado), puesto = '', actual = null;

  /* ?tema=halloween → vista previa desde el panel admin (solo la ve quien abre el enlace) */
  const previa = new URLSearchParams(location.search).get('tema');
  const esPrevia = !!T.tema(cfg, previa);

  /* luminosidad 0-255: decide si el texto de los botones va oscuro o blanco */
  const claro = h => { const n = parseInt(h.slice(1), 16); return (n >> 16 & 255) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114; };

  /* ── aplicar / quitar ── */
  function aplicar() {
    const id = esPrevia ? previa : T.activo(cfg).id;
    const t = id ? T.tema(cfg, id) : null, firma = t ? JSON.stringify(t) : '';
    if (firma === puesto) return;
    puesto = firma; actual = t;
    for (const k of ['a', 'c', 'p']) {
      if (t) raiz.style.setProperty('--tema-' + k, t[k]); else raiz.style.removeProperty('--tema-' + k);
    }
    if (t) raiz.style.setProperty('--tema-on', claro(t.a) + claro(t.p) > 300 ? '#160d06' : '#ffffff'); else raiz.style.removeProperty('--tema-on');
    if (t) raiz.dataset.tema = t.id; else delete raiz.dataset.tema;
    if (document.body) decorar();
  }

  /* ── escena de la portada, gorro del logo, detalle de las tarjetas y paisaje final ── */
  let reloj = 0;
  /* Año Nuevo: cuenta atrás hasta la medianoche de Colombia; al llegar, se quita */
  function cuentaAtras() {
    const caja = document.createElement('div'); caja.className = 'tema-cuenta'; caja.setAttribute('aria-hidden', 'true');
    const y = new Date(Date.now() - 5 * 36e5).getUTCFullYear() + 1, fin = Date.UTC(y, 0, 1, 5);
    const cifras = ['días', 'horas', 'min', 'seg'].map(n => {
      const c = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
      s.textContent = n; c.append(b, s); caja.append(c); return b;
    });
    const poner = () => {
      const q = Math.floor((fin - Date.now()) / 1000);
      if (q <= 0 || q > 40 * 86400) { caja.hidden = true; return; }      /* solo en la recta final del año */
      caja.hidden = false;
      [q / 86400, q / 3600 % 24, q / 60 % 60, q % 60].forEach((v, i) => { cifras[i].textContent = String(Math.floor(v)).padStart(2, '0'); });
    };
    poner(); reloj = setInterval(poner, 1000);
    return caja;
  }

  function decorar() {
    document.querySelectorAll('.tema-escena, .tema-saludo, .tema-cuenta, .tema-gorro, .tema-tira, .tema-det').forEach(el => el.remove());
    clearInterval(reloj);
    const hero = document.querySelector('.hero'), pie = document.querySelector('body > footer');
    const A = window.TemaArte, t = actual;
    if (t && A && t.adorno) {
      document.querySelectorAll('.brand, .side-brand').forEach(el => el.append(A.gorro(t)));
      document.querySelectorAll('.bento .tile').forEach((el, i) => el.append(A.tarjeta(t, i)));
      if (pie) pie.before(A.tira(t));
    }
    if (t && hero) {
      if (t.id === 'anio-nuevo') hero.prepend(cuentaAtras());
      if (t.saludo) {
        const p = document.createElement('p');
        p.className = 'tema-saludo'; p.textContent = t.saludo;
        hero.prepend(p);
      }
      if (A && t.adorno) hero.prepend(A.escena(t));
    }
    efecto(t && !quieto ? t.efecto : null);
  }

  /* ── efecto animado: un canvas sobre la página (no recibe clics). En el
     centro, donde está el texto, las partículas se atenúan para que se lea bien ── */
  let cv = null, x = null, raf = 0, ultimo = 0, W = 0, H = 0, parts = [], tipo = null, siguiente = 0;
  const az = (a, b) => Math.random() * (b - a) + a;
  const CUANTAS = { nieve: 62, corazones: 26, petalos: 34, confeti: 60, chispas: 60, murcielagos: 12, fuegos: 0 };
  const COPO = new Path2D(Array.from({ length: 6 }, (_, i) => {
    const a = i * Math.PI / 3, p = (d, l) => `${Math.cos(a) * d - Math.sin(a) * l} ${Math.sin(a) * d + Math.cos(a) * l}`;
    return `M0 0L${p(1, 0)}M${p(.75, .28)}L${p(.5, 0)}L${p(.75, -.28)}M${p(1, .2)}L${p(.78, 0)}L${p(1, -.2)}`;
  }).join(''));
  const CORAZON = new Path2D('M0 .9C-1.300-.1-1-.9-.5-.9-.2-.9 0-.65 0-.5 0-.65.2-.9.5-.9 1-.9 1.300-.1 0 .9z');
  const PETALO = new Path2D('M0-1C.8-.5.7.6 0 1-.7.6-.8-.5 0-1z');
  const MURCI = new Path2D('M0-.15L.12-.35.2-.15C.4-.3.7-.4 1.300-.35 1.100-.1 1.050.1 1.050.3.85.12.7.15.6.35.4.2.2.25 0 .5-.2.25-.4.2-.6.35-.7.15-.85.12-1.050.3-1.050.1-1.100-.1-1.300-.35-.7-.4-.4-.3-.2-.15L-.12-.35z');

  const color = () => { const t = actual; return [t.a, t.c, t.p][Math.floor(Math.random() * 3)]; };
  const nueva = alAzar => {
    const sube = tipo === 'corazones' || tipo === 'chispas';
    const p = { x: az(0, W), y: alAzar ? az(0, H) : sube ? H + 20 : -20, r: 2, vx: 0, vy: 1, g: az(0, 6.28), vg: 0, f: az(0, 6.28), o: .7, c: color() };
    if (tipo === 'nieve') { p.r = az(3, 11); p.vy = .35 + p.r * .09; p.vg = az(-.012, .012); p.o = az(.5, .95); p.c = Math.random() < .3 ? actual.c : '#ffffff'; }
    else if (tipo === 'corazones') { p.r = az(8, 20); p.vy = -az(.4, 1); p.o = az(.45, .85); p.g = az(-.3, .3); }
    else if (tipo === 'petalos') { p.r = az(6, 14); p.vy = az(.5, 1.1); p.vg = az(-.02, .02); p.o = az(.5, .9); }
    else if (tipo === 'confeti') { p.r = az(4, 8); p.vy = az(.8, 1.7); p.vg = az(-.08, .08); p.o = az(.5, .85); }
    else if (tipo === 'chispas') { p.r = az(1.2, 3.4); p.vy = -az(.3, 1.1); p.o = az(.35, .9); }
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
    const medio = Math.abs(p.x / W - .5) < (W < 760 ? .4 : .27) ? .38 : 1;
    x.globalAlpha = Math.max(0, p.o * medio); x.fillStyle = p.c;
    if (tipo === 'chispas' || tipo === 'fuegos') { x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill(); return; }
    x.save(); x.translate(p.x, p.y); x.rotate(p.g);
    if (tipo === 'nieve') { x.scale(p.r, p.r); x.strokeStyle = p.c; x.lineWidth = .14; x.lineCap = 'round'; x.stroke(COPO); }
    else if (tipo === 'confeti') { x.scale(1, Math.cos(p.f)); x.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); }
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
      document.body.append(cv);
      x = cv.getContext('2d');
    }
    medir();
    const n = Math.round(CUANTAS[tipo] * (W < 760 ? .45 : 1));
    parts = Array.from({ length: n }, () => nueva(true));
    arrancar();
  }
  addEventListener('resize', () => { if (cv && (innerWidth !== W || Math.abs(innerHeight - H) > 160)) medir(); }, { passive: true });

  /* ── API para index.js y panel.js ── */
  window.TemaWeb = {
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
