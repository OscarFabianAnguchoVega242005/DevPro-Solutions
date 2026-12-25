/* admin-temas.js — Configuración → Temas de la página.
   Programa, activa y edita los temas de temporada. Se guarda todo en la clave
   "tema" de `configuracion` (ver js/temas.js); la web se actualiza sola. */
(() => {
  'use strict';
  const { sb, $, h, toast } = App, T = window.Temas;
  let cfg = T.leer(''), setCfg = null, abierto = null, ocupado = false, listo = false;

  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const dia = s => `${+s.slice(8)} ${MES[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
  const momento = ms => new Date(ms).toLocaleString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const nombre = id => T.LISTA.find(t => t.id === id).nombre;

  /* Devuelve true si se pudo leer (que no exista la fila es normal: aún no hay temas) */
  async function cargar() {
    const { data, error } = await sb.from('configuracion').select('valor').eq('clave', 'tema').maybeSingle();
    if (error) return false;
    cfg = T.leer(data ? data.valor : '');
    return true;
  }

  /* Lee lo último guardado, aplica el cambio y guarda: así dos pestañas no se pisan */
  async function guardar(cambio, aviso) {
    if (ocupado) return;
    ocupado = true;
    try {
      if (!await cargar()) { toast('No se pudieron leer los temas. Revisa tu conexión.', 'err'); return; }
      const nuevo = structuredClone(cfg);
      cambio(nuevo);
      if (!await setCfg('tema', JSON.stringify(nuevo))) { toast('No se pudo guardar el tema', 'err'); return; }
      cfg = nuevo; abierto = null;
      toast(aviso);
    } catch {
      toast('No se pudo guardar el tema', 'err');
    } finally {
      ocupado = false;
      pintar();
    }
  }

  /* Programar un tema quita el «original fijado», que si no bloquearía las fechas */
  const soltarOriginal = c => { if (c.ahora && c.ahora.id === 'original') c.ahora = null; };

  const programar = (id, p) => guardar(c => { c.prog[id] = p; soltarOriginal(c); },
    p.modo === 'auto' ? `📅 ${nombre(id)}: programado cada año` : `📅 ${nombre(id)}: del ${dia(p.desde)} al ${dia(p.hasta)}`);
  const ponerYa = (id, hasta) => guardar(c => { c.ahora = { id, hasta }; }, `⚡ ${nombre(id)} ya está en la web`);
  const quitar = id => guardar(c => { delete c.prog[id]; if (c.ahora && c.ahora.id === id) c.ahora = null; }, `${nombre(id)}: desactivado`);

  function original() {
    const ahora = T.activo(cfg);
    if (!ahora.id) { toast('La web ya está con el diseño original'); return; }
    if (ahora.via === 'ahora') {
      const sin = T.activo({ ...cfg, ahora: null });
      if (!sin.id) { guardar(c => { c.ahora = null; }, 'La web volvió al diseño original'); return; }
    }
    guardar(c => { c.ahora = { id: 'original', hasta: null }; }, 'Diseño original fijado. Las fechas programadas quedan en pausa.');
  }

  /* ── formularios de cada tarjeta ── */
  const campo = (txt, ctrl) => h('label', {}, h('span', { class: 'aa-label', text: txt }), ctrl);
  const guardarBtn = txt => h('button', { type: 'submit', class: 'btn-save', text: txt });
  const form = (alEnviar, ...hijos) => h('form', { class: 'tema-form', novalidate: true, onsubmit: e => { e.preventDefault(); alEnviar(); } }, hijos);

  function formFechas(t) {
    const p = cfg.prog[t.id], r = p && p.modo === 'fechas' ? [p.desde, p.hasta] : T.rangoAuto(t.id);
    const d = h('input', { type: 'date', class: 'aa-input', value: r[0] });
    const a = h('input', { type: 'date', class: 'aa-input', value: r[1] });
    return form(() => {
      if (!T.esFecha(d.value) || !T.esFecha(a.value)) { toast('Elige las dos fechas', 'err'); return; }
      if (d.value > a.value) { toast('La fecha final debe ser igual o posterior a la inicial', 'err'); return; }
      if (a.value < T.hoy()) { toast('Esas fechas ya pasaron', 'err'); return; }
      programar(t.id, { modo: 'fechas', desde: d.value, hasta: a.value });
    }, h('div', { class: 'fila' }, campo('Desde', d), campo('Hasta (incluido)', a)), guardarBtn('Programar estas fechas'));
  }

  function formYa(t) {
    const s = h('select', { class: 'aa-input' }, [['', 'Hasta que yo lo quite'], ['1', '1 día'], ['3', '3 días'], ['7', '1 semana'], ['15', '15 días'], ['30', '30 días']]
      .map(([v, txt]) => h('option', { value: v, text: txt })));
    return form(() => ponerYa(t.id, s.value ? Date.now() + s.value * 864e5 : null), campo('¿Cuánto tiempo?', s), guardarBtn('⚡ Activar ahora'));
  }

  function formEditar(t, mini) {
    const v = T.tema(cfg, t.id), col = {};
    const muestra = () => pintarMini(mini, { ...v, a: col.a.value, c: col.c.value, p: col.p.value });
    for (const k of ['a', 'c', 'p']) col[k] = h('input', { type: 'color', value: v[k], oninput: muestra });
    const saludo = h('input', { class: 'aa-input', maxlength: '80', value: v.saludo, placeholder: 'Vacío = sin saludo' });
    const efecto = h('input', { type: 'checkbox' }), adorno = h('input', { type: 'checkbox' });
    efecto.checked = !!v.efecto; adorno.checked = !!v.adorno;
    return form(() => guardar(c => {
      const e = {};
      for (const k of ['a', 'c', 'p']) if (col[k].value !== t[k]) e[k] = col[k].value;
      if (saludo.value.trim() !== t.saludo) e.saludo = saludo.value.trim();
      if (!efecto.checked) e.efecto = false;
      if (!adorno.checked) e.adorno = false;
      if (Object.keys(e).length) c.edit[t.id] = e; else delete c.edit[t.id];
    }, `${t.nombre}: cambios guardados`),
    h('div', { class: 'fila' }, campo('Principal', col.a), campo('Secundario', col.c), campo('Acento', col.p)),
    campo('Saludo de la portada', saludo),
    h('label', { class: 'tema-check' }, efecto, 'Efecto animado de fondo'),
    h('label', { class: 'tema-check' }, adorno, 'Guirnalda bajo el menú'),
    h('div', { class: 'aa-actions' }, guardarBtn('Guardar cambios'),
      cfg.edit[t.id] ? h('button', { type: 'button', class: 'btn-tb', text: 'Restablecer', onclick: () => guardar(c => { delete c.edit[t.id]; }, `${t.nombre}: diseño restablecido`) }) : null));
  }

  function pintarMini(el, t) {
    for (const [k, v] of Object.entries(T.variables(t))) el.style.setProperty(k, v);
  }

  /* ── tarjetas ── */
  function chip(id, act) {
    if (act.id === id) {
      const fin = act.via === 'ahora' ? (act.hasta ? `hasta el ${momento(act.hasta)}` : 'hasta que lo quites') : `hasta el ${dia(act.hasta)}`;
      return h('p', { class: 'tema-chip on', text: `● Activo ${fin}` });
    }
    const r = T.rango(cfg, id);
    if (!r) return h('p', { class: 'tema-chip', text: 'Sin programar' });
    if (r[1] < T.hoy()) return h('p', { class: 'tema-chip', text: `Terminó el ${dia(r[1])}` });
    return h('p', { class: 'tema-chip prog', text: `Programado: ${dia(r[0])} – ${dia(r[1])}` });
  }

  function tarjeta(t, act) {
    const v = T.tema(cfg, t.id), p = cfg.prog[t.id], auto = T.rangoAuto(t.id);
    const mini = h('div', { class: 'tema-mini', 'aria-hidden': 'true' }, h('b', { text: `${t.emoji} ${t.nombre}` }), h('span', { text: 'Botón' }));
    pintarMini(mini, v);
    const panel = abierto && abierto.id === t.id ? abierto.que : '';
    const abre = (que, txt, mas = {}) => h('button', {
      type: 'button', class: 'btn-tb', text: txt, 'aria-expanded': panel === que ? 'true' : 'false', ...mas,
      onclick: () => { abierto = panel === que ? null : { id: t.id, que }; pintar(); }
    });
    const enUso = p || (act.via === 'ahora' && act.id === t.id);
    return h('article', { class: 'tema' + (act.id === t.id ? ' activo' : ''), 'aria-label': t.nombre }, mini,
      h('div', { class: 'tema-cuerpo' },
        chip(t.id, act),
        h('p', { class: 'tema-cuando', text: `Predeterminado: ${dia(auto[0])} – ${dia(auto[1])}. ${t.cuando}.` }),
        h('div', { class: 'tema-btns' },
          h('button', { type: 'button', class: 'btn-tb', text: '📅 Predeterminado', 'aria-pressed': p && p.modo === 'auto' ? 'true' : 'false', onclick: () => programar(t.id, { modo: 'auto' }) }),
          abre('fechas', '🗓️ Personalizado', { 'aria-pressed': p && p.modo === 'fechas' ? 'true' : 'false' }),
          abre('ya', '⚡ Poner ya'),
          abre('editar', '✏️ Editar'),
          h('a', { class: 'btn-tb', href: `index.html?tema=${t.id}`, target: '_blank', rel: 'noopener', text: '👁 Vista previa' }),
          enUso ? h('button', { type: 'button', class: 'btn-tb danger', text: 'Quitar', onclick: () => quitar(t.id) }) : null),
        panel === 'fechas' ? formFechas(t) : panel === 'ya' ? formYa(t) : panel === 'editar' ? formEditar(t, mini) : null));
  }

  function pintar() {
    const act = T.activo(cfg), fijo = cfg.ahora && cfg.ahora.id === 'original';
    $('#temasEstado').replaceChildren('Ahora mismo la web muestra: ', h('b', { text: act.id ? nombre(act.id) : 'Diseño original' }),
      fijo ? ' (fijado: las fechas programadas están en pausa hasta que programes un tema)' : '');
    $('#temasGrid').replaceChildren(...T.LISTA.map(t => tarjeta(t, act)));
  }

  /* La llama admin.js cuando el administrador ha entrado */
  App.initTemas = async fn => {
    setCfg = fn;
    if (!await cargar()) { $('#temasEstado').textContent = 'No se pudieron cargar los temas. Recarga la página.'; return; }
    pintar();
    if (listo) return;
    listo = true;
    $('#temasOriginal').addEventListener('click', original);
    $('#temasTodos').addEventListener('click', () => guardar(c => {
      for (const t of T.LISTA) if (!c.prog[t.id]) c.prog[t.id] = { modo: 'auto' };
      soltarOriginal(c);
    }, '📅 Todos los temas quedan programados cada año'));
    /* al llegar o terminar una fecha, el estado se actualiza solo (sin cerrar formularios) */
    setInterval(() => { if (!document.hidden && !abierto && !ocupado) pintar(); }, 60000);
  };
})();
