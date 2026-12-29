/* ============================================================
   PROYECTOS · DIAPOSITIVAS DE CADA PESTAÑA
   Usa los mismos cálculos del tablero; el diseño lo pone
   tablero-ppt.js.
   ============================================================ */
(function () {
  "use strict";
  var K = window.PRY_DEP, T = window.TableroDEP;
  if (!K) return;
  var mil = T.mil, NAV = "0B2E6F", TE = "00A6A5", RO = "C0392B", CR = "AB1036", MO = "683065";
  function av(d) { return d.avPct; }
  function pc(v) { return Math.round(v) + "%"; }
  function p0(a, b) { return pc(T.pct(a, b)); }
  function k(l) { return l.map(function (x) { return x.k; }); }
  function v(l) { return l.map(function (x) { return x.v; }); }
  function mapa(f) { var m = {}; f.forEach(function (d) { if (d.depMapa) m[d.depMapa] = (m[d.depMapa] || 0) + 1; }); return { tipo: "mapa", valores: m, escala: ["E3F4F4", "B5E1E0", "7DCAC9", "3FB3B2", "0E7F86", "132847"] }; }
  function det(g) { return [{ n: "Detenidos (ANS vencido)", v: g.map(function (x) { return K.detenidos(x.f).det; }) }, { n: "Al día", v: g.map(function (x) { return K.detenidos(x.f).dia; }) }]; }
  function avance(g) { return g.map(function (x) { return { k: x.k, v: Math.round(K.prom(x.f, av)) }; }).sort(function (a, b) { return b.v - a.v; }); }
  function est(d) { return { t: !d.prox ? "Terminado" : d.vencido ? "Detenido" : "Al día", bold: true, color: d.vencido ? RO : "2E8B57" }; }
  function dias(d) { return d.diasH == null ? "—" : mil(d.diasH) + (d.ans != null ? " / " + mil(d.ans) : ""); }
  function corta(s, n) { s = String(s || "—"); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  var PPT = {};

  PPT[7] = function (f, ctx) {
    var ti = K.grupos(f, "tipoProy"), re = f.filter(function (d) { return d.req; }), op = K.cuenta(f, function (d) { return d.opera; }), H = [["hTh", "Personal contratado"], ["hCon", "Contrato del local"], ["hPc", "Computador corporativo"], ["hNet", "Internet corporativo"]], MH = K.MODELOS.map(function (m) { return { k: m.hoy, f: f.filter(function (d) { return d.modHoy === m.k; }) }; }).filter(function (x) { return x.f.length; });
    function parte(q) { return H.map(function (h) { return K.cuenta(f, function (d) { return d[h[0]] === q; }); }); }
    return [
      { titulo: "¿Qué vamos a hacer?", sub: "Proyectos de la red presencial", kpis: [{ n: mil(f.length), t: "Proyectos" }, { n: mil(f.reduce(function (s, d) { return s + d.pob; }, 0)), t: "Afiliados impactados", c: "c" }, { n: pc(K.prom(f, av)), t: "Avance general", d: "promedio de las 6 fases", c: "d" }, { n: mil(op), t: "Oficinas que ya operan", c: "ok" }, { n: mil(re.length), t: "Con requerimiento de entes", d: p0(re.length, f.length), c: "m" }],
        izq: { tipo: "tabla", titulo: "Por tipo de proyecto", cols: ["Tipo de proyecto", "Proyectos", "Afiliados", "Avance promedio"], anchos: [0.46, 0.16, 0.2, 0.18], filas: ti.map(function (g) { return [g.k, mil(g.f.length), mil(g.f.reduce(function (s, d) { return s + d.pob; }, 0)), pc(K.prom(g.f, av))]; }) } },
      { titulo: "Dónde se hacen", sub: "Proyectos por departamento", izq: mapa(f), tituloLectura: "Departamentos con más proyectos", lectura: K.grupos(f, "deptoTxt").slice(0, 7).map(function (g) { return g.k + ": " + mil(g.f.length) + ", " + pc(K.prom(g.f, av)) + " de avance"; }) },
      { titulo: "Lo que hay hoy y lo que habrá", sub: "Modelo actual frente al modelo a desarrollar, y con qué cuentan", izq: { tipo: "apilada", titulo: "Modelo a desarrollar, según el de hoy", cats: MH.map(function (x) { return x.k.replace("Hoy: ", ""); }), colores: K.MODELOS.map(function (m) { return m.c.slice(1); }), series: K.MODELOS.map(function (m) { return { n: m.l, v: MH.map(function (x) { return K.cuenta(x.f, function (d) { return d.modFut === m.k; }) || null; }) }; }) },
        der: { tipo: "apilada", titulo: "Con qué cuentan", cats: H.map(function (h) { return h[1]; }), colores: [TE, "E0A030", "B9C2D0"], series: [{ n: "Listo", v: parte(1) }, { n: "En proceso", v: parte(2) }, { n: "Falta", v: parte(3) }] } }
    ];
  };
  PPT[8] = function (f) {
    var F = K.fases(), act = f.filter(function (d) { return d.prox; }), ar = K.grupos(act, "proxResp"), rg = avance(K.grupos(f, "regional")), eo = K.grupos(f, "estOf"), fa = F.map(function (x, i) { return { k: x.corto + " · " + x.corta, v: Math.round(K.prom(f, function (d) { return d.fases[i] * 100; })), n: K.cuenta(f, function (d) { return d.faseAct === x.fase; }) }; });
    return [
      { titulo: "¿Cómo avanzamos?", sub: "Avance promedio de cada fase", izq: { tipo: "col", titulo: "Avance por fase (%)", cats: k(fa), pct: true, max: 100, series: [{ n: "Avance", v: v(fa) }], colores: [NAV] }, tituloLectura: "Proyectos en cada fase", lectura: fa.map(function (x) { return x.k + ": " + mil(x.n); }) },
      { titulo: "Quién tiene el próximo paso", sub: "Área responsable del hito que sigue", izq: { tipo: "barra", titulo: "Proyectos por área", cats: k(ar), corte: 40, series: [{ n: "Proyectos", v: ar.map(function (g) { return g.f.length; }) }], colores: [CR] }, der: { tipo: "barra", titulo: "Avance por regional (%)", cats: k(rg), pct: true, max: 100, series: [{ n: "Avance", v: v(rg) }], colores: [TE] } },
      { titulo: "Estado de las oficinas", sub: "Según el último hito registrado", izq: { tipo: "dona", titulo: "Oficinas", cats: k(eo), colores: eo.map(function (g) { return g.k === "Aún no opera" ? "B9C2D0" : /sin/.test(g.k) ? "2E8B57" : "E0A030"; }), series: [{ n: "Oficinas", v: eo.map(function (g) { return g.f.length; }) }], centro: { n: mil(f.length), t: "oficinas" } }, lectura: eo.map(function (g) { return g.k + ": " + mil(g.f.length) + "."; }) }
    ];
  };
  PPT[9] = function (f) {
    var g = K.tablaCrono(f), F = K.fases(), l = [], i;
    function d1(q, n, t) { return { titulo: "¿Cuándo terminamos?", sub: "Avance de cada fase, de mayor a menor" + (t > 1 ? " (" + n + " de " + t + ")" : ""), izq: { tipo: "tabla", max: 13, cols: ["Proyecto", "Inicio"].concat(F.map(function (x) { return x.corto; }), ["Avance", "Fase actual", "Por cerrar"]), anchos: [0.23, 0.12, 0.07, 0.07, 0.07, 0.07, 0.07, 0.07, 0.07, 0.08, 0.08],
      filas: q.map(function (d) { return [d.muni + " (" + d.deptoTxt + ")", T.fechaTxt(d.fIni)].concat(d.fases.map(function (x) { return { t: pc(x * 100), color: x >= 1 ? "2E8B57" : x > 0 ? "B5791A" : "9AA6B6" }; }), [{ t: pc(d.avPct), bold: true }, d.faseN ? "Fase " + d.faseN : "Terminado", mil(d.pendTodos.length)]); }) } }; }
    var t = Math.ceil(g.length / 13); for (i = 0; i < g.length; i += 13) l.push(d1(g.slice(i, i + 13), i / 13 + 1, t));
    return l.length ? l : [{ titulo: "¿Cuándo terminamos?", sub: "Los proyectos de esta selección no tienen fecha de inicio", lectura: ["Sin fechas en la selección."] }];
  };
  PPT[2] = function (f) {
    var r = K.grupos(f, "regional"), F = K.fases(), d0 = K.grupos(f, "deptoTxt").slice(0, 14);
    return [
      { titulo: "¿Dónde están?", sub: "Proyectos por departamento", izq: mapa(f), tituloLectura: "Por regional", lectura: r.map(function (g) { return g.k + ": " + mil(g.f.length) + (g.f.length === 1 ? " proyecto, " : " proyectos, ") + pc(K.prom(g.f, av)) + " de avance"; }) },
      { titulo: "Detenidos y al día", sub: "Por departamento", izq: { tipo: "apilada", titulo: "Proyectos", cats: k(d0), series: det(d0), colores: [RO, TE] } },
      { titulo: "Avance por regional y fase", sub: "Promedio de sus proyectos", izq: { tipo: "tabla", cols: ["Regional", "Proyectos"].concat(F.map(function (x) { return x.corto + " " + x.corta; }), ["Total"]), filas: r.map(function (g) { return [g.k, mil(g.f.length)].concat(F.map(function (x, i) { return pc(K.prom(g.f, function (d) { return d.fases[i] * 100; })); }), [{ t: pc(K.prom(g.f, av)), bold: true }]); }) } }
    ];
  };
  PPT[3] = function (f) {
    var act = f.filter(function (d) { return d.prox; }), ar = K.grupos(act, "proxResp"), h = T.agrupar(act, "proxTxt").slice(0, 10), ve = f.filter(function (d) { return d.vencido; }).sort(function (a, b) { return b.exceso - a.exceso; }), cd = act.filter(function (d) { return d.diasH != null; });
    return [
      { titulo: "¿Qué los frena?", sub: "Hito en el que está cada proyecto", kpis: [{ n: ar[0] ? ar[0].k : "—", t: "Área con más proyectos esperando", d: ar[0] ? mil(ar[0].f.length) + " proyectos" : "" }, { n: mil(ve.length), t: "Fuera de ANS", d: "de " + mil(f.length), c: "m" }, { n: cd.length ? mil(K.prom(cd, function (d) { return d.diasH; })) : "—", t: "Días promedio en el hito actual", c: "d" }],
        izq: { tipo: "barra", titulo: "Hitos donde más se detienen", cats: k(h), corte: 60, series: [{ n: "Proyectos", v: v(h) }], colores: [RO] } },
      { titulo: "Área que debe gestionar", sub: "Detenidos y al día", izq: { tipo: "apilada", titulo: "Proyectos por área", cats: k(ar), corte: 40, series: det(ar), colores: [RO, TE] } },
      { titulo: "Los más atrasados", sub: "Proyectos con más días por encima del ANS", izq: { tipo: "tabla", max: 13, cols: ["Oficina", "Fase", "Hito detenido", "Área", "Días / ANS", "Avance"], anchos: [0.2, 0.08, 0.34, 0.18, 0.11, 0.09], filas: ve.length ? ve.slice(0, 13).map(function (d) { return [d.muni + " (" + d.deptoTxt + ")", "F" + d.faseN, corta(d.proxTxt, 60), d.proxResp, dias(d), pc(d.avPct)]; }) : [["Todos van a tiempo", "", "", "", "", ""]] } }
    ];
  };
  PPT[10] = function (f) {
    var a = K.grupos(f, "analista"), q = K.grupos(f, "arquitecto"), l = f.slice().sort(function (x, y) { return x.analista.localeCompare(y.analista) || y.vencido - x.vencido || x.avPct - y.avPct; });
    return [
      { titulo: "¿Quién los lleva?", sub: "Proyectos a cargo, detenidos y al día", izq: { tipo: "apilada", titulo: "Por analista", cats: k(a), series: det(a), colores: [RO, TE] }, der: { tipo: "apilada", titulo: "Por arquitecto", cats: k(q), series: det(q), colores: [RO, TE] } },
      { titulo: "Avance de cada responsable", sub: "Promedio de sus proyectos", izq: { tipo: "barra", titulo: "Analistas (%)", pct: true, max: 100, cats: k(avance(a)), series: [{ n: "Avance", v: v(avance(a)) }], colores: [NAV] }, der: { tipo: "barra", titulo: "Arquitectos (%)", pct: true, max: 100, cats: k(avance(q)), series: [{ n: "Avance", v: v(avance(q)) }], colores: [MO] } },
      { titulo: "Proyectos por responsable", sub: "Los 13 primeros de " + mil(l.length) + "; el detalle completo está en el tablero", izq: { tipo: "tabla", max: 13, cols: ["Oficina", "Analista", "Arquitecto", "Próximo hito", "Estado", "Avance"], anchos: [0.2, 0.16, 0.16, 0.3, 0.09, 0.09], filas: l.slice(0, 13).map(function (d) { return [d.muni + " (" + d.deptoTxt + ")", d.analista, d.arquitecto, corta(d.proxTxt, 52), est(d), pc(d.avPct)]; }) } }
    ];
  };
  PPT[4] = function (f) {
    var re = f.filter(function (d) { return d.req; }), o = T.agrupar(f, "origen"), e = T.agrupar(re, function (d) { return d.reqEnt && T.norm(d.reqEnt) !== "NO APLICA" ? K.bonito(d.reqEnt).replace("Suspersalud", "Supersalud") : "Sin entidad registrada"; }).slice(0, 10), so = f.filter(function (d) { return d.reqQue && T.norm(d.reqQue) !== "NO APLICA"; }).sort(function (a, b) { return b.planMej - a.planMej || String(b.reqAnio).localeCompare(String(a.reqAnio)); });
    return [
      { titulo: "¿Quién los pide?", sub: "Origen de los proyectos", kpis: [{ n: o[0] ? o[0].k : "—", t: "Origen más frecuente", d: o[0] ? mil(o[0].v) + " proyectos" : "" }, { n: mil(re.length), t: "Con requerimiento de ente", d: p0(re.length, f.length), c: "c" }, { n: mil(K.cuenta(f, function (d) { return d.planMej; })), t: "Asociados a un plan de mejora", c: "m" }],
        izq: { tipo: "dona", titulo: "Por origen", cats: k(o), series: [{ n: "Proyectos", v: v(o) }], centro: { n: mil(f.length), t: "proyectos" } }, der: { tipo: "barra", titulo: "Entidad que lo solicita", cats: k(e), corte: 40, series: [{ n: "Requerimientos", v: v(e) }], colores: ["C77D2E"] } },
      { titulo: "Lo que se solicita", sub: mil(so.length) + " proyectos con una solicitud registrada", izq: { tipo: "tabla", max: 13, cols: ["Municipio", "Qué solicita", "Entidad", "Año", "Avance"], anchos: [0.18, 0.4, 0.24, 0.08, 0.1], filas: so.length ? so.slice(0, 13).map(function (d) { return [d.muni, corta(d.reqQue, 70), corta(d.reqEnt, 40), d.reqAnio, pc(d.avPct)]; }) : [["Sin solicitudes en la selección", "", "", "", ""]] } }
    ];
  };
  PPT[11] = function (f) {
    var c = f.filter(function (d) { return d.hTh === 1; }), l = K.LUGARES.map(function (x) { return { k: x[0], v: K.cuenta(f, function (d) { return d.lugar === x[0]; }) }; }).filter(function (x) { return x.v; }), H = ["tCompu", "tInternet"];
    function p(q) { return H.map(function (h) { return K.cuenta(c, function (d) { return K.herr(d[h]) === q; }); }); }
    return [{ titulo: "¿Con qué trabajan?", sub: "Personal, lugar y herramientas", kpis: [{ n: mil(c.length), t: "Con personal contratado", d: "de " + mil(f.length) + " proyectos" }, { n: mil(p("c")[0]), t: "Con computador corporativo", d: "de los que tienen personal", c: "c" }, { n: mil(p("c")[1]), t: "Con internet corporativo", d: "de los que tienen personal", c: "d" }],
      izq: { tipo: "barra", titulo: "Dónde trabajan hoy", cats: k(l), corte: 40, series: [{ n: "Proyectos", v: v(l) }], colores: [TE] },
      der: { tipo: "apilada", titulo: "Herramientas de los que tienen personal", cats: ["Computador", "Internet"], colores: [TE, "E0A030", MO, "B9C2D0"], series: [{ n: "Corporativo", v: p("c") }, { n: "Personal", v: p("p") }, { n: "De prestador", v: p("d") }, { n: "Sin", v: p("s") }] } }];
  };
  PPT[5] = function (f) {
    var B = K.bitDe(f), cf = B.filter(function (b) { return b.fecha; }), hoy = T.hoy(), h30 = new Date(hoy); h30.setDate(h30.getDate() - 30);
    var ul = cf.reduce(function (m, b) { return !m || b.fecha > m ? b.fecha : m; }, null), an = {}, mu = {}; cf.forEach(function (b) { an[b.fecha.getFullYear()] = 1; }); f.forEach(function (d) { mu[d.cod] = d.muni; }); an = Object.keys(an).sort().slice(-2);
    var re = cf.slice().sort(function (a, b) { return b.fecha - a.fecha || b.i - a.i; }).slice(0, 13);
    return [
      { titulo: "¿Cómo va el seguimiento?", sub: "Registros de la bitácora", kpis: [{ n: mil(B.length), t: "Registros" }, { n: ul ? T.fechaTxt(ul) : "—", t: "Último registro", c: "c" }, { n: mil(K.cuenta(f, function (d) { return !d.fUlt || d.fUlt < h30; })), t: "Sin seguimiento en 30 días", c: "b" }, { n: mil(K.cuenta(B, function (b) { return b.acum != null && b.acum >= 100 && b.sumar > 0; })), t: "Hitos cerrados", c: "ok" }],
        izq: { tipo: "col", titulo: "Registros por mes", cats: T.MESES, colores: an.length > 1 ? ["9AB8D8", "2F6FA8"] : ["2F6FA8"], leyenda: true, series: an.map(function (a) { return { n: a, v: T.MESES.map(function (m, j) { return K.cuenta(cf, function (b) { return String(b.fecha.getFullYear()) === a && b.fecha.getMonth() === j; }) || null; }) }; }) } },
      { titulo: "Últimos registros", sub: "Los 13 más recientes", izq: { tipo: "tabla", max: 13, cols: ["Fecha", "Municipio", "Hito", "Acumulado", "Observación"], anchos: [0.11, 0.14, 0.31, 0.1, 0.34], filas: re.length ? re.map(function (b) { return [T.fechaTxt(b.fecha), mu[b.cod] || b.cod, corta(b.hito, 56), b.acum == null ? "—" : mil(b.acum) + "%", corta(b.obs, 62)]; }) : [["—", "Sin registros", "", "", ""]] } }
    ];
  };
  PPT[6] = function (f) {
    var l = f.slice().sort(function (a, b) { return String(a.cod).localeCompare(String(b.cod)); }), r = [], i, t = Math.ceil(l.length / 13);
    for (i = 0; i < l.length; i += 13) r.push({ titulo: "Proyecto por proyecto", sub: "Estado de cada uno" + (t > 1 ? " (" + (i / 13 + 1) + " de " + t + ")" : ""), izq: { tipo: "tabla", max: 13, cols: ["Código", "Municipio", "Tipo de proyecto", "Próximo hito", "Responsable", "Días / ANS", "Avance"], anchos: [0.1, 0.15, 0.17, 0.27, 0.13, 0.1, 0.08],
      filas: l.slice(i, i + 13).map(function (d) { return [d.cod, d.muni, d.tipoProy, corta(d.proxTxt, 46), d.proxResp, { t: dias(d), color: d.vencido ? RO : "16324F" }, { t: pc(d.avPct), bold: true }]; }) } });
    return r;
  };
  K.ctx.cfg.ppt = PPT;
  K.ctx.cfg.pestanasPpt = [{ titulo: "", sub: "" }, { titulo: "¿Dónde están?", sub: "Territorio" }, { titulo: "¿Qué los frena?", sub: "Hitos y áreas" }, { titulo: "¿Quién los pide?", sub: "Origen y requerimientos" }, { titulo: "¿Cómo va el seguimiento?", sub: "Bitácora" }, { titulo: "Proyecto por proyecto", sub: "Detalle" },
    { titulo: "¿Qué vamos a hacer?", sub: "Proyectos y alcance" }, { titulo: "¿Cómo avanzamos?", sub: "Fases y responsables" }, { titulo: "¿Cuándo terminamos?", sub: "Fases de cada proyecto" }, { titulo: "¿Quién los lleva?", sub: "Analistas y arquitectos" }, { titulo: "¿Con qué trabajan?", sub: "Personal y herramientas" }];
})();
