/* ============================================================
   PAGINA UNICA DE SIMULADORES
   Direccion de Experiencia Presencial - Nueva EPS

   Una sola vista con los seis simuladores. Se cambia de modelo
   con las pestanas de arriba, sin recargar la pagina.
   Enlaces directos:  simulador.html#oaa  #paf  #paa  #pod  #ait  #abt

   El simulador lo construye simulacion.js; los textos salen de
   contenido-modelos.js, igual que antes.
   ============================================================ */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var ORDEN = window.ORDEN;
  var INICIAL = ORDEN[0];

  /* subtitulo e introduccion propios de cada simulador
     (son los mismos textos que tenian las paginas sim-*.html) */
  var FICHA = {
    oaa: { sub: 'Un día en la oficina',
           txt: 'Ajusta la demanda, los puestos y la duración de la atención para ver cómo responde la oficina: cuánto espera el afiliado, qué tan ocupados quedan los puestos y cuántas atenciones caben en una jornada.' },
    paf: { sub: 'Un día en el punto',
           txt: 'Ajusta la demanda, los puestos y la duración de la atención para ver cómo responde el punto, que atiende tanto al municipio sede como a los municipios cercanos.' },
    paa: { sub: 'Del PAA al PAA-R',
           txt: 'Ajusta la demanda y la capacidad del punto, y compara el comportamiento cuando opera como PAA frente a cuando opera de forma resolutiva.' },
    pod: { sub: 'Atención en el espacio de un tercero',
           txt: 'Ajusta la demanda y los puestos que alcanza a habilitar Nueva EPS dentro del espacio facilitado por el tercero, y observa el efecto sobre la espera.' },
    ait: { sub: 'La ruta del asesor',
           txt: 'Ajusta los municipios de la ruta, la demanda de cada uno y los tiempos de viaje y de atención, y observa cuánto espera cada territorio a que llegue el asesor.' },
    abt: { sub: 'Cobertura en zona dispersa',
           txt: 'Ajusta las solicitudes que entran por canal digital, los asesores disponibles y los casos que terminan requiriendo una visita en el territorio.' }
  };

  var VSVG = '<svg viewBox="0 0 24 28" fill="#fff"><path d="M12 3a2.9 2.9 0 1 0 0 5.8A2.9 2.9 0 0 0 12 3Z"/>' +
             '<path d="M4.6 11.2h5.1l2.3 7.2 2.3-7.2h5.1L13.4 25c-.5 1.3-2.3 1.3-2.8 0L4.6 11.2Z"/></svg>';
  $('vb').innerHTML = VSVG;
  $('volver').href  = window.VOLVER;
  $('volver2').href = window.VOLVER;
  $('crumb-sp').href  = window.VOLVER;
  $('crumb-sp2').href = window.VOLVER;

  function corto(n) { var m = /\(([^)]+)\)\s*$/.exec(n || ''); return m ? m[1] : n; }

  var ACTUAL = null;

  function montar(CL) {
    if (!window.CONTENIDO[CL]) return;
    ACTUAL = CL;
    var D = window.CONTENIDO[CL], C = window.COLORES[CL], F = FICHA[CL] || { sub: '', txt: '' };

    var rs = document.documentElement.style;
    rs.setProperty('--p', C.p); rs.setProperty('--s', C.s);
    rs.setProperty('--a', C.a); rs.setProperty('--deep', C.deep); rs.setProperty('--tint', C.tint);

    $('h1').textContent    = D.nombre;
    $('sub').textContent   = F.sub;
    $('intro').textContent = F.txt;
    $('ver-modelo').href   = 'conocimiento.html#' + CL;
    $('ver-modelo').textContent = 'Ver la ficha de ' + D.nombre;
    document.title = 'Simulador · ' + D.nombre + ' · Experiencia Presencial';

    /* pestanas: solo los otros simuladores */
    var t = $('tabs'); t.innerHTML = '';
    ORDEN.forEach(function (k) {
      var o = window.CONTENIDO[k], col = window.COLORES[k], yo = (k === CL);
      var a = document.createElement('a');
      a.className = 'tb' + (yo ? ' on' : '');
      a.href = '#' + k;
      a.title = o.nombre;
      a.style.setProperty('--tc', col.p);
      a.style.setProperty('--tt', col.tint);
      a.style.setProperty('--td', col.deep);
      a.innerHTML = '<i></i><span></span>';
      a.querySelector('span').textContent = corto(o.nombre);
      if (yo) a.setAttribute('aria-current', 'page');
      t.appendChild(a);
    });

    window.MONTAR_SIMULADOR(CL);
  }

  function ir() {
    var h = (location.hash || '').replace('#', '');
    var k = window.CONTENIDO[h] ? h : null;
    if (k && k !== ACTUAL) { montar(k); window.scrollTo(0, 0); }
    else if (!ACTUAL) { montar(INICIAL); }
  }
  addEventListener('hashchange', ir);

  var h0 = (location.hash || '').replace('#', '');
  montar(window.CONTENIDO[h0] ? h0 : INICIAL);

  /* barra de progreso */
  var bar = $('bar');
  if (bar) addEventListener('scroll', function () {
    var h = document.documentElement;
    bar.style.width = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100) + '%';
  }, { passive: true });
})();
