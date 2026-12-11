/* ============================================================
   CAPACIDAD OPERATIVA · DIAPOSITIVAS DE CADA PESTAÑA
   Dirección de Experiencia Presencial · Nueva EPS

   Cuatro diapositivas por pestaña (el separador de la sección
   lo pone tablero-ppt.js). Varias replican las del informe
   ejecutivo mensual: estado del modelo, configuración,
   territorialización OAA + PAF y continuidad de la atención.
   ============================================================ */
(function () {
  "use strict";
  var K = window.CAP_DEP, T = window.TableroDEP;
  if (!K) return;
  var mil = T.mil, pct = T.pct, MES = T.MESES, MESL = T.MESES_L;

  function r0(v) { return v == null ? null : Math.round(v); }
  function pctS(a, b) { return Math.round(pct(a, b)) + "%"; }
  function cv(v) { return v == null || !isFinite(v) ? "sin dato del mes anterior" : (v > 0 ? "+" : "") + Math.round(v) + "% frente al mes anterior"; }
  /* "octubre" o, con todos los meses, "enero a octubre" */
  function nombreMes(ctx) { return K.periodo(ctx); }
  function regs(f) { return K.grupos(f, "regional").sort(function (a, b) { return K.calc(b.f).vis - K.calc(a.f).vis; }); }
  function serieMes(fm, fn) {
    var meses = K.mesesDe(fm);
    return { cats: meses.map(function (m) { return MES[m - 1]; }), v: meses.map(function (m) { return fn(K.calc(fm.filter(function (d) { return d.mesN === m; }))); }) };
  }
  function tarjetaOficina(d, dato, color) {
    return { tag: d.tipo + " · " + d.regional, t1: d.oficina, t2: d.muni + " · " + d.deptoTxt, t3: dato, color: color };
  }

  /* ===================== PESTAÑAS ===================== */
  var PPT = {};

  PPT[1] = function (f, ctx) {
    var V = K.varios(ctx), nM = K.nMeses(ctx);
    f = K.vista(f, ctx);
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
      { titulo: "Estado del modelo de atención presencial", sub: "¿Cómo cerró el modelo en " + mes + "?",
        kpis: V ? [
          { n: mil(c.vis), t: "Visitas de " + mes, d: "total de los " + nM + " meses" },
          { n: mil(c.vis / nM), t: "Promedio mensual de visitas", d: nM + " meses", c: "c" },
          { n: mil(c.dia), t: "Visitas por día (prom. mensual)", c: "d" },
          { n: mil(c.op), t: "Oficinas operando", d: mil(c.munis) + " municipios", c: "" },
          { n: mil(c.ases), t: "Asesores (prom. mensual)", d: c.ases ? mil(c.vis / nM / c.ases) + " visitas por asesor al mes" : "", c: "c" }] : [
          { n: mil(c.vis), t: "Visitas del mes", d: cv(K.variacion(c.vis, a.vis)) },
          { n: mil(acum), t: "Visitas acumuladas del año", d: "enero a " + mes, c: "c" },
          { n: mil(c.dia), t: "Visitas por día", d: cv(K.variacion(c.dia, a.dia)), c: "d" },
          { n: mil(c.op), t: "Oficinas operando", d: mil(c.munis) + " municipios", c: "" },
          { n: mil(c.ases), t: "Asesores en planta", d: c.ases ? mil(c.vis / c.ases) + " visitas por asesor en el mes" : "", c: "c" }],
        izq: { tipo: "col", titulo: "Visitas por mes", cats: vis.cats, series: [{ n: "Visitas", v: vis.v }], colores: ["429AC9"] },
        lectura: [
          "En " + mes + " se atendieron " + mil(c.vis) + " visitas" + (V ? "." : " (" + cv(K.variacion(c.vis, a.vis)) + ")."),
          "En lo corrido del año van " + mil(acum) + " visitas, " + mil(acum / Math.max(1, vis.v.length)) + " en promedio por mes.",
          "Cada día la red atendió en promedio " + mil(c.dia) + " visitas."],
        banner: mil(c.op) + " oficinas operando en " + mil(c.munis) + " municipios sostienen la atención presencial" + (V ? " de " + mes : " del mes") + ".", etiquetaBanner: "Lectura" },
      { titulo: "Nivel de servicio", sub: "Promedio ponderado por visitas frente a la meta de " + K.META_SERVICIO + "%",
        izq: { tipo: "col", titulo: "Nivel de servicio por mes", cats: niv.cats, series: [{ n: "Nivel de servicio", v: niv.v }], pct: true, dec: 1,
          meta: K.META_SERVICIO, metaTxt: "Meta " + K.META_SERVICIO + "%", max: 100, colores: ["1B3A5C"] },
        lectura: [
          "Nivel de servicio de " + mes + ": " + (c.nivel == null ? "sin dato" : Math.round(c.nivel * 100) + "%") + ".",
          cumplen + " de " + niv.v.filter(function (v) { return v != null; }).length + " meses alcanzan la meta de " + K.META_SERVICIO + "%.",
          V ? "Promedio ponderado por visitas de " + mes + "." : "Variación: " + cv(K.variacion(c.nivel, a.nivel)) + "."] },
      { titulo: "Espera y uso de la capacidad", sub: "Cómo evolucionan el tiempo en sala y la exigencia sobre las oficinas",
        izq: { tipo: "linea", titulo: "Espera promedio en sala (minutos)", cats: esp.cats, series: [{ n: "Minutos", v: esp.v.map(r0) }], colores: ["E07A3F"] },
        der: { tipo: "col", titulo: "Uso de la capacidad (visitas / capacidad)", cats: uso.cats, series: [{ n: "Uso", v: uso.v.map(r0) }], pct: true, colores: ["96002E"] },
        banner: "Espera de " + K.mmss(c.espera) + " minutos en " + mes + " y uso de capacidad de " + (c.uso == null ? "—" : Math.round(c.uso * 100) + "%") + ".", etiquetaBanner: "Clave" },
      { titulo: "Resultados por regional", sub: "Visitas, servicio y presión en " + mes,
        izq: { tipo: "tabla", cols: ["Regional", "Visitas", "Nivel de servicio", "Espera", "Uso de capacidad", "Oficinas con sobrecarga"],
          anchos: [0.24, 0.14, 0.16, 0.14, 0.16, 0.16],
          filas: rr.map(function (g) { var k = K.calc(g.f);
            return [g.k, mil(k.vis), { t: k.nivel == null ? "—" : Math.round(k.nivel * 100) + "%", color: k.nivel != null && k.nivel * 100 >= K.META_SERVICIO ? "2E8B57" : "C0392B", bold: true },
              K.mmss(k.espera), k.uso == null ? "—" : Math.round(k.uso * 100) + "%", k.ev ? pctS(k.sob, k.ev) : "—"]; }) },
        lectura: rr.length ? ["La regional con más visitas es " + rr[0].k + " (" + pctS(K.calc(rr[0].f).vis, c.vis) + " del total).",
          "Nivel de servicio nacional: " + (c.nivel == null ? "sin dato" : Math.round(c.nivel * 100) + "%") + "."] : [] }
    ];
  };

  PPT[2] = function (f, ctx) {
    var V = K.varios(ctx);
    f = K.vista(f, ctx);
    var c = K.calc(f), ev = f.filter(function (d) { return d.evaluada; }), mes = nombreMes(ctx);
    var nv = K.NIVELES.slice(0, 3);
    var tot = {}, sob = {};
    ev.forEach(function (d) { if (!d.depMapa) return; tot[d.depMapa] = (tot[d.depMapa] || 0) + 1; if (d.sobre) sob[d.depMapa] = (sob[d.depMapa] || 0) + 1; });
    var v = {}; Object.keys(tot).forEach(function (k) { v[k] = Math.round((sob[k] || 0) / tot[k] * 100); });
    var deps = K.grupos(ev, "deptoTxt").map(function (g) { var s = g.f.filter(function (d) { return d.sobre; }).length; return { k: g.k, s: s, t: g.f.length }; })
      .sort(function (a, b) { return b.s - a.s; });
    var rr = K.grupos(ev, "regional").sort(function (a, b) { return b.f.length - a.f.length; });
    var conUso = ev.filter(function (d) { return d.uso != null && d.uso > 0; });
    var top = conUso.slice().sort(function (a, b) { return b.uso - a.uso; }).slice(0, 4);
    var baja = conUso.slice().sort(function (a, b) { return a.uso - b.uso; }).filter(function (d) { return top.indexOf(d) < 0; }).slice(0, 4);
    function hueco(d) { var n = d.nMeses || 1, x = Math.round((d.visitas - (d.capMes || 0)) / n); return x > 0 ? "≈ " + mil(x) + " visitas/mes por encima" : "≈ " + mil(-x) + " visitas/mes libres"; }
    var tipos = K.grupos(ev, "tipo");
    return [
      { titulo: "¿Dónde hay presión?", sub: "Oficinas resolutivas medidas contra su capacidad en " + mes,
        kpis: [{ n: mil(c.ev), t: "Oficinas evaluadas" }, { n: mil(c.sob), t: "Con sobrecarga", d: pctS(c.sob, c.ev) + " de las evaluadas", c: "m" },
          { n: mil(c.muy), t: "Muy críticas", d: pctS(c.muy, c.ev), c: "b" }, { n: c.uso == null ? "—" : Math.round(c.uso * 100) + "%", t: "Uso de la capacidad", c: "d" }],
        izq: { tipo: "dona", titulo: "Segmentación de presión", cats: nv.map(function (n) { return n.l.replace("Capacidad ", ""); }),
          series: [{ n: "Oficinas", v: nv.map(function (n) { return ev.filter(function (d) { return d.med === n.k; }).length; }) }],
          colores: nv.map(function (n) { return n.c; }), centro: { n: mil(c.ev), t: "oficinas" } },
        der: { tipo: "apilada", titulo: "Por regional", cats: rr.map(function (g) { return g.k; }),
          series: nv.map(function (n) { return { n: n.l.replace("Capacidad ", ""), v: rr.map(function (g) { return g.f.filter(function (d) { return d.med === n.k; }).length; }) }; }),
          colores: nv.map(function (n) { return n.c; }) }, ancho: 0.42 },
      { titulo: "Mapa de la presión", sub: "Porcentaje de oficinas con capacidad crítica o muy crítica por departamento",
        izq: { tipo: "mapa", valores: v, max100: true, fmt: function (x) { return x + "%"; }, escala: ["FDF1EF", "F8D3CD", "EFA79C", "E07A6B", "C0392B", "8E2318"] },
        lectura: deps.slice(0, 5).map(function (d) { return d.k + ": " + d.s + " de " + d.t + " oficinas con sobrecarga."; }),
        tituloLectura: "Departamentos con más oficinas en sobrecarga" },
      { titulo: "Balance de cargas", sub: "Las oficinas más y menos exigidas frente a su capacidad · " + mes,
        izq: { tipo: "tarjetas", titulo: "Más exigidas", cols: 2, items: top.map(function (d) {
          return tarjetaOficina(d, Math.round(d.uso * 100) + "% " + (V ? "de uso promedio" : "de su capacidad") + " · " + hueco(d), d.med === "muy" ? "C0392B" : "E0A030"); }) },
        der: { tipo: "tarjetas", titulo: "Menos exigidas", cols: 2, items: baja.map(function (d) {
          return tarjetaOficina(d, Math.round(d.uso * 100) + "% " + (V ? "de uso promedio" : "de su capacidad") + " · " + hueco(d), "2E8B57"); }) },
        banner: "Por encima de 100% la oficina atiende más de lo que su capacidad permite; las de menor uso tienen capacidad libre para balancear la carga.", etiquetaBanner: "Cómo leerlo" },
      (function () {
        var op = f.filter(function (d) { return d.tipo === "OAA" || d.tipo === "PAF"; }), ct = K.calc(op), AFI = K.AFI();
        var rr2 = K.grupos(op, "regional").sort(function (a, b) { return K.calc(b.f).vis - K.calc(a.f).vis; });
        var nM2 = K.nMeses(ctx);
        return { titulo: "Territorialización del modelo OAA + PAF", sub: "¿Dónde está ocurriendo la operación?",
          izq: { tipo: "barra", titulo: "Visitas OAA + PAF por regional", cats: rr2.map(function (g) { return g.k; }),
            series: [{ n: "Visitas", v: rr2.map(function (g) { return K.calc(g.f).vis; }) }], colores: ["B04A6E"] },
          der: { tipo: "tabla", titulo: "Nivel de capacidad", cols: ["Regional", "Oficinas con sobrecarga", "Oficinas evaluadas", "Tasa de visitas (x 10.000 afiliados)"], anchos: [0.34, 0.24, 0.2, 0.22],
            filas: rr2.map(function (g) { var k = K.calc(g.f);
              return [g.k, { t: k.ev ? pctS(k.sob, k.ev) : "—", color: "C0392B", bold: true }, mil(k.ev), AFI.reg[g.k] ? mil(Math.round(K.calc(g.f.filter(function (d) { return d.tipo === "OAA" || d.tipo === "PAF"; })).vis / nM2 / AFI.reg[g.k] * 10000)) : "—"]; }) },
          banner: "Totales nacionales: " + mil(ct.vis) + " visitas · sobrecarga en la capacidad " + pctS(ct.sob, ct.ev) + " (" + mil(ct.sob) + " oficinas)", etiquetaBanner: "OAA + PAF" };
      })()
    ];
  };

  function cvCorto(v) { return v == null || !isFinite(v) ? "sin mes anterior" : (v > 0 ? "+" : "") + Math.round(v) + "% vs. mes anterior"; }
  PPT[3] = function (f, ctx) {
    var V = K.varios(ctx), nM = K.nMeses(ctx);
    f = K.vista(f, ctx);
    var c = K.calc(f), mes = nombreMes(ctx), ant = K.anterior(ctx), AFI = K.AFI(), m = K.mesSel(ctx);
    var fm = ctx.base(["mes"]), sv = K.mesesDe(fm).filter(function (x) { return x <= m; });
    var tipos = K.grupos(f, "tipo").sort(function (a, b) { return K.calc(b.f).vis - K.calc(a.f).vis; });
    var rr = regs(f), tk = tipos.map(function (g) { return g.k; });
    var conA = tipos.filter(function (g) { return K.calc(g.f).ases; });
    return [
      { titulo: "Configuración del modelo", sub: "¿Cómo está configurado y cómo está respondiendo? · " + mes,
        kpis: tipos.slice(0, 5).map(function (g, i) { var k = K.calc(g.f), ka = K.calc(ant.filter(function (d) { return d.tipo === g.k; }));
          return { n: mil(k.vis), t: K.TIPOS[g.k] || g.k, d: pctS(k.vis, c.vis) + (V ? "" : " · " + cvCorto(K.variacion(k.vis, ka.vis))), c: ["", "c", "d", "b", "ok"][i] }; }),
        izq: { tipo: "dona", titulo: "Participación por tipo de oficina", cats: tipos.map(function (g) { return K.TIPOS[g.k] || g.k; }),
          series: [{ n: "Visitas", v: tipos.map(function (g) { return K.calc(g.f).vis; }) }], colores: tipos.map(function (g) { return K.COLOR_TIPO[g.k] || "#7E8CA0"; }),
          centro: { n: mil(c.vis), t: "visitas" } },
        der: { tipo: "col", titulo: "Atenciones por mes", cats: sv.map(function (x) { return MES[x - 1]; }),
          series: [{ n: "Visitas", v: sv.map(function (x) { return K.calc(fm.filter(function (d) { return d.mesN === x; })).vis; }) }], colores: ["96002E"] }, ancho: 0.45,
        banner: "Total de atenciones de " + mes + ": " + mil(c.vis) + (V ? " (" + mil(c.vis / nM) + " por mes)." : " (" + cvCorto(K.variacion(c.vis, K.calc(ant).vis)) + ")."), etiquetaBanner: "Total" },
      { titulo: "Visitas por regional", sub: "Cómo se distribuye la operación en el territorio",
        izq: { tipo: "barra", titulo: "Visitas por regional", cats: rr.map(function (g) { return g.k; }), series: [{ n: "Visitas", v: rr.map(function (g) { return K.calc(g.f).vis; }) }], colores: ["2E8B8B"] },
        der: { tipo: "apilada", titulo: "Regional y tipo de oficina", cats: rr.map(function (g) { return g.k; }), porcentaje: true, valores: false,
          series: tk.map(function (t) { return { n: t, v: rr.map(function (g) { return g.f.filter(function (d) { return d.tipo === t; }).reduce(function (s, d) { return s + d.visitas; }, 0); }) }; }),
          colores: tk.map(function (t) { return K.COLOR_TIPO[t] || "#7E8CA0"; }) } },
      { titulo: "Asesores: carga y conexión", sub: "Visitas por asesor y asesores conectados frente a contratados",
        izq: { tipo: "barra", titulo: "Visitas al mes por asesor de planta", cats: conA.map(function (g) { return K.TIPOS[g.k] || g.k; }),
          series: [{ n: "Visitas por asesor", v: conA.map(function (g) { var k = K.calc(g.f); return Math.round(k.vis / nM / k.ases); }) }], colores: ["1B3A5C"] },
        der: { tipo: "tabla", titulo: "Oficinas que conectan distinto a lo contratado", cols: ["Oficina", "Contratados", "Conectados", "Diferencia"], anchos: [0.43, 0.19, 0.19, 0.19],
          filas: f.filter(function (d) { return d.dif != null && Math.round(d.dif) !== 0; }).sort(function (a, b) { return Math.abs(b.dif) - Math.abs(a.dif); }).slice(0, 10)
            .map(function (d) { var df = Math.round(d.dif); return [d.oficina, mil(d.asesPlanta), mil(d.asesOAA), { t: (df > 0 ? "+" : "") + mil(df), bold: true, color: df > 0 ? "B5791A" : "C0392B" }]; }) } },
      { titulo: "Tasa de visitas", sub: "Visitas mensuales en OAA y PAF por cada 10.000 afiliados de la regional",
        izq: AFI.total ? { tipo: "barra", cats: rr.filter(function (g) { return AFI.reg[g.k]; }).map(function (g) { return g.k; }),
          series: [{ n: "Visitas por cada 10.000 afiliados", v: rr.filter(function (g) { return AFI.reg[g.k]; }).map(function (g) { return Math.round(K.calc(g.f.filter(function (d) { return d.tipo === "OAA" || d.tipo === "PAF"; })).vis / nM / AFI.reg[g.k] * 10000); }) }], dec: 0, colores: ["2E8B8B"] }
          : { tipo: "lectura", puntos: ["Para calcularlo cargue el archivo completo: los afiliados salen de la tabla de portafolio."] },
        lectura: AFI.total ? ["Afiliados en la selección de regionales: " + mil(rr.reduce(function (s, g) { return s + (AFI.reg[g.k] || 0); }, 0)) + ".", "Tasa de visitas del archivo de Indicadores: visitas mensuales de OAA y PAF por cada 10.000 afiliados."] : [] }
    ];
  };

  PPT[4] = function (f, ctx) {
    var V = K.varios(ctx);
    f = K.vista(f, ctx);
    var c = K.calc(f), a = K.calc(K.anterior(ctx)), mes = nombreMes(ctx), rr = regs(f);
    var conE = f.filter(function (d) { return d.espera != null; });
    var rangos = [["Menos de 15 min", 0, 900], ["15 a 30 min", 900, 1800], ["30 a 60 min", 1800, 3600], ["60 a 90 min", 3600, 5400], ["Más de 90 min", 5400, 1e9]];
    var top = conE.slice().sort(function (x, y) { return y.espera - x.espera; }).slice(0, 8);
    var med = f.filter(function (d) { return d.nivel != null; }), ok = med.filter(function (d) { return d.nivel * 100 >= K.META_SERVICIO; }).length;
    return [
      { titulo: "¿Cuánto esperan los afiliados?", sub: "Tiempo en sala y nivel de servicio en " + mes,
        kpis: [{ n: K.mmss(c.espera), t: "Espera promedio", d: V ? "ponderada por visitas" : cv(K.variacion(c.espera, a.espera)) },
          { n: c.nivel == null ? "—" : Math.round(c.nivel * 100) + "%", t: "Nivel de servicio", d: "meta " + K.META_SERVICIO + "%", c: c.nivel != null && c.nivel * 100 >= K.META_SERVICIO ? "ok" : "m" },
          { n: mil(ok), t: "Oficinas que cumplen", d: pctS(ok, med.length) + " de las medidas", c: "c" },
          { n: mil(conE.filter(function (d) { return d.espera >= 3600; }).length), t: "Espera de una hora o más", c: "b" }],
        izq: { tipo: "barra", titulo: "Nivel de servicio por regional (%)", cats: rr.map(function (g) { return g.k; }),
          series: [{ n: "Nivel de servicio", v: rr.map(function (g) { var n = K.pond(g.f, "nivel"); return n == null ? null : Math.round(n * 100); }) }], pct: true, max: 100, colores: ["C77D2E"] },
        lectura: ["Meta de nivel de servicio: " + K.META_SERVICIO + "% o más.", "Oficinas que la cumplen en " + mes + ": " + mil(ok) + " de " + mil(med.length) + "."] },
      { titulo: "Espera por regional y por rango", sub: "Minutos en sala ponderados por visitas",
        izq: { tipo: "barra", titulo: "Espera promedio por regional (min)", cats: rr.map(function (g) { return g.k; }),
          series: [{ n: "Minutos", v: rr.map(function (g) { var e = K.pond(g.f, "espera"); return e == null ? null : Math.round(e / 60); }) }], colores: ["E07A3F"] },
        der: { tipo: "col", titulo: "Oficinas según su espera", cats: rangos.map(function (r) { return r[0]; }),
          series: [{ n: "Oficinas", v: rangos.map(function (r) { return conE.filter(function (d) { return d.espera >= r[1] && d.espera < r[2]; }).length; }) }], colores: ["1B3A5C"] } },
      { titulo: "Las esperas más largas", sub: "Oficinas con mayor tiempo promedio en sala",
        izq: { tipo: "tarjetas", cols: 4, items: top.map(function (d) { return tarjetaOficina(d, K.mmss(d.espera) + " en sala · " + mil(d.visitas) + " visitas", d.espera >= 5400 ? "C0392B" : "E07A3F"); }) } },
      { titulo: "Servicio por regional", sub: "Resumen de espera y cumplimiento",
        izq: { tipo: "tabla", cols: ["Regional", "Visitas", "Espera promedio", "Nivel de servicio", "Oficinas que cumplen la meta"], anchos: [0.26, 0.16, 0.18, 0.18, 0.22],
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
    var resol = K.vista(f, ctx).filter(function (d) { return d.tipo === "OAA" || d.tipo === "PAF"; }), conN = {};
    n.forEach(function (d) { conN[T.norm(d.oficina)] = 1; });
    var red = resol.length, redAf = resol.filter(function (d) { return conN[T.norm(d.oficina)]; }).length;
    return [
      { titulo: "Continuidad de la atención presencial", sub: "Incidentes que afectaron la atención en " + mes,
        kpis: [{ n: mil(c.tot), t: "Incidentes registrados", d: ctx.filtro.mes ? cv(K.variacion(c.tot, prev)) : "" },
          { n: mil(c.ofi), t: "Oficinas con incidentes", d: red ? pctS(redAf, red) + " de la red resolutiva afectada" : "", c: "b" }, { n: pctS(c.cer, c.tot), t: "Ya gestionados", c: "ok" },
          { n: c.dias == null ? "—" : c.dias.toFixed(1).replace(".", ","), t: "Días de afectación", d: "promedio", c: "d" }, { n: mil(c.pen), t: "Pendientes", c: c.pen ? "m" : "ok" }],
        izq: { tipo: "barra", titulo: "Principales tipologías de incidentes", cats: tipos.map(function (x) { return x.k; }), series: [{ n: "Incidentes", v: tipos.map(function (x) { return x.v; }) }], colores: ["1B3A5C"] },
        der: { tipo: "dona", titulo: "Estado de gestión", cats: ["Gestionados", "Pendientes"], series: [{ n: "Incidentes", v: [c.cer, c.pen] }], colores: ["1B3A5C", "42B1E2"],
          centro: { n: mil(c.tot), t: "incidentes" } }, ancho: 0.55 },
      { titulo: "Evolución e incidentes por regional", sub: "Incidentes registrados mes a mes y dónde ocurrieron",
        izq: { tipo: "linea", titulo: "Evolución de incidentes", cats: meses.map(function (x) { return MES[x - 1]; }),
          series: [{ n: "Incidentes", v: meses.map(function (x) { return todas.filter(function (d) { return d.mesN === x; }).length; }) }], colores: ["2E8B8B"] },
        der: { tipo: "barra", titulo: "Incidentes por regional", cats: rr.map(function (g) { return g.k; }), series: [{ n: "Incidentes", v: rr.map(function (g) { return g.f.length; }) }], colores: ["1B3A5C"] },
        banner: "Tipologías más frecuentes: " + tipos.slice(0, 3).map(function (x) { return x.k.toLowerCase() + " (" + pctS(x.v, c.tot) + ")"; }).join(", ") + ".", etiquetaBanner: "Principales hallazgos" },
      { titulo: "Qué afectó la atención", sub: "Descripciones más frecuentes y origen de la novedad",
        izq: { tipo: "barra", titulo: "Lo que más se repite", cats: desc.map(function (x) { return x.k; }), series: [{ n: "Novedades", v: desc.map(function (x) { return x.v; }) }], colores: ["8E5BA6"], corte: 38 },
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
    f = K.vista(f, ctx);
    function t(titulo, lista, dato) {
      return { titulo: "Uno por uno", sub: titulo + " · " + mes,
        izq: { tipo: "tabla", cols: ["Oficina", "Tipo", "Municipio", "Visitas", "Uso de capacidad", "Espera", "Nivel de servicio"], anchos: [0.27, 0.08, 0.2, 0.12, 0.1, 0.1, 0.13],
          filas: lista.slice(0, 12).map(function (d) { return [d.oficina, d.tipo, d.muni, mil(d.visitas), d.uso == null ? "—" : Math.round(d.uso * 100) + "%", K.mmss(d.espera), d.nivel == null ? "—" : Math.round(d.nivel * 100) + "%"]; }) } };
    }
    return [
      t("Oficinas con más visitas", f.slice().sort(function (a, b) { return b.visitas - a.visitas; })),
      t("Oficinas con mayor uso de su capacidad", f.filter(function (d) { return d.uso != null; }).sort(function (a, b) { return b.uso - a.uso; })),
      t("Oficinas con mayor espera", f.filter(function (d) { return d.espera != null; }).sort(function (a, b) { return b.espera - a.espera; })),
      t("Oficinas con menor nivel de servicio", f.filter(function (d) { return d.nivel != null && d.visitas > 0; }).sort(function (a, b) { return a.nivel - b.nivel; }))
    ];
  };

  K.ctx.cfg.ppt = PPT;
  K.ctx.cfg.pestanasPpt = [
    { titulo: "¿Cómo vamos?", sub: "Visitas, ritmo y servicio de la red presencial" },
    { titulo: "¿Dónde hay presión?", sub: "Oficinas medidas contra su capacidad" },
    { titulo: "¿Cómo se reparte la atención?", sub: "Tipos de oficina, regionales y carga por asesor" },
    { titulo: "¿Cuánto esperan los afiliados?", sub: "Tiempo en sala y nivel de servicio" },
    { titulo: "¿Cuáles son las novedades?", sub: "Incidentes que afectan la atención" },
    { titulo: "Uno por uno", sub: "Detalle por oficina" }
  ];
})();
