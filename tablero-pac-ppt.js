/* ============================================================
   PAC · DIAPOSITIVAS DE CADA PESTAÑA
   Usa los mismos cálculos del tablero; el diseño lo pone
   tablero-ppt.js.
   ============================================================ */
(function () {
  "use strict";
  var K = window.PAC_DEP, T = window.TableroDEP;
  if (!K) return;
  var mil = T.mil, VE = "2A9D8F", NA = "E07A3F", AZ = "2F6FA8", MO = "8E5BA6";
  function p0(a, b) { return Math.round(T.pct(a, b)) + "%"; }
  function k(l) { return l.map(function (x) { return x.k; }); }
  function v(l) { return l.map(function (x) { return x.v; }); }
  function n(f, q) { return f.filter(q).length; }
  var PPT = {};

  PPT[1] = function (f, ctx) {
    var c = K.calc(f), fm = ctx.base(["mes"]), fi = T.agrupar(f, "fila"), ve = [["1 vez", 1, 1], ["2 veces", 2, 2], ["3 a 5 veces", 3, 5], ["6 o más", 6, 1e9]].map(function (r) { return { k: r[0], v: n(c.lista, function (x) { return x.n >= r[1] && x.n <= r[2]; }) }; });
    return [
      { titulo: "¿Cómo va la atención PAC?", sub: "Visitas de " + K.periodo(ctx),
        kpis: [{ n: mil(c.vis), t: "Visitas atendidas" }, { n: mil(c.af), t: "Afiliados distintos", c: "c" }, { n: c.porAf.toFixed(1).replace(".", ","), t: "Visitas por afiliado", c: "d" }, { n: p0(c.vuelven, c.af), t: "Volvieron", d: mil(c.vuelven) + " afiliados", c: "b" }, { n: mil(c.oficinas), t: "Oficinas", c: "ok" }],
        izq: { tipo: "col", titulo: "Visitas por mes", cats: T.MESES, valores: false, colores: [VE, NA], series: [{ n: "Fila PAC", v: K.porMes(fm, function (d) { return d.fila === "PAC"; }) }, { n: "Fila preferencial", v: K.porMes(fm, function (d) { return d.fila === "Preferencial"; }) }] } },
      { titulo: "Fila y recurrencia", sub: "Por qué fila entraron y cuántas veces vinieron", izq: { tipo: "dona", titulo: "Visitas por fila", cats: fi.map(function (x) { return x.k === "PAC" ? "Fila PAC" : "Preferencial"; }), colores: fi.map(function (x) { return x.k === "PAC" ? VE : NA; }), series: [{ n: "Visitas", v: v(fi) }], centro: { n: mil(c.vis), t: "visitas" } },
        der: { tipo: "barra", titulo: "Afiliados según cuántas veces vinieron", cats: k(ve), series: [{ n: "Afiliados", v: v(ve) }], colores: [VE] } }
    ];
  };
  PPT[2] = function (f) {
    var c = K.calc(f), af = c.lista.map(function (x) { return x.d; }), ed = af.filter(function (d) { return d.edad != null; }).map(function (d) { return d.edad; }), gr = T.agrupar(af, "gr").sort(function (a, b) { return K.ordenGr(a.k, b.k); }), re = T.agrupar(af, "regA"), dc = T.agrupar(af, "doc").slice(0, 8);
    var eds = K.EDADES.map(function (e) { return { k: e[2], v: n(af, function (d) { return K.rangoEdad(d.edad) === e[2]; }) }; });
    return [
      { titulo: "¿Quiénes vienen?", sub: "Cada afiliado se cuenta una vez", kpis: [{ n: p0(c.am, c.af), t: "Adultos mayores", d: mil(c.am) + " de " + mil(c.af), c: "c" }, { n: ed.length ? Math.round(K.mediana(ed)) + " años" : "—", t: "Edad mediana" }, { n: mil(af.length - ed.length), t: "Sin edad en la base", d: p0(af.length - ed.length, c.af), c: "b" }],
        izq: { tipo: "col", titulo: "Afiliados por edad", cats: k(eds), series: [{ n: "Afiliados", v: v(eds) }], colores: [VE] } },
      { titulo: "Generación y régimen", sub: "Afiliados distintos", izq: { tipo: "barra", titulo: "Grupo etario", cats: k(gr), corte: 36, series: [{ n: "Afiliados", v: v(gr) }], colores: [AZ] }, der: { tipo: "dona", titulo: "Régimen", cats: k(re), series: [{ n: "Afiliados", v: v(re) }], centro: { n: mil(c.af), t: "afiliados" } } },
      { titulo: "Documento de identidad", sub: "Afiliados distintos", izq: { tipo: "barra", titulo: "Tipo de documento", cats: k(dc), corte: 40, series: [{ n: "Afiliados", v: v(dc) }], colores: [MO] } }
    ];
  };
  PPT[3] = function (f) {
    var val = {}, o = T.agrupar(f, "oficina"), r = K.grupos(f, "regional").sort(function (a, b) { return b.f.length - a.f.length; }), d0 = T.agrupar(f, "deptoTxt"), cr = f.filter(function (d) { return d.res >= 0; }), fu = cr.filter(function (d) { return d.res === 0; }), rd = T.agrupar(fu, "resDep").slice(0, 10);
    f.forEach(function (d) { if (d.depMapa) val[d.depMapa] = (val[d.depMapa] || 0) + 1; });
    return [
      { titulo: "¿Dónde atendemos?", sub: "Visitas por departamento", izq: { tipo: "mapa", valores: val, escala: ["E6F4F1", "BFE3DC", "8FCEC3", "5BB5A7", "2A9D8F", "1C6F65"] }, tituloLectura: "Departamentos con más visitas", lectura: d0.slice(0, 7).map(function (x) { return x.k + ": " + mil(x.v) + " (" + p0(x.v, f.length) + ")"; }) },
      { titulo: "Oficinas y regionales", sub: "Dónde se concentra la demanda", izq: { tipo: "barra", titulo: "Las 12 oficinas con más visitas", cats: k(o.slice(0, 12)), series: [{ n: "Visitas", v: v(o.slice(0, 12)) }], colores: [VE] },
        der: { tipo: "apilada", titulo: "Visitas por regional y fila", cats: k(r), colores: [VE, NA], series: [{ n: "Fila PAC", v: r.map(function (g) { return n(g.f, function (d) { return d.fila === "PAC"; }); }) }, { n: "Preferencial", v: r.map(function (g) { return n(g.f, function (d) { return d.fila === "Preferencial"; }); }) }] } },
      { titulo: "Los que vienen de otro municipio", sub: "Visitas de afiliados que viven fuera del municipio de la oficina", izq: { tipo: "barra", titulo: "Departamento donde viven", cats: k(rd), series: [{ n: "Visitas", v: v(rd) }], colores: [NA] },
        lectura: [mil(fu.length) + " visitas, el " + p0(fu.length, cr.length) + " de las que tienen municipio de residencia."] }
    ];
  };
  PPT[4] = function (f) {
    var c = K.calc(f), s = T.agrupar(f, "serv"), b = T.agrupar(f, "sub"), i = T.agrupar(f.filter(function (d) { return d.ips !== "Sin dato"; }), "ips").slice(0, 10);
    return [
      { titulo: "¿A qué vienen?", sub: "Servicio que piden", kpis: [{ n: s[0] ? s[0].k : "—", t: "Servicio más pedido", d: s[0] ? p0(s[0].v, c.vis) + " de las visitas" : "" }, { n: b[0] ? b[0].k : "—", t: "Trámite más frecuente", d: b[0] ? mil(b[0].v) + " visitas" : "", c: "c" }, { n: mil(c.sus), t: "Turnos suspendidos", d: p0(c.sus, c.vis) + " de las visitas", c: "b" }],
        izq: { tipo: "barra", titulo: "Visitas por servicio", cats: k(s.slice(0, 10)), corte: 40, series: [{ n: "Visitas", v: v(s.slice(0, 10)) }], colores: [VE] } },
      { titulo: "Trámites más frecuentes", sub: "Los 12 primeros de " + mil(b.length), izq: { tipo: "barra", titulo: "Visitas por trámite", cats: k(b.slice(0, 12)), corte: 48, series: [{ n: "Visitas", v: v(b.slice(0, 12)) }], colores: [AZ] } },
      { titulo: "IPS de los afiliados", sub: "Las que más visitas generan", izq: { tipo: "barra", titulo: "Visitas por IPS", cats: k(i), corte: 48, series: [{ n: "Visitas", v: v(i) }], colores: [MO] } }
    ];
  };
  PPT[5] = function (f) {
    var c = K.calc(f), hs = [], h; for (h = 6; h <= 18; h++) hs.push(h);
    var di = K.DIAS.map(function (d, i) { return { k: d, v: n(f, function (x) { return x.dow === i; }) }; }).filter(function (x) { return x.v; });
    var of = K.grupos(f, "oficina").filter(function (g) { return g.f.length >= 30; }).map(function (g) { return { k: g.k, v: Math.round(K.calc(g.f).esp / 60) }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 12), sh = n(f, function (d) { return !(d.hora >= 0); });
    return [
      { titulo: "¿Cuánto esperan y cuándo llegan?", sub: "Desde que piden el turno hasta que los llaman", kpis: [{ n: K.mmss(c.esp), t: "Espera promedio", d: "mediana " + K.minTxt(c.espMed) }, { n: c.e15 == null ? "—" : Math.round(c.e15) + "%", t: "Esperaron 15 min o menos", c: "c" }, { n: K.mmss(c.ate), t: "Atención promedio", c: "d" }, { n: K.mmss(K.prom(f.filter(function (d) { return d.am; }), "esp")), t: "Espera de adultos mayores", c: "b" }],
        izq: { tipo: "col", titulo: "Visitas según la hora de llegada", cats: hs.map(function (x) { return x + ":00"; }), series: [{ n: "Visitas", v: hs.map(function (x) { return n(f, function (d) { return d.hora === x; }); }) }], colores: [VE] },
        lectura: sh ? [mil(sh) + " visitas no tienen hora de llegada en la base y no entran en esta gráfica."] : null },
      { titulo: "Días y oficinas", sub: "Oficinas con 30 visitas o más", izq: { tipo: "col", titulo: "Visitas por día de la semana", cats: k(di), series: [{ n: "Visitas", v: v(di) }], colores: [AZ] }, der: { tipo: "barra", titulo: "Donde más se espera (minutos)", cats: k(of), series: [{ n: "Minutos", v: v(of) }], colores: ["C0392B"] } }
    ];
  };
  PPT[6] = function (f) {
    var g = K.grupos(f, "oficina").sort(function (a, b) { return b.f.length - a.f.length; });
    return [{ titulo: "Oficina por oficina", sub: "Las 13 con más visitas, de " + mil(g.length), izq: { tipo: "tabla", max: 13, cols: ["Oficina", "Departamento", "Visitas", "Afiliados", "Volvieron", "Adultos mayores", "Espera", "15 min o menos"], anchos: [0.2, 0.17, 0.1, 0.1, 0.1, 0.12, 0.1, 0.11],
      filas: g.slice(0, 13).map(function (x) { var c = K.calc(x.f); return [x.k, x.f[0].deptoTxt, mil(c.vis), mil(c.af), p0(c.vuelven, c.af), p0(c.am, c.af), K.minTxt(c.esp), c.e15 == null ? "—" : Math.round(c.e15) + "%"]; }) } }];
  };
  K.ctx.cfg.ppt = PPT;
  K.ctx.cfg.pestanasPpt = [{ titulo: "¿Cómo vamos?", sub: "Visitas y afiliados" }, { titulo: "¿Quiénes vienen?", sub: "Edad, régimen y documento" }, { titulo: "¿Dónde?", sub: "Territorio y oficinas" }, { titulo: "¿A qué vienen?", sub: "Servicios y trámites" }, { titulo: "¿Cuánto esperan?", sub: "Tiempos y horarios" }, { titulo: "Oficina por oficina", sub: "Detalle" }];
})();
