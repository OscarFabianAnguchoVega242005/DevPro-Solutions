/* admin.js — Client Desk de administración (todo el DOM se construye con nodos de texto) */
(() => {
  'use strict';
  const { sb, $, h, toast, safeHttp, safeAvatar, info, onUser, weekSeries, renderWeekChart, copyText } = App;

  let all = [], filter = 'todos', search = '', curId = null, apps = [], bootId = null, channel = null, wired = false, editingApp = null;
  const mq = matchMedia('(max-width: 900px)');
  const modal = () => $('#modal');
  const BASE_TITLE = document.title;

  /* Foto de cliente: solo https y hostname terminado en .googleusercontent.com (core.js) */
  const avatarEl = (foto, nombre) => {
    const u = safeAvatar(foto);
    return u
      ? h('img', { class: 'ava', src: u, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' })
      : h('div', { class: 'ava-fb', text: (nombre || '?').charAt(0).toUpperCase() });
  };

  const fmt = iso => {
    if (!iso) return '—';
    const d = new Date(iso), diff = Math.floor((Date.now() - d) / 60000);
    if (diff < 1) return 'ahora';
    if (diff < 60) return `hace ${diff} min`;
    if (diff < 1440) return `hace ${Math.floor(diff / 60)} h`;
    return d.toLocaleDateString('es', { day: '2-digit', month: 'short', year: '2-digit' });
  };
  const fmtFull = iso => iso
    ? new Date(iso).toLocaleDateString('es', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

  const EMAP = {
    pendiente: { cls: 'eb-pendiente', txt: '⏳ Pendiente' },
    proceso: { cls: 'eb-proceso', txt: '⚙️ En proceso' },
    completado: { cls: 'eb-completado', txt: '✅ Completado' }
  };
  const badge = e => { const x = EMAP[e] || EMAP.pendiente; return h('span', { class: `estado-badge ${x.cls}`, text: x.txt }); };

  /* ── datos ── */
  async function loadMsgs() {
    const { data, error } = await sb.from('mensajes').select('*').order('created_at', { ascending: false });
    if (error) {
      toast('No se pudieron cargar las solicitudes', 'err');
      $('#cardGrid').replaceChildren(h('div', { class: 'empty-list', text: 'No se pudieron cargar las solicitudes.' }));
      return;
    }
    all = data || [];
    render();
  }

  function renderKpis() {
    const total = all.length;
    const unread = all.filter(m => !m.leido).length;
    const proceso = all.filter(m => m.estado === 'proceso').length;
    const comp = all.filter(m => m.estado === 'completado').length;
    $('#sTotal').textContent = total; $('#sSinLeer').textContent = unread;
    $('#sProceso').textContent = proceso; $('#sCompletado').textContent = comp;

    const [prev, cur] = weekSeries(all, 2).map(w => w.count), diff = cur - prev;
    const t = $('#cTotal');
    t.className = 'kpi-chip' + (diff > 0 ? ' up' : diff < 0 ? ' down' : '');
    t.textContent = diff > 0 ? `▲ +${diff} vs. semana pasada` : diff < 0 ? `▼ ${diff} vs. semana pasada` : `${cur} esta semana`;
    $('#cSinLeer').textContent = total ? `${Math.round(unread / total * 100)}% del total` : '—';
    $('#cProceso').textContent = `${proceso} en curso`;
    const c = $('#cCompletado');
    c.className = 'kpi-chip' + (comp ? ' up' : '');
    c.textContent = total ? `${Math.round(comp / total * 100)}% del total` : '—';

    /* sin leer: insignia del menú y título de la pestaña */
    const sb2 = $('#sideUnread');
    if (sb2) { sb2.textContent = String(unread); sb2.hidden = !unread; }
    document.title = unread ? `(${unread}) ${BASE_TITLE}` : BASE_TITLE;
  }

  const FILTERS = {
    todos: () => true,
    no_leidos: m => !m.leido,
    pendiente: m => (m.estado || 'pendiente') === 'pendiente',
    proceso: m => m.estado === 'proceso',
    completado: m => m.estado === 'completado'
  };

  /* La búsqueda mira nombre, email, servicio, mensaje y teléfono (sin tildes ni mayúsculas) */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const matches = (m, q) => !q || [m.nombre, m.email, m.servicio, m.mensaje, m.telefono].some(v => norm(v).includes(q));
  const filtered = () => { const q = norm(search); return all.filter(m => FILTERS[filter](m) && matches(m, q)); };

  /* Número de cada filtro (respetando la búsqueda) */
  function renderCounts() {
    const q = norm(search), base = all.filter(m => matches(m, q));
    document.querySelectorAll('.seg-n').forEach(el => {
      const f = FILTERS[el.dataset.n];
      if (f) el.textContent = String(base.filter(f).length);
    });
  }

  function render() {
    renderKpis(); renderWeekChart($('#chart'), all, $('#chartSub')); renderCounts();
    const list = $('#cardGrid'), msgs = filtered();
    if (!msgs.length) {
      list.replaceChildren(h('div', { class: 'empty-list', text: search ? `Sin resultados para «${search}».` : 'No hay solicitudes en este filtro.' }));
      return;
    }
    list.replaceChildren(...msgs.map(buildReq));
  }

  function buildReq(m) {
    const el = h('button', { type: 'button', class: 'req' + (m.leido ? '' : ' unread') + (m.id === curId ? ' sel' : '') },
      h('div', { class: 'req-top' }, avatarEl(m.foto, m.nombre),
        h('div', { class: 'req-info' },
          h('div', { class: 'req-name', text: m.nombre || 'Sin nombre' }),
          h('div', { class: 'req-mail', text: m.email || '—' }))),
      h('div', { class: 'req-srv', text: '📋 ' + (m.servicio || 'Sin servicio') }),
      h('div', { class: 'req-prev', text: m.mensaje || 'Sin mensaje' }),
      originTags(m),
      h('div', { class: 'req-foot' }, badge(m.estado || 'pendiente'), h('span', { class: 'req-time', 'data-ts': m.created_at || null, text: fmt(m.created_at) })));
    el.addEventListener('click', () => selectReq(m.id));
    return el;
  }

  /* Etiquetas: llegó por WhatsApp o Telegram / el cliente aún no tiene cuenta */
  const ORIGEN = { whatsapp: { cls: 'wa', txt: 'WhatsApp' }, telegram: { cls: 'tg', txt: 'Telegram' } };
  function originTags(m) {
    const via = ORIGEN[m.origen], sinCuenta = !m.user_id;
    if (!via && !sinCuenta) return null;
    return h('div', { class: 'req-tags' },
      via ? h('span', { class: 'rtag ' + via.cls, text: via.txt }) : null,
      sinCuenta ? h('span', { class: 'rtag pend', text: 'Sin cuenta aún', title: 'Se vinculará cuando el cliente inicie sesión con este correo' }) : null);
  }

  /* ── detalle ── */
  function ebtn(cls, icon, label, val, active) {
    return h('button', { type: 'button', class: 'ebtn ' + cls + (active ? ' active' : ''), onclick: () => setEstado(val) },
      h('span', { class: 'ebtn-icon', text: icon }), label);
  }

  /* Botón pequeño para copiar un dato (email, teléfono) */
  const copyBtn = (txt, what) => h('button', {
    type: 'button', class: 'copy-btn', title: `Copiar ${what.toLowerCase()}`, 'aria-label': `Copiar ${what.toLowerCase()}`,
    text: 'Copiar', onclick: ev => { ev.stopPropagation(); copyText(txt, what); }
  });

  function buildDetail(m) {
    const head = h('div', { class: 'detail-head' }, avatarEl(m.foto, m.nombre),
      h('div', { class: 'dh-info' },
        h('div', { class: 'detail-name', text: m.nombre || 'Sin nombre' }),
        h('div', { class: 'detail-mail' }, h('span', { text: m.email || '—' }), m.email ? copyBtn(m.email, 'Email') : null),
        h('div', { class: 'detail-date', text: fmtFull(m.created_at) })),
      h('button', { type: 'button', class: 'detail-x', 'aria-label': 'Cerrar detalle', title: 'Cerrar', text: '✕', onclick: closeDetail }));

    const grid = h('div', { class: 'd-grid2' },
      h('div', { class: 'd-fld' }, h('span', { class: 'd-lab', text: 'Servicio' }), h('div', { class: 'd-val', text: m.servicio || '—' })),
      h('div', { class: 'd-fld' }, h('span', { class: 'd-lab', text: 'WhatsApp' }),
        m.telefono
          ? h('div', { class: 'd-val d-copy' }, h('span', { text: intlPhone(m.telefono) }), copyBtn(intlPhone(m.telefono), 'Teléfono'))
          : h('div', { class: 'd-val d-none', text: 'No indicado' })));

    const cuerpo = h('div', { class: 'd-fld' }, h('span', { class: 'd-lab', text: 'Mensaje del cliente' }),
      h('div', { class: 'd-msg', text: m.mensaje || 'Sin mensaje' }));

    const e = m.estado || 'pendiente';
    const estado = h('div', { class: 'd-fld' }, h('span', { class: 'd-lab', text: 'Estado del proyecto' }),
      h('div', { class: 'estado-sel' },
        ebtn('ebtn-pendiente', '⏳', 'Pendiente', 'pendiente', e === 'pendiente'),
        ebtn('ebtn-proceso', '⚙️', 'En proceso', 'proceso', e === 'proceso'),
        ebtn('ebtn-completado', '✅', 'Completado', 'completado', e === 'completado')));

    const acts = h('div', { class: 'detail-acts' },
      h('button', { type: 'button', class: 'mbtn mbtn-read', text: m.leido ? '↩ Marcar sin leer' : '✓ Marcar leído', onclick: () => patch(m.id, { leido: !m.leido }) }),
      h('button', { type: 'button', class: 'mbtn mbtn-del', text: '🗑 Eliminar', onclick: del }));

    const vinculo = !m.user_id
      ? h('p', { class: 'd-link pend', text: '🔗 Este cliente aún no tiene cuenta. La solicitud aparecerá en su historial cuando inicie sesión en la web con ' + (m.email || 'su correo') + '.' })
      : (ORIGEN[m.origen] ? h('p', { class: 'd-link ok', text: '✓ Llegó por ' + ORIGEN[m.origen].txt + ' y está vinculada a la cuenta del cliente.' }) : null);

    return h('div', {}, head, vinculo, grid, cuerpo, estado, renderReply(m), acts);
  }

  function refreshDetail() {
    const m = all.find(x => x.id === curId);
    const inline = $('#detailPanel'), empty = $('#detailEmpty'), body = $('#modalBody');
    if (!m) {
      inline.hidden = true; inline.replaceChildren();
      if (empty) empty.hidden = false;
      if (body) body.replaceChildren();
      if (modal().open) modal().close();
      return;
    }
    const el = buildDetail(m);
    if (mq.matches) { if (body) body.replaceChildren(el); }
    else { inline.replaceChildren(el); inline.hidden = false; if (empty) empty.hidden = true; }
  }

  async function selectReq(id) {
    curId = id;
    render();
    refreshDetail();
    if (mq.matches && !modal().open) modal().showModal();
    const m = all.find(x => x.id === id);
    if (m && !m.leido) await patch(id, { leido: true }, false);
  }

  function closeDetail() {
    if (modal().open) modal().close();
    curId = null;
    render(); refreshDetail();
  }

  /* Devuelve true solo si la BD confirmó el cambio (una fila afectada) */
  async function patch(id, data, showT = true) {
    const { data: rows, error } = await sb.from('mensajes').update(data).eq('id', id).select('id');
    if (error || !rows || !rows.length) { toast('No se pudo guardar', 'err'); return false; }
    const i = all.findIndex(m => m.id === id);
    if (i >= 0) all[i] = { ...all[i], ...data };
    render(); refreshDetail();
    if (showT) toast('Guardado');
    return true;
  }

  async function setEstado(e) {
    if (curId == null) return;
    if (!await patch(curId, { estado: e }, false)) return;
    toast('Estado: ' + { pendiente: '⏳ Pendiente', proceso: '⚙️ En proceso', completado: '✅ Completado' }[e]);
  }

  async function del() {
    const m = all.find(x => x.id === curId);
    if (!m || !confirm('¿Eliminar esta solicitud?')) return;
    const { error } = await sb.from('mensajes').delete().eq('id', m.id);
    if (error) { toast('No se pudo eliminar', 'err'); return; }
    all = all.filter(x => x.id !== m.id);
    curId = null;
    if (modal().open) modal().close();
    render(); refreshDetail(); toast('Eliminado');
  }

  /* ── respuestas (idioma por prefijo telefónico) ── */
  const IDIOMAS = {
    '+57': 'ES', '+52': 'ES', '+54': 'ES', '+56': 'ES', '+51': 'ES', '+58': 'ES', '+593': 'ES',
    '+591': 'ES', '+595': 'ES', '+598': 'ES', '+507': 'ES', '+506': 'ES', '+502': 'ES',
    '+503': 'ES', '+504': 'ES', '+505': 'ES', '+1809': 'ES', '+34': 'ES',
    '+1': 'EN', '+44': 'EN', '+61': 'EN', '+91': 'EN', '+971': 'EN', '+81': 'EN', '+82': 'EN', '+86': 'EN',
    '+55': 'PT', '+351': 'PT',
    '+33': 'FR', '+49': 'DE', '+39': 'IT', '+31': 'NL'
  };

  /* Número en formato internacional (+57…). Si llegó sin indicativo (p. ej. escrito en
     Telegram como «300 123 4567»), un celular colombiano de 10 dígitos se toma como +57. */
  function intlPhone(tel) {
    const t = String(tel || '').trim(), d = t.replace(/\D/g, '');
    if (!d) return '';
    if (!t.startsWith('+') && d.length === 10 && d[0] === '3') return '+57' + d;
    return '+' + d;
  }

  function detectLang(raw) {
    const tel = intlPhone(raw);
    if (!tel) return 'ES';
    const codes = Object.keys(IDIOMAS).sort((a, b) => b.length - a.length);
    for (const c of codes) { if (tel.startsWith(c)) return IDIOMAS[c]; }
    return 'EN';
  }

  function buildMsg(lang, n, s) {
    const asesoria = s === 'No sé, necesito asesoría';
    const msgs = {
      ES: {
        wa: asesoria
          ? `¡Hola ${n}! 👋 Soy Oscar de *DevPro Solutions* y me alegra mucho que hayas dado este paso. 😊\n\nEntiendo perfectamente que a veces no se sabe exactamente qué se necesita — ¡para eso estoy yo! Cuéntame sobre tu negocio, tu idea o el problema que quieres resolver, y juntos encontraremos la solución perfecta para ti.\n\n¡Tu proyecto me importa y con gusto te guío en todo el camino! 💜🚀`
          : `¡Hola ${n}! 👋 Soy Oscar de *DevPro Solutions* y me alegra que hayas confiado en nosotros. 😊\n\nYa revisé tu solicitud de *${s}* y estoy listo para ayudarte a hacerlo realidad. Cuéntame más detalles sobre tu proyecto para poder darte la mejor propuesta a tu medida.\n\n¡Vamos a construir algo increíble juntos! 🚀✨`,
        email: asesoria
          ? `¡Hola ${n}!\n\nSoy Oscar de DevPro Solutions. Me alegra que hayas dado este paso. Entiendo que a veces no se sabe exactamente qué se necesita — para eso estoy yo. Cuéntame sobre tu negocio o idea y juntos encontramos la mejor solución.\n\n¡Con gusto te guío!`
          : `¡Hola ${n}!\n\nSoy Oscar de DevPro Solutions. Recibí tu solicitud de ${s} y estoy listo para ayudarte. Cuéntame más detalles de tu proyecto.\n\n¡Vamos a hacerlo realidad!`
      },
      EN: {
        wa: asesoria
          ? `Hey ${n}! 👋 This is Oscar from *DevPro Solutions* and I'm glad you reached out! 😊\n\nNot knowing exactly what you need is totally fine — that's what I'm here for! Tell me about your business or idea and together we'll find the perfect solution.\n\nYour project matters to me! 💜🚀`
          : `Hey ${n}! 👋 This is Oscar from *DevPro Solutions* and I'm glad you reached out! 😊\n\nI've reviewed your request for *${s}* and I'm ready to help make it happen! Tell me more about your project so I can put together the best proposal for you.\n\nLet's build something amazing! 🚀✨`,
        email: asesoria
          ? `Hey ${n}!\n\nThis is Oscar from DevPro Solutions. Not knowing what you need is totally fine — I'm here to help! Tell me about your business and we'll figure it out together.`
          : `Hey ${n}!\n\nThis is Oscar from DevPro Solutions. I received your request for ${s} and I'm ready to help. Tell me more about your project!`
      },
      PT: {
        wa: asesoria
          ? `Olá ${n}! 👋 Sou Oscar da *DevPro Solutions* e fico feliz que tenha dado esse passo! 😊\n\nNão saber exatamente o que precisa é completamente normal — estou aqui para isso! Me conte sobre o seu negócio ou ideia e juntos encontramos a solução perfeita.\n\nSeu projeto é importante para mim! 💜🚀`
          : `Olá ${n}! 👋 Sou Oscar da *DevPro Solutions* e fico feliz pela sua confiança! 😊\n\nJá analisei seu pedido de *${s}* e estou pronto para ajudar. Me conte mais detalhes do seu projeto!\n\nVamos construir algo incrível! 🚀✨`,
        email: asesoria
          ? `Olá ${n}!\n\nSou Oscar da DevPro Solutions. Não saber o que precisa é normal — estou aqui para isso! Me conte sobre o seu negócio.`
          : `Olá ${n}!\n\nSou Oscar da DevPro Solutions. Recebi seu pedido de ${s} e estou pronto para ajudar!`
      },
      FR: {
        wa: asesoria
          ? `Bonjour ${n} ! 👋 Je suis Oscar de *DevPro Solutions* et je suis ravi que vous ayez fait ce pas ! 😊\n\nNe pas savoir exactement ce dont vous avez besoin est tout à fait normal — c'est pour ça que je suis là ! Parlez-moi de votre projet.\n\nVotre projet m'importe ! 💜🚀`
          : `Bonjour ${n} ! 👋 Je suis Oscar de *DevPro Solutions* et je vous remercie de votre confiance ! 😊\n\nJ'ai reçu votre demande pour *${s}* et je suis prêt à vous aider. Donnez-moi plus de détails !\n\nConstruisons quelque chose d'incroyable ! 🚀✨`,
        email: asesoria
          ? `Bonjour ${n} !\n\nJe suis Oscar de DevPro Solutions. Ne pas savoir ce dont vous avez besoin est normal. Parlez-moi de votre projet !`
          : `Bonjour ${n} !\n\nJe suis Oscar de DevPro Solutions. J'ai reçu votre demande pour ${s}. Donnez-moi plus de détails !`
      },
      DE: {
        wa: asesoria
          ? `Hallo ${n}! 👋 Ich bin Oscar von *DevPro Solutions* und freue mich, dass Sie diesen Schritt gemacht haben! 😊\n\nNicht zu wissen, was Sie brauchen, ist völlig normal — dafür bin ich da! Erzählen Sie mir von Ihrem Projekt.\n\nIhr Projekt liegt mir am Herzen! 💜🚀`
          : `Hallo ${n}! 👋 Ich bin Oscar von *DevPro Solutions* und danke für Ihr Vertrauen! 😊\n\nIch habe Ihre Anfrage für *${s}* erhalten und bin bereit zu helfen. Erzählen Sie mir mehr!\n\nLassen Sie uns etwas Großartiges bauen! 🚀✨`,
        email: asesoria
          ? `Hallo ${n}!\n\nIch bin Oscar von DevPro Solutions. Nicht zu wissen, was Sie brauchen, ist normal. Erzählen Sie mir von Ihrem Projekt!`
          : `Hallo ${n}!\n\nIch bin Oscar von DevPro Solutions. Ich habe Ihre Anfrage für ${s} erhalten. Erzählen Sie mir mehr!`
      }
    };
    return msgs[lang] || msgs.ES;
  }

  function renderReply(m) {
    const n = m.nombre || 'cliente', s = m.servicio || 'tu proyecto';
    const lang = detectLang(m.telefono || '');
    const msg = buildMsg(lang, n, s);
    const kids = [h('div', { class: 'lang-tag' }, 'Idioma detectado: ', h('strong', { text: lang }))];

    const digits = intlPhone(m.telefono).replace(/\D/g, '');
    if (digits.length >= 8 && digits.length <= 15) {
      const wa = h('a', {
        class: 'btn-wa', target: '_blank', rel: 'noopener noreferrer',
        href: `https://wa.me/${digits}?text=${encodeURIComponent(msg.wa)}`
      }, 'WhatsApp (' + lang + ')');
      wa.addEventListener('click', () => patch(m.id, { respondido: true }, false));
      kids.push(wa);
    } else {
      kids.push(h('p', { class: 'reply-none', text: 'Sin número de WhatsApp válido registrado' }));
    }

    if (/^[^\s@?&#%/\\]+@[^\s@?&#%/\\]+\.[^\s@?&#%/\\]+$/.test(m.email || '')) {
      const em = h('a', {
        class: 'btn-email',
        href: `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Re: Tu solicitud — DevPro Solutions')}&body=${encodeURIComponent(msg.email)}`
      }, '✉️ Email (' + lang + ')');
      em.addEventListener('click', () => patch(m.id, { respondido: true }, false));
      kids.push(em);
    }
    return h('div', { class: 'reply-section' }, h('div', { class: 'reply-label', text: 'Responder al cliente' }), kids);
  }

  /* ── configuración ── */
  /* Año del pie: "manual:AAAA" = fijado a mano; cualquier otro valor = automático */
  const anioActual = () => Temas.hoy().slice(0, 4);
  function pintarAnio(valor) {
    const m = /^manual:(\d{4})$/.exec(valor || ''), s = $('#yearEstado'), y = m ? m[1] : anioActual();
    $('#inputYear').value = y;
    $('#autoYear').hidden = !m;
    s.className = 'toggle-status ' + (m ? 'off' : 'on');
    s.textContent = m ? `✏️ Manual: fijo en ${y}, no cambia solo` : `🟢 Automático: ahora muestra ${y}`;
  }
  async function loadYear() {
    const { data, error } = await sb.from('configuracion').select('valor').eq('clave', 'footer_año').maybeSingle();
    if (error) { $('#yearEstado').textContent = 'No se pudo leer el año guardado'; return; }
    pintarAnio(data && data.valor);
  }
  /* Actualiza la clave; si la fila no existía, la crea. true solo si la BD confirmó. */
  async function setCfg(clave, valor) {
    const up = await sb.from('configuracion').update({ valor }).eq('clave', clave).select('clave');
    if (up.error) return false;
    if (up.data && up.data.length) return true;
    const ins = await sb.from('configuracion').insert({ clave, valor });
    return !ins.error;
  }
  async function saveYear() {
    const val = $('#inputYear').value.trim();
    if (!/^20[2-9]\d$/.test(val)) { toast('Año inválido (entre 2020 y 2099)', 'err'); return; }
    if (!await setCfg('footer_año', 'manual:' + val)) { toast('No se pudo guardar el año', 'err'); return; }
    pintarAnio('manual:' + val);
    toast('Año fijado en ' + val);
  }
  async function autoYear() {
    if (!await setCfg('footer_año', anioActual())) { toast('No se pudo guardar el año', 'err'); return; }
    pintarAnio('');
    toast('El año vuelve a actualizarse solo');
  }
  async function loadDisp() {
    const { data } = await sb.from('configuracion').select('valor').eq('clave', 'disponible').maybeSingle();
    const d = data ? data.valor === 'true' : false;
    $('#toggleDisponible').checked = d;
    statusDisp(d);
  }
  function statusDisp(d) {
    const s = $('#toggleStatusText');
    s.className = 'toggle-status ' + (d ? 'on' : 'off');
    s.textContent = d ? '🟢 Disponible' : '⭕ No disponible';
  }
  async function saveDisp(checked) {
    statusDisp(checked);
    if (!await setCfg('disponible', checked ? 'true' : 'false')) {
      $('#toggleDisponible').checked = !checked; statusDisp(!checked);
      toast('No se pudo guardar la disponibilidad', 'err');
      return;
    }
    toast(checked ? '🟢 Apareces como disponible' : '⭕ No disponible');
  }

  /* ── WhatsApp de contacto (botón flotante de la web) ── */
  async function loadWa() {
    const { data } = await sb.from('configuracion').select('valor').eq('clave', 'whatsapp').maybeSingle();
    $('#inputWa').value = data && data.valor ? data.valor : '';
  }
  async function saveWa() {
    const digits = $('#inputWa').value.replace(/\D/g, '');
    if (digits && (digits.length < 8 || digits.length > 15)) { toast('Número no válido: usa código de país + número (8 a 15 dígitos)', 'err'); return; }
    if (!await setCfg('whatsapp', digits)) { toast('No se pudo guardar el número', 'err'); return; }
    $('#inputWa').value = digits;
    toast(digits ? '💬 Botón de WhatsApp activado en la web' : 'Botón de WhatsApp oculto');
  }

  /* ── agregar cliente: solicitud que llegó por WhatsApp u otro medio ── */
  const clDlg = () => $('#clientDlg');
  const clErr = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t || ''; };
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let clSending = false;

  function openClient() {
    ['clEmailErr', 'clSrvErr', 'clMsgErr'].forEach(id => clErr(id, ''));
    const d = clDlg();
    if (!d.open) d.showModal();
    $('#cl-nombre').focus();
  }

  async function submitClient(e) {
    e.preventDefault();
    if (clSending) return;
    const nombre = $('#cl-nombre').value.trim();
    const email = $('#cl-email').value.trim().toLowerCase();
    const servicio = $('#cl-servicio').value;
    const mensaje = $('#cl-mensaje').value.trim();
    const n = $('#cl-telefono').value.replace(/\D/g, '').replace(/^0+/, '');
    ['clEmailErr', 'clSrvErr', 'clMsgErr'].forEach(id => clErr(id, ''));
    let first = null;
    if (!EMAIL_RE.test(email)) { clErr('clEmailErr', 'Escribe un correo válido: es el que usará para iniciar sesión'); first = first || '#cl-email'; }
    if (!servicio) { clErr('clSrvErr', 'Elige el servicio'); first = first || '#cl-servicio'; }
    if (mensaje.length < 5) { clErr('clMsgErr', 'Escribe un resumen de lo que necesita'); first = first || '#cl-mensaje'; }
    if (first) { $(first).focus(); return; }

    const btn = $('#clSubmit');
    clSending = true; btn.disabled = true; btn.textContent = 'Registrando…';
    try {
      const { data, error } = await sb.from('mensajes').insert({
        nombre, email, servicio, mensaje,
        telefono: n ? $('#cl-pais').value + n : '',
        estado: $('#cl-estado').value, leido: true, respondido: true, origen: 'whatsapp'
      }).select('*');
      if (error) {
        toast(/EMAIL_INVALIDO/.test(error.message || '') ? 'El correo no es válido' : 'No se pudo registrar. ¿Ejecutaste el SQL actualizado en Supabase?', 'err');
        return;
      }
      const row = data && data[0];
      if (row && !all.some(m => m.id === row.id)) all.unshift(row);
      $('#clientForm').reset();
      clDlg().close();
      if (row) {
        toast(row.user_id
          ? `✓ Registrada: ya aparece en el historial de ${row.email}`
          : `✓ Registrada: le aparecerá a ${row.email} cuando inicie sesión`);
        filter = 'todos'; search = ''; $('#search').value = '';
        document.querySelectorAll('.seg-btn').forEach(x => { const on = x.dataset.filter === 'todos'; x.classList.toggle('active', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        selectReq(row.id);
      } else {
        toast('✓ Solicitud registrada');
        loadMsgs();
      }
    } catch {
      toast('No se pudo registrar. Revisa tu conexión.', 'err');
    } finally {
      clSending = false; btn.disabled = false; btn.textContent = 'Registrar solicitud →';
    }
  }

  /* ── mini apps: publicar, editar y eliminar ── */
  async function loadApps() {
    const { data, error } = await sb.from('apps').select('*').order('created_at', { ascending: false });
    if (error) {
      $('#appListAdmin').replaceChildren(h('p', { class: 'aa-note', text: 'No se pudieron cargar las apps.' }));
      return;
    }
    apps = data || [];
    renderApps();
  }

  const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

  function renderApps() {
    const c = $('#appListAdmin');
    $('#appCount').textContent = apps.length ? `${apps.length} app${apps.length === 1 ? '' : 's'} en la web` : 'Ninguna todavía';
    if (!apps.length) {
      c.replaceChildren(h('div', { class: 'app-empty' }, h('span', { 'aria-hidden': 'true', text: '📦' }),
        h('p', { text: 'Aún no has publicado apps. Usa el formulario para añadir la primera.' })));
      return;
    }
    c.replaceChildren(...apps.map(a => {
      const url = safeHttp(a.apk_url), on = a.disponible !== false;
      const sw = h('input', { type: 'checkbox', 'aria-label': `${a.nombre}: disponible en la web` });
      sw.checked = on;
      sw.addEventListener('change', () => setAppAvailable(a, sw));
      return h('div', { class: 'app-item' + (a.id === editingApp ? ' editing' : '') + (on ? '' : ' off') },
        h('span', { class: 'ai-ico', 'aria-hidden': 'true' }, App.appIcon(a.emoji)),
        h('div', { class: 'ai-info' },
          h('b', { text: a.nombre }),
          h('span', { class: 'ai-desc', text: a.descripcion || 'Sin descripción' }),
          url ? h('a', { class: 'ai-link', href: url, target: '_blank', rel: 'noopener noreferrer', text: '↗ ' + hostOf(url) }) : null,
          h('div', { class: 'ai-state' },
            h('label', { class: 'switch sm' }, sw, h('span', { class: 'slider' })),
            h('span', { class: 'ai-state-txt' + (on ? ' on' : ''), text: on ? 'Disponible en la web' : 'No disponible' }))),
        h('div', { class: 'ai-acts' },
          h('button', { type: 'button', class: 'btn-tb', text: 'Editar', 'aria-label': `Editar ${a.nombre}`, onclick: () => startEdit(a) }),
          h('button', { type: 'button', class: 'btn-tb danger', text: 'Eliminar', 'aria-label': `Eliminar ${a.nombre}`, onclick: () => delApp(a) })));
    }));
  }

  /* Disponible / no disponible: se guarda al momento y la web se actualiza sola */
  async function setAppAvailable(a, sw) {
    const on = sw.checked;
    sw.disabled = true;
    const { data, error } = await sb.from('apps').update({ disponible: on }).eq('id', a.id).select('id');
    sw.disabled = false;
    if (error || !data || !data.length) {
      sw.checked = !on;
      toast(/disponible/.test(error?.message || '') ? 'Falta ejecutar el SQL actualizado (columna «disponible»)' : 'No se pudo cambiar la disponibilidad', 'err');
      return;
    }
    a.disponible = on;
    renderApps();
    toast(on ? `✓ «${a.nombre}» disponible en la web` : `«${a.nombre}» marcada como no disponible`);
  }

  const APP_FIELDS = ['#appName', '#appEmoji', '#appDesc', '#appUrl'];

  function startEdit(a) {
    editingApp = a.id;
    $('#appName').value = a.nombre || '';
    $('#appEmoji').value = a.emoji || '';
    $('#appDesc').value = a.descripcion || '';
    $('#appUrl').value = a.apk_url || '';
    $('#appFormTitle').textContent = `Editando «${a.nombre}»`;
    $('#addAppBtn').textContent = '💾 Guardar cambios';
    $('#cancelEditBtn').hidden = false;
    $('#appFormPanel').classList.add('is-editing');
    renderApps();
    $('#appFormPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('#appName').focus({ preventScroll: true });
  }

  function resetAppForm() {
    editingApp = null;
    APP_FIELDS.forEach(s => { $(s).value = ''; });
    $('#appFormTitle').textContent = 'Publicar una app';
    $('#addAppBtn').textContent = '➕ Añadir app';
    $('#cancelEditBtn').hidden = true;
    $('#appFormPanel').classList.remove('is-editing');
    renderApps();
  }

  async function saveApp() {
    const btn = $('#addAppBtn');
    if (btn.disabled) return;
    const nombre = $('#appName').value.trim();
    const emoji = $('#appEmoji').value.trim();
    const desc = $('#appDesc').value.trim();
    const apk = safeHttp($('#appUrl').value.trim());
    if (!nombre) { toast('El nombre es obligatorio', 'err'); $('#appName').focus(); return; }
    if (!apk) { toast('La URL del APK debe ser una dirección https válida', 'err'); $('#appUrl').focus(); return; }
    const row = { nombre, emoji: emoji || '📱', descripcion: desc, apk_url: apk };
    btn.disabled = true;
    try {
      if (editingApp != null) {
        const { data, error } = await sb.from('apps').update(row).eq('id', editingApp).select('id');
        if (error || !data || !data.length) { toast('No se pudieron guardar los cambios', 'err'); return; }
        toast('App actualizada');
      } else {
        const { error } = await sb.from('apps').insert({ ...row, created_at: new Date().toISOString() });
        if (error) { toast('No se pudo añadir la app', 'err'); return; }
        toast('App añadida');
      }
      resetAppForm();
      loadApps();
    } finally {
      btn.disabled = false;
    }
  }

  async function delApp(a) {
    if (!confirm(`¿Eliminar «${a.nombre}»? Dejará de aparecer en la web.`)) return;
    const { error } = await sb.from('apps').delete().eq('id', a.id);
    if (error) { toast('No se pudo eliminar la app', 'err'); return; }
    if (editingApp === a.id) resetAppForm();
    toast('App eliminada');
    loadApps();
  }

  /* ── realtime (una sola vez, solo admin) ── */
  function realtime() {
    if (channel) return;
    channel = sb.channel('msgs_rt')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensajes' }, p => {
        if (all.some(m => m.id === p.new.id)) return;
        all.unshift(p.new);
        render();
        toast('📩 Nuevo mensaje de ' + (p.new.nombre || 'alguien'));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'mensajes' }, p => {
        const i = all.findIndex(m => m.id === p.new.id);
        if (i < 0) return;
        all[i] = { ...all[i], ...p.new };
        render(); refreshDetail();
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'mensajes' }, p => {
        const id = p.old && p.old.id;
        if (id == null || !all.some(m => m.id === id)) return;
        all = all.filter(m => m.id !== id);
        if (curId === id) curId = null;
        render(); refreshDetail();
      })
      .subscribe();
  }

  /* ── vistas y navegación ── */
  const TITLES = {
    solicitudes: { t: 'Solicitudes', s: 'Gestiona los mensajes de tus clientes' },
    apps: { t: 'Mini Apps', s: 'Publica apps Android para tus clientes' },
    config: { t: 'Configuración', s: 'Año del footer, disponibilidad, WhatsApp y temas' }
  };
  function showView(v) {
    document.querySelectorAll('.view').forEach(s => { s.hidden = s.dataset.view !== v; });
    document.querySelectorAll('.side-link[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === v));
    const t = TITLES[v] || TITLES.solicitudes;
    $('#viewTitle').textContent = t.t; $('#viewSub').textContent = t.s;
    App.closeSide();
    scrollTo({ top: 0 });
  }

  function wire() {
    if (wired) return;
    wired = true;
    $('#logout').addEventListener('click', async () => { await sb.auth.signOut(); location.href = 'index.html'; });
    document.querySelectorAll('.side-link[data-view]').forEach(b => b.addEventListener('click', () => showView(b.dataset.view)));

    document.querySelectorAll('.seg-btn').forEach(x => x.setAttribute('aria-pressed', x.classList.contains('active') ? 'true' : 'false'));
    document.querySelectorAll('.seg-btn').forEach(b => b.addEventListener('click', () => {
      filter = b.dataset.filter;
      document.querySelectorAll('.seg-btn').forEach(x => {
        x.classList.toggle('active', x === b);
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      render();
    }));
    $('#search').addEventListener('input', e => { search = e.target.value.trim(); render(); });
    /* Atajo: "/" enfoca la búsqueda (si no se está escribiendo en otro campo) */
    document.addEventListener('keydown', e => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      const s = $('#search');
      if (typing || !s || s.closest('[hidden]') || document.querySelector('dialog[open]')) return;
      e.preventDefault(); s.focus();
    });
    $('#saveYear').addEventListener('click', saveYear);
    $('#autoYear').addEventListener('click', autoYear);
    $('#inputYear').addEventListener('keydown', e => { if (e.key === 'Enter') saveYear(); });
    $('#toggleDisponible').addEventListener('change', e => saveDisp(e.target.checked));
    $('#saveWa').addEventListener('click', saveWa);
    $('#inputWa').addEventListener('keydown', e => { if (e.key === 'Enter') saveWa(); });
    $('#addClientBtn').addEventListener('click', openClient);
    $('#clientClose').addEventListener('click', () => clDlg().close());
    $('#clientForm').addEventListener('submit', submitClient);
    /* el error de cada campo se borra en cuanto se corrige */
    [['#cl-email', 'clEmailErr'], ['#cl-servicio', 'clSrvErr'], ['#cl-mensaje', 'clMsgErr']].forEach(([sel, err]) =>
      $(sel).addEventListener(sel === '#cl-servicio' ? 'change' : 'input', () => clErr(err, '')));
    /* clic en el fondo cierra sin borrar lo escrito */
    clDlg().addEventListener('click', e => { if (e.target === clDlg()) clDlg().close(); });
    $('#addAppBtn').addEventListener('click', saveApp);
    $('#cancelEditBtn').addEventListener('click', resetAppForm);

    /* "hace 5 min" se queda viejo: actualiza solo esos textos cada minuto (sin perder el foco) */
    setInterval(() => {
      if (document.hidden) return;
      document.querySelectorAll('.req-time[data-ts]').forEach(el => { el.textContent = fmt(el.dataset.ts); });
    }, 60000);

    const md = modal();
    md.addEventListener('click', e => { if (e.target === md) md.close(); });
    md.addEventListener('close', () => { if (mq.matches) { curId = null; render(); refreshDetail(); } });
    mq.addEventListener('change', () => {
      if (!mq.matches && modal().open) modal().close();
      refreshDetail();
    });
  }

  async function boot(user) {
    const i = info(user);
    $('#tbName').textContent = i.name;
    const ph = $('#tbPhoto'), fb = $('#tbFallback');
    if (i.photo) { ph.src = i.photo; ph.hidden = false; fb.hidden = true; }
    else { ph.hidden = true; fb.hidden = false; fb.textContent = i.name.charAt(0).toUpperCase(); }

    loadMsgs(); loadYear(); loadDisp(); loadWa(); loadApps();
    App.initTemas(setCfg);
    if (i.isAdmin) realtime();
  }

  wire();
  onUser(u => {
    if (!u) { location.href = 'index.html'; return; }
    const i = info(u);
    if (!i.isAdmin) { $('#denied').hidden = false; $('#dash').hidden = true; return; }
    if (bootId === u.id) return;
    bootId = u.id;
    $('#denied').hidden = true;
    $('#dash').hidden = false;
    boot(u);
  });
})();
