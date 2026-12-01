/* boot.js — se carga SIN defer en <head> (index.html) para decidir, antes del
   primer pintado, si se muestra la intro. Así no hay parpadeos.
   - html.fx          → JS activo (habilita efectos; sin JS no hay preloader)
   - html.fx-loading  → intro en curso (pausa las animaciones del hero)
   - html.fx-ready    → intro terminada (fx.js la quita; aquí hay un respaldo)
   - html.fx-skip     → no mostrar intro (ya vista en esta pestaña o movimiento reducido) */
(() => {
  'use strict';
  const d = document.documentElement;
  d.classList.add('fx');
  let seen = false;
  try { seen = sessionStorage.getItem('dp_intro') === '1'; } catch { /* modo privado */ }
  if (seen || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    d.classList.add('fx-skip', 'fx-ready');
    return;
  }
  d.classList.add('fx-loading');
  /* Respaldo: aunque fx.js falle, la intro nunca bloquea la página más de 4 s */
  setTimeout(() => { d.classList.add('fx-ready'); d.classList.remove('fx-loading'); }, 4000);
})();
