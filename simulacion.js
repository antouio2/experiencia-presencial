/* ============================================================
   SIMULADOR DE LA ATENCIÓN
   Dirección de Experiencia Presencial · Nueva EPS

   Un solo archivo para los seis modelos. La página carga este
   archivo y el simulador decide qué escena construir según
   window.CLAVE.

   No es solo una animación explicativa: el usuario cambia los
   parámetros de operación (demanda, puestos, duración de la
   atención, frecuencia de visita...) y el simulador devuelve
   indicadores de capacidad —espera, utilización, cobertura—
   para comparar escenarios de dimensionamiento.

   Tres tipos de escena:
     · "oficina" → OAA, PAF, PAA y PAA-R, POD
     · "ruta"    → A-IT
     · "remoto"  → AB-T

   PARA AJUSTAR UN MODELO basta con cambiar los valores del
   bloque ESCENARIOS que está justo abajo. Cada control declara
   su rango y su valor inicial.
   ============================================================ */
(function () {
  var root = document.getElementById('sim');
  if (!root) return;

  var CL = window.CLAVE || 'oaa';
  var C = (window.COLORES && window.COLORES[CL]) ||
          { p: '#1D6FA6', s: '#6FB4DD', a: '#E8792B', deep: '#0E3F60', tint: '#EEF6FC' };

  var VERDE = '#2E8B57', GRIS = '#b9c7d6', MORA = '#8a6fb0', ROJO = '#c0392b';
  var W = 940, H = 520;
  var NS = 'http://www.w3.org/2000/svg';

  /* ============================================================
     ESCENARIOS
     ============================================================ */
  var ESCENARIOS = {

    oaa: {
      modo: 'oficina',
      minPorSegundo: 1,          // 1 segundo real = 1 minuto simulado
      controles: [
        { id: 'demanda',  l: 'Afiliados que llegan',    min: 1, max: 60, paso: 1, v: 14, u: ' /hora',
          d: 'Cuántos afiliados entran a la oficina en una hora, en promedio. Las llegadas no son parejas: se reparten al azar, como en la realidad.' },
        { id: 'puestos',  l: 'Puestos de atención',     min: 1, max: 6,  paso: 1, v: 3,  u: '',
          d: 'Puestos atendiendo al mismo tiempo. Es la palanca principal de capacidad.' },
        { id: 'duracion', l: 'Duración de la atención', min: 1, max: 45, paso: 1, v: 9,  u: ' min',
          d: 'Minutos promedio que toma atender a un afiliado en el puesto. Cada atención varía ±30% alrededor de este valor.' },
        { id: 'sillas',   l: 'Sillas en sala',          min: 1, max: 15, paso: 1, v: 10, u: '',
          d: 'Aforo sentado de la sala de espera. Si se llenan, los afiliados esperan de pie y aparecen en rojo.' }
      ],
      kiosko: true, terceros: false
    },

    paf: {
      modo: 'oficina',
      minPorSegundo: 1,
      controles: [
        { id: 'demanda',  l: 'Afiliados que llegan',    min: 1, max: 40, paso: 1, v: 10, u: ' /hora',
          d: 'Afiliados que entran al punto en una hora, sumando los del municipio sede y los que vienen de municipios cercanos.' },
        { id: 'puestos',  l: 'Puestos de atención',     min: 1, max: 4,  paso: 1, v: 2,  u: '',
          d: 'Puestos atendiendo al mismo tiempo en el punto.' },
        { id: 'duracion', l: 'Duración de la atención', min: 1, max: 45, paso: 1, v: 9,  u: ' min',
          d: 'Minutos promedio por atención. Cada caso varía ±30% alrededor de este valor.' },
        { id: 'sillas',   l: 'Sillas en sala',          min: 1, max: 12, paso: 1, v: 8,  u: '',
          d: 'Aforo sentado. Si se agota, los afiliados esperan de pie y aparecen en rojo.' }
      ],
      kiosko: true, terceros: false,
      origenes: ['Sede', 'Zona']
    },

    paa: {
      modo: 'oficina',
      minPorSegundo: 1,
      controles: [
        { id: 'demanda',  l: 'Afiliados que llegan',    min: 1, max: 30, paso: 1, v: 5,  u: ' /hora',
          d: 'Afiliados que llegan al punto en una hora. En territorio disperso la afluencia suele ser baja e irregular.' },
        { id: 'puestos',  l: 'Puestos de atención',     min: 1, max: 3,  paso: 1, v: 1,  u: '',
          d: 'Puestos atendiendo al mismo tiempo. Un PAA suele operar con uno.' },
        { id: 'duracion', l: 'Duración de la atención', min: 1, max: 45, paso: 1, v: 10, u: ' min',
          d: 'Minutos promedio por atención. Cada caso varía ±30% alrededor de este valor.' },
        { id: 'sillas',   l: 'Sillas en sala',          min: 1, max: 10, paso: 1, v: 5,  u: '',
          d: 'Aforo sentado del punto. Si se agota, los afiliados esperan de pie y aparecen en rojo.' },
        { id: 'resuelve', l: 'Se resuelve en el punto', min: 0, max: 100, paso: 5, v: 55, u: ' %',
          d: 'Porcentaje de casos que el punto cierra con sus propios medios. El resto se canaliza a otro punto o canal. Es la diferencia de fondo entre un PAA y un PAA-R.' }
      ],
      kiosko: false, terceros: false,
      /* el interruptor mueve el control "resuelve" a un valor típico de PAA-R */
      evolucion: { etiquetaOff: 'Operar como PAA-R', etiquetaOn: 'Volver a PAA', resuelveR: 92, resuelveBase: 55 }
    },

    pod: {
      modo: 'oficina',
      minPorSegundo: 1,
      controles: [
        { id: 'demanda',  l: 'Afiliados que llegan',    min: 1, max: 30, paso: 1, v: 8, u: ' /hora',
          d: 'Afiliados que llegan en una hora al espacio facilitado por el tercero.' },
        { id: 'puestos',  l: 'Puestos habilitados',     min: 1, max: 3,  paso: 1, v: 2, u: '',
          d: 'Puestos que Nueva EPS alcanza a habilitar dentro del espacio prestado. Suele ser el límite que impone el tercero.' },
        { id: 'duracion', l: 'Duración de la atención', min: 1, max: 45, paso: 1, v: 9, u: ' min',
          d: 'Minutos promedio por atención. Cada caso varía ±30% alrededor de este valor.' },
        { id: 'sillas',   l: 'Sillas disponibles',      min: 1, max: 10, paso: 1, v: 5, u: '',
          d: 'Sillas que el espacio del tercero destina a la espera. Si se agotan, los afiliados esperan de pie y aparecen en rojo.' }
      ],
      kiosko: false, terceros: true
    },

    ait: {
      modo: 'ruta',
      minPorSegundo: 30,         // 1 segundo real = media hora simulada
      controles: [
        { id: 'municipios', l: 'Municipios en la ruta',       min: 1, max: 6,  paso: 1, v: 5,  u: '',
          d: 'Cuántos municipios cubre la ruta del asesor. Más municipios alargan el ciclo y, por tanto, la espera de cada territorio.' },
        { id: 'demanda',    l: 'Afiliados por municipio',     min: 1, max: 40, paso: 1, v: 6,  u: ' /día',
          d: 'Afiliados que solicitan atención cada día en cada municipio. Se acumulan mientras el asesor no llega.' },
        { id: 'duracion',   l: 'Duración de la atención',     min: 1, max: 60, paso: 1, v: 25, u: ' min',
          d: 'Minutos que toma atender a un afiliado durante la visita.' },
        { id: 'viaje',      l: 'Desplazamiento entre puntos', min: 1, max: 12, paso: 1, v: 2,  u: ' h',
          d: 'Horas de viaje de un municipio al siguiente. En territorio disperso puede tomar la mayor parte del día.' },
        { id: 'jornada',    l: 'Horas de atención por día',   min: 1, max: 12, paso: 1, v: 6,  u: ' h',
          d: 'Horas que el asesor permanece atendiendo en cada municipio antes de seguir la ruta.' }
      ],
      puntos: [
        { x: 215, y: 150 }, { x: 470, y: 108 }, { x: 735, y: 205 },
        { x: 560, y: 390 }, { x: 230, y: 372 }, { x: 760, y: 420 }
      ],
      base: { x: 80, y: 262 }
    },

    abt: {
      modo: 'remoto',
      minPorSegundo: 2,
      controles: [
        { id: 'demanda',    l: 'Solicitudes que llegan',     min: 1, max: 40, paso: 1, v: 9,  u: ' /hora',
          d: 'Solicitudes que entran por WhatsApp o Call Center en una hora desde la zona dispersa.' },
        { id: 'asesores',   l: 'Asesores en canal digital',  min: 1, max: 6,  paso: 1, v: 4,  u: '',
          d: 'Asesores gestionando solicitudes al mismo tiempo. Es la capacidad del canal digital.' },
        { id: 'duracion',   l: 'Gestión por canal digital',  min: 1, max: 60, paso: 1, v: 20, u: ' min',
          d: 'Minutos que toma resolver una solicitud por canal digital. Cada caso varía ±30%.' },
        { id: 'presencial', l: 'Requiere visita presencial', min: 0, max: 100, paso: 5, v: 25, u: ' %',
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

  /* parámetros vivos */
  var P = {};
  cfg.controles.forEach(function (c) { P[c.id] = c.v; });
  var ESTRUCTURALES = ['puestos', 'sillas', 'municipios', 'asesores', 'equipos'];

  /* ============================================================
     utilidades
     ============================================================ */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function expo(media) { return -Math.log(1 - Math.random()) * media; }   // intervalos realistas
  function el(t, a, h) { var n = document.createElementNS(NS, t); for (var k in a) n.setAttribute(k, a[k]); if (h) n.innerHTML = h; return n; }

  function reloj(min) {
    var h = Math.floor(min / 60), m = Math.floor(min % 60);
    return h + 'h ' + (m < 10 ? '0' : '') + m + 'm';
  }

  function figura(color, escala) {
    var s = escala || 1;
    return '<circle class="pH" cy="' + (-12 * s) + '" r="' + (8.5 * s) + '" fill="' + color + '"/>' +
           '<path class="pB" d="M' + (-11 * s) + ',' + (13 * s) + ' a' + (11 * s) + ',' + (14 * s) +
             ' 0 0 1 ' + (22 * s) + ',0 z" fill="' + color + '"/>' +
           '<g class="sim-globo" opacity="0">' +
             '<rect x="8" y="-34" width="56" height="19" rx="9" fill="#fff" stroke="#dde6ef"/>' +
             '<text class="pT" x="36" y="-21" font-size="11" font-weight="700" fill="' + C.deep + '" text-anchor="middle"></text>' +
           '</g>';
  }

  function mover(a, destino, vel, dt) {
    if (!destino) return true;
    var dx = destino.x - a.x, dy = destino.y - a.y, d = Math.sqrt(dx * dx + dy * dy), paso = vel * dt;
    if (d > paso) { a.x += dx / d * paso; a.y += dy / d * paso; return false; }
    a.x = destino.x; a.y = destino.y; return true;
  }
  function pos(a) { a.el.setAttribute('transform', 'translate(' + a.x.toFixed(1) + ',' + a.y.toFixed(1) + ')'); }
  function tinte(a, c2) { a.el.querySelector('.pH').setAttribute('fill', c2); a.el.querySelector('.pB').setAttribute('fill', c2); }
  function globo(a, txt) {
    var g = a.el.querySelector('.sim-globo'); if (!g) return;
    if (txt) { a.el.querySelector('.pT').textContent = txt; g.setAttribute('opacity', '1'); }
    else g.setAttribute('opacity', '0');
  }

  function defs() {
    return '<defs>' +
      '<linearGradient id="simPiso" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="' + C.tint + '"/></linearGradient>' +
      '<filter id="simSombra" x="-30%" y="-30%" width="160%" height="160%">' +
        '<feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0E3F60" flood-opacity=".13"/></filter>' +
    '</defs>';
  }

  /* ============================================================
     MOTOR 1 — OFICINA
     ============================================================ */
  function motorOficina() {
    var ENTRADA = { x: 78, y: 452 }, SALIDA = { x: 78, y: 330 };
    var KIOSKO = { x: 282, y: 408 };
    var SILLAS = [], PUESTOS = [];

    var personas, puestos, sillasLibres, turnoSeq, atendidos, canalizados;
    var esperas, esperaMax, colaMax, tSpawn, tSim, ocupacion, sinSilla, capa, kTurno, kPuesto;

    function geometria() {
      SILLAS = [];
      /* hasta 5 por fila y 3 filas: la última queda por encima del kiosco */
      var n = P.sillas, porFila = Math.min(5, Math.ceil(n / 2)), i;
      for (i = 0; i < n; i++) {
        SILLAS.push({ x: 196 + (i % porFila) * 62, y: 206 + Math.floor(i / porFila) * 62 });
      }
      PUESTOS = [];
      /* con muchos puestos la columna se corre hacia abajo para no tapar el título */
      var np = P.puestos, alto = Math.min(118, 400 / np);
      var y0 = Math.max(112, 262 - (np - 1) * alto / 2);
      for (i = 0; i < np; i++) PUESTOS.push({ x: 700, y: y0 + i * alto, n: i + 1 });
    }

    function planta() {
      geometria();
      var s = defs(), m = cfg.terceros ? 44 : 24;

      if (cfg.terceros) {
        s += '<rect x="14" y="14" width="' + (W - 28) + '" height="' + (H - 28) + '" rx="20" fill="#f1f4f7" stroke="' + GRIS + '" stroke-width="2" stroke-dasharray="9 7"/>';
        s += '<text x="36" y="40" font-size="12" fill="#8496a8" font-weight="700">Espacio facilitado por un tercero · IPS, alcaldía o secretaría de salud</text>';
      }
      s += '<rect x="' + m + '" y="' + (m + 14) + '" width="' + (W - m * 2) + '" height="' + (H - m * 2 - 14) + '" rx="18" fill="url(#simPiso)" stroke="#dde6ef" stroke-width="2"/>';
      s += '<rect x="' + (m - 6) + '" y="414" width="12" height="70" rx="6" fill="' + C.s + '"/>' +
           '<text x="' + (m + 20) + '" y="498" font-size="12" fill="#7b8ea3" font-weight="600">Entrada</text>' +
           '<rect x="' + (m - 6) + '" y="298" width="12" height="64" rx="6" fill="' + VERDE + '" opacity=".75"/>' +
           '<text x="' + (m + 20) + '" y="292" font-size="12" fill="#7b8ea3" font-weight="600">Salida</text>';

      if (cfg.kiosko) {
        s += '<g filter="url(#simSombra)">' +
          '<rect x="178" y="352" width="74" height="86" rx="10" fill="' + C.p + '"/>' +
          '<rect x="189" y="365" width="52" height="40" rx="5" fill="#fff" opacity=".92"/>' +
          '<rect x="197" y="375" width="36" height="5" rx="2.5" fill="' + C.s + '"/>' +
          '<rect x="197" y="386" width="24" height="5" rx="2.5" fill="' + C.s + '" opacity=".6"/>' +
          '<circle cx="215" cy="420" r="7" fill="' + C.a + '"/></g>' +
          '<text x="215" y="456" font-size="12" fill="#5b7187" font-weight="700" text-anchor="middle">Turno</text>' +
          '<text x="215" y="471" font-size="10.5" fill="#8496a8" text-anchor="middle">Sistema de gestión de filas</text>' +
          '<g filter="url(#simSombra)"><rect x="430" y="44" width="178" height="62" rx="10" fill="' + C.deep + '"/>' +
          '<text x="444" y="66" font-size="10" fill="#9fc2dc" font-weight="700" letter-spacing="1.2">LLAMANDO</text>' +
          '<text id="simTurnoTxt" x="444" y="92" font-size="21" fill="#fff" font-weight="700">—</text>' +
          '<text id="simPuestoTxt" x="594" y="92" font-size="13" fill="' + C.a + '" font-weight="700" text-anchor="end">—</text></g>';
      } else {
        s += '<text x="300" y="470" font-size="11.5" fill="#8496a8" text-anchor="middle">Fila de atención</text>';
      }

      s += '<text x="196" y="160" font-size="12.5" fill="#5b7187" font-weight="700">Sala de espera · ' + P.sillas + (P.sillas === 1 ? ' silla' : ' sillas') + '</text>';
      SILLAS.forEach(function (p) {
        s += '<g opacity=".95"><rect x="' + (p.x - 17) + '" y="' + (p.y - 6) + '" width="34" height="22" rx="6" fill="#e7eef6"/>' +
             '<rect x="' + (p.x - 17) + '" y="' + (p.y - 18) + '" width="34" height="12" rx="5" fill="#dbe5f0"/></g>';
      });

      s += '<text x="640" y="72" font-size="12.5" fill="#5b7187" font-weight="700">' +
           (cfg.terceros ? 'Módulo de Nueva EPS' : 'Puestos de atención') + '</text>';
      PUESTOS.forEach(function (p, i) {
        var h = Math.min(62, 400 / P.puestos - 18);
        s += '<g id="simPuesto' + i + '">' +
          '<rect x="' + (p.x - 54) + '" y="' + (p.y - h / 2) + '" width="150" height="' + h + '" rx="11" fill="#fff" stroke="#dde6ef" stroke-width="2"/>' +
          '<rect class="simBarra" x="' + (p.x - 54) + '" y="' + (p.y - h / 2) + '" width="7" height="' + h + '" rx="3.5" fill="' + GRIS + '"/>' +
          '<rect x="' + (p.x + 10) + '" y="' + (p.y - 14) + '" width="40" height="26" rx="4" fill="' + C.deep + '" opacity=".82"/>' +
          '<g transform="translate(' + (p.x + 74) + ',' + (p.y + 2) + ')"><circle cy="-13" r="9" fill="' + C.deep + '"/>' +
          '<path d="M-12,14 a12,15 0 0 1 24,0 z" fill="' + C.p + '"/></g></g>';
      });

      s += '<g id="simGente"></g>';
      return s;
    }

    function color(p) {
      if (/toKiosk|atKiosk/.test(p.estado)) return C.s;
      if (/toSeat|seated|dePie/.test(p.estado)) return p.dePie ? ROJO : GRIS;
      if (/toDesk|served/.test(p.estado)) return C.a;
      return p.canalizado ? MORA : VERDE;
    }

    function libreSilla() { for (var i = 0; i < sillasLibres.length; i++) if (sillasLibres[i]) { sillasLibres[i] = false; return i; } return -1; }
    function marcar(q, o) { var i = puestos.indexOf(q), n = root.querySelector('#simPuesto' + i + ' .simBarra'); if (n) n.setAttribute('fill', o ? C.a : GRIS); }
    function libre() { for (var i = 0; i < puestos.length; i++) if (puestos[i].libre) return puestos[i]; return null; }

    function nace() {
      if (personas.length > 26) return;
      var g = el('g', { 'class': 'sim-persona' }, figura(C.s));
      capa.appendChild(g);
      var p = { el: g, x: ENTRADA.x, y: ENTRADA.y + 18, t: 0, silla: -1, puesto: null,
                turno: null, tSala: 0, canalizado: false, dePie: false };
      if (cfg.kiosko) { p.estado = 'toKiosk'; p.destino = KIOSKO; }
      else { p.estado = 'toSeat'; p.silla = libreSilla(); asignarSitio(p); }
      if (cfg.origenes) globo(p, Math.random() < 0.6 ? cfg.origenes[0] : cfg.origenes[1]);
      personas.push(p); pos(p); tinte(p, color(p));
    }

    function asignarSitio(p) {
      if (p.silla >= 0) { p.destino = SILLAS[p.silla]; p.dePie = false; }
      else {
        p.dePie = true; sinSilla++;
        var k = personas.filter(function (o) { return o.dePie; }).length;
        p.destino = { x: 334 + (k % 6) * 32, y: 404 + Math.floor(k / 6) * 28 };
      }
    }

    return {
      planta: planta,
      iniciar: function () {
        capa = root.querySelector('#simGente');
        kTurno = root.querySelector('#simTurnoTxt');
        kPuesto = root.querySelector('#simPuestoTxt');
        this.reset();
      },
      reset: function () {
        (personas || []).forEach(function (p) { p.el.remove(); });
        personas = [];
        puestos = PUESTOS.map(function (p) { return { info: p, libre: true }; });
        sillasLibres = SILLAS.map(function () { return true; });
        turnoSeq = 0; atendidos = 0; canalizados = 0; esperas = []; esperaMax = 0;
        colaMax = 0; tSpawn = 1; tSim = 0; ocupacion = 0; sinSilla = 0;
        puestos.forEach(function (q) { marcar(q, false); });
        if (kTurno) { kTurno.textContent = '—'; kPuesto.textContent = '—'; }
      },

      tick: function (dt, vel) {
        var dtMin = dt * vel * cfg.minPorSegundo;   // minutos simulados
        tSim += dtMin;
        ocupacion += puestos.filter(function (q) { return !q.libre; }).length * dtMin;

        tSpawn -= dtMin;
        if (tSpawn <= 0) { tSpawn = expo(60 / P.demanda); nace(); }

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
            p.estado = 'seated'; p.destino = null; p.tSala = 0;
            if (!cfg.kiosko) { turnoSeq++; p.turno = 'A-' + String(turnoSeq).padStart(3, '0'); }
            tinte(p, color(p));

          } else if (p.estado === 'seated') {
            p.tSala += dtMin;
            if (p.dePie && sillasLibres.indexOf(true) !== -1) {
              p.silla = libreSilla(); p.dePie = false; p.estado = 'toSeat'; p.destino = SILLAS[p.silla]; tinte(p, color(p));
            }

          } else if (p.estado === 'toDesk') {
            p.estado = 'served';
            p.t = Math.max(1, rnd(P.duracion * 0.7, P.duracion * 1.3));
            p.destino = null; globo(p, null); tinte(p, color(p));

          } else if (p.estado === 'served') {
            p.t -= dtMin;
            if (p.t <= 0) {
              var tasa = (P.resuelve !== undefined) ? (100 - P.resuelve) / 100 : 0;
              p.canalizado = Math.random() < tasa;
              if (p.canalizado) { canalizados++; globo(p, 'Canalizado'); } else atendidos++;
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

        var cola = personas.filter(function (p) { return /toKiosk|atKiosk|toSeat|seated/.test(p.estado); }).length;
        if (cola > colaMax) colaMax = cola;

        personas = personas.filter(function (p) { if (p.estado === 'done') { p.el.remove(); return false; } return true; });
      },

      kpis: function () {
        var cola = personas.filter(function (p) { return /toKiosk|atKiosk|toSeat|seated/.test(p.estado); }).length;
        var prom = esperas.length ? esperas.reduce(function (a, b) { return a + b; }, 0) / esperas.length : 0;
        var util = tSim > 0 ? (ocupacion / (tSim * P.puestos) * 100) : 0;
        /* la proyección solo es significativa con al menos una hora simulada */
        var porJornada = tSim >= 60 ? Math.round((atendidos + canalizados) / tSim * 480) : '—';
        var out = [
          { l: 'Tiempo simulado', v: reloj(tSim),
            d: 'Tiempo transcurrido dentro del modelo, no tiempo real. A velocidad x1, un segundo de reloj equivale a un minuto simulado.' },
          { l: 'En espera', v: cola,
            d: 'Afiliados que ya están en el punto y todavía no han sido llamados a un puesto: incluye a quienes toman turno, están sentados o esperan de pie.' },
          { l: 'Espera promedio', v: Math.round(prom) + ' min',
            d: 'Minutos que pasan, en promedio, desde que el afiliado queda en la sala hasta que lo llaman a un puesto. No incluye la duración de la atención.' },
          { l: 'Espera máxima', v: Math.round(esperaMax) + ' min',
            d: 'La espera más larga registrada desde que inició la simulación, medida igual que la promedio: de la llegada a la sala hasta el llamado.' },
          { l: 'Utilización de puestos', v: Math.round(util) + '%',
            d: 'Porcentaje del tiempo en que los puestos estuvieron ocupados atendiendo. Cerca de 100% significa que no hubo holgura: cualquier pico se convierte en fila.' },
          { l: 'Atendidos', v: atendidos,
            d: (P.resuelve !== undefined)
                ? 'Afiliados cuya necesidad se resolvió en el punto y salieron sin requerir otro canal.'
                : 'Afiliados que completaron su atención y salieron del punto.' }
        ];
        if (P.resuelve !== undefined) out.push({ l: 'Canalizados', v: canalizados,
          d: 'Afiliados que sí fueron atendidos, pero cuyo caso excedía la capacidad resolutiva del punto y debió remitirse a otro punto o canal. Ocuparon un puesto igual que los demás.' });
        out.push({ l: 'Capacidad por jornada 8 h', v: porJornada,
          d: 'Proyección: al ritmo que lleva la simulación, cuántas atenciones se completarían en una jornada de ocho horas. Aparece cuando hay al menos una hora simulada.' });
        return out;
      },

      lectura: function () {
        var rho = (P.demanda / 60) * P.duracion / P.puestos;
        var prom = esperas.length ? esperas.reduce(function (a, b) { return a + b; }, 0) / esperas.length : 0;
        if (rho >= 1)
          return { t: 'grave', m: 'La demanda supera la capacidad instalada (' + Math.round(rho * 100) + '% de carga): la fila crece sin estabilizarse. Se requieren más puestos o una atención más corta.' };
        if (rho > 0.85)
          return { t: 'aviso', m: 'Capacidad al límite (' + Math.round(rho * 100) + '% de carga): cualquier variación en la demanda dispara la espera. Espera promedio actual: ' + Math.round(prom) + ' min.' };
        if (sinSilla > 0)
          return { t: 'aviso', m: 'La carga es manejable (' + Math.round(rho * 100) + '%), pero la sala se quedó sin sillas en algún momento: conviene revisar el aforo.' };
        return { t: 'ok', m: 'Operación estable: ' + Math.round(rho * 100) + '% de carga sobre los puestos y una espera promedio de ' + Math.round(prom) + ' min.' };
      },

      leyenda: function () {
        var L = [{ c: C.s, t: cfg.kiosko ? 'Llegando o tomando turno' : 'Llegando al punto' },
                 { c: GRIS, t: 'Sentado en sala' },
                 { c: ROJO, t: 'Esperando de pie, sin silla' },
                 { c: C.a, t: 'En atención' },
                 { c: VERDE, t: 'Atención resuelta' }];
        if (P.resuelve !== undefined) L.push({ c: MORA, t: 'Canalizado a otro punto' });
        return L;
      },

      extra: cfg.evolucion ? {
        etiqueta: cfg.evolucion.etiquetaOff,
        accion: function (btn, aplicar) {
          var on = btn.getAttribute('data-on') === '1';
          on = !on;
          btn.setAttribute('data-on', on ? '1' : '0');
          btn.textContent = on ? cfg.evolucion.etiquetaOn : cfg.evolucion.etiquetaOff;
          btn.classList.toggle('pri', on);
          aplicar('resuelve', on ? cfg.evolucion.resuelveR : cfg.evolucion.resuelveBase);
        }
      } : null,

      agregar: function () { nace(); }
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

    function planta() {
      geometria();
      var s = defs();
      s += '<rect x="24" y="24" width="' + (W - 48) + '" height="' + (H - 48) + '" rx="18" fill="url(#simPiso)" stroke="#dde6ef" stroke-width="2"/>';
      s += '<text x="44" y="52" font-size="12.5" fill="#5b7187" font-weight="700">Territorio sin presencia física institucional</text>';

      var d = 'M' + BASE.x + ' ' + BASE.y;
      M.forEach(function (m) { d += ' L' + m.x + ' ' + m.y; });
      d += ' L' + BASE.x + ' ' + BASE.y;
      s += '<path d="' + d + '" stroke="' + GRIS + '" stroke-width="3" fill="none" stroke-dasharray="8 9" opacity=".75"/>';

      s += '<g filter="url(#simSombra)">' +
        '<rect x="' + (BASE.x - 34) + '" y="' + (BASE.y - 30) + '" width="68" height="60" rx="10" fill="' + C.p + '"/>' +
        '<rect x="' + (BASE.x - 22) + '" y="' + (BASE.y - 18) + '" width="18" height="16" rx="3" fill="#fff" opacity=".9"/>' +
        '<rect x="' + (BASE.x + 2) + '" y="' + (BASE.y - 18) + '" width="18" height="16" rx="3" fill="#fff" opacity=".9"/>' +
        '<rect x="' + (BASE.x - 10) + '" y="' + (BASE.y + 6) + '" width="20" height="24" rx="3" fill="' + C.a + '"/></g>' +
        '<text x="' + BASE.x + '" y="' + (BASE.y + 52) + '" font-size="11.5" fill="#7b8ea3" font-weight="700" text-anchor="middle">Base</text>';

      M.forEach(function (m, i) {
        s += '<g id="simMun' + i + '">' +
          '<circle class="simHalo" cx="' + m.x + '" cy="' + m.y + '" r="44" fill="' + C.s + '" opacity=".10"/>' +
          '<path d="M' + m.x + ' ' + (m.y - 26) + ' a16,16 0 0 1 16,16 c0,11 -16,26 -16,26 c0,0 -16,-15 -16,-26 a16,16 0 0 1 16,-16 z" fill="' + C.p + '"/>' +
          '<circle cx="' + m.x + '" cy="' + (m.y - 10) + '" r="6" fill="#fff"/>' +
          '<text x="' + m.x + '" y="' + (m.y + 36) + '" font-size="11.5" fill="#7b8ea3" font-weight="700" text-anchor="middle">' + m.n + '</text>' +
          '<text class="simCola" x="' + m.x + '" y="' + (m.y + 50) + '" font-size="11" fill="' + C.a + '" font-weight="700" text-anchor="middle"></text></g>';
      });

      s += '<g id="simGente"></g><g id="simAsesor"></g>';
      return s;
    }

    function silla(i, k) { var m = M[i]; return { x: m.x - 42 + (k % 3) * 29, y: m.y + 62 + Math.floor(k / 3) * 24 }; }

    function nace(forz, semilla) {
      var i = (typeof forz === 'number') ? forz : Math.floor(Math.random() * M.length);
      var k = personas.filter(function (p) { return p.mun === i && p.estado === 'espera'; }).length;
      /* la carga inicial del territorio ya existía al arrancar: se cuenta aparte */
      if (semilla) semillas++; else llegados++;
      if (k >= 6) return;                        // el resto queda representado en el contador
      var g = el('g', { 'class': 'sim-persona' }, figura(GRIS, 0.8));
      capa.appendChild(g);
      var s = silla(i, k);
      var p = { el: g, mun: i, estado: 'espera', x: s.x, y: s.y, tEspera: 0 };
      personas.push(p); pos(p);
    }

    return {
      planta: planta,

      iniciar: function () {
        capa = root.querySelector('#simGente');
        var ga = root.querySelector('#simAsesor');
        ga.innerHTML = '<g id="simAsesorFig"><circle cy="-14" r="10" fill="' + C.a + '"/>' +
          '<path d="M-13,15 a13,16 0 0 1 26,0 z" fill="' + C.a + '"/>' +
          '<rect x="10" y="-4" width="15" height="13" rx="3" fill="' + C.deep + '"/></g>';
        asesor = { el: ga.querySelector('#simAsesorFig'), x: BASE.x, y: BASE.y };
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

      tick: function (dt, vel) {
        var dtMin = dt * vel * cfg.minPorSegundo;
        tSim += dtMin;

        /* llegadas: demanda por municipio y por día */
        var porMin = (P.demanda * M.length) / (24 * 60);
        tSpawn -= dtMin;
        if (tSpawn <= 0) { tSpawn = expo(1 / porMin); nace(); }

        personas.forEach(function (p) { if (p.estado === 'espera') p.tEspera += dtMin; });

        if (estado === 'viaja') {
          if (!viajeHasta) {
            viajeHasta = { x: M[idx].x + 62, y: M[idx].y + 70 };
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
            var h = root.querySelector('#simMun' + idx + ' .simHalo');
            if (h) { h.setAttribute('fill', C.a); h.setAttribute('opacity', '.20'); }
          }

        } else if (estado === 'atiende') {
          tEnPunto += dtMin;
          var enEspera = personas.filter(function (p) { return p.mun === idx && p.estado === 'espera'; });

          if (tAtiende > 0) {
            tAtiende -= dtMin;
            if (tAtiende <= 0 && asesor.act) {
              asesor.act.estado = 'listo'; tinte(asesor.act, VERDE);
              esperas.push(asesor.act.tEspera);
              atendidos++; asesor.act = null;
            }
          } else if (enEspera.length && tEnPunto < P.jornada * 60) {
            var p0 = enEspera[0];
            p0.estado = 'atencion'; tinte(p0, C.a);
            asesor.act = p0; tAtiende = P.duracion;
          } else {
            var h2 = root.querySelector('#simMun' + idx + ' .simHalo');
            if (h2) { h2.setAttribute('fill', C.s); h2.setAttribute('opacity', '.10'); }
            idx = (idx + 1) % M.length; estado = 'viaja';
          }
        }

        /* contador de cola sobre cada municipio */
        M.forEach(function (m, i) {
          var n = personas.filter(function (p) { return p.mun === i && p.estado === 'espera'; }).length;
          var t2 = root.querySelector('#simMun' + i + ' .simCola');
          if (t2) t2.textContent = n ? n + ' en espera' : '';
        });
      },

      kpis: function () {
        var esp = personas.filter(function (p) { return p.estado === 'espera'; }).length;
        var total = llegados + semillas;
        var cob = total > 0 ? Math.min(100, Math.round(atendidos / total * 100)) : 0;
        var prom = esperas.length ? esperas.reduce(function (a, b) { return a + b; }, 0) / esperas.length : 0;
        var ciclo = M.length * (P.viaje * 60) / 60;
        return [
          { l: 'Tiempo simulado', v: Math.round(tSim / 60) + ' h',
            d: 'Tiempo transcurrido dentro del modelo, no tiempo real. A velocidad x1, un segundo de reloj equivale a media hora simulada.' },
          { l: 'En espera en territorio', v: esp,
            d: 'Afiliados que ya solicitaron atención en algún municipio y siguen esperando a que el asesor llegue. En pantalla se muestran hasta seis por municipio; el número junto a cada pin indica la cola real.' },
          { l: 'Atendidos', v: atendidos,
            d: 'Afiliados atendidos por el asesor en el territorio desde que inició la simulación.' },
          { l: 'Cobertura acumulada', v: cob + '%',
            d: 'Atendidos sobre el total de afiliados que han solicitado atención, incluida la cola que ya existía al iniciar. Por debajo de 100% la demanda se acumula más rápido de lo que la ruta alcanza a resolver.' },
          { l: 'Espera promedio', v: (prom / 60 / 24).toFixed(1) + ' días',
            d: 'Días que pasan, en promedio, desde que el afiliado solicita atención hasta que el asesor llega a su municipio y lo atiende.' },
          { l: 'Visitas realizadas', v: visitas,
            d: 'Paradas completadas por el asesor. Cada vuelta completa a la ruta suma una visita por municipio.' },
          { l: 'Ciclo de la ruta', v: Math.round(ciclo + M.length * P.jornada) + ' h',
            d: 'Horas que toma recorrer la ruta completa una vez: los desplazamientos entre municipios más la jornada de atención en cada uno. Es el tiempo máximo que un afiliado puede esperar entre visitas.' },
          { l: 'Estado', v: estado === 'viaja' ? 'En ruta' : 'Atendiendo',
            d: 'Qué está haciendo el asesor en este momento: desplazándose entre municipios o atendiendo en una parada.' }
        ];
      },

      lectura: function () {
        /* capacidad de atención por ciclo frente a demanda acumulada en ese ciclo */
        var horasCiclo = M.length * (P.viaje + P.jornada);
        var atencionesPorVisita = Math.floor(P.jornada * 60 / P.duracion);
        var capacidadCiclo = atencionesPorVisita * M.length;
        var demandaCiclo = P.demanda * M.length * (horasCiclo / 24);
        var cob = demandaCiclo > 0 ? capacidadCiclo / demandaCiclo : 1;
        if (cob < 1)
          return { t: 'grave', m: 'La ruta no alcanza: en un ciclo de ' + Math.round(horasCiclo) + ' h se acumulan unas ' + Math.round(demandaCiclo) + ' solicitudes y solo se pueden atender ' + capacidadCiclo + '. Conviene acortar la ruta, alargar la jornada o reducir la duración de la atención.' };
        if (cob < 1.2)
          return { t: 'aviso', m: 'La ruta cubre la demanda con poco margen (' + Math.round(cob * 100) + '% de capacidad sobre lo que llega). Un aumento de demanda dejaría casos sin atender.' };
        return { t: 'ok', m: 'La ruta cubre la demanda: capacidad de ' + capacidadCiclo + ' atenciones por ciclo frente a unas ' + Math.round(demandaCiclo) + ' solicitudes acumuladas.' };
      },

      leyenda: function () {
        return [{ c: C.a, t: 'Asesor itinerante' },
                { c: GRIS, t: 'Afiliado esperando la visita' },
                { c: VERDE, t: 'Atención resuelta en el territorio' }];
      },

      extra: null,
      agregar: function () { nace(); }
    };
  }

  /* ============================================================
     MOTOR 3 — REMOTO (AB-T)
     ============================================================ */
  function motorRemoto() {
    var HUB = cfg.hub, MOVIL = cfg.movil;
    var puntos, asesoresLibres, equipos, digital, presencial, llegados;
    var tSpawn, tSim, esperas, capa, capaLineas, ocupacion;

    function planta() {
      var s = defs();
      s += '<rect x="24" y="24" width="' + (W - 48) + '" height="' + (H - 48) + '" rx="18" fill="url(#simPiso)" stroke="#dde6ef" stroke-width="2"/>';
      s += '<text x="44" y="52" font-size="12.5" fill="#5b7187" font-weight="700">Zona dispersa · baja concentración de afiliados</text>';

      var alto = 56 + P.asesores * 16;
      s += '<g filter="url(#simSombra)">' +
        '<rect x="' + (HUB.x - 96) + '" y="' + (HUB.y - 62) + '" width="192" height="' + alto + '" rx="14" fill="#fff" stroke="#dde6ef" stroke-width="2"/>' +
        '<rect x="' + (HUB.x - 96) + '" y="' + (HUB.y - 62) + '" width="192" height="30" rx="14" fill="' + C.p + '"/>' +
        '<rect x="' + (HUB.x - 96) + '" y="' + (HUB.y - 46) + '" width="192" height="14" fill="' + C.p + '"/>' +
        '<text x="' + HUB.x + '" y="' + (HUB.y - 42) + '" font-size="12" fill="#fff" font-weight="700" text-anchor="middle">Canales digitales</text>' +
        '<text x="' + HUB.x + '" y="' + (HUB.y - 16) + '" font-size="11" fill="#7b8ea3" text-anchor="middle">WhatsApp · Call Center</text>';
      for (var i = 0; i < P.asesores; i++) {
        var fx = HUB.x - 96 + 40 + (i % 3) * 56, fy = HUB.y + 16 + Math.floor(i / 3) * 34;
        s += '<g id="simAsesor' + i + '" transform="translate(' + fx + ',' + fy + ')">' +
             '<circle cy="-11" r="8" fill="' + C.deep + '"/><path d="M-10,12 a10,13 0 0 1 20,0 z" class="simAsCuerpo" fill="' + C.p + '"/></g>';
      }
      s += '</g>';

      var ne = P.equipos;
      s += '<g filter="url(#simSombra)">' +
        '<rect x="' + (MOVIL.x - 86) + '" y="' + (MOVIL.y - 38) + '" width="172" height="76" rx="12" fill="#fff" stroke="#dde6ef" stroke-width="2"/>' +
        '<text x="' + MOVIL.x + '" y="' + (MOVIL.y - 16) + '" font-size="11.5" fill="#5b7187" font-weight="700" text-anchor="middle">Acompañamiento presencial</text>' +
        '<text x="' + MOVIL.x + '" y="' + (MOVIL.y + 2) + '" font-size="11" fill="#8496a8" text-anchor="middle">' +
          (ne === 0 ? 'Sin equipos asignados' : ne + (ne === 1 ? ' equipo disponible' : ' equipos disponibles')) + '</text></g>';

      s += '<g id="simLineas"></g><g id="simGente"></g>';
      return s;
    }

    return {
      planta: planta,

      iniciar: function () {
        capa = root.querySelector('#simGente');
        capaLineas = root.querySelector('#simLineas');
        this.reset();
      },

      reset: function () {
        capa.innerHTML = ''; capaLineas.innerHTML = '';
        digital = 0; presencial = 0; llegados = 0; tSpawn = 1; tSim = 0; esperas = []; ocupacion = 0;
        asesoresLibres = P.asesores;
        puntos = cfg.afiliados.map(function (a) {
          var g = el('g', { 'class': 'sim-persona' }, figura(GRIS, 0.78));
          capa.appendChild(g);
          var p = { el: g, x: a.x, y: a.y, estado: 'inactivo', t: 0, linea: null, espera: 0 };
          pos(p); return p;
        });
        equipos = [];
        for (var i = 0; i < P.equipos; i++) {
          var g2 = el('g', {}, figura(C.a, 0.8));
          capa.appendChild(g2);
          var e = { el: g2, x: MOVIL.x - 40 + i * 40, y: MOVIL.y - 58, base: { x: MOVIL.x - 40 + i * 40, y: MOVIL.y - 58 },
                    estado: 'base', objetivo: null, t: 0 };
          pos(e); equipos.push(e);
        }
      },

      tick: function (dt, vel) {
        var dtMin = dt * vel * cfg.minPorSegundo;
        tSim += dtMin;
        ocupacion += (P.asesores - asesoresLibres) * dtMin;

        tSpawn -= dtMin;
        if (tSpawn <= 0) {
          tSpawn = expo(60 / P.demanda);
          var libres = puntos.filter(function (p) { return p.estado === 'inactivo'; });
          if (libres.length) {
            var p0 = libres[Math.floor(Math.random() * libres.length)];
            p0.estado = 'cola'; p0.espera = 0; tinte(p0, C.s); globo(p0, 'Solicitud');
            llegados++;
          }
        }

        puntos.forEach(function (p) {
          if (p.estado === 'cola') {
            p.espera += dtMin;
            if (asesoresLibres > 0) {
              asesoresLibres--;
              p.estado = 'gestion';
              p.t = Math.max(1, rnd(P.duracion * 0.7, P.duracion * 1.3));
              esperas.push(p.espera);
              var ln = el('path', {
                d: 'M' + p.x + ' ' + p.y + ' Q ' + ((p.x + HUB.x) / 2) + ' ' + (Math.min(p.y, HUB.y) - 60) + ' ' + (HUB.x - 96) + ' ' + HUB.y,
                stroke: C.s, 'stroke-width': 2.4, fill: 'none', 'stroke-dasharray': '6 7', opacity: '.85'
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
                p.estado = 'resuelto'; tinte(p, VERDE); globo(p, null); digital++; p.t = 8;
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
              presencial++; e.objetivo = null; e.estado = 'vuelve';
            }
          } else if (e.estado === 'vuelve') {
            if (mover(e, e.base, 70 * vel, dt)) e.estado = 'base';
            pos(e);
          }
        });

        for (var i = 0; i < P.asesores; i++) {
          var cu = root.querySelector('#simAsesor' + i + ' .simAsCuerpo');
          if (cu) cu.setAttribute('fill', i < (P.asesores - asesoresLibres) ? C.a : C.p);
        }
      },

      kpis: function () {
        var cola = puntos.filter(function (p) { return p.estado === 'cola'; }).length;
        var gest = puntos.filter(function (p) { return p.estado === 'gestion'; }).length;
        var vis = puntos.filter(function (p) { return p.estado === 'requiere'; }).length;
        var prom = esperas.length ? esperas.reduce(function (a, b) { return a + b; }, 0) / esperas.length : 0;
        var util = tSim > 0 ? ocupacion / (tSim * P.asesores) * 100 : 0;
        var tot = digital + presencial;
        return [
          { l: 'Tiempo simulado', v: reloj(tSim),
            d: 'Tiempo transcurrido dentro del modelo, no tiempo real. A velocidad x1, un segundo de reloj equivale a dos minutos simulados.' },
          { l: 'En cola', v: cola,
            d: 'Solicitudes que ya entraron por WhatsApp o Call Center y que ningún asesor ha tomado todavía.' },
          { l: 'En gestión digital', v: gest,
            d: 'Solicitudes que un asesor está atendiendo en este momento por canal digital.' },
          { l: 'Esperando visita', v: vis,
            d: 'Casos que el canal digital no pudo cerrar y que esperan a que un equipo se desplace al territorio.' },
          { l: 'Espera promedio', v: Math.round(prom) + ' min',
            d: 'Minutos que pasan, en promedio, desde que entra la solicitud hasta que un asesor la toma. No incluye el tiempo de la gestión.' },
          { l: 'Utilización de asesores', v: Math.round(util) + '%',
            d: 'Porcentaje del tiempo en que los asesores del canal digital estuvieron ocupados. Cerca de 100% significa que no hay holgura para picos.' },
          { l: 'Resueltos por canal digital', v: digital,
            d: 'Casos cerrados sin que nadie tuviera que desplazarse al territorio.' },
          { l: 'Resueltos con visita', v: presencial,
            d: 'Casos cerrados después del acompañamiento presencial de un equipo en el territorio.' }
        ];
      },

      lectura: function () {
        var rho = (P.demanda / 60) * P.duracion / P.asesores;
        var visitasHora = P.demanda * P.presencial / 100;
        var capVisitas = P.equipos * (60 / 75);     // ~45 min de atención + desplazamiento
        if (rho >= 1)
          return { t: 'grave', m: 'El canal digital está sobrecargado (' + Math.round(rho * 100) + '% de carga): las solicitudes se acumulan en cola. Se requieren más asesores o gestiones más cortas.' };
        if (P.presencial > 0 && visitasHora > capVisitas)
          return { t: 'aviso', m: 'El canal digital responde, pero los casos que requieren visita (' + visitasHora.toFixed(1) + ' por hora) superan lo que alcanzan a cubrir ' + P.equipos + (P.equipos === 1 ? ' equipo' : ' equipos') + '. La cola de visitas crecerá.' };
        if (rho > 0.85)
          return { t: 'aviso', m: 'Canal digital al límite (' + Math.round(rho * 100) + '% de carga): poco margen ante picos de demanda.' };
        return { t: 'ok', m: 'Operación estable: ' + Math.round(rho * 100) + '% de carga en el canal digital y los casos presenciales se cubren con los equipos asignados.' };
      },

      leyenda: function () {
        return [{ c: GRIS, t: 'Afiliado en zona dispersa' },
                { c: C.s, t: 'Solicitud en cola o en gestión' },
                { c: MORA, t: 'Requiere acompañamiento presencial' },
                { c: C.a, t: 'Equipo presencial en desplazamiento' },
                { c: VERDE, t: 'Necesidad resuelta' }];
      },

      extra: null,
      agregar: function () { tSpawn = 0; }
    };
  }

  /* ============================================================
     CARCASA — controles, indicadores, lectura y bucle
     ============================================================ */
  var motor = cfg.modo === 'ruta' ? motorRuta() : cfg.modo === 'remoto' ? motorRemoto() : motorOficina();
  var corriendo = false, velocidad = 1, lastTs = null;

  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  var htmlCtl = cfg.controles.map(function (c) {
    return '<label class="sim-ctl" for="ctl-' + c.id + '">' +
      '<span class="sim-ctl-l" tabindex="0" data-tip="' + esc(c.d || '') + '">' + c.l + '</span>' +
      '<input type="range" id="ctl-' + c.id + '" data-id="' + c.id + '" min="' + c.min + '" max="' + c.max + '" step="' + c.paso + '" value="' + c.v + '">' +
      '<output id="out-' + c.id + '">' + c.v + c.u + '</output>' +
    '</label>';
  }).join('');

  var htmlKpis = '';
  for (var i = 0; i < 8; i++) htmlKpis += '<div class="sim-kpi" data-k="' + i + '" tabindex="0" hidden><b></b><span></span></div>';

  root.innerHTML =
    '<div class="sim-wrap" style="--sim-p:' + C.p + ';--sim-deep:' + C.deep + ';--sim-tint:' + C.tint + '">' +
      '<div class="sim-top">' +
        '<button class="sim-btn pri" id="simPlay">Iniciar simulación</button>' +
        '<button class="sim-btn" id="simAdd">' + (cfg.modo === 'remoto' ? 'Nueva solicitud' : 'Llega un afiliado') + '</button>' +
        '<button class="sim-btn" id="simReset">Reiniciar</button>' +
        (motor.extra ? '<button class="sim-btn" id="simExtra" data-on="0">' + motor.extra.etiqueta + '</button>' : '') +
        '<span class="sim-sp"></span>' +
        '<div class="sim-vel" role="group" aria-label="Velocidad">' +
          '<button data-v="1" class="on">x1</button><button data-v="2">x2</button><button data-v="4">x4</button><button data-v="10">x10</button>' +
        '</div>' +
      '</div>' +
      '<div class="sim-params"><div class="sim-params-t">Parámetros de operación <em>· mueve los controles para probar escenarios</em></div><div class="sim-params-g">' + htmlCtl + '</div></div>' +
      '<div class="sim-kpis-t">Resultados <em>· pasa el cursor sobre cada indicador para ver qué mide</em></div>' +
      '<div class="sim-kpis">' + htmlKpis + '</div>' +
      '<p class="sim-lectura" id="simLectura"></p>' +
      '<svg class="sim-stage" id="simStage" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Simulación del modelo de atención">' +
        motor.planta() +
      '</svg>' +
      '<div class="sim-foot" id="simLeyenda"></div>' +
      '<p class="sim-nota">Modelo de simulación con fines de dimensionamiento. Los resultados dependen únicamente de los parámetros ingresados y no corresponden a mediciones de la operación real.</p>' +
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

  /* reconstruye la escena cuando cambia un parámetro estructural */
  function reconstruir() {
    stage.innerHTML = motor.planta();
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
    inp.addEventListener('input', function () {
      aplicar(inp.getAttribute('data-id'), parseFloat(inp.value));
    });
  });

  function loop(ts) {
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
  root.querySelector('#simAdd').addEventListener('click', function () { motor.agregar(); if (!corriendo) play(); });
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
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !corriendo) play();
        else if (!e.isIntersecting && corriendo) pause();
      });
    }, { threshold: 0.2 }).observe(root);
  }

  pintarKpis();
})();
