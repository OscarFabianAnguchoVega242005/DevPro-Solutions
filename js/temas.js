/* temas.js — catálogo de temas y reglas de fechas (sin tocar la página).
   Lo usan la web (js/temas-web.js) y el panel admin (js/admin-temas.js).

   Todo se guarda como un solo texto JSON en la tabla `configuracion`, clave "tema":
     { ahora: { id, hasta } | null,        → "Poner ya" (hasta = milisegundos, o null = sin fin)
       prog:  { id: { modo: 'auto' } |     → fecha predeterminada, se repite cada año
                    { modo: 'fechas', desde: 'AAAA-MM-DD', hasta: 'AAAA-MM-DD' } },
       edit:  { id: { a, c, p, saludo, efecto, adorno } } }   → cambios hechos por el admin

   Qué tema se ve: 1) el puesto con "Poner ya"; 2) el programado para hoy (si
   coinciden dos, el que empezó más tarde); 3) si no hay ninguno, el original.
   Los días se cuentan en hora de Colombia (UTC-5) para todos los visitantes. */
(() => {
  'use strict';
  const DIA = 864e5;
  const iso = d => d.toISOString().slice(0, 10);
  const f = (y, m, d) => iso(new Date(Date.UTC(y, m - 1, d)));
  const mas = (s, n) => iso(new Date(Date.parse(s + 'T00:00:00Z') + n * DIA));
  /* n-ésimo día de la semana del mes (0 = domingo): nDia(2027, 5, 0, 2) → 2.º domingo de mayo */
  const nDia = (y, m, dow, n) => {
    const primero = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    return f(y, m, 1 + (dow - primero + 7) % 7 + (n - 1) * 7);
  };

  /* Colores: a = principal, c = secundario, p = acento, i = apoyo, bg = fondo */
  const LISTA = [
    { id: 'navidad', nombre: 'Navidad', emoji: '🎄', cuando: 'Todo diciembre, hasta el 1 de enero',
      saludo: '🎄 ¡Feliz Navidad!', efecto: 'nieve', adorno: 'luz',
      a: '#f0475b', c: '#f5c86b', p: '#c9243f', i: '#1f9d61', bg: '#07100d', rango: y => [f(y, 12, 1), f(y + 1, 1, 1)] },
    { id: 'anio-nuevo', nombre: 'Año Nuevo', emoji: '🎆', cuando: 'Del 31 de diciembre a Reyes (6 de enero)',
      saludo: '🎆 ¡Feliz Año Nuevo!', efecto: 'fuegos', adorno: 'estrella',
      a: '#d9a441', c: '#f8e7b0', p: '#f0c55c', i: '#6d7cff', bg: '#08090f', rango: y => [f(y, 12, 31), f(y + 1, 1, 6)] },
    { id: 'san-valentin', nombre: 'San Valentín', emoji: '💘', cuando: 'Semana del 14 de febrero',
      saludo: '💘 ¡Feliz San Valentín!', efecto: 'corazones', adorno: 'corazon',
      a: '#f43f6e', c: '#ffb3c7', p: '#d6246e', i: '#9d174d', bg: '#12060c', rango: y => [f(y, 2, 7), f(y, 2, 14)] },
    { id: 'mujer', nombre: 'Día de la Mujer', emoji: '🌷', cuando: 'Semana del 8 de marzo',
      saludo: '🌷 Feliz Día Internacional de la Mujer', efecto: 'petalos', adorno: 'flor',
      a: '#b45fd6', c: '#fde68a', p: '#c94fae', i: '#7c3aed', bg: '#0d0814', rango: y => [f(y, 3, 2), f(y, 3, 8)] },
    { id: 'madre', nombre: 'Día de la Madre', emoji: '💐', cuando: 'Semana del 2.º domingo de mayo',
      saludo: '💐 ¡Feliz Día de la Madre!', efecto: 'petalos', adorno: 'flor',
      a: '#ee6a8b', c: '#ffd3b8', p: '#d94f78', i: '#8fbf7f', bg: '#140a0c', rango: y => { const d = nDia(y, 5, 0, 2); return [mas(d, -7), d]; } },
    { id: 'padre', nombre: 'Día del Padre', emoji: '👔', cuando: 'Semana del 3.er domingo de junio',
      saludo: '👔 ¡Feliz Día del Padre!', efecto: 'chispas', adorno: 'estrella',
      a: '#4f8df7', c: '#8fd3ff', p: '#2f6fe0', i: '#d4a25a', bg: '#070c16', rango: y => { const d = nDia(y, 6, 0, 3); return [mas(d, -7), d]; } },
    { id: 'patria', nombre: 'Independencia de Colombia', emoji: '💛', cuando: 'Semana del 20 de julio',
      saludo: '💛💙❤️ ¡Feliz Día de la Independencia!', efecto: 'confeti', adorno: 'banderin',
      a: '#fcd116', c: '#4b8bff', p: '#f2545f', i: '#1d4ed8', bg: '#060a16', rango: y => [f(y, 7, 13), f(y, 7, 20)] },
    { id: 'amor-amistad', nombre: 'Amor y Amistad', emoji: '💞', cuando: 'Semana del 3.er sábado de septiembre',
      saludo: '💞 ¡Feliz Día del Amor y la Amistad!', efecto: 'corazones', adorno: 'corazon',
      a: '#ff7a70', c: '#ffc46b', p: '#f2679b', i: '#b06bff', bg: '#110810', rango: y => { const d = nDia(y, 9, 6, 3); return [mas(d, -7), mas(d, 1)]; } },
    { id: 'halloween', nombre: 'Halloween', emoji: '🎃', cuando: 'Del 15 al 31 de octubre',
      saludo: '🎃 ¡Feliz Halloween!', efecto: 'murcielagos', adorno: 'calabaza',
      a: '#f97316', c: '#b98cff', p: '#ff9d2e', i: '#84cc16', bg: '#0b0710', rango: y => [f(y, 10, 15), f(y, 10, 31)] },
    { id: 'black-friday', nombre: 'Black Friday', emoji: '🏷️', cuando: 'Del lunes anterior al Cyber Monday',
      saludo: '🏷️ Semana de Black Friday', efecto: 'chispas', adorno: 'etiqueta',
      a: '#facc15', c: '#ffffff', p: '#f59e0b', i: '#ef4444', bg: '#050505',
      /* viernes siguiente al 4.º jueves de noviembre */
      rango: y => { const d = mas(nDia(y, 11, 4, 4), 1); return [mas(d, -4), mas(d, 3)]; } }
  ];
  const POR_ID = new Map(LISTA.map(t => [t.id, t]));

  const hoy = (ms = Date.now()) => iso(new Date(ms - 5 * 36e5));
  const esFecha = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')) && mas(s, 0) === s;
  const esColor = s => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
  const esObj = x => !!x && typeof x === 'object' && !Array.isArray(x);

  /* Lee el texto guardado. Todo se valida: lo que no encaje se ignora. */
  function leer(valor) {
    const out = { ahora: null, prog: {}, edit: {} };
    let x = null;
    try { x = JSON.parse(valor); } catch { return out; }
    if (!esObj(x)) return out;
    const n = x.ahora;
    if (esObj(n) && (n.id === 'original' || POR_ID.has(n.id)) && (n.hasta === null || Number.isFinite(n.hasta))) {
      out.ahora = { id: n.id, hasta: n.hasta };
    }
    for (const { id } of LISTA) {
      const p = esObj(x.prog) ? x.prog[id] : null, e = esObj(x.edit) ? x.edit[id] : null;
      if (esObj(p)) {
        if (p.modo === 'auto') out.prog[id] = { modo: 'auto' };
        else if (p.modo === 'fechas' && esFecha(p.desde) && esFecha(p.hasta) && p.desde <= p.hasta) {
          out.prog[id] = { modo: 'fechas', desde: p.desde, hasta: p.hasta };
        }
      }
      if (esObj(e)) {
        const r = {};
        for (const k of ['a', 'c', 'p']) if (esColor(e[k])) r[k] = e[k];
        if (typeof e.saludo === 'string') r.saludo = e.saludo.slice(0, 80);
        for (const k of ['efecto', 'adorno']) if (e[k] === false) r[k] = false;
        if (Object.keys(r).length) out.edit[id] = r;
      }
    }
    return out;
  }

  /* Tema con los cambios del admin aplicados */
  const tema = (cfg, id) => POR_ID.has(id) ? { ...POR_ID.get(id), ...(cfg.edit[id] || {}) } : null;

  /* Rango predeterminado que está activo hoy o, si no, el próximo */
  function rangoAuto(id, ms) {
    const t = POR_ID.get(id), d = hoy(ms), y = +d.slice(0, 4);
    for (const k of [y - 1, y, y + 1]) { const r = t.rango(k); if (r[1] >= d) return r; }
    return t.rango(y + 1);
  }
  const rango = (cfg, id, ms) => {
    const p = cfg.prog[id];
    if (!p) return null;
    return p.modo === 'auto' ? rangoAuto(id, ms) : [p.desde, p.hasta];
  };

  /* → { id, via: 'ahora' | 'fecha' | null, hasta } ; id null = diseño original */
  function activo(cfg, ms = Date.now()) {
    const n = cfg.ahora;
    if (n && (n.hasta === null || ms < n.hasta)) return { id: n.id === 'original' ? null : n.id, via: 'ahora', hasta: n.hasta };
    const d = hoy(ms);
    let mejor = null;
    for (const { id } of LISTA) {
      const r = rango(cfg, id, ms);
      if (r && r[0] <= d && d <= r[1] && (!mejor || r[0] > mejor.desde)) mejor = { id, desde: r[0], hasta: r[1] };
    }
    return mejor ? { id: mejor.id, via: 'fecha', hasta: mejor.hasta } : { id: null, via: null, hasta: null };
  }

  /* ── colores ── */
  const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mezcla = (x, y, k) => '#' + rgb(x).map((v, i) => Math.round(v + (rgb(y)[i] - v) * k).toString(16).padStart(2, '0')).join('');
  const lum = hex => {
    const [r, g, b] = rgb(hex).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const contraste = (x, y) => { const a = lum(x), b = lum(y); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
  /* Texto de los botones: blanco si se lee bien sobre los dos colores; si no, oscuro */
  const textoBoton = t => {
    const peor = c => Math.min(contraste(c, t.a), contraste(c, t.p));
    return peor('#ffffff') >= 3 || peor('#ffffff') >= peor('#140f0a') ? '#ffffff' : '#140f0a';
  };

  /* Variables CSS del tema (site.css, sección 01) */
  function variables(t) {
    const m = (x, k) => mezcla(t.bg, x, k), r = x => rgb(x).join(', ');
    return {
      '--violet': t.a, '--cyan': t.c, '--pink': t.p, '--indigo': t.i, '--bg': t.bg,
      '--bg-2': m(t.a, .035), '--surface': m(t.a, .075), '--surface-2': m(t.a, .13),
      '--violet-rgb': r(t.a), '--cyan-rgb': r(t.c), '--pink-rgb': r(t.p), '--bg-rgb': r(t.bg),
      '--nav-rgb': r(m(t.a, .03)), '--surface-rgb': r(m(t.a, .075)), '--tile-rgb': r(m(t.a, .05)),
      '--violet-soft': mezcla(t.a, '#ffffff', .5), '--cyan-soft': mezcla(t.c, '#ffffff', .5),
      '--phone-1': m(t.a, .09), '--phone-2': m(t.a, .03),
      '--btn-h1': mezcla(t.a, '#ffffff', .14), '--btn-h2': mezcla(t.p, '#ffffff', .14),
      '--on-btn': textoBoton(t), '--muted': mezcla('#9aa3b2', t.a, .14)
    };
  }

  const api = { LISTA, leer, tema, activo, rango, rangoAuto, variables, hoy, esFecha, esColor, mas };
  if (typeof module === 'object' && module.exports) module.exports = api; else window.Temas = Object.freeze(api);
})();
