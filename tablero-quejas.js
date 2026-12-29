/* ============================================================
   TABLERO DE QUEJAS DEP
   Dirección de Experiencia Presencial · Nueva EPS

   Lee la hoja "Tabla quejas" del archivo de datos centralizado
   (consulta "Quejas", que toma los archivos "Quejas ....csv" de
   04. Gestión de la Información). Una fila por queja.

   Todo se muestra tal cual viene en la base: si un nombre está
   escrito de dos formas, se corrige en la base, no aquí.

   PARA MANTENER: si en el archivo renombran una columna, se
   agrega el nombre nuevo a la lista de esa fila en COLS.
   ============================================================ */
(function () {
  "use strict";
  var T = window.TableroDEP;
  var $ = T.$, esc = T.esc, mil = T.mil, norm = T.norm, pct = T.pct, pctTxt = T.pctTxt;

  /* ========================= CONFIG ========================= */
  var HOJAS = [
    { id: "quejas", etiqueta: "Quejas", requerida: true,
      nombres: ["Tabla quejas", "Quejas", "Quejas 2026"],
      columnas: ["Tipo Proceso", "Nombre Estado Queja"] }
  ];
  var COLS = {
    anio:     ["Año"],
    mes:      ["Mes (Número)", "Mes"],
    mesTxt:   ["Nombre Mes (Largo)"],
    fecha:    ["Fecha"],
    regional: ["Regional"],
    zonal:    ["Zonal"],
    depto:    ["Departamento"],
    muni:     ["Municipio"],
    canal:    ["Canal Recepción Queja", "Canal Recepcion Queja"],
    tipo:     ["Tipo Proceso"],
    estado:   ["Nombre Estado Queja", "Estado"],
    area:     ["Nombre Área", "Nombre Area"]
  };
  /* Estados que cuentan como gestionados (la queja ya tuvo respuesta) */
  var CERRADOS = ["CERRADO", "RESUELTO"];
  var FELICITA = "FELICITACIONES";
  var C_CER = "#2E8B57", C_ABI = "#E0A030", C_QUE = "#C0504D", C_FEL = "#2E8B8B";
  var PARTES = [{ k: "c", l: "Cerradas o resueltas", c: C_CER }, { k: "a", l: "En gestión", c: C_ABI }];
  var SD = "Sin dato";

  /* ========================= LECTURA ========================= */
  function indice(filas) {
    var idx = {}; Object.keys(filas[0] || {}).forEach(function (k) { idx[norm(k)] = k; });
    var mapa = {};
    Object.keys(COLS).forEach(function (c) { for (var i = 0; i < COLS[c].length; i++) { var k = idx[norm(COLS[c][i])]; if (k) { mapa[c] = k; return; } } });
    return mapa;
  }
  function txt(v) { var s = T.limpio(v); return s || SD; }
  function mapear(tablas) {
    var filas = tablas.quejas || [];
    if (!filas.length) throw new Error("La hoja de quejas está vacía.");
    var m = indice(filas);
    var faltan = ["tipo", "estado"].filter(function (c) { return !m[c]; });
    if (faltan.length) throw new Error("A la hoja le faltan columnas: " + faltan.map(function (c) { return COLS[c][0]; }).join(", ") + ".");
    return filas.map(function (f) {
      var o = {};
      Object.keys(m).forEach(function (c) { o[c] = f[m[c]]; });
      o.fecha = T.fecha(o.fecha);
      var an = parseInt(o.anio, 10) || (o.fecha ? o.fecha.getFullYear() : 0);
      o.anio = an ? String(an) : SD;
      o.mes = parseInt(o.mes, 10) || (o.fecha ? o.fecha.getMonth() + 1 : 0);
      o.mesNom = o.mes ? T.MESES_L[o.mes - 1] : SD;
      ["regional", "zonal", "depto", "muni", "canal", "tipo", "estado", "area"].forEach(function (c) { o[c] = txt(o[c]); });
      o.depMapa = T.depMapa(o.depto);
      o.cerrada = CERRADOS.indexOf(norm(o.estado)) >= 0;
      o.felicita = norm(o.tipo) === FELICITA;
      return o;
    }).filter(function (o) { return o.tipo !== SD || o.estado !== SD; });
  }

  /* ========================= CÁLCULOS ========================= */
  function calc(f) {
    var c = { tot: f.length, cer: 0, fel: 0 };
    f.forEach(function (d) { if (d.cerrada) c.cer++; if (d.felicita) c.fel++; });
    c.abi = c.tot - c.cer; c.que = c.tot - c.fel; return c;
  }
  function grupos(f, campo) {
    var m = {}; f.forEach(function (d) { var k = d[campo] || SD; (m[k] = m[k] || []).push(d); });
    return Object.keys(m).map(function (k) { return { k: k, f: m[k] }; }).sort(function (a, b) { return b.f.length - a.f.length; });
  }
  function partes(f) { var p = { c: 0, a: 0 }; f.forEach(function (d) { if (d.cerrada) p.c++; else p.a++; }); return p; }
  function pieCer(fila, tot) { return mil(tot) + "<small>" + Math.round(pct(fila.p.c || 0, tot)) + "% cerrado</small>"; }
  function topN(lista, n) {
    if (lista.length <= n + 1) return lista;
    var resto = lista.slice(n).reduce(function (a, x) { return a + x.v; }, 0);
    return lista.slice(0, n).concat([{ k: "Otros", v: resto }]);
  }
  function porMes(f, filtro) {
    return T.MESES.map(function (x, j) { var n = f.filter(function (d) { return d.mes === j + 1 && filtro(d); }).length; return n || null; });
  }

  /* ===================== 1. ¿CÓMO VAMOS? ===================== */
  function tab1(f, ctx) {
    var c = calc(f);
    var fm = ctx.base(["mesNom"]), meses = {};
    fm.forEach(function (d) { if (!d.felicita && d.mes) meses[d.mes] = (meses[d.mes] || 0) + 1; });
    var pico = Object.keys(meses).sort(function (a, b) { return meses[b] - meses[a]; })[0];
    T.kpis($("k1"), [
      { n: mil(c.tot), t: "Registros", d: "quejas y felicitaciones en la selección", ico: "doc" },
      { n: mil(c.que), t: "Quejas", d: Math.round(pct(c.que, c.tot)) + "% de los registros", c: "m", ico: "alerta" },
      { n: mil(c.fel), t: "Felicitaciones", d: Math.round(pct(c.fel, c.tot)) + "% de los registros", c: "ok", ico: "check" },
      { n: mil(c.abi), t: "En gestión", d: "sin cerrar ni resolver", c: c.abi ? "b" : "ok", ico: "reloj" },
      { n: pico ? T.MESES_L[pico - 1] : "—", t: "Mes con más quejas", d: pico ? mil(meses[pico]) + " quejas" : "", c: "c" }
    ]);
    T.medidor($("g1a"), pct(c.cer, c.tot), "<b>" + mil(c.cer) + "</b> de " + mil(c.tot) + " cerradas o resueltas", C_CER);
    T.dona($("d1"), T.agrupar(f, "estado").map(function (x, i) {
      return { l: x.k, v: x.v, c: CERRADOS.indexOf(norm(x.k)) >= 0 ? C_CER : T.PALETA[(i + 2) % T.PALETA.length] };
    }), "registros");
    T.columnas($("col1"), {
      etiquetas: T.MESES, etiquetasLargas: T.MESES_L, leyenda: true, valores: false,
      barras: [{ n: "Quejas", c: C_QUE, v: porMes(fm, function (d) { return !d.felicita; }) },
               { n: "Felicitaciones", c: C_FEL, v: porMes(fm, function (d) { return d.felicita; }) }]
    });
  }

  /* ===================== 2. ¿DÓNDE? ===================== */
  function tab2(f, ctx) {
    var q = f.filter(function (d) { return !d.felicita; });
    var fMapa = ctx.base(["depto"]).filter(function (d) { return !d.felicita; });
    var val = {}; fMapa.forEach(function (d) { if (d.depMapa) val[d.depMapa] = (val[d.depMapa] || 0) + 1; });
    var selDep = []; if (ctx.filtro.depto) ctx.datos().forEach(function (d) { if (d.depto === ctx.filtro.depto && d.depMapa && selDep.indexOf(d.depMapa) < 0) selDep.push(d.depMapa); });
    var reg = grupos(q, "regional"), zon = grupos(q, "zonal"), mun = grupos(q, "muni");
    T.kpis($("k2"), [
      { n: reg[0] ? esc(reg[0].k) : "—", t: "Regional con más quejas", d: reg[0] ? mil(reg[0].f.length) + " (" + Math.round(pct(reg[0].f.length, q.length)) + "%)" : "", ico: "obra" },
      { n: zon[0] ? esc(zon[0].k) : "—", t: "Zonal con más quejas", d: zon[0] ? mil(zon[0].f.length) + " quejas" : "", c: "c" },
      { n: mun[0] ? esc(mun[0].k) : "—", t: "Municipio con más quejas", d: mun[0] ? mil(mun[0].f.length) + " quejas" : "", c: "b" },
      { n: mil(mun.length), t: "Municipios", d: "con al menos una queja", c: "d" }
    ]);
    T.mapa($("m2"), val, {
      sel: selDep,
      escala: ["#FBEFEE", "#F2C9C6", "#E59F9A", "#D7756E", "#C0504D", "#8A3330"],
      etiqueta: function (v) { return v ? mil(v) + " quejas" : "sin quejas en la selección"; },
      alClic: function (dm) { var r = null; ctx.datos().forEach(function (d) { if (d.depMapa === dm) r = d.depto; }); if (r) ctx.ponerFiltro("depto", r); }
    });
    T.apiladas($("a2"), reg.map(function (g) { return { k: g.k, p: partes(g.f) }; }), PARTES, { pie: pieCer });
    T.barras($("b2"), zon.slice(0, 15).map(function (g) { return { k: g.k, v: g.f.length }; }), C_QUE);
    T.puntos($("l2"), mun.slice(0, 15).map(function (g) { return { k: g.k + " · " + g.f[0].depto, v: g.f.length }; }), C_QUE);
  }

  /* ===================== 3. ¿POR QUÉ? ===================== */
  function tab3(f) {
    var q = f.filter(function (d) { return !d.felicita; });
    var tipos = T.agrupar(q, "tipo"), canal = T.agrupar(f, "canal");
    T.kpis($("k3"), [
      { n: tipos[0] ? esc(tipos[0].k) : "—", t: "Motivo principal", d: tipos[0] ? mil(tipos[0].v) + " quejas (" + Math.round(pct(tipos[0].v, q.length)) + "%)" : "", ico: "lupa" },
      { n: mil(tipos.length), t: "Motivos distintos", d: "tipos de proceso con quejas", c: "c" },
      { n: canal[0] ? esc(canal[0].k) : "—", t: "Canal por donde más llegan", d: canal[0] ? mil(canal[0].v) + " registros (" + Math.round(pct(canal[0].v, f.length)) + "%)" : "", c: "d" }
    ]);
    T.barras($("b3"), tipos, C_QUE);
    T.dona($("d3"), topN(canal, 6).map(function (x, i) { return { l: x.k, v: x.v, c: x.k === "Otros" ? "#9AA6B6" : T.PALETA[i % T.PALETA.length] }; }), "registros");
    T.apiladas($("a3"), grupos(q, "tipo").map(function (g) { return { k: g.k, p: partes(g.f) }; }), PARTES, { pie: pieCer });
  }

  /* ===================== 4. ¿QUIÉN RESPONDE? ===================== */
  function tab4(f) {
    var g = grupos(f, "area");
    var conAbi = g.filter(function (x) { return x.f.some(function (d) { return !d.cerrada; }); });
    var masAbi = g.slice().sort(function (a, b) { return partes(b.f).a - partes(a.f).a; })[0];
    T.kpis($("k4"), [
      { n: mil(g.length), t: "Áreas", d: "con quejas asignadas", ico: "gente" },
      { n: mil(conAbi.length), t: "Áreas con quejas en gestión", d: "tienen al menos una sin cerrar", c: "b" },
      { n: masAbi && partes(masAbi.f).a ? esc(masAbi.k) : "—", t: "Área con más en gestión", d: masAbi && partes(masAbi.f).a ? mil(partes(masAbi.f).a) + " sin cerrar" : "", c: "m" }
    ]);
    T.apiladas($("a4"), g.slice(0, 25).map(function (x) { return { k: x.k, p: partes(x.f) }; }), PARTES, { pie: pieCer });
    $("a4-mas").textContent = g.length > 25 ? "Y " + mil(g.length - 25) + " áreas más con menos quejas. Acote con los filtros o búsquelas en «Uno por uno»." : "";
    $("t4").innerHTML = "<tr><th>Área</th><th class=\"num\">Registros</th><th class=\"num\">Cerradas o resueltas</th><th class=\"num\">En gestión</th><th class=\"num\">Cierre</th></tr>" +
      g.map(function (x) {
        var p = partes(x.f), v = pct(p.c, x.f.length);
        return "<tr><td>" + esc(x.k) + '</td><td class="num">' + mil(x.f.length) + '</td><td class="num">' + mil(p.c) + '</td><td class="num">' + mil(p.a) +
          '</td><td class="num"><span class="pill ' + (v >= 90 ? "ok" : (v >= 70 ? "al" : "ma")) + '">' + pctTxt(v) + "</span></td></tr>";
      }).join("");
  }

  /* ===================== 5. UNO POR UNO ===================== */
  var pintarTabla = null;
  function tab5(f) {
    if (!pintarTabla) pintarTabla = T.tabla({
      th: "th5", tb: "tb5", pie: "pie5", buscador: "buscar5", orden: "fecha", asc: false,
      cols: [
        { k: "fecha", t: "Fecha" }, { k: "regional", t: "Regional" }, { k: "zonal", t: "Zonal" }, { k: "depto", t: "Departamento" },
        { k: "muni", t: "Municipio" }, { k: "canal", t: "Canal de recepción" }, { k: "tipo", t: "Tipo de proceso", w: true },
        { k: "estado", t: "Estado", f: function (v, d) { return '<span class="pill ' + (d.cerrada ? "ok" : "al") + '">' + esc(v) + "</span>"; } },
        { k: "area", t: "Área" }
      ],
      buscar: function (d) { return norm([d.regional, d.zonal, d.depto, d.muni, d.canal, d.tipo, d.estado, d.area].join(" ")); }
    });
    pintarTabla(f);
  }

  /* ========================= MONTAJE ========================= */
  var CTX = T.montar({
    clave: "quejas", hojas: HOJAS,
    nombre: "Quejas DEP",
    nombresPestanas: ["¿Cómo vamos?", "¿Dónde?", "¿Por qué?", "¿Quién responde?", "Uno por uno"],
    tonos: [{ c: "#C0504D", t: "#FBEFEE" }, { c: "#2E8B8B", t: "#EDF7F7" }, { c: "#C77D2E", t: "#FCF4EA" }, { c: "#8E5BA6", t: "#F7F1FA" }, { c: "#2F6FA8", t: "#EFF5FB" }],
    mapear: mapear,
    filtros: [
      { campo: "anio", todos: "Todos los años", orden: function (a, b) { return b.localeCompare(a); } },
      { campo: "mesNom", todos: "Todos los meses", orden: function (a, b) { return T.MESES_L.indexOf(a) - T.MESES_L.indexOf(b); } },
      { campo: "regional", todos: "Todas las regionales" },
      { campo: "depto", todos: "Todos los departamentos" },
      { campo: "canal", todos: "Todos los canales" },
      { campo: "estado", todos: "Todos los estados" }
    ],
    pintar: { 1: tab1, 2: tab2, 3: tab3, 4: tab4, 5: tab5 },
    alcance: function (f, total) { var c = calc(f); return "Viendo " + mil(f.length) + " de " + mil(total) + " registros · " + mil(c.que) + " quejas y " + mil(c.fel) + " felicitaciones"; },
    exportar: {
      archivo: "quejas-dep.csv",
      cols: [{ k: "anio", t: "Año" }, { k: "mesNom", t: "Mes" }, { k: "fecha", t: "Fecha" }, { k: "regional", t: "Regional" }, { k: "zonal", t: "Zonal" },
             { k: "depto", t: "Departamento" }, { k: "muni", t: "Municipio" }, { k: "canal", t: "Canal de recepción" }, { k: "tipo", t: "Tipo de proceso" },
             { k: "estado", t: "Estado" }, { k: "area", t: "Área" }]
    }
  });
  window.QJ_DEP = { ctx: CTX, calc: calc, grupos: grupos, partes: partes, porMes: porMes, topN: topN };
})();
