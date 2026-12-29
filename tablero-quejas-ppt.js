/* ============================================================
   QUEJAS · DIAPOSITIVAS DE CADA PESTAÑA
   Usa los mismos cálculos del tablero; el diseño lo pone
   tablero-ppt.js.
   ============================================================ */
(function () {
  "use strict";
  var K = window.QJ_DEP, T = window.TableroDEP;
  if (!K) return;
  var mil = T.mil, OK = "2E8B57", AB = "E0A030", RO = "C0504D", TE = "2E8B8B";
  function p0(a, b) { return Math.round(T.pct(a, b)) + "%"; }
  function k(l) { return l.map(function (x) { return x.k; }); }
  function v(l) { return l.map(function (x) { return x.v; }); }
  function quejas(f) { return f.filter(function (d) { return !d.felicita; }); }
  function cierre(g) { return [{ n: "Cerradas o resueltas", v: g.map(function (x) { return K.partes(x.f).c; }) }, { n: "En gestión", v: g.map(function (x) { return K.partes(x.f).a; }) }]; }
  function n(g) { return g.map(function (x) { return { k: x.k, v: x.f.length }; }); }
  var PPT = {};

  PPT[1] = function (f, ctx) {
    var c = K.calc(f), fm = ctx.base(["mesNom"]), es = T.agrupar(f, "estado"), q = K.porMes(fm, function (d) { return !d.felicita; }), fe = K.porMes(fm, function (d) { return d.felicita; }), pico = q.indexOf(Math.max.apply(null, q));
    return [
      { titulo: "¿Cómo vamos con las quejas?", sub: "Quejas y felicitaciones asociadas al proceso",
        kpis: [{ n: mil(c.tot), t: "Registros" }, { n: mil(c.que), t: "Quejas", d: p0(c.que, c.tot) + " de los registros", c: "m" }, { n: mil(c.fel), t: "Felicitaciones", d: p0(c.fel, c.tot) + " de los registros", c: "ok" }, { n: mil(c.abi), t: "En gestión", d: "sin cerrar ni resolver", c: "b" }, { n: p0(c.cer, c.tot), t: "Cerradas o resueltas", c: "c" }],
        izq: { tipo: "col", titulo: "Registros por mes", cats: T.MESES, colores: [RO, TE], valores: false, series: [{ n: "Quejas", v: q }, { n: "Felicitaciones", v: fe }] },
        lectura: [mil(c.cer) + " de " + mil(c.tot) + " registros ya se cerraron o resolvieron.", c.que ? "El mes con más quejas es " + T.MESES_L[pico].toLowerCase() + ", con " + mil(q[pico]) + "." : ""] },
      { titulo: "Estado de los registros", sub: "Tal como aparece en la base",
        izq: { tipo: "dona", titulo: "Por estado", cats: k(es), series: [{ n: "Registros", v: v(es) }], centro: { n: mil(c.tot), t: "registros" } },
        der: { tipo: "tabla", cols: ["Estado", "Registros", "Parte del total"], anchos: [0.5, 0.25, 0.25], filas: es.map(function (x) { return [x.k, mil(x.v), T.pctTxt(T.pct(x.v, c.tot))]; }) } }
    ];
  };
  PPT[2] = function (f) {
    var q = quejas(f), r = K.grupos(q, "regional"), z = n(K.grupos(q, "zonal")).slice(0, 12), m = K.grupos(q, "muni"), d0 = n(K.grupos(q, "depto")), val = {};
    q.forEach(function (d) { if (d.depMapa) val[d.depMapa] = (val[d.depMapa] || 0) + 1; });
    return [
      { titulo: "¿Dónde se quejan?", sub: "Quejas por departamento", izq: { tipo: "mapa", valores: val, escala: ["FBEFEE", "F2C9C6", "E59F9A", "D7756E", "C0504D", "8A3330"] },
        tituloLectura: "Departamentos con más quejas", lectura: d0.slice(0, 7).map(function (x) { return x.k + ": " + mil(x.v) + " (" + p0(x.v, q.length) + ")"; }) },
      { titulo: "Por regional", sub: "Cuántas quejas y cuántas ya se cerraron", izq: { tipo: "apilada", titulo: "Quejas por regional", cats: k(r), series: cierre(r), colores: [OK, AB] } },
      { titulo: "Zonales y municipios", sub: "Los que más quejas reciben", izq: { tipo: "barra", titulo: "Quejas por zonal", cats: k(z), series: [{ n: "Quejas", v: v(z) }], colores: [RO] },
        der: { tipo: "tabla", titulo: "Municipios", cols: ["Municipio", "Departamento", "Quejas"], anchos: [0.42, 0.38, 0.2], filas: m.slice(0, 12).map(function (x) { return [x.k, x.f[0].depto, mil(x.f.length)]; }) } }
    ];
  };
  PPT[3] = function (f) {
    var q = quejas(f), t = K.grupos(q, "tipo"), c = K.topN(T.agrupar(f, "canal"), 6);
    return [
      { titulo: "¿Por qué se quejan?", sub: "Motivo de cada queja y si ya se cerró", kpis: [{ n: t[0] ? t[0].k : "—", t: "Motivo principal", d: t[0] ? mil(t[0].f.length) + " quejas (" + p0(t[0].f.length, q.length) + ")" : "", c: "m" }, { n: mil(t.length), t: "Motivos distintos", c: "c" }, { n: c[0] ? c[0].k : "—", t: "Canal por donde más llegan", d: c[0] ? mil(c[0].v) + " registros" : "", c: "d" }],
        izq: { tipo: "apilada", titulo: "Quejas por tipo de proceso", cats: k(t.slice(0, 10)), corte: 48, series: cierre(t.slice(0, 10)), colores: [OK, AB] } },
      { titulo: "Canal de recepción", sub: "Por dónde llegan los registros", izq: { tipo: "barra", titulo: "Registros por canal", cats: k(c), corte: 40, series: [{ n: "Registros", v: v(c) }], colores: ["2F6FA8"] },
        lectura: c.slice(0, 5).map(function (x) { return x.k + ": " + p0(x.v, f.length) + "."; }) }
    ];
  };
  PPT[4] = function (f) {
    var g = K.grupos(f, "area"), ab = g.slice().sort(function (a, b) { return K.partes(b.f).a - K.partes(a.f).a; });
    function fila(x) { var p = K.partes(x.f), c = T.pct(p.c, x.f.length); return [x.k, mil(x.f.length), mil(p.c), mil(p.a), { t: T.pctTxt(c), bold: true, color: c >= 90 ? "2E8B57" : c >= 70 ? "B5791A" : "C0392B" }]; }
    return [
      { titulo: "¿Quién responde?", sub: "Áreas con más registros asignados", kpis: [{ n: mil(g.length), t: "Áreas" }, { n: mil(g.filter(function (x) { return K.partes(x.f).a; }).length), t: "Áreas con quejas en gestión", c: "b" }],
        izq: { tipo: "apilada", titulo: "Las 12 áreas con más registros", cats: k(g.slice(0, 12)), corte: 40, series: cierre(g.slice(0, 12)), colores: [OK, AB] } },
      { titulo: "Dónde falta cerrar", sub: "Áreas con más registros en gestión", izq: { tipo: "tabla", cols: ["Área", "Registros", "Cerradas o resueltas", "En gestión", "Cierre"], anchos: [0.48, 0.12, 0.16, 0.12, 0.12], filas: ab.slice(0, 13).map(fila), max: 13 } }
    ];
  };
  PPT[5] = function (f) {
    var a = f.filter(function (d) { return !d.cerrada && d.fecha; }).sort(function (x, y) { return x.fecha - y.fecha; });
    return [{ titulo: "Registros en gestión", sub: mil(f.filter(function (d) { return !d.cerrada; }).length) + " sin cerrar; se muestran los más antiguos",
      izq: { tipo: "tabla", max: 13, cols: ["Fecha", "Departamento", "Municipio", "Tipo de proceso", "Estado", "Área"], anchos: [0.11, 0.14, 0.14, 0.27, 0.12, 0.22],
        filas: a.length ? a.slice(0, 13).map(function (d) { return [T.fechaTxt(d.fecha), d.depto, d.muni, d.tipo, d.estado, d.area]; }) : [["—", "Sin registros en gestión", "", "", "", ""]] } }];
  };
  K.ctx.cfg.ppt = PPT;
  K.ctx.cfg.pestanasPpt = [{ titulo: "¿Cómo vamos?", sub: "Quejas, felicitaciones y cierre" }, { titulo: "¿Dónde?", sub: "Territorio" }, { titulo: "¿Por qué?", sub: "Motivos y canales" }, { titulo: "¿Quién responde?", sub: "Áreas" }, { titulo: "Uno por uno", sub: "Lo que sigue en gestión" }];
})();
