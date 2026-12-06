/* ============================================================
   TABLERO DE CAPACIDAD OPERATIVA
   Dirección de Experiencia Presencial · Nueva EPS

   Lee dos tablas del archivo completo:
   - "Tabla capacidad operativa": una fila por sede y mes.
   - "Tabla novedades": una fila por incidente (opcional).

   Cómo se calcula:
   Nivel de servicio   = promedio de "Promedio de 15 Minutos",
                         ponderado por las visitas de cada sede.
   Espera promedio     = promedio de "Promedio de Espera en Sala",
                         ponderado por visitas.
   Uso de capacidad    = visitas / capacidad del mes.
   Nivel de capacidad  = viene de la base ("Medicion"): hasta 100%
                         de uso es óptima, de 100% a 110% crítica y
                         más de 110% muy crítica (sede sobre-ejecutada).
                         Solo se miden OAA, PAF, PAA-R y POD.
   Sedes con sobrecarga = capacidad crítica + muy crítica, sobre
                         las sedes evaluadas (las "No resolutivo"
                         no se miden).
   Disponibilidad      = parte del mes en que la sede pudo operar
                         (las novedades diarias la reducen).
   Asesores conectados = "Asesores_en_OAA" (los que se conectan al
                         sistema de gestión de filas) frente a los
                         contratados ("Asesores_Planta").
   Visitas por población = visitas / afiliados de la regional (o
                         departamento), tomados de la tabla de
                         portafolio. Es el índice del informe mensual.

   PARA MANTENER: el bloque CONFIG es lo único que suele
   cambiar. Si en el Excel renombran una columna, se agrega el
   nombre nuevo a la lista de esa fila.
   ============================================================ */
(function () {
  "use strict";
  var T = window.TableroDEP;
  var $ = T.$, esc = T.esc, mil = T.mil, norm = T.norm, pct = T.pct, pctTxt = T.pctTxt, titulo = T.titulo;

  /* ========================= CONFIG ========================= */
  var HOJAS = [
    { id: "capacidad", etiqueta: "Capacidad operativa", requerida: true,
      nombres: ["Tabla capacidad operativa", "Acum_2026"],
      columnas: ["NombreOficina", "Total Visitas Efectivas", "Medicion", "Capacidad_Mes"] },
    { id: "novedades", etiqueta: "Novedades", requerida: false,
      nombres: ["Tabla novedades", "Novedades"],
      columnas: ["NombreOficina", "Novedad", "Estado"] },
    { id: "portafolio", etiqueta: "Portafolio (afiliados por municipio)", requerida: false,
      nombres: ["Tabla Portafolio", "Base Portafolio Actual"],
      columnas: ["TOTAL POBLACION ACTIVA", "REGIONAL_NEPS"] }
  ];

  var COLS = {
    anio: ["Año", "AÑO"], mes: ["Mes"], dane: ["Dane"], regional: ["Regional"], zonal: ["Zonal"],
    depto: ["Departamento"], muni: ["Municipio"], oficina: ["NombreOficina"],
    disp: ["Disponibilidad Operativa"], nivel: ["Promedio de 15 Minutos"], espera: ["Promedio de Espera en Sala"],
    visitas: ["Total Visitas Efectivas"], asesOAA: ["Asesores_en_OAA"], asesPlanta: ["Asesores_Planta"],
    capMes: ["Capacidad_Mes"], uso: ["%Capacidad_Uso"], promDia: ["Promedio Dia"], promAsesor: ["Promedio_Asesor"],
    medicion: ["Medicion"], estado: ["Estado"], tipo: ["Tipo"]
  };
  var COLS_NOV = {
    anio: ["Año"], mes: ["Mes"], fecha: ["Fecha"], oficina: ["NombreOficina"], dane: ["Dane"], regional: ["Regional"],
    depto: ["Departamento"], muni: ["Municipio"], coord: ["Coordinador"], novedad: ["Novedad"],
    desc: ["Descripción Novedad", "Descripcion Novedad"], obs: ["Observaciones"], estado: ["Estado"],
    fCierre: ["Fecha_Cierre_Caso"], homo: ["Homo_Nov"], dias: ["Dias"]
  };

  var META_SERVICIO = 70;                       /* nivel de servicio: meta mayor o igual a 70% */
  var R_SERVICIO = { a: META_SERVICIO, b: META_SERVICIO };

  /* niveles de capacidad (columna Medicion) */
  var NIVELES = [
    { k: "opt", busca: "OPTIMA", l: "Capacidad óptima", c: "#2E8B57" },
    { k: "cri", busca: "CRITICA", l: "Capacidad crítica", c: "#E0A030" },
    { k: "muy", busca: "MUY CRITICA", l: "Capacidad muy crítica", c: "#C0392B" },
    { k: "nr", busca: "NO RESOLUTIVO", l: "No resolutivo", c: "#B9C4D4" }
  ];
  /* regionales escritas de varias formas → un solo nombre */
  var REGIONALES = { CENTRO: "Centro", CENTROORIENTE: "Centro Oriente", CENTROOCCIDENTE: "Centro Occidente", NORTE: "Norte",
    NOROCCIDENTE: "Noroccidente", NORORIENTE: "Nororiente", SUROCCIDENTE: "Suroccidente", SURORIENTE: "Suroriente" };
  var TIPOS = { OAA: "Oficina de atención (OAA)", PAF: "Punto funcional (PAF)", PAA: "Punto de atención (PAA)",
    "PAA-R": "Punto resolutivo (PAA-R)", POD: "Orientación (POD)", SD: "Sin dato" };
  var COLOR_TIPO = { OAA: "#3B4C9E", PAF: "#2E8B8B", PAA: "#6B8E23", "PAA-R": "#C77D2E", POD: "#B04A6E", SD: "#B9C4D4" };

  /* ========================= LECTURA ========================= */
  function indice(filas, cols) {
    var idx = {};
    Object.keys(filas[0] || {}).forEach(function (k) { if (!/\(\d+\)$/.test(k)) idx[norm(k)] = k; });
    var m = {};
    Object.keys(cols).forEach(function (c) {
      for (var i = 0; i < cols[c].length; i++) { var k = idx[norm(cols[c][i])]; if (k) { m[c] = k; return; } }
    });
    return m;
  }
  function regional(s) {
    if (/^\s*\d*\s*$/.test(String(s == null ? "" : s))) return "Sin regional";   /* códigos sueltos */
    var k = norm(s).replace(/^REGIONAL /, "").replace(/ /g, "");
    return REGIONALES[k] || titulo(String(s || "").replace(/^\s*regional\s+/i, "")) || "Sin regional";
  }
  function numo(v) { if (v === "" || v == null) return null; var n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : null; }
  /* espera: "00:28:39", o fracción de día si viene como hora de Excel */
  function segundos(v) {
    if (v === "" || v == null) return null;
    var s = String(v).trim(), m = s.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
    if (m) return (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0));
    var n = parseFloat(s);
    if (!isFinite(n)) return null;
    return n < 1 ? Math.round(n * 86400) : null;
  }
  function mmss(seg) {
    if (seg == null || !isFinite(seg)) return "—";
    var h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), s = Math.round(seg % 60);
    return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(s).padStart(2, "0");
  }
  function minTxt(seg) { return seg == null ? "—" : Math.round(seg / 60) + " min"; }
  function mesNum(v) {
    var n = parseInt(v, 10); if (n >= 1 && n <= 12) return n;
    var k = norm(v).slice(0, 3);
    var i = T.MESES.map(function (x) { return norm(x); }).indexOf(k);
    return i >= 0 ? i + 1 : 0;
  }

  var NOV = [], TIPO_DE = {}, AFI = { reg: {}, dep: {}, total: 0 };
  function mapear(tablas) {
    var filas = tablas.capacidad || [];
    if (!filas.length) throw new Error("La hoja de capacidad está vacía.");
    var m = indice(filas, COLS);
    var out = filas.map(function (f) {
      var o = {};
      Object.keys(m).forEach(function (c) { o[c] = f[m[c]]; });
      o.mesN = mesNum(o.mes); o.mes = o.mesN ? String(o.mesN) : "";
      o.anio = String(parseInt(o.anio, 10) || "");
      o.oficina = titulo(T.sinMarca(o.oficina));
      o.regional = regional(o.regional);
      o.zonal = titulo(String(o.zonal || "").replace(/^\s*zonal\s+/i, ""));
      o.deptoTxt = T.depBonito(o.depto); o.depMapa = T.depMapa(o.depto);
      o.muni = titulo(o.muni);
      o.tipo = T.limpio(o.tipo).toUpperCase() || "SD";
      ["disp", "nivel", "visitas", "asesOAA", "asesPlanta", "capMes", "uso", "promDia", "promAsesor"].forEach(function (c) { o[c] = numo(o[c]); });
      o.visitas = o.visitas || 0;
      o.dif = o.asesOAA != null && o.asesPlanta != null ? o.asesOAA - o.asesPlanta : null;   /* conectados − contratados */
      o.espera = segundos(o.espera);
      var md = norm(o.medicion);
      var nv = NIVELES.filter(function (x) { return md.indexOf(x.busca) >= 0; });
      nv = nv.length > 1 ? nv.filter(function (x) { return x.k === "muy"; })[0] : nv[0];
      o.med = nv ? nv.k : ""; o.medTxt = nv ? nv.l : "Sin medición";
      o.evaluada = o.med === "opt" || o.med === "cri" || o.med === "muy";
      o.sobre = o.med === "cri" || o.med === "muy";
      var e = norm(o.estado);
      o.operando = /OPERANDO/.test(e);
      o.estadoTxt = o.operando ? "Operando" : (/PROYECTO/.test(e) ? "Proyecto en ejecución" : "Sin dato");
      return o;
    }).filter(function (o) { return o.mesN && o.oficina; });

    TIPO_DE = {};
    out.forEach(function (o) { TIPO_DE[norm(o.oficina)] = o.tipo; });

    /* afiliados por regional y departamento, desde la tabla de portafolio */
    AFI = { reg: {}, dep: {}, total: 0 };
    var pf = tablas.portafolio;
    if (pf && pf.length) {
      var mp = indice(pf, { afi: ["TOTAL POBLACION ACTIVA"], reg: ["REGIONAL_NEPS"], dep: ["DEPARTAMENTO_NEPS", "DEPARTAMENTO POBLACION"] });
      pf.forEach(function (f) {
        var a = numo(f[mp.afi]) || 0; if (!a) return;
        var r = regional(f[mp.reg]), d = T.depBonito(f[mp.dep]);
        AFI.reg[r] = (AFI.reg[r] || 0) + a; AFI.dep[d] = (AFI.dep[d] || 0) + a; AFI.total += a;
      });
    }

    NOV = [];
    var nf = tablas.novedades;
    if (nf && nf.length) {
      var mn = indice(nf, COLS_NOV);
      NOV = nf.map(function (f) {
        var o = {};
        Object.keys(mn).forEach(function (c) { o[c] = f[mn[c]]; });
        o.fecha = T.fecha(o.fecha); o.fCierre = T.fecha(o.fCierre);
        o.mesN = mesNum(o.mes) || (o.fecha ? o.fecha.getMonth() + 1 : 0); o.mes = o.mesN ? String(o.mesN) : "";
        o.oficina = titulo(T.sinMarca(o.oficina));
        o.regional = regional(o.regional);
        o.deptoTxt = T.depBonito(o.depto);
        o.muni = titulo(o.muni);
        o.tipo = TIPO_DE[norm(o.oficina)] || "SD";
        o.novedad = titulo(String(o.novedad || "").replace(/_/g, " ")) || "Sin clasificar";
        o.desc = T.sinMarca(o.desc) || "Sin descripción";
        o.obs = T.sinMarca(o.obs);
        o.cerrada = norm(o.estado) === "CERRADO";
        o.homo = /TECNIC/.test(norm(o.homo)) ? "Técnico" : (/ADMIN/.test(norm(o.homo)) ? "Administrativo" : "Sin clasificar");
        o.dias = numo(o.dias);
        return o;
      }).filter(function (o) { return o.mesN && o.oficina; });
    }
    return out;
  }

  /* ========================= CÁLCULOS ========================= */
  function pond(f, campo) {
    var s = 0, w = 0;
    f.forEach(function (d) { if (d[campo] != null && d.visitas > 0) { s += d[campo] * d.visitas; w += d.visitas; } });
    return w ? s / w : null;
  }
  function calc(f) {
    var vis = 0, cap = 0, dia = 0, ases = 0, op = 0, ev = 0, sob = 0, muy = 0, munis = {}, dispS = 0, dispN = 0;
    f.forEach(function (d) {
      vis += d.visitas; if (d.capMes) cap += d.capMes; if (d.promDia) dia += d.promDia; if (d.asesPlanta) ases += d.asesPlanta;
      if (d.operando) op++; if (d.evaluada) { ev++; if (d.sobre) sob++; if (d.med === "muy") muy++; }
      if (d.muni) munis[d.muni + "|" + d.deptoTxt] = 1;
      if (d.disp != null) { dispS += d.disp; dispN++; }
    });
    return { vis: vis, cap: cap, dia: dia, ases: ases, op: op, ev: ev, sob: sob, muy: muy, sedes: f.length,
      munis: Object.keys(munis).length, nivel: pond(f, "nivel"), espera: pond(f, "espera"),
      disp: dispN ? dispS / dispN : null, uso: cap ? vis / cap : null };
  }
  function mesSel(ctx) {
    var m = +ctx.filtro.mes; if (m) return m;
    var mx = 0; ctx.datos().forEach(function (d) { if (d.mesN > mx) mx = d.mesN; }); return mx;
  }
  function variacion(a, b) { return b ? (a - b) / b * 100 : null; }
  function cvTxt(v, inverso) {
    if (v == null || !isFinite(v)) return "";
    var bueno = inverso ? v < 0 : v > 0;
    return '<b style="color:' + (Math.abs(v) < 0.5 ? "#7E8CA0" : (bueno ? "#2E8B57" : "#C0392B")) + '">' + (v > 0 ? "+" : "") + Math.round(v) + "%</b> frente al mes anterior";
  }
  function grupos(f, campo) {
    var m = {};
    f.forEach(function (d) { var k = d[campo] || "Sin dato"; (m[k] = m[k] || []).push(d); });
    return Object.keys(m).map(function (k) { return { k: k, f: m[k] }; });
  }
  function porVisitas(a, b) { return b.f.reduce(function (s, d) { return s + d.visitas; }, 0) - a.f.reduce(function (s, d) { return s + d.visitas; }, 0); }
  function mesesDe(f) { var m = {}; f.forEach(function (d) { m[d.mesN] = 1; }); return Object.keys(m).map(Number).sort(function (a, b) { return a - b; }); }
  function novFiltradas(ctx, sinMes) {
    var F = ctx.filtro;
    return NOV.filter(function (d) {
      if (!sinMes && F.mes && d.mes !== F.mes) return false;
      if (F.regional && d.regional !== F.regional) return false;
      if (F.deptoTxt && d.deptoTxt !== F.deptoTxt) return false;
      if (F.tipo && d.tipo !== F.tipo) return false;
      return true;
    });
  }
  /* el mes anterior con los mismos filtros (menos el mes) */
  function anterior(ctx) {
    var m = mesSel(ctx);
    return ctx.base(["mes"]).filter(function (d) { return d.mesN === m - 1; });
  }

  /* ===================== 1. ¿CÓMO VAMOS? ===================== */
  var VER1 = "vis";
  function tab1(f, ctx) {
    var c = calc(f), m = mesSel(ctx), a = calc(anterior(ctx));
    var acum = ctx.base(["mes"]).filter(function (d) { return d.mesN <= m; }).reduce(function (s, d) { return s + d.visitas; }, 0);
    var nM = mesesDe(ctx.base(["mes"]).filter(function (d) { return d.mesN <= m; })).length || 1;
    T.kpis($("k1"), [
      { n: mil(c.vis), t: "Visitas de " + (T.MESES_L[m - 1] || "el mes").toLowerCase(), d: cvTxt(variacion(c.vis, a.vis)), ico: "gente" },
      { n: mil(acum), t: "Visitas acumuladas", d: "enero a " + (T.MESES_L[m - 1] || "").toLowerCase() + " · " + mil(acum / nM) + " por mes", c: "c" },
      { n: mil(c.dia), t: "Visitas por día", d: cvTxt(variacion(c.dia, a.dia)), c: "d" },
      { n: mil(c.op), t: "Sedes operando", d: mil(c.munis) + " municipios con presencia", ico: "obra" },
      { n: mil(c.ases), t: "Asesores en planta", d: c.ases ? mil(c.vis / c.ases) + " visitas por asesor" : "", c: "c", ico: "check" }
    ]);
    var ns = c.nivel == null ? 0 : c.nivel * 100;
    T.medidor($("g1a"), ns, c.nivel == null ? "sin dato" : "<b>" + pctTxt(ns) + "</b> · meta " + META_SERVICIO + "% · " + cvTxt(variacion(c.nivel, a.nivel)),
      T.semaforo(ns, R_SERVICIO).c, META_SERVICIO);
    $("e1").innerHTML = '<div class="espera-g"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' +
      '<div><div class="espera-n">' + mmss(c.espera) + '</div><div class="espera-d">minutos en sala, en promedio</div>' +
      '<div class="espera-d">' + cvTxt(variacion(c.espera, a.espera), true) + "</div></div></div>";
    T.medidor($("g1b"), c.disp == null ? 0 : c.disp * 100, c.disp == null ? "sin dato" : "promedio de las sedes en el mes", "#3B4C9E");

    var VISTAS = [
      { k: "vis", l: "Visitas", fn: function (g) { return g.vis; } },
      { k: "niv", l: "Nivel de servicio", fn: function (g) { return g.nivel == null ? null : g.nivel * 100; }, pct: true },
      { k: "esp", l: "Espera (min)", fn: function (g) { return g.espera == null ? null : g.espera / 60; } },
      { k: "uso", l: "Uso de capacidad", fn: function (g) { return g.uso == null ? null : g.uso * 100; }, pct: true },
      { k: "sob", l: "Sedes con sobrecarga", fn: function (g) { return g.ev ? g.sob / g.ev * 100 : null; }, pct: true }
    ];
    $("c1").innerHTML = VISTAS.map(function (v) { return '<button class="chip' + (v.k === VER1 ? " on" : "") + '" data-k="' + v.k + '">' + v.l + "</button>"; }).join("");
    Array.prototype.forEach.call($("c1").querySelectorAll(".chip"), function (b) { b.onclick = function () { VER1 = b.getAttribute("data-k"); tab1(ctx.base(), ctx); }; });
    var vv = VISTAS.filter(function (v) { return v.k === VER1; })[0];
    var fm = ctx.base(["mes"]), meses = mesesDe(fm);
    var vals = meses.map(function (mm) { var r = vv.fn(calc(fm.filter(function (d) { return d.mesN === mm; }))); return r == null ? null : (vv.pct ? r : Math.round(r)); });
    T.columnas($("col1"), {
      etiquetas: meses.map(function (x) { return T.MESES[x - 1]; }), etiquetasLargas: meses.map(function (x) { return T.MESES_L[x - 1]; }),
      barras: [{ n: vv.l, v: vals, c: function (v, i) {
        if (vv.k === "niv") return T.semaforo(v, R_SERVICIO).c;
        return meses[i] === m ? "#3B4C9E" : "#A9B6E0";
      } }],
      meta: vv.k === "niv" ? { v: META_SERVICIO, t: "Meta " + META_SERVICIO + "%" } : null, pct: !!vv.pct
    });
  }

  /* ===================== 2. PRESIÓN ===================== */
  function tab2(f, ctx) {
    var c = calc(f), ev = f.filter(function (d) { return d.evaluada; });
    var a = calc(anterior(ctx));
    T.kpis($("k2"), [
      { n: mil(c.ev), t: "Sedes evaluadas", d: "resolutivas, medidas contra su capacidad", ico: "obra" },
      { n: mil(c.sob), t: "Sedes con sobrecarga", d: Math.round(pct(c.sob, c.ev)) + "% de las evaluadas", c: c.sob ? "m" : "ok", ico: "alerta" },
      { n: mil(c.muy), t: "En capacidad muy crítica", d: Math.round(pct(c.muy, c.ev)) + "% · " + cvTxt(variacion(c.muy, a.muy), true), c: "b" },
      { n: c.uso == null ? "—" : Math.round(c.uso * 100) + "<small>%</small>", t: "Uso de la capacidad", d: "visitas sobre la capacidad del mes", c: "d" }
    ]);
    var tot = {}, sob = {};
    ev.forEach(function (d) { if (!d.depMapa) return; tot[d.depMapa] = (tot[d.depMapa] || 0) + 1; if (d.sobre) sob[d.depMapa] = (sob[d.depMapa] || 0) + 1; });
    var v = {}; Object.keys(tot).forEach(function (k) { v[k] = Math.round((sob[k] || 0) / tot[k] * 100); });
    T.mapa($("m2"), v, {
      escala: ["#FDF1EF", "#F8D3CD", "#EFA79C", "#E07A6B", "#C0392B", "#8E2318"],
      fmt: function (x) { return x + "%"; },
      etiqueta: function (val, d) { return tot[d] ? (sob[d] || 0) + " de " + tot[d] + " sedes con sobrecarga<br>" + val + "%" : "sin sedes evaluadas"; },
      alClic: function (dm) { var r = null; ctx.datos().forEach(function (d) { if (d.depMapa === dm) r = d.deptoTxt; }); if (r) ctx.ponerFiltro("deptoTxt", r); }
    });
    var nv3 = NIVELES.slice(0, 3);
    T.dona($("d2"), nv3.map(function (n) { return { l: n.l.replace("Capacidad ", ""), v: ev.filter(function (d) { return d.med === n.k; }).length, c: n.c }; }), "sedes");
    T.apiladas($("a2"), grupos(ev, "regional").sort(function (x, y) { return y.f.length - x.f.length; }).map(function (g) {
      var p = {}; g.f.forEach(function (d) { p[d.med] = (p[d.med] || 0) + 1; }); return { k: g.k, p: p };
    }), nv3.map(function (n) { return { k: n.k, l: n.l.replace("Capacidad ", ""), c: n.c }; }),
      { pie: function (x, t) { return mil(t) + "<small>" + Math.round(pct((x.p.cri || 0) + (x.p.muy || 0), t)) + "% sobrecarga</small>"; } });
    var top = ev.filter(function (d) { return d.uso != null; }).sort(function (x, y) { return y.uso - x.uso; }).slice(0, 12);
    $("ab2").innerHTML = top.length ? top.map(function (d) {
      return '<div class="ab' + (d.med === "muy" ? " rojo" : "") + '"><div class="ab-h"><span class="ab-c">' + esc(d.tipo) + " · " + esc(d.regional) + "</span>" +
        '<span class="ab-d">' + Math.round(d.uso * 100) + "% de su capacidad</span></div>" +
        '<div class="ab-m">' + esc(d.oficina) + "</div>" +
        '<div class="ab-t">' + esc(d.muni + " · " + d.deptoTxt) + "</div>" +
        '<div class="ab-p">' + mil(d.visitas) + " visitas · capacidad " + mil(d.capMes || 0) + (d.asesPlanta != null ? " · " + mil(d.asesPlanta) + " asesores" : "") + "</div></div>";
    }).join("") : '<p class="sub">Sin sedes evaluadas en esta selección.</p>';
  }

  /* ===================== 3. REPARTO ===================== */
  function tab3(f, ctx) {
    var c = calc(f), tipos = grupos(f, "tipo").sort(porVisitas);
    var oaa = f.filter(function (d) { return d.tipo === "OAA"; }).reduce(function (s, d) { return s + d.visitas; }, 0);
    var regs = grupos(f, "regional").sort(porVisitas);
    var topR = regs[0];
    T.kpis($("k3"), [
      { n: Math.round(pct(oaa, c.vis)) + "<small>%</small>", t: "Visitas en oficinas OAA", d: mil(oaa) + " atenciones", ico: "obra" },
      { n: mil(f.length), t: "Sedes con registro", d: "en la selección", c: "c" },
      { n: c.ases ? mil(c.vis / c.ases) : "—", t: "Visitas por asesor", d: "asesores de planta, en el mes", c: "d" },
      { n: topR ? esc(topR.k) : "—", t: "Regional con más visitas", d: topR ? Math.round(pct(calc(topR.f).vis, c.vis)) + "% del total" : "", c: "b" },
      { n: mil(f.filter(function (d) { return d.dif != null && d.dif > 0; }).length), t: "Conectan más de lo contratado", d: mil(f.filter(function (d) { return d.dif != null && d.dif < 0; }).length) + " sedes conectan menos", c: "d" }
    ]);
    T.dona($("d3"), tipos.map(function (g) { return { l: TIPOS[g.k] || g.k, v: calc(g.f).vis, c: COLOR_TIPO[g.k] || "#7E8CA0" }; }), "visitas");
    T.barras($("b3"), regs.map(function (g) { return { k: g.k, v: calc(g.f).vis }; }), "#2E8B8B");
    T.puntos($("l3"), tipos.filter(function (g) { return calc(g.f).ases; }).map(function (g) {
      var k = calc(g.f); return { k: TIPOS[g.k] || g.k, v: k.vis / k.ases, c: COLOR_TIPO[g.k], tip: mil(k.vis) + " visitas · " + mil(k.ases) + " asesores" };
    }).sort(function (x, y) { return y.v - x.v; }), "#2E8B8B");
    var tk = tipos.map(function (g) { return g.k; });
    /* visitas por población (índice del informe) */
    if (AFI.total) {
      T.puntos($("l3b"), regs.filter(function (g) { return AFI.reg[g.k]; }).map(function (g) {
        var v = calc(g.f).vis / AFI.reg[g.k] * 100;
        return { k: g.k, v: v, tip: mil(calc(g.f).vis) + " visitas · " + mil(AFI.reg[g.k]) + " afiliados" };
      }).sort(function (x, y) { return y.v - x.v; }), "#2E8B8B", function (v) { return v.toFixed(1).replace(".", ",") + "%"; });
    } else $("l3b").innerHTML = '<p class="sub">Para verlo, cargue el archivo completo: los afiliados salen de la tabla de portafolio.</p>';
    /* conectados frente a contratados */
    var dif = f.filter(function (d) { return d.dif != null && d.dif !== 0; }).sort(function (x, y) { return Math.abs(y.dif) - Math.abs(x.dif); });
    $("t3b").innerHTML = "<tr><th>Sede</th><th>Tipo</th><th class=\"num\">Contratados</th><th class=\"num\">Conectados</th><th class=\"num\">Diferencia</th></tr>" +
      (dif.slice(0, 12).map(function (d) {
        return "<tr><td>" + esc(d.oficina) + "</td><td>" + esc(d.tipo) + '</td><td class="num">' + mil(d.asesPlanta) + '</td><td class="num">' + mil(d.asesOAA) +
          '</td><td class="num"><span class="pill ' + (d.dif > 0 ? "al" : "ma") + '">' + (d.dif > 0 ? "+" : "") + mil(d.dif) + "</span></td></tr>";
      }).join("") || '<tr><td colspan="5">Todas las sedes conectan los asesores que tienen contratados.</td></tr>');
    T.apiladas($("a3"), regs.map(function (g) {
      var p = {}; g.f.forEach(function (d) { p[d.tipo] = (p[d.tipo] || 0) + d.visitas; }); return { k: g.k, p: p };
    }), tk.map(function (k) { return { k: k, l: k, c: COLOR_TIPO[k] || "#7E8CA0" }; }), { pie: function (x, t) { return mil(t); } });
  }

  /* ===================== 4. ESPERA ===================== */
  var RANGOS = [{ k: "Menos de 15 min", a: 0, b: 900 }, { k: "15 a 30 min", a: 900, b: 1800 }, { k: "30 a 60 min", a: 1800, b: 3600 },
                { k: "60 a 90 min", a: 3600, b: 5400 }, { k: "Más de 90 min", a: 5400, b: 1e9 }];
  function tab4(f, ctx) {
    var c = calc(f), a = calc(anterior(ctx));
    var conE = f.filter(function (d) { return d.espera != null; });
    var largas = conE.filter(function (d) { return d.espera >= 3600; }).length;
    var cumplen = f.filter(function (d) { return d.nivel != null; });
    var ok = cumplen.filter(function (d) { return d.nivel * 100 >= META_SERVICIO; }).length;
    T.kpis($("k4"), [
      { n: mmss(c.espera), t: "Espera promedio", d: cvTxt(variacion(c.espera, a.espera), true), ico: "reloj" },
      { n: c.nivel == null ? "—" : pctTxt(c.nivel * 100), t: "Nivel de servicio", d: "meta " + META_SERVICIO + "% · " + cvTxt(variacion(c.nivel, a.nivel)), c: c.nivel != null && c.nivel * 100 >= META_SERVICIO ? "ok" : "m" },
      { n: mil(ok), t: "Sedes que cumplen la meta", d: Math.round(pct(ok, cumplen.length)) + "% de las sedes medidas", c: "c" },
      { n: mil(largas), t: "Sedes con espera de una hora o más", d: Math.round(pct(largas, conE.length)) + "% de las sedes medidas", c: largas ? "b" : "ok" }
    ]);
    var regs = grupos(f, "regional").sort(porVisitas);
    T.puntos($("l4"), regs.map(function (g) { var n = pond(g.f, "nivel"); return { k: g.k, v: n == null ? 0 : n * 100, c: T.semaforo(n * 100, R_SERVICIO).c }; })
      .sort(function (x, y) { return y.v - x.v; }), "#C77D2E", function (v) { return Math.round(v) + "%"; }, { max: 100, meta: META_SERVICIO });
    T.barras($("b4"), regs.map(function (g) { var e = pond(g.f, "espera"); return { k: g.k, v: e == null ? 0 : e / 60 }; })
      .sort(function (x, y) { return y.v - x.v; }), "#C77D2E", function (v) { return Math.round(v) + " min"; });
    T.barras($("b4b"), RANGOS.map(function (r) { return { k: r.k, v: conE.filter(function (d) { return d.espera >= r.a && d.espera < r.b; }).length }; }),
      function (d, i) { return ["#2E8B57", "#7FB069", "#E0A030", "#E07A3F", "#C0392B"][i]; });
    var top = conE.slice().sort(function (x, y) { return y.espera - x.espera; }).slice(0, 8);
    $("ab4").innerHTML = top.map(function (d) {
      return '<div class="ab' + (d.espera >= 5400 ? " rojo" : "") + '"><div class="ab-h"><span class="ab-c">' + esc(d.tipo) + " · " + esc(d.regional) + "</span>" +
        '<span class="ab-d">' + mmss(d.espera) + " en sala</span></div>" +
        '<div class="ab-m">' + esc(d.oficina) + "</div><div class=\"ab-t\">" + esc(d.muni + " · " + d.deptoTxt) + "</div>" +
        '<div class="ab-p">' + mil(d.visitas) + " visitas · nivel de servicio " + (d.nivel == null ? "—" : Math.round(d.nivel * 100) + "%") + "</div></div>";
    }).join("") || '<p class="sub">Sin datos de espera en esta selección.</p>';
  }

  /* ===================== 5. NOVEDADES ===================== */
  function calcNov(n) {
    var of = {}, cer = 0, dS = 0, dN = 0;
    n.forEach(function (d) { of[norm(d.oficina)] = 1; if (d.cerrada) cer++; if (d.dias != null) { dS += d.dias; dN++; } });
    return { tot: n.length, ofi: Object.keys(of).length, cer: cer, pen: n.length - cer, dias: dN ? dS / dN : null };
  }
  function tab5(f, ctx) {
    if (!NOV.length) {
      ["k5", "d5", "b5", "a5", "col5", "ab5"].forEach(function (id) { $(id).innerHTML = ""; });
      $("k5").innerHTML = '<p class="sub">El archivo no trae la tabla de novedades. Cárguela desde el menú ··· para ver esta pestaña.</p>';
      return;
    }
    var n = novFiltradas(ctx), c = calcNov(n), m = mesSel(ctx);
    var prev = novFiltradas(ctx, true).filter(function (d) { return d.mesN === m - 1; });
    var red = calc(f).sedes;
    T.kpis($("k5"), [
      { n: mil(c.tot), t: "Novedades registradas", d: ctx.filtro.mes ? cvTxt(variacion(c.tot, prev.length), true) : "en la selección", ico: "alerta" },
      { n: mil(c.ofi), t: "Sedes con novedades", d: red ? Math.round(pct(c.ofi, red)) + "% de las sedes con registro" : "", c: "b", ico: "obra" },
      { n: Math.round(pct(c.cer, c.tot)) + "<small>%</small>", t: "Ya cerradas", d: mil(c.cer) + " de " + mil(c.tot), c: "ok", ico: "check" },
      { n: c.dias == null ? "—" : c.dias.toFixed(1).replace(".", ","), t: "Días de afectación", d: "duración promedio", c: "d", ico: "reloj" },
      { n: mil(c.pen), t: "Pendientes", d: c.pen ? "sin cerrar todavía" : "todas cerradas", c: c.pen ? "m" : "ok" }
    ]);
    T.dona($("d5"), T.agrupar(n, "novedad").map(function (x, i) { return { l: x.k, v: x.v, c: T.PALETA[i % T.PALETA.length] }; }), "novedades");
    T.barras($("b5"), T.agrupar(n, "desc").slice(0, 10), "#8E5BA6");
    T.apiladas($("a5"), grupos(n, "regional").sort(function (x, y) { return y.f.length - x.f.length; }).map(function (g) {
      var p = { c: 0, p: 0 }; g.f.forEach(function (d) { if (d.cerrada) p.c++; else p.p++; }); return { k: g.k, p: p };
    }), [{ k: "c", l: "Cerradas", c: "#2E8B57" }, { k: "p", l: "Pendientes", c: "#C0392B" }]);
    var todas = novFiltradas(ctx, true), meses = mesesDe(todas);
    T.columnas($("col5"), {
      etiquetas: meses.map(function (x) { return T.MESES[x - 1]; }), etiquetasLargas: meses.map(function (x) { return T.MESES_L[x - 1]; }),
      barras: [{ n: "Novedades", v: meses.map(function (x) { return todas.filter(function (d) { return d.mesN === x; }).length; }),
        c: function (v, i) { return meses[i] === m ? "#8E5BA6" : "#CDB8DA"; } }]
    });
    var pen = n.filter(function (d) { return !d.cerrada; }).sort(function (x, y) { return (x.fecha || 0) - (y.fecha || 0); });
    $("ab5").innerHTML = pen.length ? pen.slice(0, 12).map(function (d) {
      var dd = d.fecha ? T.dias(d.fecha, T.hoy()) : null;
      return '<div class="ab rojo"><div class="ab-h"><span class="ab-c">' + esc(d.novedad) + "</span><span class=\"ab-d\">" + (dd != null ? mil(dd) + " días" : "") + "</span></div>" +
        '<div class="ab-m">' + esc(d.oficina) + "</div><div class=\"ab-t\" title=\"" + esc(d.obs) + "\">" + esc(d.desc) + "</div>" +
        '<div class="ab-p">' + esc(d.regional) + (d.fecha ? " · desde el " + T.fechaTxt(d.fecha) : "") + "</div></div>";
    }).join("") : '<p class="sub">No hay novedades pendientes en esta selección.</p>';
    $("ab5-mas").textContent = pen.length > 12 ? "Y " + mil(pen.length - 12) + " más." : "";
  }

  /* ===================== 6. DETALLE ===================== */
  var pintarTabla = null;
  function tab6(f) {
    if (!pintarTabla) pintarTabla = T.tabla({
      th: "th6", tb: "tb6", pie: "pie6", buscador: "buscar6", orden: "visitas",
      cols: [
        { k: "oficina", t: "Sede" }, { k: "muni", t: "Municipio" }, { k: "deptoTxt", t: "Departamento" }, { k: "regional", t: "Regional" },
        { k: "tipo", t: "Tipo" }, { k: "visitas", t: "Visitas", n: true }, { k: "capMes", t: "Capacidad", n: true, f: function (v) { return v == null ? "—" : mil(v); } },
        { k: "uso", t: "Uso", n: true, f: function (v) { return v == null ? "—" : Math.round(v * 100) + "%"; } },
        { k: "medTxt", t: "Nivel de capacidad", f: function (v, d) { return '<span class="pill ' + ({ opt: "ok", cri: "al", muy: "ma" }[d.med] || "gr") + '">' + esc(v) + "</span>"; } },
        { k: "espera", t: "Espera", n: true, f: function (v) { return mmss(v); } },
        { k: "nivel", t: "Nivel de servicio", n: true, f: function (v) { return v == null ? "—" : '<span class="pill ' + (v * 100 >= META_SERVICIO ? "ok" : "ma") + '">' + Math.round(v * 100) + "%</span>"; } },
        { k: "asesPlanta", t: "Contratados", n: true, f: function (v) { return v == null ? "—" : mil(v); } },
        { k: "asesOAA", t: "Conectados", n: true, f: function (v) { return v == null ? "—" : mil(v); } },
        { k: "disp", t: "Disponibilidad", n: true, f: function (v) { return v == null ? "—" : Math.round(v * 100) + "%"; } }
      ],
      buscar: function (d) { return norm([d.oficina, d.muni, d.deptoTxt, d.regional, d.tipo].join(" ")); }
    });
    pintarTabla(f);
  }

  /* ========================= MONTAJE ========================= */
  var CTX = T.montar({
    clave: "capacidad", hojas: HOJAS,
    nombre: "Tablero de capacidad operativa",
    nombresPestanas: ["¿Cómo vamos?", "¿Dónde hay presión?", "¿Cómo se reparte?", "¿Cuánto esperan?", "¿Cuáles son las novedades?", "Uno por uno"],
    tonos: [{ c: "#3B4C9E", t: "#F1F3FC" }, { c: "#C0392B", t: "#FBEFEE" }, { c: "#2E8B8B", t: "#EDF7F7" },
            { c: "#C77D2E", t: "#FCF4EA" }, { c: "#8E5BA6", t: "#F7F1FA" }, { c: "#2F6FA8", t: "#EFF5FB" }],
    mapear: mapear,
    filtros: [
      { campo: "mes", todos: "Todos los meses", orden: function (a, b) { return a - b; }, bonito: function (v) { return T.MESES_L[+v - 1] || v; } },
      { campo: "regional", todos: "Todas las regionales" },
      { campo: "deptoTxt", todos: "Todos los departamentos" },
      { campo: "tipo", todos: "Todos los tipos", bonito: function (v) { return TIPOS[v] || v; } },
      { campo: "medTxt", todos: "Todos los niveles" }
    ],
    defecto: function (datos) { var m = 0; datos.forEach(function (d) { if (d.mesN > m) m = d.mesN; }); return { mes: m ? String(m) : "" }; },
    pintar: { 1: tab1, 2: tab2, 3: tab3, 4: tab4, 5: tab5, 6: tab6 },
    alcance: function (f, total, hay, F) {
      return "Viendo " + mil(f.length) + " registros de sedes" + (F.mes ? " · " + T.MESES_L[+F.mes - 1].toLowerCase() : " · todos los meses");
    },
    exportar: {
      archivo: "capacidad-operativa-dep.csv",
      cols: [{ k: "mes", t: "Mes" }, { k: "oficina", t: "Sede" }, { k: "muni", t: "Municipio" }, { k: "deptoTxt", t: "Departamento" },
             { k: "regional", t: "Regional" }, { k: "tipo", t: "Tipo" }, { k: "visitas", t: "Visitas" }, { k: "capMes", t: "Capacidad" },
             { k: "uso", t: "Uso de capacidad" }, { k: "medTxt", t: "Nivel de capacidad" }, { k: "nivel", t: "Nivel de servicio" },
             { k: "asesPlanta", t: "Asesores de planta" }, { k: "disp", t: "Disponibilidad operativa" }]
    }
  });

  /* para las presentaciones (tablero-capacidad-ppt.js) */
  window.CAP_DEP = { calc: calc, calcNov: calcNov, novFiltradas: novFiltradas, mesSel: mesSel, grupos: grupos, pond: pond,
    mmss: mmss, NIVELES: NIVELES, TIPOS: TIPOS, COLOR_TIPO: COLOR_TIPO, META_SERVICIO: META_SERVICIO, NOV: function () { return NOV; },
    anterior: anterior, mesesDe: mesesDe, variacion: variacion, ctx: CTX, AFI: function () { return AFI; } };
})();
