/* ============================================================
   SIMULADOR DE LA ATENCIÓN
   Dirección de Experiencia Presencial · Nueva EPS

   Un solo archivo para los seis modelos. La página carga este
   archivo y el simulador decide qué escena construir según
   window.CLAVE.

   El usuario ajusta los parámetros de operación (demanda,
   puestos, duración de la atención, frecuencia de visita) y
   obtiene indicadores de capacidad: espera, utilización,
   cobertura. Sirve para comparar escenarios de dimensionamiento.

   Tres tipos de escena:
     · "oficina" → OAA, PAF, PAA y PAA-R, POD
     · "ruta"    → A-IT
     · "remoto"  → AB-T

   PARA AJUSTAR UN MODELO basta con cambiar los valores del
   bloque ESCENARIOS. Cada control declara rango, salto, valor
   inicial y la explicación que aparece al pasar el cursor.
   ============================================================ */
var SIM_GEN = 0, SIM_IO = null;

window.MONTAR_SIMULADOR = function (claveForzada) {
  var root = document.getElementById('sim');
  if (!root) return;

  var MI_GEN = ++SIM_GEN;
  if (SIM_IO) { SIM_IO.disconnect(); SIM_IO = null; }

  var CL = claveForzada || window.CLAVE || 'oaa';
  var C = (window.COLORES && window.COLORES[CL]) ||
          { p: '#1D6FA6', s: '#6FB4DD', a: '#E8792B', deep: '#0E3F60', tint: '#EEF6FC' };

  var VERDE = '#2E8B57', GRIS = '#b9c7d6', MORA = '#8a6fb0', ROJO = '#c0392b';
  var W = 940, H = 520;
  var NS = 'http://www.w3.org/2000/svg';

  /* variabilidad de la duración de la atención */
  var VARIACION = [
    { id: 0,    l: 'Fija',  d: 'Todas las atenciones duran exactamente lo mismo. Útil para aislar el efecto de la demanda, pero no ocurre en la realidad.' },
    { id: 0.25, l: 'Baja',  d: 'Atenciones muy parejas, como en un punto donde casi todo es el mismo trámite. Con un promedio de 9 min, la mayoría caería entre 6 y 13.' },
    { id: 0.50, l: 'Media', d: 'Mezcla habitual de trámites simples y complejos. Con un promedio de 9 min, la mayoría caería entre 4 y 18, con casos ocasionales de 25.' },
    { id: 0.75, l: 'Alta',  d: 'Casos muy heterogéneos. Con un promedio de 9 min, la mayoría caería entre 3 y 22, con casos excepcionales por encima de 30.' }
  ];
  var cvActual = 0.50;

  /* ============================================================
     ESCENARIOS
     ============================================================ */
  var ESCENARIOS = {

    oaa: {
      modo: 'oficina', minPorSegundo: 1,
      controles: [
        { id: 'demanda',  l: 'Afiliados que llegan',    min: 1, max: 200, paso: 1, v: 14, u: ' /hora',
          d: 'Cuántos afiliados entran a la oficina en una hora, en promedio. Las llegadas se reparten al azar, como ocurre en la realidad.' },
        { id: 'puestos',  l: 'Puestos de atención',     min: 1, max: 6,  paso: 1, v: 3,  u: '',
          d: 'Puestos atendiendo al mismo tiempo. Es la palanca principal de capacidad.' },
        { id: 'duracion', l: 'Duración de la atención', min: 1, max: 45, paso: 1, v: 9,  u: ' min',
          d: 'Minutos que toma atender a un afiliado, en promedio. Cuánto se desvía cada caso de ese promedio lo define el control de variabilidad.' },
        { id: 'sillas',   l: 'Sillas en sala',          min: 1, max: 15, paso: 1, v: 10, u: '',
          d: 'Aforo sentado de la sala de espera. Si se llenan, los afiliados esperan de pie y aparecen en rojo.' }
      ],
      kiosko: true, terceros: false
    },

    paf: {
      modo: 'oficina', minPorSegundo: 1,
      controles: [
        { id: 'demanda',  l: 'Afiliados que llegan',    min: 1, max: 200, paso: 1, v: 10, u: ' /hora',
          d: 'Afiliados que entran al punto en una hora, sumando los del municipio sede y los que vienen de municipios cercanos.' },
        { id: 'puestos',  l: 'Puestos de atención',     min: 1, max: 4,  paso: 1, v: 2,  u: '',
          d: 'Puestos atendiendo al mismo tiempo en el punto.' },
        { id: 'duracion', l: 'Duración de la atención', min: 1, max: 45, paso: 1, v: 9,  u: ' min',
          d: 'Minutos promedio por atención. La dispersión la define el control de variabilidad.' },
        { id: 'sillas',   l: 'Sillas en sala',          min: 1, max: 12, paso: 1, v: 8,  u: '',
          d: 'Aforo sentado. Si se agota, los afiliados esperan de pie y aparecen en rojo.' }
      ],
      kiosko: true, terceros: false,
      origenes: ['Sede', 'Zona']
    },

    paa: {
      modo: 'oficina', minPorSegundo: 1,
      controles: [
        { id: 'demanda',  l: 'Afiliados que llegan',    min: 1, max: 200, paso: 1, v: 5,  u: ' /hora',
          d: 'Afiliados que llegan al punto en una hora. En territorio disperso la afluencia suele ser baja e irregular.' },
        { id: 'puestos',  l: 'Puestos de atención',     min: 1, max: 3,  paso: 1, v: 1,  u: '',
          d: 'Puestos atendiendo al mismo tiempo. Un PAA suele operar con uno.' },
        { id: 'duracion', l: 'Duración de la atención', min: 1, max: 45, paso: 1, v: 10, u: ' min',
          d: 'Minutos promedio por atención. La dispersión la define el control de variabilidad.' },
        { id: 'sillas',   l: 'Sillas en sala',          min: 1, max: 10, paso: 1, v: 5,  u: '',
          d: 'Aforo sentado del punto. Si se agota, los afiliados esperan de pie y aparecen en rojo.' },
        { id: 'resuelve', l: 'Se resuelve en el punto', min: 0, max: 100, paso: 1, v: 55, u: ' %',
          d: 'Porcentaje de casos que el punto cierra con sus propios medios. El resto se remite a otro punto o canal. Es la diferencia de fondo entre un PAA y un PAA-R.' }
      ],
      kiosko: false, terceros: false,
      evolucion: { etiquetaOff: 'Operar como PAA-R', etiquetaOn: 'Volver a PAA', resuelveR: 92, resuelveBase: 55 }
    },

    pod: {
      modo: 'oficina', minPorSegundo: 1,
      controles: [
        { id: 'demanda',  l: 'Afiliados que llegan',    min: 1, max: 200, paso: 1, v: 8, u: ' /hora',
          d: 'Afiliados que llegan en una hora al espacio facilitado por el tercero.' },
        { id: 'puestos',  l: 'Puestos habilitados',     min: 1, max: 3,  paso: 1, v: 2, u: '',
          d: 'Puestos que Nueva EPS alcanza a habilitar dentro del espacio prestado. Suele ser el límite que impone el tercero.' },
        { id: 'duracion', l: 'Duración de la atención', min: 1, max: 45, paso: 1, v: 9, u: ' min',
          d: 'Minutos promedio por atención. La dispersión la define el control de variabilidad.' },
        { id: 'sillas',   l: 'Sillas disponibles',      min: 1, max: 10, paso: 1, v: 5, u: '',
          d: 'Sillas que el espacio del tercero destina a la espera. Si se agotan, los afiliados esperan de pie y aparecen en rojo.' }
      ],
      kiosko: false, terceros: true
    },

    ait: {
      modo: 'ruta', minPorSegundo: 30,
      controles: [
        { id: 'municipios', l: 'Municipios en la ruta',       min: 1, max: 6,  paso: 1, v: 5,  u: '',
          d: 'Municipios que cubre la ruta del asesor. Más municipios alargan el ciclo y, con él, la espera de cada territorio.' },
        { id: 'demanda',    l: 'Afiliados por municipio',     min: 1, max: 40, paso: 1, v: 6,  u: ' /día',
          d: 'Afiliados que solicitan atención cada día en cada municipio. Se acumulan mientras el asesor no llega.' },
        { id: 'duracion',   l: 'Duración de la atención',     min: 1, max: 60, paso: 1, v: 25, u: ' min',
          d: 'Minutos promedio que toma atender a un afiliado durante la visita.' },
        { id: 'viaje',      l: 'Desplazamiento entre puntos', min: 1, max: 12, paso: 1, v: 2,  u: ' h',
          d: 'Horas de viaje de un municipio al siguiente. En territorio disperso puede tomar la mayor parte del día.' },
        { id: 'jornada',    l: 'Horas de atención por día',   min: 1, max: 12, paso: 1, v: 6,  u: ' h',
          d: 'Horas que el asesor permanece atendiendo en cada municipio antes de seguir la ruta.' }
      ],
      puntos: [
        { x: 215, y: 150 }, { x: 470, y: 108 }, { x: 735, y: 205 },
        { x: 560, y: 390 }, { x: 230, y: 372 }, { x: 775, y: 430 }
      ],
      base: { x: 470, y: 262 }
    },

    abt: {
      modo: 'remoto', minPorSegundo: 2,
      controles: [
        { id: 'demanda',    l: 'Solicitudes que llegan',     min: 1, max: 200, paso: 1, v: 9,  u: ' /hora',
          d: 'Solicitudes que entran por WhatsApp o Call Center en una hora desde la zona dispersa.' },
        { id: 'asesores',   l: 'Asesores en canal digital',  min: 1, max: 6,  paso: 1, v: 4,  u: '',
          d: 'Asesores gestionando solicitudes al mismo tiempo. Es la capacidad del canal digital.' },
        { id: 'duracion',   l: 'Gestión por canal digital',  min: 1, max: 60, paso: 1, v: 20, u: ' min',
          d: 'Minutos promedio para resolver una solicitud por canal digital.' },
        { id: 'presencial', l: 'Requiere visita presencial', min: 0, max: 100, paso: 1, v: 25, u: ' %',
          d: 'Porcentaje de casos que el canal digital no alcanza a cerrar y necesitan acompañamiento en el territorio.' },
        { id: 'equipos',    l: 'Equipos de acompañamiento',  min: 0, max: 3,  paso: 1, v: 1,  u: '',
          d: 'Equipos disponibles para desplazarse. En cero, los casos que requieren visita quedan represados.' }
      ],
      afiliados: [
        { x: 150, y: 120 }, { x: 290, y: 198 }, { x: 170, y: 300 },
        { x: 330, y: 388 }, { x: 110, y: 420 }, { x: 410, y: 108 },
        { x: 250, y: 462 }, { x: 430, y: 300 }, { x: 95, y: 215 }, { x: 370, y: 462 }
      ],
      hub: { x: 740, y: 190 },
      movil: { x: 740, y: 400 }
    }
  };

  var cfg = ESCENARIOS[CL];
  if (!cfg) return;

  var P = {};
  cfg.controles.forEach(function (c) { P[c.id] = c.v; });
  var ESTRUCTURALES = ['puestos', 'sillas', 'municipios', 'asesores', 'equipos'];

  /* ============================================================
     utilidades
     ============================================================ */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function expo(media) { return -Math.log(1 - Math.random()) * media; }

  /* duración de una atención: lognormal (asimétrica, con cola larga),
     que es como se comportan los tiempos de atención reales */
  function duracion(media) {
    if (cvActual <= 0) return media;
    var s2 = Math.log(1 + cvActual * cvActual), s = Math.sqrt(s2), mu = Math.log(media) - s2 / 2;
    var u1 = Math.random() || 1e-9, u2 = Math.random();
    var z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return Math.max(0.4, Math.exp(mu + s * z));
  }

  function el(t, a, h) { var n = document.createElementNS(NS, t); for (var k in a) n.setAttribute(k, a[k]); if (h) n.innerHTML = h; return n; }
  function reloj(min) { var h = Math.floor(min / 60), m = Math.floor(min % 60); return h + 'h ' + (m < 10 ? '0' : '') + m + 'm'; }

  function figura(color, escala) {
    var s = escala || 1;
    return '<g class="sim-cuerpo">' +
      '<ellipse class="pS" cx="0" cy="' + (15 * s) + '" rx="' + (11 * s) + '" ry="' + (3.2 * s) + '" fill="#0E3F60" opacity=".13"/>' +
      '<circle class="pH" cy="' + (-12 * s) + '" r="' + (8.5 * s) + '" fill="' + color + '"/>' +
      '<path class="pB" d="M' + (-11 * s) + ',' + (13 * s) + ' a' + (11 * s) + ',' + (14 * s) +
        ' 0 0 1 ' + (22 * s) + ',0 z" fill="' + color + '"/></g>' +
      '<g class="sim-globo" opacity="0">' +
        '<rect x="8" y="-34" width="56" height="19" rx="9" fill="#fff" stroke="#dde6ef"/>' +
        '<text class="pT" x="36" y="-21" font-size="11" font-weight="700" fill="' + C.deep + '" text-anchor="middle"></text>' +
      '</g>';
  }

  function mover(a, destino, vel, dt) {
    if (!destino) { a.andando = false; return true; }
    var dx = destino.x - a.x, dy = destino.y - a.y, d = Math.sqrt(dx * dx + dy * dy), paso = vel * dt;
    if (d > paso) {
      a.x += dx / d * paso; a.y += dy / d * paso;
      a.andando = true; a.fase = (a.fase || 0) + dt * 11;
      return false;
    }
    a.x = destino.x; a.y = destino.y; a.andando = false; return true;
  }

  function pos(a) {
    var bob = a.andando ? Math.abs(Math.sin(a.fase || 0)) * -2.1 : 0;
    a.el.setAttribute('transform', 'translate(' + a.x.toFixed(1) + ',' + (a.y + bob).toFixed(1) + ')');
  }

  function tinte(a, c2) {
    a.el.querySelector('.pH').setAttribute('fill', c2);
    a.el.querySelector('.pB').setAttribute('fill', c2);
  }

  function globo(a, txt) {
    var g = a.el.querySelector('.sim-globo'); if (!g) return;
    if (txt) { a.el.querySelector('.pT').textContent = txt; g.setAttribute('opacity', '1'); }
    else g.setAttribute('opacity', '0');
  }

  /* marca flotante al cerrar una atención */
  var capaEfectos = null;
  function chispa(x, y, texto, color) {
    if (!capaEfectos) return;
    var g = el('g', { 'class': 'sim-plus', transform: 'translate(' + x + ',' + y + ')' },
      '<text x="0" y="0" font-size="13" font-weight="800" fill="' + color + '" text-anchor="middle">' + texto + '</text>');
    capaEfectos.appendChild(g);
    setTimeout(function () { if (g.parentNode) g.remove(); }, 1200);
  }

  var TOPE_DIBUJO = 26;

  /* Con demandas altas no caben todas las figuras en pantalla.
     Las que no se dibujan siguen contando: se guardan en una cola
     con su hora de llegada y entran en cuanto se libera espacio,
     conservando el tiempo que ya llevaban esperando. Este marcador
     muestra cuantas hay en esa situacion. */
  function marcador(x, y, etiqueta) {
    return '<g id="simMas" opacity="0" transform="translate(' + x + ',' + y + ')">' +
      '<rect x="-76" y="-20" width="152" height="40" rx="13" fill="#fff" stroke="' + C.a + '" stroke-width="2"/>' +
      '<text id="simMasN" x="0" y="-2" font-size="15.5" font-weight="700" fill="' + C.a + '" text-anchor="middle"></text>' +
      '<text x="0" y="13" font-size="10" fill="#7b8ea3" text-anchor="middle">' + etiqueta + '</text></g>';
  }
  function pintarMas(n) {
    var g = root.querySelector('#simMas'); if (!g) return;
    g.setAttribute('opacity', n > 0 ? '1' : '0');
    var t = root.querySelector('#simMasN');
    if (t) t.textContent = '+' + (n > 9999 ? '9999' : n);
  }

  function defs() {
    return '<defs>' +
      '<linearGradient id="simPiso" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="' + C.tint + '"/></linearGradient>' +
      '<linearGradient id="simMueble" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f3f7fb"/></linearGradient>' +
      '<linearGradient id="simMarca" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="' + C.s + '"/><stop offset="1" stop-color="' + C.p + '"/></linearGradient>' +
      '<filter id="simSombra" x="-35%" y="-35%" width="170%" height="170%">' +
        '<feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#0E3F60" flood-opacity=".16"/></filter>' +
      '<pattern id="simBaldosa" width="48" height="48" patternUnits="userSpaceOnUse">' +
        '<path d="M48 0H0v48" fill="none" stroke="' + C.p + '" stroke-opacity=".05" stroke-width="1.5"/></pattern>' +
    '</defs>';
  }

  /* ============================================================
     MOTOR 1 — OFICINA
     ============================================================ */
  function motorOficina() {
    var ENTRADA = { x: 78, y: 452 }, SALIDA = { x: 78, y: 330 };
    var KIOSKO = { x: 282, y: 408 };
    var SILLAS = [], PUESTOS = [];

    var personas, puestos, sillasLibres, turnoSeq, resueltos, remitidos, colaOculta;
    var esperas, esperaMax, colaMax, tSpawn, tSim, ocupacion, sinSilla, llegados;
    var capa, kTurno, kPuesto;

    function geometria() {
      SILLAS = [];
      var n = P.sillas, porFila = Math.min(5, Math.ceil(n / 2)), i;
      for (i = 0; i < n; i++) SILLAS.push({ x: 196 + (i % porFila) * 62, y: 206 + Math.floor(i / porFila) * 62 });
      PUESTOS = [];
      var np = P.puestos, alto = Math.min(118, 330 / np);
      var y0 = Math.max(112, 262 - (np - 1) * alto / 2);
      for (i = 0; i < np; i++) PUESTOS.push({ x: 700, y: y0 + i * alto, n: i + 1 });
    }

    function dibujo() {
      geometria();
      var s = defs(), m = cfg.terceros ? 44 : 24;

      if (cfg.terceros) {
        s += '<rect x="14" y="14" width="' + (W - 28) + '" height="' + (H - 28) + '" rx="20" fill="#eef1f5" stroke="' + GRIS + '" stroke-width="2" stroke-dasharray="9 7"/>';
        s += '<text x="36" y="40" font-size="12" fill="#8496a8" font-weight="700">Espacio facilitado por un tercero · IPS, alcaldía o secretaría de salud</text>';
      }
      s += '<rect x="' + m + '" y="' + (m + 14) + '" width="' + (W - m * 2) + '" height="' + (H - m * 2 - 14) + '" rx="18" fill="url(#simPiso)" stroke="#dde6ef" stroke-width="2"/>';
      s += '<rect x="' + m + '" y="' + (m + 14) + '" width="' + (W - m * 2) + '" height="' + (H - m * 2 - 14) + '" rx="18" fill="url(#simBaldosa)"/>';

      /* puertas */
      s += '<rect x="' + (m - 7) + '" y="412" width="14" height="74" rx="7" fill="url(#simMarca)"/>' +
           '<text x="' + (m + 22) + '" y="500" font-size="12" fill="#7b8ea3" font-weight="700">Entrada</text>' +
           '<rect x="' + (m - 7) + '" y="296" width="14" height="68" rx="7" fill="' + VERDE + '" opacity=".8"/>' +
           '<text x="' + (m + 22) + '" y="290" font-size="12" fill="#7b8ea3" font-weight="700">Salida</text>';

      if (cfg.kiosko) {
        s += '<g filter="url(#simSombra)">' +
          '<rect x="176" y="348" width="78" height="92" rx="12" fill="url(#simMarca)"/>' +
          '<rect x="188" y="362" width="54" height="42" rx="6" fill="#fff" opacity=".95"/>' +
          '<rect x="196" y="372" width="38" height="5" rx="2.5" fill="' + C.s + '"/>' +
          '<rect x="196" y="383" width="26" height="5" rx="2.5" fill="' + C.s + '" opacity=".6"/>' +
          '<rect x="196" y="394" width="32" height="5" rx="2.5" fill="' + C.s + '" opacity=".4"/>' +
          '<circle cx="215" cy="422" r="8" fill="' + C.a + '"/></g>' +
          '<text x="215" y="458" font-size="12" fill="#5b7187" font-weight="700" text-anchor="middle">Turno</text>' +
          '<text x="215" y="473" font-size="10.5" fill="#8496a8" text-anchor="middle">Sistema de gestión de filas</text>';

        s += '<g filter="url(#simSombra)">' +
          '<rect x="424" y="40" width="190" height="68" rx="12" fill="' + C.deep + '"/>' +
          '<circle id="simLuz" cx="596" cy="58" r="5" fill="' + C.a + '" class="sim-late"/>' +
          '<text x="440" y="64" font-size="10" fill="#9fc2dc" font-weight="700" letter-spacing="1.3">LLAMANDO</text>' +
          '<text id="simTurnoTxt" x="440" y="94" font-size="23" fill="#fff" font-weight="800">—</text>' +
          '<text id="simPuestoTxt" x="598" y="94" font-size="13" fill="' + C.a + '" font-weight="700" text-anchor="end">—</text></g>';
      } else {
        s += '<text x="300" y="470" font-size="11.5" fill="#8496a8" text-anchor="middle">Fila de atención</text>';
      }

      s += '<text x="196" y="160" font-size="12.5" fill="#5b7187" font-weight="700">Sala de espera · ' +
           P.sillas + (P.sillas === 1 ? ' silla' : ' sillas') + '</text>';
      SILLAS.forEach(function (p) {
        s += '<g opacity=".95">' +
          '<rect x="' + (p.x - 17) + '" y="' + (p.y - 6) + '" width="34" height="22" rx="7" fill="#e7eef6"/>' +
          '<rect x="' + (p.x - 17) + '" y="' + (p.y - 19) + '" width="34" height="13" rx="6" fill="#d6e2ef"/>' +
          '<rect x="' + (p.x - 14) + '" y="' + (p.y + 15) + '" width="4" height="7" rx="2" fill="#cdd9e6"/>' +
          '<rect x="' + (p.x + 10) + '" y="' + (p.y + 15) + '" width="4" height="7" rx="2" fill="#cdd9e6"/></g>';
      });

      s += marcador(W - m - 86, H - m - 34, 'esperando adicionales');

      s += '<text x="640" y="72" font-size="12.5" fill="#5b7187" font-weight="700">' +
           (cfg.terceros ? 'Módulo de Nueva EPS' : 'Puestos de atención') + '</text>';
      PUESTOS.forEach(function (p, i) {
        var h = Math.min(62, 330 / P.puestos - 18);
        s += '<g id="simPuesto' + i + '">' +
          '<circle class="simPulso" cx="' + (p.x - 54) + '" cy="' + p.y + '" r="16" fill="' + C.a + '" opacity="0"/>' +
          '<rect x="' + (p.x - 54) + '" y="' + (p.y - h / 2) + '" width="150" height="' + h + '" rx="12" fill="url(#simMueble)" stroke="#dbe4ee" stroke-width="2" filter="url(#simSombra)"/>' +
          '<rect class="simBarra" x="' + (p.x - 54) + '" y="' + (p.y - h / 2) + '" width="8" height="' + h + '" rx="4" fill="' + GRIS + '"/>' +
          '<rect x="' + (p.x + 8) + '" y="' + (p.y - 15) + '" width="42" height="28" rx="5" fill="' + C.deep + '"/>' +
          '<rect x="' + (p.x + 14) + '" y="' + (p.y - 9) + '" width="30" height="4" rx="2" fill="#fff" opacity=".6"/>' +
          '<rect x="' + (p.x + 14) + '" y="' + (p.y - 1) + '" width="18" height="4" rx="2" fill="#fff" opacity=".35"/>' +
          '<g transform="translate(' + (p.x + 76) + ',' + (p.y + 2) + ')">' +
            '<ellipse cx="0" cy="17" rx="13" ry="3.4" fill="#0E3F60" opacity=".12"/>' +
            '<circle cy="-13" r="9.5" fill="' + C.deep + '"/>' +
            '<path d="M-12,15 a12,15 0 0 1 24,0 z" fill="' + C.p + '"/></g></g>';
      });

      s += '<g id="simGente"></g><g id="simEfectos"></g>';
      return s;
    }

    function color(p) {
      if (/toKiosk|atKiosk/.test(p.estado)) return C.s;
      if (/toSeat|seated/.test(p.estado)) return p.dePie ? ROJO : GRIS;
      if (/toDesk|served/.test(p.estado)) return C.a;
      return p.remitido ? MORA : VERDE;
    }

    function libreSilla() { for (var i = 0; i < sillasLibres.length; i++) if (sillasLibres[i]) { sillasLibres[i] = false; return i; } return -1; }
    function marcar(q, o) {
      var i = puestos.indexOf(q), n = root.querySelector('#simPuesto' + i + ' .simBarra');
      if (n) n.setAttribute('fill', o ? C.a : GRIS);
      var pu = root.querySelector('#simPuesto' + i + ' .simPulso');
      if (pu) { pu.setAttribute('class', o ? 'simPulso sim-pulso' : 'simPulso'); pu.setAttribute('opacity', o ? '.4' : '0'); }
    }
    function libre() { for (var i = 0; i < puestos.length; i++) if (puestos[i].libre) return puestos[i]; return null; }

    function asignarSitio(p) {
      if (p.silla >= 0) { p.destino = SILLAS[p.silla]; p.dePie = false; }
      else {
        p.dePie = true; sinSilla++;
        var k = personas.filter(function (o) { return o.dePie; }).length;
        p.destino = { x: 334 + (k % 6) * 32, y: 400 + Math.floor(k / 6) * 36 };
      }
    }

    /* cuantos estan esperando a la vista: sentados, de pie o tomando turno */
    function enEspera() {
      return personas.filter(function (p) { return /toKiosk|atKiosk|toSeat|seated/.test(p.estado); }).length;
    }
    /* se dibujan todas las sillas mas diez personas de pie (nunca menos de 12) */
    function topeEspera() { return Math.max(12, P.sillas + 10); }

    function nace(manual, esperaPrevia) {
      if (enEspera() >= topeEspera()) {
        /* no cabe en pantalla: se guarda su hora de llegada y entra despues */
        colaOculta.push(tSim); llegados++; return;
      }
      if (esperaPrevia === undefined) llegados++;
      var g = el('g', { 'class': 'sim-persona' }, figura(C.s));
      capa.appendChild(g);
      var p = { el: g, x: ENTRADA.x, y: ENTRADA.y + 18, t: 0, silla: -1, puesto: null,
                turno: null, tSala: 0, tPrevio: esperaPrevia || 0, remitido: false, dePie: false, fase: Math.random() * 6 };
      if (cfg.kiosko) { p.estado = 'toKiosk'; p.destino = KIOSKO; }
      else { p.estado = 'toSeat'; p.silla = libreSilla(); asignarSitio(p); }
      if (cfg.origenes) globo(p, Math.random() < 0.6 ? cfg.origenes[0] : cfg.origenes[1]);
      if (manual) chispa(ENTRADA.x + 10, ENTRADA.y - 24, '+1', C.p);
      personas.push(p); pos(p); tinte(p, color(p));
    }

    return {
      dibujo: dibujo,
      iniciar: function () {
        capa = root.querySelector('#simGente');
        capaEfectos = root.querySelector('#simEfectos');
        kTurno = root.querySelector('#simTurnoTxt');
        kPuesto = root.querySelector('#simPuestoTxt');
        this.reset();
      },
      reset: function () {
        (personas || []).forEach(function (p) { p.el.remove(); });
        personas = [];
        puestos = PUESTOS.map(function (p) { return { info: p, libre: true }; });
        sillasLibres = SILLAS.map(function () { return true; });
        turnoSeq = 0; resueltos = 0; remitidos = 0; esperas = []; esperaMax = 0; colaOculta = [];
        colaMax = 0; tSpawn = 1; tSim = 0; ocupacion = 0; sinSilla = 0; llegados = 0;
        puestos.forEach(function (q) { marcar(q, false); });
        if (kTurno) { kTurno.textContent = '—'; kPuesto.textContent = '—'; }
      },

      tick: function (dt, vel) {
        var dtMin = dt * vel * cfg.minPorSegundo;
        tSim += dtMin;
        ocupacion += puestos.filter(function (q) { return !q.libre; }).length * dtMin;

        tSpawn -= dtMin;
        var guarda = 0;
        while (tSpawn <= 0 && guarda++ < 60) { tSpawn += expo(60 / P.demanda); nace(false); }

        /* si se libero espacio en pantalla, entra el mas antiguo de la cola oculta */
        var hueco = 0;
        while (colaOculta.length && enEspera() < topeEspera() && hueco++ < 6) {
          nace(false, tSim - colaOculta.shift());
        }
        pintarMas(colaOculta.length);

        personas.forEach(function (p) {
          var fin = mover(p, p.destino, 86 * vel, dt);
          pos(p);
          if (!fin) return;

          if (p.estado === 'toKiosk') {
            p.estado = 'atKiosk'; p.t = 0.8; p.destino = null;
            turnoSeq++; p.turno = 'A-' + String(turnoSeq).padStart(3, '0');
            globo(p, p.turno); tinte(p, color(p));

          } else if (p.estado === 'atKiosk') {
            p.t -= dtMin;
            if (p.t <= 0) { p.estado = 'toSeat'; p.silla = libreSilla(); asignarSitio(p); tinte(p, color(p)); }

          } else if (p.estado === 'toSeat') {
            p.estado = 'seated'; p.destino = null; p.tSala = p.tPrevio || 0;
            if (!cfg.kiosko) { turnoSeq++; p.turno = 'A-' + String(turnoSeq).padStart(3, '0'); }
            tinte(p, color(p));

          } else if (p.estado === 'seated') {
            p.tSala += dtMin;
            if (p.dePie && sillasLibres.indexOf(true) !== -1) {
              p.silla = libreSilla(); p.dePie = false; p.estado = 'toSeat'; p.destino = SILLAS[p.silla]; tinte(p, color(p));
            }

          } else if (p.estado === 'toDesk') {
            p.estado = 'served'; p.t = duracion(P.duracion);
            p.destino = null; globo(p, null); tinte(p, color(p));

          } else if (p.estado === 'served') {
            p.t -= dtMin;
            if (p.t <= 0) {
              var tasaRem = (P.resuelve !== undefined) ? (100 - P.resuelve) / 100 : 0;
              p.remitido = Math.random() < tasaRem;
              if (p.remitido) { remitidos++; globo(p, 'Remitido'); chispa(p.x, p.y - 30, 'remitido', MORA); }
              else { resueltos++; chispa(p.x, p.y - 30, 'resuelto', VERDE); }
              p.estado = 'toExit'; p.destino = SALIDA;
              if (p.puesto) { p.puesto.libre = true; marcar(p.puesto, false); p.puesto = null; }
              tinte(p, color(p));
            }

          } else if (p.estado === 'toExit') { p.estado = 'done'; }
        });

        var q = libre();
        if (q) {
          var sig = null;
          personas.forEach(function (p) { if (p.estado === 'seated' && (!sig || p.turno < sig.turno)) sig = p; });
          if (sig) {
            q.libre = false; marcar(q, true);
            if (sig.silla >= 0) sillasLibres[sig.silla] = true;
            sig.silla = -1; sig.dePie = false; sig.puesto = q; sig.estado = 'toDesk';
            sig.destino = { x: q.info.x - 78, y: q.info.y + 2 };
            esperas.push(sig.tSala);
            if (sig.tSala > esperaMax) esperaMax = sig.tSala;
            if (kTurno) { kTurno.textContent = sig.turno; kPuesto.textContent = 'Puesto ' + q.info.n; }
            tinte(sig, color(sig));
          }
        }

        var cola = personas.filter(function (p) { return /toKiosk|atKiosk|toSeat|seated/.test(p.estado); }).length + colaOculta.length;
        if (cola > colaMax) colaMax = cola;
        personas = personas.filter(function (p) { if (p.estado === 'done') { p.el.remove(); return false; } return true; });
      },

      /* tasa observada: incluye las llegadas agregadas a mano */
      tasa: function () { return tSim >= 15 ? llegados / tSim * 60 : P.demanda; },

      kpis: function () {
        var cola = personas.filter(function (p) { return /toKiosk|atKiosk|toSeat|seated/.test(p.estado); }).length + colaOculta.length;
        var prom = esperas.length ? esperas.reduce(function (a, b) { return a + b; }, 0) / esperas.length : 0;
        var util = tSim > 0 ? (ocupacion / (tSim * P.puestos) * 100) : 0;
        var porJornada = tSim >= 60 ? Math.round((resueltos + remitidos) / tSim * 480) : '—';
        var out = [
          { l: 'Tiempo simulado', v: reloj(tSim),
            d: 'Tiempo transcurrido dentro del modelo, no tiempo real. A velocidad x1, un segundo de reloj equivale a un minuto simulado.' },
          { l: 'En espera', v: cola,
            d: 'Afiliados que ya están en el punto y todavía no han sido llamados a un puesto: incluye a quienes toman turno, están sentados o esperan de pie. En pantalla se dibujan todas las sillas ocupadas más diez personas de pie; si la demanda supera esa cifra, el resto se cuenta aquí y aparece como «esperando adicionales» en la esquina, conservando su tiempo de espera.' },
          { l: 'Espera promedio', v: Math.round(prom) + ' min',
            d: 'Minutos que pasan, en promedio, desde que el afiliado queda en la sala hasta que lo llaman a un puesto. No incluye la duración de la atención.' },
          { l: 'Espera máxima', v: Math.round(esperaMax) + ' min',
            d: 'La espera más larga registrada desde que inició la simulación, medida igual que la promedio: de la llegada a la sala hasta el llamado.' },
          { l: 'Utilización de puestos', v: Math.round(util) + '%',
            d: 'Porcentaje del tiempo en que los puestos estuvieron ocupados atendiendo. Cerca de 100% significa que no hubo holgura: cualquier pico se convierte en fila.' }
        ];
        if (P.resuelve !== undefined) {
          out.push({ l: 'Resueltos en el punto', v: resueltos,
            d: 'Afiliados atendidos cuyo caso quedó cerrado en el punto, sin necesidad de otro canal.' });
          out.push({ l: 'Remitidos a otro canal', v: remitidos,
            d: 'Afiliados que también fueron atendidos y ocuparon un puesto, pero cuyo caso excedía la capacidad resolutiva del punto y debió continuar en otro punto o canal.' });
        } else {
          out.push({ l: 'Atendidos', v: resueltos,
            d: 'Afiliados que completaron su atención y salieron del punto.' });
        }
        out.push({ l: 'Capacidad por jornada 8 h', v: porJornada,
          d: 'Proyección: al ritmo que lleva la simulación, cuántas atenciones se completarían en una jornada de ocho horas. Aparece cuando hay al menos una hora simulada.' });
        return out;
      },

      lectura: function () {
        var tasa = this.tasa();
        var rho = (tasa / 60) * P.duracion / P.puestos;
        var prom = esperas.length ? esperas.reduce(function (a, b) { return a + b; }, 0) / esperas.length : 0;
        var obs = tSim >= 15 ? ' (demanda observada: ' + tasa.toFixed(1) + ' por hora)' : '';
        if (rho >= 1)
          return { t: 'grave', m: 'La demanda supera la capacidad instalada: ' + Math.round(rho * 100) + '% de carga' + obs + '. La fila crece sin estabilizarse; se requieren más puestos o una atención más corta.' };
        if (rho > 0.85)
          return { t: 'aviso', m: 'Capacidad al límite: ' + Math.round(rho * 100) + '% de carga' + obs + '. Cualquier variación dispara la espera, que hoy promedia ' + Math.round(prom) + ' min.' };
        if (sinSilla > 0)
          return { t: 'aviso', m: 'La carga es manejable (' + Math.round(rho * 100) + '%), pero la sala se quedó sin sillas: conviene revisar el aforo.' };
        return { t: 'ok', m: 'Operación estable: ' + Math.round(rho * 100) + '% de carga sobre los puestos' + obs + ' y una espera promedio de ' + Math.round(prom) + ' min.' };
      },

      leyenda: function () {
        var L = [{ c: C.s, t: cfg.kiosko ? 'Llegando o tomando turno' : 'Llegando al punto' },
                 { c: GRIS, t: 'Sentado en sala' },
                 { c: ROJO, t: 'Esperando de pie, sin silla' },
                 { c: C.a, t: 'En atención' },
                 { c: VERDE, t: 'Resuelto en el punto' }];
        if (P.resuelve !== undefined) L.push({ c: MORA, t: 'Remitido a otro canal' });
        return L;
      },

      extra: cfg.evolucion ? {
        etiqueta: cfg.evolucion.etiquetaOff,
        accion: function (btn, aplicar) {
          var on = btn.getAttribute('data-on') !== '1';
          btn.setAttribute('data-on', on ? '1' : '0');
          btn.textContent = on ? cfg.evolucion.etiquetaOn : cfg.evolucion.etiquetaOff;
          btn.classList.toggle('pri', on);
          aplicar('resuelve', on ? cfg.evolucion.resuelveR : cfg.evolucion.resuelveBase);
        }
      } : null,

      pico: function () { nace(true); }
    };
  }

  /* ============================================================
     MOTOR 2 — RUTA (A-IT)
     ============================================================ */
  function motorRuta() {
    var BASE = cfg.base, M = [];
    var asesor, personas, atendidos, llegados, semillas, visitas, idx, estado, tAtiende;
    var tSpawn, tSim, tEnPunto, capa, viajeProg, viajeDesde, viajeHasta, esperas;

    function geometria() {
      M = cfg.puntos.slice(0, P.municipios).map(function (p, i) {
        return { x: p.x, y: p.y, n: 'Municipio ' + String.fromCharCode(65 + i) };
      });
    }

    function dibujo() {
      geometria();
      var s = defs();
      s += '<rect x="24" y="24" width="' + (W - 48) + '" height="' + (H - 48) + '" rx="18" fill="url(#simPiso)" stroke="#dde6ef" stroke-width="2"/>';
      s += '<rect x="24" y="24" width="' + (W - 48) + '" height="' + (H - 48) + '" rx="18" fill="url(#simBaldosa)"/>';
      s += '<text x="44" y="52" font-size="12.5" fill="#5b7187" font-weight="700">Territorio sin presencia física institucional</text>';

      var d = 'M' + BASE.x + ' ' + BASE.y;
      M.forEach(function (m) { d += ' L' + m.x + ' ' + m.y; });
      d += ' L' + BASE.x + ' ' + BASE.y;
      s += '<path d="' + d + '" stroke="' + GRIS + '" stroke-width="3.5" fill="none" stroke-dasharray="9 10" opacity=".65" class="sim-flujo"/>';

      s += '<g filter="url(#simSombra)">' +
        '<rect x="' + (BASE.x - 36) + '" y="' + (BASE.y - 32) + '" width="72" height="64" rx="12" fill="url(#simMarca)"/>' +
        '<rect x="' + (BASE.x - 23) + '" y="' + (BASE.y - 19) + '" width="19" height="17" rx="3" fill="#fff" opacity=".92"/>' +
        '<rect x="' + (BASE.x + 3) + '" y="' + (BASE.y - 19) + '" width="19" height="17" rx="3" fill="#fff" opacity=".92"/>' +
        '<rect x="' + (BASE.x - 11) + '" y="' + (BASE.y + 6) + '" width="22" height="26" rx="4" fill="' + C.a + '"/></g>' +
        '<text x="' + BASE.x + '" y="' + (BASE.y + 54) + '" font-size="11.5" fill="#7b8ea3" font-weight="700" text-anchor="middle">Base</text>';

      M.forEach(function (m, i) {
        s += '<g id="simMun' + i + '">' +
          '<circle class="simHalo" cx="' + m.x + '" cy="' + m.y + '" r="46" fill="' + C.s + '" opacity=".10"/>' +
          '<ellipse cx="' + m.x + '" cy="' + (m.y + 18) + '" rx="13" ry="3.5" fill="#0E3F60" opacity=".14"/>' +
          '<path d="M' + m.x + ' ' + (m.y - 28) + ' a17,17 0 0 1 17,17 c0,12 -17,28 -17,28 c0,0 -17,-16 -17,-28 a17,17 0 0 1 17,-17 z" fill="url(#simMarca)"/>' +
          '<circle cx="' + m.x + '" cy="' + (m.y - 11) + '" r="6.5" fill="#fff"/>' +
          '<text x="' + m.x + '" y="' + (m.y + 38) + '" font-size="11.5" fill="#5b7187" font-weight="700" text-anchor="middle">' + m.n + '</text>' +
          '<text class="simCola" x="' + m.x + '" y="' + (m.y + 52) + '" font-size="11" fill="' + C.a + '" font-weight="700" text-anchor="middle"></text></g>';
      });

      s += '<g id="simGente"></g><g id="simAsesor"></g><g id="simEfectos"></g>';
      return s;
    }

    function silla(i, k) { var m = M[i]; return { x: m.x - 42 + (k % 3) * 29, y: m.y + 64 + Math.floor(k / 3) * 24 }; }

    function nace(forz, semilla) {
      var i = (typeof forz === 'number') ? forz : Math.floor(Math.random() * M.length);
      var k = personas.filter(function (p) { return p.mun === i && p.estado === 'espera'; }).length;
      if (semilla) semillas++; else llegados++;
      if (k >= 6) return;
      var g = el('g', { 'class': 'sim-persona' }, figura(GRIS, 0.8));
      capa.appendChild(g);
      var s = silla(i, k);
      personas.push({ el: g, mun: i, estado: 'espera', x: s.x, y: s.y, tEspera: 0, fase: Math.random() * 6 });
      pos(personas[personas.length - 1]);
    }

    return {
      dibujo: dibujo,

      iniciar: function () {
        capa = root.querySelector('#simGente');
        capaEfectos = root.querySelector('#simEfectos');
        var ga = root.querySelector('#simAsesor');
        /* el asesor viaja en vehículo y atiende a pie */
        ga.innerHTML = '<g id="simAsesorFig">' +
          '<ellipse cx="0" cy="18" rx="16" ry="4" fill="#0E3F60" opacity=".16"/>' +
          '<g id="simVeh" opacity="0"><rect x="-22" y="-14" width="44" height="22" rx="6" fill="' + C.a + '"/>' +
            '<rect x="-12" y="-24" width="24" height="12" rx="4" fill="' + C.a + '" opacity=".85"/>' +
            '<circle cx="-12" cy="10" r="6" fill="' + C.deep + '"/><circle cx="12" cy="10" r="6" fill="' + C.deep + '"/></g>' +
          '<g id="simPie"><circle cy="-15" r="10.5" fill="' + C.a + '"/>' +
            '<path d="M-13,16 a13,17 0 0 1 26,0 z" fill="' + C.a + '"/>' +
            '<rect x="11" y="-5" width="16" height="14" rx="3" fill="' + C.deep + '"/></g></g>';
        asesor = { el: ga.querySelector('#simAsesorFig'), x: BASE.x, y: BASE.y, fase: 0 };
        this.reset();
      },

      reset: function () {
        (personas || []).forEach(function (p) { p.el.remove(); });
        personas = []; atendidos = 0; llegados = 0; semillas = 0; visitas = 0; esperas = [];
        idx = 0; estado = 'viaja'; tAtiende = 0; tSpawn = 2; tSim = 0; tEnPunto = 0;
        viajeProg = 0; viajeDesde = { x: BASE.x, y: BASE.y }; viajeHasta = null;
        asesor.x = BASE.x; asesor.y = BASE.y; pos(asesor);
        M.forEach(function (m, i) { nace(i, true); if (Math.random() < 0.6) nace(i, true); });
      },

      modoAsesor: function (viajando) {
        var v = root.querySelector('#simVeh'), pie = root.querySelector('#simPie');
        if (v) v.setAttribute('opacity', viajando ? '1' : '0');
        if (pie) pie.setAttribute('opacity', viajando ? '0' : '1');
      },

      tick: function (dt, vel) {
        var dtMin = dt * vel * cfg.minPorSegundo;
        tSim += dtMin;

        var porMin = (P.demanda * M.length) / (24 * 60);
        tSpawn -= dtMin;
        if (tSpawn <= 0) { tSpawn = expo(1 / porMin); nace(); }

        personas.forEach(function (p) { if (p.estado === 'espera') p.tEspera += dtMin; });

        if (estado === 'viaja') {
          this.modoAsesor(true);
          if (!viajeHasta) {
            viajeHasta = { x: M[idx].x + 62, y: M[idx].y + 72 };
            viajeDesde = { x: asesor.x, y: asesor.y };
            viajeProg = 0;
          }
          viajeProg += dtMin / (P.viaje * 60);
          var t = Math.min(1, viajeProg);
          var dx0 = viajeHasta.x - viajeDesde.x, dy0 = viajeHasta.y - viajeDesde.y;
          if (Math.sqrt(dx0 * dx0 + dy0 * dy0) < 6) {
            /* ruta de un solo municipio: el asesor regresa a la base y vuelve */
            if (t < 0.5) {
              asesor.x = viajeDesde.x + (BASE.x - viajeDesde.x) * (t / 0.5);
              asesor.y = viajeDesde.y + (BASE.y - viajeDesde.y) * (t / 0.5);
            } else {
              asesor.x = BASE.x + (viajeHasta.x - BASE.x) * ((t - 0.5) / 0.5);
              asesor.y = BASE.y + (viajeHasta.y - BASE.y) * ((t - 0.5) / 0.5);
            }
          } else {
            asesor.x = viajeDesde.x + dx0 * t;
            asesor.y = viajeDesde.y + dy0 * t;
          }
          pos(asesor);
          if (t >= 1) {
            estado = 'atiende'; visitas++; tEnPunto = 0; viajeHasta = null;
            this.modoAsesor(false);
            var h = root.querySelector('#simMun' + idx + ' .simHalo');
            if (h) { h.setAttribute('fill', C.a); h.setAttribute('opacity', '.22'); h.setAttribute('class', 'simHalo sim-pulso'); }
            chispa(M[idx].x, M[idx].y - 40, 'visita', C.a);
          }

        } else if (estado === 'atiende') {
          tEnPunto += dtMin;
          var enEspera = personas.filter(function (p) { return p.mun === idx && p.estado === 'espera'; });
          if (tAtiende > 0) {
            tAtiende -= dtMin;
            if (tAtiende <= 0 && asesor.act) {
              asesor.act.estado = 'listo'; tinte(asesor.act, VERDE);
              chispa(asesor.act.x, asesor.act.y - 24, 'atendido', VERDE);
              esperas.push(asesor.act.tEspera);
              atendidos++; asesor.act = null;
            }
          } else if (enEspera.length && tEnPunto < P.jornada * 60) {
            var p0 = enEspera[0];
            p0.estado = 'atencion'; tinte(p0, C.a);
            asesor.act = p0; tAtiende = duracion(P.duracion);
          } else {
            var h2 = root.querySelector('#simMun' + idx + ' .simHalo');
            if (h2) { h2.setAttribute('fill', C.s); h2.setAttribute('opacity', '.10'); h2.setAttribute('class', 'simHalo'); }
            idx = (idx + 1) % M.length; estado = 'viaja';
          }
        }

        M.forEach(function (m, i) {
          var n = personas.filter(function (p) { return p.mun === i && p.estado === 'espera'; }).length;
          var t2 = root.querySelector('#simMun' + i + ' .simCola');
          if (t2) t2.textContent = n ? n + ' en espera' : '';
        });
      },

      tasa: function () { return tSim >= 60 ? (llegados / (tSim / 60 / 24)) / M.length : P.demanda; },

      kpis: function () {
        var esp = personas.filter(function (p) { return p.estado === 'espera'; }).length;
        var total = llegados + semillas;
        var cob = total > 0 ? Math.min(100, Math.round(atendidos / total * 100)) : 0;
        var prom = esperas.length ? esperas.reduce(function (a, b) { return a + b; }, 0) / esperas.length : 0;
        return [
          { l: 'Tiempo simulado', v: Math.round(tSim / 60) + ' h',
            d: 'Tiempo transcurrido dentro del modelo, no tiempo real. A velocidad x1, un segundo de reloj equivale a media hora simulada.' },
          { l: 'En espera en territorio', v: esp,
            d: 'Afiliados que ya solicitaron atención en algún municipio y siguen esperando a que el asesor llegue. En pantalla se dibujan hasta seis por municipio; el número junto a cada punto indica la cola real.' },
          { l: 'Atendidos', v: atendidos,
            d: 'Afiliados atendidos por el asesor en el territorio desde que inició la simulación.' },
          { l: 'Cobertura acumulada', v: cob + '%',
            d: 'Atendidos sobre el total de afiliados que han solicitado atención, incluida la cola que ya existía al iniciar. Por debajo de 100% la demanda se acumula más rápido de lo que la ruta alcanza a resolver.' },
          { l: 'Espera promedio', v: (prom / 60 / 24).toFixed(1) + ' días',
            d: 'Días que pasan, en promedio, desde que el afiliado solicita atención hasta que el asesor llega a su municipio y lo atiende.' },
          { l: 'Visitas realizadas', v: visitas,
            d: 'Paradas completadas por el asesor. Cada vuelta a la ruta suma una visita por municipio.' },
          { l: 'Ciclo de la ruta', v: Math.round(M.length * (P.viaje + P.jornada)) + ' h',
            d: 'Horas que toma recorrer la ruta completa una vez: los desplazamientos más la jornada de atención en cada municipio. Es la espera máxima posible entre dos visitas.' },
          { l: 'Estado', v: estado === 'viaja' ? 'En ruta' : 'Atendiendo',
            d: 'Qué está haciendo el asesor en este momento: desplazándose entre municipios o atendiendo en una parada.' }
        ];
      },

      lectura: function () {
        var horasCiclo = M.length * (P.viaje + P.jornada);
        var atencionesPorVisita = Math.floor(P.jornada * 60 / P.duracion);
        var capacidadCiclo = atencionesPorVisita * M.length;
        var tasaDia = this.tasa();
        var demandaCiclo = tasaDia * M.length * (horasCiclo / 24);
        var obs = tSim >= 60 ? ' (demanda observada: ' + tasaDia.toFixed(1) + ' por municipio y día)' : '';
        var cob = demandaCiclo > 0 ? capacidadCiclo / demandaCiclo : 1;
        if (cob < 1)
          return { t: 'grave', m: 'La ruta no alcanza: en un ciclo de ' + Math.round(horasCiclo) + ' h se acumulan unas ' + Math.round(demandaCiclo) + ' solicitudes y solo se pueden atender ' + capacidadCiclo + obs + '. Conviene acortar la ruta, alargar la jornada o reducir la duración de la atención.' };
        if (cob < 1.2)
          return { t: 'aviso', m: 'La ruta cubre la demanda con poco margen: ' + Math.round(cob * 100) + '% de capacidad sobre lo que llega' + obs + '. Un aumento dejaría casos sin atender.' };
        return { t: 'ok', m: 'La ruta cubre la demanda: capacidad de ' + capacidadCiclo + ' atenciones por ciclo frente a unas ' + Math.round(demandaCiclo) + ' solicitudes acumuladas' + obs + '.' };
      },

      leyenda: function () {
        return [{ c: C.a, t: 'Asesor itinerante' },
                { c: GRIS, t: 'Afiliado esperando la visita' },
                { c: VERDE, t: 'Atención resuelta en el territorio' }];
      },

      extra: null,
      pico: function () { nace(); chispa(M[Math.floor(Math.random() * M.length)].x, 0, '', C.p); }
    };
  }

  /* ============================================================
     MOTOR 3 — REMOTO (AB-T)
     ============================================================ */
  function motorRemoto() {
    var HUB = cfg.hub, MOVIL = cfg.movil;
    var puntos, asesoresLibres, equipos, digital, presencial, llegados, colaOculta;
    var tSpawn, tSim, esperas, capa, capaLineas, ocupacion;

    function dibujo() {
      var s = defs();
      s += '<rect x="24" y="24" width="' + (W - 48) + '" height="' + (H - 48) + '" rx="18" fill="url(#simPiso)" stroke="#dde6ef" stroke-width="2"/>';
      s += '<rect x="24" y="24" width="' + (W - 48) + '" height="' + (H - 48) + '" rx="18" fill="url(#simBaldosa)"/>';
      s += '<text x="44" y="52" font-size="12.5" fill="#5b7187" font-weight="700">Zona dispersa · baja concentración de afiliados</text>';
      s += marcador(W - 24 - 86, H - 24 - 34, 'solicitudes adicionales');

      var alto = 58 + P.asesores * 16;
      s += '<g filter="url(#simSombra)">' +
        '<rect x="' + (HUB.x - 98) + '" y="' + (HUB.y - 64) + '" width="196" height="' + alto + '" rx="15" fill="url(#simMueble)" stroke="#dbe4ee" stroke-width="2"/>' +
        '<path d="M' + (HUB.x - 98) + ' ' + (HUB.y - 49) + ' v-0 a15,15 0 0 1 15,-15 h166 a15,15 0 0 1 15,15 v15 h-196 z" fill="url(#simMarca)"/>' +
        '<text x="' + HUB.x + '" y="' + (HUB.y - 44) + '" font-size="12" fill="#fff" font-weight="700" text-anchor="middle">Canales digitales</text>' +
        '<text x="' + HUB.x + '" y="' + (HUB.y - 18) + '" font-size="11" fill="#7b8ea3" text-anchor="middle">WhatsApp · Call Center</text>' +
        '<circle id="simHubLuz" cx="' + (HUB.x + 78) + '" cy="' + (HUB.y - 49) + '" r="5.5" fill="' + GRIS + '"/>';
      for (var i = 0; i < P.asesores; i++) {
        var fx = HUB.x - 98 + 42 + (i % 3) * 56, fy = HUB.y + 16 + Math.floor(i / 3) * 34;
        s += '<g id="simAsesor' + i + '" transform="translate(' + fx + ',' + fy + ')">' +
             '<ellipse cx="0" cy="14" rx="11" ry="3" fill="#0E3F60" opacity=".12"/>' +
             '<circle cy="-11" r="8.5" fill="' + C.deep + '"/>' +
             '<path d="M-10,12 a10,13 0 0 1 20,0 z" class="simAsCuerpo" fill="' + C.p + '"/></g>';
      }
      s += '</g>';

      var ne = P.equipos;
      s += '<g filter="url(#simSombra)">' +
        '<rect x="' + (MOVIL.x - 88) + '" y="' + (MOVIL.y - 40) + '" width="176" height="80" rx="14" fill="url(#simMueble)" stroke="#dbe4ee" stroke-width="2"/>' +
        '<text x="' + MOVIL.x + '" y="' + (MOVIL.y - 16) + '" font-size="11.5" fill="#5b7187" font-weight="700" text-anchor="middle">Acompañamiento presencial</text>' +
        '<text x="' + MOVIL.x + '" y="' + (MOVIL.y + 2) + '" font-size="11" fill="#8496a8" text-anchor="middle">' +
          (ne === 0 ? 'Sin equipos asignados' : ne + (ne === 1 ? ' equipo disponible' : ' equipos disponibles')) + '</text></g>';

      s += '<g id="simLineas"></g><g id="simGente"></g><g id="simEfectos"></g>';
      return s;
    }

    return {
      dibujo: dibujo,

      iniciar: function () {
        capa = root.querySelector('#simGente');
        capaLineas = root.querySelector('#simLineas');
        capaEfectos = root.querySelector('#simEfectos');
        this.reset();
      },

      reset: function () {
        capa.innerHTML = ''; capaLineas.innerHTML = '';
        digital = 0; presencial = 0; llegados = 0; tSpawn = 1; tSim = 0; esperas = []; ocupacion = 0; colaOculta = [];
        asesoresLibres = P.asesores;
        puntos = cfg.afiliados.map(function (a) {
          var g = el('g', { 'class': 'sim-persona' }, figura(GRIS, 0.78));
          capa.appendChild(g);
          var p = { el: g, x: a.x, y: a.y, estado: 'inactivo', t: 0, linea: null, espera: 0, fase: 0 };
          pos(p); return p;
        });
        equipos = [];
        for (var i = 0; i < P.equipos; i++) {
          var g2 = el('g', {}, figura(C.a, 0.8));
          capa.appendChild(g2);
          var e = { el: g2, x: MOVIL.x - 40 + i * 40, y: MOVIL.y - 60,
                    base: { x: MOVIL.x - 40 + i * 40, y: MOVIL.y - 60 },
                    estado: 'base', objetivo: null, t: 0, fase: 0 };
          pos(e); equipos.push(e);
        }
      },

      tick: function (dt, vel) {
        var dtMin = dt * vel * cfg.minPorSegundo;
        tSim += dtMin;
        ocupacion += (P.asesores - asesoresLibres) * dtMin;

        tSpawn -= dtMin;
        var guarda = 0;
        while (tSpawn <= 0 && guarda++ < 60) { tSpawn += expo(60 / P.demanda); this.nueva(); }

        /* las solicitudes que no caben en pantalla entran en cuanto hay sitio,
           conservando el tiempo que ya llevaban esperando */
        var hueco = 0;
        while (colaOculta.length && hueco++ < 6) {
          var libre0 = puntos.filter(function (q) { return q.estado === 'inactivo'; });
          if (!libre0.length) break;
          var q0 = libre0[Math.floor(Math.random() * libre0.length)];
          q0.estado = 'cola'; q0.espera = tSim - colaOculta.shift();
          tinte(q0, C.s); globo(q0, 'Solicitud');
        }
        pintarMas(colaOculta.length);

        var self = this;
        puntos.forEach(function (p) {
          if (p.estado === 'cola') {
            p.espera += dtMin;
            if (asesoresLibres > 0) {
              asesoresLibres--;
              p.estado = 'gestion';
              p.t = duracion(P.duracion);
              esperas.push(p.espera);
              var ln = el('path', {
                d: 'M' + p.x + ' ' + p.y + ' Q ' + ((p.x + HUB.x) / 2) + ' ' + (Math.min(p.y, HUB.y) - 60) + ' ' + (HUB.x - 98) + ' ' + HUB.y,
                stroke: C.s, 'stroke-width': 2.6, fill: 'none', 'stroke-dasharray': '7 8', opacity: '.9', 'class': 'sim-flujo'
              });
              capaLineas.appendChild(ln); p.linea = ln;
            }
          } else if (p.estado === 'gestion') {
            p.t -= dtMin;
            if (p.t <= 0) {
              asesoresLibres++;
              if (p.linea) { p.linea.remove(); p.linea = null; }
              if (Math.random() < P.presencial / 100) {
                p.estado = 'requiere'; tinte(p, MORA); globo(p, 'Visita');
              } else {
                p.estado = 'resuelto'; tinte(p, VERDE); globo(p, null); digital++;
                chispa(p.x, p.y - 26, 'resuelto', VERDE); p.t = 8;
              }
            }
          } else if (p.estado === 'resuelto') {
            p.t -= dtMin;
            if (p.t <= 0) { p.estado = 'inactivo'; tinte(p, GRIS); globo(p, null); }
          }
        });

        equipos.forEach(function (e) {
          if (e.estado === 'base') {
            var pend = puntos.filter(function (p) {
              return p.estado === 'requiere' && !equipos.some(function (o) { return o.objetivo === p; });
            })[0];
            if (pend) { e.objetivo = pend; e.estado = 'va'; }
          } else if (e.estado === 'va') {
            var o = e.objetivo;
            if (!o || o.estado !== 'requiere') { e.estado = 'vuelve'; e.objetivo = null; }
            else if (mover(e, { x: o.x + 26, y: o.y + 6 }, 70 * vel, dt)) { e.estado = 'atiende'; e.t = 45; }
            pos(e);
          } else if (e.estado === 'atiende') {
            e.t -= dtMin;
            if (e.t <= 0) {
              var o2 = e.objetivo;
              o2.estado = 'resuelto'; tinte(o2, VERDE); globo(o2, null); o2.t = 8;
              chispa(o2.x, o2.y - 26, 'resuelto', VERDE);
              presencial++; e.objetivo = null; e.estado = 'vuelve';
            }
          } else if (e.estado === 'vuelve') {
            if (mover(e, e.base, 70 * vel, dt)) e.estado = 'base';
            pos(e);
          }
        });

        var activos = puntos.filter(function (p) { return p.estado === 'gestion'; }).length;
        for (var i = 0; i < P.asesores; i++) {
          var cu = root.querySelector('#simAsesor' + i + ' .simAsCuerpo');
          if (cu) cu.setAttribute('fill', i < activos ? C.a : C.p);
        }
        var luz = root.querySelector('#simHubLuz');
        if (luz) {
          luz.setAttribute('fill', activos ? C.a : GRIS);
          luz.setAttribute('class', activos ? 'sim-late' : '');
        }
      },

      nueva: function () {
        var libres = puntos.filter(function (p) { return p.estado === 'inactivo'; });
        if (!libres.length) { colaOculta.push(tSim); llegados++; return; }
        var p0 = libres[Math.floor(Math.random() * libres.length)];
        p0.estado = 'cola'; p0.espera = 0; tinte(p0, C.s); globo(p0, 'Solicitud');
        llegados++;
      },

      tasa: function () { return tSim >= 15 ? llegados / tSim * 60 : P.demanda; },

      kpis: function () {
        var cola = puntos.filter(function (p) { return p.estado === 'cola'; }).length + colaOculta.length;
        var gest = puntos.filter(function (p) { return p.estado === 'gestion'; }).length;
        var vis = puntos.filter(function (p) { return p.estado === 'requiere'; }).length;
        var prom = esperas.length ? esperas.reduce(function (a, b) { return a + b; }, 0) / esperas.length : 0;
        var util = tSim > 0 ? ocupacion / (tSim * P.asesores) * 100 : 0;
        return [
          { l: 'Tiempo simulado', v: reloj(tSim),
            d: 'Tiempo transcurrido dentro del modelo, no tiempo real. A velocidad x1, un segundo de reloj equivale a dos minutos simulados.' },
          { l: 'En cola', v: cola,
            d: 'Solicitudes que ya entraron por WhatsApp o Call Center y que ningún asesor ha tomado todavía. En pantalla se dibujan hasta diez; el resto se cuenta aquí y aparece como «solicitudes adicionales» en la esquina, conservando su tiempo de espera.' },
          { l: 'En gestión digital', v: gest,
            d: 'Solicitudes que un asesor está atendiendo en este momento por canal digital.' },
          { l: 'Esperando visita', v: vis,
            d: 'Casos que el canal digital no pudo cerrar y que esperan a que un equipo se desplace al territorio.' },
          { l: 'Espera promedio', v: Math.round(prom) + ' min',
            d: 'Minutos que pasan, en promedio, desde que entra la solicitud hasta que un asesor la toma. No incluye el tiempo de la gestión.' },
          { l: 'Utilización de asesores', v: Math.round(util) + '%',
            d: 'Porcentaje del tiempo en que los asesores del canal digital estuvieron ocupados. Cerca de 100% significa que no hay holgura ante picos.' },
          { l: 'Resueltos por canal digital', v: digital,
            d: 'Casos cerrados sin que nadie tuviera que desplazarse al territorio.' },
          { l: 'Resueltos con visita', v: presencial,
            d: 'Casos cerrados después del acompañamiento presencial de un equipo en el territorio.' }
        ];
      },

      lectura: function () {
        var tasa = this.tasa();
        var rho = (tasa / 60) * P.duracion / P.asesores;
        var visitasHora = tasa * P.presencial / 100;
        var capVisitas = P.equipos * (60 / 75);
        var obs = tSim >= 15 ? ' (demanda observada: ' + tasa.toFixed(1) + ' por hora)' : '';
        if (rho >= 1)
          return { t: 'grave', m: 'El canal digital está sobrecargado: ' + Math.round(rho * 100) + '% de carga' + obs + '. Las solicitudes se acumulan; se requieren más asesores o gestiones más cortas.' };
        if (P.presencial > 0 && visitasHora > capVisitas)
          return { t: 'aviso', m: 'El canal digital responde, pero los casos que requieren visita (' + visitasHora.toFixed(1) + ' por hora) superan lo que alcanzan a cubrir ' + P.equipos + (P.equipos === 1 ? ' equipo' : ' equipos') + '. La cola de visitas crecerá.' };
        if (rho > 0.85)
          return { t: 'aviso', m: 'Canal digital al límite: ' + Math.round(rho * 100) + '% de carga' + obs + '. Poco margen ante picos de demanda.' };
        return { t: 'ok', m: 'Operación estable: ' + Math.round(rho * 100) + '% de carga en el canal digital' + obs + ' y los casos presenciales se cubren con los equipos asignados.' };
      },

      leyenda: function () {
        return [{ c: GRIS, t: 'Afiliado en zona dispersa' },
                { c: C.s, t: 'Solicitud en cola o en gestión' },
                { c: MORA, t: 'Requiere acompañamiento presencial' },
                { c: C.a, t: 'Equipo presencial en desplazamiento' },
                { c: VERDE, t: 'Necesidad resuelta' }];
      },

      extra: null,
      pico: function () { this.nueva(); }
    };
  }

  /* ============================================================
     CARCASA
     ============================================================ */
  var motor = cfg.modo === 'ruta' ? motorRuta() : cfg.modo === 'remoto' ? motorRemoto() : motorOficina();
  var corriendo = false, velocidad = 1, lastTs = null;

  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  var htmlCtl = cfg.controles.map(function (c) {
    return '<label class="sim-ctl" for="ctl-' + c.id + '">' +
      '<span class="sim-ctl-l" tabindex="0" data-tip="' + esc(c.d || '') + '">' + c.l + '</span>' +
      '<input type="range" id="ctl-' + c.id + '" data-id="' + c.id + '" min="' + c.min + '" max="' + c.max + '" step="' + c.paso + '" value="' + c.v + '">' +
      '<output id="out-' + c.id + '">' + c.v + c.u + '</output></label>';
  }).join('');

  var htmlVar = '<div class="sim-ctl sim-ctl-var">' +
    '<span class="sim-ctl-l" tabindex="0" data-tip="Qué tanto se desvía cada atención del promedio. En la realidad los tiempos no son parejos: hay muchos casos cortos y unos pocos muy largos, y esa dispersión es la que genera fila.">Variabilidad de la atención</span>' +
    '<div class="sim-seg" role="group">' +
      VARIACION.map(function (v) {
        return '<button type="button" data-cv="' + v.id + '"' + (v.id === cvActual ? ' class="on"' : '') +
               ' tabindex="0" data-tip="' + esc(v.d) + '">' + v.l + '</button>';
      }).join('') +
    '</div></div>';

  var htmlKpis = '';
  for (var i = 0; i < 8; i++) htmlKpis += '<div class="sim-kpi" data-k="' + i + '" tabindex="0" hidden><b></b><span></span></div>';

  root.innerHTML =
    '<div class="sim-wrap" style="--sim-p:' + C.p + ';--sim-deep:' + C.deep + ';--sim-tint:' + C.tint + '">' +
      '<div class="sim-top">' +
        '<button class="sim-btn pri" id="simPlay">Iniciar simulación</button>' +
        '<button class="sim-btn" id="simAdd" tabindex="0" data-tip="Inyecta una llegada adicional en este instante, además del ritmo configurado. Sirve para ver cómo absorbe el punto un pico repentino. No cambia la tasa de llegadas.">Simular un pico</button>' +
        '<button class="sim-btn" id="simReset">Reiniciar</button>' +
        (motor.extra ? '<button class="sim-btn" id="simExtra" data-on="0">' + motor.extra.etiqueta + '</button>' : '') +
        '<span class="sim-sp"></span>' +
        '<div class="sim-vel" role="group" aria-label="Velocidad">' +
          '<button data-v="1" class="on">x1</button><button data-v="2">x2</button><button data-v="4">x4</button><button data-v="10">x10</button>' +
        '</div>' +
      '</div>' +
      '<div class="sim-params"><div class="sim-params-t">Parámetros de operación <em>· mueve los controles para probar escenarios</em></div>' +
        '<div class="sim-params-g">' + htmlCtl + htmlVar + '</div></div>' +
      '<div class="sim-kpis-t">Resultados <em>· pasa el cursor sobre cada indicador para ver qué mide</em></div>' +
      '<div class="sim-kpis">' + htmlKpis + '</div>' +
      '<p class="sim-lectura" id="simLectura"></p>' +
      '<svg class="sim-stage" id="simStage" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Simulación del modelo de atención">' +
        motor.dibujo() +
      '</svg>' +
      '<div class="sim-foot" id="simLeyenda"></div>' +
      '<p class="sim-nota">Modelo de simulación con fines de dimensionamiento. Los valores con los que abre son de arranque, no cifras de referencia: reemplázalos con los datos del punto que estés analizando. Los resultados dependen únicamente de los parámetros ingresados.</p>' +
    '</div>';

  motor.iniciar();

  var cajas = root.querySelectorAll('.sim-kpi');
  var btnPlay = root.querySelector('#simPlay');
  var stage = root.querySelector('#simStage');
  var lectura = root.querySelector('#simLectura');

  function pintarLeyenda() {
    root.querySelector('#simLeyenda').innerHTML = motor.leyenda().map(function (l) {
      return '<span class="sim-leg"><i class="sim-dot" style="background:' + l.c + '"></i> ' + l.t + '</span>';
    }).join('');
  }
  pintarLeyenda();

  function pintarKpis() {
    var d = motor.kpis();
    for (var i = 0; i < cajas.length; i++) {
      if (i < d.length) {
        cajas[i].hidden = false;
        cajas[i].querySelector('b').textContent = d[i].v;
        cajas[i].querySelector('span').textContent = d[i].l;
        if (d[i].d && cajas[i].getAttribute('data-tip') !== d[i].d) {
          cajas[i].setAttribute('data-tip', d[i].d);
          cajas[i].setAttribute('aria-label', d[i].l + ': ' + d[i].d);
        }
      } else cajas[i].hidden = true;
    }
    var L = motor.lectura();
    lectura.textContent = L.m;
    lectura.className = 'sim-lectura ' + L.t;
  }

  function reconstruir() {
    stage.innerHTML = motor.dibujo();
    motor.iniciar();
    pintarLeyenda();
    pintarKpis();
  }

  function aplicar(id, valor) {
    P[id] = valor;
    var inp = root.querySelector('#ctl-' + id);
    var out = root.querySelector('#out-' + id);
    var def = cfg.controles.filter(function (c) { return c.id === id; })[0];
    if (inp) inp.value = valor;
    if (out) out.textContent = valor + (def ? def.u : '');
    if (ESTRUCTURALES.indexOf(id) !== -1) reconstruir(); else pintarKpis();
  }

  Array.prototype.forEach.call(root.querySelectorAll('.sim-params input'), function (inp) {
    inp.addEventListener('input', function () { aplicar(inp.getAttribute('data-id'), parseFloat(inp.value)); });
  });

  Array.prototype.forEach.call(root.querySelectorAll('.sim-seg button'), function (b) {
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(root.querySelectorAll('.sim-seg button'), function (o) { o.classList.remove('on'); });
      b.classList.add('on');
      cvActual = parseFloat(b.getAttribute('data-cv'));
    });
  });

  function loop(ts) {
    if (MI_GEN !== SIM_GEN) { corriendo = false; return; }
    if (!corriendo) { lastTs = null; return; }
    if (lastTs === null) lastTs = ts;
    var dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    motor.tick(dt, velocidad);
    pintarKpis();
    requestAnimationFrame(loop);
  }

  function play() { corriendo = true; btnPlay.textContent = 'Pausar'; requestAnimationFrame(loop); }
  function pause() { corriendo = false; btnPlay.textContent = 'Reanudar'; }

  btnPlay.addEventListener('click', function () { corriendo ? pause() : play(); });
  root.querySelector('#simAdd').addEventListener('click', function () { motor.pico(); if (!corriendo) play(); });
  root.querySelector('#simReset').addEventListener('click', function () { motor.reset(); pintarKpis(); });

  if (motor.extra) {
    var be = root.querySelector('#simExtra');
    be.addEventListener('click', function () { motor.extra.accion(be, aplicar); });
  }

  Array.prototype.forEach.call(root.querySelectorAll('.sim-vel button'), function (b) {
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(root.querySelectorAll('.sim-vel button'), function (o) { o.classList.remove('on'); });
      b.classList.add('on');
      velocidad = parseFloat(b.getAttribute('data-v'));
    });
  });

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduce) {
    SIM_IO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !corriendo) play();
        else if (!e.isIntersecting && corriendo) pause();
      });
    }, { threshold: 0.2 });
    SIM_IO.observe(root);
  }

  pintarKpis();
};

/* Las paginas sim-*.html de siempre siguen funcionando: si declaran
   window.CLAVE y existe el contenedor, el simulador se monta solo. */
if (document.getElementById('sim') && window.CLAVE) window.MONTAR_SIMULADOR();
