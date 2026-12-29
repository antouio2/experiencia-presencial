/* ============================================================
   MUNDO · datos
   Lee el archivo central una sola vez y le pide las cifras a las
   mismas cuentas de cada tablero. Aquí no hay datos guardados.
   ============================================================ */
(function () {
  "use strict";
  var T = window.TableroDEP, C = {};
  /* cada tablero entrega su configuración sin pintarse */
  T.montar = function (cfg) {
    var b = C[cfg.clave] = { cfg: cfg, rows: null };
    b.ctx = { filtro: {}, datos: function () { return b.rows || []; }, base: function () { return b.rows || []; }, vista: function () { return ""; } };
    return b.ctx;
  };
  function hojas() {
    var l = [];
    Object.keys(C).forEach(function (k) { (C[k].cfg.hojas || []).forEach(function (h) { var x = Object.assign({}, h); x.id = k + "|" + h.id; x.requerida = false; l.push(x); }); });
    return l;
  }
  function repartir(tablas) {
    Object.keys(C).forEach(function (k) {
      var b = C[k], t = {}, falta = false;
      b.cfg.hojas.forEach(function (h) { var x = tablas[k + "|" + h.id]; if (x) t[h.id] = x; else if (h.requerida) falta = true; });
      b.crudo = t; b.rows = null;
      try {
        if (b.cfg.base && (falta || !b.cfg.base.vigente(t))) { t = b.cfg.base.tablas; falta = false; }
        if (!falta) { b.rows = b.cfg.mapear(t); Object.assign(b.ctx.filtro, b.cfg.defecto ? b.cfg.defecto(b.rows) : {}); }
      } catch (e) { b.rows = null; if (window.console) console.warn(k, e); }
    });
  }
  function norm(s) { return T.norm(s); }

  function armar(fecha) {
    var o = { fecha: fecha };
    /* ---- municipios y afiliados ---- */
    var b = C.portafolio;
    if (b && b.rows) {
      var crudo = b.crudo.portafolio || [], kk = {}, por = {};
      if (crudo[0]) Object.keys(crudo[0]).forEach(function (k) { kk[norm(k)] = k; });
      crudo.forEach(function (r) { var la = T.num(r[kk["LATITUD"]]), lo = T.num(r[kk["LONGITUD"]]); if (la || lo) por[norm(r[kk["MUNICIPIO"]]) + "|" + norm(r[kk["DEPARTAMENTO NEPS"]])] = [la, lo]; });
      o.muni = b.rows.map(function (d) { var q = por[norm(d.muni) + "|" + norm(d.depto)]; return { m: d.muni, d: d.depto, dm: d.depMapa, dt: T.depBonito(d.depto) || d.depto, a: d.afiliados || 0, hay: d.hay, mod: d.modelo, p: q || null }; });
      o.afi = o.muni.reduce(function (s, d) { return s + d.a; }, 0);
      o.sinA = o.muni.reduce(function (s, d) { return s + (d.hay ? 0 : d.a); }, 0);
      o.con = o.muni.filter(function (d) { return d.hay; }).length; o.sinM = o.muni.length - o.con;
    }
    /* ---- oficinas, mes a mes ---- */
    b = C.capacidad;
    if (b && b.rows) {
      var ms = CAP_DEP.mesesDe(b.rows), of = {}, orden = [];
      b.rows.forEach(function (d) {
        var k = d.id || norm(d.oficina + "|" + d.muni), x = of[k];   /* misma llave que usa el tablero para contar oficinas */
        if (!x) { x = of[k] = { n: d.oficina, reg: d.regional, muni: d.muni, dt: d.deptoTxt, tipo: d.tipo, v: {}, tot: 0 }; orden.push(x); }
        var y = x.v[d.mesN]; if (y) { y.vis += d.visitas; } else x.v[d.mesN] = { vis: d.visitas, uso: d.uso, cap: d.capMes, med: d.evaluada ? d.med : "", medTxt: d.medTxt, esp: d.espera, niv: d.nivel };
        x.tot += d.visitas; x.tipo = d.tipo || x.tipo;
      });
      o.of = orden; o.meses = ms; o.capRows = b.rows;
      o.capMes = {}; ms.forEach(function (m) { o.capMes[m] = CAP_DEP.calc(b.rows.filter(function (d) { return d.mesN === m; })); });
      o.capTot = CAP_DEP.calc(b.rows);
      var rg = {}; b.rows.forEach(function (d) { (rg[d.regional] = rg[d.regional] || []).push(d); }); o.regs = Object.keys(rg).sort();
      o.carrera = { nivel: {}, libre: {} };
      o.regs.forEach(function (r) {
        o.carrera.nivel[r] = [0]; o.carrera.libre[r] = [0];
        ms.forEach(function (m) { var c = CAP_DEP.calc(rg[r].filter(function (d) { return d.mesN <= m; })); o.carrera.nivel[r].push(c.nivel); o.carrera.libre[r].push(c.ev ? 1 - c.sob / c.ev : 0); });
      });
    }
    /* ---- requerimientos del año más reciente, uno por uno ---- */
    b = C.requerimientos;
    if (b && b.rows) {
      var an = b.ctx.filtro.anio || b.rows.reduce(function (s, d) { return d.anio > s ? d.anio : s; }, ""), f = b.rows.filter(function (d) { return String(d.anio) === String(an); });
      o.req = f.map(function (d) { return { q: !d.cerrado ? 2 : d.opDep ? 0 : d.inopDep ? 1 : 3, tarde: d.llegada === "VENCIDO" }; }); o.reqAnio = an; o.reqC = REQ_DEP.calc(f);
      o.reqMes = {}; f.forEach(function (d) { o.reqMes[d.mesN] = (o.reqMes[d.mesN] || 0) + 1; });
    }
    /* ---- planes de mejora ---- */
    b = C.mejora;
    if (b && b.rows) { o.pm = PM_DEP.calc(b.rows); o.planes = PM_DEP.planesOrden(b.rows).map(function (p) { return { n: p.oficina, an: p.anio, dt: p.depto, reg: p.pl.regional, tot: p.tot, cer: p.cer, e: p.pl.estado, venc: p.pl.venc }; }); }
    /* ---- proyectos ---- */
    b = C.proyectos;
    if (b && b.rows) { o.fases = PRY_DEP.fases().map(function (x) { return x.corta; }); o.pry = b.rows.map(function (d) { return { n: d.muni, dt: d.deptoTxt, reg: d.regional, av: d.avPct / 100, f: d.fases, op: d.opera, h: d.hitoTxt || "" }; }); }
    /* ---- quejas ---- */
    b = C.quejas;
    if (b && b.rows) { o.quejaMes = {}; o.quejaTot = 0; b.rows.forEach(function (d) { if (!d.felicita) { o.quejaMes[d.mes] = (o.quejaMes[d.mes] || 0) + 1; o.quejaTot++; } }); }
    return o;
  }

  var FD = window.DatosDEP, listo = null;
  window.MUNDO_DATOS = {
    iniciar: function (fn) { listo = fn; return FD.iniciar({ clave: "mundo", hojas: hojas(), alCargar: function (t, meta) { repartir(t); listo(armar(meta.fecha)); }, alPedirHojas: function () {} }); },
    pedir: function () { return FD.cargarCompleto(); }, actualizar: function () { return FD.actualizar(); }
  };
})();
