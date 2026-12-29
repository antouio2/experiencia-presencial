/* ============================================================
   GESTIÓN DE FILAS · DIAPOSITIVAS DE CADA PESTAÑA
   Usa los mismos cálculos del tablero; el diseño lo pone
   tablero-ppt.js.
   ============================================================ */
(function () {
  "use strict";
  var K = window.FIL_DEP, T = window.TableroDEP;
  if (!K) return;
  var mil = T.mil, OK = "2E8B8B", NO = "E07A3F", AZ = "0B2E6F", TE = "00A6A5";
  function M(v) { return v == null ? null : Math.round(v / 1e5) / 10; }
  function k(l) { return l.map(function (x) { return x.k; }); }
  function v(l) { return l.map(function (x) { return x.v; }); }
  function n(l, f) { return l.filter(f).length; }
  function nota(d) { return d === "No justificado" ? "Sin los casos justificados, igual que en el Excel." : "Los casos justificados no cuentan en el ANS, igual que en el Excel."; }
  function ans(gr) { return [{ n: "Dentro del plazo", v: gr.map(function (g) { return n(g.f, function (d) { return d.cumple && K.cuentaAns(d); }); }) }, { n: "Fuera del plazo", v: gr.map(function (g) { return n(g.f, function (d) { return d.ansTxt === "No cumple" && K.cuentaAns(d); }); }) }]; }
  var PPT = {};

  PPT[1] = function (f, ctx) {
    var x = K.contrato(ctx.filtro), al = K.alertas(), cats = x.serie.map(function (s) { return K.mesTxt(s.m); }), hay = x.serie.filter(function (s) { return s.m <= K.base().ultimo; }), ch = hay.map(function (s) { return K.mesTxt(s.m); });
    return [
      { titulo: "¿Cómo va el contrato?", sub: "Sistema de gestión de filas: nube, soporte y mantenimientos",
        kpis: [{ n: K.mm(x.con), t: ctx.filtro.rubro ? "Valor del rubro" : "Valor del contrato" }, { n: K.mm(x.eje), t: "Consumido", d: K.p1(x.con ? x.eje / x.con : 0) + " del valor", c: "c" }, { n: K.mm(x.dis), t: "Disponible", d: "al cierre de " + K.mesTxt(x.hasta), c: "ok" },
          { n: K.mm(x.fac), t: "Facturado vigente", c: "d" }, { n: K.mm(x.pag), t: "Pagado", d: "por pagar " + K.mm(x.fac - x.pag), c: "b" }],
        izq: { tipo: "col", titulo: "Ejecutado, facturado y pagado (millones de pesos)", cats: ch, dec: 1, colores: [AZ, TE, "2E8B57"], series: [{ n: "Ejecutado", v: hay.map(function (s) { return M(s.eje); }) }, { n: "Facturado vigente", v: hay.map(function (s) { return M(s.fac); }) }, { n: "Pagado", v: hay.map(function (s) { return M(s.pag); }) }] } },
      { titulo: "Ejecución por rubro", sub: "Contrato, ejecutado y saldo",
        izq: { tipo: "tabla", cols: ["Rubro", "Contrato", "Ejecutado", "% ejecutado", "Saldo", "Estado"], anchos: [0.28, 0.17, 0.17, 0.11, 0.17, 0.1],
          filas: x.rubros.map(function (r) { return [r.r, K.pesos(r.con), K.pesos(r.eje), K.p1(r.pc), K.pesos(r.sal), { t: r.est, bold: true, color: r.est === "Normal" ? "2E8B57" : "C0392B" }]; }).concat([["Total" + (x.desc ? " (menos descuentos)" : ""), K.pesos(x.con), K.pesos(x.eje), K.p1(x.con ? x.eje / x.con : 0), K.pesos(x.dis), ""]]) } },
      { titulo: "Disponible al cierre de cada mes", sub: "Millones de pesos", izq: { tipo: "col", titulo: "Disponible (millones de pesos)", cats: ch, dec: 1, colores: [TE], series: [{ n: "Disponible", v: x.saldo.slice(0, hay.length).map(M) }] },
        lectura: ["Ha pasado el " + K.p1(K.base().tiempo) + " del tiempo del contrato.", "Se ha consumido el " + K.p1(K.base().valor ? K.contrato({}).eje / K.base().valor : 0) + " de su valor."] },
      { titulo: "Avisos del contrato", sub: "Lo que hay que atender", izq: { tipo: "tabla", cols: ["Severidad", "Aviso", "Detalle"], anchos: [0.12, 0.44, 0.44], filas: al.length ? al.map(function (a) { return [{ t: a[0], bold: true, color: a[0] === "Alta" ? "C0392B" : "B5791A" }, a[1], a[2]]; }) : [["—", "Sin avisos activos", ""]] } }
    ];
  };
  PPT[2] = function (f, ctx) {
    var B = K.base(), ms = B.meses.filter(function (m) { return m <= B.ultimo; }), x = K.contrato(ctx.filtro), rs = x.rubros.map(function (r) { return r.r; }), cats = ms.map(K.mesTxt);
    return [
      { titulo: "¿En qué se ha gastado?", sub: "Ejecutado por rubro, antes de descuentos",
        kpis: [{ n: mil(x.ofic), t: "Oficinas migradas" }, { n: mil(x.cant("visitas")), t: "Visitas", c: "c" }, { n: mil(x.cant("elementos")), t: "Elementos", c: "d" }, { n: K.mm(x.desc), t: "Descuentos", c: "b" }],
        izq: { tipo: "apilada", titulo: "Ejecutado por mes (millones de pesos)", cats: cats, dec: 1, colores: rs.map(function (r) { return K.COLR[B.rubros.indexOf(r) % K.COLR.length].slice(1); }), series: rs.map(function (r) { return { n: r, v: ms.map(function (m) { var q = (B.eje[r][m] || 0) * K.parte(m, ctx.filtro.regimen); return q ? M(q) : null; }) }; }) } },
      { titulo: "Oficinas migradas que se cobran", sub: "Cantidad de cada mes", izq: { tipo: "col", titulo: "Oficinas", cats: cats, colores: ["683065"], series: [{ n: "Oficinas", v: ms.map(function (m) { return (B.cant.oficinas || {})[m] || 0; }) }] } },
      { titulo: "Descuentos y penalizaciones", sub: "Descontado al proveedor", izq: { tipo: "tabla", cols: ["Mes", "Concepto", "Motivo", "Descuento"], anchos: [0.12, 0.32, 0.4, 0.16], filas: B.descuentos.length ? B.descuentos.map(function (d) { return [K.mesTxt(d.mes), d.concepto, d.motivo, K.pesos(d.valor)]; }) : [["—", "Sin descuentos", "", ""]] } }
    ];
  };
  PPT[3] = function (f, ctx) {
    var x = K.contrato(ctx.filtro), fs = K.facturas(x.lin);
    return [
      { titulo: "¿Dónde está cada factura?", sub: "Facturas únicas en cada paso de la ruta", kpis: [{ n: mil(fs.length), t: "Facturas" }, { n: K.mm(x.fac), t: "Valor vigente", c: "c" }, { n: K.mm(x.fac - x.pag), t: "Por pagar", c: "b" }],
        izq: { tipo: "col", titulo: "Facturas por estado", cats: K.RUTA.map(function (r) { return r.k; }), colores: [AZ], series: [{ n: "Facturas", v: K.RUTA.map(function (r) { return n(fs, function (q) { return q.grupo === r.k; }); }) }] } },
      { titulo: "Factura por factura", sub: "Estado, quién la tiene y semáforo del trámite", izq: { tipo: "tabla", cols: ["Factura", "Período", "Valor", "Estado", "Quién la tiene", "Días", "Semáforo"], anchos: [0.17, 0.1, 0.14, 0.17, 0.2, 0.06, 0.16],
          filas: fs.slice(-13).map(function (q) { return [q.num, q.mes ? K.mesTxt(q.mes) : "—", K.pesos(q.valor), q.estado, q.area, q.diasT == null ? "—" : mil(q.diasT), { t: q.sem, bold: true, color: q.semP === "ma" ? "C0392B" : q.semP === "al" ? "B5791A" : q.semP === "ok" ? "2E8B57" : "585858" }]; }) } }
    ];
  };
  PPT[4] = function () {
    var t = K.base().tar, of = t.filter(function (o) { return o.esOf; }), el = t.filter(function (o) { return !o.esOf; }).sort(function (a, b) { return b.conIva - a.conIva; }), p = function (l, c) { return l.length ? K.suma(l, function (o) { return o[c]; }) / l.length : 0; };
    var g = K.grupos(of, "regional").map(function (q) { return { k: q.k, c: Math.round(p(q.f, "corr")), p: Math.round(p(q.f, "prev")) }; }).sort(function (a, b) { return b.c - a.c; });
    return [
      { titulo: "¿Cuánto cuesta cada servicio?", sub: "Tarifas pactadas", kpis: [{ n: mil(of.length), t: "Oficinas con tarifa" }, { n: K.pesos(p(of, "corr")), t: "Visita correctiva", d: "promedio", c: "c" }, { n: K.pesos(p(of, "prev")), t: "Visita preventiva", d: "promedio", c: "ok" }],
        izq: { tipo: "tabla", cols: ["Regional", "Visita correctiva (promedio)", "Visita preventiva (promedio)"], anchos: [0.4, 0.3, 0.3], filas: g.map(function (x) { return [x.k, K.pesos(x.c), K.pesos(x.p)]; }) } },
      { titulo: "Elementos", sub: "Los 12 de mayor precio", izq: { tipo: "tabla", cols: ["Elemento", "Sin IVA", "Con IVA"], anchos: [0.5, 0.25, 0.25], filas: el.slice(0, 12).map(function (o) { return [o.nombre, K.pesos(o.sinIva), K.pesos(o.conIva)]; }) } }
    ];
  };
  PPT[5] = function (f, ctx) {
    var c = K.calcI(f), fm = ctx.base(["mesI"]), ms = K.mesesI(fm).slice(-13), g = ms.map(function (m) { return K.calcI(fm.filter(function (d) { return d.mesI === m; })); }), cats = ms.map(K.mesTxt), es = K.grupos(f, "estadoI"), ti = K.grupos(f, "tipoCaso");
    return [
      { titulo: "¿Cómo vamos con los casos?", sub: nota(ctx.filtro.justTxt), kpis: [{ n: mil(c.tot), t: "Casos" }, { n: mil(c.inc), t: "Incidentes", c: "m" }, { n: mil(c.req), t: "Requerimientos de servicio", c: "c" }, { n: c.ev ? K.p0(c.ok, c.ev) : "—", t: "Cumplen el ANS", c: "ok" }, { n: K.horasTxt(c.min), t: "Tiempo promedio", c: "d" }],
        izq: { tipo: "col", titulo: "Casos por mes", cats: cats, colores: [AZ, TE], series: [{ n: "Incidentes", v: g.map(function (x) { return x.inc; }) }, { n: "Requerimientos de servicio", v: g.map(function (x) { return x.req; }) }] } },
      { titulo: "Cumplimiento del ANS", sub: "Porcentaje atendido dentro del plazo", izq: { tipo: "col", titulo: "Casos dentro del plazo (%)", cats: cats, pct: true, max: 100, colores: [OK], series: [{ n: "Dentro del plazo", v: g.map(function (x) { return x.ev ? Math.round(x.ok / x.ev * 1000) / 10 : null; }) }] } },
      { titulo: "Estado y tipo de caso", sub: "En la selección actual", izq: { tipo: "dona", titulo: "En qué estado están", cats: k(es), series: [{ n: "Casos", v: es.map(function (x) { return x.f.length; }) }], centro: { n: mil(c.tot), t: "casos" } },
        der: { tipo: "apilada", titulo: "ANS por tipo de caso", cats: k(ti), series: ans(ti), colores: [OK, NO] } }
    ];
  };
  PPT[6] = function (f) {
    var a = T.agrupar(f, "categoria").slice(0, 12), e = K.grupos(f, "elemento").slice(0, 8);
    return [{ titulo: "¿Qué falla?", sub: "Los motivos más frecuentes", izq: { tipo: "barra", titulo: "Casos por motivo", cats: k(a), corte: 44, series: [{ n: "Casos", v: v(a) }], colores: [AZ] } },
      { titulo: "Elemento afectado", sub: "Y su cumplimiento del ANS", izq: { tipo: "apilada", titulo: "Casos por elemento", cats: k(e), series: ans(e), colores: [OK, NO] } }];
  };
  PPT[7] = function (f) {
    var g = K.grupos(f.filter(function (d) { return d.oficina && !d.masivo; }), "oficina");
    return [{ titulo: "¿En qué oficinas?", sub: "Sin contar las fallas masivas ni los casos sin oficina", izq: { tipo: "apilada", titulo: "Las 12 oficinas con más casos", cats: k(g.slice(0, 12)), series: ans(g.slice(0, 12)), colores: [OK, NO] },
      lectura: [mil(g.length) + " oficinas con casos.", mil(n(f, function (d) { return d.masivo; })) + " casos fueron fallas masivas.", mil(n(f, function (d) { return d.sinOf; })) + " casos no tienen oficina registrada."] }];
  };
  PPT[8] = function (f) {
    var ab = f.filter(function (d) { return d.abierto; }).sort(function (a, b) { return a.fReg - b.fReg; });
    return [{ titulo: "Casos abiertos", sub: mil(ab.length) + " sin cerrar; se muestran los más antiguos", izq: { tipo: "tabla", cols: ["Caso", "Registro", "Días", "Oficina", "Asunto", "Estado"], anchos: [0.1, 0.14, 0.08, 0.2, 0.36, 0.12],
      filas: ab.length ? ab.slice(0, 12).map(function (d) { return [d.caso, T.fechaTxt(d.fReg), d.fReg ? mil(T.dias(d.fReg, K.base().hoy)) : "—", d.oficina || "Sin registrar", d.asunto.length > 60 ? d.asunto.slice(0, 58) + "…" : d.asunto, d.estadoI]; }) : [["—", "Sin casos abiertos", "", "", "", ""]] } }];
  };
  PPT[9] = function (f, ctx) {
    var c = K.calcM(f), seg = K.SEG.map(function (s) { return { k: s.t, v: K.unicas(f.filter(function (d) { return d.categoriaM === s.k; })) }; }), a = K.agrupaOf(f, "ansTxtM"), e = K.agrupaOf(f, "escalTxt");
    return [
      { titulo: "¿Cómo van las visitas en sitio?", sub: "Se cuentan oficinas, no solicitudes", kpis: [{ n: mil(c.of), t: "Oficinas escaladas", d: mil(c.n) + " solicitudes" }, { n: K.dec1(c.dp), t: "Días hábiles del proveedor", c: "c" }, { n: K.dec1(c.dn), t: "Días hábiles de Nueva EPS", c: "b" }, { n: mil(c.sol), t: "Solucionadas", c: "ok" }],
        izq: { tipo: "barra", titulo: "En qué va cada una", cats: k(seg), series: [{ n: "Oficinas", v: v(seg) }], colores: [AZ] } },
      { titulo: "Escalamiento y ANS", sub: "Oficinas; una con varias solicitudes puede estar en dos grupos", izq: { tipo: "barra", titulo: "A quién se escaló", cats: k(e), series: [{ n: "Oficinas", v: v(e) }], colores: [TE] }, der: { tipo: "barra", titulo: "Cumplimiento del ANS de la visita", cats: k(a), series: [{ n: "Oficinas", v: v(a) }], colores: ["683065"] } }
    ];
  };
  PPT[10] = function (f) {
    var e = K.agrupaOf(f, "elementoM"), p = T.agrupar(f.filter(function (d) { return d.falta; }), "falta").slice(0, 10);
    return [{ titulo: "¿Qué se daña?", sub: "Oficinas con cada elemento por revisar", izq: { tipo: "barra", titulo: "Elemento con falla", cats: k(e), series: [{ n: "Oficinas", v: v(e) }], colores: ["C77D2E"], corte: 40 } },
      { titulo: "Qué falta para la solución", sub: "Lo que se anotó en la visita", izq: { tipo: "tabla", cols: ["Pendiente", "Solicitudes"], anchos: [0.8, 0.2], filas: p.length ? p.map(function (x) { return [x.k, mil(x.v)]; }) : [["Sin registro", "—"]] } }];
  };
  PPT[11] = function (f) {
    var val = {}, r = K.agrupaOf(f, "regionalM"), d0 = K.agrupaOf(f, "deptoM"); f.forEach(function (d) { if (d.depMapa) (val[d.depMapa] = val[d.depMapa] || {})[d.idOf] = 1; }); Object.keys(val).forEach(function (q) { val[q] = Object.keys(val[q]).length; });
    return [{ titulo: "¿Dónde están?", sub: "Oficinas escaladas por departamento", izq: { tipo: "mapa", valores: val, escala: ["E8EDF9", "C3CEEE", "94A5DE", "5F75C4", "3B4C9E", "22306E"] }, tituloLectura: "Departamentos con más oficinas", lectura: d0.slice(0, 6).map(function (x) { return x.k + ": " + mil(x.v); }) },
      { titulo: "Por regional", sub: "Oficinas escaladas", izq: { tipo: "barra", titulo: "Oficinas", cats: k(r), series: [{ n: "Oficinas", v: v(r) }], colores: ["6B8E23"] } }];
  };
  PPT[12] = function (f) {
    var p = f.filter(function (d) { return d.solTxt !== "Sí"; }).sort(function (a, b) { return (b.abiertoM || 0) - (a.abiertoM || 0); });
    return [{ titulo: "Solicitudes sin solucionar", sub: mil(p.length) + " en total; se muestran las más antiguas", izq: { tipo: "tabla", cols: ["Caso", "Oficina", "Departamento", "Fecha", "Días", "Elemento", "Escalado a"], anchos: [0.1, 0.18, 0.16, 0.13, 0.07, 0.2, 0.16],
      filas: p.slice(0, 12).map(function (d) { return [d.caso, d.oficina, d.deptoM, T.fechaTxt(d.fCaso), d.abiertoM == null ? "—" : mil(d.abiertoM), d.elementoM, d.escalTxt]; }) } }];
  };
  K.ctx.cfg.ppt = PPT;
  K.ctx.cfg.pestanasPpt = [
    { titulo: "¿Cómo va el contrato?", sub: "Saldo, pagos y avisos" }, { titulo: "¿En qué se ha gastado?", sub: "Rubros, visitas y descuentos" }, { titulo: "¿Dónde está cada factura?", sub: "Ruta y plazos" }, { titulo: "¿Cuánto cuesta cada servicio?", sub: "Tarifas" },
    { titulo: "¿Cómo vamos con los casos?", sub: "Volumen y ANS" }, { titulo: "¿Qué falla?", sub: "Motivos y elementos" }, { titulo: "¿En qué oficinas?", sub: "Dónde se repite" }, { titulo: "Caso por caso", sub: "Abiertos" },
    { titulo: "¿Cómo van las visitas?", sub: "Seguimiento y ANS" }, { titulo: "¿Qué se daña?", sub: "Elementos y causas" }, { titulo: "¿Dónde están?", sub: "Territorio" }, { titulo: "Solicitud por solicitud", sub: "Detalle" }];
})();
