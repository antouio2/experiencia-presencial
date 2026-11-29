/* ============================================================
   SIMULACIÓN DE LA ATENCIÓN — Oficina de Atención al Afiliado
   Dirección de Experiencia Presencial · Nueva EPS

   Módulo independiente: no toca pagina.js ni estilos.css.
   Dibuja una planta de la oficina y anima el recorrido del
   afiliado: llegada, turno, sala de espera, puesto de atención
   y salida. Los tiempos son ilustrativos.
   ============================================================ */
(function () {
  var root = document.getElementById('sim');
  if (!root) return;

  var CL = window.CLAVE || 'oaa';
  var C = (window.COLORES && window.COLORES[CL]) ||
          { p: '#1D6FA6', s: '#6FB4DD', a: '#E8792B', deep: '#0E3F60', tint: '#EEF6FC' };

  var VERDE = '#2E8B57';
  var GRIS = '#b9c7d6';

  /* ---------- geometría de la planta ---------- */
  var W = 940, H = 520;
  var ENTRADA = { x: 78, y: 452 };
  var KIOSKO  = { x: 282, y: 408 };   // de pie junto al kiosco, sin taparlo
  var SALIDA  = { x: 78, y: 330 };

  var SILLAS = [];
  (function () {
    for (var f = 0; f < 2; f++) {
      for (var c = 0; c < 5; c++) {
        SILLAS.push({ x: 196 + c * 62, y: 232 + f * 74 });
      }
    }
  })();

  var PUESTOS = [
    { x: 700, y: 132, n: 1 },
    { x: 700, y: 262, n: 2 },
    { x: 700, y: 392, n: 3 }
  ];

  /* ---------- parámetros ---------- */
  var VEL_BASE = 86;          // px por segundo
  var T_KIOSKO = [1.1, 1.9];  // segundos tomando turno
  var T_ATENCION = [4.0, 8.5];// segundos de atención
  var SPAWN = [1.7, 3.4];     // segundos entre llegadas
  var MAX_EN_SALA = 10;

  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- estado ---------- */
  var personas = [];
  var puestos = PUESTOS.map(function (p) { return { info: p, libre: true, persona: null }; });
  var sillasLibres = SILLAS.map(function () { return true; });
  var turnoSeq = 0;
  var atendidos = 0;
  var esperas = [];
  var ultimoLlamado = null;
  var corriendo = false;
  var velocidad = 1;
  var tSpawn = 0.6;
  var lastTs = null;

  /* ---------- construcción del escenario ---------- */
  function svgPlanta() {
    var s = '';

    s += '<defs>' +
      '<linearGradient id="simPiso" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="' + C.tint + '"/>' +
      '</linearGradient>' +
      '<filter id="simSombra" x="-30%" y="-30%" width="160%" height="160%">' +
        '<feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0E3F60" flood-opacity=".13"/>' +
      '</filter>' +
    '</defs>';

    /* piso y muros */
    s += '<rect x="24" y="24" width="' + (W - 48) + '" height="' + (H - 48) + '" rx="18" fill="url(#simPiso)" stroke="#dde6ef" stroke-width="2"/>';

    /* puerta de entrada / salida */
    s += '<rect x="18" y="414" width="12" height="76" rx="6" fill="' + C.s + '"/>';
    s += '<text x="44" y="502" font-size="12" fill="#7b8ea3" font-weight="600">Entrada</text>';
    s += '<rect x="18" y="296" width="12" height="68" rx="6" fill="' + VERDE + '" opacity=".75"/>';
    s += '<text x="44" y="292" font-size="12" fill="#7b8ea3" font-weight="600">Salida</text>';

    /* kiosko de gestión de filas */
    s += '<g filter="url(#simSombra)">' +
      '<rect x="178" y="352" width="74" height="86" rx="10" fill="' + C.p + '"/>' +
      '<rect x="189" y="365" width="52" height="40" rx="5" fill="#fff" opacity=".92"/>' +
      '<rect x="197" y="375" width="36" height="5" rx="2.5" fill="' + C.s + '"/>' +
      '<rect x="197" y="386" width="24" height="5" rx="2.5" fill="' + C.s + '" opacity=".6"/>' +
      '<circle cx="215" cy="420" r="7" fill="' + C.a + '"/>' +
    '</g>';
    s += '<text x="215" y="456" font-size="12" fill="#5b7187" font-weight="700" text-anchor="middle">Turno</text>';
    s += '<text x="215" y="471" font-size="10.5" fill="#8496a8" text-anchor="middle">Sistema de gestión de filas</text>';

    /* sala de espera: sillas */
    s += '<text x="196" y="196" font-size="12.5" fill="#5b7187" font-weight="700">Sala de espera</text>';
    SILLAS.forEach(function (p) {
      s += '<g opacity=".95">' +
        '<rect x="' + (p.x - 17) + '" y="' + (p.y - 6) + '" width="34" height="22" rx="6" fill="#e7eef6"/>' +
        '<rect x="' + (p.x - 17) + '" y="' + (p.y - 18) + '" width="34" height="12" rx="5" fill="#dbe5f0"/>' +
      '</g>';
    });

    /* mostrador / puestos de atención */
    s += '<text x="640" y="72" font-size="12.5" fill="#5b7187" font-weight="700">Puestos de atención</text>';
    puestos.forEach(function (q, i) {
      var p = q.info;
      s += '<g id="simPuesto' + i + '">' +
        /* escritorio */
        '<rect x="' + (p.x - 54) + '" y="' + (p.y - 30) + '" width="150" height="62" rx="11" fill="#fff" stroke="#dde6ef" stroke-width="2"/>' +
        '<rect class="simBarra" x="' + (p.x - 54) + '" y="' + (p.y - 30) + '" width="7" height="62" rx="3.5" fill="' + GRIS + '"/>' +
        /* monitor */
        '<rect x="' + (p.x + 10) + '" y="' + (p.y - 18) + '" width="40" height="28" rx="4" fill="' + C.deep + '" opacity=".82"/>' +
        '<rect x="' + (p.x + 17) + '" y="' + (p.y - 11) + '" width="26" height="4" rx="2" fill="#fff" opacity=".65"/>' +
        '<rect x="' + (p.x + 17) + '" y="' + (p.y - 4) + '" width="16" height="4" rx="2" fill="#fff" opacity=".4"/>' +
        /* asesor */
        '<g transform="translate(' + (p.x + 74) + ',' + (p.y + 2) + ')">' +
          '<circle cy="-13" r="9" fill="' + C.deep + '"/>' +
          '<path d="M-12,14 a12,15 0 0 1 24,0 z" fill="' + C.p + '"/>' +
        '</g>' +
        '<text x="' + (p.x - 38) + '" y="' + (p.y + 50) + '" font-size="11.5" fill="#7b8ea3" font-weight="600">Puesto ' + p.n + '</text>' +
      '</g>';
    });

    /* tablero de turnos */
    s += '<g filter="url(#simSombra)">' +
      '<rect x="430" y="44" width="178" height="62" rx="10" fill="' + C.deep + '"/>' +
      '<text x="444" y="66" font-size="10" fill="#9fc2dc" font-weight="700" letter-spacing="1.2">LLAMANDO</text>' +
      '<text id="simTurnoTxt" x="444" y="92" font-size="21" fill="#fff" font-weight="700">—</text>' +
      '<text id="simPuestoTxt" x="594" y="92" font-size="13" fill="' + C.a + '" font-weight="700" text-anchor="end">—</text>' +
    '</g>';

    /* capa de personas */
    s += '<g id="simGente"></g>';

    return s;
  }

  /* ---------- UI ---------- */
  root.innerHTML =
    '<div class="sim-wrap" style="--sim-p:' + C.p + ';--sim-deep:' + C.deep + ';--sim-tint:' + C.tint + '">' +
      '<div class="sim-top">' +
        '<button class="sim-btn pri" id="simPlay">Iniciar simulación</button>' +
        '<button class="sim-btn" id="simAdd">Llega un afiliado</button>' +
        '<button class="sim-btn" id="simReset">Reiniciar</button>' +
        '<span class="sim-sp"></span>' +
        '<div class="sim-vel" role="group" aria-label="Velocidad">' +
          '<button data-v="1" class="on">x1</button>' +
          '<button data-v="2">x2</button>' +
          '<button data-v="4">x4</button>' +
        '</div>' +
      '</div>' +
      '<div class="sim-kpis">' +
        '<div class="sim-kpi"><b id="simKEsp">0</b><span>En espera</span></div>' +
        '<div class="sim-kpi"><b id="simKAte">0</b><span>En atención</span></div>' +
        '<div class="sim-kpi"><b id="simKFin">0</b><span>Atendidos</span></div>' +
        '<div class="sim-kpi"><b id="simKTie">—</b><span>Espera promedio</span></div>' +
        '<div class="sim-kpi"><b id="simKLib">3</b><span>Puestos libres</span></div>' +
      '</div>' +
      '<svg class="sim-stage" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Planta de una Oficina de Atención al Afiliado con afiliados desplazándose entre la entrada, el turno, la sala de espera y los puestos de atención">' +
        svgPlanta() +
      '</svg>' +
      '<div class="sim-foot">' +
        '<span class="sim-leg"><i class="sim-dot" style="background:' + C.s + '"></i> Llegando o tomando turno</span>' +
        '<span class="sim-leg"><i class="sim-dot" style="background:' + GRIS + '"></i> En sala de espera</span>' +
        '<span class="sim-leg"><i class="sim-dot" style="background:' + C.a + '"></i> En atención</span>' +
        '<span class="sim-leg"><i class="sim-dot" style="background:' + VERDE + '"></i> Atención resuelta</span>' +
      '</div>' +
      '<p class="sim-nota">Simulación ilustrativa del flujo de atención. Los tiempos y la cantidad de puestos son referenciales y no corresponden a mediciones de la operación.</p>' +
    '</div>';

  var gente = root.querySelector('#simGente');
  var kEsp = root.querySelector('#simKEsp');
  var kAte = root.querySelector('#simKAte');
  var kFin = root.querySelector('#simKFin');
  var kTie = root.querySelector('#simKTie');
  var kLib = root.querySelector('#simKLib');
  var turnoTxt = root.querySelector('#simTurnoTxt');
  var puestoTxt = root.querySelector('#simPuestoTxt');
  var btnPlay = root.querySelector('#simPlay');

  /* ---------- personas ---------- */
  function colorEstado(p) {
    if (p.estado === 'toKiosk' || p.estado === 'atKiosk') return C.s;
    if (p.estado === 'toSeat' || p.estado === 'seated') return GRIS;
    if (p.estado === 'toDesk' || p.estado === 'served') return C.a;
    return VERDE;
  }

  function crearPersona() {
    if (personas.length >= MAX_EN_SALA + 4) return;
    var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'sim-persona');
    g.innerHTML =
      '<circle class="pH" cy="-12" r="8.5" fill="' + C.s + '"/>' +
      '<path class="pB" d="M-11,13 a11,14 0 0 1 22,0 z" fill="' + C.s + '"/>' +
      '<g class="sim-globo" opacity="0">' +
        '<rect x="8" y="-34" width="46" height="19" rx="9" fill="#fff" stroke="#dde6ef"/>' +
        '<text class="pT" x="31" y="-21" font-size="11" font-weight="700" fill="' + C.deep + '" text-anchor="middle"></text>' +
      '</g>';
    gente.appendChild(g);

    var p = {
      el: g,
      x: ENTRADA.x, y: ENTRADA.y + 18,
      destino: KIOSKO,
      estado: 'toKiosk',
      t: 0,
      silla: -1,
      puesto: null,
      turno: null,
      tLlegadaSala: 0
    };
    personas.push(p);
    pintar(p);
  }

  function pintar(p) {
    p.el.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ')');
    var col = colorEstado(p);
    p.el.querySelector('.pH').setAttribute('fill', col);
    p.el.querySelector('.pB').setAttribute('fill', col);
  }

  function globo(p, texto) {
    var g = p.el.querySelector('.sim-globo');
    if (texto) {
      p.el.querySelector('.pT').textContent = texto;
      g.setAttribute('opacity', '1');
    } else {
      g.setAttribute('opacity', '0');
    }
  }

  function tomarSilla() {
    for (var i = 0; i < sillasLibres.length; i++) {
      if (sillasLibres[i]) { sillasLibres[i] = false; return i; }
    }
    return -1;
  }

  function puestoLibre() {
    for (var i = 0; i < puestos.length; i++) if (puestos[i].libre) return puestos[i];
    return null;
  }

  function marcarPuesto(q, ocupado) {
    var idx = puestos.indexOf(q);
    var nodo = root.querySelector('#simPuesto' + idx + ' .simBarra');
    if (nodo) nodo.setAttribute('fill', ocupado ? C.a : GRIS);
  }

  /* ---------- lógica por persona ---------- */
  function avanzar(p, dt) {
    var dest = p.destino;
    if (dest) {
      var dx = dest.x - p.x, dy = dest.y - p.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      var paso = VEL_BASE * velocidad * dt;
      if (d > paso) {
        p.x += dx / d * paso;
        p.y += dy / d * paso;
        pintar(p);
        return false;
      }
      p.x = dest.x; p.y = dest.y;
      pintar(p);
    }
    return true;
  }

  function tick(dt) {
    /* llegadas */
    tSpawn -= dt * velocidad;
    if (tSpawn <= 0) {
      tSpawn = rnd(SPAWN[0], SPAWN[1]);
      if (personas.filter(function (p) { return p.estado !== 'toExit'; }).length < MAX_EN_SALA) crearPersona();
    }

    personas.forEach(function (p) {
      var llego = avanzar(p, dt);

      if (p.estado === 'toKiosk' && llego) {
        p.estado = 'atKiosk';
        p.t = rnd(T_KIOSKO[0], T_KIOSKO[1]);
        p.destino = null;
        turnoSeq++;
        p.turno = 'A-' + String(turnoSeq).padStart(3, '0');
        globo(p, p.turno);
        pintar(p);

      } else if (p.estado === 'atKiosk') {
        p.t -= dt * velocidad;
        if (p.t <= 0) {
          var s = tomarSilla();
          p.silla = s;
          p.estado = 'toSeat';
          p.destino = s >= 0 ? SILLAS[s] : { x: 360, y: 300 };
          pintar(p);
        }

      } else if (p.estado === 'toSeat' && llego) {
        p.estado = 'seated';
        p.destino = null;
        p.tLlegadaSala = performance.now();
        pintar(p);

      } else if (p.estado === 'toDesk' && llego) {
        p.estado = 'served';
        p.t = rnd(T_ATENCION[0], T_ATENCION[1]);
        p.destino = null;
        globo(p, null);
        pintar(p);

      } else if (p.estado === 'served') {
        p.t -= dt * velocidad;
        if (p.t <= 0) {
          p.estado = 'toExit';
          p.destino = SALIDA;
          if (p.puesto) { p.puesto.libre = true; p.puesto.persona = null; marcarPuesto(p.puesto, false); p.puesto = null; }
          atendidos++;
          pintar(p);
        }

      } else if (p.estado === 'toExit' && llego) {
        p.estado = 'done';
      }
    });

    /* llamar al siguiente en espera */
    var q = puestoLibre();
    if (q) {
      var siguiente = null;
      for (var i = 0; i < personas.length; i++) {
        if (personas[i].estado === 'seated') {
          if (!siguiente || personas[i].turno < siguiente.turno) siguiente = personas[i];
        }
      }
      if (siguiente) {
        q.libre = false; q.persona = siguiente;
        marcarPuesto(q, true);
        if (siguiente.silla >= 0) sillasLibres[siguiente.silla] = true;
        siguiente.silla = -1;
        siguiente.puesto = q;
        siguiente.estado = 'toDesk';
        siguiente.destino = { x: q.info.x - 78, y: q.info.y + 2 };
        esperas.push((performance.now() - siguiente.tLlegadaSala) / 1000 * velocidad);
        ultimoLlamado = { turno: siguiente.turno, puesto: q.info.n };
        turnoTxt.textContent = siguiente.turno;
        puestoTxt.textContent = 'Puesto ' + q.info.n;
        pintar(siguiente);
      }
    }

    /* limpiar los que salieron */
    personas = personas.filter(function (p) {
      if (p.estado === 'done') { p.el.remove(); return false; }
      return true;
    });

    kpis();
  }

  function kpis() {
    var esp = 0, ate = 0, lib = 0;
    personas.forEach(function (p) {
      if (p.estado === 'toKiosk' || p.estado === 'atKiosk' || p.estado === 'toSeat' || p.estado === 'seated') esp++;
      if (p.estado === 'toDesk' || p.estado === 'served') ate++;
    });
    puestos.forEach(function (q) { if (q.libre) lib++; });
    kEsp.textContent = esp;
    kAte.textContent = ate;
    kFin.textContent = atendidos;
    kLib.textContent = lib;
    if (esperas.length) {
      var prom = esperas.slice(-12).reduce(function (a, b) { return a + b; }, 0) / Math.min(esperas.length, 12);
      kTie.textContent = prom.toFixed(1) + 's';
    }
  }

  /* ---------- bucle ---------- */
  function loop(ts) {
    if (!corriendo) { lastTs = null; return; }
    if (lastTs === null) lastTs = ts;
    var dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    tick(dt);
    requestAnimationFrame(loop);
  }

  function play() {
    corriendo = true;
    btnPlay.textContent = 'Pausar';
    requestAnimationFrame(loop);
  }
  function pause() {
    corriendo = false;
    btnPlay.textContent = 'Reanudar';
  }

  btnPlay.addEventListener('click', function () { corriendo ? pause() : play(); });

  root.querySelector('#simAdd').addEventListener('click', function () {
    crearPersona();
    if (!corriendo) play();
  });

  root.querySelector('#simReset').addEventListener('click', function () {
    personas.forEach(function (p) { p.el.remove(); });
    personas = [];
    sillasLibres = SILLAS.map(function () { return true; });
    puestos.forEach(function (q, i) { q.libre = true; q.persona = null; marcarPuesto(q, false); });
    turnoSeq = 0; atendidos = 0; esperas = []; tSpawn = 0.6;
    turnoTxt.textContent = '—';
    puestoTxt.textContent = '—';
    kTie.textContent = '—';
    kpis();
  });

  Array.prototype.forEach.call(root.querySelectorAll('.sim-vel button'), function (b) {
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(root.querySelectorAll('.sim-vel button'), function (o) { o.classList.remove('on'); });
      b.classList.add('on');
      velocidad = parseFloat(b.getAttribute('data-v'));
    });
  });

  /* arranca sola cuando la sección entra en pantalla */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting && !corriendo && atendidos === 0 && personas.length === 0) play();
        else if (!e.isIntersecting && corriendo) pause();
      });
    }, { threshold: 0.25 });
    io.observe(root);
  }

  kpis();
})();
