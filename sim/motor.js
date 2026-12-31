/* ============================================================
   MOTOR DE SIMULACIÓN
   Simulación por eventos: el reloj salta de un hecho al
   siguiente, así el resultado no depende de la velocidad con
   que se vea la animación.

   Oficina:  llegadas al azar (proceso de Poisson) con el ritmo
             de cada hora según la tabla de visitas, una sola
             fila por turno y c asesores. El reloj corre en
             minutos desde la apertura.
   Ruta:     el asesor itinerante recorre los municipios y
             atiende una jornada en cada uno.
   ============================================================ */
window.MotorSim = (function () {
  "use strict";
  function rng(seed) {
    var a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function expo(r) { return -Math.log(1 - r()); }

  /* tramos en que la oficina atiende, en minutos desde la apertura */
  function abierto(P) {
    var J = P.jornada * 60, p = P.pausa > 0 ? P.pausa * 60 : 0, a = P.pausaIni;
    if (!p || a == null || a <= 0 || a >= J) return [[0, J]];
    return [[0, a], [a + p, J + p]];
  }
  /* ritmo de llegada: lista de [desde, hasta, afiliados por minuto]. Suma P.dia. */
  function ritmo(P) {
    var T = abierto(P), fin = T[T.length - 1][1], ap = P.apertura, seg = [], tot = 0;
    if (P.perfil) {
      for (var h = 7; h <= 17; h++) {
        var v = P.perfil[h - 7] || 0, a = h * 60 - ap, b = a + 60;
        if (h === 17) b = Math.max(b, fin); if (v <= 0 || a >= fin) continue;
        if (b <= 0) { b = Math.min(60, fin); a = 0; }               /* turnos de antes de abrir: entran en la primera hora */
        a = Math.max(0, a); b = Math.min(fin, b); if (b - a < 1e-6) continue;
        seg.push([a, b, v / (b - a)]); tot += v;
      }
    }
    if (!tot) { seg = T.map(function (t) { return [t[0], t[1], 1]; }); tot = P.jornada * 60; }
    return seg.map(function (s) { return [s[0], s[1], s[2] * P.dia / tot]; });
  }
  function integra(L, a, b) { var x = 0; L.forEach(function (s) { var i = Math.max(a, s[0]), j = Math.min(b, s[1]); if (j > i) x += (j - i) * s[2]; }); return x; }
  function ritmoEn(L, t) { var x = 0; L.forEach(function (s) { if (t >= s[0] && t < s[1]) x += s[2]; }); return x; }

  /* P = { c, s, v, dia, jornada, pausa, pausaIni, apertura, fila0, perfil[11], promesa } */
  function Oficina(P0, seed) {
    var P = Object.assign({ promesa: 15, apertura: 480 }, P0), RA, RS, t, cola, srv, seq, ev, L, T, corte, resto, desdeR, sig, fallaHasta,
        llamados, okC, sumaC, maxC, atendidos, colaMax, llegaron, manuales, ocupado, HIS, porHora, lista;
    function armaRitmo() { L = ritmo(P); T = abierto(P); corte = []; L.forEach(function (s) { corte.push(s[0], s[1]); }); corte = corte.filter(function (x, i, A) { return A.indexOf(x) === i; }).sort(function (a, b) { return a - b; }); }
    function cierre() { return T[T.length - 1][1]; }
    function enPausa(x) { return T.length > 1 && x >= T[0][1] - 1e-9 && x < T[1][0] - 1e-9; }
    /* instante en que se acumula «resto» de la intensidad, desde «a» */
    function invierte(a, r) {
      var x = a; if (!(P.dia > 0)) return Infinity;
      for (var i = 0; i < corte.length; i++) {
        if (corte[i] <= x) continue; var l = ritmoEn(L, (x + corte[i]) / 2), g = l * (corte[i] - x);
        if (l > 0 && g >= r) return x + r / l; r -= g; x = corte[i];
      }
      return Infinity;
    }
    function proxima(nueva) { if (nueva) resto = expo(RA); desdeR = t; sig = invierte(t, resto); }
    function dur(p) { return Math.max(0.2, P.s * (1 + (2 * p.u - 1) * P.v)); }
    function nuevo(a) { seq++; llegaron++; var p = { id: seq, a: a, u: RS(), turno: seq }; cola.push(p); if (lista) lista.push(p); ev.push({ t: "llega", p: p }); return p; }
    function ajusta() {
      var act = srv.filter(function (q) { return !q.retiro; }).length, i;
      for (i = 0; act < P.c; i++) { if (i < srv.length) { if (srv[i].retiro) { srv[i].retiro = false; act++; } } else { srv.push({ p: null, hasta: 0, fuera: 0, retiro: false }); act++; } }
      for (i = srv.length - 1; act > P.c && i >= 0; i--) if (!srv[i].retiro) { srv[i].retiro = true; act--; }
      while (srv.length && srv[srv.length - 1].retiro && !srv[srv.length - 1].p) srv.pop();
    }
    function llama() {
      if (t < fallaHasta || enPausa(t)) return;
      for (var i = 0; i < srv.length && cola.length; i++) {
        var q = srv[i]; if (q.p || q.retiro || t < q.fuera) continue;
        var p = cola.shift(), w = t - p.a; llamados++; sumaC += w; if (w > maxC) maxC = w; if (w <= P.promesa + 1e-9) okC++;
        p.w = w; p.k = i; p.ini = t; q.p = p; q.hasta = t + dur(p);
        var h = Math.floor((p.a + P.apertura) / 60); (porHora[h] || (porHora[h] = [0, 0])); porHora[h][0]++; porHora[h][1] += w;
        ev.push({ t: "llama", p: p, k: i });
      }
    }
    function anota() { var u = HIS[HIS.length - 1]; if (u && t - u[0] < 2) return; HIS.push([t, cola.length, cola.length ? t - cola[0].a : 0, atendidos]); }
    var api = {
      P: P,
      reset: function () {
        RA = rng(seed || 7); RS = rng((seed || 7) * 31 + 5); t = 0; cola = []; srv = []; seq = 0; ev = []; fallaHasta = 0; HIS = []; porHora = {};
        llamados = okC = sumaC = maxC = atendidos = colaMax = llegaron = manuales = ocupado = 0; armaRitmo(); ajusta();
        for (var i = 0; i < (P.fila0 || 0); i++) nuevo(0);
        proxima(true); llama(); colaMax = cola.length; anota();
      },
      registrar: function () { lista = []; api.reset(); return lista; },
      set: function (k, v) {
        if (k === "perfil" || k === "dia" || k === "jornada" || k === "pausa" || k === "pausaIni" || k === "apertura") {
          resto = Math.max(1e-6, resto - integra(L, desdeR, t)); P[k] = v; armaRitmo(); proxima(false); llama();
        } else { P[k] = v; if (k === "c") { ajusta(); llama(); } if (k === "fila0" && t === 0) api.reset(); }
      },
      llegan: function (k) { for (var i = 0; i < k; i++) nuevo(t); manuales += k; llama(); colaMax = Math.max(colaMax, cola.length); },
      falla: function (m) { fallaHasta = Math.max(fallaHasta, t) + m; srv.forEach(function (q) { if (q.p) q.hasta += m; }); ev.push({ t: "falla" }); },
      sale: function (m) { for (var i = srv.length - 1; i >= 0; i--) { var q = srv[i]; if (!q.retiro && t >= q.fuera) { q.fuera = t + m; ev.push({ t: "sale", k: i }); return true; } } return false; },
      avanzar: function (dt) {
        var fin = t + dt, g = 0;
        while (g++ < 400000) {
          var tf = Infinity, kf = -1, tv = Infinity, oc = 0, i, q;
          for (i = 0; i < srv.length; i++) { q = srv[i]; if (q.p) { oc++; if (q.hasta < tf) { tf = q.hasta; kf = i; } } else if (q.fuera > t && q.fuera < tv) tv = q.fuera; }
          if (fallaHasta > t) tv = Math.min(tv, fallaHasta);
          if (T.length > 1 && t < T[1][0]) tv = Math.min(tv, T[1][0]);
          var te = Math.min(sig, tf, tv); if (te > fin) { ocupado += oc * (fin - t); break; }
          ocupado += oc * (te - t); t = te;
          if (te === sig) { nuevo(t); proxima(true); }
          else if (te === tf) { q = srv[kf]; atendidos++; ev.push({ t: "fin", p: q.p, k: kf }); q.p.sale = t; q.p = null; if (q.retiro) ajusta(); }
          llama(); if (cola.length > colaMax) colaMax = cola.length; anota();
          if (sig === Infinity && !cola.length && t >= cierre() && !srv.some(function (z) { return z.p; })) { fin = t; break; }
        }
        if (sig === Infinity && !cola.length && !srv.some(function (z) { return z.p; }) && fin > cierre()) fin = Math.max(t, cierre());
        t = Math.max(t, fin); anota(); var e = ev; ev = []; return e;
      },
      terminado: function () { return t >= cierre() - 1e-9 && !cola.length && !srv.some(function (q) { return q.p; }); },
      estado: function () { return { t: t, cola: cola, srv: srv, cierre: cierre(), cerrado: t >= cierre(), pausa: enPausa(t), reabre: T.length > 1 ? T[1][0] : 0, falla: Math.max(0, fallaHasta - t) }; },
      historia: function () { return HIS; }, porHora: function () { return porHora; }, tramos: function () { return T; }, ritmo: function () { return L; },
      siLlegaAhora: function () {
        var li = srv.filter(function (q) { return !q.retiro; }).map(function (q) { return Math.max(q.p ? q.hasta - t : 0, q.fuera - t, fallaHasta - t, enPausa(t) ? T[1][0] - t : 0, 0); });
        if (!li.length) return Infinity; li.sort(function (a, b) { return a - b; });
        for (var i = 0; i < cola.length; i++) { var x = li.shift() + P.s, j = 0; while (j < li.length && li[j] < x) j++; li.splice(j, 0, x); }
        return li[0];
      },
      kpi: function () {
        var s = 0, m = 0, tarde = 0; cola.forEach(function (p) { var w = t - p.a; s += w; if (w > m) m = w; if (w > P.promesa) tarde++; });
        var n = llamados + cola.length;
        return { t: t, esperando: cola.length, enAtencion: srv.filter(function (q) { return q.p; }).length, atendidos: atendidos, llegaron: llegaron, manuales: manuales,
          esperaProm: n ? (sumaC + s) / n : 0, esperaMax: Math.max(maxC, m), ok: llamados + tarde ? okC / (llamados + tarde) : null, colaMax: colaMax,
          ocupacion: t > 0 && P.c > 0 ? Math.min(1, ocupado / (t * P.c)) : 0, cerrado: t >= cierre(), terminado: api.terminado() };
      }
    };
    api.reset(); return api;
  }

  /* K jornadas completas sin animación */
  function jornadas(P, K, curva) {
    var r = { espera: 0, ok: 0, pico: 0, max: 0, fin: 0, atendidos: 0 }, esp = [], cur = [], ph = {}, n = 0;
    for (var k = 0; k < K; k++) {
      var o = Oficina(P, 1000 + k * 7919); o.avanzar(P.jornada * 60 + (P.pausa || 0) * 60 + 2880); var x = o.kpi();
      esp.push(x.esperaProm); r.espera += x.esperaProm / K; r.pico += x.colaMax / K; r.max += x.esperaMax / K; r.atendidos += x.atendidos / K; r.fin += o.estado().t / K; if (x.ok !== null) { r.ok += x.ok; n++; }
      if (curva) { cur.push(o.historia()); var h = o.porHora(); Object.keys(h).forEach(function (i) { var z = ph[i] || (ph[i] = [0, 0]); z[0] += h[i][0]; z[1] += h[i][1]; }); }
    }
    r.ok = n ? r.ok / n : 1; esp.sort(function (a, b) { return a - b; }); r.p10 = esp[Math.floor(K * .1)]; r.p90 = esp[Math.min(K - 1, Math.floor(K * .9))];
    if (curva) {
      var fin = 0; cur.forEach(function (c) { fin = Math.max(fin, c[c.length - 1][0]); }); r.curva = []; var ix = cur.map(function () { return 0; });
      for (var m = 0; m <= fin + 10; m += 10) { var v = cur.map(function (c, i) { while (ix[i] < c.length - 1 && c[ix[i] + 1][0] <= m) ix[i]++; return c[ix[i]][1]; }).sort(function (a, b) { return a - b; }); r.curva.push([m, v.reduce(function (a, b) { return a + b; }, 0) / K, v[Math.floor(K * .1)], v[Math.min(K - 1, Math.floor(K * .9))]]); }
      r.porHora = ph;
    }
    return r;
  }
  /* duración con la que este mismo simulador reproduce la espera promedio registrada */
  function calibrar(P, real) {
    var f = function (s) { return jornadas(Object.assign({}, P, { s: s }), 10).espera; }, lo = .5, hi = 60;
    if (f(lo) >= real) return { s: lo, ok: false }; if (f(hi) <= real) return { s: hi, ok: false };
    for (var i = 0; i < 16; i++) { var m = (lo + hi) / 2; if (f(m) < real) lo = m; else hi = m; } return { s: Math.round((lo + hi) * 5) / 10, ok: true };
  }
  function cumple(r, P) { return r.espera <= P.promesa && r.ok >= .7; }
  /* asesores mínimos para cumplir: espera promedio dentro de la promesa y 70 % o más atendidos en ese tiempo */
  function asesores(P, tope) {
    if (!(P.dia > 0) || !(P.s > 0)) return null; tope = tope || 60;
    for (var c = Math.max(1, Math.floor(P.dia * P.s / (P.jornada * 60) * .7)); c <= tope; c++) { var r = jornadas(Object.assign({}, P, { c: c }), 12); if (cumple(r, P)) return { c: c, r: r }; }
    return null;
  }
  /* mayor demanda diaria que la oficina soporta cumpliendo la promesa */
  function soporta(P) {
    if (!(P.s > 0) || !(P.c > 0)) return 0; var ok = function (d) { return cumple(jornadas(Object.assign({}, P, { dia: d }), 10), P); }, lo = 0, hi = P.c * P.jornada * 60 / P.s * 1.3;
    if (!ok(1)) return 0; for (var i = 0; i < 11; i++) { var m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } return Math.floor(lo);
  }
  function horaPico(P) { var L = ritmo(P), m = 0; for (var h = 0; h < 24; h++) m = Math.max(m, integra(L, h * 60 - P.apertura, h * 60 + 60 - P.apertura)); return m; }

  /* ==================== RUTA DEL ASESOR ITINERANTE ====================
     P = { c, s, v, dia, viaje (h), jornada (h por parada), fila0, pesos[] } */
  function Ruta(P0, seed) {
    var P = Object.assign({}, P0), R, t, colas, sig, eq, srv, seq, llamados, sumaW, maxW, atendidos, llegaron, ev, visitas, HIS, porM;
    function nM() { return P.pesos.length; }
    function tot() { return P.pesos.reduce(function (a, b) { return a + b; }, 0) || 1; }
    function prox(i) { var r = P.dia * (P.pesos[i] || 0) / tot() / 1440; sig[i] = r > 0 ? t + expo(R) / r : Infinity; }
    function dur() { return Math.max(.2, P.s * (1 + (2 * R() - 1) * P.v)); }
    function nuevo(i, a) { seq++; llegaron++; var p = { id: seq, a: a, m: i }; colas[i].push(p); ev.push({ t: "llega", p: p }); }
    function reparte(k, a) { for (; k > 0; k--) { var x = R() * tot(), j = 0; while (j < nM() - 1 && x > P.pesos[j]) { x -= P.pesos[j]; j++; } nuevo(j, a); } }
    function ajusta() { while (srv.length < P.c) srv.push({ p: null, hasta: 0 }); if (srv.length > P.c) srv = srv.filter(function (q, k) { return k < P.c || q.p; }); }
    var api = {
      P: P,
      reset: function () { R = rng(seed || 11); t = seq = llamados = sumaW = maxW = atendidos = llegaron = visitas = 0; ev = []; colas = []; sig = []; HIS = []; porM = [];
        for (var i = 0; i < nM(); i++) { colas.push([]); porM.push(0); } reparte(P.fila0 || 0, 0); for (i = 0; i < nM(); i++) prox(i); srv = []; ajusta();
        eq = { estado: "viaja", i: 0, desde: nM() - 1, total: P.viaje * 60, resta: P.viaje * 60, enParada: 0 }; },
      set: function (k, v) { P[k] = v; if (k === "c") ajusta(); if (k === "dia" || k === "pesos") for (var i = 0; i < nM(); i++) prox(i); if (k === "fila0" && t === 0) api.reset(); },
      llegan: function (k) { reparte(k, t); },
      avanzar: function (dt) {
        var fin = t + dt;
        while (t < fin - 1e-9) {
          var t0 = t, t2 = t + Math.min(1, fin - t); for (var i = 0; i < nM(); i++) while (sig[i] <= t2) { t = sig[i]; nuevo(i, t); prox(i); } t = t2;
          if (eq.estado === "viaja") { eq.resta -= t2 - t0; if (eq.resta <= 0) { eq.estado = "atiende"; eq.enParada = 0; visitas++; ev.push({ t: "visita", m: eq.i }); } }
          else {
            eq.enParada += t2 - t0; var ab = eq.enParada < P.jornada * 60;
            srv.forEach(function (q, k) {
              if (q.p && q.hasta <= t) { atendidos++; porM[eq.i]++; ev.push({ t: "fin", p: q.p, k: k }); q.p = null; }
              if (!q.p && ab && colas[eq.i].length && k < P.c) { var p = colas[eq.i].shift(), w = t - p.a; llamados++; sumaW += w; if (w > maxW) maxW = w; q.p = p; q.hasta = t + dur(); ev.push({ t: "llama", p: p, k: k }); }
            }); ajusta();
            if (!ab && !srv.some(function (q) { return q.p; })) { eq.desde = eq.i; eq.i = (eq.i + 1) % nM(); eq.estado = "viaja"; eq.resta = eq.total = P.viaje * 60; }
          }
          var u = HIS[HIS.length - 1]; if (!u || t - u[0] >= 60) HIS.push([t, colas.reduce(function (a, c) { return a + c.length; }, 0)]);
        }
        var e = ev; ev = []; return e;
      },
      estado: function () { return { t: t, colas: colas, eq: eq, srv: srv, atendidos: porM }; }, historia: function () { return HIS; },
      siLlegaAhora: function () {
        var n = nM(), J = P.jornada * 60, V = P.viaje * 60, ciclo = n * (J + V), a = 0, b = 0, cupo = P.s > 0 ? Math.floor(P.c * J / P.s) : 0; if (!cupo) return Infinity;
        for (var i = 0; i < n; i++) { var k = (i - eq.i + n) % n, h; if (eq.estado === "viaja") h = Math.max(0, eq.resta) + k * (J + V); else { var re = Math.max(0, J - eq.enParada); h = k === 0 ? (re > 0 ? 0 : ciclo - eq.enParada) : re + V + (k - 1) * (J + V); }
          var d = colas[i].length, w = h + Math.floor(d / cupo) * ciclo + (d % cupo) * P.s / Math.max(1, P.c), pe = P.pesos[i] || 0; a += w * pe; b += pe; }
        return b ? a / b : Infinity;
      },
      kpi: function () { var s = 0, m = 0, n = 0; colas.forEach(function (c) { c.forEach(function (p) { var w = t - p.a; s += w; n++; if (w > m) m = w; }); });
        return { t: t, esperando: n, enAtencion: srv.filter(function (q) { return q.p; }).length, atendidos: atendidos, llegaron: llegaron, visitas: visitas, esperaProm: llamados + n ? (sumaW + s) / (llamados + n) : 0, esperaMax: Math.max(maxW, m), cobertura: llegaron ? atendidos / llegaron : null }; }
    };
    api.reset(); return api;
  }
  return { Oficina: Oficina, Ruta: Ruta, jornadas: jornadas, calibrar: calibrar, asesores: asesores, soporta: soporta, cumple: cumple, ritmo: ritmo, integra: integra, horaPico: horaPico, abierto: abierto, rng: rng };
})();
