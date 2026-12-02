/* ============================================================
   PAGINA UNICA DE TABLEROS
   Direccion de Experiencia Presencial - Nueva EPS

   Enlaces directos:
     tableros.html#subprocesos  #requerimientos  #mejora
     tableros.html#proyectos    #filas
     El de portafolio ya existe y abre en su propia pagina.

   Los nombres y el orden estan en tableros-lista.js
   ============================================================ */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var L = window.TABLEROS;

  $('vb').innerHTML = '<svg viewBox="0 0 24 28" fill="#fff"><path d="M12 3a2.9 2.9 0 1 0 0 5.8A2.9 2.9 0 0 0 12 3Z"/>' +
    '<path d="M4.6 11.2h5.1l2.3 7.2 2.3-7.2h5.1L13.4 25c-.5 1.3-2.3 1.3-2.8 0L4.6 11.2Z"/></svg>';
  $('volver').href   = window.TABLEROS_VOLVER;
  $('volver2').href  = window.TABLEROS_VOLVER;
  $('crumb-sp2').href = window.TABLEROS_VOLVER;
  $('crumb-sp').href  = window.TABLEROS_INICIO;

  function buscar(k) {
    for (var i = 0; i < L.length; i++) if (L[i].clave === k) return L[i];
    return null;
  }

  var ACTUAL = null;

  function ver(k) {
    var b = buscar(k);
    if (!b) return;
    /* el tablero que ya existe vive en su propia pagina */
    if (b.url) { location.replace(b.url); return; }
    ACTUAL = k;
    $('crumb').textContent  = b.nombre;
    $('titulo').textContent = b.nombre + ': en construcción';
    document.title = b.nombre + ' · Experiencia Presencial';
    document.documentElement.style.setProperty('--p', b.c);
    window.PINTAR_PESTANAS_TABLEROS(k);
  }

  function ir() {
    var h = (location.hash || '').replace('#', '');
    if (buscar(h) && h !== ACTUAL) { ver(h); window.scrollTo(0, 0); }
    else if (!ACTUAL) { ver(L[0].clave); }
  }
  addEventListener('hashchange', ir);

  var h0 = (location.hash || '').replace('#', '');
  ver(buscar(h0) ? h0 : L[0].clave);
})();
