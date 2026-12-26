/* temas-arte.js — escenas ilustradas de los temas de temporada (SVG, sin imágenes).
   Cada tema tiene su PROPIA escena (ESCENAS, más abajo): lo que rodea la portada,
   lo que cruza el cielo, el detalle de las tarjetas y el paisaje antes del pie.
   La composición de la página para cada tema está en site.css, sección 18.8.
   Lo usan temas-web.js y las miniaturas del admin. Los colores llegan validados
   (#rrggbb) desde temas.js. Sin atributos style= (la CSP no los permite). */
(() => {
  'use strict';
  let n = 0;
  const id = () => 'ta' + (++n);
  const rgb = h => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
  /* k > 0 aclara, k < 0 oscurece */
  const tono = (h, k) => '#' + rgb(h).map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0')).join('');
  const azar = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };   /* repetible */
  const F = v => v.toFixed(1);
  const radial = (i, c, cx = .35, cy = .28) => `<radialGradient id="${i}" cx="${cx}" cy="${cy}" r=".85"><stop offset="0" stop-color="${tono(c, .75)}"/><stop offset=".3" stop-color="${tono(c, .15)}"/><stop offset=".72" stop-color="${tono(c, -.28)}"/><stop offset="1" stop-color="${tono(c, -.62)}"/></radialGradient>`;
  const lineal = (i, c, k = .28) => `<linearGradient id="${i}"><stop offset="0" stop-color="${tono(c, k)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${tono(c, -.42)}"/></linearGradient>`;
  const ORO = '#e2b84e', HOJA = '#2f7a4a';
  const nodo = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };
  const TAPA = `<circle cx="30" cy="4" r="3" fill="none" stroke="${ORO}" stroke-width="1.6"/><rect x="24" y="7" width="12" height="7" rx="1.5" fill="${ORO}"/><rect x="26" y="7" width="3" height="7" fill="#fff3c9"/>`;
  const PCORAZON = 'M30 68C4 47 2 31 8 22c6-8 17-7 22 3 5-10 16-11 22-3 6 9 4 25-22 46z';

  /* ── adornos que cuelgan: caja 60×72, desde el punto (30,0) ── */
  const COLG = {
    esfera(c) { const g = id(); return `<defs>${radial(g, c)}</defs>${TAPA}<circle cx="30" cy="40" r="27" fill="url(#${g})"/><ellipse cx="20" cy="28" rx="7" ry="4" transform="rotate(-38 20 28)" fill="#fff" opacity=".7"/>`; },
    rayada(c) {
      const g = id(), r = [25, 18, 10, 2].map(x => `<ellipse cx="30" cy="40" rx="${x}" ry="26.500"/>`).join('');
      return `<defs>${radial(g, c)}</defs>${TAPA}<circle cx="30" cy="40" r="27" fill="url(#${g})"/><g transform="rotate(30 30 40)" fill="none" stroke="${tono(c, .7)}" stroke-opacity=".6" stroke-width="1.300">${r}</g><ellipse cx="20" cy="28" rx="6" ry="3.500" transform="rotate(-38 20 28)" fill="#fff" opacity=".6"/>`;
    },
    nevada(c) {
      const g = id(); let b = '';
      for (let i = 0; i < 6; i++) b += `<path transform="rotate(${i * 60} 30 40)" d="M30 40V24M30 30l-4-4M30 30l4-4"/>`;
      return `<defs>${radial(g, c)}</defs>${TAPA}<circle cx="30" cy="40" r="27" fill="url(#${g})"/><g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9">${b}</g>`;
    },
    campana(c) { const g = id(); return `<defs>${lineal(g, c, .5)}</defs><circle cx="30" cy="5" r="4" fill="none" stroke="${tono(c, -.2)}" stroke-width="2"/><circle cx="30" cy="62" r="6" fill="${tono(c, -.45)}"/><path d="M30 8c15 0 17 14 18 27 .600 9 4 14 9 19 1 3-1 5-4 5H7c-3 0-5-2-4-5 5-5 8.400-10 9-19 1-13 3-27 18-27z" fill="url(#${g})"/><path d="M5 52h50" stroke="${tono(c, .6)}" stroke-width="2"/><path d="M19 20c-3 6-3 14-4 22" stroke="#fff" stroke-width="3.500" stroke-linecap="round" fill="none" opacity=".55"/>`; },
    estrella(c) {
      let s = ''; const p = i => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 12.5 : 29; return `${F(30 + Math.cos(a) * r)} ${F(38 + Math.sin(a) * r)}`; };
      for (let i = 0; i < 10; i++) s += `<path d="M30 38L${p(i)}L${p(i + 1)}z" fill="${tono(c, i % 2 ? -.34 : .32 - i * .03)}"/>`;
      return `<circle cx="30" cy="5" r="3" fill="none" stroke="${ORO}" stroke-width="1.600"/>${s}`;
    },
    corazon(c) { const g = id(); return `<defs>${radial(g, c)}</defs><circle cx="30" cy="20" r="3" fill="none" stroke="${ORO}" stroke-width="1.600"/><path d="${PCORAZON}" fill="url(#${g})"/><path d="M13 27c2-5 6-7 10-5" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".7"/>`; },
    flor(c) { return flor(30, 38, 27, c); },
    arana() { return `<g stroke="#8d7bb5" stroke-width="2.600" fill="none" stroke-linecap="round"><path d="M22 32C12 24 8 26 3 34M21 37C10 34 6 38 2 47M22 42C13 44 10 50 8 59M25 46c-5 5-6 10-5 18M38 32c10-8 14-6 19 2M39 37c11-3 15 1 19 10M38 42c9 2 12 8 14 17M35 46c5 5 6 10 5 18"/></g><circle cx="30" cy="42" r="12" fill="#3b2a5c"/><circle cx="30" cy="42" r="12" fill="none" stroke="#8d7bb5"/><circle cx="30" cy="27" r="8" fill="#4d3a75"/><circle cx="27" cy="27" r="2.200" fill="#ffd34d"/><circle cx="33" cy="27" r="2.200" fill="#ffd34d"/>`; }
  };

  /* ── piezas (origen abajo en el centro, salvo flor y rosa) ── */
  function flor(x, y, r, c, centro = '#ffd76a') {
    const g = id(); let s = '';
    for (const [k, e] of [[0, 1], [30, .72]]) for (let i = 0; i < 6; i++) s += `<ellipse cx="${x}" cy="${F(y - r * .56 * e)}" rx="${F(r * .3 * e)}" ry="${F(r * .46 * e)}" transform="rotate(${k + i * 60} ${x} ${y})" fill="${e < 1 ? tono(c, .3) : `url(#${g})`}"/>`;
    return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tono(c, .35)}"/><stop offset="1" stop-color="${tono(c, -.38)}"/></linearGradient></defs>${s}<circle cx="${x}" cy="${y}" r="${F(r * .2)}" fill="${centro}"/><circle cx="${F(x - r * .05)}" cy="${F(y - r * .06)}" r="${F(r * .08)}" fill="#fff" opacity=".7"/>`;
  }
  const mono = (y, e, c) => `<g transform="translate(0 ${y}) scale(${e})"><path d="M-3 0c-6 9-10 14-14 24l6-3 3 5C-4 17 0 8 1 0zM3 0c6 9 10 14 14 24l-6-3-3 5C4 17 0 8-1 0z" fill="${tono(c, -.35)}"/><path d="M0 0C-8-16-27-19-28-8-29 3-10 4 0 0z" fill="${c}"/><path d="M0 0C8-16 27-19 28-8 29 3 10 4 0 0z" fill="${tono(c, -.12)}"/><path d="M-4-2c-6-6-15-9-19-5M4-2c6-6 15-9 19-5" stroke="${tono(c, .55)}" stroke-width="1.800" fill="none"/><rect x="-5" y="-6" width="10" height="10" rx="3" fill="${tono(c, .2)}"/></g>`;
  function regalo(w, c, cinta, patron) {
    const g = id(), t = id(), h = w * (patron % 2 ? 1.12 : .84), a = w / 2; let p = '';
    if (patron === 1) for (let x = -a + 8; x < a - 3; x += 13) for (let y = 0; y * 13 < h - 24; y++) p += `<circle cx="${F(x + (y % 2) * 6)}" cy="${F(-h + 24 + y * 13)}" r="1.900"/>`;
    if (patron === 2) for (let x = -a + 6; x < a; x += 11) p += `<rect x="${F(x)}" y="${F(-h + 14)}" width="3" height="${F(h - 14)}"/>`;
    return `<defs>${lineal(g, c)}${lineal(t, tono(c, .12))}</defs><ellipse cy="1" rx="${F(a * 1.1)}" ry="4" fill="#000" opacity=".4"/><rect x="${-a}" y="${F(-h)}" width="${w}" height="${F(h)}" rx="2" fill="url(#${g})"/><g fill="${tono(c, .6)}" opacity=".5">${p}</g><rect x="${F(-w * .08)}" y="${F(-h)}" width="${F(w * .16)}" height="${F(h)}" fill="${cinta}"/><rect x="${F(-a - 4)}" y="${F(-h - 2)}" width="${w + 8}" height="15" rx="2.500" fill="url(#${t})"/><rect x="${F(-w * .08)}" y="${F(-h - 2)}" width="${F(w * .16)}" height="15" fill="${tono(cinta, .2)}"/><rect x="${-a}" y="${F(-h + 13)}" width="${w}" height="4" fill="#000" opacity=".25"/>${mono(F(-h - 2), F(w / 62), cinta)}`;
  }
  function calabaza(w, c) {
    const g = id(), l = id(), r = w / 2, e = w / 80;
    return `<defs>${radial(g, c, .4, .2)}<radialGradient id="${l}"><stop offset="0" stop-color="#fff7b0"/><stop offset="1" stop-color="#ffb21f"/></radialGradient></defs><ellipse cy="0" rx="${F(r)}" ry="4" fill="#000" opacity=".4"/><g transform="scale(${F(e * 10)}) scale(.1)"><path d="M-4-60c0-9-4-13-10-16l9-5c6 5 9 12 9 21z" fill="#4c7a34"/><ellipse cx="-22" cy="-31" rx="18" ry="29" fill="url(#${g})"/><ellipse cx="22" cy="-31" rx="18" ry="29" fill="url(#${g})"/><ellipse cy="-31" rx="19" ry="32" fill="url(#${g})"/><g fill="url(#${l})"><path d="M-25-34l9-13 8 13zM8-34l8-13 9 13zM-4-26l4-7 4 7zM-27-22l9 3 5-3 6 4 7-4 7 4 6-4 5 3 9-3C24-4-24-4-27-22z"/></g></g>`;
  }
  function fantasma(w) { const g = id(); return `<defs>${lineal(g, '#e6e4f7', .8)}</defs><g transform="scale(${F(w / 6)}) scale(.1)"><path d="M-28 0c-2-20-4-78 28-78S30-20 28 0c-5-8-10-8-14 0-4-8-10-8-14 0-4-8-10-8-14 0-4-8-9-8-14 0z" fill="url(#${g})"/><ellipse cx="-9" cy="-50" rx="4.500" ry="7" fill="#1a1330"/><ellipse cx="10" cy="-50" rx="4.500" ry="7" fill="#1a1330"/><ellipse cy="-33" rx="5" ry="7" fill="#1a1330"/></g>`; }
  const PIEZA = {
    pino(h, c) {
      const g = id(); let s = '';
      for (let i = 0; i < 4; i++) { const y = -h * (.16 + i * .2), a = h * (.36 - i * .075); s += `<path d="M0 ${F(y - h * .34)}L${F(a)} ${F(y)}Q${F(a * .5)} ${F(y + 7)} 0 ${F(y + 2)}Q${F(-a * .5)} ${F(y + 7)} ${F(-a)} ${F(y)}z" fill="url(#${g})"/><path d="M${F(-a)} ${F(y)}Q${F(-a * .5)} ${F(y + 7)} 0 ${F(y + 2)}Q${F(a * .5)} ${F(y + 7)} ${F(a)} ${F(y)}L${F(a * .8)} ${F(y - 7)}Q0 ${F(y - 1)} ${F(-a * .8)} ${F(y - 7)}z" fill="#fff" opacity=".85"/>`; }
      return `<defs>${lineal(g, c, .15)}</defs><rect x="-5" y="${F(-h * .17)}" width="10" height="${F(h * .17)}" fill="#5b3d22"/>${s}<g transform="translate(-13 ${F(-h - 14)}) scale(.43)">${COLG.estrella(ORO)}</g>`;
    },
    lapida(h) { const g = id(); return `<defs>${lineal(g, '#6b6884')}</defs><path d="M${F(-h * .34)} 0V${F(-h * .62)}a${F(h * .34)} ${F(h * .34)} 0 0 1 ${F(h * .68)} 0V0z" fill="url(#${g})"/><path d="M0 ${F(-h * .78)}v${F(h * .34)}M${F(-h * .11)} ${F(-h * .66)}h${F(h * .22)}" stroke="#2d2a40" stroke-width="5" stroke-linecap="round"/><path d="M${F(-h * .42)} 0q6-14 9 0 5-18 9 0zM${F(h * .2)} 0q5-16 9 0 6-12 9 0z" fill="#4c7a34"/>`; },
    tulipan(h, c) { const g = id(), y = -h * .66, r = h * .17; return `<defs>${lineal(g, c, .35)}</defs><path d="M0 0V${F(y)}" stroke="${HOJA}" stroke-width="4"/><path d="M0 0Q${F(h * .24)} ${F(-h * .2)} ${F(h * .2)} ${F(-h * .55)}Q${F(h * .02)} ${F(-h * .35)} 0 0zM0 0Q${F(-h * .22)} ${F(-h * .15)} ${F(-h * .2)} ${F(-h * .42)}Q${F(-h * .02)} ${F(-h * .28)} 0 0z" fill="${tono(HOJA, .12)}"/><path d="M${F(-r)} ${F(y - r * 1.7)}Q${F(-r * 1.5)} ${F(y + r * .3)} 0 ${F(y + r * .3)}Q${F(r * 1.5)} ${F(y + r * .3)} ${F(r)} ${F(y - r * 1.7)}L${F(r * .45)} ${F(y - r * .9)}L0 ${F(y - r * 2)}L${F(-r * .45)} ${F(y - r * .9)}z" fill="url(#${g})"/>`; },
    botella(h) { const g = id(); return `<defs>${lineal(g, '#1f6b46', .35)}</defs><ellipse rx="${F(h * .15)}" ry="4" fill="#000" opacity=".4"/><path d="M${F(-h * .14)} 0V${F(-h * .5)}Q${F(-h * .14)} ${F(-h * .64)} ${F(-h * .05)} ${F(-h * .72)}V${F(-h * .95)}H${F(h * .05)}V${F(-h * .72)}Q${F(h * .14)} ${F(-h * .64)} ${F(h * .14)} ${F(-h * .5)}V0z" fill="url(#${g})"/><path d="M${F(-h * .06)} ${F(-h * .7)}V${F(-h)}H${F(h * .06)}V${F(-h * .7)}z" fill="${ORO}"/><rect x="${F(-h * .14)}" y="${F(-h * .42)}" width="${F(h * .28)}" height="${F(h * .22)}" fill="#fff3d2"/><path d="M${F(-h * .08)} ${F(-h * .31)}h${F(h * .16)}" stroke="${ORO}" stroke-width="4"/>`; },
    copa(h) { const g = id(); return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6cf"/><stop offset="1" stop-color="#e0a92f"/></linearGradient></defs><path d="M0 0V${F(-h * .5)}M${F(-h * .16)} 0H${F(h * .16)}" stroke="#dfe7f5" stroke-width="3.500" stroke-linecap="round"/><path d="M${F(-h * .12)} ${F(-h * .88)}Q${F(-h * .13)} ${F(-h * .5)} 0 ${F(-h * .48)}Q${F(h * .13)} ${F(-h * .5)} ${F(h * .12)} ${F(-h * .88)}z" fill="url(#${g})"/><path d="M${F(-h * .12)} ${F(-h)}Q${F(-h * .15)} ${F(-h * .5)} 0 ${F(-h * .47)}Q${F(h * .15)} ${F(-h * .5)} ${F(h * .12)} ${F(-h)}" fill="#fff" fill-opacity=".14" stroke="#e8eefb" stroke-width="1.800"/><g fill="#fff"><circle cx="-3" cy="${F(-h * .62)}" r="1.800"/><circle cx="4" cy="${F(-h * .72)}" r="1.500"/><circle cx="-2" cy="${F(-h * .8)}" r="1.300"/></g>`; },
    palma(h) { let s = ''; for (const a of [-80, -50, -18, 18, 50, 80]) s += `<path transform="translate(0 ${F(-h * .84)}) rotate(${a})" d="M0 0Q-9-26 0-46 9-26 0 0z" fill="${tono(HOJA, a % 4 ? .1 : -.15)}"/>`; return `<path d="M-4 0Q-1 ${F(-h * .4)}-2 ${F(-h * .84)}H2Q3 ${F(-h * .4)} 5 0z" fill="#b9a88c"/>${s}`; }
  };
  const VUELTIAO = '<path d="M-32 0q0-9 14-11 1-20 18-20t18 20q14 2 14 11-14 8-32 8T-32 0z" fill="#f2e3bd"/><path d="M-18-11q18 7 36 0l-1-7q-17 7-34 0zM-29-4q29 13 58 0M-15-24q15 5 30 0" fill="#22180f" stroke="#22180f" stroke-width="2.200"/><path d="M-30 1q30 12 60 0" stroke="#22180f" stroke-width="2.500" stroke-dasharray="4 3" fill="none"/>';
  function ramas(t, verdes, frutos) {
    const r = azar(5), capas = ['', '', '']; let bolas = '';
    for (let capa = 0; capa < 3; capa++) for (let d = 0; d < 330; d += 9) {
      const L = 46 * (1.1 - .72 * d / 330) * (.8 + r() * .4), a = .15 + r() * 1.1, py = r() * 7 - 2;
      for (let k = 0; k < L; k += 2.6) for (const s of [-1, 1]) {
        const l = L * (.42 - .24 * k / L), b = a + s * (.6 + r() * .25), x = d + Math.cos(a) * k, y = py + Math.sin(a) * k;
        capas[capa] += `M${F(x)} ${F(y)}l${F(Math.cos(b) * l)} ${F(Math.sin(b) * l)}`;
      }
    }
    for (const d of [18, 74, 128, 186, 246]) for (const [x, y] of [[-6, 8], [6, 7], [0, 16]]) { const g = id(); bolas += `<defs>${radial(g, frutos)}</defs><circle cx="${d + x}" cy="${y}" r="5.500" fill="url(#${g})"/>`; }
    return capas.map((p, i) => `<path d="${p}" stroke="${verdes[i]}" stroke-width="1.700" stroke-linecap="round" fill="none"/>`).join('') + bolas;
  }
  function telarana() {
    let s = ''; const R = [0, 18, 38, 58, 76, 90].map(g => g * Math.PI / 180), P = (a, d) => `${F(Math.cos(a) * d * 1.9)} ${F(Math.sin(a) * d)}`;
    for (const a of R) s += `M0 0L${P(a, 122)}`;
    for (const d of [24, 46, 70, 96, 118]) { s += `M${P(R[0], d)}`; for (let i = 1; i < R.length; i++) s += `Q${P((R[i] + R[i - 1]) / 2, d * .84)} ${P(R[i], d)}`; }
    return `<path d="${s}" stroke="#d8cff0" stroke-opacity=".6" stroke-width="1.500" fill="none"/>`;
  }

  const en = (x, y, k, m, giro = 0) => `<g transform="translate(${F(x)} ${F(y)}) rotate(${giro}) scale(${k})">${m}</g>`;
  const anima = (cl, m, d = 0) => `<g class="${cl} d${d}">${m}</g>`;
  function rosa(x, y, r, c) {
    const p = (k, d, t) => { let q = ''; for (let i = 0; i < 5; i++) { const a = i * 1.257 + d; q += `<circle cx="${F(x + Math.cos(a) * r * k)}" cy="${F(y + Math.sin(a) * r * k)}" r="${F(r * .5)}" fill="${tono(c, t + (i % 2) * .1)}"/>`; } return q; };
    return `${p(.55, 0, -.42)}${p(.36, .6, -.2)}<circle cx="${x}" cy="${y}" r="${F(r * .52)}" fill="${tono(c, .08)}"/><path d="M${F(x - r * .36)} ${F(y + r * .04)}a${F(r * .36)} ${F(r * .36)} 0 1 1 ${F(r * .6)} ${F(r * .2)}a${F(r * .24)} ${F(r * .24)} 0 1 1-${F(r * .34)}-${F(r * .3)}a${F(r * .12)} ${F(r * .12)} 0 1 1 ${F(r * .12)} ${F(r * .16)}" fill="none" stroke="${tono(c, -.5)}" stroke-width="${F(r * .09)}" stroke-linecap="round"/>`;
  }
  const tallo = (h, m, giro = 0) => `<g transform="rotate(${giro})"><path d="M0 0Q${F(h * .08)} ${F(-h * .5)} 0 ${-h}" stroke="${HOJA}" stroke-width="5" fill="none"/><path d="M1 ${F(-h * .25)}q30-8 38-40-32 4-38 40zM1 ${F(-h * .5)}q-28-10-34-38 28 6 34 38z" fill="${tono(HOJA, .1)}"/><g transform="translate(0 ${-h})">${m}</g></g>`;
  const corazon = (c, k = 1) => `<g transform="scale(${k}) translate(-30 -40)">${COLG.corazon(c).replace(/<circle.*?\/>/, '')}</g>`;
  const mariposa = c => `<g class="aletea"><path d="M0 0C-8-26-38-34-40-14-41 2-18 6 0 2-20 6-28 22-18 28-8 32-2 16 0 4z" fill="${c}"/><path d="M0 0C8-26 38-34 40-14 41 2 18 6 0 2 20 6 28 22 18 28 8 32 2 16 0 4z" fill="${tono(c, -.15)}"/><g fill="#fff" opacity=".6"><circle cx="-28" cy="-14" r="5"/><circle cx="28" cy="-14" r="5"/><circle cx="-14" cy="19" r="3"/><circle cx="14" cy="19" r="3"/></g></g><path d="M0-10V18M0-10q-4-10-10-12M0-10q4-10 10-12" stroke="#1d1430" stroke-width="3.500" stroke-linecap="round" fill="none"/>`;
  function casa(w, h, muro, techo, nieve) {
    const v = (x, y) => `<rect x="${F(x)}" y="${F(y)}" width="${F(w * .2)}" height="${F(w * .22)}" rx="2" fill="#ffd978"/><path d="M${F(x + w * .1)} ${F(y)}v${F(w * .22)}M${F(x)} ${F(y + w * .11)}h${F(w * .2)}" stroke="${tono(muro, -.5)}" stroke-width="2.500"/>`;
    return `<rect x="${F(w * .22)}" y="${F(-h - w * .5)}" width="${F(w * .14)}" height="${F(w * .4)}" fill="${tono(muro, -.4)}"/><rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="${muro}"/><rect x="${F(w * .2)}" y="${-h}" width="${F(w * .3)}" height="${h}" fill="#000" opacity=".16"/><path d="M${F(-w * .62)} ${-h + 4}L0 ${F(-h - w * .5)} ${F(w * .62)} ${-h + 4}z" fill="${nieve ? '#f4f7ff' : techo}"/>${nieve ? `<path d="M${F(-w * .62)} ${-h + 4}q${F(w * .1)} 14 ${F(w * .2)} 0t${F(w * .21)} 0 ${F(w * .21)} 0 ${F(w * .21)} 0 ${F(w * .21)} 0 ${F(w * .2)} 0" fill="#f4f7ff"/>` : ''}${v(-w * .38, -h * .78)}${v(w * .16, -h * .78)}<path d="M${F(-w * .12)} 0V${F(-h * .42)}q${F(w * .12)} ${F(-w * .14)} ${F(w * .24)} 0V0z" fill="${techo}"/><circle cx="${F(w * .07)}" cy="${F(-h * .2)}" r="2.500" fill="${ORO}"/>`;
  }
  const loma = (y, amp, c, ancho = 1800, alto = 260) => { let d = `M0 ${alto}V${y}`; for (let x = 0; x < ancho; x += 300) d += `q75 ${-amp} 150 0t150 0`; return `<path d="${d}V${alto}z" fill="${c}"/>`; };
  const varios = (lista, y0 = 0) => lista.map(([x, y, k, m, g]) => en(x, y + y0, k, m, g)).join('');

  /* ── personajes ── */
  const reno = `<g fill="#b98252" stroke="#b98252"><ellipse cx="0" cy="-34" rx="25" ry="12"/><path d="M16-38l16-24 9 4-13 28z"/><ellipse cx="43" cy="-62" rx="12" ry="7" transform="rotate(14 43 -62)"/><path d="M-17-28l-14 22M-13-26l0 24M15-28l16 18M12-26l4 24" stroke-width="5" stroke-linecap="round"/></g><path d="M36-66q-10-12-6-26M32-80l-10-6M39-67q2-14 10-22M44-80l10-2" stroke="#ecd6b4" stroke-width="3.500" fill="none" stroke-linecap="round"/><circle cx="55" cy="-59" r="4" fill="#ff4d4d"/><circle cx="42" cy="-65" r="1.800" fill="#1b1020"/><path d="M12-46l12 18" stroke="#d8283d" stroke-width="5"/>`;
  const trineo = `<svg viewBox="0 0 470 150" focusable="false"><path d="M120 78Q260 48 430 76" stroke="${ORO}" stroke-width="2" fill="none"/>${en(250, 130, .9, reno)}${en(330, 122, .9, reno)}${en(410, 130, .9, reno)}<path d="M14 62q6 46 40 48h66q26-2 24-38l-20 8q-6 14-28 12-26-2-30-34z" fill="#c8213a"/><path d="M14 62q6 46 40 48h66" stroke="${ORO}" stroke-width="5" fill="none"/><path d="M34 112v14M110 112v14M10 128h120q22 0 24-18" stroke="${ORO}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M22 70q-8-44 26-44 26 2 20 50z" fill="#8a5a34"/><path d="M34 28l16 6" stroke="#5b3a20" stroke-width="5"/><path d="M74 90q-6-46 20-48 24 2 22 48z" fill="#e23349"/><circle cx="96" cy="34" r="13" fill="#ffd9bd"/><path d="M83 36q2 24 15 24t13-24q-14 8-28 0z" fill="#fff"/><path d="M82 28q4-22 24-18-14 2 6 18z" fill="#e23349"/><rect x="80" y="25" width="32" height="7" rx="3.500" fill="#fff"/><path d="M104 64l26 4" stroke="#e23349" stroke-width="10" stroke-linecap="round"/><circle cx="132" cy="69" r="6" fill="#fff"/></svg>`;
  const nieveHombre = t => { const g = id(); return `<defs><radialGradient id="${g}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#e3e9fa"/><stop offset="1" stop-color="#97a4cf"/></radialGradient></defs><path d="M-60-120l-46-34M-90-142l-6-18M60-120l44-40M88-146l16-4" stroke="#6b4a2c" stroke-width="7" stroke-linecap="round"/><circle cy="-58" r="66" fill="url(#${g})"/><circle cy="-142" r="47" fill="url(#${g})"/><circle cy="-212" r="35" fill="url(#${g})"/><g fill="#1c1a2b"><circle cx="-12" cy="-220" r="4.500"/><circle cx="12" cy="-220" r="4.500"/><circle cy="-150" r="5"/><circle cy="-128" r="5"/><circle cy="-72" r="5"/><rect x="-38" y="-248" width="76" height="9" rx="4"/><rect x="-24" y="-290" width="48" height="46" rx="4"/></g><rect x="-24" y="-260" width="48" height="10" fill="${t.a}"/><path d="M0-212l38 8-38 5z" fill="#ff8a34"/><path d="M-15-200q15 14 30 0" stroke="#1c1a2b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-36-184q36 22 72 0l3 15q-39 22-78 0z" fill="${t.a}"/><path d="M14-168l26-2 8 58-24 4z" fill="${tono(t.a, -.18)}"/>`; };
  const pinoGrande = t => { let l = ''; const r = azar(3), c = [t.a, t.c, '#5cc8ff', '#ffffff']; for (let i = 0; i < 26; i++) { const y = r(), a = (y * 108 + 8) * (r() * 1.7 - .85); l += `<circle class="titila d${i % 4}" cx="${F(a)}" cy="${F(-330 + y * 270)}" r="6" fill="${c[i % 4]}"/>`; } return `<ellipse cy="2" rx="120" ry="14" fill="#000" opacity=".3"/>${PIEZA.pino(370, '#1f7a4a')}${l}`; };
  const letra = (x, y, tam, txt, c, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="'Arial Black',Arial,sans-serif" font-weight="900" font-size="${tam}" fill="${c}" ${extra}>${txt}</text>`;
  function cifra(n, c) { const g = id(); return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tono(c, .75)}"/><stop offset=".35" stop-color="${c}"/><stop offset=".55" stop-color="${tono(c, .55)}"/><stop offset="1" stop-color="${tono(c, -.5)}"/></linearGradient></defs><path d="M0 8q16 70-4 150t6 160" stroke="#e8e2d0" stroke-opacity=".5" stroke-width="2" fill="none"/>${letra(0, 0, 200, n, `url(#${g})`, `stroke="${tono(c, -.45)}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"`)}`; }
  function ciudad(t) {
    const r = azar(21); let m = '';
    for (const [capa, col, base] of [[0, '#1a1c3a', 150], [1, '#0e1024', 90]]) for (let x = -10; x < 1800;) {
      const w = 46 + r() * 62, h = base + r() * (capa ? 100 : 130), y = 330 - h; let v = '';
      for (let a = x + 9; a < x + w - 10; a += 14) for (let b = y + 14; b < 320; b += 19) if (r() < .42) v += `<rect x="${F(a)}" y="${F(b)}" width="6" height="9"/>`;
      m += `<path d="M${F(x)} 330V${F(y)}h${F(w * .3)}${r() < .3 ? `v-16h${F(w * .15)}v-34h3v34h${F(w * .15)}v16` : `h${F(w * .3 + 3)}`}h${F(w * .4)}V330z" fill="${col}"/><g fill="${capa ? t.c : t.a}" opacity="${capa ? .85 : .4}">${v}</g>`; x += w + 4;
    }
    return m;
  }
  const globoAire = (c, d) => { const g = id(); return `<defs>${radial(g, c, .35, .25)}</defs><path d="M-46-118L-20-34M46-118L20-34M0-104V-34" stroke="#d9c7a0" stroke-width="2.500"/><g transform="translate(-105 -330) scale(3.500)"><path d="${PCORAZON}" fill="url(#${g})"/><path d="M30 68C16 47 13 33 17 20c3-5 9-3 13 5 4-8 10-10 13-5 4 13 1 27-13 48z" fill="${d}" opacity=".45"/></g><path d="M-25-34h50l-6 34h-38z" fill="#a8703d"/><path d="M-27-37h54v9h-54z" fill="#7d4d25"/><path d="M-22-18h44M-10-28l3 28M10-28l-3 28" stroke="#7d4d25" stroke-width="2.500"/>`; };
  const carta = t => `<rect x="-90" y="-120" width="180" height="120" rx="8" fill="#f3dfd6"/><path d="M-90-116L0-196 90-116z" fill="#dcbfb3"/><rect x="-74" y="-186" width="148" height="140" rx="4" fill="#fffaf6"/><path d="M-50-156h100M-50-138h84M-50-120h92" stroke="#d8b8bd" stroke-width="5" stroke-linecap="round"/><path d="M-90-116L0-50 90-116V-8q0 8-8 8H-82q-8 0-8-8z" fill="#fff1ea"/><path d="M-90-2L-14-62M90-2L14-62" stroke="#e2c4b8" stroke-width="3"/><g transform="translate(0 -46)">${corazon(t.a, .62)}</g>`;
  const flecha = t => `<svg viewBox="0 0 320 70" focusable="false"><path d="M30 35H286" stroke="${ORO}" stroke-width="6" stroke-linecap="round"/><path d="M282 14l34 21-34 21 8-21z" fill="${t.a}"/><path d="M8 14l28 21L8 56h30l22-21-22-21zM40 14l28 21-28 21h22l20-21-20-21z" fill="${t.c}"/><g transform="translate(160 36)">${corazon(t.p, .9)}</g></svg>`;
  const bustos = [
    (p, h) => `<circle cy="-128" r="62" fill="${h}"/><circle cx="-46" cy="-104" r="34" fill="${h}"/><circle cx="46" cy="-104" r="34" fill="${h}"/>`,
    (p, h) => `<path d="M-48-130q0-56 48-56t48 56l12 118H-60z" fill="${h}"/>`,
    (p, h) => `<circle cy="-190" r="25" fill="${h}"/><path d="M-46-112q-6-66 46-68 52 2 46 68z" fill="${h}"/>`,
    (p, h) => `<path d="M-52-86q-14-94 52-98 66 4 52 98-10 20-24 14H-28q-14 6-24-14z" fill="${h}"/>`,
    (p, h) => `<path d="M-47-116q-4-66 47-68 51 2 47 68z" fill="${h}"/><path d="M42-150q48 12 34 78-4 30-22 40 6-40-18-70z" fill="${h}"/>`];
  const mujer = (i, piel, pelo, ropa, f) => `${bustos[i](piel, pelo)}<path d="M-84 0q0-56 62-62h44q62 6 62 62z" fill="${ropa}"/><path d="M-18-84h36v24q-18 22-36 0z" fill="${tono(piel, -.18)}"/><ellipse cy="-118" rx="34" ry="42" fill="${piel}"/><path d="M-36-126q4-34 36-34t36 34q-22-4-36-20-12 18-36 20z" fill="${pelo}"/><path d="M-19-116q6 5 12 0M7-116q6 5 12 0" stroke="#3a2030" stroke-width="2.800" fill="none" stroke-linecap="round"/><path d="M-10-97q10 9 20 0" stroke="#b8395a" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#ff7d8e" opacity=".35"><circle cx="-21" cy="-104" r="7"/><circle cx="21" cy="-104" r="7"/></g>${flor(32, -152, 19, f)}`;
  const ramo = t => `${[[-70, -300, 40, t.a], [0, -340, 46, t.c], [72, -304, 42, t.p], [-36, -262, 38, t.p], [40, -258, 40, t.a], [-100, -246, 34, t.c], [104, -244, 34, t.c], [0, -290, 36, t.a]].map(([x, y, r, c], i) => `<path d="M0-90L${x} ${y}" stroke="${HOJA}" stroke-width="6"/>${i % 2 ? rosa(x, y, r, c) : flor(x, y, r * 1.15, c)}`).join('')}<path d="M-132-232L-34-60h68L132-232Q66-196 0-222-66-196-132-232z" fill="#f7e9dc"/><path d="M-132-232L-34-60h22L-52-214q-40 0-80-18zM132-232L34-60H12L52-214q40 0 80-18z" fill="#e6cdb9"/><path d="M-34-60h68L52 0H-52z" fill="#efdccb"/>${mono(-64, 1.7, t.p)}`;
  const taza = t => `<ellipse rx="96" ry="12" cy="-4" fill="#efe3dc"/><path d="M58-84q48-6 42 26T50-24" fill="none" stroke="#fff5ef" stroke-width="12"/><path d="M-66-104H66q2 92-44 98h-44q-46-6-44-98z" fill="#fff5ef"/><path d="M-66-104H66l-1 13H-65z" fill="${t.p}"/>${flor(0, -52, 27, t.a)}<path class="vapor" d="M-22-118q-14-18 0-36t0-36M20-118q-14-18 0-36t0-36" stroke="#fff" stroke-opacity=".35" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  const cascada = t => { const r = azar(17); let m = ''; for (let i = 0; i < 9; i++) { const x = 22 + i * 38, L = 390 - i * 38 - r() * 60, c = [t.a, t.c, t.p][i % 3]; let s = `<path d="M${x} 0V${F(L)}" stroke="${tono(HOJA, -.1)}" stroke-width="3"/>`; for (let y = 18; y < L; y += 21) { const k = 1 - y / L * .5; s += y % 3 ? `<path d="M${x} ${y}q18-14 28 2-16 10-28-2zM${x} ${y}q-18-14-28 2 16 10 28-2z" fill="${tono(HOJA, r() * .3)}"/>` : ''; s += flor(F(+x + (r() * 16 - 8)) * 1, y, 15 * k, tono(c, r() * .3)); } m += anima('mece', s, i % 4); } return m; };
  const trofeo = t => { const g = id(); return `<defs>${lineal(g, ORO, .6)}</defs><rect x="-76" y="-46" width="152" height="46" rx="6" fill="#33466f"/><rect x="-50" y="-37" width="100" height="27" rx="4" fill="${ORO}"/>${letra(0, -17, 20, 'PAPÁ', '#2a1d05')}<path d="M-14-110h28l12 64h-52z" fill="url(#${g})"/><path d="M-78-268q-66-8-58 46 8 48 78 56M78-268q66-8 58 46-8 48-78 56" fill="none" stroke="url(#${g})" stroke-width="15"/><path d="M-84-292H84q8 158-84 186-92-28-84-186z" fill="url(#${g})"/><rect x="-92" y="-302" width="184" height="17" rx="8" fill="${tono(ORO, .3)}"/>${letra(0, -186, 82, '1', '#7a5512')}<path d="M-58-270q-2 70 24 108" stroke="#fff" stroke-opacity=".6" stroke-width="10" fill="none" stroke-linecap="round"/>`; };
  const papa = t => `<path d="M-150-306q4-22 150-22t150 22q-10 26-150 26t-150-26z" fill="#26375f"/><path d="M-92-318q-6-112 46-116 46 18 92 0 52 4 46 116-92 26-184 0z" fill="#35508c"/><path d="M-93-344q93 26 186 0l-1 30q-92 24-184 0z" fill="${t.i}"/><g fill="rgba(143,211,255,.16)" stroke="#e8eefc" stroke-width="11"><circle cx="-60" cy="-216" r="42"/><circle cx="60" cy="-216" r="42"/></g><path d="M-18-222q18-14 36 0M-102-222l-34-12M102-222l34-12" stroke="#e8eefc" stroke-width="10" fill="none"/><path d="M-84-240l22 18M36-240l22 18" stroke="#fff" stroke-opacity=".7" stroke-width="7" stroke-linecap="round"/><path d="M0-134q-42-36-88-2-26 18-52-2 14 56 74 48 50-6 66-32 16 26 66 32 60 8 74-48-26 20-52 2-46-34-88 2z" fill="#8a5a34"/><path d="M0-34L-80-72V6zM0-34L80-72V6z" fill="${t.a}"/><path d="M-80-72L-46-34-80 6zM80-72L46-34 80 6z" fill="${tono(t.a, -.3)}"/><rect x="-17" y="-52" width="34" height="37" rx="7" fill="${tono(t.a, .25)}"/>`;
  const avion = `<svg viewBox="0 0 330 110" focusable="false"><path d="M4 92q60-70 120-22t106-10" stroke="#cfe0ff" stroke-opacity=".6" stroke-width="3" stroke-dasharray="9 9" fill="none"/><path d="M322 26L222 44l30 16z" fill="#fff"/><path d="M322 26l-70 34 6 30z" fill="#b9cdf3"/><path d="M322 26l-52 42 26 12z" fill="#e6eeff"/></svg>`;
  const carro = t => `<path d="M20-84l28-46h112l42 46z" fill="${tono(t.a, -.25)}"/><path d="M56-86l16-32h38v32zM118-118h36l24 32h-60z" fill="#ffe9a8"/><path d="M-20-24q-4-54 40-60h190q58 4 58 60z" fill="${t.a}"/><path d="M-18-48H266" stroke="${tono(t.a, .6)}" stroke-width="5"/><g><rect x="62" y="-158" width="56" height="28" rx="5" fill="#a8703d"/><rect x="122" y="-150" width="36" height="20" rx="4" fill="${t.i}"/></g><circle cx="260" cy="-56" r="9" fill="#fff6c9"/><path d="M268-66l130-22v66z" fill="#fff6c9" opacity=".16"/><rect x="-28" y="-30" width="304" height="11" rx="5" fill="#dfe6f5"/>${[40, 208].map(x => `<circle cx="${x}" cy="-20" r="27" fill="#14161f"/><g class="gira"><circle cx="${x}" cy="-20" r="15" fill="#cfd8ea"/><path d="M${x - 13}-20h26M${x}-33v26" stroke="#5b6785" stroke-width="4"/></g>`).join('')}`;
  const tricolor = (w, h, o = 0) => { const f = (y, k) => `q${w * .125} ${-o} ${w * .25} 0t${w * .25} 0 ${w * .25} 0 ${w * .25} 0v${k}q${-w * .125} ${o} ${-w * .25} 0t${-w * .25} 0 ${-w * .25} 0 ${-w * .25} 0z`; return `<path d="M0 0${f(0, h * .52)}" fill="#fcd116"/><path d="M0 ${h * .5}${f(0, h * .27)}" fill="#1d4fc4"/><path d="M0 ${h * .75}${f(0, h * .25)}" fill="#d92a3a"/>`; };
  const condor = `<svg viewBox="0 0 220 90" focusable="false"><g class="planea"><path d="M110 52Q70 8 4 18q10 6 8 12 10 0 10 7 12-2 13 6 14-4 16 4 16-6 22 4 18-6 37 13z" fill="#2d2a3f"/><path d="M110 52q40-44 106-34-10 6-8 12-10 0-10 7-12-2-13 6-14-4-16 4-16-6-22 4-18-6-37 13z" fill="#3a3652"/><path d="M54 28q30 4 48 22M166 28q-30 4-48 22" stroke="#e9e6f5" stroke-width="5" fill="none"/></g><path d="M92 58q18-20 38 0l-8 26h-20z" fill="#2d2a3f"/><ellipse cx="111" cy="42" rx="11" ry="5" fill="#fff"/><circle cx="111" cy="34" r="8" fill="#d98a7a"/></svg>`;
  function chiva() {
    const c = ['#fcd116', '#1d4fc4', '#d92a3a', '#1f9d61']; let m = '';
    for (let i = 0; i < 5; i++) m += `<rect x="${-150 + i * 56}" y="-104" width="46" height="44" rx="4" fill="#ffe9a8"/><circle cx="${-127 + i * 56}" cy="-76" r="11" fill="${['#8a5a34', '#e0ac7e', '#5b3a20', '#f0c49b', '#a8703d'][i]}"/><path d="M${-141 + i * 56}-60q14-14 28 0z" fill="${c[i % 4]}"/><rect x="${-154 + i * 56}" y="-58" width="54" height="36" fill="${c[(i + 1) % 4]}"/><path d="M${-127 + i * 56}-52l14 12-14 12-14-12z" fill="${c[(i + 3) % 4]}"/>`;
    return `<g>${varios([[-110, -122, .5, '<ellipse rx="42" ry="22" cy="-18" fill="#1f9d61"/>'], [-40, -122, .6, `<rect x="-36" y="-38" width="72" height="38" rx="5" fill="#a8703d"/>`], [30, -122, .5, '<ellipse rx="34" ry="30" cy="-22" fill="#e9b949"/>'], [90, -122, .5, `<rect x="-36" y="-48" width="72" height="48" rx="5" fill="#c8213a"/>`]])}</g><rect x="-166" y="-124" width="304" height="18" rx="7" fill="#d92a3a"/><path d="M-160-115h292" stroke="#fcd116" stroke-width="4" stroke-dasharray="10 7"/><rect x="-160" y="-108" width="292" height="90" fill="#7d1624"/>${m}<path d="M130-22v-72h28l22 34 44 6q10 4 10 32z" fill="#1d4fc4"/><path d="M138-86h16l16 26h-32z" fill="#cfe8ff"/><path d="M182-44h46" stroke="#fcd116" stroke-width="5"/><circle cx="230" cy="-36" r="7" fill="#fff6c9"/><rect x="-166" y="-26" width="404" height="9" rx="4" fill="#fcd116"/>${[-104, 180].map(x => `<circle cx="${x}" cy="-18" r="25" fill="#14161f"/><g class="gira"><circle cx="${x}" cy="-18" r="13" fill="#fcd116"/><path d="M${x - 12}-18h24M${x}-30v24" stroke="#d92a3a" stroke-width="4"/></g>`).join('')}`;
  }
  const colonial = (w, h, muro, puerta) => { const b = x => `<rect x="${x - 17}" y="${-h + 26}" width="34" height="48" fill="${puerta}"/><path d="M${x} ${-h + 26}v48" stroke="${tono(puerta, -.5)}" stroke-width="2"/><path d="M${x - 24} ${-h + 74}h48v-20h-48zM${x - 14} ${-h + 54}v20M${x} ${-h + 54}v20M${x + 14} ${-h + 54}v20" fill="none" stroke="#fff" stroke-width="3"/><g fill="#ff5d7e"><circle cx="${x - 16}" cy="${-h + 53}" r="5"/><circle cx="${x + 4}" cy="${-h + 52}" r="5"/><circle cx="${x + 18}" cy="${-h + 54}" r="4"/></g>`; return `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" fill="${muro}"/><path d="M${-w / 2 - 9} ${-h + 7}l16-29h${w - 14}l16 29z" fill="#b5522f"/><path d="M${-w / 2 - 6} ${-h + 1}h${w + 12}" stroke="#7d3218" stroke-width="4" stroke-dasharray="8 4"/><rect x="${-w / 2}" y="-32" width="${w}" height="32" fill="${puerta}"/><path d="M${-w / 2} -24h${w}" stroke="${muro}" stroke-width="5" stroke-dasharray="12 9"/>${b(-w * .24)}${b(w * .24)}<path d="M-19 0v-62q19-18 38 0V0z" fill="${tono(puerta, -.25)}"/>`; };
  const globos = (t, inv) => [[-70, -330, 46, t.a], [20, -380, 52, t.c], [92, -310, 44, t.p], [-20, -270, 48, t.i], [66, -226, 40, t.a], [-92, -232, 38, t.c]].map(([x, y, r, c], i) => { const g = id(), X = inv ? -x : x; return anima('mece', `<defs>${radial(g, c)}</defs><path d="M${X} ${y + r}Q${X * .2} ${y * .4} 0 0" stroke="#e9e6f5" stroke-opacity=".55" stroke-width="2" fill="none"/><ellipse cx="${X}" cy="${y}" rx="${r * .88}" ry="${r}" fill="url(#${g})"/><path d="M${X - 6} ${y + r + 7}l6-9 6 9z" fill="${tono(c, -.3)}"/><ellipse cx="${X - r * .32}" cy="${y - r * .42}" rx="${r * .16}" ry="${r * .28}" transform="rotate(24 ${X - r * .32} ${y - r * .42})" fill="#fff" opacity=".65"/>`, i % 4); }).join('');
  const paracaidas = (t, c, d) => `<svg viewBox="0 0 120 190" focusable="false"><path d="M8 62L46 130M60 62v68M112 62L74 130M34 62l18 68M86 62l-18 68" stroke="#e9e6f5" stroke-width="1.800"/><path d="M4 64Q6 6 60 4q54 2 56 60-14-12-28 0-14-12-28 0-14-12-28 0-14-12-28 0z" fill="${c}"/><path d="M32 64Q36 14 60 4q24 10 28 60-14-12-28 0-14-12-28 0z" fill="${tono(c, .4)}"/>${en(60, 186, .9, `<rect x="-26" y="-44" width="52" height="44" rx="3" fill="${d}"/><rect x="-30" y="-52" width="60" height="13" rx="3" fill="${tono(d, .25)}"/>${letra(0, -10, 30, '?', '#fff')}`)}${en(60, 134, .6, mono(0, 1, t.c))}</svg>`;
  const tandem = t => { const rueda = x => `<circle cx="${x}" cy="-44" r="42" fill="none" stroke="#e9e6f5" stroke-width="6"/><g class="gira"><path d="M${x - 40}-44h80M${x}-84v80M${x - 28}-72l56 56M${x + 28}-72l-56 56" stroke="#e9e6f5" stroke-opacity=".55" stroke-width="2"/></g>`; return `${rueda(-140)}${rueda(140)}<path d="M-140-44L-96-116 0-44H-140M-96-116H20L0-44 96-44 124-124 20-116M96-44H0M96-44L20-116M140-44l-22-96" fill="none" stroke="${t.a}" stroke-width="8" stroke-linejoin="round"/><path d="M-100-128h-22M-96-116l-4-14M20-116l-4-18M4-134h26M-6-146h-20M118-140h-26" stroke="#e9e6f5" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M-122-132h42M2-138h34" stroke="#7d4d25" stroke-width="11" stroke-linecap="round"/><rect x="120" y="-140" width="52" height="34" rx="6" fill="#a8703d"/>${flor(132, -148, 16, t.c)}${flor(150, -152, 17, t.p)}${flor(166, -146, 14, t.a)}<path d="M-124-130Q-150-220-120-250M-124-130Q-190-200-190-230M-124-130Q-130-190-70-226" stroke="#e9e6f5" stroke-opacity=".6" stroke-width="2" fill="none"/>${en(-120, -270, .9, corazon(t.a))}${en(-192, -248, .75, corazon(t.c))}${en(-68, -244, .7, corazon(t.p))}`; };
  const banca = `<path d="M-90-44H90M-90-74H90M-90-94H90" stroke="#a8703d" stroke-width="13" stroke-linecap="round"/><path d="M-70-100V0M70-100V0" stroke="#4a4560" stroke-width="8"/>`;
  const faro = `<path d="M0 0V-190" stroke="#4a4560" stroke-width="8"/><path d="M-16 0h32l-6-14h-20z" fill="#4a4560"/><circle cy="-206" r="46" fill="#ffd978" opacity=".14"/><path d="M-15-190h30l6-32h-42z" fill="#ffe39a"/><path d="M-26-222h52L0-242z" fill="#4a4560"/>`;
  const copaArbol = c => `<path d="M-7 0q4-50 0-90h14q-4 40 0 90z" fill="#5b3d22"/><circle cx="-30" cy="-108" r="36" fill="${tono(c, -.2)}"/><circle cx="30" cy="-110" r="38" fill="${tono(c, -.1)}"/><circle cy="-142" r="44" fill="${c}"/>`;
  const bruja = `<svg viewBox="0 0 300 170" focusable="false"><path d="M20 122L286 92" stroke="#8a5a34" stroke-width="8" stroke-linecap="round"/><path d="M60 116L4 92q-8 34 4 62z" fill="#e0a24a"/><path d="M56 106l8 20" stroke="#7d4d25" stroke-width="9"/><path d="M112 112q-14-64 34-68 30 6 30 62z" fill="#4b2f7d"/><path d="M118 70Q64 58 34 78q30 4 40 24 24-18 48-6z" fill="#7044b5"/><path d="M150 104l42 20 8 18 14-2" stroke="#4b2f7d" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M160 66l52 32" stroke="#4b2f7d" stroke-width="11" stroke-linecap="round"/><circle cx="162" cy="34" r="17" fill="#9fcf6a"/><path d="M176 32l20 9-20 4z" fill="#8abb55"/><path d="M146 30q-22 14-20 42 14-6 24-20z" fill="#ff8a34"/><circle cx="168" cy="30" r="2.800" fill="#1b1020"/><path d="M132 24q28 12 62-4l-6-7Q170 10 138-0q4 14 4 18z" fill="#2b1b47"/><path d="M142 17q20 8 44-3" stroke="#ff8a34" stroke-width="5" fill="none"/></svg>`;
  const mansion = `<path d="M-200 0Q-120-74 0-78T210 0z" fill="#151026"/><path d="M-92-70V-196L-46-250 0-200V-250L-14-252 34-330 82-252 70-250V-180l44-40 44 44V-50z" fill="#1f1738"/><path d="M-100-192L-46-256 6-192zM-18-248L34-340 88-248zM66-172L114-228 164-172z" fill="#30235a"/><g class="titila d1" fill="#ffc04a"><path d="M-66-150q14-22 28 0v28h-28zM20-216q14-24 28 0v32H20zM98-140q14-20 28 0v26H98z"/></g><g class="titila d3" fill="#ffc04a"><path d="M18-150q16-22 32 0v24H18z"/></g><path d="M-52-150v28M-66-138h28M34-228v44M20-202h28M112-150v36M98-128h28" stroke="#1f1738" stroke-width="3.500"/><path d="M18-62v-34q16-20 32 0v32z" fill="#0b0717"/><path d="M34-340v-28l20 8-20 8" stroke="#8d7bb5" stroke-width="3" fill="#8d7bb5"/>`;
  const arbolSeco = `<path d="M-26 0Q-4-90-20-160-60-200-110-206-62-216-34-196-60-250-44-300-30-250-8-206 4-280 60-330 26-270 22-214 60-240 120-236 70-216 24-160 10-80 34 0z" fill="#1d1533"/><path d="M-80-208q-20-26-44-28M-46-262q-22-14-24-36M40-300q24 0 40-16M80-232q20-16 42-14" stroke="#1d1533" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="-4" cy="-112" r="15" fill="#0b0717"/><g class="titila d2" fill="#ffd34d"><circle cx="-9" cy="-113" r="3.500"/><circle cx="3" cy="-113" r="3.500"/></g><g class="mece d1"><path d="M84-234v44" stroke="#8d7bb5" stroke-width="2"/>${en(84, -128, .95, fantasma(56))}</g><g class="mece d2"><path d="M-84-208v44" stroke="#8d7bb5" stroke-width="2"/>${en(-84, -112, .8, fantasma(56))}</g>`;

  /* ── ESCENAS ──
     cima: remate bajo el menú · izq / der: figuras de la portada (400×480, suelo en y=480)
     fondo: paisaje de la portada (1800×330) · cielo: lo que se mueve por la portada
     tarjeta: detalle en cada servicio · final: paisaje antes del pie (1800×260) */
  const suelo = m => `<g transform="translate(200 474)">${m}</g>`;
  const anioNuevo = () => { const d = new Date(Date.now() - 5 * 36e5); return d.getUTCFullYear() + (d.getUTCMonth() > 5 ? 1 : 0); };
  const ESCENAS = {
    navidad: {
      cima: t => ({ rama: ramas(t, ['#14432b', '#1f6a41', '#3f9a5f'], t.a), cuelga: ['rayada', 'esfera', 'campana', 'nevada'] }),
      izq: t => suelo(`<ellipse cx="-20" cy="20" rx="260" ry="46" fill="#e6ecfb"/>${en(-30, 0, .98, pinoGrande(t))}${varios([[90, 14, .9, regalo(76, t.a, ORO, 1)], [146, 18, .7, regalo(72, HOJA, t.c, 2)]])}`),
      der: t => suelo(`<ellipse cx="20" cy="20" rx="260" ry="46" fill="#e6ecfb"/>${en(40, 6, 1.02, nieveHombre(t))}${varios([[-92, 16, .85, regalo(78, t.c, t.p, 1)]])}`),
      cielo: () => [{ svg: trineo, clase: 'cruza', y: 15, w: 330, s: 26 }],
      tarjeta: () => ({ clase: 'td-ancha', svg: '<svg viewBox="0 0 600 34" preserveAspectRatio="none"><path d="M0 0h600v14q-26 20-52 8t-48 6-54-8-50 10-58-10-46 4-54 6-50-10-58 8-50-6-40 4-40-8z" fill="#eef3ff"/><path d="M0 0h600v8q-60 12-120 4t-130 4-130-2-120 2T0 8z" fill="#fff"/></svg>' }),
      final: t => { const r = azar(4); let p = ''; for (let x = 20; x < 1800; x += 74) p += en(x + r() * 40, 196 - r() * 20, .5 + r() * .5, PIEZA.pino(110, '#17573a')); return loma(150, 34, '#26345f') + p + loma(196, 22, '#aebbe0') + varios([[180, 214, 1, casa(110, 74, '#8f3042', '#5b1d2b', 1)], [330, 220, .8, casa(100, 66, '#35508c', '#26375f', 1)], [560, 212, 1.1, casa(118, 80, '#b57a3c', '#6d451d', 1)], [860, 214, 1, `${casa(110, 92, '#7a6a9c', '#4d3f70', 1)}<path d="M-22-140h44v-50L0-250-22-190z" fill="#f4f7ff"/><path d="M0-250v-22M-8-264h16" stroke="${ORO}" stroke-width="4"/><circle cy="-172" r="9" fill="#ffd978"/>`], [1130, 214, 1, casa(112, 74, '#2f7a4a', '#1b4a2d', 1)], [1290, 220, .85, casa(104, 70, '#a8473a', '#652318', 1)], [1540, 212, 1.05, casa(116, 78, '#35508c', '#26375f', 1)], [440, 226, .5, faro], [720, 226, .55, faro], [1000, 226, .55, faro], [1410, 226, .5, faro], [1690, 226, .42, nieveHombre(t)], [70, 226, .36, nieveHombre(t)]]) + loma(226, 12, '#eef3ff'); },
      gorro: 'santa'
    },
    'anio-nuevo': {
      fondo: ciudad,
      izq: t => { const a = String(anioNuevo()); return `${en(96, 230, .82, anima('flota', cifra(a[0], t.a), 0))}${en(238, 300, .82, anima('flota', cifra(a[1], t.a), 1))}`; },
      der: t => { const a = String(anioNuevo()); return `${en(162, 300, .82, anima('flota', cifra(a[2], t.a), 2))}${en(304, 230, .82, anima('flota', cifra(a[3], t.a), 3))}`; },
      tarjeta: t => ({ clase: 'td-esq', svg: `<svg viewBox="0 0 90 90"><g stroke-width="4" stroke-linecap="round">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<path d="M45 ${i % 2 ? 26 : 30}V${i % 2 ? 6 : 16}" transform="rotate(${i * 36} 45 45)" stroke="${i % 2 ? t.a : t.c}"/>`).join('')}</g><circle cx="45" cy="45" r="5" fill="${t.c}"/></svg>` }),
      final: t => { let m = ''; for (let f = 0; f < 4; f++) for (let i = 0; i <= f; i++) m += en(900 + (i - f / 2) * 66, 98 + f * 48, .92, PIEZA.copa(88)); const b = [[640, 250, 1.35], [740, 252, 1.05], [1060, 252, 1.05], [1160, 250, 1.35]].map(([x, y, k]) => en(x, y, k, PIEZA.botella(160))).join(''); let s = ''; const r = azar(8), c = [t.a, t.c, t.p, t.i]; for (let i = 0; i < 46; i++) { const x = r() * 1800; if (x > 560 && x < 1240) continue; s += `<path transform="translate(${F(x)} ${F(20 + r() * 220)}) rotate(${F(r() * 360)}) scale(${F(.7 + r() * .8)})" d="M0 0q8-14 16 0t16 0 16 0 16 0" stroke="${c[i % 4]}" stroke-width="5" fill="none" stroke-linecap="round"/>`; } const reloj = `<circle r="92" fill="${tono(t.a, -.35)}"/><circle r="80" fill="#fffaf0"/>${[...Array(12)].map((_, i) => `<path d="M0-72v${i % 3 ? 8 : 15}" transform="rotate(${i * 30})" stroke="#54431c" stroke-width="5"/>`).join('')}<path d="M0 6V-58M0 6L-16-40" stroke="#1b1608" stroke-width="7" stroke-linecap="round"/><circle r="7" fill="${t.a}"/>`; return s + en(330, 150, 1, reloj) + en(1470, 150, 1, reloj) + m + b + `<path d="M0 256H1800" stroke="${t.a}" stroke-width="5"/>`; },
      gorro: 'fiesta'
    },
    'san-valentin': {
      der: t => `${en(250, 440, 1.06, anima('flota', globoAire(t.a, t.c)))}${en(78, 210, .5, anima('flota', globoAire(t.p, '#fff'), 2))}${en(110, 474, .72, carta(t), -8)}`,
      cielo: t => [{ svg: flecha(t), clase: 'ronda', y: 13, w: 230, s: 13 }],
      tarjeta: t => ({ clase: 'td-esq', svg: `<svg viewBox="0 0 90 90"><path d="M45 4l9 8 12-3 5 11 12 4-2 12 7 10-9 9 1 12-12 4-6 11-12-3-10 7-9-8-12 2-4-12-11-5 3-12-6-10 9-9 0-12 12-3 6-11 12 3z" fill="${tono(t.p, -.2)}"/><circle cx="45" cy="45" r="28" fill="${t.p}"/>${en(45, 47, .62, corazon(t.c))}</svg>` }),
      final: t => { const r = azar(6); let a = '', b = ''; const c = [t.a, t.p, t.c, tono(t.a, -.3)]; for (let x = 0, i = 0; x < 1820; x += 62, i++) a += en(x, 262, 1, tallo(118 + r() * 88, rosa(0, 0, 34 + r() * 9, c[i % 4]), F(r() * 12 - 6))); for (let x = 30, i = 1; x < 1820; x += 78, i++) b += en(x, 266, 1, tallo(44 + r() * 50, rosa(0, 0, 38 + r() * 8, c[(i * 3) % 4]), F(r() * 14 - 7))); return a + b; },
      gorro: 'corazones'
    },
    mujer: {
      izq: t => [[70, 1.95, t.a, -5, 0], [178, 1.5, t.c, 4, 1], [262, 1.12, t.p, 9, 2], [18, 1.3, t.p, -9, 3]].map(([x, k, c, g, d]) => en(x, 484, k, anima('mece', PIEZA.tulipan(210, c), d), g)).join(''),
      der: t => [[330, 1.95, t.p, 5, 0], [222, 1.5, t.a, -4, 1], [138, 1.12, t.c, -9, 2], [382, 1.3, t.c, 9, 3]].map(([x, k, c, g, d]) => en(x, 484, k, anima('mece', PIEZA.tulipan(210, c), d), g)).join(''),
      cielo: t => [[14, 9, 74, 24, t.c], [70, 62, 60, 31, t.a], [28, 40, 50, 37, t.p], [58, 14, 44, 28, '#ffffff']].map(([y, x, w, s, c]) => ({ svg: `<svg viewBox="-46 -40 92 80" focusable="false">${mariposa(c)}</svg>`, clase: 'revolotea', x, y, w, s })),
      tarjeta: (t, i) => ({ clase: 'td-esq', svg: `<svg viewBox="-46 -40 92 80">${mariposa([t.a, t.c, t.p, '#ffffff'][i % 4])}</svg>` }),
      final: t => { const P = ['#5b3420', '#f0c49b', '#a8703d', '#e0ac7e', '#7d4d2c', '#ffd9bd'], H = ['#1d1420', '#6b3a1e', '#2a1a2e', '#c98a3a', '#3a1f16', '#a33a2a'], R = [t.a, t.c, t.p, t.i, '#ff8fa8', '#4fb3a5']; let m = ''; for (let i = 0; i < 11; i++) m += en(60 + i * 168, 262, i % 2 ? 1.02 : 1.16, mujer(i * 2 % 5, P[i * 5 % 6], H[i % 6], R[i % 6], R[(i + 2) % 6])); return m; },
      gorro: 'flores'
    },
    madre: {
      izq: t => suelo(`${en(-70, -6, 1.28, ramo(t))}${en(116, 0, 1, taza(t))}`),
      esquina: cascada,
      tarjeta: (t, i) => ({ clase: 'td-esq', svg: `<svg viewBox="0 0 90 90"><path d="M14 74q24-4 34-28M52 40q22 2 30-18" stroke="${HOJA}" stroke-width="4" fill="none"/><path d="M20 72q-4-22 14-26 2 18-14 26zM74 30q-2-20 12-24 6 18-12 24z" fill="${HOJA}"/>${i % 2 ? flor(48, 44, 26, t.a) : rosa(48, 44, 24, t.p)}</svg>` }),
      final: t => { const maceta = (c, m) => `${m}<path d="M-46-74h92l-13 74h-66z" fill="${c}"/><rect x="-53" y="-86" width="106" height="20" rx="5" fill="${tono(c, .18)}"/><path d="M-34-40h68" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-dasharray="7 6"/>`; const hojas = [-52, -26, 0, 26, 52].map(a => `<path transform="translate(0 -80) rotate(${a})" d="M0 0Q-15-50 0-104 15-50 0 0z" fill="${tono(HOJA, a / 200)}"/>`).join(''); const fl = (c, d) => [[-34, -128], [0, -156], [36, -126], [-10, -112], [18, -104]].map(([x, y], i) => `<path d="M0-80L${x} ${y}" stroke="${HOJA}" stroke-width="4"/>${d ? rosa(x, y, 22, i % 2 ? c : tono(c, .3)) : flor(x, y, 25, i % 2 ? c : tono(c, .25))}`).join(''); const cactus = `<rect x="-19" y="-168" width="38" height="96" rx="19" fill="#3f9a5f"/><path d="M-19-110h-15q-9 0-9-10v-16M19-122h14q10 0 10-10v-13" stroke="#3f9a5f" stroke-width="15" fill="none" stroke-linecap="round"/>${flor(0, -170, 15, t.a)}`; const regadera = `<path d="M-46-92h84V0h-84z" fill="${t.c}"/><path d="M38-30l62-58 12 12-74 74zM92-98l28 28" stroke="${tono(t.c, -.2)}" stroke-width="7" fill="${t.c}"/><path d="M-44-78q-50-4-44 38t46 24M-34-94q34-56 62 0" fill="none" stroke="${tono(t.c, -.3)}" stroke-width="9"/>${corazon(t.p, .55).replace('scale(.55)', 'translate(-4 -44) scale(.55)')}`; const M = [['#c9653f', fl(t.a)], ['#e9d8c8', hojas], [t.p, fl(t.c, 1)], ['#7a9e87', cactus], ['#c9653f', fl(t.p)], ['#e9d8c8', fl(t.a, 1)], [t.a, hojas]]; let m = ''; for (let i = 0; i < 13; i++) m += i % 5 === 3 ? en(70 + i * 140, 226, 1, regadera) : en(70 + i * 140, 226, i % 2 ? 1 : 1.12, maceta(...M[i % 7])); return m + `<rect y="226" width="1800" height="15" fill="#a8703d"/><rect y="241" width="1800" height="19" fill="#6d451d"/>`; },
      gorro: 'flores'
    },
    padre: {
      der: t => `${en(210, 474, 1, papa(t))}`,
      izqChica: t => suelo(en(0, 0, 1.12, trofeo(t))),
      cielo: () => [{ svg: avion, clase: 'ronda', y: 12, w: 250, s: 15 }, { svg: avion, clase: 'ronda', y: 66, w: 170, s: 22, d: 8 }],
      tarjeta: t => ({ clase: 'td-esq', svg: `<svg viewBox="0 0 100 70"><path d="M50 35L8 10v50zM50 35l42-25v50z" fill="${t.a}"/><path d="M8 10l18 25L8 60zM92 10L74 35l18 25z" fill="${tono(t.a, -.35)}"/><rect x="40" y="23" width="20" height="24" rx="5" fill="${t.c}"/></svg>` }),
      final: t => { let p = ''; const r = azar(12); for (let x = 30; x < 1800; x += 118) p += en(x + r() * 60, 206, .4 + r() * .35, r() < .5 ? copaArbol('#2f7a5a') : PIEZA.pino(200, '#1f6a4a').replace(/<path[^>]*fill="#fff"[^>]*>/g, '')); return `<circle cx="1330" cy="96" r="64" fill="${t.i}"/><path d="M0 210L170 70 300 170 470 30 650 180 800 90 960 190 1140 50 1330 180 1480 84 1640 180 1800 80V260H0z" fill="#22335f"/><path d="M470 30l-46 40 26-6 20 16 18-18 30 10zM1140 50l-42 36 24-5 18 14 18-16 30 8zM170 70l-32 26 20-4 14 12 16-14 18 6z" fill="#e6eeff"/>${loma(190, 20, '#1b2a4d')}${p}<rect y="206" width="1800" height="54" fill="#2a2d3d"/><path d="M0 234H1800" stroke="#ffd978" stroke-width="5" stroke-dasharray="46 32"/><g class="maneja">${en(0, 246, .8, carro(t))}</g>`; },
      gorro: 'sombrero'
    },
    patria: {
      fondo: () => { const r = azar(31); let p = ''; for (let i = 0; i < 16; i++) p += en(30 + i * 118 + r() * 50, 300 - Math.abs(i - 7.5) * 5, .9 + r() * .55, PIEZA.palma(150)); return `<path d="M0 330V190L180 90 330 190 520 60 720 200 900 120 1090 210 1290 130 1470 200 1640 100 1800 180V330z" fill="#1c2f55"/><path d="M520 60l-50 36 26-4 24 18 22-20 32 8z" fill="#e6eeff"/><path d="M0 330V250Q220 170 460 240T960 236 1420 240 1800 216V330z" fill="#17503a"/><path d="M0 330V292Q260 236 620 290T1240 284 1800 270V330z" fill="#1f6a41"/>${p}`; },
      izq: () => `<path d="M60 480V60" stroke="#dfe3f0" stroke-width="11" stroke-linecap="round"/><circle cx="60" cy="52" r="12" fill="${ORO}"/><g class="ondea" transform="translate(64 72)">${tricolor(300, 188, 24)}</g>`,
      cielo: () => [{ svg: condor, clase: 'cruza', y: 20, w: 190, s: 24 }],
      tarjeta: () => ({ clase: 'td-ancha', svg: `<svg viewBox="0 0 600 12" preserveAspectRatio="none"><path d="M0 0h600v6H0z" fill="#fcd116"/><path d="M0 6h600v3H0z" fill="#1d4fc4"/><path d="M0 9h600v3H0z" fill="#d92a3a"/></svg>` }),
      final: () => { const C = [['#fcd116', '#1d4fc4'], ['#f2747a', '#1f7a6a'], ['#4fb3a5', '#d9622b'], ['#fff1d6', '#c8213a'], ['#5b8def', '#fcd116'], ['#ff9d4d', '#6a3fa0'], ['#8fcf7a', '#d92a3a']]; let m = '', x = 60; const r = azar(14); for (let i = 0; x < 1860; i++) { const w = 124 + r() * 40; m += en(x, 226, 1, colonial(Math.round(w), Math.round(130 + r() * 50), ...C[i % 7])); x += w + 8; } return `${m}<rect y="226" width="1800" height="34" fill="#5a5568"/><path d="M0 229h1800" stroke="#8d88a0" stroke-width="5" stroke-dasharray="26 5"/><g class="maneja">${en(0, 254, .86, chiva())}</g>`; },
      gorro: 'vueltiao'
    },
    'amor-amistad': {
      cima: () => ({ bombillos: 1 }),
      izq: t => `${en(190, 500, 1.12, globos(t))}`,
      der: t => `${en(210, 500, 1.12, globos(t, 1))}`,
      cielo: t => [[8, 26, 88, t.a, t.i], [80, 34, 70, t.p, t.a], [66, 30, 56, t.c, t.p]].map(([x, s, w, c, d], i) => ({ svg: paracaidas(t, c, d), clase: 'cae', x, y: 0, w, s, d: i * 9 })),
      tarjeta: (t, i) => ({ clase: 'td-esq', svg: `<svg viewBox="0 0 90 80"><path d="M14 6h62q10 0 10 10v34q0 10-10 10H42L24 76l2-16H14Q4 60 4 50V16Q4 6 14 6z" fill="${[t.a, t.p, t.c, t.i][i % 4]}"/>${en(45, 36, .55, corazon('#ffffff'))}</svg>` }),
      final: t => { const f = '#ff9a7a'; return loma(196, 16, '#2a2148') + varios([[80, 226, 1.25, copaArbol(tono(t.p, -.25))], [300, 230, .95, copaArbol(f)], [720, 226, 1.1, copaArbol(tono(t.a, -.2))], [1120, 230, .95, copaArbol(t.c)], [1330, 226, 1.2, copaArbol(tono(t.p, -.15))], [1720, 228, 1.2, copaArbol(f)], [190, 236, .95, faro], [590, 236, .95, faro], [1220, 236, .95, faro], [1610, 236, .95, faro], [420, 240, .9, banca], [1480, 240, .9, banca]]) + loma(232, 7, '#3b2d63') + en(900, 252, .82, tandem(t)); },
      gorro: 'corazones'
    },
    halloween: {
      cima: () => ({ rama: telarana(), cuelga: ['arana'], aranas: 1, solo: 'der' }),
      der: () => `<defs><radialGradient id="lunaH"><stop offset="0" stop-color="#ffdf9a"/><stop offset=".8" stop-color="#f59a35"/><stop offset="1" stop-color="#d8691c"/></radialGradient><radialGradient id="haloH"><stop offset=".55" stop-color="#ff9d2e" stop-opacity=".4"/><stop offset="1" stop-color="#ff9d2e" stop-opacity="0"/></radialGradient></defs><circle cx="205" cy="190" r="250" fill="url(#haloH)"/><circle cx="205" cy="190" r="166" fill="url(#lunaH)"/><g fill="#c9702a" opacity=".35"><circle cx="150" cy="130" r="26"/><circle cx="262" cy="110" r="17"/><circle cx="288" cy="220" r="30"/><circle cx="120" cy="230" r="15"/></g>${en(205, 484, 1.02, mansion)}`,
      izqChica: () => en(170, 484, 1.2, arbolSeco),
      cielo: () => [{ svg: bruja, clase: 'ronda', y: 16, w: 210, s: 17 }],
      niebla: 1,
      tarjeta: () => ({ clase: 'td-esq td-tela', svg: `<svg viewBox="0 0 120 120"><g fill="none" stroke="#d8cff0" stroke-opacity=".6" stroke-width="1.600"><path d="M120 0L0 6M120 0L16 58M120 0L62 104M120 0l-6 120M88 2q-4 16 4 14 0 16 10 13 2 12 16 5M56 4q-6 26 6 27 2 26 24 27 4 20 32 14M26 5q-8 36 12 40 4 34 36 40 6 26 42 16"/></g></svg>` }),
      final: t => { let v = ''; for (let x = 0; x < 1800; x += 30) v += `<path d="M${x} 250v-74l6-13 6 13v74z"/>`; const hueso = `<path d="M-12 0q-4-44-16-62M-6 0q0-50-6-82M2 0q2-52 4-86M9 0q8-44 14-74M12 0q12-28 26-38" stroke="#dcd6ee" stroke-width="9" stroke-linecap="round" fill="none"/>`; return `<circle cx="1420" cy="80" r="46" fill="#ffdf9a" opacity=".85"/>${loma(168, 26, '#1a1230')}<g fill="#33285a">${v}<path d="M0 188h1800v7H0zM0 226h1800v7H0z"/></g>` + varios([[130, 246, .82, arbolSeco], [1660, 246, .9, arbolSeco], [360, 244, 1, PIEZA.lapida(120)], [900, 242, 1.15, PIEZA.lapida(124)], [1230, 244, .95, PIEZA.lapida(120)], [560, 250, .95, hueso], [1050, 250, .8, hueso], [730, 246, 1, fantasma(76)], [1400, 246, .85, fantasma(76)]]) + loma(244, 8, '#120b22') + varios([[250, 256, 1, calabaza(118, t.a)], [460, 257, 1, calabaza(82, t.p)], [650, 256, 1, calabaza(136, t.a)], [820, 258, 1, calabaza(74, t.p)], [1130, 257, 1, calabaza(126, t.a)], [1320, 258, 1, calabaza(84, t.p)], [1520, 256, 1, calabaza(120, t.a)]]); },
      gorro: 'bruja'
    }
  };

  /* ── montaje ── */
  const lado = (cl, m) => nodo(`<svg class="esc-lado ${cl}" viewBox="0 0 400 480" preserveAspectRatio="xMidYMax meet" focusable="false">${m}</svg>`);
  const SITIOS = [[4, 54, 50], [13, 106, 58, 1], [21, 48, 38], [30, 74, 42, 1], [70, 68, 42, 1], [79, 46, 38], [87, 110, 58, 1], [96, 58, 50]];
  function cima(t, c) {
    const caja = nodo('<div class="tema-cima"></div>');
    if (c.bombillos) {
      let m = '';
      for (let i = 0; i < 22; i++) { const x = 25 + i * 50, u = (x % 550) / 550, y = 4 + 200 * u * (1 - u); m += `<g transform="translate(${x} ${F(y)})"><circle cy="19" r="24" fill="#ffd978" opacity=".13"/><path d="M-4 0h8v8h-8z" fill="#4a4560"/><path class="titila d${i % 4}" d="M-5 8h10q7 8 5 15a10 10 0 0 1-20 0q-2-7 5-15z" fill="#ffe39a"/></g>`; }
      caja.append(nodo(`<svg class="bombillos" viewBox="0 0 1100 90" focusable="false"><path d="M0 4q275 100 550 0t0 0q275 100 550 0" stroke="#8d88a0" stroke-width="3" fill="none"/>${m}</svg>`));
      return caja;
    }
    const cs = [t.a, t.c, t.p], cuelgan = nodo(`<div class="colgantes${c.aranas ? ' aranas' : ''}"></div>`);
    (c.aranas ? [[58, 130, 40, 1], [74, 80, 42, 1], [93, 170, 50]] : SITIOS).forEach(([x, h, w, ancho], i) => {
      const el = nodo(`<div class="colgante${ancho ? ' solo-ancho' : ''}"><svg viewBox="0 0 60 74" focusable="false">${COLG[c.cuelga[i % c.cuelga.length]](cs[i % 3])}</svg></div>`);
      for (const [k, v] of [['--x', x + '%'], ['--h', h + 'px'], ['--w', w + 'px'], ['--r', -i * 1.3 + 's']]) el.style.setProperty(k, v);
      cuelgan.append(el);
    });
    caja.append(cuelgan);
    for (const l of c.solo ? [c.solo] : ['izq', 'der']) caja.append(nodo(`<svg class="rama ${l}" viewBox="0 -10 340 135" focusable="false">${c.rama}</svg>`));
    return caja;
  }
  /* Capa completa de la portada (detrás del texto) */
  function escena(t) {
    const E = ESCENAS[t.id], caja = nodo('<div class="tema-escena" aria-hidden="true"></div>');
    if (E.fondo) caja.append(nodo(`<svg class="esc-fondo" viewBox="0 0 1800 330" preserveAspectRatio="xMidYMax slice" focusable="false">${E.fondo(t)}</svg>`));
    if (E.esquina) for (const l of ['izq', 'der']) caja.append(nodo(`<svg class="esc-esquina ${l}" viewBox="0 0 360 400" focusable="false">${E.esquina(t)}</svg>`));
    if (E.izq) caja.append(lado('izq', E.izq(t)));
    if (E.izqChica) caja.append(lado('izq chica', E.izqChica(t)));
    if (E.der) caja.append(lado('der', E.der(t)));
    for (const c of E.cielo ? E.cielo(t) : []) {
      const el = nodo(`<div class="vuela ${c.clase}">${c.svg}</div>`);
      for (const [k, v] of [['--x', (c.x || 0) + '%'], ['--y', c.y + '%'], ['--w', c.w + 'px'], ['--s', c.s + 's'], ['--d', (c.d || 0) + 's']]) el.style.setProperty(k, v);
      caja.append(el);
    }
    if (E.niebla) caja.append(nodo('<div class="niebla"></div>'));
    if (E.cima) caja.append(cima(t, E.cima(t)));
    return caja;
  }
  const tira = t => nodo(`<div class="tema-tira" aria-hidden="true"><svg viewBox="0 0 1800 260" preserveAspectRatio="xMidYMax slice" focusable="false">${ESCENAS[t.id].final(t)}</svg></div>`);
  const tarjeta = (t, i) => { const d = ESCENAS[t.id].tarjeta(t, i), el = nodo(`<div class="tema-det ${d.clase}" aria-hidden="true">${d.svg}</div>`); return el; };

  /* ── accesorio del logo (caja 64×54, apoyado sobre el círculo) ── */
  const GORROS = {
    santa(t) { const g = id(); return `<defs>${lineal(g, '#d8283d', .2)}</defs><path d="M10 40C12 16 28 3 45 8c10 3 15 14 14 26l-7 1c0-9-3-13-8-13 5 5 8 10 9 18z" fill="url(#${g})"/><circle cx="56" cy="37" r="7" fill="#fff"/><rect x="4" y="36" width="46" height="13" rx="6.500" fill="#fff"/><path d="M8 45h38" stroke="#cfd3e4" stroke-width="2" stroke-linecap="round"/>`; },
    fiesta(t) { const g = id(); return `<defs>${lineal(g, t.a, .4)}</defs><path d="M32 6L50 48Q32 56 14 48z" fill="url(#${g})"/><path d="M26 21l13 5M21 33l24 6M17 43l30 5" stroke="#fff" stroke-width="3" opacity=".75"/><circle cx="32" cy="7" r="6" fill="${t.c}"/>`; },
    bruja(t) { return `<ellipse cx="32" cy="45" rx="30" ry="8" fill="#2b1b47"/><path d="M15 44Q24 24 27 6q10-6 17 5l-7-1q4 20 13 34-17 7-35 0z" fill="#46306f"/><path d="M17 38q15 7 30 0l3 7q-18 7-36 0z" fill="${t.a}"/><rect x="27" y="39" width="10" height="9" rx="1.500" fill="none" stroke="#ffd34d" stroke-width="2.500"/>`; },
    flores(t) { return flor(16, 34, 15, t.p) + flor(48, 34, 15, t.c) + flor(32, 26, 19, t.a); },
    corazones(t) { const c = COLG.corazon; return `<path d="M20 50L14 26M44 50l6-24" stroke="${t.p}" stroke-width="3"/><g transform="translate(0 -2) scale(.46)">${c(t.a)}</g><g transform="translate(36 -2) scale(.46)">${c(t.p)}</g>`; },
    vueltiao() { return `<g transform="translate(32 42)">${VUELTIAO}</g>`; },
    sombrero(t) { return `<ellipse cx="32" cy="44" rx="30" ry="7" fill="#1b2a4d"/><path d="M14 43q-1-30 8-32 10 4 20 0 9 2 8 32-18 6-36 0z" fill="#2b4175"/><path d="M14 35q18 6 36 0v8q-18 6-36 0z" fill="${t.i}"/>`; }
  };
  const gorro = t => nodo(`<svg class="tema-gorro" viewBox="0 0 64 54" aria-hidden="true" focusable="false">${GORROS[ESCENAS[t.id].gorro](t)}</svg>`);

  window.TemaArte = Object.freeze({ escena, tira, tarjeta, gorro, anioNuevo });
})();
