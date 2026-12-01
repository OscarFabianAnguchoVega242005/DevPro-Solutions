/* boot.js — se carga SIN defer en <head> (index.html) para decidir, antes del
   primer pintado, si se muestra la intro. Así no hay parpadeos.
   La intro se muestra en cada carga y recarga de la página, EXCEPTO:
     - cuando se llega desde un panel (admin o "Mis solicitudes"): core.js deja
       la marca de un solo uso "dp_skip_intro" al salir del panel
     - con "reducir movimiento" activado
   - html.fx          → JS activo (habilita efectos; sin JS no hay preloader)
   - html.fx-loading  → intro en curso (pausa las animaciones del hero)
   - html.fx-ready    → intro terminada (fx.js la quita; aquí hay un respaldo)
   - html.fx-skip     → sin intro */
(() => {
  'use strict';
  const d = document.documentElement;
  d.classList.add('fx');
  const clearMark = () => { try { sessionStorage.removeItem('dp_skip_intro'); } catch { /* sin almacenamiento */ } };
  let fromPanel = false;
  try { fromPanel = sessionStorage.getItem('dp_skip_intro') === '1'; } catch { /* sin almacenamiento */ }
  clearMark();                                       /* un solo uso: al recargar vuelve la intro */
  /* Con "Atrás" el navegador puede restaurar la web de su caché sin ejecutar este
     script: también ahí se borra la marca, para que no salte una intro futura.
     Se repite un instante después porque el panel puede guardarla justo después
     de que la web reaparezca. */
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    clearMark();
    setTimeout(clearMark, 400);
  });
  if (fromPanel || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    d.classList.add('fx-skip', 'fx-ready');
    return;
  }
  d.classList.add('fx-loading');
  /* Respaldo: aunque fx.js falle, la intro nunca bloquea la página más de 4 s */
  setTimeout(() => { d.classList.add('fx-ready'); d.classList.remove('fx-loading'); }, 4000);
})();
