/* pais.js — Selector de país con bandera (web y admin).
   Mejora cualquier <select data-flags>: el <select> original sigue existiendo (oculto) y
   es el que lee el formulario, así que lo que se guarda no cambia (+57, +52…).
   Banderas: imágenes locales en imagenes/banderas (Windows no dibuja banderas emoji). */
(() => {
  'use strict';

  const flagSrc = iso => `imagenes/banderas/${iso}.svg`;
  const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  let uid = 0;

  function flagImg(iso) {
    const img = document.createElement('img');
    img.className = 'cp-flag';
    img.src = flagSrc(iso);
    img.alt = '';
    img.width = 20;
    img.height = 20;
    img.decoding = 'async';
    return img;
  }

  function enhance(select) {
    if (select.dataset.cpReady) return;
    select.dataset.cpReady = '1';
    const id = 'cp' + (++uid);
    const opts = [...select.options].map((o, i) => ({
      i, dial: o.value, iso: o.dataset.iso || '', name: o.dataset.name || o.text
    }));

    const wrap = document.createElement('div');
    wrap.className = 'cp';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cp-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', id + '-list');
    const btnFlag = flagImg(opts[0].iso);
    const btnDial = document.createElement('span');
    btnDial.className = 'cp-dial';
    const caret = document.createElement('span');
    caret.className = 'cp-caret';
    caret.setAttribute('aria-hidden', 'true');
    btn.append(btnFlag, btnDial, caret);

    const panel = document.createElement('div');
    panel.className = 'cp-panel';
    panel.hidden = true;

    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'cp-search';
    search.placeholder = 'Buscar país o código';
    search.setAttribute('aria-label', 'Buscar país');
    search.autocomplete = 'off';

    const list = document.createElement('ul');
    list.className = 'cp-list';
    list.id = id + '-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'País');
    list.tabIndex = -1;

    const items = opts.map(o => {
      const li = document.createElement('li');
      li.className = 'cp-opt';
      li.id = `${id}-o${o.i}`;
      li.setAttribute('role', 'option');
      const name = document.createElement('span');
      name.className = 'cp-name';
      name.textContent = o.name;
      const dial = document.createElement('span');
      dial.className = 'cp-odial';
      dial.textContent = o.dial;
      li.append(flagImg(o.iso), name, dial);
      li.addEventListener('mousedown', e => e.preventDefault()); // no robar el foco del buscador
      li.addEventListener('click', () => choose(o.i));
      return { o, li, key: norm(`${o.name} ${o.dial} ${o.dial.slice(1)} ${o.iso}`) };
    });
    const empty = document.createElement('li');
    empty.className = 'cp-empty';
    empty.textContent = 'Sin resultados';
    empty.hidden = true;
    list.append(...items.map(x => x.li), empty);
    panel.append(search, list);

    select.hidden = true;
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    select.before(wrap);
    wrap.append(btn, panel, select);

    const label = select.getAttribute('aria-label') || 'País';
    let active = -1;

    function sync() {
      const o = opts[select.selectedIndex] || opts[0];
      btnFlag.src = flagSrc(o.iso);
      btnDial.textContent = o.dial;
      btn.setAttribute('aria-label', `${label}: ${o.name} ${o.dial}`);
      btn.title = `${o.name} ${o.dial}`;
      items.forEach(x => x.li.setAttribute('aria-selected', String(x.o.i === select.selectedIndex)));
    }

    const visible = () => items.filter(x => !x.li.hidden);

    function setActive(idx) {
      const vis = visible();
      if (!vis.length) { active = -1; search.removeAttribute('aria-activedescendant'); return; }
      active = Math.max(0, Math.min(idx, vis.length - 1));
      items.forEach(x => x.li.classList.remove('on'));
      const cur = vis[active].li;
      cur.classList.add('on');
      search.setAttribute('aria-activedescendant', cur.id);
      cur.scrollIntoView({ block: 'nearest' });
    }

    function filter() {
      const q = norm(search.value.trim()).replace(/^\+/, '');
      items.forEach(x => { x.li.hidden = q !== '' && !x.key.includes(q); });
      empty.hidden = visible().length > 0;
      setActive(0);
    }

    function open() {
      if (!panel.hidden) return;
      panel.hidden = false;
      wrap.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      search.value = '';
      filter();
      const vis = visible();
      setActive(Math.max(0, vis.findIndex(x => x.o.i === select.selectedIndex)));
      search.focus();
      document.addEventListener('pointerdown', outside, true);
    }

    function close(focusBtn) {
      if (panel.hidden) return;
      panel.hidden = true;
      wrap.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', outside, true);
      if (focusBtn) btn.focus();
    }

    function outside(e) { if (!wrap.contains(e.target)) close(false); }

    function choose(i) {
      if (select.selectedIndex !== i) {
        select.selectedIndex = i;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      sync();
      close(true);
    }

    btn.addEventListener('click', () => (panel.hidden ? open() : close(true)));
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); }
    });
    search.addEventListener('input', filter);
    search.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
      else if (e.key === 'End') { e.preventDefault(); setActive(visible().length - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); const v = visible()[active]; if (v) choose(v.o.i); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
      else if (e.key === 'Tab') close(false);
    });
    select.addEventListener('change', sync);
    // form.reset() cambia el <select> sin evento "change": se resincroniza después.
    select.form?.addEventListener('reset', () => setTimeout(sync, 0));
    sync();
  }

  const run = () => document.querySelectorAll('select[data-flags]').forEach(enhance);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
