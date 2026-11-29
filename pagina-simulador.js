/* ============================================================
   PÁGINAS DE SIMULADOR
   Dirección de Experiencia Presencial · Nueva EPS

   Arma la cabecera, el título y la navegación de las páginas
   sim-*.html. El simulador en sí lo construye simulacion.js.
   El contenido sale de contenido-modelos.js, igual que las
   páginas de modelo.
   ============================================================ */
(function () {
  "use strict";
  var CLAVE = window.CLAVE;
  var D = window.CONTENIDO[CLAVE];
  var C = window.COLORES[CLAVE];
  var ORDEN = window.ORDEN;
  var $ = function (id) { return document.getElementById(id); };

  var rs = document.documentElement.style;
  rs.setProperty('--p', C.p); rs.setProperty('--s', C.s);
  rs.setProperty('--a', C.a); rs.setProperty('--deep', C.deep); rs.setProperty('--tint', C.tint);

  var VSVG = '<svg viewBox="0 0 24 28" fill="#fff"><path d="M12 3a2.9 2.9 0 1 0 0 5.8A2.9 2.9 0 0 0 12 3Z"/>' +
             '<path d="M4.6 11.2h5.1l2.3 7.2 2.3-7.2h5.1L13.4 25c-.5 1.3-2.3 1.3-2.8 0L4.6 11.2Z"/></svg>';

  /* ---------- cabecera ---------- */
  $('vb').innerHTML = VSVG;
  $('crumb-n').textContent = 'Simulador · ' + D.nombre;
  $('h1').textContent = D.nombre;
  document.title = 'Simulador · ' + D.nombre + ' · Experiencia Presencial';
  $('volver2').href = window.VOLVER;
  $('crumb-sp').href = window.VOLVER;
  $('crumb-sp2').href = window.VOLVER;
  $('crumb-mod').href = CLAVE + '.html';
  $('crumb-mod').textContent = D.nombre;
  $('crumb-n').textContent = 'Simulador';
  $('ver-modelo').href = CLAVE + '.html';
  $('ver-modelo2').href = CLAVE + '.html';

  /* ---------- otros simuladores ---------- */
  var rel = $('rel');
  ORDEN.forEach(function (k) {
    var o = window.CONTENIDO[k], col = window.COLORES[k], yo = (k === CLAVE);
    var a = document.createElement('a');
    a.className = 'rl' + (yo ? ' yo' : '');
    a.href = yo ? '#' : 'sim-' + k + '.html';
    a.innerHTML = '<span class="rp" style="background:' + col.p + '"></span>' +
                  '<b>' + o.nombre + '</b><p>' + o.resumen + '</p>' +
                  '<span class="rm">' + (yo ? 'Estás aquí' : 'Ver simulador') + '</span>';
    rel.appendChild(a);
  });

  /* ---------- barra de progreso de lectura ---------- */
  var bar = $('bar');
  if (bar) {
    window.addEventListener('scroll', function () {
      var h = document.documentElement;
      var p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      bar.style.width = (p * 100) + '%';
    }, { passive: true });
  }

  /* ---------- aparición al desplazar ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    Array.prototype.forEach.call(document.querySelectorAll('.rv'), function (n) { io.observe(n); });
  } else {
    Array.prototype.forEach.call(document.querySelectorAll('.rv'), function (n) { n.classList.add('in'); });
  }
})();
