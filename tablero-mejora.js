/* ============================================================
   TABLERO DE PLANES DE MEJORA
   Dirección de Experiencia Presencial · Nueva EPS

   Lee la hoja "MATRIZ": una fila por hallazgo. Un plan es el
   conjunto de hallazgos de una oficina en una vigencia, y se
   da por cumplido cuando todos sus hallazgos están cerrados.

   Un hallazgo está vencido cuando sigue abierto y su fecha de
   terminación ya pasó.

   PARA MANTENER: el bloque CONFIG es lo único que suele
   cambiar. Si en el Excel renombran una columna, se agrega el
   nombre nuevo a la lista de esa fila. Mayúsculas, tildes y
   espacios de más no importan.
   ============================================================ */
(function () {
  "use strict";
  var T = window.TableroDEP;
  var $ = T.$, esc = T.esc, mil = T.mil, norm = T.norm, pct = T.pct, pctTxt = T.pctTxt, titulo = T.titulo;

  /* ========================= CONFIG ========================= */
  /* prototipo: la matriz de planes de mejora todavía no está en el archivo completo */
  var HOJAS = [
    { id: "matriz", etiqueta: "Matriz de planes de mejora", requerida: true,
      nombres: ["Tabla planes de mejora", "MATRIZ"],
      columnas: ["Nombre de Oficina", "DESCRIPCIÓN DEL HALLAZGO"] }
  ];

  var COLS = {
    id:        ["ID"],
    anio:      ["Año del plan", "Vigencia", "Año"],
    fAud:      ["Fecha de Auditoria", "Fecha de Auditoría", "Fecha que se realizó la Auditoria", "Año"],
    mes:       ["Mes"],
    regional:  ["Regional"],
    depto:     ["Departamento"],
    oficina:   ["Nombre de Oficina", "Oficina"],
    tipoOf:    ["Tipo de Oficina"],
    estado:    ["Pendiente", "Estado", "Estado del hallazgo"],
    hallazgo:  ["DESCRIPCIÓN DEL HALLAZGO", "Descripción del hallazgo"],
    accion:    ["Acciones de mejoramiento"],
    fIni:      ["Fecha de Inicio"],
    fFin:      ["Fecha de Terminación", "Fecha de Terminacion"],
    criterio:  ["Criterio"],
    tipif:     ["Tipificación", "Tipificacion"],
    subtipif:  ["Subtipificación", "Subtipificacion"],
    resp:      ["Responsable", "Dirección responsable"],
    analista:  ["Responsable Dirección de Experiencia", "Responsable Direccion de Experiencia", "Analista DEP"],
    seguim:    ["Seguimiento por el Analista Dirección de Experiencia Presencial"],
    fUltSeg:   ["Último SeguimientoDirección de Experiencia Presencial", "Último Seguimiento Dirección de Experiencia Presencial"],
    fProxSeg:  ["Próximo seguimiento"]
  };

  /* Estados del hallazgo, en el orden en que avanza. "busca" es
     una palabra que aparece en el texto del estado en el Excel. */
  var ETAPAS = [
    { k: "aprob",  busca: "APROBACION", l: "Plan en aprobación",  d: "La Superintendencia revisa el plan propuesto", c: "#8E5BA6", ico: "sello" },
    { k: "curso",  busca: null,         l: "Acción en curso",     d: "El área responsable ejecuta la mejora",        c: "#E07A3F", ico: "reloj" },
    { k: "evid",   busca: "EVIDENCIA",  l: "Esperando evidencia", d: "La oficina debe enviar los soportes",          c: "#E0A030", ico: "doc" },
    { k: "acept",  busca: "ACEPTACION", l: "En aceptación SNS",   d: "Soportes enviados; falta el visto bueno",      c: "#2F6FA8", ico: "lupa" },
    { k: "cerr",   busca: "CERRADO",    l: "Cerrado",             d: "Hallazgo subsanado y aceptado",                c: "#2E8B57", ico: "check" }
  ];

  /* Criterios con nombre antiguo o escrito distinto → nombre vigente */
  var CRITERIOS = {
    "MODELO DE SERVICIO": "Modelo de atención", "MODELO DE ATENCION": "Modelo de atención",
    "INFRAESTRUCTURA": "Infraestructura física", "INFRAESTRUCTURA FISICA": "Infraestructura física",
    "DOTACION": "Dotación operativa", "DOTACION OPERATIVA": "Dotación operativa",
    "CAPACIDAD INSTALADA": "Capacidad instalada para la atención", "CAPACIDAD INSTALADA PARA LA ATENCION": "Capacidad instalada para la atención",
    "SST": "Seguridad y Salud en el Trabajo", "ELEMENTOS DE SST": "Seguridad y Salud en el Trabajo",
    "IDONEIDAD": "Formación e idoneidad", "CAPACITACION": "Formación e idoneidad", "FORMACION E IDONEIDAD": "Formación e idoneidad",
    "SIN INFORME": "Sin clasificar"
  };

  /* Áreas responsables escritas de varias formas → un solo nombre */
  var AREAS = {
    "EXPERIENCIA PRESENCIAL": "Experiencia Presencial", "INMUEBLES": "Inmuebles", "MERCADEO": "Mercadeo",
    "HUMANIZACION": "Humanización", "GESTION DE REQUIRIMIENTOS": "Gestión de Requerimientos", "GESTION DE REQUERIMIENTOS": "Gestión de Requerimientos",
    "TALENTO HUMANO SST": "Talento Humano y SST", "TALENTO HUMANO": "Talento Humano y SST", "SST": "Talento Humano y SST",
    "SEGURIODAD Y SALUD EN EL TRABAJO": "Talento Humano y SST", "SEGURIDAD Y SALUD EN EL TRABAJO": "Talento Humano y SST",
    "ORGANISMOS DE CONTROL": "Organismos de Control", "PARTICIPACION SOCIAL": "Participación Social", "COMPRAS": "Compras",
    "AFILIACIONES": "Afiliaciones", "TECNOLOGIA": "Tecnología", "PRESTACION EFECTIVA": "Prestación Efectiva",
    "EXPERIENCIA DIGITAL": "Experiencia Digital", "COMUNICACIONES": "Comunicaciones", "OTRAS AREAS": "Otras áreas", "SIN INFORME": "Sin asignar"
  };

  var C_CER = "#2E8B57", C_ABI = "#E0A030", C_VEN = "#C0392B";

  /* ========================= LECTURA ========================= */
  function indice(filas) {
    var idx = {};
    Object.keys(filas[0] || {}).forEach(function (k) { idx[norm(k)] = k; });
    var mapa = {};
    Object.keys(COLS).forEach(function (campo) {
      for (var i = 0; i < COLS[campo].length; i++) {
        var k = idx[norm(COLS[campo][i])];
        if (k) { mapa[campo] = k; return; }
      }
    });
    return mapa;
  }
  function conTildes(s) { return (String(s).match(/[áéíóúñÁÉÍÓÚÑ]/g) || []).length; }
  /* une variantes del mismo nombre (mayúsculas, tildes, espacios) y se queda con la mejor escrita */
  function unificador() {
    var m = {};
    return {
      ver: function (s) { var k = norm(s); if (!k) return; var t = titulo(s); if (!m[k] || conTildes(t) > conTildes(m[k])) m[k] = t; },
      dar: function (s) { return m[norm(s)] || ""; }
    };
  }

  function mapear(tablas) {
    var filas = tablas.matriz || [];
    if (!filas.length) throw new Error("La hoja está vacía.");
    var mapa = indice(filas);
    var faltan = ["estado", "oficina"].filter(function (c) { return !mapa[c]; });
    if (faltan.length) throw new Error("A la hoja le faltan columnas: " + faltan.map(function (c) { return COLS[c][0]; }).join(", ") + ".");
    var hoy = T.hoy();
    var uOf = unificador(), uAn = unificador();
    filas.forEach(function (f) { uOf.ver(f[mapa.oficina]); uAn.ver(f[mapa.analista]); });

    return filas.map(function (f) {
      var o = {};
      Object.keys(mapa).forEach(function (c) { o[c] = f[mapa[c]]; });
      ["fAud", "fIni", "fFin", "fUltSeg", "fProxSeg"].forEach(function (c) { o[c] = T.fecha(o[c]); });
      o.oficina = uOf.dar(o.oficina);
      var anio = parseInt(o.anio, 10) || (o.fAud ? o.fAud.getFullYear() : 0);
      o.anio = anio ? String(anio) : "Sin vigencia";
      o.mesAud = o.fAud ? o.fAud.getMonth() + 1 : (parseInt(o.mes, 10) || 0);
      o.anioAud = o.fAud ? o.fAud.getFullYear() : anio;
      var e = norm(o.estado);
      var et = ETAPAS.filter(function (x) { return x.busca && e.indexOf(x.busca) >= 0; })[0] || (e ? ETAPAS[1] : null);
      o.etapa = et ? et.k : "";
      o.etapaTxt = et ? et.l : "Sin estado";
      o.cerrado = o.etapa === "cerr";
      o.vencido = !o.cerrado && !!o.etapa && !!o.fFin && o.fFin < hoy;
      o.diasVencido = o.vencido ? T.dias(o.fFin, hoy) : 0;
      o.regional = titulo(String(o.regional || "").replace(/^\s*regional\s+/i, "")) || "Sin regional";
      o.deptoTxt = T.depBonito(o.depto);
      o.depMapa = T.depMapa(o.depto);
      o.tipoOf = T.limpio(o.tipoOf).toUpperCase() || "Sin dato";
      var c = norm(o.criterio);
      o.criterio = CRITERIOS[c] || (!c ? "Sin clasificar" : (T.limpio(o.criterio).length > 40 ? "Otros" : T.sinMarca(o.criterio).replace(/^./, function (x) { return x.toUpperCase(); })));
      o.tipif = T.sinMarca(o.tipif) || "Sin clasificar";
      o.subtipif = T.sinMarca(o.subtipif) || "Sin clasificar";
      var r = norm(o.resp).replace(/^DIRECCION( DE)? /, "");
      o.resp = r ? (AREAS[r] || titulo(o.resp)) : "Sin asignar";
      o.analista = uAn.dar(o.analista) || "Sin analista";
      o.hallazgo = T.sinMarca(o.hallazgo);
      o.accion = T.sinMarca(o.accion);
      o.seguim = T.num(o.seguim);
      o.plan = o.anio + "|" + norm(o.oficina);
      o.id = T.limpio(o.id);
      return o;
    }).filter(function (o) { return o.oficina && o.etapa; });   /* fuera las filas vacías */
  }

  /* ========================= CÁLCULOS ========================= */
  function planes(f) {
    var m = {};
    f.forEach(function (d) {
      var p = m[d.plan] = m[d.plan] || { oficina: d.oficina, anio: d.anio, depto: d.deptoTxt, tipo: d.tipoOf, tot: 0, cer: 0, ven: 0, an: {}, fAud: d.fAud };
      p.tot++; if (d.cerrado) p.cer++; if (d.vencido) p.ven++;
      p.an[d.analista] = (p.an[d.analista] || 0) + 1;
    });
    return Object.keys(m).map(function (k) {
      var p = m[k]; p.cumplido = p.tot > 0 && p.cer === p.tot;
      p.analista = Object.keys(p.an).sort(function (a, b) { return p.an[b] - p.an[a]; })[0];
      return p;
    });
  }
  function calc(f) {
    var pl = planes(f), cer = 0, ven = 0;
    f.forEach(function (d) { if (d.cerrado) cer++; if (d.vencido) ven++; });
    return { tot: f.length, cer: cer, abi: f.length - cer, ven: ven, planes: pl.length, planesOk: pl.filter(function (p) { return p.cumplido; }).length, pl: pl };
  }
  function porEtapa(f) { var p = {}; f.forEach(function (d) { p[d.etapa] = (p[d.etapa] || 0) + 1; }); return p; }
  function grupos(f, campo) {
    var m = {};
    f.forEach(function (d) { var k = d[campo] || "Sin dato"; (m[k] = m[k] || []).push(d); });
    return Object.keys(m).map(function (k) { return { k: k, f: m[k] }; }).sort(function (a, b) { return b.f.length - a.f.length; });
  }
  var PARTES_EST = [{ k: "c", l: "Cerrados", c: C_CER }, { k: "a", l: "Abiertos en plazo", c: C_ABI }, { k: "v", l: "Vencidos", c: C_VEN }];
  function partesEstado(f) {
    var p = { c: 0, a: 0, v: 0 };
    f.forEach(function (d) { if (d.cerrado) p.c++; else if (d.vencido) p.v++; else p.a++; });
    return p;
  }
  function pieCer(fila, tot) { return mil(tot) + "<small>" + Math.round(pct(fila.p.c || 0, tot)) + "% cerrado</small>"; }
  var PARTES_ETAPA = ETAPAS.map(function (e) { return { k: e.k, l: e.l, c: e.c }; });

  /* ===================== 1. ¿CÓMO VAMOS? ===================== */
  function tab1(f, ctx) {
    var c = calc(f);
    T.kpis($("k1"), [
      { n: mil(c.planes), t: "Planes de mejora", d: mil(c.planesOk) + " cumplidos por completo", ico: "doc" },
      { n: mil(c.tot), t: "Hallazgos", d: "en la selección actual", c: "c", ico: "lupa" },
      { n: mil(c.cer), t: "Cerrados", d: Math.round(pct(c.cer, c.tot)) + "% de los hallazgos", c: "ok", ico: "check" },
      { n: mil(c.abi), t: "Siguen abiertos", d: "en alguna etapa del camino", c: "b", ico: "reloj" },
      { n: mil(c.ven), t: "Vencidos", d: "abiertos con la fecha de terminación vencida", c: c.ven ? "m" : "ok", ico: "alerta" }
    ]);
    T.medidor($("g1a"), pct(c.planesOk, c.planes), "<b>" + mil(c.planesOk) + "</b> de " + mil(c.planes) + " planes cumplidos", "#6B8E23");
    T.medidor($("g1b"), pct(c.cer, c.tot), "<b>" + mil(c.cer) + "</b> de " + mil(c.tot) + " hallazgos cerrados", "#2E8B57");
    var fv = ctx.base(["anio"]);
    T.apiladas($("a1"), grupos(fv, "anio").sort(function (a, b) { return a.k.localeCompare(b.k); }).map(function (g) {
      return { k: g.k, p: porEtapa(g.f) };
    }), PARTES_ETAPA, { porcentaje: true, clase: "corta", pie: function (x, tot) { return mil(tot) + "<small>hallazgos</small>"; } });
    var pe = porEtapa(f);
    T.camino($("cam1"), ETAPAS.map(function (e) { return { l: e.l, d: e.d, v: pe[e.k] || 0, c: e.c, ico: e.ico }; }), c.tot);
  }

  /* ===================== 2. ¿DÓNDE ESTÁN? ===================== */
  function tab2(f, ctx) {
    var c = calc(f), abi = {}, tot = {};
    var fMapa = ctx.base(["deptoTxt"]);     /* el mapa no se filtra por departamento */
    var selDep = []; if (ctx.filtro.deptoTxt) ctx.datos().forEach(function (d) { if (d.deptoTxt === ctx.filtro.deptoTxt && d.depMapa && selDep.indexOf(d.depMapa) < 0) selDep.push(d.depMapa); });
    fMapa.forEach(function (d) { if (!d.depMapa) return; tot[d.depMapa] = (tot[d.depMapa] || 0) + 1; if (!d.cerrado) abi[d.depMapa] = (abi[d.depMapa] || 0) + 1; });
    var oficinas = {}; f.forEach(function (d) { oficinas[norm(d.oficina)] = 1; });
    var peor = c.pl.slice().sort(function (a, b) { return (b.tot - b.cer) - (a.tot - a.cer); })[0];
    T.kpis($("k2"), [
      { n: mil(Object.keys(oficinas).length), t: "Oficinas auditadas", d: "con al menos un hallazgo", ico: "obra" },
      { n: mil(Object.keys(tot).length), t: "Departamentos", d: "con oficinas auditadas", c: "c" },
      { n: peor && peor.tot > peor.cer ? esc(peor.oficina) : "—", t: "Oficina con más pendientes", d: peor && peor.tot > peor.cer ? mil(peor.tot - peor.cer) + " de " + mil(peor.tot) + " hallazgos abiertos" : "", c: "b" }
    ]);
    T.mapa($("m2"), abi, {
      sel: selDep,
      escala: ["#E9F3F3", "#C0DEDE", "#8FC6C6", "#5EADAD", "#2E8B8B", "#1B5C5C"],
      etiqueta: function (v, d) { return tot[d] ? mil(v) + " abiertos de " + mil(tot[d]) + " hallazgos" : "sin auditorías en la selección"; },
      alClic: function (dm) {
        var r = null; ctx.datos().forEach(function (d) { if (d.depMapa === dm) r = d.deptoTxt; });
        if (r) ctx.ponerFiltro("deptoTxt", r);
      }
    });
    T.apiladas($("a2"), grupos(f, "regional").map(function (g) { return { k: g.k, p: partesEstado(g.f) }; }), PARTES_EST, { pie: pieCer });
    var pl = c.pl.slice().sort(function (a, b) { return (b.tot - b.cer) - (a.tot - a.cer) || b.tot - a.tot; });
    $("tj2").innerHTML = pl.slice(0, 24).map(function (p) {
      var v = pct(p.cer, p.tot);
      return '<div class="tj">' + T.anillo(v, p.cumplido ? "#2E8B57" : (v >= 50 ? "#E0A030" : "#E07A3F")) +
        '<div><div class="tj-n">' + esc(p.oficina) + '</div><div class="tj-d">' + esc(p.depto) + " · vigencia " + esc(p.anio) + (p.fAud ? " · auditada " + T.fechaTxt(p.fAud) : "") + "</div>" +
        '<div class="tj-c"><span class="tipo">' + esc(p.tipo) + "</span>" +
        (p.cumplido ? '<span class="verde">Plan cumplido</span>' : "<span>" + mil(p.tot - p.cer) + " de " + mil(p.tot) + " abiertos</span>") +
        (p.ven ? '<span class="rojo">' + mil(p.ven) + (p.ven === 1 ? " vencido" : " vencidos") + "</span>" : "") + "</div></div></div>";
    }).join("") || '<p class="sub">Sin datos para esta selección.</p>';
    $("tj2-mas").textContent = pl.length > 24 ? "Y " + mil(pl.length - 24) + " planes más, todos cumplidos o con menos pendientes. Acote con los filtros para verlos." : "";
  }

  /* ===================== 3. ¿QUÉ SE ENCONTRÓ? ===================== */
  /* los primeros n y el resto sumado en "Otros" */
  function topN(lista, n) {
    if (lista.length <= n + 1) return lista;
    var resto = lista.slice(n).reduce(function (a, x) { return a + x.v; }, 0);
    return lista.slice(0, n).concat([{ k: "Otros", v: resto }]);
  }
  function tab3(f) {
    var SC = "Sin clasificar";
    var crit = T.agrupar(f, "criterio");
    var tip = T.agrupar(f, "tipif").filter(function (x) { return x.k !== SC; });
    var sub = T.agrupar(f, "subtipif").filter(function (x) { return x.k !== SC; });
    var sinC = f.filter(function (d) { return d.criterio === SC; }).length;
    var sinT = f.filter(function (d) { return d.tipif === SC; }).length;
    var critC = crit.filter(function (x) { return x.k !== SC; });
    T.kpis($("k3"), [
      { n: critC[0] ? esc(critC[0].k) : "—", t: "Criterio principal", d: critC[0] ? mil(critC[0].v) + " hallazgos (" + Math.round(pct(critC[0].v, f.length)) + "%)" : "", ico: "lupa" },
      { n: tip[0] ? esc(tip[0].k) : "—", t: "Tipificación más frecuente", d: tip[0] ? mil(tip[0].v) + " hallazgos" : "", c: "c" },
      { n: sub[0] ? esc(sub[0].k) : "—", t: "El detalle que más se repite", d: sub[0] ? mil(sub[0].v) + " hallazgos" : "", c: "d" },
      { n: mil(sinC), t: "Sin criterio asignado", d: sinC ? Math.round(pct(sinC, f.length)) + "% de los hallazgos; conviene clasificarlos" : "todos están clasificados", c: sinC ? "b" : "ok" }
    ]);
    /* los siete criterios más frecuentes; el resto se suma en "Otros" */
    var otros0 = critC.filter(function (x) { return x.k === "Otros"; }).reduce(function (a, x) { return a + x.v; }, 0);
    var principales = topN(critC.filter(function (x) { return x.k !== "Otros"; }), 7);
    if (otros0) {
      var u = principales[principales.length - 1];
      if (u && u.k === "Otros") u.v += otros0; else principales.push({ k: "Otros", v: otros0 });
    }
    var nombres = principales.map(function (x) { return x.k; });
    T.dona($("d3"), principales.concat(sinC ? [{ k: SC, v: sinC }] : []).map(function (x, i) {
      return { l: x.k, v: x.v, c: x.k === SC ? "#D5DCE6" : (x.k === "Otros" ? "#9AA6B6" : T.PALETA[i % T.PALETA.length]) };
    }), "hallazgos");
    T.barras($("b3"), tip.slice(0, 12), "#C77D2E");
    $("b3").insertAdjacentHTML("beforeend", sinT ? '<p class="pista" style="text-align:left">' + mil(sinT) + " hallazgos no tienen tipificación y no se muestran.</p>" : "");
    T.puntos($("l3"), sub.slice(0, 12), "#C77D2E");
    var grp = {};
    f.forEach(function (d) {
      var k = d.criterio === SC ? SC : (nombres.indexOf(d.criterio) >= 0 && d.criterio !== "Otros" ? d.criterio : "Otros");
      (grp[k] = grp[k] || []).push(d);
    });
    T.apiladas($("a3"), Object.keys(grp).map(function (k) { return { k: k, f: grp[k] }; })
      .sort(function (a, b) { return (a.k === SC) - (b.k === SC) || (a.k === "Otros") - (b.k === "Otros") || b.f.length - a.f.length; })
      .map(function (g) { return { k: g.k, p: partesEstado(g.f) }; }), PARTES_EST, { pie: pieCer });
  }

  /* ===================== 4. ¿QUIÉN DEBE ACTUAR? ===================== */
  function tab4(f) {
    var g = grupos(f, "resp"), c = calc(f);
    var conAbi = g.filter(function (x) { return x.f.some(function (d) { return !d.cerrado; }); });
    var masAbi = g.slice().filter(function (x) { return x.k !== "Sin asignar"; })
      .sort(function (a, b) { return b.f.filter(function (d) { return !d.cerrado; }).length - a.f.filter(function (d) { return !d.cerrado; }).length; })[0];
    var sinA = f.filter(function (d) { return d.resp === "Sin asignar"; }).length;
    T.kpis($("k4"), [
      { n: mil(conAbi.length), t: "Áreas con pendientes", d: "con al menos un hallazgo abierto", ico: "gente" },
      { n: masAbi ? esc(masAbi.k) : "—", t: "Área con más abiertos", d: masAbi ? mil(masAbi.f.filter(function (d) { return !d.cerrado; }).length) + " hallazgos sin cerrar" : "", c: "c" },
      { n: mil(c.ven), t: "Vencidos", d: "pasaron su fecha de terminación", c: c.ven ? "m" : "ok", ico: "alerta" },
      { n: mil(sinA), t: "Sin área asignada", d: sinA ? "hallazgos sin responsable en la matriz" : "todos tienen responsable", c: sinA ? "b" : "ok" }
    ]);
    T.apiladas($("a4"), g.map(function (x) { return { k: x.k, p: partesEstado(x.f) }; }), PARTES_EST, { pie: pieCer });
    var ven = f.filter(function (d) { return d.vencido; }).sort(function (a, b) { return b.diasVencido - a.diasVencido; });
    $("ab4").innerHTML = ven.length ? ven.slice(0, 12).map(function (d) {
      return '<div class="ab rojo"><div class="ab-h"><span class="ab-c">' + esc(d.oficina) + " · " + esc(d.anio) + "</span>" +
        '<span class="ab-d">' + mil(d.diasVencido) + " días vencido</span></div>" +
        '<div class="ab-m">' + esc(d.resp) + "</div>" +
        '<div class="ab-t" title="' + esc(d.hallazgo) + '">' + esc(d.hallazgo || d.subtipif) + "</div>" +
        '<div class="ab-p">' + esc(d.etapaTxt) + " · debía terminar el " + T.fechaTxt(d.fFin) + "</div></div>";
    }).join("") : '<p class="sub">No hay hallazgos vencidos en esta selección.</p>';
    $("ab4-mas").textContent = ven.length > 12 ? "Y " + mil(ven.length - 12) + " más. Véalos todos en la pestaña «Uno por uno»." : "";
  }

  /* ===================== 5. SEGUIMIENTO ===================== */
  function tab5(f, ctx) {
    var an = grupos(f, "analista").filter(function (x) { return x.k !== "Sin analista"; });
    var c = calc(f);
    var mejor = an.slice().sort(function (a, b) { return pct(calc(b.f).cer, b.f.length) - pct(calc(a.f).cer, a.f.length); })[0];
    T.kpis($("k5"), [
      { n: mil(an.length), t: "Analistas", d: "acompañando planes", ico: "gente" },
      { n: an.length ? mil(c.tot / an.length) : "0", t: "Hallazgos por analista", d: "promedio", c: "c" },
      { n: mejor ? esc(mejor.k) : "—", t: "Mayor cierre", d: mejor ? pctTxt(pct(calc(mejor.f).cer, mejor.f.length)) + " de sus hallazgos cerrados" : "", c: "ok" },
      { n: mil(c.ven), t: "Vencidos por gestionar", d: "abiertos con fecha de terminación vencida", c: c.ven ? "m" : "ok" }
    ]);
    T.caras($("caras5"), an.map(function (x) {
      var k = calc(x.f), v = pct(k.cer, k.tot);
      return { n: x.k, v: x.f.length, tono: "#2F6FA8", d: mil(k.tot) + " · <b>" + Math.round(v) + "% cerrado</b>",
        tip: mil(k.planes) + " planes · " + mil(k.tot) + " hallazgos · " + mil(k.ven) + " vencidos" };
    }));
    T.apiladas($("a5"), an.map(function (x) { return { k: x.k, p: porEtapa(x.f) }; }), PARTES_ETAPA, { pie: function (x, tot) { return mil(tot) + "<small>hallazgos</small>"; } });

    /* hallazgos por mes de auditoría, una serie por año */
    var fm = ctx.base(["anio"]), anios = {};
    fm.forEach(function (d) { if (d.mesAud && d.anioAud) anios[d.anioAud] = 1; });
    var la = Object.keys(anios).sort().slice(-2);
    var tonos = ["#9AB8D8", "#2F6FA8"];
    T.columnas($("col5"), {
      etiquetas: T.MESES, etiquetasLargas: T.MESES_L, leyenda: true, valores: false,
      barras: la.map(function (a, i) {
        return { n: a, c: tonos[(i + (la.length === 1 ? 1 : 0)) % 2], v: T.MESES.map(function (m, j) {
          var n = fm.filter(function (d) { return String(d.anioAud) === a && d.mesAud === j + 1; }).length; return n || null;
        }) };
      })
    });
    $("t5").innerHTML = "<tr><th>Analista</th><th class=\"num\">Planes</th><th class=\"num\">Cumplidos</th><th class=\"num\">Hallazgos</th><th class=\"num\">Cerrados</th>" +
      "<th class=\"num\">Abiertos</th><th class=\"num\">Vencidos</th><th class=\"num\">Cierre</th><th>Último seguimiento</th></tr>" +
      an.map(function (x) {
        var k = calc(x.f), v = pct(k.cer, k.tot);
        var ult = null; x.f.forEach(function (d) { if (d.fUltSeg && (!ult || d.fUltSeg > ult)) ult = d.fUltSeg; });
        return "<tr><td>" + esc(x.k) + '</td><td class="num">' + mil(k.planes) + '</td><td class="num">' + mil(k.planesOk) + '</td><td class="num">' + mil(k.tot) +
          '</td><td class="num">' + mil(k.cer) + '</td><td class="num">' + mil(k.abi) + '</td><td class="num">' + mil(k.ven) +
          '</td><td class="num"><span class="pill ' + (v >= 80 ? "ok" : (v >= 50 ? "al" : "ma")) + '">' + pctTxt(v) + "</span></td><td>" + T.fechaTxt(ult) + "</td></tr>";
      }).join("");
  }

  /* ===================== 6. DETALLE ===================== */
  var pintarTabla = null;
  var PILL = { cerr: "ok", aprob: "gr", curso: "al", evid: "al", acept: "gr" };
  function tab6(f) {
    if (!pintarTabla) pintarTabla = T.tabla({
      th: "th6", tb: "tb6", pie: "pie6", buscador: "buscar6", orden: "fFin", asc: true,
      cols: [
        { k: "oficina", t: "Oficina" }, { k: "anio", t: "Vigencia" }, { k: "deptoTxt", t: "Departamento" }, { k: "tipoOf", t: "Tipo" },
        { k: "hallazgo", t: "Hallazgo", w: true }, { k: "criterio", t: "Criterio" }, { k: "resp", t: "Área responsable" },
        { k: "etapaTxt", t: "Estado", f: function (v, d) { return '<span class="pill ' + (d.vencido ? "ma" : PILL[d.etapa] || "gr") + '">' + esc(v) + (d.vencido ? " · vencido" : "") + "</span>"; } },
        { k: "fFin", t: "Terminación" }, { k: "analista", t: "Analista DEP" }
      ],
      buscar: function (d) { return norm([d.oficina, d.deptoTxt, d.hallazgo, d.accion, d.criterio, d.tipif, d.subtipif, d.resp, d.analista].join(" ")); }
    });
    pintarTabla(f);
  }

  /* ========================= MONTAJE ========================= */
  var CTX = T.montar({
    clave: "mejora", hojas: HOJAS, prototipo: true,
    nombre: "Tablero de planes de mejora",
    nombresPestanas: ["¿Cómo vamos?", "¿Dónde están?", "¿Qué se encontró?", "¿Quién debe actuar?", "¿Quién hace seguimiento?", "Uno por uno"],
    tonos: [{ c: "#6B8E23", t: "#F4F7EC" }, { c: "#2E8B8B", t: "#EDF7F7" }, { c: "#C77D2E", t: "#FCF4EA" }, { c: "#8E5BA6", t: "#F7F1FA" },
            { c: "#2F6FA8", t: "#EFF5FB" }, { c: "#B04A6E", t: "#FBF0F4" }],
    mapear: mapear,
    filtros: [
      { campo: "anio", todos: "Todas las vigencias", orden: function (a, b) { return b.localeCompare(a); } },
      { campo: "regional", todos: "Todas las regionales" },
      { campo: "deptoTxt", todos: "Todos los departamentos" },
      { campo: "tipoOf", todos: "Todos los tipos" },
      { campo: "etapaTxt", todos: "Todos los estados", orden: function (a, b) {
          var o = ETAPAS.map(function (e) { return e.l; }); return o.indexOf(a) - o.indexOf(b); } },
      { campo: "analista", todos: "Todo el equipo" }
    ],
    pintar: { 1: tab1, 2: tab2, 3: tab3, 4: tab4, 5: tab5, 6: tab6 },
    alcance: function (f, total, hay, F) {
      var pl = {}; f.forEach(function (d) { pl[d.plan] = 1; });
      return "Viendo " + mil(f.length) + " de " + mil(total) + " hallazgos · " + mil(Object.keys(pl).length) + " planes" + (F.anio ? " · vigencia " + F.anio : "");
    },
    exportar: {
      archivo: "planes-de-mejora-dep.csv",
      cols: [{ k: "id", t: "ID" }, { k: "anio", t: "Vigencia" }, { k: "fAud", t: "Fecha de auditoría" }, { k: "regional", t: "Regional" },
             { k: "deptoTxt", t: "Departamento" }, { k: "oficina", t: "Oficina" }, { k: "tipoOf", t: "Tipo de oficina" },
             { k: "hallazgo", t: "Hallazgo" }, { k: "accion", t: "Acción de mejora" }, { k: "criterio", t: "Criterio" },
             { k: "tipif", t: "Tipificación" }, { k: "subtipif", t: "Subtipificación" }, { k: "resp", t: "Área responsable" },
             { k: "etapaTxt", t: "Estado" }, { k: "fFin", t: "Fecha de terminación" }, { k: "analista", t: "Analista DEP" }]
    }
  });
  /* para la presentación (tablero-mejora-ppt.js) */
  window.PM_DEP = { ctx: CTX, calc: calc, planes: planes, porEtapa: porEtapa, grupos: grupos, partesEstado: partesEstado, ETAPAS: ETAPAS };
})();
