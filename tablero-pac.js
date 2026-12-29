/* ============================================================
   TABLERO DE PAC: VISITAS Y CARACTERIZACIÓN DE AFILIADOS
   Dirección de Experiencia Presencial · Nueva EPS

   Los datos vienen de datos-pac-2026.js (base de visitas PAC 2026,
   enero a noviembre). El archivo central todavía no trae PAC: aquí
   solo sirve para abrir el tablero, igual que en los demás.

   Una visita es un turno atendido. Un afiliado se cuenta una sola
   vez aunque venga varias veces (se usa un número al azar, sin
   documento ni nombre).

   Cuando exista la base mensual en SharePoint: se trae con una
   consulta al central y aquí solo cambia mapear().
   ============================================================ */
(function () {
  "use strict";
  var T = window.TableroDEP;
  var $ = T.$, esc = T.esc, mil = T.mil, norm = T.norm, pct = T.pct, pctTxt = T.pctTxt, titulo = T.titulo;
  var P = window.PAC_2026;

  /* ========================= CONFIG ========================= */
  /* el central solo activa el tablero: basta con que traiga el portafolio */
  var HOJAS = [
    { id: "central", etiqueta: "Archivo central (activa el tablero)", requerida: true,
      nombres: ["Tabla Portafolio", "Base Portafolio Actual"],
      columnas: ["REGIONAL_NEPS"] }
  ];

  var DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  var DIAS_C = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  /* el grupo etario tal como viene en la base, en orden de edad */
  var ORDEN_GR = ["Z", "MILLENNIALS", "X", "BABY BOOMERS", "MADURA", "GI", "SIN"];
  function ordenGr(a, b) {
    function p(s) { var n = norm(s); for (var i = 0; i < ORDEN_GR.length; i++) if (n.indexOf(ORDEN_GR[i]) === 0) return i; return 9; }
    return p(a) - p(b);
  }
  var C_FILA = { "PAC": "#2A9D8F", "Preferencial": "#E07A3F" };
  var C_REG = { "Contributivo": "#2F6FA8", "Subsidiado": "#8E5BA6", "Sin dato": "#B7C0CE", "No Afiliado": "#C0392B" };
  var EDADES = [[0, 17, "0 a 17"], [18, 29, "18 a 29"], [30, 44, "30 a 44"], [45, 59, "45 a 59"], [60, 69, "60 a 69"], [70, 79, "70 a 79"], [80, 200, "80 o más"]];

  /* ========================= DATOS ========================= */
  function bonitoTexto(s) {
    if (!s) return "Sin dato";
    return s === s.toUpperCase() ? titulo(s) : s;
  }
  function mapear() {
    if (!P) throw new Error("No se encontraron los datos de PAC (datos-pac-2026.js).");
    var c = P.col, d = P.dic, n = P.filas, out = new Array(n);
    var dic = {};
    Object.keys(d).forEach(function (k) { dic[k] = d[k].map(bonitoTexto); });
    for (var i = 0; i < n; i++) {
      var dep = d.dep[c.dep[i]];
      out[i] = {
        mes: String(c.m[i]), mesN: c.m[i], dow: c.dow[i], hora: c.h[i],
        regional: dic.reg[c.reg[i]], zonal: dic.zon[c.zon[i]], depto: dep, deptoTxt: T.depBonito(dep), depMapa: T.depMapa(dep),
        muni: dic.mun[c.mun[i]], oficina: dic.of[c.of[i]], fila: d.fila[c.fila[i]],
        serv: dic.serv[c.serv[i]], sub: dic.sub[c.sub[i]], regA: dic.regA[c.regA[i]], doc: d.doc[c.doc[i]],
        edad: c.edad[i] >= 0 ? c.edad[i] : null, gr: d.gr[c.gr[i]], am: c.am[i] === 1,
        esp: c.esp[i] >= 0 ? c.esp[i] : null, ate: c.ate[i] >= 0 ? c.ate[i] : null, e15: c.e15[i] === 1, sus: c.sus[i] === 1,
        res: c.res[i], resDep: d.resDep[c.resDep[i]], ips: dic.ips[c.ips[i]], a: c.a[i]
      };
    }
    return out;
  }

  /* ========================= CÁLCULOS ========================= */
  function prom(f, campo) { var s = 0, k = 0; f.forEach(function (d) { if (d[campo] != null) { s += d[campo]; k++; } }); return k ? s / k : null; }
  function mediana(arr) { if (!arr.length) return null; arr = arr.slice().sort(function (a, b) { return a - b; }); var m = arr.length >> 1; return arr.length % 2 ? arr[m] : (arr[m - 1] + arr[m]) / 2; }
  /* un afiliado por fila: su primera visita del período (edad, régimen, grupo) y cuántas veces vino */
  function afiliados(f) {
    var m = {};
    f.forEach(function (d) { var x = m[d.a]; if (!x) { m[d.a] = { d: d, n: 1, ofs: {} }; m[d.a].ofs[d.oficina] = 1; } else { x.n++; x.ofs[d.oficina] = 1; } });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  function calc(f) {
    var af = afiliados(f), vuelven = af.filter(function (x) { return x.n > 1; }).length;
    var e15 = 0, conEsp = 0; f.forEach(function (d) { if (d.esp != null) { conEsp++; if (d.e15) e15++; } });
    return {
      vis: f.length, af: af.length, vuelven: vuelven, porAf: af.length ? f.length / af.length : 0,
      am: af.filter(function (x) { return x.d.am; }).length,
      esp: prom(f, "esp"), espMed: mediana(f.filter(function (d) { return d.esp != null; }).map(function (d) { return d.esp; })),
      ate: prom(f, "ate"), e15: conEsp ? e15 / conEsp * 100 : null, sus: f.filter(function (d) { return d.sus; }).length,
      oficinas: Object.keys(f.reduce(function (o, d) { o[d.oficina] = 1; return o; }, {})).length, lista: af
    };
  }
  function mmss(s) {
    if (s == null) return "—";
    s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return h ? h + " h " + String(m).padStart(2, "0") + " min" : m + ":" + String(x).padStart(2, "0") + "<small> min</small>";
  }
  function minTxt(s) { return s == null ? "—" : Math.round(s / 60) + " min"; }
  function periodo(ctx) {
    if (ctx.filtro.mes) return T.MESES_L[+ctx.filtro.mes - 1].toLowerCase();
    var ms = {}; ctx.base(["mes"]).forEach(function (d) { ms[d.mesN] = 1; });
    var l = Object.keys(ms).map(Number).sort(function (a, b) { return a - b; });
    if (!l.length) return "el período";
    return l.length === 1 ? T.MESES_L[l[0] - 1].toLowerCase() : T.MESES_L[l[0] - 1].toLowerCase() + " a " + T.MESES_L[l[l.length - 1] - 1].toLowerCase();
  }
  function porMes(f, filtro) {
    return T.MESES.map(function (x, i) { var n = f.filter(function (d) { return d.mesN === i + 1 && (!filtro || filtro(d)); }).length; return n || null; });
  }
  function grupos(f, campo) {
    var m = {}; f.forEach(function (d) { var k = d[campo] || "Sin dato"; (m[k] = m[k] || []).push(d); });
    return Object.keys(m).map(function (k) { return { k: k, f: m[k] }; });
  }
  function partesDe(lista, campo, partes) {
    var p = {}; lista.forEach(function (d) { var k = d[campo]; p[k] = (p[k] || 0) + 1; });
    return p;
  }
  function rangoEdad(e) { if (e == null) return null; for (var i = 0; i < EDADES.length; i++) if (e >= EDADES[i][0] && e <= EDADES[i][1]) return EDADES[i][2]; return null; }

  /* ===================== 1. ¿CÓMO VAMOS? ===================== */
  function tab1(f, ctx) {
    var c = calc(f), per = periodo(ctx);
    T.kpis($("k1"), [
      { n: mil(c.vis), t: "Visitas atendidas", d: "turnos PAC de " + per, ico: "gente" },
      { n: mil(c.af), t: "Afiliados distintos", d: "cada uno se cuenta una vez", c: "c" },
      { n: c.porAf.toFixed(1).replace(".", ","), t: "Visitas por afiliado", d: "en promedio", c: "d" },
      { n: Math.round(pct(c.vuelven, c.af)) + "<small>%</small>", t: "Volvieron", d: mil(c.vuelven) + " afiliados vinieron más de una vez", c: "b", ico: "reloj" },
      { n: mil(c.oficinas), t: "Oficinas con atención PAC", d: "con al menos una visita", ico: "obra" }
    ]);
    var fm = ctx.base(["mes"]);
    T.columnas($("col1"), {
      etiquetas: T.MESES, etiquetasLargas: T.MESES_L, leyenda: true, valores: false,
      barras: [{ n: "Fila PAC", c: C_FILA.PAC, v: porMes(fm, function (d) { return d.fila === "PAC"; }) },
               { n: "Fila preferencial", c: C_FILA.Preferencial, v: porMes(fm, function (d) { return d.fila === "Preferencial"; }) }]
    });
    T.dona($("d1"), T.agrupar(f, "fila").map(function (x) { return { l: x.k === "PAC" ? "Fila PAC" : "Preferencial", v: x.v, c: C_FILA[x.k] }; }), "visitas");
    var veces = { "1 vez": 0, "2 veces": 0, "3 a 5 veces": 0, "6 o más": 0 };
    c.lista.forEach(function (x) { veces[x.n === 1 ? "1 vez" : (x.n === 2 ? "2 veces" : (x.n <= 5 ? "3 a 5 veces" : "6 o más"))]++; });
    T.barras($("b1"), Object.keys(veces).map(function (k) { return { k: k, v: veces[k] }; }).filter(function (x) { return x.v; }), "#2A9D8F",
      function (v) { return mil(v) + " · " + Math.round(pct(v, c.af)) + "%"; });
  }

  /* ===================== 2. ¿QUIÉNES VIENEN? ===================== */
  function tab2(f, ctx) {
    var c = calc(f), af = c.lista.map(function (x) { return x.d; });
    var edades = af.filter(function (d) { return d.edad != null; }).map(function (d) { return d.edad; });
    var sinEdad = af.length - edades.length;
    var gr = T.agrupar(af, "gr").sort(function (a, b) { return ordenGr(a.k, b.k); });
    var mayor = gr.slice().filter(function (x) { return !/SIN INFORMACION/.test(norm(x.k)); }).sort(function (a, b) { return b.v - a.v; })[0];
    T.kpis($("k2"), [
      { n: Math.round(pct(c.am, c.af)) + "<small>%</small>", t: "Adultos mayores", d: mil(c.am) + " de " + mil(c.af) + " afiliados", ico: "gente" },
      { n: edades.length ? Math.round(mediana(edades)) + "<small> años</small>" : "—", t: "Edad mediana", d: "la mitad tiene menos de esa edad", c: "c" },
      { n: mayor ? esc(mayor.k.split(" - ")[0]) : "—", t: "Generación que más viene", d: mayor ? Math.round(pct(mayor.v, c.af)) + "% · " + esc(mayor.k.split(" - ")[1] || "") : "", c: "d" },
      { n: mil(sinEdad), t: "Sin edad en la base", d: Math.round(pct(sinEdad, c.af)) + "% de los afiliados", c: sinEdad ? "b" : "ok" }
    ]);
    var r = {}; EDADES.forEach(function (e) { r[e[2]] = 0; });
    af.forEach(function (d) { var k = rangoEdad(d.edad); if (k) r[k]++; });
    T.columnas($("col2"), { etiquetas: EDADES.map(function (e) { return e[2]; }), valores: true,
      barras: [{ n: "Afiliados", c: "#2A9D8F", v: EDADES.map(function (e) { return r[e[2]] || null; }) }] });
    T.barras($("b2"), gr, function (x) { return /SIN/.test(norm(x.k)) ? "#B7C0CE" : "#2F6FA8"; }, function (v) { return mil(v) + " · " + Math.round(pct(v, c.af)) + "%"; });
    T.dona($("d2"), T.agrupar(af, "regA").map(function (x) { return { l: x.k, v: x.v, c: C_REG[x.k] || "#7E8CA0" }; }), "afiliados");
    T.barras($("b2b"), T.agrupar(af, "doc"), "#8E5BA6", function (v) { return mil(v) + " · " + pctTxt(pct(v, c.af)); });
    /* qué piden según la edad */
    var top = T.agrupar(f, "serv").slice(0, 5).map(function (x) { return x.k; });
    var tonos = ["#2A9D8F", "#2F6FA8", "#E07A3F", "#8E5BA6", "#C0392B", "#B7C0CE"];
    var partes = top.map(function (k, i) { return { k: k, l: k, c: tonos[i] }; }).concat([{ k: "_otros", l: "Otros", c: tonos[5] }]);
    T.apiladas($("a2"), EDADES.map(function (e) {
      var p = {}; f.forEach(function (d) { if (rangoEdad(d.edad) !== e[2]) return; var k = top.indexOf(d.serv) >= 0 ? d.serv : "_otros"; p[k] = (p[k] || 0) + 1; });
      return { k: e[2] + " años", p: p };
    }).filter(function (x) { return Object.keys(x.p).length; }), partes, { porcentaje: true, pie: function (x, t) { return mil(t) + "<small>visitas</small>"; } });
  }

  /* ===================== 3. ¿DÓNDE? ===================== */
  function tab3(f, ctx) {
    var c = calc(f);
    var conRes = f.filter(function (d) { return d.res >= 0; }), fuera = conRes.filter(function (d) { return d.res === 0; }).length;
    var ofi = T.agrupar(f, "oficina");
    var reg = T.agrupar(f, "regional");
    T.kpis($("k3"), [
      { n: ofi[0] ? esc(ofi[0].k) : "—", t: "Oficina con más visitas", d: ofi[0] ? mil(ofi[0].v) + " · " + Math.round(pct(ofi[0].v, c.vis)) + "% del total" : "", ico: "obra" },
      { n: reg[0] ? esc(reg[0].k) : "—", t: "Regional con más visitas", d: reg[0] ? Math.round(pct(reg[0].v, c.vis)) + "% del total" : "", c: "c" },
      { n: conRes.length ? Math.round(pct(fuera, conRes.length)) + "<small>%</small>" : "—", t: "Vienen de otro municipio", d: mil(fuera) + " visitas de afiliados que viven fuera del municipio de la oficina", c: "d" },
      { n: Math.round(pct(ofi.slice(0, 5).reduce(function (s, x) { return s + x.v; }, 0), c.vis)) + "<small>%</small>", t: "En las 5 oficinas más visitadas", d: "concentración de la demanda", c: "b" }
    ]);
    /* el mapa no se filtra por departamento: así se puede elegir otro */
    var fm = ctx.base(["deptoTxt"]), v = {};
    fm.forEach(function (d) { if (d.depMapa) v[d.depMapa] = (v[d.depMapa] || 0) + 1; });
    var selDep = []; if (ctx.filtro.deptoTxt) ctx.datos().forEach(function (d) { if (d.deptoTxt === ctx.filtro.deptoTxt && d.depMapa && selDep.indexOf(d.depMapa) < 0) selDep.push(d.depMapa); });
    T.mapa($("m3"), v, {
      sel: selDep, escala: ["#E6F4F1", "#BFE3DC", "#8FCEC3", "#5BB5A7", "#2A9D8F", "#1C6F65"],
      etiqueta: function (val) { return mil(val) + " visitas"; },
      alClic: function (dm) { var r = null; ctx.datos().forEach(function (d) { if (d.depMapa === dm) r = d.deptoTxt; }); if (r) ctx.ponerFiltro("deptoTxt", r); }
    });
    T.barras($("b3"), ofi.slice(0, 15), "#2A9D8F", function (x) { return mil(x) + " · " + Math.round(pct(x, c.vis)) + "%"; });
    T.apiladas($("a3"), grupos(f, "regional").sort(function (a, b) { return b.f.length - a.f.length; }).map(function (g) { return { k: g.k, p: partesDe(g.f, "fila") }; }),
      [{ k: "PAC", l: "Fila PAC", c: C_FILA.PAC }, { k: "Preferencial", l: "Preferencial", c: C_FILA.Preferencial }]);
    var rd = T.agrupar(conRes.filter(function (d) { return d.res === 0; }), "resDep").slice(0, 10);
    T.barras($("b3b"), rd, "#E07A3F", function (x) { return mil(x) + " visitas"; });
  }

  /* ===================== 4. ¿A QUÉ VIENEN? ===================== */
  function tab4(f, ctx) {
    var c = calc(f), sv = T.agrupar(f, "serv"), sb = T.agrupar(f, "sub");
    var ips = T.agrupar(f.filter(function (d) { return d.ips !== "Sin dato"; }), "ips");
    T.kpis($("k4"), [
      { n: sv[0] ? esc(sv[0].k) : "—", t: "Servicio más pedido", d: sv[0] ? Math.round(pct(sv[0].v, c.vis)) + "% de las visitas" : "", ico: "lupa" },
      { n: sb[0] ? esc(sb[0].k) : "—", t: "Trámite más frecuente", d: sb[0] ? mil(sb[0].v) + " visitas" : "", c: "c" },
      { n: mil(sb.length), t: "Trámites distintos", d: "subservicios con al menos una visita", c: "d" },
      { n: mil(c.sus), t: "Turnos suspendidos", d: Math.round(pct(c.sus, c.vis)) + "% de las visitas, marcados así en la base", c: "b" }
    ]);
    var tonos = ["#2A9D8F", "#2F6FA8", "#E07A3F", "#8E5BA6", "#C0392B", "#6B8E23", "#C77D2E", "#B7C0CE"];
    var top = sv.slice(0, 7), resto = sv.slice(7).reduce(function (s, x) { return s + x.v; }, 0);
    T.dona($("d4"), top.map(function (x, i) { return { l: x.k, v: x.v, c: tonos[i] }; }).concat(resto ? [{ l: "Otros", v: resto, c: tonos[7] }] : []), "visitas");
    T.barras($("b4"), sb.slice(0, 15), "#2F6FA8", function (x) { return mil(x) + " · " + pctTxt(pct(x, c.vis)); });
    T.barras($("b4b"), ips.slice(0, 10), "#8E5BA6", function (x) { return mil(x) + " visitas"; });
  }

  /* ===================== 5. ¿CUÁNTO ESPERAN? ===================== */
  function tab5(f, ctx) {
    var c = calc(f);
    T.kpis($("k5"), [
      { n: mmss(c.esp), t: "Espera promedio", d: "desde que pide el turno hasta que lo llaman · mediana " + minTxt(c.espMed), ico: "reloj" },
      { n: c.e15 == null ? "—" : Math.round(c.e15) + "<small>%</small>", t: "Esperaron 15 min o menos", d: "según la base de visitas", c: c.e15 != null && c.e15 >= 70 ? "ok" : "m" },
      { n: mmss(c.ate), t: "Atención promedio", d: "duración del turno con el asesor", c: "c" },
      { n: mmss(prom(f.filter(function (d) { return d.am; }), "esp")), t: "Espera de adultos mayores", d: "frente a " + minTxt(prom(f.filter(function (d) { return !d.am; }), "esp")) + " de los demás", c: "d" }
    ]);
    var horas = []; for (var h = 6; h <= 18; h++) horas.push(h);
    T.columnas($("col5"), {
      etiquetas: horas.map(function (h) { return h + "h"; }), etiquetasLargas: horas.map(function (h) { return "De " + h + ":00 a " + h + ":59"; }), valores: false, leyenda: true,
      barras: [{ n: "Visitas que llegan", c: "#2A9D8F", v: horas.map(function (h) { var n = f.filter(function (d) { return d.hora === h; }).length; return n || null; }) }]
    });
    T.barras($("b5"), DIAS.map(function (dn, i) { return { k: dn, v: f.filter(function (d) { return d.dow === i; }).length }; }).filter(function (x) { return x.v; }), "#2F6FA8",
      function (x) { return mil(x) + " · " + Math.round(pct(x, c.vis)) + "%"; });
    var of = grupos(f, "oficina").filter(function (g) { return g.f.length >= 30; }).map(function (g) {
      var k = calc(g.f); return { k: g.k, v: Math.round(k.esp / 60), tip: mil(g.f.length) + " visitas · " + Math.round(k.e15) + "% esperó 15 min o menos" };
    }).sort(function (a, b) { return b.v - a.v; }).slice(0, 12);
    T.barras($("b5b"), of, function (x) { return x.v > 15 ? "#C0392B" : "#2E8B57"; }, function (x) { return x + " min"; });
  }

  /* ===================== 6. OFICINA POR OFICINA ===================== */
  var pintarTabla = null;
  function tab6(f) {
    var filas = grupos(f, "oficina").map(function (g) {
      var k = calc(g.f), d0 = g.f[0], sv = T.agrupar(g.f, "serv")[0];
      var eds = k.lista.map(function (x) { return x.d.edad; }).filter(function (e) { return e != null; });
      return { oficina: g.k, muni: d0.muni, deptoTxt: d0.deptoTxt, regional: d0.regional, visitas: k.vis, af: k.af,
        vuelven: Math.round(pct(k.vuelven, k.af)), am: Math.round(pct(k.am, k.af)), edad: eds.length ? Math.round(mediana(eds)) : null,
        pref: Math.round(pct(g.f.filter(function (d) { return d.fila === "Preferencial"; }).length, k.vis)),
        esp: k.esp, e15: k.e15, servTop: sv ? sv.k : "" };
    });
    if (!pintarTabla) pintarTabla = T.tabla({
      th: "th6", tb: "tb6", pie: "pie6", buscador: "buscar6", orden: "visitas",
      cols: [
        { k: "oficina", t: "Oficina" }, { k: "muni", t: "Municipio" }, { k: "deptoTxt", t: "Departamento" }, { k: "regional", t: "Regional" },
        { k: "visitas", t: "Visitas", n: true }, { k: "af", t: "Afiliados", n: true },
        { k: "vuelven", t: "Volvieron", n: true, f: function (v) { return v + "%"; } },
        { k: "am", t: "Adultos mayores", n: true, f: function (v) { return v + "%"; } },
        { k: "edad", t: "Edad mediana", n: true, f: function (v) { return v == null ? "—" : v + " años"; } },
        { k: "pref", t: "Fila preferencial", n: true, f: function (v) { return v + "%"; } },
        { k: "esp", t: "Espera promedio", n: true, f: function (v) { return v == null ? "—" : Math.round(v / 60) + " min"; } },
        { k: "e15", t: "Espera ≤ 15 min", n: true, f: function (v) { return v == null ? "—" : '<span class="pill ' + (v >= 70 ? "ok" : "ma") + '">' + Math.round(v) + "%</span>"; } },
        { k: "servTop", t: "Servicio más pedido" }
      ],
      buscar: function (d) { return norm([d.oficina, d.muni, d.deptoTxt, d.regional, d.servTop].join(" ")); }
    });
    pintarTabla(filas);
  }

  /* ========================= MONTAJE ========================= */
  var CTX = T.montar({
    clave: "pac", hojas: HOJAS,
    nombre: "Tablero de PAC",
    nombresPestanas: ["¿Cómo vamos?", "¿Quiénes vienen?", "¿Dónde?", "¿A qué vienen?", "¿Cuánto esperan?", "Oficina por oficina"],
    tonos: [{ c: "#2A9D8F", t: "#EAF6F4" }, { c: "#2F6FA8", t: "#EFF5FB" }, { c: "#2E8B8B", t: "#EDF7F7" },
            { c: "#8E5BA6", t: "#F7F1FA" }, { c: "#C77D2E", t: "#FCF4EA" }, { c: "#B04A6E", t: "#FBF0F4" }],
    mapear: mapear,
    filtros: [
      { campo: "mes", todos: "Todos los meses", orden: function (a, b) { return a - b; }, bonito: function (v) { return T.MESES_L[+v - 1] || v; } },
      { campo: "regional", todos: "Todas las regionales" },
      { campo: "deptoTxt", todos: "Todos los departamentos" },
      { campo: "oficina", todos: "Todas las oficinas" },
      { campo: "fila", todos: "Todas las filas", bonito: function (v) { return v === "PAC" ? "Fila PAC" : "Fila preferencial"; } },
      { campo: "gr", todos: "Todos los grupos de edad", orden: ordenGr }
    ],
    defecto: function () { return { mes: "" }; },
    pintar: { 1: tab1, 2: tab2, 3: tab3, 4: tab4, 5: tab5, 6: tab6 },
    alcance: function (f, total) {
      var a = {}; f.forEach(function (d) { a[d.a] = 1; });
      return "Viendo " + mil(f.length) + " de " + mil(total) + " visitas · " + mil(Object.keys(a).length) + " afiliados · base de visitas PAC 2026 (" + P.corte + ")";
    },
    exportar: {
      archivo: "visitas-pac-2026.csv",
      cols: [{ k: "mes", t: "Mes" }, { k: "regional", t: "Regional" }, { k: "deptoTxt", t: "Departamento" }, { k: "muni", t: "Municipio" },
             { k: "oficina", t: "Oficina" }, { k: "fila", t: "Fila" }, { k: "serv", t: "Servicio" }, { k: "sub", t: "Trámite" },
             { k: "regA", t: "Régimen del afiliado" }, { k: "edad", t: "Edad" }, { k: "gr", t: "Grupo etario" },
             { k: "esp", t: "Espera (segundos)" }, { k: "ate", t: "Atención (segundos)" }]
    }
  });
  window.PAC_DEP = { ctx: CTX, calc: calc, prom: prom, mediana: mediana, mmss: mmss, minTxt: minTxt, periodo: periodo, porMes: porMes, grupos: grupos, rangoEdad: rangoEdad, ordenGr: ordenGr, EDADES: EDADES, DIAS: DIAS };
})();
