/* ============================================================
   TABLERO DE CAPACIDAD OPERATIVA
   Dirección de Experiencia Presencial · Nueva EPS

   Lee dos tablas del archivo completo:
   - "Tabla capacidad operativa": una fila por oficina y mes.
   - "Tabla novedades": una fila por incidente (opcional).

   Cómo se calcula:
   Nivel de servicio   = promedio de "Promedio de 15 Minutos",
                         ponderado por las visitas de cada oficina.
   Espera promedio     = promedio de "Promedio de Espera en Sala",
                         ponderado por visitas.
   Uso de capacidad    = visitas / capacidad del mes.
   Nivel de capacidad  = viene de la base ("Medicion"): hasta 100%
                         de uso es óptima, de 100% a 110% crítica y
                         más de 110% muy crítica (oficina sobre-ejecutada).
                         Solo se miden OAA, PAF, PAA-R y POD.
   Oficinas con sobrecarga = capacidad crítica + muy crítica, sobre
                         las oficinas evaluadas (las "No resolutivo"
                         no se miden).
   Disponibilidad      = parte del mes en que la oficina pudo operar
                         (las novedades diarias la reducen).
   Asesores conectados = "Asesores_en_OAA" (los que se conectan al
                         sistema de gestión de filas) frente a los
                         contratados ("Asesores_Planta").
   Tasa de visitas     = visitas de OAA y PAF en el mes / afiliados de
                         la regional x 10.000 (fórmula del archivo
                         de Indicadores). Afiliados: tabla de portafolio.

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
    depto: ["Departamento"], muni: ["Municipio"], oficina: ["NombreOficina"], id: ["Id_Digiturno"],
    disp: ["Disponibilidad Operativa"], nivel: ["Promedio de 15 Minutos"], espera: ["Promedio de Espera en Sala"],
    visitas: ["Total Visitas Efectivas"], asesOAA: ["Asesores_en_OAA"], asesPlanta: ["Asesores_Planta"],
    capMes: ["Capacidad_Mes"], uso: ["%Capacidad_Uso"], promDia: ["Promedio Dia"], promAsesor: ["Promedio_Asesor"],
    medicion: ["Medicion"], estado: ["Estado Portafolio", "Estado"], tipo: ["Tipo"],
    demanda: ["% Demanda"], agenda: ["% Agenda"]
  };
  var COLS_NOV = {
    anio: ["Año"], mes: ["Mes"], fecha: ["Fecha"], oficina: ["NombreOficina"], dane: ["Dane"], regional: ["Regional"], zonal: ["Zonal"],
    depto: ["Departamento"], muni: ["Municipio"], coord: ["Coordinador"], novedad: ["Novedad"],
    desc: ["Descripción Novedad", "Descripcion Novedad"], obs: ["Observaciones"], estado: ["Estado"],
    fCierre: ["Fecha_Cierre_Caso"], homo: ["Homo_Nov"], dias: ["Dias"], habiles: ["Dias_Habiles"], id: ["id_Oficina"]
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
    "PAA-R": "Punto resolutivo (PAA-R)", POD: "Orientación (POD)", "A-IT": "Asesor itinerante (A-IT)", SD: "Sin dato" };
  var TIPOS_CORTO = { OAA: "Oficina (OAA)", PAF: "Funcional (PAF)", PAA: "Atención (PAA)", "PAA-R": "Resolutivo (PAA-R)",
    POD: "Orientación (POD)", "A-IT": "Itinerante (A-IT)", SD: "Sin dato" };
  var COLOR_TIPO = { OAA: "#3B4C9E", PAF: "#2E8B8B", PAA: "#6B8E23", "PAA-R": "#C77D2E", POD: "#B04A6E", "A-IT": "#8E5BA6", SD: "#B9C4D4" };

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

  function codDane(v) { var n = parseInt(String(v == null ? "" : v).replace(/\D/g, ""), 10); return n ? String(n).padStart(5, "0") : ""; }
  var NOV = [], TIPO_DE = {}, OF_ID = {}, OF_NOM = {}, MUNI_LBL = {}, AFI = { reg: {}, dep: {}, dane: {}, total: 0 };
  /* orden de los tipos en la lista de selección */
  var ORDEN_TIPO = ["OAA", "PAF", "PAA", "PAA-R", "POD", "A-IT", "SD"];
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
      o.dane = codDane(o.dane);
      o.muniK = o.dane || (norm(o.muni) + "~" + norm(o.deptoTxt));
      o.id = T.limpio(o.id);
      o.tipo = T.limpio(o.tipo).toUpperCase() || "SD";
      ["disp", "nivel", "visitas", "asesOAA", "asesPlanta", "capMes", "uso", "promDia", "promAsesor", "demanda", "agenda"].forEach(function (c) { o[c] = numo(o[c]); });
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

    /* una fila con el código DANE dañado (#N/A) se agrupa con su mismo municipio, sin tocar su dato */
    var daneDe = {};
    out.forEach(function (o) { if (o.dane) daneDe[norm(o.muni) + "~" + norm(o.deptoTxt)] = o.dane; });
    out.forEach(function (o) { if (!o.dane && daneDe[norm(o.muni) + "~" + norm(o.deptoTxt)]) o.muniK = daneDe[norm(o.muni) + "~" + norm(o.deptoTxt)]; });
    TIPO_DE = {}; OF_ID = {}; OF_NOM = {};
    out.forEach(function (o) {
      var r = { tipo: o.tipo, zonal: o.zonal, muniK: o.muniK };
      TIPO_DE[norm(o.oficina)] = o.tipo; OF_NOM[norm(o.oficina)] = r; if (o.id) OF_ID[o.id] = r;
    });
    /* nombre de cada municipio en la lista; si se repite en otro departamento, lleva el departamento */
    var porNombre = {}; MUNI_LBL = {};
    out.forEach(function (o) { MUNI_LBL[o.muniK] = [o.muni, o.deptoTxt]; (porNombre[o.muni] = porNombre[o.muni] || {})[o.muniK] = 1; });
    Object.keys(MUNI_LBL).forEach(function (k) { var m = MUNI_LBL[k]; MUNI_LBL[k] = Object.keys(porNombre[m[0]]).length > 1 ? m[0] + " (" + m[1] + ")" : m[0]; });

    /* afiliados por regional y departamento, desde la tabla de portafolio */
    /* el portafolio repite el municipio cuando tiene varias oficinas:
       los afiliados se cuentan una sola vez por código DANE */
    AFI = { reg: {}, dep: {}, dane: {}, total: 0 };
    var pf = tablas.portafolio;
    if (pf && pf.length) {
      var mp = indice(pf, { afi: ["TOTAL POBLACION ACTIVA"], reg: ["REGIONAL_NEPS"], dep: ["DEPARTAMENTO_NEPS", "DEPARTAMENTO POBLACION"], dane: ["CODIGO_DANE"] });
      pf.forEach(function (f) {
        var a = numo(f[mp.afi]) || 0; if (!a) return;
        var cd = mp.dane ? codDane(f[mp.dane]) : "";
        if (cd) { if (AFI.dane[cd] != null) return; AFI.dane[cd] = a; }
        var r = regional(f[mp.reg]), d = T.depBonito(f[mp.dep]);
        AFI.reg[r] = (AFI.reg[r] || 0) + a; AFI.dep[d] = (AFI.dep[d] || 0) + a; AFI.total += a;
      });
    }

    out.forEach(function (o) { o.afiMuni = o.dane && AFI.dane[o.dane] != null ? AFI.dane[o.dane] : null; });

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
        var of = (T.limpio(o.id) && OF_ID[T.limpio(o.id)]) || OF_NOM[norm(o.oficina)];
        o.tipo = of ? of.tipo : "SD";
        o.zonal = of ? of.zonal : titulo(String(o.zonal || "").replace(/^\s*zonal\s+/i, ""));
        o.dane = codDane(o.dane);
        o.muniK = of ? of.muniK : (o.dane || (norm(o.muni) + "~" + norm(o.deptoTxt)));
        o.novedad = titulo(String(o.novedad || "").replace(/_/g, " ")) || "Sin clasificar";
        o.desc = T.sinMarca(o.desc) || "Sin descripción";
        o.obs = T.sinMarca(o.obs);
        o.cerrada = norm(o.estado) === "CERRADO";
        o.homo = /TECNIC/.test(norm(o.homo)) ? "Técnico" : (/ADMIN/.test(norm(o.homo)) ? "Administrativo" : "Sin clasificar");
        o.dias = numo(o.dias); o.habiles = numo(o.habiles); o.id = T.limpio(o.id);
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
    var vis = 0, cap = 0, visCap = 0, dia = 0, ases = 0, op = 0, ev = 0, sob = 0, muy = 0, munis = {}, dispS = 0, dispN = 0, usoS = 0, usoN = 0;
    f.forEach(function (d) {
      vis += d.visitas; if (d.capMes) { cap += d.capMes; visCap += d.visitas; }
      if (d.uso != null) { usoS += d.uso; usoN++; } if (d.promDia) dia += d.promDia; if (d.asesPlanta) ases += d.asesPlanta;
      if (d.operando) op++; if (d.evaluada) { ev++; if (d.sobre) sob++; if (d.med === "muy") muy++; }
      if (d.muni) munis[d.muni + "|" + d.deptoTxt] = 1;
      if (d.disp != null) { dispS += d.disp; dispN++; }
    });
    return { vis: vis, cap: cap, dia: dia, ases: ases, op: op, ev: ev, sob: sob, muy: muy, oficinas: f.length,
      munis: Object.keys(munis).length, nivel: pond(f, "nivel"), espera: pond(f, "espera"),
      disp: dispN ? dispS / dispN : null,
      /* visitas de las oficinas que tienen capacidad ÷ su capacidad total */
      uso: cap ? visCap / cap : null,
      /* promedio del %Capacidad_Uso de las oficinas, igual que "Promedio de %Capacidad_Uso" de la hoja Acum */
      usoProm: usoN ? usoS / usoN : null };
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
      if (F.zonal && d.zonal !== F.zonal) return false;
      if (F.deptoTxt && d.deptoTxt !== F.deptoTxt) return false;
      if (F.muniK && d.muniK !== F.muniK) return false;
      if (F.tipo && F.tipo.split("|").indexOf(d.tipo) < 0) return false;
      return true;
    });
  }
  /* el mes anterior con los mismos filtros (menos el mes).
     Con "Todos los meses" no hay contra qué comparar. */
  function anterior(ctx) {
    if (varios(ctx)) return [];
    var m = mesSel(ctx);
    return ctx.base(["mes"]).filter(function (d) { return d.mesN === m - 1; });
  }

  /* ---------- varios meses: una fila por oficina ----------
     Con "Todos los meses" la base trae una fila por oficina y por mes.
     Para no contar diez veces la misma oficina, cada una se resume así:
     - visitas y capacidad del mes: se suman;
     - uso de capacidad: promedio de su % de uso de cada mes (igual que
       la tabla dinámica "Promedio de %Capacidad_Uso" del archivo);
     - nivel de capacidad: el que trae la hoja (columna Medicion) en el
       último mes de la oficina; no se recalcula;
     - asesores y disponibilidad de cada oficina: promedio de sus meses.
     Los totales de la red (asesores, visitas por día) salen directo de
     la hoja: suma de cada mes y promedio de los meses (ver totalesMes).
     - espera y nivel de servicio: ponderados por visitas.
     Así los totales de visitas suman y lo demás promedia. */
  function varios(ctx) { return !ctx.filtro.mes; }
  function porOficina(f) {
    var m = {}, orden = [];
    f.forEach(function (d) { var k = d.id || norm(d.oficina + "|" + d.muni); if (!m[k]) { m[k] = []; orden.push(k); } m[k].push(d); });
    return orden.map(function (k) {
      var g = m[k];
      if (g.length === 1) { var u = Object.assign({}, g[0]); u.nMeses = 1; return u; }
      g.sort(function (a, b) { return a.mesN - b.mesN; });
      var ult = g[g.length - 1], o = Object.assign({}, ult);
      function prom(c) { var s = 0, n = 0; g.forEach(function (d) { if (d[c] != null) { s += d[c]; n++; } }); return n ? s / n : null; }
      function suma(c) { var s = 0, n = 0; g.forEach(function (d) { if (d[c] != null) { s += d[c]; n++; } }); return n ? s : null; }
      o.visitas = suma("visitas") || 0; o.capMes = suma("capMes");
      o.uso = prom("uso"); o.disp = prom("disp"); o.promDia = prom("promDia"); o.promAsesor = prom("promAsesor");
      o.asesPlanta = prom("asesPlanta"); o.asesOAA = prom("asesOAA"); o.dif = prom("dif");
      o.nivel = pond(g, "nivel"); o.espera = pond(g, "espera");
      if (o.nivel == null) o.nivel = prom("nivel");
      if (o.espera == null) o.espera = prom("espera");
      /* nivel de capacidad: el que trae la hoja (Medicion) en el último mes de la oficina */
      o.med = ult.med; o.medTxt = ult.medTxt; o.evaluada = ult.evaluada; o.sobre = ult.sobre;
      o.demanda = prom("demanda"); o.agenda = prom("agenda");
      o.nMeses = g.length;
      return o;
    });
  }
  /* las filas que usa cada pestaña: tal cual con un mes, por oficina con varios */
  function vista(f, ctx) {
    if (!varios(ctx)) return f;
    var o = porOficina(ctx.base(["medTxt"]));
    return ctx.filtro.medTxt ? o.filter(function (d) { return d.medTxt === ctx.filtro.medTxt; }) : o;
  }
  /* totales de la red tal cual la hoja: suma de cada mes y promedio de los meses */
  function totalesMes(f) {
    var ms = mesesDe(f), n = ms.length || 1, t = calc(f), ult = ms[ms.length - 1];
    var fu = f.filter(function (d) { return d.mesN === ult; });
    return { dia: t.dia / n, ases: t.ases / n, disp: t.disp, op: fu.filter(function (d) { return d.operando; }).length,
      munis: calc(fu).munis, ultMes: ult };
  }
  function nMeses(ctx) { return varios(ctx) ? (mesesDe(ctx.base(["mes"])).length || 1) : 1; }
  /* "octubre" o "enero a octubre" */
  function periodo(ctx) {
    if (!varios(ctx)) return (T.MESES_L[mesSel(ctx) - 1] || "el mes").toLowerCase();
    var ms = mesesDe(ctx.base(["mes"]));
    if (!ms.length) return "todo el período";
    var a = T.MESES_L[ms[0] - 1].toLowerCase(), b = T.MESES_L[ms[ms.length - 1] - 1].toLowerCase();
    return ms.length === 1 ? a : a + " a " + b;
  }

  /* ===================== 1. ¿CÓMO VAMOS? ===================== */
  var VER1 = "vis";
  function tab1(f, ctx) {
    var V = varios(ctx), O = vista(f, ctx), c = calc(O), m = mesSel(ctx), a = calc(anterior(ctx)), nM = nMeses(ctx), per = periodo(ctx);
    if (V) {
      var tm = totalesMes(f); c.dia = tm.dia; c.ases = tm.ases; c.disp = tm.disp;
      T.kpis($("k1"), [
        { n: mil(c.vis), t: "Visitas de " + per, d: "total de los " + nM + " meses", ico: "gente" },
        { n: mil(c.vis / nM), t: "Promedio mensual de visitas", d: "visitas de " + per + " entre " + nM + " meses", c: "c" },
        { n: mil(c.dia), t: "Visitas por día (promedio mensual)", d: "promedio de los meses", c: "d" },
        { n: mil(tm.op), t: "Oficinas operando", d: "en " + (T.MESES_L[tm.ultMes - 1] || "").toLowerCase() + " · " + mil(tm.munis) + " municipios con presencia", ico: "obra" },
        { n: mil(c.ases), t: "Asesores en planta (promedio mensual)", d: "promedio de los " + nM + " meses", c: "c", ico: "check" }
      ]);
    } else {
      var acum = ctx.base(["mes"]).filter(function (d) { return d.mesN <= m; }).reduce(function (s, d) { return s + d.visitas; }, 0);
      var nA = mesesDe(ctx.base(["mes"]).filter(function (d) { return d.mesN <= m; })).length || 1;
      T.kpis($("k1"), [
        { n: mil(c.vis), t: "Visitas de " + per, d: cvTxt(variacion(c.vis, a.vis)), ico: "gente" },
        { n: mil(acum), t: "Visitas acumuladas del año", d: "enero a " + per + " · " + mil(acum / nA) + " por mes", c: "c" },
        { n: mil(c.dia), t: "Visitas por día", d: cvTxt(variacion(c.dia, a.dia)), c: "d" },
        { n: mil(c.op), t: "Oficinas operando", d: mil(c.munis) + " municipios con presencia", ico: "obra" },
        { n: mil(c.ases), t: "Asesores en planta", d: cvTxt(variacion(c.ases, a.ases)), c: "c", ico: "check" }
      ]);
    }
    var ns = c.nivel == null ? 0 : c.nivel * 100;
    T.medidor($("g1a"), ns, c.nivel == null ? "sin dato" : "<b>" + pctTxt(ns) + "</b> · meta " + META_SERVICIO + "%" + (V ? " · " + per : " · " + cvTxt(variacion(c.nivel, a.nivel))),
      T.semaforo(ns, R_SERVICIO).c, META_SERVICIO);
    $("e1").innerHTML = '<div class="espera-g"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' +
      '<div><div class="espera-n">' + mmss(c.espera) + '</div><div class="espera-d">minutos en sala, en promedio' + (V ? " (" + per + ")" : "") + '</div>' +
      '<div class="espera-d">' + cvTxt(variacion(c.espera, a.espera), true) + "</div></div></div>";
    T.medidor($("g1b"), c.disp == null ? 0 : c.disp * 100, c.disp == null ? "sin dato" : (V ? "promedio de las oficinas, " + per : "promedio de las oficinas en el mes"), "#3B4C9E");

    var VISTAS = [
      { k: "vis", l: "Visitas", fn: function (g) { return g.vis; } },
      { k: "niv", l: "Nivel de servicio", fn: function (g) { return g.nivel == null ? null : g.nivel * 100; }, pct: true },
      { k: "esp", l: "Espera (min)", fn: function (g) { return g.espera == null ? null : g.espera / 60; } },
      { k: "uso", l: "Uso promedio de la capacidad", fn: function (g) { return g.usoProm == null ? null : g.usoProm * 100; }, pct: true },
      { k: "sob", l: "Oficinas con sobrecarga", fn: function (g) { return g.ev ? g.sob / g.ev * 100 : null; }, pct: true }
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
        return V || meses[i] === m ? "#3B4C9E" : "#A9B6E0";
      } }],
      meta: vv.k === "niv" ? { v: META_SERVICIO, t: "Meta " + META_SERVICIO + "%" } : null, pct: !!vv.pct
    });
  }

  /* ===================== 2. PRESIÓN ===================== */
  function tab2(f, ctx) {
    /* Con un mes, cada oficina cuenta una vez. Con todos los meses, los conteos de oficinas
       (evaluadas, sobrecarga, muy crítica) son el promedio mensual: la suma de los meses
       entre el número de meses, igual que cada mes por separado. */
    var V = varios(ctx), nM = nMeses(ctx), O = vista(f, ctx), cm = calc(f), per = periodo(ctx);
    var ev = O.filter(function (d) { return d.evaluada; });
    var a = calc(anterior(ctx));
    var evN = cm.ev / nM, sobN = cm.sob / nM, muyN = cm.muy / nM;
    T.kpis($("k2"), [
      { n: mil(evN), t: V ? "Oficinas evaluadas (promedio mensual)" : "Oficinas evaluadas", d: V ? "resolutivas · promedio de los " + nM + " meses, " + per : "resolutivas, medidas contra su capacidad", ico: "obra" },
      { n: mil(sobN), t: "Oficinas con sobrecarga", d: Math.round(pct(cm.sob, cm.ev)) + "% de las evaluadas" + (V ? " · promedio mensual" : ""), c: cm.sob ? "m" : "ok", ico: "alerta" },
      { n: mil(muyN), t: "En capacidad muy crítica", d: Math.round(pct(cm.muy, cm.ev)) + "%" + (V ? " de las evaluadas · promedio mensual" : " · " + cvTxt(variacion(cm.muy, a.muy), true)), c: "b" },
      { n: cm.usoProm == null ? "—" : Math.round(cm.usoProm * 100) + "<small>%</small>", t: "Uso promedio de la capacidad", d: "promedio del % de uso de cada oficina" + (V ? ", " + per : " en el mes") + " · como la hoja Acum", c: "d" },
      { n: cm.uso == null ? "—" : Math.round(cm.uso * 100) + "<small>%</small>", t: "Visitas frente a la capacidad total", d: "total de visitas ÷ total de capacidad de las oficinas con capacidad", c: "c" }
    ]);
    /* el mapa no se filtra por departamento: así se puede elegir otro sin perder el resto */
    var evMapa = ctx.base(["deptoTxt"]).filter(function (d) { return d.evaluada; });
    var selDep = []; if (ctx.filtro.deptoTxt) ctx.datos().forEach(function (d) { if (d.deptoTxt === ctx.filtro.deptoTxt && d.depMapa && selDep.indexOf(d.depMapa) < 0) selDep.push(d.depMapa); });
    var tot = {}, sob = {};
    evMapa.forEach(function (d) { if (!d.depMapa) return; tot[d.depMapa] = (tot[d.depMapa] || 0) + 1; if (d.sobre) sob[d.depMapa] = (sob[d.depMapa] || 0) + 1; });
    var v = {}; Object.keys(tot).forEach(function (k) { v[k] = Math.round((sob[k] || 0) / tot[k] * 100); });
    T.mapa($("m2"), v, {
      sel: selDep,
      escala: ["#FDF1EF", "#F8D3CD", "#EFA79C", "#E07A6B", "#C0392B", "#8E2318"],
      fmt: function (x) { return x + "%"; },
      etiqueta: function (val, d) { return tot[d] ? Math.round((sob[d] || 0) / nM) + " de " + Math.round(tot[d] / nM) + " oficinas con sobrecarga" + (V ? " (promedio mensual)" : "") + "<br>" + val + "%" : "sin oficinas evaluadas"; },
      alClic: function (dm) { var r = null; ctx.datos().forEach(function (d) { if (d.depMapa === dm) r = d.deptoTxt; }); if (r) ctx.ponerFiltro("deptoTxt", r); }
    });
    var nv3 = NIVELES.slice(0, 3);
    var evF = f.filter(function (d) { return d.evaluada; });
    T.dona($("d2"), nv3.map(function (n) { return { l: n.l.replace("Capacidad ", ""), v: evF.filter(function (d) { return d.med === n.k; }).length / nM, c: n.c }; }), V ? "oficinas al mes" : "oficinas");
    T.apiladas($("a2"), grupos(evF, "regional").sort(function (x, y) { return y.f.length - x.f.length; }).map(function (g) {
      var p = {}; g.f.forEach(function (d) { p[d.med] = (p[d.med] || 0) + 1 / nM; }); return { k: g.k, p: p };
    }), nv3.map(function (n) { return { k: n.k, l: n.l.replace("Capacidad ", ""), c: n.c }; }),
      { pie: function (x, t) { return mil(t) + "<small>" + Math.round(pct((x.p.cri || 0) + (x.p.muy || 0), t)) + "% sobrecarga</small>"; } });

    /* más y menos exigidas, lado a lado, para balancear cargas */
    var conUso = ev.filter(function (d) { return d.uso != null && d.uso > 0; });
    var altas = conUso.slice().sort(function (x, y) { return y.uso - x.uso; }).slice(0, 8);
    var bajas = conUso.slice().sort(function (x, y) { return x.uso - y.uso; }).filter(function (d) { return altas.indexOf(d) < 0; }).slice(0, 8);
    novOficinas(ctx);
    $("ab2").innerHTML = altas.length ? altas.map(function (d) { return tarjetaUso(d, true, V); }).join("") : '<p class="sub">Sin oficinas evaluadas en esta selección.</p>';
    $("ab2b").innerHTML = bajas.length ? bajas.map(function (d) { return tarjetaUso(d, false, V); }).join("") : '<p class="sub">Sin oficinas evaluadas en esta selección.</p>';
  }
  /* novedades de cada oficina en la selección: días registrados en la hoja
     Novedades frente a los días hábiles de esos meses (Dias_Habiles) */
  var NOVOF = {};
  function novOficinas(ctx) {
    NOVOF = {}; if (!NOV.length) return;
    var hab = {}; NOV.forEach(function (n) { if (n.habiles) hab[n.mesN] = n.habiles; });
    var ms = ctx.filtro.mes ? [+ctx.filtro.mes] : mesesDe(ctx.base(["mes"]));
    var totHab = ms.reduce(function (s, m) { return s + (hab[m] || 0); }, 0);
    novFiltradas(ctx).forEach(function (n) {
      var k = n.id ? "id:" + n.id : norm(n.oficina), o = NOVOF[k] || (NOVOF[k] = { dias: 0, n: 0, tipos: {} });
      o.dias += n.dias || 0; o.n++; o.tipos[n.novedad] = (o.tipos[n.novedad] || 0) + (n.dias || 0);
    });
    Object.keys(NOVOF).forEach(function (k) {
      var o = NOVOF[k]; o.pct = totHab ? Math.min(100, o.dias / totHab * 100) : null;
      o.principal = Object.keys(o.tipos).sort(function (a, b) { return o.tipos[b] - o.tipos[a]; })[0];
    });
  }
  function lineaNov(d) {
    if (!NOV.length) return "";
    var o = (d.id && NOVOF["id:" + d.id]) || NOVOF[norm(d.oficina)];
    if (!o) return '<div class="ab-p ab-nov">Sin novedades registradas</div>';
    return '<div class="ab-p ab-nov"><b>Novedades:</b> ' + mil(o.dias) + (o.dias === 1 ? " día" : " días") +
      (o.pct != null ? " · " + Math.round(o.pct) + "% de los días hábiles" : "") + " · principal: " + esc(o.principal) + "</div>";
  }
  /* tarjeta de una oficina con su uso de capacidad y cuánto le sobra o le falta al mes */
  function tarjetaUso(d, alta, V) {
    var n = d.nMeses || 1, visM = d.visitas / n, capM = (d.capMes || 0) / n, dif = Math.round(visM - capM);
    var clase = alta ? (d.med === "muy" ? " rojo" : "") : " verde";
    var hueco = !capM ? "" : (dif > 0 ? "≈ " + mil(dif) + " visitas al mes por encima de su capacidad"
      : (dif < 0 ? "≈ " + mil(-dif) + " visitas al mes de capacidad libre" : "justo en su capacidad"));
    return '<div class="ab' + clase + '"><div class="ab-h"><span class="ab-c">' + esc(d.tipo) + " · " + esc(d.regional) + "</span>" +
      '<span class="ab-d">' + Math.round(d.uso * 100) + "% de uso</span></div>" +
      '<div class="ab-m">' + esc(d.oficina) + "</div>" +
      '<div class="ab-t">' + esc(d.muni + " · " + d.deptoTxt) + "</div>" +
      '<div class="ab-p">' + (V ? "Al mes, en promedio: " : "En el mes: ") + mil(visM) + " visitas · capacidad " + mil(capM) +
        (d.asesPlanta != null ? " · " + mil(d.asesPlanta) + (Math.round(d.asesPlanta) === 1 ? " asesor" : " asesores") : "") + "</div>" +
      (hueco ? '<div class="ab-p ab-hueco">' + hueco + "</div>" : "") + lineaNov(d) + "</div>";
  }

  /* ===================== 3. REPARTO ===================== */
  function tab3(f, ctx) {
    var V = varios(ctx), O = vista(f, ctx), c = calc(O), nM = nMeses(ctx), per = periodo(ctx), tipos = grupos(O, "tipo").sort(porVisitas);
    var oaa = O.filter(function (d) { return d.tipo === "OAA"; }).reduce(function (s, d) { return s + d.visitas; }, 0);
    var regs = grupos(O, "regional").sort(porVisitas);
    var topR = regs[0];
    T.kpis($("k3"), [
      { n: Math.round(pct(oaa, c.vis)) + "<small>%</small>", t: "Visitas en oficinas OAA", d: mil(oaa) + " atenciones" + (V ? " en " + per : ""), ico: "obra" },
      { n: mil(O.length), t: "Oficinas con registro", d: V ? "distintas, en " + per : "en la selección", c: "c" },
      { n: topR ? esc(topR.k) : "—", t: "Regional con más visitas", d: topR ? Math.round(pct(calc(topR.f).vis, c.vis)) + "% del total" : "", c: "b" }
    ]);
    T.dona($("d3"), tipos.map(function (g) { return { l: TIPOS[g.k] || g.k, v: calc(g.f).vis, c: COLOR_TIPO[g.k] || "#7E8CA0" }; }), "visitas");
    T.barras($("b3"), regs.map(function (g) { return { k: g.k, v: calc(g.f).vis }; }), "#2E8B8B");
    var tk = tipos.map(function (g) { return g.k; });
    /* tasa de visitas: visitas mensuales de las oficinas de la selección (los tipos que se elijan, todos si no se filtra)
       por cada 10.000 afiliados de la regional */
    if (AFI.total) {
      T.puntos($("l3b"), regs.filter(function (g) { return AFI.reg[g.k]; }).map(function (g) {
        var vm = calc(g.f).vis / nM, v = vm / AFI.reg[g.k] * 10000;
        return { k: g.k, v: v, tip: mil(vm) + " visitas al mes · " + mil(AFI.reg[g.k]) + " afiliados" };
      }).sort(function (x, y) { return y.v - x.v; }), "#2E8B8B", function (v) { return mil(Math.round(v)); });
    } else $("l3b").innerHTML = '<p class="sub">Para verlo, cargue el archivo completo: los afiliados salen de la tabla de portafolio.</p>';
    T.apiladas($("a3"), regs.map(function (g) {
      var p = {}; g.f.forEach(function (d) { p[d.tipo] = (p[d.tipo] || 0) + d.visitas; }); return { k: g.k, p: p };
    }), tk.map(function (k) { return { k: k, l: k, c: COLOR_TIPO[k] || "#7E8CA0" }; }), { pie: function (x, t) { return mil(t); } });
  }

  /* ===================== 4. ESPERA ===================== */
  var RANGOS = [{ k: "Menos de 15 min", a: 0, b: 900 }, { k: "15 a 30 min", a: 900, b: 1800 }, { k: "30 a 60 min", a: 1800, b: 3600 },
                { k: "60 a 90 min", a: 3600, b: 5400 }, { k: "Más de 90 min", a: 5400, b: 1e9 }];
  function tab4(f, ctx) {
    var V = varios(ctx), per = periodo(ctx);
    f = vista(f, ctx);
    var c = calc(f), a = calc(anterior(ctx));
    var conE = f.filter(function (d) { return d.espera != null; });
    var largas = conE.filter(function (d) { return d.espera >= 3600; }).length;
    var cumplen = f.filter(function (d) { return d.nivel != null; });
    var ok = cumplen.filter(function (d) { return d.nivel * 100 >= META_SERVICIO; }).length;
    T.kpis($("k4"), [
      { n: mmss(c.espera), t: "Espera promedio", d: V ? "ponderada por visitas, " + per : cvTxt(variacion(c.espera, a.espera), true), ico: "reloj" },
      { n: c.nivel == null ? "—" : pctTxt(c.nivel * 100), t: "Nivel de servicio", d: "meta " + META_SERVICIO + "%" + (V ? " · promedio de " + per : " · " + cvTxt(variacion(c.nivel, a.nivel))), c: c.nivel != null && c.nivel * 100 >= META_SERVICIO ? "ok" : "m" },
      { n: mil(ok), t: "Oficinas que cumplen la meta", d: Math.round(pct(ok, cumplen.length)) + "% de las oficinas medidas", c: "c" },
      { n: mil(largas), t: V ? "Oficinas con espera promedio de una hora o más" : "Oficinas con espera de una hora o más", d: Math.round(pct(largas, conE.length)) + "% de las oficinas medidas", c: largas ? "b" : "ok" }
    ]);
    var regs = grupos(f, "regional").sort(porVisitas);
    T.puntos($("l4"), regs.map(function (g) { var n = pond(g.f, "nivel"); return { k: g.k, v: n == null ? 0 : n * 100, c: T.semaforo(n * 100, R_SERVICIO).c }; })
      .sort(function (x, y) { return y.v - x.v; }), "#C77D2E", function (v) { return Math.round(v) + "%"; }, { max: 100, meta: META_SERVICIO });
    T.barras($("b4"), regs.map(function (g) { var e = pond(g.f, "espera"); return { k: g.k, v: e == null ? 0 : e / 60 }; })
      .sort(function (x, y) { return y.v - x.v; }), "#C77D2E", function (v) { return Math.round(v) + " min"; });
    /* de la peor espera (rojo) a la mejor (verde) */
    T.barras($("b4b"), RANGOS.slice().reverse().map(function (r) { return { k: r.k, v: conE.filter(function (d) { return d.espera >= r.a && d.espera < r.b; }).length }; }),
      function (d, i) { return ["#C0392B", "#E07A3F", "#E0A030", "#7FB069", "#2E8B57"][i]; });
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
    var red = calc(vista(f, ctx)).oficinas;
    T.kpis($("k5"), [
      { n: mil(c.tot), t: "Novedades registradas", d: ctx.filtro.mes ? cvTxt(variacion(c.tot, prev.length), true) : "total de " + periodo(ctx), ico: "alerta" },
      { n: mil(c.ofi), t: "Oficinas con novedades", d: red ? Math.round(pct(c.ofi, red)) + "% de las oficinas con registro" : "", c: "b", ico: "obra" },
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
  function tab6(f, ctx) {
    var V = varios(ctx);
    /* una fila por oficina y por mes, tal cual la hoja Acum.
       Días con novedad de cada oficina en cada mes de la selección: */
    var dn = {};
    novFiltradas(ctx).forEach(function (n) { if (n.dias != null) { var k = (n.id ? "id:" + n.id : norm(n.oficina)) + "|" + n.mesN; dn[k] = (dn[k] || 0) + n.dias; } });
    f.forEach(function (d) { d.diasNov = NOV.length ? ((d.id && dn["id:" + d.id + "|" + d.mesN]) || dn[norm(d.oficina) + "|" + d.mesN] || 0) : null; });
    $("p6").textContent = V
      ? "Una fila por oficina y por mes, tal cual la hoja Acum_2026: con todos los meses cada oficina aparece una vez por mes. Use el buscador para seguir una oficina mes a mes y pulse un título de columna para ordenar."
      : "Todas las oficinas del mes elegido con sus visitas, capacidad, espera y servicio. Pulse un título de columna para ordenar.";
    if (!pintarTabla) pintarTabla = T.tabla({
      th: "th6", tb: "tb6", pie: "pie6", buscador: "buscar6", orden: "visitas",
      cols: [
        { k: "oficina", t: "Oficina" }, { k: "mesN", t: "Mes", f: function (v) { return esc(T.MESES_L[v - 1] || v); } }, { k: "muni", t: "Municipio" }, { k: "deptoTxt", t: "Departamento" }, { k: "regional", t: "Regional" },
        { k: "tipo", t: "Tipo de oficina" }, { k: "visitas", t: "Visitas", n: true }, { k: "capMes", t: "Capacidad", n: true, f: function (v) { return v == null ? "—" : mil(v); } },
        { k: "uso", t: "Uso de capacidad", n: true, f: function (v) { return v == null ? "—" : Math.round(v * 100) + "%"; } },
        { k: "medTxt", t: "Nivel de capacidad", f: function (v, d) { return '<span class="pill ' + ({ opt: "ok", cri: "al", muy: "ma" }[d.med] || "gr") + '">' + esc(v) + "</span>"; } },
        { k: "espera", t: "Espera", n: true, f: function (v) { return mmss(v); } },
        { k: "nivel", t: "Nivel de servicio", n: true, f: function (v) { return v == null ? "—" : '<span class="pill ' + (v * 100 >= META_SERVICIO ? "ok" : "ma") + '">' + Math.round(v * 100) + "%</span>"; } },
        { k: "demanda", t: "% Demanda", n: true, f: function (v) { return v == null ? "—" : Math.round(v * 100) + "%"; } },
        { k: "agenda", t: "% Agenda", n: true, f: function (v) { return v == null ? "—" : Math.round(v * 100) + "%"; } },
        { k: "asesPlanta", t: "Contratados", n: true, f: function (v) { return v == null ? "—" : mil(v); } },
        { k: "asesOAA", t: "Conectados", n: true, f: function (v) { return v == null ? "—" : mil(v); } },
        { k: "disp", t: "Disponibilidad", n: true, f: function (v) { return v == null ? "—" : Math.round(v * 100) + "%"; } },
        { k: "diasNov", t: "Días con novedad", n: true, f: function (v) { return v == null ? "—" : mil(v); } },
        { k: "afiMuni", t: "Afiliados del municipio", n: true, f: function (v) { return v == null ? "—" : mil(v); } }
      ],
      buscar: function (d) { return norm([d.oficina, d.muni, d.deptoTxt, d.zonal, d.regional, d.tipo, T.MESES_L[d.mesN - 1]].join(" ")); }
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
      { campo: "mes", todos: "Todos", orden: function (a, b) { return a - b; }, bonito: function (v) { return T.MESES_L[+v - 1] || v; } },
      /* de lo más grande a lo más pequeño; cada lista solo ofrece lo que existe con lo ya elegido */
      { campo: "regional", todos: "Todas", cascada: true },
      { campo: "zonal", todos: "Todas", cascada: true },
      { campo: "deptoTxt", todos: "Todos", cascada: true },
      { campo: "muniK", todos: "Todos", cascada: true,
        bonito: function (v) { return MUNI_LBL[v] || v; },
        orden: function (a, b) { return (MUNI_LBL[a] || a).localeCompare(MUNI_LBL[b] || b, "es"); } },
      /* varios tipos a la vez */
      { campo: "tipo", todos: "Todos", multiple: true,
        orden: function (a, b) { var i = ORDEN_TIPO.indexOf(a), j = ORDEN_TIPO.indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); },
        bonito: function (v) { return TIPOS[v] || v; },
        resumen: function (sel) { return sel.length <= 3 ? sel.join(" + ") : sel.length + " tipos de oficina"; } },
      { campo: "medTxt", todos: "Todos" }
    ],
    defecto: function () { return { mes: "" }; },
    pintar: { 1: tab1, 2: tab2, 3: tab3, 4: tab4, 5: tab5, 6: tab6 },
    alcance: function (f, total, hay, F) {
      if (F.mes) return "Viendo " + mil(f.length) + " oficinas · " + T.MESES_L[+F.mes - 1].toLowerCase();
      var ms = mesesDe(f);
      return "Viendo " + mil(porOficina(f).length) + " oficinas · todos los meses" + (ms.length ? " (" + T.MESES_L[ms[0] - 1].toLowerCase() + " a " + T.MESES_L[ms[ms.length - 1] - 1].toLowerCase() + ")" : "") +
        " · los totales suman los meses y los porcentajes y promedios se promedian";
    },
    exportar: {
      archivo: "capacidad-operativa-dep.csv",
      cols: [{ k: "mes", t: "Mes" }, { k: "oficina", t: "Oficina" }, { k: "muni", t: "Municipio" }, { k: "deptoTxt", t: "Departamento" },
             { k: "regional", t: "Regional" }, { k: "zonal", t: "Zonal" }, { k: "tipo", t: "Tipo de oficina" }, { k: "visitas", t: "Visitas" }, { k: "capMes", t: "Capacidad" },
             { k: "uso", t: "Uso de capacidad" }, { k: "medTxt", t: "Nivel de capacidad" }, { k: "nivel", t: "Nivel de servicio" },
             { k: "asesPlanta", t: "Asesores de planta" }, { k: "disp", t: "Disponibilidad operativa" }]
    }
  });

  /* para las presentaciones (tablero-capacidad-ppt.js) */
  window.CAP_DEP = { calc: calc, calcNov: calcNov, novFiltradas: novFiltradas, mesSel: mesSel, grupos: grupos, pond: pond,
    mmss: mmss, NIVELES: NIVELES, TIPOS: TIPOS, COLOR_TIPO: COLOR_TIPO, META_SERVICIO: META_SERVICIO, NOV: function () { return NOV; },
    anterior: anterior, mesesDe: mesesDe, variacion: variacion, ctx: CTX, AFI: function () { return AFI; },
    vista: vista, varios: varios, periodo: periodo, nMeses: nMeses };
})();
