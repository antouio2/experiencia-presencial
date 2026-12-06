/* ============================================================
   CAPACIDAD OPERATIVA · PRESENTACIONES E INFORME MENSUAL
   Dirección de Experiencia Presencial · Nueva EPS

   1. Diapositivas de cada pestaña (cuatro por pestaña; el
      separador de la sección lo pone tablero-ppt.js).
   2. Informe ejecutivo mensual, con la misma estructura del
      informe de la Gerencia de Experiencia y la plantilla 2026.
      Lo que el archivo no trae (afiliados, resolutividad,
      satisfacción, revisitas, itinerancia…) queda marcado
      "Por completar" para escribirlo a mano en PowerPoint.
   ============================================================ */
(function () {
  "use strict";
  var K = window.CAP_DEP, T = window.TableroDEP;
  if (!K) return;
  var mil = T.mil, pct = T.pct, MES = T.MESES, MESL = T.MESES_L;

  function r0(v) { return v == null ? null : Math.round(v); }
  function pctS(a, b) { return Math.round(pct(a, b)) + "%"; }
  function cv(v) { return v == null || !isFinite(v) ? "sin dato del mes anterior" : (v > 0 ? "+" : "") + Math.round(v) + "% frente al mes anterior"; }
  function nombreMes(ctx) { var m = K.mesSel(ctx); return (MESL[m - 1] || "").toLowerCase(); }
  function regs(f) { return K.grupos(f, "regional").sort(function (a, b) { return K.calc(b.f).vis - K.calc(a.f).vis; }); }
  function serieMes(fm, fn) {
    var meses = K.mesesDe(fm);
    return { cats: meses.map(function (m) { return MES[m - 1]; }), v: meses.map(function (m) { return fn(K.calc(fm.filter(function (d) { return d.mesN === m; }))); }) };
  }
  function tarjetaSede(d, dato, color) {
    return { tag: d.tipo + " · " + d.regional, t1: d.oficina, t2: d.muni + " · " + d.deptoTxt, t3: dato, color: color };
  }

  /* ===================== PESTAÑAS ===================== */
  var PPT = {};

  PPT[1] = function (f, ctx) {
    var c = K.calc(f), a = K.calc(K.anterior(ctx)), m = K.mesSel(ctx), mes = nombreMes(ctx);
    var fm = ctx.base(["mes"]);
    var acum = fm.filter(function (d) { return d.mesN <= m; }).reduce(function (s, d) { return s + d.visitas; }, 0);
    var vis = serieMes(fm, function (g) { return g.vis; });
    var niv = serieMes(fm, function (g) { return g.nivel == null ? null : g.nivel * 100; });
    var esp = serieMes(fm, function (g) { return g.espera == null ? null : g.espera / 60; });
    var uso = serieMes(fm, function (g) { return g.uso == null ? null : g.uso * 100; });
    var cumplen = niv.v.filter(function (v) { return v != null && v >= K.META_SERVICIO; }).length;
    var rr = regs(f);
    return [
      { titulo: "¿Cómo vamos?", sub: "Visitas atendidas en " + mes + " y ritmo de la red presencial",
        kpis: [
          { n: mil(c.vis), t: "Visitas del mes", d: cv(K.variacion(c.vis, a.vis)) },
          { n: mil(acum), t: "Visitas acumuladas", d: "enero a " + mes, c: "c" },
          { n: mil(c.dia), t: "Visitas por día", d: cv(K.variacion(c.dia, a.dia)), c: "d" },
          { n: mil(c.op), t: "Sedes operando", d: mil(c.munis) + " municipios", c: "" },
          { n: mil(c.ases), t: "Asesores en planta", d: c.ases ? mil(c.vis / c.ases) + " visitas por asesor" : "", c: "c" }],
        izq: { tipo: "col", titulo: "Visitas por mes", cats: vis.cats, series: [{ n: "Visitas", v: vis.v }], colores: ["429AC9"] },
        lectura: [
          "En " + mes + " se atendieron " + mil(c.vis) + " visitas (" + cv(K.variacion(c.vis, a.vis)) + ").",
          "En lo corrido del año van " + mil(acum) + " visitas, " + mil(acum / Math.max(1, vis.v.length)) + " en promedio por mes.",
          "Cada día la red atendió en promedio " + mil(c.dia) + " visitas."],
        banner: mil(c.op) + " sedes operando en " + mil(c.munis) + " municipios sostienen la atención presencial del mes.", etiquetaBanner: "Lectura" },
      { titulo: "Nivel de servicio", sub: "Promedio ponderado por visitas frente a la meta de " + K.META_SERVICIO + "%",
        izq: { tipo: "col", titulo: "Nivel de servicio por mes", cats: niv.cats, series: [{ n: "Nivel de servicio", v: niv.v }], pct: true, dec: 1,
          meta: K.META_SERVICIO, metaTxt: "Meta " + K.META_SERVICIO + "%", max: 100, colores: ["1B3A5C"] },
        lectura: [
          "Nivel de servicio de " + mes + ": " + (c.nivel == null ? "sin dato" : Math.round(c.nivel * 100) + "%") + ".",
          cumplen + " de " + niv.v.filter(function (v) { return v != null; }).length + " meses alcanzan la meta de " + K.META_SERVICIO + "%.",
          "Variación frente al mes anterior: " + cv(K.variacion(c.nivel, a.nivel)) + "."] },
      { titulo: "Espera y uso de la capacidad", sub: "Cómo evolucionan el tiempo en sala y la exigencia sobre las sedes",
        izq: { tipo: "linea", titulo: "Espera promedio en sala (minutos)", cats: esp.cats, series: [{ n: "Minutos", v: esp.v.map(r0) }], colores: ["E07A3F"] },
        der: { tipo: "col", titulo: "Uso de la capacidad (visitas / capacidad)", cats: uso.cats, series: [{ n: "Uso", v: uso.v.map(r0) }], pct: true, colores: ["96002E"] },
        banner: "Espera de " + K.mmss(c.espera) + " minutos en " + mes + " y uso de capacidad de " + (c.uso == null ? "—" : Math.round(c.uso * 100) + "%") + ".", etiquetaBanner: "Clave" },
      { titulo: "Resultados por regional", sub: "Visitas, servicio y presión en " + mes,
        izq: { tipo: "tabla", cols: ["Regional", "Visitas", "Nivel de servicio", "Espera", "Uso de capacidad", "Sedes con sobrecarga"],
          anchos: [0.24, 0.14, 0.16, 0.14, 0.16, 0.16],
          filas: rr.map(function (g) { var k = K.calc(g.f);
            return [g.k, mil(k.vis), { t: k.nivel == null ? "—" : Math.round(k.nivel * 100) + "%", color: k.nivel != null && k.nivel * 100 >= K.META_SERVICIO ? "2E8B57" : "C0392B", bold: true },
              K.mmss(k.espera), k.uso == null ? "—" : Math.round(k.uso * 100) + "%", k.ev ? pctS(k.sob, k.ev) : "—"]; }) },
        lectura: rr.length ? ["La regional con más visitas es " + rr[0].k + " (" + pctS(K.calc(rr[0].f).vis, c.vis) + " del total).",
          "Nivel de servicio nacional: " + (c.nivel == null ? "sin dato" : Math.round(c.nivel * 100) + "%") + "."] : [] }
    ];
  };

  PPT[2] = function (f, ctx) {
    var c = K.calc(f), ev = f.filter(function (d) { return d.evaluada; }), mes = nombreMes(ctx);
    var nv = K.NIVELES.slice(0, 3);
    var tot = {}, sob = {};
    ev.forEach(function (d) { if (!d.depMapa) return; tot[d.depMapa] = (tot[d.depMapa] || 0) + 1; if (d.sobre) sob[d.depMapa] = (sob[d.depMapa] || 0) + 1; });
    var v = {}; Object.keys(tot).forEach(function (k) { v[k] = Math.round((sob[k] || 0) / tot[k] * 100); });
    var deps = K.grupos(ev, "deptoTxt").map(function (g) { var s = g.f.filter(function (d) { return d.sobre; }).length; return { k: g.k, s: s, t: g.f.length }; })
      .sort(function (a, b) { return b.s - a.s; });
    var rr = K.grupos(ev, "regional").sort(function (a, b) { return b.f.length - a.f.length; });
    var top = ev.filter(function (d) { return d.uso != null; }).sort(function (a, b) { return b.uso - a.uso; }).slice(0, 8);
    var tipos = K.grupos(ev, "tipo");
    return [
      { titulo: "¿Dónde hay presión?", sub: "Sedes resolutivas medidas contra su capacidad en " + mes,
        kpis: [{ n: mil(c.ev), t: "Sedes evaluadas" }, { n: mil(c.sob), t: "Con sobrecarga", d: pctS(c.sob, c.ev) + " de las evaluadas", c: "m" },
          { n: mil(c.muy), t: "Muy críticas", d: pctS(c.muy, c.ev), c: "b" }, { n: c.uso == null ? "—" : Math.round(c.uso * 100) + "%", t: "Uso de la capacidad", c: "d" }],
        izq: { tipo: "dona", titulo: "Segmentación de presión", cats: nv.map(function (n) { return n.l.replace("Capacidad ", ""); }),
          series: [{ n: "Sedes", v: nv.map(function (n) { return ev.filter(function (d) { return d.med === n.k; }).length; }) }],
          colores: nv.map(function (n) { return n.c; }), centro: { n: mil(c.ev), t: "sedes" } },
        der: { tipo: "apilada", titulo: "Por regional", cats: rr.map(function (g) { return g.k; }),
          series: nv.map(function (n) { return { n: n.l.replace("Capacidad ", ""), v: rr.map(function (g) { return g.f.filter(function (d) { return d.med === n.k; }).length; }) }; }),
          colores: nv.map(function (n) { return n.c; }) }, ancho: 0.42 },
      { titulo: "Mapa de la presión", sub: "Porcentaje de sedes con capacidad crítica o muy crítica por departamento",
        izq: { tipo: "mapa", valores: v, max100: true, fmt: function (x) { return x + "%"; }, escala: ["FDF1EF", "F8D3CD", "EFA79C", "E07A6B", "C0392B", "8E2318"] },
        lectura: deps.slice(0, 5).map(function (d) { return d.k + ": " + d.s + " de " + d.t + " sedes con sobrecarga."; }),
        tituloLectura: "Departamentos con más sedes en sobrecarga" },
      { titulo: "Las sedes más exigidas", sub: "Visitas del mes frente a su capacidad",
        izq: { tipo: "tarjetas", cols: 4, items: top.map(function (d) {
          return tarjetaSede(d, Math.round(d.uso * 100) + "% de su capacidad · " + mil(d.visitas) + " visitas", d.med === "muy" ? "C0392B" : "E0A030"); }) },
        banner: "Por encima de 100%, la sede atiende más visitas de las que su capacidad instalada permite.", etiquetaBanner: "Cómo leerlo" },
      { titulo: "Sobrecarga por tipo de punto y departamento", sub: "Dónde se concentra la presión",
        izq: { tipo: "barra", titulo: "Sedes con sobrecarga por tipo de punto (%)", cats: tipos.map(function (g) { return K.TIPOS[g.k] || g.k; }),
          series: [{ n: "Sobrecarga", v: tipos.map(function (g) { return Math.round(pct(g.f.filter(function (d) { return d.sobre; }).length, g.f.length)); }) }], pct: true, colores: ["C0392B"] },
        der: { tipo: "tabla", titulo: "Departamentos con más sedes en sobrecarga", cols: ["Departamento", "En sobrecarga", "Evaluadas", "%"], anchos: [0.4, 0.2, 0.2, 0.2],
          filas: deps.slice(0, 10).map(function (d) { return [d.k, mil(d.s), mil(d.t), pctS(d.s, d.t)]; }) } }
    ];
  };

  PPT[3] = function (f, ctx) {
    var c = K.calc(f), mes = nombreMes(ctx);
    var tipos = K.grupos(f, "tipo").sort(function (a, b) { return K.calc(b.f).vis - K.calc(a.f).vis; });
    var rr = regs(f), tk = tipos.map(function (g) { return g.k; });
    var top = f.slice().sort(function (a, b) { return b.visitas - a.visitas; }).slice(0, 12);
    var conA = tipos.filter(function (g) { return K.calc(g.f).ases; });
    return [
      { titulo: "¿Cómo se reparte la atención?", sub: "Visitas por tipo de punto en " + mes,
        kpis: tipos.slice(0, 5).map(function (g, i) { var k = K.calc(g.f); return { n: mil(k.vis), t: K.TIPOS[g.k] || g.k, d: pctS(k.vis, c.vis) + " de las visitas", c: ["", "c", "d", "b", "ok"][i] }; }),
        izq: { tipo: "dona", titulo: "Participación por tipo de punto", cats: tipos.map(function (g) { return K.TIPOS[g.k] || g.k; }),
          series: [{ n: "Visitas", v: tipos.map(function (g) { return K.calc(g.f).vis; }) }], colores: tipos.map(function (g) { return K.COLOR_TIPO[g.k] || "#7E8CA0"; }),
          centro: { n: mil(c.vis), t: "visitas" } },
        lectura: tipos.slice(0, 4).map(function (g) { var k = K.calc(g.f); return (K.TIPOS[g.k] || g.k) + ": " + mil(k.vis) + " visitas en " + mil(g.f.length) + " sedes."; }) },
      { titulo: "Visitas por regional", sub: "Cómo se distribuye la operación en el territorio",
        izq: { tipo: "barra", titulo: "Visitas por regional", cats: rr.map(function (g) { return g.k; }), series: [{ n: "Visitas", v: rr.map(function (g) { return K.calc(g.f).vis; }) }], colores: ["2E8B8B"] },
        der: { tipo: "apilada", titulo: "Regional y tipo de punto", cats: rr.map(function (g) { return g.k; }), porcentaje: true, valores: false,
          series: tk.map(function (t) { return { n: t, v: rr.map(function (g) { return g.f.filter(function (d) { return d.tipo === t; }).reduce(function (s, d) { return s + d.visitas; }, 0); }) }; }),
          colores: tk.map(function (t) { return K.COLOR_TIPO[t] || "#7E8CA0"; }) } },
      { titulo: "Carga por asesor", sub: "Promedio de visitas por asesor de planta en cada tipo de punto",
        izq: { tipo: "barra", titulo: "Visitas por asesor", cats: conA.map(function (g) { return K.TIPOS[g.k] || g.k; }),
          series: [{ n: "Visitas por asesor", v: conA.map(function (g) { var k = K.calc(g.f); return Math.round(k.vis / k.ases); }) }], colores: ["1B3A5C"] },
        lectura: ["En promedio cada asesor de planta atendió " + (c.ases ? mil(c.vis / c.ases) : "—") + " visitas en " + mes + ".",
          mil(c.ases) + " asesores de planta en la selección."] },
      { titulo: "Las sedes con más visitas", sub: "Doce sedes que más atendieron en " + mes,
        izq: { tipo: "tabla", cols: ["Sede", "Tipo", "Municipio", "Visitas", "Asesores", "Visitas por asesor"], anchos: [0.28, 0.1, 0.22, 0.14, 0.12, 0.14],
          filas: top.map(function (d) { return [d.oficina, d.tipo, d.muni, mil(d.visitas), d.asesPlanta == null ? "—" : mil(d.asesPlanta), d.asesPlanta ? mil(d.visitas / d.asesPlanta) : "—"]; }) } }
    ];
  };

  PPT[4] = function (f, ctx) {
    var c = K.calc(f), a = K.calc(K.anterior(ctx)), mes = nombreMes(ctx), rr = regs(f);
    var conE = f.filter(function (d) { return d.espera != null; });
    var rangos = [["Menos de 15 min", 0, 900], ["15 a 30 min", 900, 1800], ["30 a 60 min", 1800, 3600], ["60 a 90 min", 3600, 5400], ["Más de 90 min", 5400, 1e9]];
    var top = conE.slice().sort(function (x, y) { return y.espera - x.espera; }).slice(0, 8);
    var med = f.filter(function (d) { return d.nivel != null; }), ok = med.filter(function (d) { return d.nivel * 100 >= K.META_SERVICIO; }).length;
    return [
      { titulo: "¿Cuánto esperan los afiliados?", sub: "Tiempo en sala y nivel de servicio en " + mes,
        kpis: [{ n: K.mmss(c.espera), t: "Espera promedio", d: cv(K.variacion(c.espera, a.espera)) },
          { n: c.nivel == null ? "—" : Math.round(c.nivel * 100) + "%", t: "Nivel de servicio", d: "meta " + K.META_SERVICIO + "%", c: c.nivel != null && c.nivel * 100 >= K.META_SERVICIO ? "ok" : "m" },
          { n: mil(ok), t: "Sedes que cumplen", d: pctS(ok, med.length) + " de las medidas", c: "c" },
          { n: mil(conE.filter(function (d) { return d.espera >= 3600; }).length), t: "Espera de una hora o más", c: "b" }],
        izq: { tipo: "barra", titulo: "Nivel de servicio por regional (%)", cats: rr.map(function (g) { return g.k; }),
          series: [{ n: "Nivel de servicio", v: rr.map(function (g) { var n = K.pond(g.f, "nivel"); return n == null ? null : Math.round(n * 100); }) }], pct: true, max: 100, colores: ["C77D2E"] },
        lectura: ["Meta de nivel de servicio: " + K.META_SERVICIO + "% o más.", "Sedes que la cumplen en " + mes + ": " + mil(ok) + " de " + mil(med.length) + "."] },
      { titulo: "Espera por regional y por rango", sub: "Minutos en sala ponderados por visitas",
        izq: { tipo: "barra", titulo: "Espera promedio por regional (min)", cats: rr.map(function (g) { return g.k; }),
          series: [{ n: "Minutos", v: rr.map(function (g) { var e = K.pond(g.f, "espera"); return e == null ? null : Math.round(e / 60); }) }], colores: ["E07A3F"] },
        der: { tipo: "col", titulo: "Sedes según su espera", cats: rangos.map(function (r) { return r[0]; }),
          series: [{ n: "Sedes", v: rangos.map(function (r) { return conE.filter(function (d) { return d.espera >= r[1] && d.espera < r[2]; }).length; }) }], colores: ["1B3A5C"] } },
      { titulo: "Las esperas más largas", sub: "Sedes con mayor tiempo promedio en sala",
        izq: { tipo: "tarjetas", cols: 4, items: top.map(function (d) { return tarjetaSede(d, K.mmss(d.espera) + " en sala · " + mil(d.visitas) + " visitas", d.espera >= 5400 ? "C0392B" : "E07A3F"); }) } },
      { titulo: "Servicio por regional", sub: "Resumen de espera y cumplimiento",
        izq: { tipo: "tabla", cols: ["Regional", "Visitas", "Espera promedio", "Nivel de servicio", "Sedes que cumplen la meta"], anchos: [0.26, 0.16, 0.18, 0.18, 0.22],
          filas: rr.map(function (g) { var k = K.calc(g.f), m2 = g.f.filter(function (d) { return d.nivel != null; });
            var o2 = m2.filter(function (d) { return d.nivel * 100 >= K.META_SERVICIO; }).length;
            return [g.k, mil(k.vis), K.mmss(k.espera), k.nivel == null ? "—" : Math.round(k.nivel * 100) + "%", mil(o2) + " de " + mil(m2.length)]; }) } }
    ];
  };

  PPT[5] = function (f, ctx) {
    var n = K.novFiltradas(ctx), c = K.calcNov(n), m = K.mesSel(ctx), mes = nombreMes(ctx);
    if (!K.NOV().length) return [{ titulo: "¿Cuáles son las novedades?", sub: "Sin tabla de novedades", lectura: ["El archivo no trae la tabla de novedades."] }];
    var tipos = T.agrupar(n, "novedad"), desc = T.agrupar(n, "desc").slice(0, 8);
    var todas = K.novFiltradas(ctx, true), meses = K.mesesDe(todas);
    var rr = K.grupos(n, "regional").sort(function (a, b) { return b.f.length - a.f.length; });
    var pen = n.filter(function (d) { return !d.cerrada; }).sort(function (a, b) { return (a.fecha || 0) - (b.fecha || 0); }).slice(0, 8);
    var prev = todas.filter(function (d) { return d.mesN === m - 1; }).length;
    return [
      { titulo: "¿Cuáles son las novedades?", sub: "Incidentes que afectaron la atención presencial en " + mes,
        kpis: [{ n: mil(c.tot), t: "Novedades registradas", d: ctx.filtro.mes ? cv(K.variacion(c.tot, prev)) : "" },
          { n: mil(c.ofi), t: "Sedes con novedades", c: "b" }, { n: pctS(c.cer, c.tot), t: "Ya cerradas", c: "ok" },
          { n: c.dias == null ? "—" : c.dias.toFixed(1).replace(".", ","), t: "Días de afectación", d: "promedio", c: "d" }, { n: mil(c.pen), t: "Pendientes", c: c.pen ? "m" : "ok" }],
        izq: { tipo: "dona", titulo: "Tipos de novedad", cats: tipos.map(function (x) { return x.k; }), series: [{ n: "Novedades", v: tipos.map(function (x) { return x.v; }) }],
          centro: { n: mil(c.tot), t: "novedades" } },
        der: { tipo: "barra", titulo: "Lo que más se repite", cats: desc.map(function (x) { return x.k; }), series: [{ n: "Novedades", v: desc.map(function (x) { return x.v; }) }], colores: ["8E5BA6"], corte: 38 } },
      { titulo: "Evolución de las novedades", sub: "Novedades registradas mes a mes",
        izq: { tipo: "col", titulo: "Novedades por mes", cats: meses.map(function (x) { return MES[x - 1]; }),
          series: [{ n: "Novedades", v: meses.map(function (x) { return todas.filter(function (d) { return d.mesN === x; }).length; }) }], colores: ["8E5BA6"] },
        lectura: tipos.slice(0, 3).map(function (x) { return x.k + ": " + mil(x.v) + " (" + pctS(x.v, c.tot) + ")."; }) },
      { titulo: "Novedades por regional", sub: "Estado de gestión",
        izq: { tipo: "apilada", titulo: "Cerradas y pendientes por regional", cats: rr.map(function (g) { return g.k; }),
          series: [{ n: "Cerradas", v: rr.map(function (g) { return g.f.filter(function (d) { return d.cerrada; }).length; }) },
                   { n: "Pendientes", v: rr.map(function (g) { return g.f.filter(function (d) { return !d.cerrada; }).length; }) }], colores: ["2E8B57", "C0392B"] },
        der: { tipo: "dona", titulo: "Origen de la novedad", cats: ["Técnico", "Administrativo", "Sin clasificar"],
          series: [{ n: "Novedades", v: ["Técnico", "Administrativo", "Sin clasificar"].map(function (h) { return n.filter(function (d) { return d.homo === h; }).length; }) }],
          colores: ["1B3A5C", "429AC9", "B9C4D4"] } },
      { titulo: "Lo que sigue pendiente", sub: "Novedades sin cerrar, de la más antigua a la más reciente",
        izq: { tipo: "tarjetas", cols: 4, vacio: "No hay novedades pendientes en la selección.", items: pen.map(function (d) {
          return { tag: d.novedad + " · " + d.regional, t1: d.oficina, t2: d.desc, t3: d.fecha ? "Desde el " + T.fechaTxt(d.fecha) : "", color: "C0392B" }; }) } }
    ];
  };

  PPT[6] = function (f, ctx) {
    var mes = nombreMes(ctx);
    function t(titulo, lista, dato) {
      return { titulo: "Uno por uno", sub: titulo + " · " + mes,
        izq: { tipo: "tabla", cols: ["Sede", "Tipo", "Municipio", "Visitas", "Uso", "Espera", "Nivel de servicio"], anchos: [0.27, 0.08, 0.2, 0.12, 0.1, 0.1, 0.13],
          filas: lista.slice(0, 12).map(function (d) { return [d.oficina, d.tipo, d.muni, mil(d.visitas), d.uso == null ? "—" : Math.round(d.uso * 100) + "%", K.mmss(d.espera), d.nivel == null ? "—" : Math.round(d.nivel * 100) + "%"]; }) } };
    }
    return [
      t("Sedes con más visitas", f.slice().sort(function (a, b) { return b.visitas - a.visitas; })),
      t("Sedes con mayor uso de su capacidad", f.filter(function (d) { return d.uso != null; }).sort(function (a, b) { return b.uso - a.uso; })),
      t("Sedes con mayor espera", f.filter(function (d) { return d.espera != null; }).sort(function (a, b) { return b.espera - a.espera; })),
      t("Sedes con menor nivel de servicio", f.filter(function (d) { return d.nivel != null && d.visitas > 0; }).sort(function (a, b) { return a.nivel - b.nivel; }))
    ];
  };

  /* ===================== INFORME MENSUAL ===================== */
  async function informe(ctx) {
    var P = window.PptDEP, C = P.C, Fn = P.F;
    await P.precargar();
    var m = K.mesSel(ctx), MESN = MESL[m - 1] || "", anio = new Date().getFullYear();
    var todos = ctx.datos(), mesD = todos.filter(function (d) { return d.mesN === m; }), antD = todos.filter(function (d) { return d.mesN === m - 1; });
    var c = K.calc(mesD), a = K.calc(antD);
    var acum = todos.filter(function (d) { return d.mesN <= m; });
    var visAcum = acum.reduce(function (s, d) { return s + d.visitas; }, 0);
    var nMeses = K.mesesDe(acum).length || 1;
    var corte = "Corte: " + MESN + " de " + anio;
    var p = P.nuevaPres(); p.title = "Informe ejecutivo " + MESN + " " + anio;

    function porCompletar(s, x, y, w, h, t) {
      s.addShape(p.ShapeType.roundRect, { x: x, y: y, w: w, h: h, fill: { color: "FFF8EC" }, line: { color: "E0A030", width: 1, dashType: "dash" }, rectRadius: 0.06 });
      s.addText(t || "Por completar", { x: x, y: y, w: w, h: h, fontFace: Fn, fontSize: 10, italic: true, color: "B5791A", align: "center", valign: "middle" });
    }
    function tile(s, x, y, w, h, valor, etiqueta, nota, colorValor, fondo) {
      s.addShape(p.ShapeType.roundRect, { x: x, y: y, w: w, h: h, fill: { color: fondo || "E9EDF2" }, line: { type: "none" }, rectRadius: 0.06 });
      s.addText(valor == null ? "Por completar" : String(valor), { x: x + 0.1, y: y + (nota ? 0.3 : 0.08), w: w - 0.2, h: h * 0.55 - (nota ? 0.22 : 0), fontFace: Fn, fontSize: valor == null ? 11 : 22, bold: true,
        italic: valor == null, color: valor == null ? "B5791A" : (colorValor || C.navy), align: "center", valign: "bottom", fit: "shrink" });
      s.addText(etiqueta, { x: x + 0.1, y: y + h * 0.62, w: w - 0.2, h: h * 0.34, fontFace: Fn, fontSize: 9, color: C.gris, align: "center", valign: "top", fit: "shrink" });
      if (nota) s.addText(nota, { x: x + 0.1, y: y + 0.04, w: w - 0.18, h: 0.26, fontFace: Fn, fontSize: 8, bold: true, color: /^\+/.test(nota) ? C.verde : (/^-/.test(nota) ? C.rojo2 : C.gris2), align: "right", fit: "shrink" });
    }
    function cvTxt(v) { return v == null || !isFinite(v) ? "" : (v > 0 ? "+" : "") + Math.round(v) + "% CV mes anterior"; }
    function cajaTexto(s, x, y, w, h, titulo, puntos, color) {
      s.addShape(p.ShapeType.rect, { x: x, y: y, w: w, h: 0.28, fill: { color: color || C.navy }, line: { type: "none" } });
      s.addText(titulo, { x: x + 0.1, y: y, w: w - 0.2, h: 0.28, fontFace: Fn, fontSize: 9, bold: true, color: C.blanco, valign: "middle", margin: 0 });
      s.addShape(p.ShapeType.rect, { x: x, y: y + 0.28, w: w, h: h - 0.28, fill: { color: C.blanco }, line: { color: "C9D3DF", width: 0.75 } });
      s.addText(puntos.map(function (t) { return { text: t, options: { bullet: true, breakLine: true, paraSpaceAfter: 4 } }; }),
        { x: x + 0.1, y: y + 0.33, w: w - 0.2, h: h - 0.38, fontFace: Fn, fontSize: 8.5, color: C.tinta, valign: "top", fit: "shrink", margin: 0 });
    }

    /* 1. portada */
    P.portada(p, { titulo: "Informe ejecutivo Gerencia de Experiencia", subtitulo: "Resultados de la operación " + MESN + " " + anio, linea3: "Dirección de Experiencia Presencial" });
    /* 2. separador */
    P.separador(p, 6, "Dirección Experiencia Presencial", "Resultados de " + MESN.toLowerCase());
    /* 3. agenda */
    var s = P.contenido(p, "Comportamiento del modelo de atención presencial en territorio", "", corte);
    s.addShape(p.ShapeType.rect, { x: 1.1, y: 1.55, w: 0.08, h: 4.9, fill: { color: C.vino }, line: { type: "none" } });
    s.addText([
      { text: "Estado del modelo de atención presencial", options: { bold: true, fontSize: 18, color: C.tinta, breakLine: true, paraSpaceAfter: 6 } },
      { text: "¿Cómo cerró el modelo este mes?", options: { bullet: true, fontSize: 14, breakLine: true } },
      { text: "¿Cómo está configurado y cómo está respondiendo?", options: { bullet: true, fontSize: 14, breakLine: true } },
      { text: "¿Dónde está ocurriendo la operación?", options: { bullet: true, fontSize: 14, breakLine: true } },
      { text: "¿Cómo vivió el afiliado el modelo?", options: { bullet: true, fontSize: 14, breakLine: true } },
      { text: "¿Qué amenaza la estabilidad del modelo?", options: { bullet: true, fontSize: 14, breakLine: true, paraSpaceAfter: 14 } },
      { text: "Modelo de gestión territorial", options: { bold: true, fontSize: 18, color: C.tinta, breakLine: true, paraSpaceAfter: 6 } },
      { text: "Gestión del portafolio de proyectos", options: { bullet: true, fontSize: 14, breakLine: true } },
      { text: "Estrategia territorial y enfoque diferencial", options: { bullet: true, fontSize: 14, breakLine: true } },
      { text: "Apoyo a la gestión territorial", options: { bullet: true, fontSize: 14 } }
    ], { x: 1.6, y: 1.55, w: 9.5, h: 4.9, fontFace: Fn, color: C.gris, valign: "top" });

    /* 4. estado del modelo */
    s = P.contenido(p, "Estado del modelo de atención presencial", "¿Cómo cerró el modelo este mes?", corte);
    s.addText("Corte: enero – " + MESN.toLowerCase() + " " + anio, { x: 0.45, y: 1.2, w: 6, h: 0.25, fontFace: Fn, fontSize: 9, color: C.gris2 });
    var munis = {}; mesD.forEach(function (d) { munis[d.muni + d.deptoTxt] = 1; });
    var fichas = [["Afiliados", null], ["Oficinas activas", mil(c.op)], ["Municipios con presencia", mil(Object.keys(munis).length)],
      ["Asesores en planta", mil(c.ases)], ["Promedio de visitas al mes", mil(visAcum / nMeses)], ["Promedio de visitas al día", mil(c.dia)]];
    fichas.forEach(function (fi, i) {
      var x = 0.45 + (i % 3) * 2.05, y = 1.5 + Math.floor(i / 3) * 0.78;
      s.addShape(p.ShapeType.roundRect, { x: x, y: y, w: 1.95, h: 0.68, fill: { color: "F7E8EC" }, line: { type: "none" }, rectRadius: 0.05 });
      s.addText(fi[0], { x: x + 0.06, y: y, w: 0.9, h: 0.68, fontFace: Fn, fontSize: 8, color: C.gris, valign: "middle", fit: "shrink" });
      if (fi[1] == null) s.addText("Por completar", { x: x + 0.95, y: y, w: 0.96, h: 0.68, fontFace: Fn, fontSize: 9, italic: true, color: "B5791A", valign: "middle", align: "right" });
      else s.addText(fi[1], { x: x + 0.9, y: y, w: 1.0, h: 0.68, fontFace: Fn, fontSize: 14, bold: true, color: C.navy, valign: "middle", align: "right", fit: "shrink" });
    });
    /* índice: no está en los datos */
    s.addText("Índice del modelo", { x: 0.45, y: 3.2, w: 2.6, h: 0.3, fontFace: Fn, fontSize: 11, bold: true, color: C.navy });
    porCompletar(s, 0.45, 3.5, 2.5, 1.9, "Índice /100\nPor completar");
    s.addShape(p.ShapeType.roundRect, { x: 3.1, y: 3.5, w: 3.2, h: 1.9, fill: { color: "F7E8EC" }, line: { type: "none" }, rectRadius: 0.06 });
    s.addText([{ text: "95–100: ", options: { bold: true, color: C.verde } }, { text: "operación saludable.", options: { breakLine: true } },
      { text: "90–94,99: ", options: { bold: true, color: C.ambar } }, { text: "estable con alertas.", options: { breakLine: true } },
      { text: "80–89,99: ", options: { bold: true, color: C.naranja } }, { text: "operación en riesgo.", options: { breakLine: true } },
      { text: "<80: ", options: { bold: true, color: C.rojo2 } }, { text: "operación crítica." }],
      { x: 3.25, y: 3.6, w: 2.95, h: 1.7, fontFace: Fn, fontSize: 10, color: C.tinta, valign: "middle" });
    tile(s, 6.55, 1.5, 3.05, 1.25, mil(visAcum), "Visitas acumuladas " + anio, "", C.navy);
    tile(s, 9.75, 1.5, 3.05, 1.25, null, "Resolutividad en primer contacto");
    tile(s, 6.55, 2.88, 3.05, 1.25, c.nivel == null ? "—" : Math.round(c.nivel * 100) + "%", "Nivel de servicio", cvTxt(K.variacion(c.nivel, a.nivel)), c.nivel != null && c.nivel * 100 >= K.META_SERVICIO ? C.verde : C.rojo2);
    tile(s, 9.75, 2.88, 3.05, 1.25, K.mmss(c.espera), "Tiempo promedio de espera", cvTxt(K.variacion(c.espera, a.espera)), C.navy);
    tile(s, 6.55, 4.26, 3.05, 1.25, null, "Satisfacción del afiliado");
    tile(s, 9.75, 4.26, 3.05, 1.25, null, "Índice de revisitas");
    cajaTexto(s, 0.45, 5.65, 6.0, 1.3, "CONCLUSIONES", [
      "En " + MESN.toLowerCase() + " se atendieron " + mil(c.vis) + " visitas (" + (cvTxt(K.variacion(c.vis, a.vis)) || "sin dato del mes anterior") + ").",
      "El nivel de servicio fue " + (c.nivel == null ? "sin dato" : Math.round(c.nivel * 100) + "%") + " frente a una meta de " + K.META_SERVICIO + "%.",
      "Tiempo promedio de espera en sala: " + K.mmss(c.espera) + "."]);
    cajaTexto(s, 6.55, 5.65, 6.25, 1.3, "ALERTAS", [
      mil(c.sob) + " sedes con sobrecarga (" + pctS(c.sob, c.ev) + " de las evaluadas).",
      "Completar a mano: afiliados, resolutividad, satisfacción, revisitas e índice del modelo."], C.vino);

    /* 5. configuración */
    s = P.contenido(p, "Configuración del modelo", "¿Cómo está configurado y cómo está respondiendo?", corte);
    s.addText([{ text: "TOTAL DE ATENCIONES " + MESN.toUpperCase() + " " + anio + ":  ", options: { fontSize: 13, bold: true, color: C.navy } },
      { text: mil(c.vis), options: { fontSize: 20, bold: true, color: C.navy } }], { x: 0.45, y: 1.2, w: 6.5, h: 0.45, fontFace: Fn });
    var orden = ["OAA", "PAF", "PAA-R", "PAA", "POD"];
    var tv = orden.map(function (t) { var g = mesD.filter(function (d) { return d.tipo === t; }); return { t: t, v: K.calc(g).vis, a: K.calc(antD.filter(function (d) { return d.tipo === t; })).vis }; }).filter(function (x) { return x.v; });
    P.grafica(p, s, { tipo: "dona", cats: tv.map(function (x) { return K.TIPOS[x.t] || x.t; }), series: [{ n: "Visitas", v: tv.map(function (x) { return x.v; }) }],
      colores: tv.map(function (x) { return K.COLOR_TIPO[x.t]; }) }, 0.45, 1.7, 3.6, 3.3);
    tv.slice(0, 4).forEach(function (x, i) {
      tile(s, 4.2 + (i % 2) * 1.85, 1.75 + Math.floor(i / 2) * 1.2, 1.75, 1.1, mil(x.v), K.TIPOS[x.t] || x.t, cvTxt(K.variacion(x.v, x.a)), C.navy, "E9EDF2");
    });
    tile(s, 4.2, 4.2, 1.75, 1.1, null, "Atención itinerante", "", null, "DCEBF7");
    tile(s, 6.05, 4.2, 1.75, 1.1, null, "Atención diferencial", "", null, "DCEBF7");
    var serieV = K.mesesDe(todos).filter(function (x) { return x <= m; });
    P.grafica(p, s, { tipo: "col", titulo: "Atenciones " + anio, cats: serieV.map(function (x) { return MES[x - 1]; }),
      series: [{ n: "Visitas", v: serieV.map(function (x) { return K.calc(todos.filter(function (d) { return d.mesN === x; })).vis; }) }], colores: ["96002E"] }, 8.0, 1.15, 4.9, 2.25);
    var evm = mesD.filter(function (d) { return d.evaluada; });
    var seg = [["Muy crítico", "muy", "C0392B"], ["Crítico", "cri", "E0A030"], ["Estable", "opt", "2E8B57"]];
    P.grafica(p, s, { tipo: "dona", titulo: "Segmentación de presión nacional", cats: seg.map(function (x) { return x[0]; }),
      series: [{ n: "Sedes", v: seg.map(function (x) { return evm.filter(function (d) { return d.med === x[1]; }).length; }) }],
      colores: seg.map(function (x) { return x[2]; }), centro: { n: mil(evm.length), t: "sedes evaluadas" } }, 8.0, 3.5, 4.9, 2.6);
    var permanentes = {}; mesD.filter(function (d) { return d.tipo === "OAA" || d.tipo === "PAF"; }).forEach(function (d) { permanentes[d.muni + d.deptoTxt] = 1; });
    tile(s, 0.45, 5.25, 3.6, 0.95, mil(Object.keys(permanentes).length), "Municipios con oficina permanente (OAA o PAF)", "", C.verde, "E6F4EC");
    tile(s, 4.2, 5.4, 3.6, 0.8, null, "Asesores de atención itinerante", "", null, "E6F4EC");

    /* 6. territorialización */
    s = P.contenido(p, "Territorialización del modelo OAA + PAF", "¿Dónde está ocurriendo la operación?", corte);
    var op = mesD.filter(function (d) { return d.tipo === "OAA" || d.tipo === "PAF"; });
    var rr = K.grupos(op, "regional").sort(function (x, y) { return K.calc(y.f).vis - K.calc(x.f).vis; });
    P.grafica(p, s, { tipo: "barra", titulo: "Visitas por regional", cats: rr.map(function (g) { return g.k; }), series: [{ n: "Visitas", v: rr.map(function (g) { return K.calc(g.f).vis; }) }], colores: ["B04A6E"] }, 0.45, 1.3, 3.9, 4.3);
    P.tabla(p, s, { titulo: "Nivel de capacidad", cols: ["Regional", "Sobrecarga", "Sedes"], anchos: [0.5, 0.25, 0.25],
      filas: rr.map(function (g) { var k = K.calc(g.f); return [g.k, { t: k.ev ? pctS(k.sob, k.ev) : "—", color: "C0392B", bold: true }, mil(k.ev)]; }) }, 4.45, 1.3, 3.0, 4.3);
    var ct = K.calc(op);
    s.addShape(p.ShapeType.rect, { x: 0.45, y: 5.75, w: 7.0, h: 0.75, fill: { color: "B04A6E" }, line: { type: "none" } });
    s.addText([{ text: "Totales nacionales   ", options: { bold: true } }, { text: mil(ct.vis) + " visitas   ", options: { bold: true, fontSize: 16 } },
      { text: "Sobrecarga en la capacidad " + pctS(ct.sob, ct.ev) + " (" + mil(ct.sob) + " sedes)" }],
      { x: 0.6, y: 5.75, w: 6.8, h: 0.75, fontFace: Fn, fontSize: 12, color: C.blanco, valign: "middle" });
    var tot = {}, sb = {};
    op.filter(function (d) { return d.evaluada; }).forEach(function (d) { if (!d.depMapa) return; tot[d.depMapa] = (tot[d.depMapa] || 0) + 1; if (d.sobre) sb[d.depMapa] = (sb[d.depMapa] || 0) + 1; });
    var vm = {}; Object.keys(tot).forEach(function (k) { vm[k] = Math.round((sb[k] || 0) / tot[k] * 100); });
    P.mapa(p, s, { titulo: "Sedes con sobrecarga por departamento", valores: vm, max100: true, fmt: function (x) { return x + "%"; },
      escala: ["E6F4EC", "BFE3CC", "F5D58A", "EFA79C", "C0392B", "8E2318"] }, 7.65, 1.25, 2.6, 5.3);
    cajaTexto(s, 10.4, 1.3, 2.45, 5.2, "CONCLUSIONES", [
      "La regional con más visitas en OAA y PAF es " + (rr[0] ? rr[0].k : "—") + ".",
      mil(ct.sob) + " de " + mil(ct.ev) + " sedes OAA y PAF operan con sobrecarga.",
      "Índice de visitas por población: por completar."]);

    /* 7. experiencia del afiliado */
    s = P.contenido(p, "Experiencia del afiliado", "¿Cómo vivió el afiliado el modelo?", corte);
    tile(s, 0.45, 1.3, 2.35, 1.2, null, "Índice de experiencia", "", null, "E9EDF2");
    tile(s, 2.95, 1.3, 2.35, 1.2, null, "Resolutividad", "", null, "DCEBF7");
    tile(s, 5.45, 1.3, 2.35, 1.2, K.mmss(c.espera), "Tiempo de espera", cvTxt(K.variacion(c.espera, a.espera)), C.rojo2, "DCEBF7");
    tile(s, 7.95, 1.3, 2.35, 1.2, null, "Revisitas", "", null, "DCEBF7");
    tile(s, 10.45, 1.3, 2.35, 1.2, c.nivel == null ? "—" : Math.round(c.nivel * 100) + "%", "Nivel de servicio", cvTxt(K.variacion(c.nivel, a.nivel)), C.rojo2, "DCEBF7");
    s.addText("Encuesta de experiencia", { x: 0.45, y: 2.7, w: 3.0, h: 0.3, fontFace: Fn, fontSize: 11, bold: true, color: C.navy });
    P.tabla(p, s, { cols: ["Atributo", "Resultado"], anchos: [0.6, 0.4], filas: ["Trato", "Satisfacción", "Esfuerzo", "Resolutividad"].map(function (x) { return [x, { t: "Por completar", color: "B5791A" }]; }) }, 0.45, 3.05, 3.0, 2.0);
    var rrN = K.grupos(mesD, "regional").map(function (g) { var n = K.pond(g.f, "nivel"); return { k: g.k, v: n == null ? null : Math.round(n * 100) }; }).sort(function (x, y) { return (x.v || 0) - (y.v || 0); });
    P.grafica(p, s, { tipo: "barra", titulo: "Nivel de servicio por regional (%)", cats: rrN.map(function (x) { return x.k; }), series: [{ n: "Nivel de servicio", v: rrN.map(function (x) { return x.v; }) }], pct: true, max: 100, colores: ["2E8B57"] }, 3.6, 2.7, 4.2, 3.0);
    var sm = K.mesesDe(todos).filter(function (x) { return x <= m; });
    P.grafica(p, s, { tipo: "col", titulo: "Nivel de servicio " + anio, cats: sm.map(function (x) { return MES[x - 1]; }),
      series: [{ n: "Nivel de servicio", v: sm.map(function (x) { var n = K.calc(todos.filter(function (d) { return d.mesN === x; })).nivel; return n == null ? null : Math.round(n * 100); }) }],
      pct: true, max: 100, meta: K.META_SERVICIO, metaTxt: "Meta " + K.META_SERVICIO + "%", colores: ["E8A0B4"] }, 8.0, 2.7, 4.85, 3.0);
    cajaTexto(s, 0.45, 5.85, 8.6, 1.1, "CONCLUSIONES", ["Nivel de servicio de " + MESN.toLowerCase() + ": " + (c.nivel == null ? "sin dato" : Math.round(c.nivel * 100) + "%") + "; espera promedio " + K.mmss(c.espera) + ".",
      "Completar a mano los resultados de la medición de experiencia del afiliado."]);
    porCompletar(s, 9.2, 5.85, 3.65, 1.1, "Meta del indicador de experiencia\nPor completar");

    /* 8. continuidad */
    s = P.contenido(p, "Continuidad de la atención presencial", "Incidentes que afectan la atención presencial", corte);
    var nov = K.NOV().filter(function (d) { return d.mesN === m; }), novA = K.NOV().filter(function (d) { return d.mesN === m - 1; });
    if (!nov.length && !K.NOV().length) {
      porCompletar(s, 0.45, 1.4, 12.4, 4.8, "El archivo no trae la tabla de novedades.\nCárguela para completar esta diapositiva.");
    } else {
      var cn = K.calcNov(nov);
      var resol = mesD.filter(function (d) { return d.tipo === "OAA" || d.tipo === "PAF"; });
      var conNov = {}; nov.forEach(function (d) { conNov[T.norm(d.oficina)] = 1; });
      var redAfect = resol.filter(function (d) { return conNov[T.norm(d.oficina)]; }).length;
      var fichas2 = [[mil(cn.tot), "incidentes registrados", cvTxt(K.variacion(cn.tot, novA.length)).replace(" CV mes anterior", " vs. mes anterior")],
        [mil(cn.ofi), "sedes con incidentes", pctS(redAfect, resol.length) + " de la red resolutiva afectada"],
        [pctS(cn.cer, cn.tot), "de los incidentes ya gestionados", ""],
        [cn.dias == null ? "—" : cn.dias.toFixed(1).replace(".", ",") + " días", "duración promedio de afectación", ""]];
      fichas2.forEach(function (fi, i) {
        var x = 0.45 + i * 3.12;
        s.addShape(p.ShapeType.roundRect, { x: x, y: 1.25, w: 3.0, h: 0.85, fill: { color: "F4F6F9" }, line: { color: C.linea, width: 0.5 }, rectRadius: 0.06 });
        s.addText([{ text: fi[0] + "  ", options: { fontSize: 20, bold: true, color: C.navy } }, { text: fi[1], options: { fontSize: 9, color: C.gris, breakLine: true } },
          { text: fi[2], options: { fontSize: 8.5, bold: true, color: /^-/.test(fi[2]) ? C.verde : C.rojo2 } }], { x: x + 0.12, y: 1.25, w: 2.8, h: 0.85, fontFace: Fn, valign: "middle", fit: "shrink" });
      });
      var tip = T.agrupar(nov, "novedad");
      P.grafica(p, s, { tipo: "barra", titulo: "Principales tipologías de incidentes", cats: tip.map(function (x) { return x.k; }), series: [{ n: "Incidentes", v: tip.map(function (x) { return x.v; }) }], colores: ["1B3A5C"] }, 0.45, 2.3, 4.3, 2.4);
      P.grafica(p, s, { tipo: "dona", titulo: "Estado de gestión", cats: ["Gestionados", "Pendientes"], series: [{ n: "Incidentes", v: [cn.cer, cn.pen] }], colores: ["1B3A5C", "42B1E2"],
        centro: { n: mil(cn.tot), t: "incidentes" } }, 4.9, 2.3, 3.6, 2.4);
      var rn = T.agrupar(nov, "regional");
      P.grafica(p, s, { tipo: "barra", titulo: "Incidentes por regional", cats: rn.map(function (x) { return x.k; }), series: [{ n: "Incidentes", v: rn.map(function (x) { return x.v; }) }], colores: ["1B3A5C"] }, 8.65, 2.3, 4.2, 2.4);
      var mm = K.mesesDe(K.NOV()).filter(function (x) { return x <= m; });
      P.grafica(p, s, { tipo: "linea", titulo: "Evolución de incidentes " + anio, cats: mm.map(function (x) { return MES[x - 1]; }),
        series: [{ n: "Incidentes", v: mm.map(function (x) { return K.NOV().filter(function (d) { return d.mesN === x; }).length; }) }], colores: ["2E8B8B"] }, 0.45, 4.85, 7.2, 1.65);
      cajaTexto(s, 7.85, 4.85, 5.0, 1.65, "PRINCIPALES HALLAZGOS", [
        "Las tipologías más frecuentes fueron " + tip.slice(0, 3).map(function (x) { return x.k.toLowerCase() + " (" + pctS(x.v, cn.tot) + ")"; }).join(", ") + ".",
        mil(cn.pen) + " incidentes siguen pendientes al cierre del mes.",
        "Afectación en atenciones: por completar."], C.rojo);
    }
    P.gracias(p);
    await P.guardar(p, "Informe-ejecutivo-experiencia-presencial-" + MESN + "-" + anio);
  }

  K.ctx.cfg.ppt = PPT;
  K.ctx.cfg.informe = informe;
  K.ctx.cfg.pestanasPpt = [
    { titulo: "¿Cómo vamos?", sub: "Visitas, ritmo y servicio de la red presencial" },
    { titulo: "¿Dónde hay presión?", sub: "Sedes medidas contra su capacidad" },
    { titulo: "¿Cómo se reparte la atención?", sub: "Tipos de punto, regionales y carga por asesor" },
    { titulo: "¿Cuánto esperan los afiliados?", sub: "Tiempo en sala y nivel de servicio" },
    { titulo: "¿Cuáles son las novedades?", sub: "Incidentes que afectan la atención" },
    { titulo: "Uno por uno", sub: "Detalle por sede" }
  ];
})();
