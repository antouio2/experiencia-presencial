/* ============================================================
   PLANES DE MEJORA (PROTOTIPO) · DIAPOSITIVAS DE CADA PESTAÑA
   ============================================================ */
(function () {
  "use strict";
  var K = window.PM_DEP, T = window.TableroDEP;
  if (!K) return;
  var mil = T.mil, pct = T.pct;
  var EST = [{ k: "c", l: "Cerrados", c: "2E8B57" }, { k: "a", l: "Abiertos en plazo", c: "E0A030" }, { k: "v", l: "Vencidos", c: "C0392B" }];
  function pctS(a, b) { return Math.round(pct(a, b)) + "%"; }
  function apiladaEstado(gs) {
    return { cats: gs.map(function (g) { return g.k; }), series: EST.map(function (e) { return { n: e.l, v: gs.map(function (g) { return K.partesEstado(g.f)[e.k]; }) }; }), colores: EST.map(function (e) { return e.c; }) };
  }
  function top(list, n) { return list.slice().sort(function (a, b) { return b.f.length - a.f.length; }).slice(0, n); }

  var PPT = {};
  PPT[1] = function (f, ctx) {
    var c = K.calc(f), pe = K.porEtapa(f), vig = K.grupos(ctx.base(["anio"]), "anio").sort(function (a, b) { return a.k.localeCompare(b.k); });
    return [
      { titulo: "¿Cómo van los planes de mejora?", sub: "Avance de planes y hallazgos",
        kpis: [{ n: mil(c.planes), t: "Planes", d: mil(c.planesOk) + " cumplidos" }, { n: mil(c.tot), t: "Hallazgos", c: "c" },
          { n: mil(c.cer), t: "Cerrados", d: pctS(c.cer, c.tot), c: "ok" }, { n: mil(c.abi), t: "Abiertos", c: "b" }, { n: mil(c.ven), t: "Vencidos", c: c.ven ? "m" : "ok" }],
        izq: { tipo: "dona", titulo: "Hallazgos por estado", cats: K.ETAPAS.map(function (e) { return e.l; }), series: [{ n: "Hallazgos", v: K.ETAPAS.map(function (e) { return pe[e.k] || 0; }) }],
          colores: K.ETAPAS.map(function (e) { return e.c; }), centro: { n: mil(c.tot), t: "hallazgos" } },
        lectura: ["Planes cumplidos: " + mil(c.planesOk) + " de " + mil(c.planes) + " (" + pctS(c.planesOk, c.planes) + ").",
          "Hallazgos cerrados: " + pctS(c.cer, c.tot) + ".", mil(c.ven) + " hallazgos abiertos ya pasaron su fecha de terminación."] },
      { titulo: "El camino de un hallazgo", sub: "Dónde está detenido cada hallazgo",
        izq: { tipo: "col", cats: K.ETAPAS.map(function (e) { return e.l; }), series: [{ n: "Hallazgos", v: K.ETAPAS.map(function (e) { return pe[e.k] || 0; }) }], colores: ["6B8E23"] },
        lectura: K.ETAPAS.map(function (e) { return e.l + ": " + e.d.toLowerCase() + "."; }), tituloLectura: "Qué significa cada etapa" },
      { titulo: "Avance por vigencia", sub: "Estado de los hallazgos de cada año",
        izq: { tipo: "apilada", cats: vig.map(function (g) { return "Vigencia " + g.k; }), porcentaje: true,
          series: K.ETAPAS.map(function (e) { return { n: e.l, v: vig.map(function (g) { return g.f.filter(function (d) { return d.etapa === e.k; }).length; }) }; }),
          colores: K.ETAPAS.map(function (e) { return e.c; }) },
        lectura: vig.map(function (g) { var k = K.calc(g.f); return "Vigencia " + g.k + ": " + mil(k.tot) + " hallazgos, " + pctS(k.cer, k.tot) + " cerrados."; }) },
      { titulo: "Planes por cumplir", sub: "Oficinas con más hallazgos pendientes",
        izq: { tipo: "tabla", cols: ["Oficina", "Vigencia", "Departamento", "Hallazgos", "Abiertos", "Vencidos", "Avance"], anchos: [0.24, 0.1, 0.18, 0.12, 0.12, 0.12, 0.12],
          filas: c.pl.slice().sort(function (a, b) { return (b.tot - b.cer) - (a.tot - a.cer); }).slice(0, 12).map(function (p) {
            return [p.oficina, p.anio, p.depto, mil(p.tot), mil(p.tot - p.cer), mil(p.ven), pctS(p.cer, p.tot)]; }) } }
    ];
  };
  PPT[2] = function (f) {
    var c = K.calc(f), abi = {};
    f.forEach(function (d) { if (d.depMapa && !d.cerrado) abi[d.depMapa] = (abi[d.depMapa] || 0) + 1; });
    var rg = apiladaEstado(K.grupos(f, "regional").sort(function (a, b) { return b.f.length - a.f.length; }));
    var deps = top(K.grupos(f, "deptoTxt"), 12);
    var pl = c.pl.slice().sort(function (a, b) { return (b.tot - b.cer) - (a.tot - a.cer); }).slice(0, 8);
    return [
      { titulo: "¿Dónde están los hallazgos?", sub: "Hallazgos abiertos por departamento",
        izq: { tipo: "mapa", valores: abi, escala: ["E9F3F3", "C0DEDE", "8FC6C6", "5EADAD", "2E8B8B", "1B5C5C"] },
        lectura: deps.slice(0, 5).map(function (g) { var k = K.calc(g.f); return g.k + ": " + mil(k.abi) + " abiertos de " + mil(k.tot) + "."; }) },
      { titulo: "Por regional", sub: "Hallazgos cerrados, abiertos y vencidos", izq: Object.assign({ tipo: "apilada" }, rg) },
      { titulo: "El avance de cada plan", sub: "Oficinas con más pendientes",
        izq: { tipo: "tarjetas", cols: 4, items: pl.map(function (p) {
          return { tag: p.tipo + " · vigencia " + p.anio, t1: p.oficina, t2: p.depto, t3: (p.cumplido ? "Plan cumplido" : mil(p.tot - p.cer) + " de " + mil(p.tot) + " abiertos") + (p.ven ? " · " + mil(p.ven) + " vencidos" : ""),
            color: p.cumplido ? "2E8B57" : (p.ven ? "C0392B" : "E0A030") }; }) } },
      { titulo: "Resumen por departamento", sub: "Hallazgos y avance",
        izq: { tipo: "tabla", cols: ["Departamento", "Hallazgos", "Cerrados", "Abiertos", "Vencidos"], anchos: [0.36, 0.16, 0.16, 0.16, 0.16],
          filas: deps.map(function (g) { var k = K.calc(g.f); return [g.k, mil(k.tot), mil(k.cer), mil(k.abi), mil(k.ven)]; }) } }
    ];
  };
  PPT[3] = function (f) {
    var crit = T.agrupar(f, "criterio"), tip = T.agrupar(f.filter(function (d) { return d.tipif !== "Sin clasificar"; }), "tipif").slice(0, 10);
    var sub = T.agrupar(f.filter(function (d) { return d.subtipif !== "Sin clasificar"; }), "subtipif").slice(0, 12);
    var cg = apiladaEstado(top(K.grupos(f, "criterio"), 8));
    var tipo = T.agrupar(f, "tipoOf");
    return [
      { titulo: "¿Qué se encontró?", sub: "Criterio y tipificación de los hallazgos",
        izq: { tipo: "dona", titulo: "Por criterio", cats: crit.slice(0, 8).map(function (x) { return x.k; }), series: [{ n: "Hallazgos", v: crit.slice(0, 8).map(function (x) { return x.v; }) }],
          centro: { n: mil(f.length), t: "hallazgos" } },
        der: { tipo: "barra", titulo: "Por tipificación", cats: tip.map(function (x) { return x.k; }), series: [{ n: "Hallazgos", v: tip.map(function (x) { return x.v; }) }], colores: ["C77D2E"] } },
      { titulo: "El detalle más frecuente", sub: "Subtipificaciones con más hallazgos",
        izq: { tipo: "barra", cats: sub.map(function (x) { return x.k; }), series: [{ n: "Hallazgos", v: sub.map(function (x) { return x.v; }) }], colores: ["C77D2E"], corte: 45 } },
      { titulo: "Lo que más cuesta cerrar", sub: "Hallazgos de cada criterio según su estado", izq: Object.assign({ tipo: "apilada" }, cg) },
      { titulo: "Por tipo de oficina", sub: "Dónde se concentran los hallazgos",
        izq: { tipo: "dona", cats: tipo.map(function (x) { return x.k; }), series: [{ n: "Hallazgos", v: tipo.map(function (x) { return x.v; }) }], centro: { n: mil(f.length), t: "hallazgos" } },
        lectura: tipo.map(function (x) { return x.k + ": " + mil(x.v) + " hallazgos."; }) }
    ];
  };
  PPT[4] = function (f) {
    var c = K.calc(f), rs = apiladaEstado(top(K.grupos(f, "resp"), 12));
    var ven = f.filter(function (d) { return d.vencido; }).sort(function (a, b) { return b.diasVencido - a.diasVencido; });
    var rt = top(K.grupos(f, "resp"), 12);
    return [
      { titulo: "¿Quién debe actuar?", sub: "Hallazgos por área responsable",
        kpis: [{ n: mil(c.abi), t: "Hallazgos abiertos" }, { n: mil(c.ven), t: "Vencidos", c: c.ven ? "m" : "ok" },
          { n: mil(f.filter(function (d) { return d.resp === "Sin asignar"; }).length), t: "Sin área asignada", c: "b" }],
        izq: Object.assign({ tipo: "apilada", titulo: "Cerrados, abiertos y vencidos" }, rs) },
      { titulo: "Los que ya se vencieron", sub: "Hallazgos abiertos con la fecha de terminación vencida",
        izq: { tipo: "tarjetas", cols: 4, vacio: "No hay hallazgos vencidos en la selección.", items: ven.slice(0, 8).map(function (d) {
          return { tag: d.oficina + " · " + d.anio, t1: d.resp, t2: d.hallazgo || d.subtipif, t3: mil(d.diasVencido) + " días vencido", color: "C0392B" }; }) } },
      { titulo: "Resumen por área responsable", sub: "Hallazgos y vencimientos",
        izq: { tipo: "tabla", cols: ["Área responsable", "Hallazgos", "Cerrados", "Abiertos", "Vencidos"], anchos: [0.36, 0.16, 0.16, 0.16, 0.16],
          filas: rt.map(function (g) { var k = K.calc(g.f); return [g.k, mil(k.tot), mil(k.cer), mil(k.abi), mil(k.ven)]; }) } },
      { titulo: "Vencidos por área", sub: "Hallazgos vencidos de cada área responsable",
        izq: { tipo: "barra", cats: rt.map(function (g) { return g.k; }), series: [{ n: "Vencidos", v: rt.map(function (g) { return K.calc(g.f).ven; }) }], colores: ["C0392B"] },
        lectura: ["Un hallazgo está vencido cuando sigue abierto y su fecha de terminación ya pasó."] }
    ];
  };
  PPT[5] = function (f, ctx) {
    var an = K.grupos(f, "analista").filter(function (x) { return x.k !== "Sin analista"; }).sort(function (a, b) { return b.f.length - a.f.length; });
    var fm = ctx.base(["anio"]), anios = {}; fm.forEach(function (d) { if (d.fInf) anios[d.fInf.getFullYear()] = 1; });
    var la = Object.keys(anios).sort().slice(-2);
    return [
      { titulo: "¿Quién hace el seguimiento?", sub: "Analistas de la Dirección que acompañan los planes",
        izq: { tipo: "apilada", cats: an.map(function (x) { return x.k; }),
          series: K.ETAPAS.map(function (e) { return { n: e.l, v: an.map(function (x) { return x.f.filter(function (d) { return d.etapa === e.k; }).length; }) }; }), colores: K.ETAPAS.map(function (e) { return e.c; }) },
        lectura: an.map(function (x) { var k = K.calc(x.f); return x.k + ": " + mil(k.tot) + " hallazgos, " + pctS(k.cer, k.tot) + " cerrados."; }) },
      { titulo: "Resumen por analista", sub: "Planes, hallazgos y cierre",
        izq: { tipo: "tabla", cols: ["Analista", "Planes", "Cumplidos", "Hallazgos", "Cerrados", "Vencidos", "Cierre"], anchos: [0.26, 0.12, 0.12, 0.12, 0.12, 0.12, 0.14],
          filas: an.map(function (x) { var k = K.calc(x.f); return [x.k, mil(k.planes), mil(k.planesOk), mil(k.tot), mil(k.cer), mil(k.ven), pctS(k.cer, k.tot)]; }) } },
      { titulo: "¿En qué mes llegan más hallazgos?", sub: "Según la fecha en que llegó el informe",
        izq: { tipo: "col", cats: T.MESES, series: la.map(function (a) { return { n: a, v: T.MESES.map(function (m, j) { return fm.filter(function (d) { return d.fInf && String(d.fInf.getFullYear()) === a && d.fInf.getMonth() === j; }).length; }) }; }),
          colores: ["9AB8D8", "2F6FA8"] } },
      { titulo: "Cierre por analista", sub: "Porcentaje de hallazgos cerrados",
        izq: { tipo: "barra", cats: an.map(function (x) { return x.k; }), series: [{ n: "Cierre", v: an.map(function (x) { var k = K.calc(x.f); return Math.round(pct(k.cer, k.tot)); }) }], pct: true, max: 100, colores: ["2F6FA8"] } }
    ];
  };
  PPT[6] = function (f) {
    function t(sub, lista) {
      return { titulo: "Uno por uno", sub: sub, izq: { tipo: "tabla", cols: ["Oficina", "Vigencia", "Hallazgo", "Área responsable", "Estado", "Terminación"], anchos: [0.16, 0.08, 0.36, 0.16, 0.13, 0.11],
        filas: lista.slice(0, 12).map(function (d) { return [d.oficina, d.anio, d.hallazgo, d.resp, d.etapaTxt + (d.vencido ? " · vencido" : ""), d.fFin ? T.fechaTxt(d.fFin) : "—"]; }) } };
    }
    return [
      t("Vencidos más atrasados", f.filter(function (d) { return d.vencido; }).sort(function (a, b) { return b.diasVencido - a.diasVencido; })),
      t("Próximos a vencer", f.filter(function (d) { return !d.cerrado && !d.vencido && d.fFin; }).sort(function (a, b) { return a.fFin - b.fFin; })),
      t("En aceptación de la SNS", f.filter(function (d) { return d.etapa === "acept"; })),
      t("Esperando evidencia de la oficina", f.filter(function (d) { return d.etapa === "evid"; }))
    ];
  };
  PPT[7] = function (f) {
    var pl = K.planesOrden(f), est = ["Vencido", "Próximo a vencer", "En plazo", "Sin fechas", "Revisar fechas", "Cerrado"], n = est.map(function (e) { return pl.filter(function (p) { return p.pl.estado === e; }).length; });
    return [
      { titulo: "¿Van a tiempo los planes?", sub: "Estado de cada plan frente a su fecha de terminación",
        izq: { tipo: "dona", titulo: "Planes por estado", cats: est, series: [{ n: "Planes", v: n }], colores: ["C0392B", "E0A030", "2F6FA8", "9AA6B6", "8E5BA6", "2E8B57"], centro: { n: mil(pl.length), t: "planes" } },
        lectura: est.map(function (e, i) { return e + ": " + mil(n[i]) + "."; }) },
      { titulo: "Planes con más días vencidos", sub: "Abiertos con la fecha de terminación cumplida",
        izq: { tipo: "tabla", cols: ["Oficina", "Vigencia", "Cerrados / total", "Días del plan", "Días vencidos"], anchos: [0.36, 0.14, 0.18, 0.16, 0.16],
          filas: pl.filter(function (p) { return p.pl.estado === "Vencido"; }).slice(0, 12).map(function (p) { return [p.oficina, p.anio, mil(p.cer) + " / " + mil(p.tot), p.pl.dias == null ? "—" : mil(p.pl.dias), mil(p.pl.venc)]; }) } }
    ];
  };
  PPT[8] = function (f) {
    var o = { ALTO: 0, MEDIO: 1, BAJO: 2 }, pl = K.planesOrden(f).filter(function (p) { return p.pl.estado !== "Cerrado"; }).sort(function (a, b) { return (o[a.pl.riesgo] == null ? 3 : o[a.pl.riesgo]) - (o[b.pl.riesgo] == null ? 3 : o[b.pl.riesgo]); });
    return [{ titulo: "¿Cuáles tienen riesgo de traslado?", sub: "Planes abiertos, primero los de riesgo alto",
      izq: { tipo: "tabla", cols: ["Oficina", "Vigencia", "Estado", "Pendientes", "Riesgo", "Seguimiento"], anchos: [0.17, 0.08, 0.13, 0.1, 0.1, 0.42],
        filas: pl.slice(0, 10).map(function (p) { var t = p.pl.nota || "—"; return [p.oficina, p.anio, p.pl.estado, mil(p.tot - p.cer), p.pl.riesgo ? T.titulo(p.pl.riesgo) : "Sin registro", t.length > 90 ? t.slice(0, 88) + "…" : t]; }) } }];
  };
  K.ctx.cfg.ppt = PPT;
  K.ctx.cfg.pestanasPpt = [
    { titulo: "¿Cómo vamos?", sub: "Avance de los planes" }, { titulo: "¿Dónde están?", sub: "Oficinas y territorio" },
    { titulo: "¿Qué se encontró?", sub: "Criterios y temas" }, { titulo: "¿Quién debe actuar?", sub: "Áreas responsables" },
    { titulo: "¿Quién hace seguimiento?", sub: "Analistas de la Dirección" }, { titulo: "Uno por uno", sub: "Detalle de hallazgos" },
    { titulo: "¿Van a tiempo?", sub: "De la auditoría al cierre" }, { titulo: "¿Cuáles tienen riesgo?", sub: "Traslado a investigación" }
  ];
})();
