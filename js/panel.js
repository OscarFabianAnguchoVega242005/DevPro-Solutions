/* panel.js — Client Desk del usuario (DOM construido con nodos de texto)
   - Cifras, proyecto más reciente con su progreso e historial de solicitudes
   - Se actualiza en vivo cuando el equipo cambia el estado (Supabase Realtime)
   - Nueva solicitud con validación; el borrador no se pierde al cerrar */
(() => {
  'use strict';
  const { sb, $, h, toast, info, onUser, sendErrMsg, weekSeries } = App;

  const MIN_MSG = 10, MAX_MSG = 4000;
  let me = null, rows = [], bootId = null, channel = null, detailId = null, sending = false;

  const fmt = iso => iso
    ? new Date(iso).toLocaleDateString('es', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';
  const fmtShort = iso => iso ? new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  const EMAP = {
    pendiente: { cls: 'estado-pendiente', txt: 'Pendiente' },
    proceso: { cls: 'estado-proceso', txt: 'En proceso' },
    completado: { cls: 'estado-completado', txt: 'Completado' }
  };
  const STEPS = [
    { t: 'Pendiente', d: 'Recibimos tu solicitud' },
    { t: 'En proceso', d: 'Estamos trabajando en tu proyecto' },
    { t: 'Completado', d: 'Proyecto entregado y soporte activo' }
  ];
  const stepOf = e => ({ pendiente: 0, proceso: 1, completado: 2 }[e] ?? 0);
  const badge = e => { const x = EMAP[e] || EMAP.pendiente; return h('span', { class: `estado ${x.cls}`, text: x.txt }); };

  /* ── datos ── */
  async function load() {
    if (!me) return;
    /* Vincula a esta cuenta las solicitudes que el equipo registró con su correo
       (p. ej. cuando escribió por WhatsApp). Si la función no existe, se ignora. */
    try { await sb.rpc('claim_mensajes'); } catch { /* sin efecto */ }
    const { data, error } = await sb.from('mensajes').select('*').eq('user_id', me.id).order('created_at', { ascending: false });
    if (error) {
      toast('No se pudieron cargar tus solicitudes', 'err');
      $('#solList').replaceChildren(h('div', { class: 'empty-list', text: 'No se pudieron cargar tus solicitudes. Recarga la página para intentarlo de nuevo.' }));
      return;
    }
    rows = data || [];
    render();
  }

  /* Cambios en vivo de MIS solicitudes (RLS solo deja ver las propias) */
  function live() {
    if (channel || !me) return;
    channel = sb.channel('mis-solicitudes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'mensajes', filter: `user_id=eq.${me.id}` }, p => {
        if (p.eventType === 'INSERT') {
          if (!rows.some(r => r.id === p.new.id)) rows.unshift(p.new);
        } else if (p.eventType === 'UPDATE') {
          const i = rows.findIndex(r => r.id === p.new.id);
          if (i < 0) return;
          const antes = rows[i].estado;
          rows[i] = { ...rows[i], ...p.new };
          if (p.new.estado && p.new.estado !== antes) {
            toast(`«${rows[i].servicio || 'Tu solicitud'}» ahora está: ${(EMAP[p.new.estado] || EMAP.pendiente).txt}`);
          }
        } else if (p.eventType === 'DELETE') {
          rows = rows.filter(r => r.id !== (p.old && p.old.id));
        }
        render();
        const dlg = $('#detail');
        if (dlg.open && detailId != null) {
          const s = rows.find(r => r.id === detailId);
          if (s) fillDetail(s); else dlg.close();
        }
      })
      .subscribe();
  }

  /* ── cifras ── */
  function renderStats() {
    const total = rows.length;
    const proceso = rows.filter(s => s.estado === 'proceso').length;
    const comp = rows.filter(s => s.estado === 'completado').length;
    const espera = rows.filter(s => !s.estado || s.estado === 'pendiente').length;
    $('#statTotal').textContent = total;
    $('#statProceso').textContent = proceso;
    $('#statCompletado').textContent = comp;
    $('#statEspera').textContent = espera;

    const [prev, cur] = weekSeries(rows, 2).map(w => w.count), diff = cur - prev;
    const t = $('#statTotalChip');
    t.className = 'kpi-chip' + (diff > 0 ? ' up' : diff < 0 ? ' down' : '');
    t.textContent = cur ? `${cur} esta semana` : 'ninguna esta semana';
    $('#statProcesoChip').textContent = `${proceso} activo${proceso === 1 ? '' : 's'}`;
    const c = $('#statCompletadoChip');
    c.className = 'kpi-chip' + (comp ? ' up' : '');
    c.textContent = total ? `${Math.round(comp / total * 100)}% del total` : '—';
    $('#statEsperaChip').textContent = `${espera} sin iniciar`;

    const sc = $('#sideCount');
    if (sc) { sc.textContent = String(total); sc.hidden = !total; }
  }

  /* ── proyecto más reciente ── */
  function renderLatest() {
    const box = $('#latest');
    if (!box) return;
    const s = rows[0];
    box.hidden = !s;
    if (!s) return;
    const i = stepOf(s.estado), done = s.estado === 'completado';
    $('#latestSrv').textContent = s.servicio || 'Solicitud general';
    $('#latestDate').textContent = s.created_at ? 'Enviada el ' + fmtShort(s.created_at) : '';
    $('#latestBadge').replaceChildren(badge(s.estado || 'pendiente'));
    $('#latestTrack').replaceChildren(...STEPS.map((st, j) => {
      const ok = j < i || (j === i && done);
      return h('li', { class: 'trk' + (ok ? ' done' : '') + (j === i && !done ? ' cur' : ''), 'aria-current': j === i ? 'step' : null },
        h('span', { class: 'trk-dot', 'aria-hidden': 'true', text: ok ? '✓' : String(j + 1) }),
        h('span', { class: 'trk-t' }, h('b', { text: st.t }), h('span', { text: st.d })));
    }));
    const r = $('#latestReply');
    r.textContent = s.respondido ? '✓ El equipo ya se puso en contacto contigo' : '⏳ Te contactaremos pronto';
    r.classList.toggle('si', !!s.respondido);
  }

  /* Barra de 3 pasos de cada tarjeta */
  const progress = e => {
    const i = stepOf(e), done = e === 'completado';
    return h('div', { class: 'prog', 'aria-hidden': 'true' },
      STEPS.map((_, j) => h('span', { class: 'prog-seg' + (j < i || (j === i && done) ? ' on' : '') + (j === i && !done ? ' cur' : '') })));
  };

  /* ── historial ── */
  function render() {
    renderStats();
    renderLatest();
    const list = $('#solList');
    if (!rows.length) {
      list.replaceChildren(h('div', { class: 'empty-state' },
        h('div', { class: 'empty-icon', text: '📭' }),
        h('h3', { text: 'Aún no tienes solicitudes' }),
        h('p', { text: 'Envía tu primera solicitud y podrás ver el progreso aquí.' }),
        h('button', { type: 'button', class: 'btn-new', text: '+ Nueva solicitud', onclick: openNew })));
      return;
    }
    list.replaceChildren(...rows.map(card));
  }

  function card(s) {
    const e = s.estado || 'pendiente';
    return h('button', {
      type: 'button', class: 'sol-card',
      'aria-label': `${s.servicio || 'Solicitud general'}, ${(EMAP[e] || EMAP.pendiente).txt}. Ver detalle`,
      onclick: () => openDetail(s.id)
    },
      h('div', { class: 'sol-top' },
        h('div', {},
          h('div', { class: 'sol-servicio', text: s.servicio || 'Solicitud general' }),
          h('div', { class: 'sol-fecha' }, fmt(s.created_at),
            s.origen === 'whatsapp' ? h('span', { class: 'rtag wa', text: 'Vía WhatsApp' })
              : s.origen === 'telegram' ? h('span', { class: 'rtag tg', text: 'Vía Telegram' }) : null)),
        badge(e)),
      h('div', { class: 'sol-mensaje', text: s.mensaje || 'Sin descripción' }),
      progress(e),
      h('div', { class: 'sol-footer' },
        h('span', { class: 'sol-respondido' + (s.respondido ? ' si' : ''), text: s.respondido ? '✓ Ya te contactaron' : '⏳ Esperando respuesta' }),
        h('span', { class: 'sol-ver', text: 'Ver detalle →' })));
  }

  /* ── detalle ── */
  function timeline(estado) {
    const idx = stepOf(estado);
    return h('div', { class: 'tl' }, STEPS.map((s, i) => h('div', { class: 'tl-step' + (i <= idx ? ' done' : '') },
      h('div', { class: 'tl-dot', text: String(i + 1) }),
      h('div', { class: 'tl-body' }, h('b', { text: s.t }), h('span', { text: s.d })))));
  }

  function fillDetail(s) {
    $('#mServicio').textContent = s.servicio || 'Solicitud general';
    $('#mEstado').replaceChildren(badge(s.estado || 'pendiente'));
    $('#mTimeline').replaceChildren(timeline(s.estado || 'pendiente'));
    $('#mFecha').textContent = fmt(s.created_at);
    $('#mTel').textContent = s.telefono || '—';
    $('#mTelWrap').hidden = !s.telefono;
    $('#mMensaje').textContent = s.mensaje || 'Sin mensaje';
    const r = $('#mRespondido');
    r.textContent = s.respondido
      ? '✅ El equipo ya se ha puesto en contacto contigo.'
      : '⏳ Aún no te han contactado. Te responderán pronto.';
    r.classList.toggle('ok', !!s.respondido);
  }

  function openDetail(id) {
    const s = rows.find(r => r.id === id);
    if (!s) return;
    detailId = id;
    fillDetail(s);
    const d = $('#detail');
    if (!d.open) d.showModal();
  }

  /* ── nueva solicitud ── */
  const nf = $('#newForm'), nsSrv = $('#ns-servicio'), nsMsg = $('#ns-mensaje'), nsCount = $('#nsCount'), btn = $('#btnEnviar');
  const setErr = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t || ''; };
  const updCount = () => { nsCount.textContent = `${nsMsg.value.length} / ${MAX_MSG}`; };

  function openNew() {
    if (!me) return;
    App.closeSide();
    const i = info(me);
    $('#fmName').textContent = i.name;
    $('#fmEmail').textContent = me.email;
    const ph = $('#fmPhoto'), fb = $('#fmFallback');
    if (i.photo) { ph.src = i.photo; ph.hidden = false; fb.hidden = true; }
    else { ph.hidden = true; fb.hidden = false; fb.textContent = i.name.charAt(0).toUpperCase(); }
    const d = $('#newDialog');
    if (!d.open) d.showModal();
    (nsSrv.value ? nsMsg : nsSrv).focus();
  }

  /* Cerrar NO borra lo escrito: el borrador se mantiene hasta que se envía */
  const closeNew = () => $('#newDialog').close();

  nsMsg.addEventListener('input', () => { updCount(); if (nsMsg.value.trim().length >= MIN_MSG) setErr('nsMsgErr', ''); });
  nsSrv.addEventListener('change', () => { if (nsSrv.value) setErr('nsSrvErr', ''); });

  nf.addEventListener('submit', async e => {
    e.preventDefault();
    if (!me || sending) return;
    const servicio = nsSrv.value, texto = nsMsg.value.trim();
    setErr('nsSrvErr', ''); setErr('nsMsgErr', '');
    let bad = false;
    if (!servicio) { setErr('nsSrvErr', 'Elige el servicio que necesitas'); bad = true; }
    if (texto.length < MIN_MSG) { setErr('nsMsgErr', `Cuéntame un poco más (mínimo ${MIN_MSG} caracteres)`); bad = true; }
    if (bad) { (servicio ? nsMsg : nsSrv).focus(); return; }

    sending = true;
    btn.disabled = true; btn.textContent = 'Enviando…';
    try {
      /* El servidor (trigger) fija nombre, email, foto, fecha y estado desde la sesión */
      const i = info(me);
      const n = $('#ns-telefono').value.replace(/\D/g, '').replace(/^0+/, '');
      const { error } = await sb.from('mensajes').insert({
        user_id: me.id, nombre: i.name, email: me.email, foto: i.photo,
        telefono: n ? $('#ns-pais').value + n : '', servicio, mensaje: texto,
        estado: 'pendiente', leido: false, respondido: false, created_at: new Date().toISOString()
      });
      if (error) { toast(sendErrMsg(error), 'err'); return; }
      nf.reset(); updCount();
      closeNew();
      toast('¡Solicitud enviada! Te responderemos pronto.');
      load();
    } catch {
      toast(sendErrMsg(null), 'err');
    } finally {
      sending = false;
      btn.disabled = false; btn.textContent = 'Enviar solicitud →';
    }
  });

  /* ── eventos ── */
  $('#logout').addEventListener('click', async () => { await sb.auth.signOut(); location.href = 'index.html'; });
  $('#btnNew').addEventListener('click', openNew);
  $('#sideNew').addEventListener('click', openNew);
  $('#latestOpen').addEventListener('click', () => { if (rows[0]) openDetail(rows[0].id); });
  $('#newClose').addEventListener('click', closeNew);
  $('#detailClose').addEventListener('click', () => $('#detail').close());
  $('#detail').addEventListener('close', () => { detailId = null; });

  const nd = $('#newDialog');
  nd.addEventListener('click', e => { if (e.target === nd) closeNew(); });
  const dd = $('#detail');
  dd.addEventListener('click', e => { if (e.target === dd) dd.close(); });

  /* ── tema de temporada: el mismo que la web, también en vivo ── */
  async function loadTema() {
    const { data, error } = await sb.from('configuracion').select('valor').eq('clave', 'tema').maybeSingle();
    if (!error && window.TemaWeb) TemaWeb.recibir(data ? data.valor : null);
  }
  loadTema();
  sb.channel('tema-panel')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'configuracion' }, loadTema)
    .subscribe();

  onUser(u => {
    if (!u) { location.href = 'index.html'; return; }
    if (bootId === u.id) return;
    bootId = u.id; me = u;
    const i = info(u);
    $('#userName').textContent = i.name;
    const ph = $('#userPhoto'), fb = $('#userFallback');
    if (i.photo) { ph.src = i.photo; ph.hidden = false; fb.hidden = true; }
    else { ph.hidden = true; fb.hidden = false; fb.textContent = i.name.charAt(0).toUpperCase(); }
    $('#dash').hidden = false;
    load();
    live();
  });
})();
