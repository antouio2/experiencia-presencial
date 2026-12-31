/* ============================================================
   MOTOR DE SIMULACIÓN
   Simulación por eventos: el reloj salta de un hecho al
   siguiente, así el resultado no depende de la velocidad con
   que se vea la animación.

   Oficina:  llegadas al azar (proceso de Poisson) con el ritmo
             de cada hora según la tabla de visitas, una sola
             fila por turno y c asesores. El reloj corre en
             minutos desde la apertura.
   ============================================================ */
window.MotorSim = (function () {
  "use strict";
  function rng(seed) {
    var a = seed >>> 0, f = function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.lee = function () { return a; }; f.pon = function (x) { a = x; }; return f;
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
    if (P.estira > 0 && P.perfil) {      /* si se abre antes, la misma gente se reparte en la jornada más larga */
      var e = P.estira, k = fin / (fin - e); seg = seg.map(function (s) { return [Math.max(0, (s[0] - e) * k), (s[1] - e) * k, s[2] / k]; }).filter(function (s) { return s[1] - s[0] > 1e-6; });
    }
    return seg.map(function (s) { return [s[0], s[1], s[2] * P.dia / tot]; });
  }
  function integra(L, a, b) { var x = 0; L.forEach(function (s) { var i = Math.max(a, s[0]), j = Math.min(b, s[1]); if (j > i) x += (j - i) * s[2]; }); return x; }
  function ritmoEn(L, t) { var x = 0; L.forEach(function (s) { if (t >= s[0] && t < s[1]) x += s[2]; }); return x; }

  /* P = { c, s, v, dia, jornada, pausa, pausaIni, apertura, fila0, perfil[11], promesa,
           paciencia (minutos que aguanta alguien antes de irse; 0 = nadie se va),
           prio (parte de los afiliados con atención prioritaria, de 0 a 1) } */
  function Oficina(P0, seed) {
    var P = Object.assign({ promesa: 15, apertura: 480 }, P0), RA, RS, RX, RM, idos, lentoH, lentoF, apoyo, t, cola, srv, seq, ev, L, T, corte, resto, desdeR, sig, fallaHasta,
        llamados, okC, sumaC, maxC, atendidos, colaMax, llegaron, manuales, ocupado, HIS, porHora, lista, nAuto;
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
    function dur(p) { return p.dm || Math.max(0.2, P.s * (1 + (2 * p.u - 1) * P.v)) * (t < lentoH ? lentoF : 1); }
    function meta() { var n = P.c; apoyo.forEach(function (a) { if (t < a.h) n += a.n; }); return n; }
    function nuevo(a, man, dm, pr) { seq++; llegaron++; var p = { id: seq, a: a, u: man ? RM() : RS(), turno: seq }, x = man ? RM() : RX(), y = man ? RM() : RX(); p.pac = .7 + .6 * y; if (dm) p.dm = dm; if (pr === undefined ? x < (P.prio || 0) : pr) { p.prio = true; for (var i = 0; i < cola.length && cola[i].prio; i++); cola.splice(i, 0, p); } else cola.push(p); if (man) p.man = true; else p.n = ++nAuto; if (lista) lista.push(p); ev.push({ t: "llega", p: p }); return p; }
    function ajusta() {
      var act = srv.filter(function (q) { return !q.retiro; }).length, i, C = meta();
      for (i = 0; act < C; i++) { if (i < srv.length) { if (srv[i].retiro) { srv[i].retiro = false; act++; } } else { srv.push({ p: null, hasta: 0, fuera: 0, retiro: false }); act++; } }
      for (i = srv.length - 1; act > C && i >= 0; i--) if (!srv[i].retiro) { srv[i].retiro = true; act--; }
      while (srv.length && srv[srv.length - 1].retiro && !srv[srv.length - 1].p) srv.pop();
    }
    function llama() {
      if (t < fallaHasta || enPausa(t)) return;
      for (var i = 0; i < srv.length && cola.length; i++) {
        var q = srv[i]; if (q.p || q.retiro || t < q.fuera) continue;
        var p = cola.shift(), w = t - p.a; llamados++; sumaC += w; if (w > maxC) maxC = w; if (w <= P.promesa + 1e-9) okC++;
        p.w = w; p.k = i; p.ini = t; q.p = p; q.hasta = t + dur(p);
        var h = Math.floor((p.a + P.apertura) / 60); (porHora[h] || (porHora[h] = [0, 0])); porHora[h][0]++; porHora[h][1] += w;
        ev.push({ t: "llama", p: p, k: i, a: t, h: q.hasta });
      }
    }
    /* quien se cansa de esperar se va sin ser atendido. Si el límite se pone con la oficina en marcha, los que
       ya lo pasaron no salen todos en el mismo instante: se van yendo en los minutos siguientes (min) */
    function sale0(p) { return Math.max(p.a + P.paciencia * p.pac, p.min || 0); }
    function cansados() { if (!(P.paciencia > 0)) return; for (var i = cola.length - 1; i >= 0; i--) { var p = cola[i], w = t - p.a; if (t >= sale0(p) - 1e-9) { cola.splice(i, 1); idos++; sumaC += w; if (w > maxC) maxC = w; p.w = w; p.ido = true; ev.push({ t: "ido", p: p }); } } }
    function anota() { var u = HIS[HIS.length - 1]; if (u && t - u[0] < 2) return; HIS.push([t, cola.length, cola.length ? t - cola[0].a : 0, atendidos]); }
    var api = {
      P: P,
      reset: function () {
        RA = rng(seed || 7); RS = rng((seed || 7) * 31 + 5); RX = rng((seed || 7) * 17 + 3); RM = rng((seed || 7) * 13 + 9); idos = 0; lentoH = lentoF = 0; apoyo = []; t = 0; cola = []; srv = []; seq = 0; ev = []; fallaHasta = 0; HIS = []; porHora = {};
        nAuto = 0; llamados = okC = sumaC = maxC = atendidos = colaMax = llegaron = manuales = ocupado = 0; armaRitmo(); ajusta();
        for (var i = 0; i < (P.fila0 || 0); i++) nuevo(0);
        proxima(true); llama(); colaMax = cola.length; anota();
      },
      registrar: function () { lista = []; api.reset(); return lista; },
      set: function (k, v) {
        if (k === "perfil" || k === "dia" || k === "jornada" || k === "pausa" || k === "pausaIni" || k === "apertura" || k === "estira") {
          resto = Math.max(1e-6, resto - integra(L, desdeR, t)); P[k] = v; armaRitmo(); proxima(false); llama();
        } else { P[k] = v; if (k === "paciencia") cola.forEach(function (p) { p.min = t > 0 ? t + (p.pac - .7) / .6 * 12 : 0; }); if (k === "c") { ajusta(); llama(); } if (k === "fila0" && t === 0) api.reset(); }
      },
      /* k llegan a la vez, np de ellos con atención prioritaria (si no se dice, la parte que tiene la oficina) */
      llegan: function (k, dm, np) { if (np === undefined) np = Math.round(k * (P.prio || 0)); for (var i = 0; i < k; i++) nuevo(t, true, dm, i < np); manuales += k; llama(); colaMax = Math.max(colaMax, cola.length); },
      /* foto(): copia del momento actual, para probar un «¿y si…?» sin tocar el día en curso */
      foto: function () { return structuredClone({ P: P, a: RA.lee(), b: RS.lee(), x: RX.lee(), m: RM.lee(), e: { idos: idos, lentoH: lentoH, lentoF: lentoF, apoyo: apoyo, t: t, cola: cola, srv: srv, seq: seq, resto: resto, desdeR: desdeR, sig: sig, fallaHasta: fallaHasta, llamados: llamados, okC: okC, sumaC: sumaC, maxC: maxC, atendidos: atendidos, colaMax: colaMax, llegaron: llegaron, manuales: manuales, ocupado: ocupado, porHora: porHora, HIS: HIS, nAuto: nAuto } }); },
      revela: function (f) { f = structuredClone(f); Object.assign(P, f.P); RA.pon(f.a); RS.pon(f.b); RX.pon(f.x); RM.pon(f.m); armaRitmo(); var e = f.e; idos = e.idos; lentoH = e.lentoH; lentoF = e.lentoF; apoyo = e.apoyo; t = e.t; cola = e.cola; srv = e.srv; seq = e.seq; resto = e.resto; desdeR = e.desdeR; sig = e.sig; fallaHasta = e.fallaHasta; llamados = e.llamados; okC = e.okC; sumaC = e.sumaC; maxC = e.maxC; atendidos = e.atendidos; colaMax = e.colaMax; llegaron = e.llegaron; manuales = e.manuales; ocupado = e.ocupado; porHora = e.porHora; HIS = e.HIS; nAuto = e.nAuto; ev = []; return api; },
      lento: function (pc, m) { lentoH = t + m; lentoF = 1 + pc / 100; },
      refuerza: function (n, m) { apoyo.push({ n: n, h: t + m }); ajusta(); llama(); },
      falla: function (m) { fallaHasta = Math.max(fallaHasta, t) + m; srv.forEach(function (q) { if (q.p) q.hasta += m; }); ev.push({ t: "falla" }); },
      /* termina antes de tiempo algo que estaba pasando; r: minutos que le faltaban; h: a qué hora terminaba */
      acaba: function (que, r, h) {
        if (que === "falla") { r = Math.min(r, Math.max(0, fallaHasta - t)); fallaHasta -= r; srv.forEach(function (q) { if (q.p) q.hasta = Math.max(t, q.hasta - r); }); }
        else if (que === "lento") lentoH = Math.min(lentoH, t);
        else if (que === "ausente") srv.forEach(function (q) { if (q.fuera > t && Math.abs(q.fuera - h) < 1e-3) q.fuera = t; });
        else if (que === "apoyo") { apoyo = apoyo.filter(function (a) { return Math.abs(a.h - h) > 1e-3; }); ajusta(); }
        llama();
      },
      sale: function (m, n) { var k = 0; n = n || 1; for (var i = srv.length - 1; i >= 0 && k < n; i--) { var q = srv[i]; if (!q.retiro && t >= q.fuera) { q.fuera = t + m; ev.push({ t: "sale", k: i }); k++; } } return k; },
      avanzar: function (dt) {
        var fin = t + dt, g = 0;
        while (g++ < 400000) {
          var tf = Infinity, kf = -1, tv = Infinity, oc = 0, i, q;
          for (i = 0; i < srv.length; i++) { q = srv[i]; if (q.p) { oc++; if (q.hasta < tf) { tf = q.hasta; kf = i; } } else if (q.fuera > t && q.fuera < tv) tv = q.fuera; }
          if (fallaHasta > t) tv = Math.min(tv, fallaHasta); for (i = 0; i < apoyo.length; i++) if (apoyo[i].h > t) tv = Math.min(tv, apoyo[i].h);
          if (P.paciencia > 0) for (i = 0; i < cola.length; i++) tv = Math.min(tv, Math.max(t, sale0(cola[i])));
          if (T.length > 1 && t < T[1][0]) tv = Math.min(tv, T[1][0]);
          var te = Math.min(sig, tf, tv); if (te > fin) { ocupado += oc * (fin - t); break; }
          ocupado += oc * (te - t); t = te;
          if (te === sig) { nuevo(t); proxima(true); }
          else if (te === tf) { q = srv[kf]; atendidos++; ev.push({ t: "fin", p: q.p, k: kf }); q.p.sale = t; q.p = null; if (q.retiro) ajusta(); }
          if (apoyo.length && apoyo.some(function (a) { return a.h <= t; })) { apoyo = apoyo.filter(function (a) { return a.h > t; }); ajusta(); }
          cansados(); llama(); if (cola.length > colaMax) colaMax = cola.length; anota();
          if (sig === Infinity && !cola.length && t >= cierre() && !srv.some(function (z) { return z.p; })) { fin = t; break; }
        }
        if (sig === Infinity && !cola.length && !srv.some(function (z) { return z.p; }) && fin > cierre()) fin = Math.max(t, cierre());
        t = Math.max(t, fin); anota(); var e = ev; ev = []; return e;
      },
      /* quiénes vienen en camino: [número, minuto en que llegan, si tiene atención prioritaria], sin tocar el sorteo del día */
      previstas: function (h, tope) { var o = [], x = sig, k = nAuto, g = RA.lee(), gx = RX.lee(); while (x <= t + h && o.length < (tope || 60)) { var pr = RX() < (P.prio || 0); RX(); o.push([++k, x, pr]); x = invierte(x, expo(RA)); } RA.pon(g); RX.pon(gx); return o; },
      terminado: function () { return t >= cierre() - 1e-9 && !cola.length && !srv.some(function (q) { return q.p; }); },
      estado: function () { return { t: t, P: P, cola: cola, srv: srv, cierre: cierre(), cerrado: t >= cierre(), pausa: enPausa(t), reabre: T.length > 1 ? T[1][0] : 0, falla: Math.max(0, fallaHasta - t), lento: Math.max(0, lentoH - t), apoyo: apoyo.reduce(function (a, x) { return a + (x.h > t ? x.n : 0); }, 0) }; },
      historia: function () { return HIS; }, porHora: function () { return porHora; }, tramos: function () { return T; }, ritmo: function () { return L; },
      siLlegaAhora: function () {
        var li = srv.filter(function (q) { return !q.retiro; }).map(function (q) { return Math.max(q.p ? q.hasta - t : 0, q.fuera - t, fallaHasta - t, enPausa(t) ? T[1][0] - t : 0, 0); });
        if (!li.length) return Infinity; li.sort(function (a, b) { return a - b; });
        for (var i = 0; i < cola.length; i++) { var x = li.shift() + P.s, j = 0; while (j < li.length && li[j] < x) j++; li.splice(j, 0, x); }
        return li[0];
      },
      kpi: function () {
        var s = 0, m = 0, tarde = 0; cola.forEach(function (p) { var w = t - p.a; s += w; if (w > m) m = w; if (w > P.promesa) tarde++; });
        var n = llamados + cola.length + idos;
        return { t: t, esperando: cola.length, enAtencion: srv.filter(function (q) { return q.p; }).length, atendidos: atendidos, llegaron: llegaron, manuales: manuales, idos: idos,
          esperaProm: n ? (sumaC + s) / n : 0, esperaMax: Math.max(maxC, m), ok: llamados + tarde + idos ? okC / (llamados + tarde + idos) : null, colaMax: colaMax,
          ocupacion: t > 0 && P.c > 0 ? Math.min(1, ocupado / (t * P.c)) : 0, cerrado: t >= cierre(), terminado: api.terminado() };
      }
    };
    api.reset(); return api;
  }

  /* K jornadas completas sin animación */
  function jornadas(P, K, curva) {
    var r = { espera: 0, ok: 0, pico: 0, max: 0, fin: 0, atendidos: 0, idos: 0 }, esp = [], cur = [], ph = {}, n = 0;
    for (var k = 0; k < K; k++) {
      var o = Oficina(P, 1000 + k * 7919); o.avanzar(P.jornada * 60 + (P.pausa || 0) * 60 + 2880); var x = o.kpi();
      esp.push(x.esperaProm); r.espera += x.esperaProm / K; r.pico += x.colaMax / K; r.max += x.esperaMax / K; r.atendidos += x.atendidos / K; r.idos += x.idos / K; r.fin += o.estado().t / K; if (x.ok !== null) { r.ok += x.ok; n++; }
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
  /* nivel de servicio, según la ficha técnica del indicador: mínimo 70 %, satisfactorio 80 %, sobresaliente 90 %.
     Se cumple desde el mínimo, que es la misma marca de los tableros */
  var NIVEL = { min: .7, sat: .8, sob: .9 };
  function cumple(r, P) { return r.espera <= P.promesa && r.ok >= NIVEL.min; }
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

  return { NIVEL: NIVEL, Oficina: Oficina, jornadas: jornadas, calibrar: calibrar, asesores: asesores, soporta: soporta, cumple: cumple, ritmo: ritmo, integra: integra, horaPico: horaPico, abierto: abierto, rng: rng };
})();
