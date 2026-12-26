/* index.js — lógica de la página pública */
(() => {
  'use strict';
  const { sb, $, h, toast, safeHttp, info, onUser, sendErrMsg } = App;
  let me = null;

  /* Hero: revelado palabra por palabra (cada span lleva --i para el retraso escalonado) */
  (() => {
    const title = $('.hero h1');
    if (!title) return;
    const words = [];
    title.childNodes.forEach(node => {
      if (node.nodeType === Node.TEXT_NODE) {
        node.textContent.split(/\s+/).filter(Boolean).forEach(w => words.push(h('span', { class: 'w', text: w })));
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        words.push(h('span', { class: 'w' }, h(node.tagName.toLowerCase(), { text: node.textContent })));
      }
    });
    title.replaceChildren();
    words.forEach((w, i) => {
      w.style.setProperty('--i', String(i));
      title.append(w);
      if (i < words.length - 1) title.append(' ');
    });
  })();

  async function login() {
    const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
    if (error) toast('No se pudo iniciar sesión', 'err');
  }
  const logout = async () => { await sb.auth.signOut(); toast('Sesión cerrada'); };
  $('#login').addEventListener('click', login);
  $('#login2').addEventListener('click', login);
  $('#loginM').addEventListener('click', login);
  $('#logout').addEventListener('click', logout);
  $('#logoutM').addEventListener('click', logout);

  onUser(u => {
    me = u;
    /* Escritorio: un solo control (login o avatar) */
    $('#login').hidden = !!u; $('#user').hidden = !u;
    /* Móvil: acciones dentro del menú */
    $('#loginM').hidden = !!u; $('#userM').hidden = !u; $('#logoutM').hidden = !u;
    $('#locked').hidden = !!u; $('#form-wrap').hidden = !u;
    if (!u) return;
    const i = info(u), letter = i.name.charAt(0).toUpperCase();
    $('#uName').textContent = i.name; $('#uNameM').textContent = i.name;
    $('#fUser').textContent = `${i.name} · ${u.email}`;
    const ph = $('#uPhoto'), phM = $('#uPhotoM'), fb = $('#uFb'), fbM = $('#uFbM');
    if (i.photo) {
      ph.src = i.photo; ph.hidden = false; fb.hidden = true;
      phM.src = i.photo; phM.hidden = false; fbM.hidden = true;
    } else {
      ph.hidden = true; fb.hidden = false; fb.textContent = letter;
      phM.hidden = true; fbM.hidden = false; fbM.textContent = letter;
    }
    $('#aAdmin').hidden = !i.isAdmin; $('#aAdminM').hidden = !i.isAdmin;
    $('#aPanel').hidden = i.isAdmin; $('#aPanelM').hidden = i.isAdmin;
  });

  /* ---------------------------------------------------------------------------
     Navegación — menú de usuario (escritorio) y menú móvil desplegable
     --------------------------------------------------------------------------- */
  (() => {
    const nav = $('#topnav'), toggle = $('#navToggle'), menu = $('#navMenu');
    const userBtn = $('#userBtn'), userMenu = $('#userMenu');
    if (!nav || !toggle || !menu || !userBtn || !userMenu) return;
    const mq = matchMedia('(max-width: 900px)');
    const FOCUSABLE = 'a[href], button:not([disabled])';
    const visible = root => [...root.querySelectorAll(FOCUSABLE)].filter(el => !el.hidden && el.offsetParent !== null);
    const setExp = (btn, on) => btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    const isOpen = el => el.classList.contains('open');

    const placeMenu = () => document.documentElement.style.setProperty('--nm-top', `${Math.round(nav.getBoundingClientRect().bottom)}px`);

    function openMobile() {
      placeMenu();
      menu.classList.add('open'); toggle.classList.add('open');
      setExp(toggle, true); toggle.setAttribute('aria-label', 'Cerrar menú');
      document.body.classList.add('scroll-lock');
      const first = visible(menu)[0]; if (first) first.focus();
    }
    function closeMobile(restore = true) {
      if (!isOpen(menu)) return;
      menu.classList.remove('open'); toggle.classList.remove('open');
      setExp(toggle, false); toggle.setAttribute('aria-label', 'Abrir menú');
      document.body.classList.remove('scroll-lock');
      if (restore) toggle.focus();
    }
    function openUser() {
      userMenu.classList.add('open'); setExp(userBtn, true);
      const first = visible(userMenu)[0]; if (first) first.focus();
    }
    function closeUser(restore = true) {
      if (!isOpen(userMenu)) return;
      userMenu.classList.remove('open'); setExp(userBtn, false);
      if (restore) userBtn.focus();
    }

    toggle.addEventListener('click', () => isOpen(menu) ? closeMobile() : openMobile());
    userBtn.addEventListener('click', e => {
      e.stopPropagation();
      isOpen(userMenu) ? closeUser() : openUser();
    });
    userBtn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && !isOpen(userMenu)) { e.preventDefault(); openUser(); }
    });

    /* Cerrar al elegir un enlace o acción (sin devolver foco: se navega) */
    menu.addEventListener('click', e => { if (e.target.closest('a, button')) closeMobile(false); });
    userMenu.addEventListener('click', e => { if (e.target.closest('a, button')) closeUser(false); });

    /* Cerrar al hacer clic fuera */
    document.addEventListener('click', e => {
      if (isOpen(userMenu) && !e.target.closest('#userMenu') && !e.target.closest('#userBtn')) closeUser(false);
      if (isOpen(menu) && !e.target.closest('#navMenu') && !e.target.closest('#navToggle')) closeMobile(false);
    });

    /* Teclado: Escape, flechas en el desplegable y Tab atrapado en el menú móvil */
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (isOpen(menu)) closeMobile();
        else if (isOpen(userMenu)) closeUser();
        return;
      }
      if (isOpen(userMenu) && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End')) {
        const items = visible(userMenu); if (!items.length) return;
        e.preventDefault();
        const i = items.indexOf(document.activeElement);
        let n = i;
        if (e.key === 'ArrowDown') n = (i + 1) % items.length;
        else if (e.key === 'ArrowUp') n = (i - 1 + items.length) % items.length;
        else if (e.key === 'Home') n = 0;
        else n = items.length - 1;
        items[n].focus();
        return;
      }
      if (e.key === 'Tab' && isOpen(userMenu)) { closeUser(false); return; }
      if (e.key === 'Tab' && isOpen(menu)) {
        const items = [toggle, ...visible(menu)];
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    /* Reposicionar el panel si cambia el tamaño; cerrar todo al cruzar el breakpoint */
    addEventListener('resize', () => { if (isOpen(menu)) placeMenu(); }, { passive: true });
    mq.addEventListener('change', () => { closeMobile(false); closeUser(false); });
  })();

  /* ---------------------------------------------------------------------------
     Signal Form — chips de servicio, validación en línea y contador del mensaje
     --------------------------------------------------------------------------- */
  const svcGroup = $('#svcGroup'), svcField = $('#servicio');
  const msg = $('#msg'), count = $('#msgCount');
  const MAX = 4000;

  const setErr = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text || ''; };

  if (svcGroup && svcField) {
    svcGroup.addEventListener('change', () => {
      const r = svcGroup.querySelector('input[name="servicio"]:checked');
      svcField.value = r ? r.value : '';
      if (r) setErr('srvErr', '');
    });
  }

  if (msg && count) {
    const upd = () => { count.textContent = `${msg.value.length} / ${MAX}`; };
    upd(); msg.addEventListener('input', upd);
  }

  $('#form').addEventListener('submit', async e => {
    e.preventDefault();
    if (!me) return login();
    setErr('srvErr', ''); setErr('msgErr', '');
    const servicio = svcField ? svcField.value : '';
    const texto = msg ? msg.value.trim() : '';
    let bad = false;
    if (!servicio) { setErr('srvErr', 'Elige el servicio que necesitas'); bad = true; }
    if (texto.length < 10) { setErr('msgErr', 'Cuéntame un poco más (mín. 10 caracteres)'); bad = true; }
    if (bad) { if (!servicio) svcGroup?.querySelector('input')?.focus(); else msg?.focus(); return; }

    const b = $('#send'), lbl = b.querySelector('.send-label');
    b.disabled = true; b.classList.add('is-loading'); b.classList.remove('is-sent');
    if (lbl) lbl.textContent = 'Enviando…';
    /* El trigger de Supabase sobrescribe nombre, email, foto, fecha y estado con
       datos del token de sesión: lo que se envíe aquí no se puede falsear. */
    const i = info(me), n = $('#tel').value.replace(/\D/g, '').replace(/^0+/, '');
    const { error } = await sb.from('mensajes').insert({
      user_id: me.id, nombre: i.name, email: me.email, foto: i.photo,
      telefono: n ? $('#pais').value + n : '', servicio,
      mensaje: texto, estado: 'pendiente', leido: false, respondido: false,
      created_at: new Date().toISOString()
    });
    b.disabled = false; b.classList.remove('is-loading');
    if (error) { if (lbl) lbl.textContent = 'Enviar solicitud →'; toast(sendErrMsg(error), 'err'); return; }
    b.classList.add('is-sent'); if (lbl) lbl.textContent = '¡Enviado!';
    e.target.reset(); if (svcField) svcField.value = ''; if (count) count.textContent = `0 / ${MAX}`;
    toast('¡Solicitud enviada! Te respondo pronto.');
    setTimeout(() => { b.classList.remove('is-sent'); if (lbl) lbl.textContent = 'Enviar solicitud →'; }, 2600);
  });

  /* ---------------------------------------------------------------------------
     Configuración de la web (año, disponibilidad, WhatsApp). Se puede volver a
     aplicar en cualquier momento: así los cambios del admin se ven en vivo.
     --------------------------------------------------------------------------- */
  const WA_TEXT = '¡Hola! Vengo de la página de DevPro Solutions y quiero información sobre un proyecto.';

  /* Año del pie: el actual en Colombia, salvo que el admin haya fijado uno a mano
     ("manual:2026"). Un año suelto guardado antes de este cambio cuenta como automático. */
  let pie = '';
  const pintarPie = () => {
    const m = /^manual:(\d{4})$/.exec(pie), y = m ? m[1] : Temas.hoy().slice(0, 4), el = $('#year');
    if (el.textContent !== y) el.textContent = y;
  };
  pintarPie(); setInterval(pintarPie, 30000);      /* cambia solo aunque la página siga abierta */

  async function loadConfig() {
    const { data, error } = await sb.from('configuracion').select('clave,valor').in('clave', ['footer_año', 'disponible', 'whatsapp', 'tema']);
    if (error) return;
    const cfgRows = Object.fromEntries((data || []).map(r => [r.clave, r.valor]));

    if (window.TemaWeb) TemaWeb.recibir(cfgRows.tema);      /* tema de temporada */

    pie = cfgRows['footer_año'] || ''; pintarPie();

    if ('disponible' in cfgRows) {
      const ok = cfgRows.disponible === 'true';
      $('#dot').classList.toggle('off', !ok);
      $('#avail').textContent = ok ? 'Disponible para nuevos proyectos' : 'No disponible actualmente';
    }

    /* Chat sin iniciar sesión: solo con un número válido; si se borra, se oculta */
    const n = String(cfgRows.whatsapp || '').replace(/\D/g, '');
    const valid = n.length >= 8 && n.length <= 15;
    const url = valid ? `https://wa.me/${n}?text=${encodeURIComponent(WA_TEXT)}` : '#';
    for (const id of ['#waFloat', '#waAlt']) { const el = $(id); if (el) { el.href = url; el.hidden = !valid; } }
  }

  /* ---------------------------------------------------------------------------
     Mini apps — tarjetas tipo tienda (todo el contenido se inserta como texto)
     --------------------------------------------------------------------------- */
  const appsList = $('#appsTrack');
  const NS = 'http://www.w3.org/2000/svg';
  const dlIcon = () => {
    const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
    p.setAttribute('d', 'M12 4v11M7 10l5 5 5-5M5 20h14');
    s.append(p);
    return s;
  };
  const ACCENTS = ['violet', 'cyan', 'pink'], NEW_MS = 45 * 864e5;
  const when = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('es', { month: 'short', year: 'numeric' }); };

  async function loadApps() {
    if (!appsList) return;
    const { data, error } = await sb.from('apps').select('*').order('created_at', { ascending: false });
    appsList.removeAttribute('aria-busy');
    /* disponibles primero; las no disponibles se muestran atenuadas al final */
    const isOn = a => a.disponible !== false;
    const rows = (data || []).filter(a => a && a.nombre).sort((x, y) => isOn(y) - isOn(x));
    if (error || !rows.length) {
      appsList.replaceChildren(h('div', { class: 'apps-empty' },
        h('span', { class: 'apps-empty-ico', 'aria-hidden': 'true', text: '📱' }),
        h('p', { text: error ? 'No se pudieron cargar las apps. Intenta de nuevo más tarde.' : 'Muy pronto habrá apps disponibles aquí.' })));
      return;
    }
    appsList.replaceChildren(...rows.map((a, i) => {
      const img = safeHttp(a.icono), url = safeHttp(a.apk_url);
      const isNew = a.created_at && Date.now() - new Date(a.created_at) < NEW_MS;
      const date = a.created_at ? when(a.created_at) : '';
      const on = isOn(a);
      return h('article', { class: `app-card ac-${ACCENTS[i % ACCENTS.length]}` + (on ? '' : ' off'), role: 'listitem', 'data-spot': true },
        h('div', { class: 'app-top' },
          h('div', { class: 'app-ico', 'aria-hidden': 'true' },
            img ? h('img', { src: img, alt: '', loading: 'lazy', width: '64', height: '64' }) : App.appIcon(a.emoji)),
          h('div', { class: 'app-head' },
            h('h3', { text: a.nombre }),
            h('div', { class: 'app-tags' },
              h('span', { class: 'app-tag', text: 'Android' }),
              h('span', { class: 'app-tag free', text: 'Gratis' }),
              !on ? h('span', { class: 'app-tag off', text: 'No disponible' })
                  : (isNew ? h('span', { class: 'app-tag new', text: 'Nueva' }) : null)))),
        a.descripcion ? h('p', { class: 'app-desc', text: a.descripcion }) : null,
        h('div', { class: 'app-foot' },
          h('span', { class: 'app-date', text: date ? 'Publicada · ' + date : '' }),
          !on ? h('span', { class: 'app-na', text: 'No disponible por ahora' })
          /* Se descarga desde el propio dominio (/descargar, ver functions/descargar.js)
             para que Android lo baje sin abrir GitHub ni salir de la página. */
          : url ? h('a', { class: 'btn main app-dl', href: a.id != null ? `/descargar?id=${encodeURIComponent(a.id)}` : url,
                           download: '', rel: 'noopener noreferrer',
                           onclick: () => toast(`Descarga iniciada. Abre el APK de ${a.nombre} cuando termine.`), 'aria-label': `Descargar ${a.nombre} (APK)` }, dlIcon(), 'Descargar APK')
              : h('span', { class: 'app-na', text: 'Descarga no disponible' })));
    }));
  }

  const pc = $('#appsPc');
  if (pc && !/Android/i.test(navigator.userAgent)) pc.hidden = false;
  loadConfig();
  loadApps();

  /* ---------------------------------------------------------------------------
     Web auto-actualizable: cuando el admin cambia el año, la disponibilidad, el
     WhatsApp o las mini apps, la página se actualiza sola (sin recargar ni
     perder el scroll). Supabase Realtime avisa del cambio y se vuelve a leer.
     Respaldo: al volver a la pestaña tras un rato también se refresca.
     --------------------------------------------------------------------------- */
  const later = (fn, ms = 300) => { let t = 0; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; };
  const refreshConfig = later(loadConfig), refreshApps = later(loadApps);
  sb.channel('web-publica')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'configuracion' }, refreshConfig)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'apps' }, refreshApps)
    .subscribe();
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 15000) { refreshConfig(); refreshApps(); }
  });
})();