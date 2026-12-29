/* ============================================================
   REQUERIMIENTOS · DIAPOSITIVAS DE CADA PESTAÑA
   Cuatro o cinco diapositivas por pestaña; el separador lo pone
   tablero-ppt.js. Usa los mismos cálculos del tablero.
   ============================================================ */
(function () {
  "use strict";
  var K = window.REQ_DEP, T = window.TableroDEP;
  if (!K) return;
  var mil = T.mil, pct = T.pct, MES = T.MESES, MESL = T.MESES_L;
  var IND = K.INDICADORES;
  var OK = "2E8B8B", NO = "E07A3F";

  function p0(v) { return Math.round(v) + "%"; }
  function pctS(a, b) { return Math.round(pct(a, b)) + "%"; }
  function estado(x, r) { return x.d ? T.semaforo(x.v, r) : { t: "Sin datos", c: "#B9C4D4" }; }
  function mensual(ctx, k) {
    var A = K.delAnio(ctx), fm = A.f, meses = K.mesesDe(fm);
    return { cats: meses.map(function (m) { return MES[m - 1]; }), v: meses.map(function (m) { var x = K.calc(fm.filter(function (d) { return d.mesN === m; }))[k]; return x.d ? Math.round(x.v * 10) / 10 : null; }) };
  }
  function aTiempo(lista) {
    return [{ n: "A tiempo", v: lista.map(function (g) { return g.f.filter(function (d) { return d.opDep; }).length; }) },
            { n: "Fuera de tiempo", v: lista.map(function (g) { return g.f.filter(function (d) { return d.inopDep; }).length; }) }];
  }
  function filaReq(d) { return [d.codigo || "—", d.fIngreso ? T.fechaTxt(d.fIngreso) : "—", d.ente, d.muni || d.deptoTxt, d.analista, d.estadoTxt, d.indTxt]; }
  var COLS_REQ = ["Código", "Ingreso", "Ente", "Municipio", "Analista", "Estado", "Respuesta DEP"];
  var ANCHOS_REQ = [0.1, 0.12, 0.2, 0.16, 0.16, 0.12, 0.14];

  var PPT = {};

  PPT[1] = function (f, ctx) {
    var c = K.calc(f);
    var ab = f.filter(function (d) { return !d.cerrado; }).sort(function (a, b) { return (b.abiertoDias || 0) - (a.abiertoDias || 0); });
    var od = mensual(ctx, "opDep"), ca = mensual(ctx, "cal"), re = mensual(ctx, "reit"), z = K.traza(f);
    return [
      { titulo: "¿Estamos respondiendo a tiempo y bien?", sub: "Indicadores del proceso frente a su meta",
        kpis: [{ n: mil(c.tot), t: "Recibidos" }, { n: mil(c.cer), t: "Cerrados", d: pctS(c.cer, c.tot) + " del total", c: "c" },
          { n: mil(c.pen), t: "Siguen abiertos", d: c.ven ? mil(c.ven) + " vencidos" : "ninguno vencido", c: c.pen ? "b" : "ok" },
          { n: c.diasProm ? c.diasProm.toFixed(1).replace(".", ",") : "—", t: "Días para responder", d: "promedio de la Dirección", c: "d" }],
        izq: { tipo: "tabla", titulo: "Indicadores con semáforo", cols: ["Indicador", "Resultado", "Detalle", "Meta", "Estado"], anchos: [0.3, 0.12, 0.34, 0.1, 0.14],
          filas: IND.map(function (ind) { var x = c[ind.k], e = estado(x, ind.r);
            return [ind.t, { t: x.d ? T.pctTxt(x.v) : "—", bold: true, color: e.c }, x.d ? ind.sub(x) : "Sin datos para la selección", ind.meta, { t: e.t, bold: true, color: e.c }]; }) },
        lectura: ["Verde: excelente. Amarillo: aceptable. Rojo: deficiente.",
          "Oportunidad: deficiente bajo 95%, excelente sobre 97%.", "Calidad: deficiente bajo 98%, excelente sobre 99%.", "Reiteración: deficiente sobre 10%, excelente bajo 5%."],
        tituloLectura: "Cómo leer el semáforo" },
      { titulo: "Oportunidad de respuesta DEP", sub: "Mes a mes" + K.delAnio(ctx).de + " frente a la meta de 95%",
        izq: { tipo: "col", titulo: "Respondidos a tiempo por la Dirección (%)", cats: od.cats, series: [{ n: "Oportunidad DEP", v: od.v }], pct: true, max: 100,
          meta: 95, metaTxt: "Meta 95%", colores: ["2E8B8B"] },
        lectura: [IND[0].t + ": " + (c.opDep.d ? T.pctTxt(c.opDep.v) : "sin datos") + ".",
          od.v.filter(function (v) { return v != null && v >= 95; }).length + " de " + od.v.filter(function (v) { return v != null; }).length + " meses cumplen la meta."] },
      { titulo: "Calidad y reiteración", sub: "Mes a mes" + K.delAnio(ctx).de + ": calidad mínima de 98%, reiteración máxima de 10%",
        izq: { tipo: "col", titulo: "Calidad de la respuesta (%)", cats: ca.cats, series: [{ n: "Calidad", v: ca.v }], pct: true, max: 100, meta: 98, metaTxt: "Meta 98%", colores: ["1B3A5C"] },
        der: { tipo: "col", titulo: "Reiteración de requerimientos (%)", cats: re.cats, series: [{ n: "Reiteración", v: re.v }], pct: true, max: 100, meta: 10, metaTxt: "Tope 10%", colores: ["96002E"] } },
      { titulo: "El recorrido de la oportunidad", sub: "Cómo llegaron a la Dirección y cómo se respondieron",
        izq: { tipo: "apilada", titulo: "Respuesta de la Dirección según cómo llegaron", cats: ["Llegaron a tiempo", "Llegaron ya vencidos"], colores: [OK, NO, "B9C4D4"],
          series: [{ n: "Respondidos a tiempo", v: [z.vig.ok, z.ven.ok] }, { n: "Respondidos fuera de plazo", v: [z.vig.no, z.ven.no] }, { n: "Continúan pendientes", v: [z.vig.pen, z.ven.pen] }] },
        lectura: z.tot ? [mil(z.ven.tot) + " (" + pctS(z.ven.tot, z.tot) + ") ya venían vencidos al llegar a la Dirección.",
          mil(z.vig.no + z.ven.no) + " (" + pctS(z.vig.no + z.ven.no, z.tot) + ") se respondieron fuera de plazo; " + mil(z.vig.no) + " de ellos habían llegado a tiempo."] : ["Sin datos para la selección."] },
      { titulo: "Lo que sigue abierto", sub: "Requerimientos pendientes, del más antiguo al más reciente",
        izq: { tipo: "tarjetas", cols: 4, vacio: "No hay requerimientos abiertos en la selección.", items: ab.slice(0, 8).map(function (d) {
          return { tag: (d.codigo || "Sin código") + " · " + d.analista, t1: (d.muni || d.deptoTxt) + " · " + d.ente, t2: d.asunto || d.tipif,
            t3: (d.abiertoDias != null ? mil(d.abiertoDias) + " días abierto" : "") + (d.vencido ? " · vencido" : ""), color: d.vencido ? "C0392B" : "E07A3F" }; }) },
        banner: mil(c.pen) + " requerimientos abiertos; " + mil(c.ven) + " están fuera del plazo de la Dirección.", etiquetaBanner: "Atención" }
    ];
  };

  PPT[2] = function (f, ctx) {
    var A = K.delAnio(ctx), c = K.calc(f), fm = A.f, meses = K.mesesDe(fm);
    var anio = A.anio, ant = K.anterior()[anio - 1];
    var conF = ctx.filtro.regional || ctx.filtro.analista || ctx.filtro.ente;
    var act = meses.map(function (m) { return fm.filter(function (d) { return d.mesN === m; }).length; });
    var prev = ant && !conF ? meses.map(function (m) { return ant[m] || 0; }) : null;
    var series = [{ n: String(anio), v: act }]; if (prev) series.push({ n: String(anio - 1), v: prev });
    var rangos = [["El mismo día", 0, 0], ["1 a 2 días", 1, 2], ["3 a 5 días", 3, 5], ["6 a 10 días", 6, 10], ["11 a 15 días", 11, 15], ["Más de 15 días", 16, 1e9]];
    var sem = T.agrupar(f.filter(function (d) { return d.semana; }), "semana").sort(function (a, b) { return a.k.localeCompare(b.k, "es", { numeric: true }); });
    var okC = f.filter(function (d) { return d.cerrado && d.opDep; }).length, noC = f.filter(function (d) { return d.cerrado && d.inopDep; }).length;
    var tot = act.reduce(function (s, v) { return s + v; }, 0);
    return [
      { titulo: "¿Cuánto nos llega?", sub: "Requerimientos que ingresan cada mes" + A.de,
        kpis: [{ n: mil(c.tot), t: "Recibidos" }, { n: mil(tot / Math.max(1, meses.length)), t: "Promedio por mes", c: "c" },
          { n: meses.length ? MESL[meses[act.indexOf(Math.max.apply(null, act))] - 1] : "—", t: "El mes con más", c: "d" }],
        izq: { tipo: "col", titulo: prev ? "Recibidos por mes frente al año anterior" : "Recibidos por mes", cats: meses.map(function (m) { return MES[m - 1]; }), series: series, colores: ["1B3A5C", "E0A030"] },
        lectura: prev ? ["Mismos meses de " + (anio - 1) + ": " + mil(prev.reduce(function (s, v) { return s + v; }, 0)) + " requerimientos.", "Mismos meses de " + anio + ": " + mil(tot) + "."]
          : ["La comparación con el año anterior se muestra sin filtros de regional, analista o ente."] },
      { titulo: "¿Cómo terminaron y cuánto tardamos?", sub: "Estado y días de respuesta de la Dirección",
        izq: { tipo: "dona", titulo: "Cómo terminaron", cats: ["Cerrados a tiempo", "Cerrados fuera de tiempo", "Sin dato de oportunidad", "Siguen abiertos"],
          series: [{ n: "Requerimientos", v: [okC, noC, c.cer - okC - noC, c.pen] }], colores: [OK, NO, "7E8CA0", "B9C4D4"], centro: { n: mil(c.tot), t: "recibidos" } },
        der: { tipo: "barra", titulo: "Días de respuesta de la Dirección", cats: rangos.map(function (r) { return r[0]; }),
          series: [{ n: "Requerimientos", v: rangos.map(function (r) { return f.filter(function (d) { return d.diasDep != null && d.diasDep >= r[1] && d.diasDep <= r[2]; }).length; }) }], colores: ["1B3A5C"] } },
      { titulo: "¿En qué semana del mes llegan?", sub: "Semana del mes en que ingresó cada requerimiento",
        izq: { tipo: "col", titulo: "Requerimientos por semana del mes", cats: sem.map(function (x) { return x.k; }), series: [{ n: "Requerimientos", v: sem.map(function (x) { return x.v; }) }], colores: ["429AC9"] },
        lectura: sem.length ? ["La semana con más ingresos es " + sem.slice().sort(function (a, b) { return b.v - a.v; })[0].k.toLowerCase() + "."] : ["Sin datos de semana en la selección."] },
      { titulo: "Resumen mes a mes", sub: "Recibidos, cerrados y oportunidad por mes" + A.de,
        izq: { tipo: "tabla", cols: ["Mes", "Recibidos", prev ? "Año anterior" : "—", "Cerrados", "Oportunidad DEP"], anchos: [0.2, 0.2, 0.2, 0.2, 0.2],
          filas: meses.map(function (m, i) { var g = fm.filter(function (d) { return d.mesN === m; }), k = K.calc(g);
            return [MESL[m - 1], mil(act[i]), prev ? mil(prev[i]) : "—", mil(k.cer), k.opDep.d ? p0(k.opDep.v) : "—"]; }) } }
    ];
  };

  PPT[3] = function (f, ctx) {
    var c = K.calc(f), regs = K.grupos(f, "regional");
    var deps = {}; f.forEach(function (d) { if (d.depMapa) deps[d.depMapa] = (deps[d.depMapa] || 0) + 1; });
    var mm = T.agrupar(f.filter(function (d) { return d.muni; }), function (d) { return d.muni + "|" + d.deptoTxt; }).slice(0, 12);
    var dg = K.grupos(f, "deptoTxt").slice(0, 12);
    var regOp = regs.filter(function (g) { return K.calc(g.f).opDep.d; });
    return [
      { titulo: "¿De dónde llegan?", sub: "Requerimientos por departamento",
        kpis: [{ n: mil(Object.keys(deps).length), t: "Departamentos" }, { n: mil(T.agrupar(f.filter(function (d) { return d.muni; }), "muni").length), t: "Municipios", c: "c" },
          { n: regs[0] ? regs[0].k : "—", t: "Regional con más", d: regs[0] ? pctS(regs[0].f.length, c.tot) + " del total" : "", c: "d" }],
        izq: { tipo: "mapa", valores: deps, escala: ["EEF4E4", "D3E3B9", "B0CC85", "8DB357", "6B8E23", "45601A"] },
        lectura: dg.slice(0, 5).map(function (g) { return g.k + ": " + mil(g.f.length) + " requerimientos."; }), tituloLectura: "Departamentos con más requerimientos" },
      { titulo: "Por regional", sub: "Cuántos llegaron y cuántos se respondieron a tiempo",
        izq: { tipo: "apilada", titulo: "A tiempo y fuera de tiempo", cats: regs.map(function (g) { return g.k; }), series: aTiempo(regs), colores: [OK, NO] },
        der: { tipo: "barra", titulo: "Oportunidad por regional (%)", cats: regOp.map(function (g) { return g.k; }),
          series: [{ n: "Oportunidad", v: regOp.map(function (g) { return Math.round(K.calc(g.f).opDep.v); }) }], pct: true, max: 100, colores: ["6B8E23"] } },
      { titulo: "Los municipios que más piden", sub: "Donde se concentran los requerimientos",
        izq: { tipo: "barra", titulo: "Requerimientos por municipio", cats: mm.map(function (x) { return x.k.split("|")[0] + " (" + x.k.split("|")[1] + ")"; }),
          series: [{ n: "Requerimientos", v: mm.map(function (x) { return x.v; }) }], colores: ["6B8E23"], corte: 40 } },
      { titulo: "Resumen por departamento", sub: "Recibidos, abiertos y oportunidad",
        izq: { tipo: "tabla", cols: ["Departamento", "Recibidos", "Abiertos", "Oportunidad DEP"], anchos: [0.4, 0.2, 0.2, 0.2],
          filas: dg.map(function (g) { var k = K.calc(g.f); return [g.k, mil(k.tot), mil(k.pen), k.opDep.d ? p0(k.opDep.v) : "—"]; }) } }
    ];
  };

  PPT[4] = function (f) {
    var c = K.calc(f), entes = K.grupos(f, "ente"), top = entes.slice(0, 10);
    var tipo = T.agrupar(f, "tipoSol"), area = T.agrupar(f, function (d) { return d.area || "Sin dato"; }).slice(0, 10);
    var conOp = entes.filter(function (g) { return g.f.length >= 5 && K.calc(g.f).opDep.d; });
    return [
      { titulo: "¿Quién nos pide?", sub: "Entidades que escriben a la Dirección",
        kpis: [{ n: mil(entes.length), t: "Entidades distintas" }, { n: entes[0] ? entes[0].k : "—", t: "La que más escribe", d: entes[0] ? pctS(entes[0].f.length, c.tot) : "", c: "c" }],
        izq: { tipo: "apilada", titulo: "Por ente: a tiempo y fuera de tiempo", cats: top.map(function (g) { return g.k; }), series: aTiempo(top), colores: [OK, NO] },
        lectura: top.slice(0, 4).map(function (g) { return g.k + ": " + mil(g.f.length) + " requerimientos."; }) },
      { titulo: "Por dónde llega", sub: "Tipo de solicitud y quién la canaliza",
        izq: { tipo: "dona", titulo: "Tipo de solicitud", cats: tipo.map(function (x) { return x.k; }), series: [{ n: "Requerimientos", v: tipo.map(function (x) { return x.v; }) }], centro: { n: mil(c.tot), t: "requerimientos" } },
        der: { tipo: "barra", titulo: "Quién lo canaliza", cats: area.map(function (x) { return x.k; }), series: [{ n: "Requerimientos", v: area.map(function (x) { return x.v; }) }], colores: ["8E5BA6"] } },
      { titulo: "Resumen por ente", sub: "Recibidos, abiertos y oportunidad",
        izq: { tipo: "tabla", cols: ["Ente", "Recibidos", "Abiertos", "Oportunidad DEP"], anchos: [0.46, 0.18, 0.18, 0.18],
          filas: entes.slice(0, 12).map(function (g) { var k = K.calc(g.f); return [g.k, mil(k.tot), mil(k.pen), k.opDep.d ? p0(k.opDep.v) : "—"]; }) } },
      { titulo: "Dónde más cuesta cumplir", sub: "Oportunidad por ente (entes con 5 o más requerimientos)",
        izq: { tipo: "barra", titulo: "Respondidos a tiempo (%)", cats: conOp.map(function (g) { return g.k; }),
          series: [{ n: "Oportunidad", v: conOp.map(function (g) { return Math.round(K.calc(g.f).opDep.v); }) }], pct: true, max: 100, colores: ["8E5BA6"] },
        lectura: ["La meta de oportunidad es 95%."] }
    ];
  };

  PPT[5] = function (f) {
    var c = K.calc(f), crit = T.agrupar(f, "criterio"), tip = T.agrupar(f, "tipif").slice(0, 10), sub = T.agrupar(f, "subtipif").slice(0, 12);
    var mods = K.grupos(f, "modelo"), ck = crit.slice(0, 5).map(function (x) { return x.k; });
    var tg = K.grupos(f, "tipif").slice(0, 12);
    return [
      { titulo: "¿Qué nos piden?", sub: "Criterio y tipificación",
        kpis: [{ n: crit[0] ? crit[0].k : "—", t: "Criterio principal", d: crit[0] ? pctS(crit[0].v, c.tot) : "" }, { n: tip[0] ? tip[0].k : "—", t: "Tipificación más frecuente", c: "c" }],
        izq: { tipo: "dona", titulo: "Por criterio", cats: crit.map(function (x) { return x.k; }), series: [{ n: "Requerimientos", v: crit.map(function (x) { return x.v; }) }], centro: { n: mil(c.tot), t: "requerimientos" } },
        der: { tipo: "barra", titulo: "Por tipificación", cats: tip.map(function (x) { return x.k; }), series: [{ n: "Requerimientos", v: tip.map(function (x) { return x.v; }) }], colores: ["C77D2E"] } },
      { titulo: "El detalle más frecuente", sub: "Subtipificaciones con más requerimientos",
        izq: { tipo: "barra", cats: sub.map(function (x) { return x.k; }), series: [{ n: "Requerimientos", v: sub.map(function (x) { return x.v; }) }], colores: ["C77D2E"], corte: 45 },
        lectura: sub.slice(0, 3).map(function (x) { return x.k + ": " + mil(x.v) + "."; }) },
      { titulo: "Modelo de atención y criterio", sub: "Qué se pide en cada tipo de punto",
        izq: { tipo: "apilada", cats: mods.map(function (g) { return g.k; }),
          series: ck.map(function (k) { return { n: k, v: mods.map(function (g) { return g.f.filter(function (d) { return d.criterio === k; }).length; }) }; }) } },
      { titulo: "Tipificación y oportunidad", sub: "Recibidos y respondidos a tiempo por tipificación",
        izq: { tipo: "tabla", cols: ["Tipificación", "Recibidos", "Abiertos", "Oportunidad DEP"], anchos: [0.46, 0.18, 0.18, 0.18],
          filas: tg.map(function (g) { var k = K.calc(g.f); return [g.k, mil(k.tot), mil(k.pen), k.opDep.d ? p0(k.opDep.v) : "—"]; }) } }
    ];
  };

  PPT[6] = function (f) {
    var an = K.porAnalista(f).filter(function (x) { return x.k !== "Sin analista"; });
    var sems = {}; f.forEach(function (d) { if (d.semana) sems[d.semana] = 1; });
    var ls = Object.keys(sems).sort(function (a, b) { return a.localeCompare(b, "es", { numeric: true }); });
    var conOp = an.filter(function (x) { return x.c.opDep.d; });
    return [
      { titulo: "¿Quién responde?", sub: "Requerimientos de cada analista según el indicador de la Dirección",
        kpis: [{ n: mil(an.length), t: "Analistas" }, { n: an.length ? mil(f.length / an.length) : "0", t: "Requerimientos por analista", c: "c" }],
        izq: { tipo: "apilada", titulo: "A tiempo y fuera de tiempo", cats: an.map(function (x) { return x.k; }), series: aTiempo(an), colores: [OK, NO] },
        lectura: an.slice(0, 5).map(function (x) { return x.k + ": " + mil(x.f.length) + " requerimientos, " + (x.c.opDep.d ? p0(x.c.opDep.v) : "—") + " a tiempo."; }) },
      { titulo: "Resumen por analista", sub: "Indicadores del proceso por persona",
        izq: { tipo: "tabla", cols: ["Analista", "Recibidos", "Cerrados", "Abiertos", "Oportunidad DEP", "Oportunidad NEPS", "Calidad", "Reiteración"], anchos: [0.22, 0.11, 0.1, 0.1, 0.13, 0.13, 0.1, 0.11],
          filas: an.map(function (x) { var k = x.c; return [x.k, mil(k.tot), mil(k.cer), mil(k.pen), k.opDep.d ? p0(k.opDep.v) : "—", k.opNeps.d ? p0(k.opNeps.v) : "—", k.cal.d ? p0(k.cal.v) : "—", k.reit.d ? p0(k.reit.v) : "—"]; }) } },
      { titulo: "Semana a semana", sub: "Cuántos recibió cada analista en cada semana del mes",
        izq: { tipo: "apilada", cats: an.map(function (x) { return x.k; }),
          series: ls.map(function (s) { return { n: s, v: an.map(function (x) { return x.f.filter(function (d) { return d.semana === s; }).length; }) }; }),
          colores: ["BFD6EA", "8AB6DA", "5A95C6", "2F6FA8", "1F4E7A", "163A5C"] } },
      { titulo: "Oportunidad por analista", sub: "Respondidos a tiempo frente a la meta de 95%",
        izq: { tipo: "barra", cats: conOp.map(function (x) { return x.k; }), series: [{ n: "Oportunidad", v: conOp.map(function (x) { return Math.round(x.c.opDep.v); }) }], pct: true, max: 100, colores: ["2F6FA8"] },
        lectura: ["Meta de oportunidad: 95%."] }
    ];
  };

  PPT[7] = function (f) {
    function t(sub, lista) { return { titulo: "Uno por uno", sub: sub, izq: { tipo: "tabla", cols: COLS_REQ, anchos: ANCHOS_REQ, filas: lista.slice(0, 12).map(filaReq) } }; }
    return [
      t("Abiertos más antiguos", f.filter(function (d) { return !d.cerrado; }).sort(function (a, b) { return (b.abiertoDias || 0) - (a.abiertoDias || 0); })),
      t("Respondidos fuera de tiempo más recientes", f.filter(function (d) { return d.inopDep; }).sort(function (a, b) { return (b.fIngreso || 0) - (a.fIngreso || 0); })),
      t("Ingresos más recientes", f.slice().sort(function (a, b) { return (b.fIngreso || 0) - (a.fIngreso || 0); })),
      t("Los que más días tomaron", f.filter(function (d) { return d.diasDep != null; }).sort(function (a, b) { return b.diasDep - a.diasDep; }))
    ];
  };

  /* vista por analista: las mismas láminas de indicadores, con el analista elegido */
  PPT[8] = function (f, ctx) {
    var l = PPT[1](f, ctx).slice(0, 4), quien = ctx.filtro.analista;
    l[0].titulo = quien ? "¿Cómo va " + quien + "?" : "¿Cómo va el equipo?"; l[0].sub = "Desempeño frente a la meta";
    return l;
  };
  PPT[9] = function (f) {
    var pe = f.filter(function (d) { return !d.cerrado; }).sort(function (a, b) { return (b.diasVenDep || 0) - (a.diasVenDep || 0) || (a.fPromDep || 0) - (b.fPromDep || 0); });
    var an = K.porAnalista(pe), ven = pe.filter(function (d) { return d.vencido; }).length;
    return [
      { titulo: "¿Qué está pendiente?", sub: "Requerimientos sin cerrar de cada analista", kpis: [{ n: mil(pe.length), t: "Pendientes", c: "b" }, { n: mil(ven), t: "Vencidos", c: ven ? "m" : "ok" }],
        izq: { tipo: "apilada", titulo: "Vencidos y a tiempo", cats: an.map(function (x) { return x.k; }), colores: ["C0392B", OK],
          series: [{ n: "Vencidos", v: an.map(function (x) { return x.f.filter(function (d) { return d.vencido; }).length; }) }, { n: "A tiempo", v: an.map(function (x) { return x.f.filter(function (d) { return !d.vencido; }).length; }) }] } },
      { titulo: "Pendientes más atrasados", sub: "Según los días hábiles de atraso",
        izq: { tipo: "tabla", cols: ["Código", "Analista", "Días de atraso", "Municipio", "Ente", "Plazo DEP", "Oportunidad"], anchos: [0.1, 0.18, 0.12, 0.16, 0.2, 0.12, 0.12],
          filas: pe.slice(0, 12).map(function (d) { return [d.codigo, d.analista, d.diasVenDep ? mil(d.diasVenDep) : "—", d.muni, d.ente, d.fPromDep ? T.fechaTxt(d.fPromDep) : "—", d.indTxt]; }) } }
    ];
  };

  K.ctx.cfg.ppt = PPT;
  K.ctx.cfg.pestanasPpt = [
    { titulo: "¿Cómo vamos?", sub: "Indicadores del proceso y metas" }, { titulo: "¿Cuánto llega?", sub: "Volumen mes a mes" },
    { titulo: "¿De dónde llegan?", sub: "Territorio" }, { titulo: "¿Quién los pide?", sub: "Entes y áreas" },
    { titulo: "¿Qué piden?", sub: "Criterios y temas" }, { titulo: "¿Cómo se comparan?", sub: "Todo el equipo" }, { titulo: "Uno por uno", sub: "Detalle" },
    { titulo: "¿Cómo va cada analista?", sub: "Desempeño individual" }, { titulo: "¿Qué está pendiente?", sub: "Plazos y atrasos" }
  ];
})();
