/* ============================================================
   TABLERO DE REQUERIMIENTOS
   Dirección de Experiencia Presencial · Nueva EPS

   Lee la hoja "Requerimientos 2026" (y, si está, la del año
   anterior para comparar) y calcula los indicadores igual que
   el tablero en Excel:

   Oportunidad DEP   = INDICADOR DEP "OPORTUNO" / total
   Oportunidad NEPS  = INDICADOR NEPS "OPORTUNO" / total
   Calidad           = cerrados con calidad "Satisfactorio" / cerrados
   Reiteración       = REITERADO "SI" / total (menos es mejor). Reiterado: mismo
                       municipio y misma subtipificación ya recibidos antes
   Trazabilidad      = LLEGADA DEP (vigente o vencido) y respuesta de la Dirección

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
  /* hojas que usa el tablero: cómo suelen llamarse y con qué columnas se reconocen */
  var HOJAS = [
    { id: "actual", etiqueta: "Requerimientos del año en curso", requerida: true,
      nombres: ["Tabla requerimientos 2026", "Requerimientos 2026"],
      columnas: ["CERRADO/PENDIENTE", "INDICADOR DEP", "FECHA INGRESO DEP", "ENTE"] },
    { id: "historico", etiqueta: "Requerimientos de años anteriores", requerida: false,
      nombres: ["Tabla requerimientos 2024-2025", "Requerimientos 2025"],
      columnas: ["ID DEP", "CERRADO/PENDIENTE", "FECHA INGRESO CGS"] }
  ];

  var COLS = {
    codigo:    ["Código", "CODIGO", "ID DEP"],
    anio:      ["AÑO"],
    fIngreso:  ["FECHA INGRESO DEP", "FECHA INGRESO CGS"],
    fDoc:      ["FECHA DOCUMENTO"],
    mes:       ["Mes", "Mes2"],
    criterio:  ["CRITERIO"],
    tipif:     ["TIPIFICACIÓN", "TIPIFICACION"],
    subtipif:  ["SUBTIPIFICACIÓN", "SUBTIPIFICACION"],
    asunto:    ["ASUNTO"],
    ente:      ["ENTE"],
    tipoSol:   ["TIPO DE SOLICITUD"],
    regional:  ["REGIONAL"],
    depto:     ["DEPARTAMENTO"],
    muni:      ["MUNICIPIO"],
    modelo:    ["MODELO"],
    area:      ["QUIEN SOLICITA2", "QUIEN SOLICITA 2"],
    fPromDep:  ["FECHA PROMESA RESPUESTA DEP"],
    fRespDep:  ["FECHA RESPUESTA DEP"],
    fPromNeps: ["FECHA PROMESA RESPUESTA NEPS"],
    fCierre:   ["FECHA CIERRE SOLICITUD ENTE"],
    estado:    ["CERRADO/PENDIENTE"],
    indDep:    ["INDICADOR DEP"],
    llegada:   ["LLEGADA DEP"],
    diasVenLl: ["DIAS VENC LLEGADA"],
    diasVenDep:["DIAS VENC DEP"],
    claveReit: ["CLAVE REIT"],
    reit:      ["REITERADO"],
    diasDep:   ["CANTIDAD DIAS RESPUESTA DEP"],
    indNeps:   ["INDICADOR NEPS"],
    diasNeps:  ["CANTIDAD DIAS RESPUESTA NEPS"],
    calidad:   ["Calidad en la Resp.", "CALIDAD EN LA RESPUESTA"],
    analista:  ["ANALISTA ENCARGADO"],
    semana:    ["No Semana", "NO SEMANA"],
    obs:       ["OBSERVACIONES"]
  };

  /* metas y semáforo (en %): rojo si es menor que "a", amarillo hasta "b", verde por encima */
  var INDICADORES = [
    { k: "opDep",  t: "Oportunidad de respuesta DEP",   r: { a: 95, b: 97 }, meta: "95%", ico: "reloj",
      sub: function (x) { return mil(x.n) + " de " + mil(x.d) + " respondidos a tiempo por la Dirección"; } },
    { k: "opNeps", t: "Oportunidad de respuesta Nueva EPS", r: { a: 95, b: 97 }, meta: "95%", ico: "bandera",
      sub: function (x) { return mil(x.n) + " de " + mil(x.d) + " cerrados a tiempo ante el ente"; } },
    { k: "cal",    t: "Calidad de la respuesta",        r: { a: 98, b: 99 }, meta: "98%", ico: "estrella",
      sub: function (x) { return mil(x.n) + " de " + mil(x.d) + " cerrados con respuesta satisfactoria"; } },
    { k: "reit",   t: "Reiteración (menos es mejor)", r: { a: 10, b: 5, inv: true }, meta: "máx. 10%", ico: "flecha",
      sub: function (x) { return mil(x.n) + " de " + mil(x.d) + " repiten municipio y tema ya recibidos"; } }
  ];

  var C_OK = "#2E8B8B", C_NO = "#E07A3F", C_PEN = "#B9C4D4";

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

  function mapear(tablas) {
    var filas = tablas.actual || [];
    if (!filas.length) throw new Error("La hoja de requerimientos está vacía.");
    var out = leerHoja(filas);
    /* la hoja de años anteriores trae menos columnas: lo que no tiene queda "sin datos" */
    var h = tablas.historico;
    if (h && h.length) {
      var ya = {}; out.forEach(function (o) { ya[o.anio] = 1; });
      out = out.concat(leerHoja(h).filter(function (o) { return !ya[o.anio]; }));
    }
    ANTERIOR = {};
    out.forEach(function (o) {
      if (!o.mesN) return;
      ANTERIOR[o.anio] = ANTERIOR[o.anio] || {};
      ANTERIOR[o.anio][o.mesN] = (ANTERIOR[o.anio][o.mesN] || 0) + 1;
    });
    return out;
  }

  function leerHoja(filas) {
    var mapa = indice(filas);
    var hoy = T.hoy();
    var conInd = !!mapa.indDep, conNeps = !!mapa.indNeps, conCal = !!mapa.calidad, conReit = !!mapa.reit, conLleg = !!mapa.llegada;
    return filas.map(function (f) {
      var o = {};
      Object.keys(mapa).forEach(function (c) { o[c] = f[mapa[c]]; });
      ["fIngreso", "fDoc", "fPromDep", "fRespDep", "fPromNeps", "fCierre"].forEach(function (c) { o[c] = T.fecha(o[c]); });
      o.codigo = T.limpio(o.codigo);
      var anio = parseInt(o.anio, 10) || (o.fIngreso ? o.fIngreso.getFullYear() : 0);
      o.anio = anio ? String(anio) : "";
      var mes = parseInt(o.mes, 10) || (o.fIngreso ? o.fIngreso.getMonth() + 1 : 0);
      o.mes = mes ? String(mes) : "";
      o.mesN = mes;
      o.estado = norm(o.estado);
      o.conInd = conInd; o.conNeps = conNeps; o.conCal = conCal; o.conReit = conReit; o.conLleg = conLleg;
      o.cerrado = o.estado === "CERRADO";
      o.indDep = norm(o.indDep); o.indNeps = norm(o.indNeps);
      o.opDep = o.indDep === "OPORTUNO"; o.inopDep = o.indDep === "INOPORTUNO";
      o.opNeps = o.indNeps === "OPORTUNO";
      o.reiterado = norm(o.reit) === "SI";
      o.llegada = norm(o.llegada);
      o.claveReit = T.limpio(o.claveReit);
      ["diasVenLl", "diasVenDep"].forEach(function (c) { o[c] = o[c] === "" || o[c] == null ? null : T.num(o[c]); });
      o.satisf = norm(o.calidad) === "SATISFACTORIO";
      o.diasDep = o.diasDep === "" || o.diasDep == null ? null : T.num(o.diasDep);
      o.diasNeps = o.diasNeps === "" || o.diasNeps == null ? null : T.num(o.diasNeps);
      o.semana = T.limpio(o.semana);
      o.regional = titulo(String(o.regional || "").replace(/^\s*regional\s+/i, "")) || "Sin regional";
      o.deptoTxt = T.depBonito(o.depto);
      o.depMapa = T.depMapa(o.depto);
      o.muni = titulo(o.muni);
      o.analista = titulo(o.analista) || "Sin analista";
      o.ente = titulo(o.ente) || "Sin dato";
      o.tipoSol = titulo(o.tipoSol) || "Sin dato";
      o.criterio = T.sinMarca(o.criterio) || "Sin dato";
      o.tipif = T.sinMarca(o.tipif) || "Sin dato";
      o.subtipif = T.sinMarca(o.subtipif) || "Sin dato";
      o.modelo = T.limpio(o.modelo).toUpperCase() || "Sin dato";
      o.area = T.sinMarca(o.area);
      o.asunto = T.sinMarca(o.asunto); o.obs = T.sinMarca(o.obs);
      o.abiertoDias = !o.cerrado && o.fIngreso ? T.dias(o.fIngreso, hoy) : null;
      /* vencido: abierto y con INDICADOR DEP inoportuno, igual que en el Excel */
      o.vencido = !o.cerrado && (conInd ? o.inopDep : !!(o.fPromDep && o.fPromDep < hoy));
      o.estadoTxt = o.cerrado ? "Cerrado" : (o.estado ? titulo(o.estado) : "Sin estado");
      o.llegTxt = o.llegada === "VIGENTE" ? "A tiempo" : o.llegada === "VENCIDO" ? "Vencido" : "—";
      o.reitTxt = o.reiterado ? "Sí" : norm(o.reit) === "NO" ? "No" : "—";
      o.indTxt = o.opDep ? "A tiempo" : (o.inopDep ? "Fuera de tiempo" : "—");
      return o;
    }).filter(function (o) { return o.anio && (o.estado || o.indDep); });   /* fuera las filas de plantilla vacías */
  }
  var ANTERIOR = {};

  /* ========================= CÁLCULOS ========================= */
  /* cada indicador se calcula solo con los registros que traen su columna:
     los años sin ese dato no cuentan (salen "sin datos") */
  function calc(f) {
    var tot = f.length, cer = 0, op = 0, opN = 0, sat = 0, tReit = 0, reit = 0, dias = 0, nd = 0, ven = 0;
    var tInd = 0, tNeps = 0, cCal = 0;
    f.forEach(function (d) {
      if (d.cerrado) { cer++; if (d.conCal) { cCal++; if (d.satisf) sat++; } }
      if (d.conInd) { tInd++; if (d.opDep) op++; }
      if (d.conNeps) { tNeps++; if (d.opNeps) opN++; }
      if (d.conReit) { tReit++; if (d.reiterado) reit++; }
      if (d.diasDep != null) { dias += d.diasDep; nd++; }
      if (d.vencido) ven++;
    });
    return {
      tot: tot, cer: cer, pen: tot - cer, ven: ven, diasProm: nd ? dias / nd : 0,
      opDep: { v: pct(op, tInd), n: op, d: tInd },
      opNeps: { v: pct(opN, tNeps), n: opN, d: tNeps },
      cal: { v: pct(sat, cCal), n: sat, d: cCal },
      reit: { v: pct(reit, tReit), n: reit, d: tReit }
    };
  }
  /* trazabilidad: cómo llegó cada requerimiento a la Dirección y cómo se respondió */
  function traza(f) {
    var g = f.filter(function (d) { return d.conLleg; });
    function rama(cual) {
      var l = g.filter(function (d) { return d.llegada === cual; }), r = { tot: l.length, ok: 0, no: 0, pen: 0 };
      l.forEach(function (d) {
        if (d.cerrado) { if (d.opDep) r.ok++; else if (d.inopDep) r.no++; }
        else if (d.estado === "PENDIENTE") r.pen++;
      });
      r.sd = r.tot - r.ok - r.no - r.pen;
      return r;
    }
    var vig = rama("VIGENTE"), ven = rama("VENCIDO");
    return { tot: g.length, vig: vig, ven: ven, sin: g.length - vig.tot - ven.tot,
      neps: { ok: g.filter(function (d) { return d.indNeps === "OPORTUNO"; }).length, no: g.filter(function (d) { return d.indNeps === "INOPORTUNO"; }).length } };
  }
  /* casos más reiterados: mismo municipio y subtipificación, veces en la selección */
  function reiterados(f) {
    return T.agrupar(f.filter(function (d) { return d.claveReit; }), "claveReit").filter(function (x) { return x.v > 1; })
      .map(function (x) { var p = x.k.split(" · "); return { k: titulo(p[0]) + (p[1] ? " · " + T.sinMarca(p.slice(1).join(" · ")) : ""), v: x.v }; });
  }
  function semColor(v, r) { return T.semaforo(v, r).c; }
  function mesesDe(f) {
    var m = {}; f.forEach(function (d) { if (d.mesN) m[d.mesN] = 1; });
    var l = Object.keys(m).map(Number).sort(function (a, b) { return a - b; });
    if (!l.length) return [];
    var out = []; for (var i = l[0]; i <= l[l.length - 1]; i++) out.push(i);
    return out;
  }
  function porAnalista(f) {
    var m = {};
    f.forEach(function (d) { (m[d.analista] = m[d.analista] || []).push(d); });
    return Object.keys(m).map(function (k) { return { k: k, f: m[k], c: calc(m[k]) }; })
      .sort(function (a, b) { return b.f.length - a.f.length; });
  }
  function apiladoOportuno(lista) {
    return lista.map(function (x) {
      var p = { ok: 0, no: 0, sd: 0 };
      x.f.forEach(function (d) { if (d.opDep) p.ok++; else if (d.inopDep) p.no++; else p.sd++; });
      return { k: x.k, p: p };
    });
  }
  var PARTES_OP = [{ k: "ok", l: "A tiempo", c: C_OK }, { k: "no", l: "Fuera de tiempo", c: C_NO }, { k: "sd", l: "Sin indicador", c: C_PEN }];
  function grupos(f, campo) {
    var m = {};
    f.forEach(function (d) { var k = d[campo] || "Sin dato"; (m[k] = m[k] || []).push(d); });
    return Object.keys(m).map(function (k) { return { k: k, f: m[k] }; }).sort(function (a, b) { return b.f.length - a.f.length; });
  }
  function pieOp(f, tot) { return mil(tot) + "<small>" + Math.round(pct(f.p.ok, tot)) + "% a tiempo</small>"; }

  /* ===================== 1. ¿CÓMO VAMOS? ===================== */
  var IND_SEL = "opDep";
  function tab1(f, ctx) {
    var c = calc(f);
    T.kpis($("k1"), [
      { n: mil(c.tot), t: "Requerimientos recibidos", d: "en la selección actual", ico: "sobre" },
      { n: mil(c.cer), t: "Cerrados", d: Math.round(pct(c.cer, c.tot)) + "% del total", c: "c", ico: "check" },
      { n: mil(c.pen), t: "Siguen abiertos", d: c.ven ? "<b>" + mil(c.ven) + "</b> ya pasaron la fecha prometida" : "ninguno vencido", c: c.pen ? "b" : "c", ico: "alerta" },
      { n: c.diasProm ? c.diasProm.toFixed(1).replace(".", ",") : "—", t: "Días para responder", d: c.diasProm ? "promedio de la Dirección" : "sin datos para esta selección", c: "d", ico: "reloj" }
    ]);
    T.semaforos($("s1"), INDICADORES.map(function (ind) {
      var x = c[ind.k];
      return { t: ind.t, v: x.v, r: ind.r, meta: ind.meta, sub: x.d ? ind.sub(x) : "El archivo no trae este dato para la selección.", ico: ind.ico, sinDato: !x.d };
    }));

    pintarTraza(traza(f));

    /* gráfica mes a mes del indicador elegido, sin filtro de mes ni semana */
    $("c1").innerHTML = INDICADORES.map(function (ind) {
      return '<button class="chip' + (ind.k === IND_SEL ? " on" : "") + '" data-k="' + ind.k + '">' + esc(ind.t.replace(" de respuesta", "").replace(" (menos es mejor)", "")) + "</button>";
    }).join("");
    Array.prototype.forEach.call($("c1").querySelectorAll(".chip"), function (b) {
      b.onclick = function () { IND_SEL = b.getAttribute("data-k"); tab1(ctx.base(), ctx); };
    });
    var fm = ctx.base(["mes", "semana"]), meses = mesesDe(fm), ind = INDICADORES.filter(function (x) { return x.k === IND_SEL; })[0];
    var vals = meses.map(function (m) {
      var g = fm.filter(function (d) { return d.mesN === m; });
      var x = calc(g)[IND_SEL];
      return x.d ? x.v : null;
    });
    T.columnas($("col1"), {
      etiquetas: meses.map(function (m) { return T.MESES[m - 1]; }),
      etiquetasLargas: meses.map(function (m) { return T.MESES_L[m - 1]; }),
      barras: [{ n: ind.t, v: vals, c: function (v) { return semColor(v, ind.r); } }],
      meta: { v: ind.r.a, t: ind.r.inv ? "Tope 10%" : "Meta " + ind.meta }, pct: true
    });

    /* año frente al último mes con datos, como en el tablero de Excel */
    var ult = meses[meses.length - 1], cA = calc(fm), cM = calc(fm.filter(function (d) { return d.mesN === ult; }));
    $("t1").innerHTML = ult ? "<tr><th>Indicador</th><th class=\"num\">" + esc(ctx.filtro.anio || "Todos los años") + "</th><th class=\"num\">" + T.MESES_L[ult - 1] + "</th><th class=\"num\">Meta</th></tr>" +
      INDICADORES.map(function (x) { return "<tr><td>" + esc(x.t) + '</td><td class="num">' + celInd(cA[x.k], x.r) + '</td><td class="num">' + celInd(cM[x.k], x.r) + '</td><td class="num">' + esc(x.meta) + "</td></tr>"; }).join("") : "";

    /* abiertos */
    var ab = f.filter(function (d) { return !d.cerrado; }).sort(function (a, b) { return (b.abiertoDias || 0) - (a.abiertoDias || 0); });
    $("ab1").innerHTML = ab.length ? ab.slice(0, 12).map(function (d) {
      return '<div class="ab' + (d.vencido ? " rojo" : "") + '"><div class="ab-h"><span class="ab-c">' + esc(d.codigo || "Sin código") + "</span>" +
        '<span class="ab-d">' + (d.abiertoDias != null ? mil(d.abiertoDias) + " días abierto" : "") + "</span></div>" +
        '<div class="ab-m">' + esc(d.muni || d.deptoTxt) + " · " + esc(d.ente) + "</div>" +
        '<div class="ab-t" title="' + esc(d.asunto) + '">' + esc(d.asunto || d.tipif) + "</div>" +
        '<div class="ab-p">' + esc(d.analista) + (d.fPromDep ? " · prometido para el " + T.fechaTxt(d.fPromDep) : "") + "</div></div>";
    }).join("") : '<p class="sub">No hay requerimientos abiertos en esta selección.</p>';
    $("ab1-mas").textContent = ab.length > 12 ? "Y " + mil(ab.length - 12) + " más. Véalos todos en la pestaña «Uno por uno»." : "";
  }

  function celInd(o, r) { return o.d ? '<span class="pill ' + T.semaforo(o.v, r).k + '">' + pctTxt(o.v) + "</span>" : "—"; }

  function pintarTraza(z) {
    if (!z.tot) { $("tz1").innerHTML = '<p class="sub">El archivo no trae este dato para la selección.</p>'; $("tz1-n").innerHTML = ""; return; }
    function q(n, d) { return Math.round(pct(n, d)) + "%"; }
    function fila(c, t, n, d) { return '<div class="tz-l" style="--cc:' + c + '"><span>' + t + "</span><b>" + mil(n) + "<small>" + q(n, d) + "</small></b></div>"; }
    function rama(t, r, c) {
      return '<div class="tz-r"><div class="tz-c" style="--cc:' + c + '"><small>' + t + "</small><b>" + mil(r.tot) + "</b><i>" + q(r.tot, z.tot) + ' de los trasladados</i></div><span class="tz-f"></span>' +
        '<div class="tz-g">' + fila(C_OK, "Respondidos a tiempo", r.ok, r.tot) + fila("#C0392B", "Respondidos fuera de plazo", r.no, r.tot) + fila("#7E8CA0", "Continúan pendientes", r.pen, r.tot) +
        (r.sd ? fila("#B9C4D4", "Sin estado registrado", r.sd, r.tot) : "") + "</div></div>";
    }
    $("tz1").innerHTML = '<div class="tz"><div class="tz-c tz-i" style="--cc:#1B3A5C"><small>Trasladados a la Dirección</small><b>' + mil(z.tot) + "</b><i>respuesta final al ente</i>" +
      fila(C_OK, "Dentro del plazo", z.neps.ok, z.tot) + fila("#C0392B", "Fuera del plazo", z.neps.no, z.tot) + '</div><span class="tz-f"></span><div class="tz-rr">' +
      rama("Llegaron a tiempo", z.vig, "#2E8B8B") + rama("Llegaron ya vencidos", z.ven, "#E07A3F") + "</div></div>";
    $("tz1-n").innerHTML = "<b>¿Dónde se pierde la oportunidad?</b> " + mil(z.ven.tot) + " (" + q(z.ven.tot, z.tot) + ") ya venían vencidos al llegar a la Dirección. " +
      mil(z.vig.no + z.ven.no) + " (" + q(z.vig.no + z.ven.no, z.tot) + ") se respondieron fuera de plazo durante su gestión; " + mil(z.vig.no) + " de ellos habían llegado a tiempo." +
      (z.sin ? " Sin fecha válida para clasificar la llegada: " + mil(z.sin) + "." : "");
  }

  /* ===================== 2. ¿CUÁNTO LLEGA? ===================== */
  function tab2(f, ctx) {
    var c = calc(f);
    var fm = ctx.base(["mes", "semana"]), meses = mesesDe(fm);
    var anio = +(ctx.filtro.anio || (fm[0] && fm[0].anio) || 0);
    var porMes = meses.map(function (m) { return fm.filter(function (d) { return d.mesN === m; }).length; });
    var conFiltro = ctx.filtro.regional || ctx.filtro.analista || ctx.filtro.ente;
    var ant = ANTERIOR[anio - 1];
    var antMes = ant && !conFiltro ? meses.map(function (m) { return ant[m] || 0; }) : null;
    var prom = porMes.length ? porMes.reduce(function (s, v) { return s + v; }, 0) / porMes.length : 0;
    var iMax = porMes.indexOf(Math.max.apply(null, porMes.concat([0])));
    var totAnt = antMes ? antMes.reduce(function (s, v) { return s + v; }, 0) : 0, totAct = porMes.reduce(function (s, v) { return s + v; }, 0);
    var varia = totAnt ? (totAct - totAnt) / totAnt * 100 : null;

    T.kpis($("k2"), [
      { n: mil(c.tot), t: "Recibidos", d: "en la selección actual", ico: "sobre" },
      { n: mil(prom), t: "Promedio por mes", d: meses.length ? "de " + T.MESES_L[meses[0] - 1].toLowerCase() + " a " + T.MESES_L[meses[meses.length - 1] - 1].toLowerCase() : "", c: "c" },
      { n: iMax >= 0 && meses.length ? T.MESES_L[meses[iMax] - 1] : "—", t: "El mes con más", d: iMax >= 0 && meses.length ? mil(porMes[iMax]) + " requerimientos" : "", c: "d" },
      { n: varia == null ? "—" : (varia > 0 ? "+" : "") + Math.round(varia) + "<small>%</small>", t: "Frente al año anterior",
        d: varia == null ? (conFiltro ? "solo se compara sin filtros de regional, analista o ente" : "no hay datos del año anterior") : "mismos meses de " + (anio - 1) + ": " + mil(totAnt), c: varia > 0 ? "b" : "c" }
    ]);
    $("col2-t").textContent = antMes
      ? "Barras: " + anio + ". Puntos: mismo mes de " + (anio - 1) + ". Pase el cursor para ver el número exacto."
      : "Cantidad recibida en cada mes." + (conFiltro ? " La comparación con el año anterior solo aparece sin filtros de regional, analista o ente." : "");
    T.columnas($("col2"), {
      etiquetas: meses.map(function (m) { return T.MESES[m - 1]; }),
      etiquetasLargas: meses.map(function (m) { return T.MESES_L[m - 1]; }),
      barras: [{ n: String(anio || "Año actual"), v: porMes, c: "#3B4C9E" }],
      linea: antMes ? { n: String(anio - 1), v: antMes, c: "#F5A623" } : null,
      meta: prom ? { v: prom, t: "Promedio " + mil(prom) } : null, leyenda: true
    });

    var okC = f.filter(function (d) { return d.cerrado && d.conInd && d.opDep; }).length, noC = f.filter(function (d) { return d.cerrado && d.conInd && !d.opDep; }).length;
    var sdC = f.filter(function (d) { return d.cerrado && !d.conInd; }).length;
    T.dona($("d2"), [
      { l: "Cerrados a tiempo", v: okC, c: C_OK },
      { l: "Cerrados fuera de tiempo", v: noC, c: C_NO },
      { l: "Cerrados (sin dato de oportunidad)", v: sdC, c: "#7E8CA0" },
      { l: "Siguen abiertos", v: c.pen, c: C_PEN }
    ], "recibidos");

    var rangos = [{ k: "El mismo día", a: 0, b: 0 }, { k: "1 a 2 días", a: 1, b: 2 }, { k: "3 a 5 días", a: 3, b: 5 },
                  { k: "6 a 10 días", a: 6, b: 10 }, { k: "11 a 15 días", a: 11, b: 15 }, { k: "Más de 15 días", a: 16, b: 1e9 }];
    if (!f.some(function (d) { return d.diasDep != null; })) $("b2a").innerHTML = '<p class="sub">Sin datos para esta selección.</p>';
    else T.barras($("b2a"), rangos.map(function (r) {
      return { k: r.k, v: f.filter(function (d) { return d.diasDep != null && d.diasDep >= r.a && d.diasDep <= r.b; }).length };
    }), function (d, i) { return ["#2E8B8B", "#2E8B8B", "#5F9EA0", "#E0A030", "#E07A3F", "#C0392B"][i]; });
    var sem = T.agrupar(f.filter(function (d) { return d.semana; }), "semana").sort(function (a, b) { return a.k.localeCompare(b.k, "es", { numeric: true }); });
    T.barras($("b2b"), sem, "#3B4C9E");
  }

  /* ===================== 3. ¿DE DÓNDE LLEGAN? ===================== */
  function tab3(f, ctx) {
    var deps = {}, op = {}, regs = grupos(f, "regional");
    var fMapa = ctx.base(["regional"]);     /* el mapa no se filtra por regional: se ve todo el país */
    var selDep = []; if (ctx.filtro.regional) fMapa.forEach(function (d) { if (d.regional === ctx.filtro.regional && d.depMapa && selDep.indexOf(d.depMapa) < 0) selDep.push(d.depMapa); });
    fMapa.forEach(function (d) { if (d.depMapa) { deps[d.depMapa] = (deps[d.depMapa] || 0) + 1; if (d.opDep) op[d.depMapa] = (op[d.depMapa] || 0) + 1; } });
    var munis = {}; f.forEach(function (d) { if (d.muni) munis[d.muni] = 1; });
    var top = regs[0];
    T.kpis($("k3"), [
      { n: mil(Object.keys(deps).length), t: "Departamentos", d: "de donde llegó al menos uno", ico: "bandera" },
      { n: mil(Object.keys(munis).length), t: "Municipios", d: "con requerimientos", c: "c" },
      { n: top ? esc(top.k) : "—", t: "Regional con más", d: top ? mil(top.f.length) + " requerimientos (" + Math.round(pct(top.f.length, f.length)) + "%)" : "", c: "d" }
    ]);
    T.mapa($("m3"), deps, {
      sel: selDep,
      escala: ["#EEF4E4", "#D3E3B9", "#B0CC85", "#8DB357", "#6B8E23", "#45601A"],
      etiqueta: function (v, d) { return v ? mil(v) + " requerimientos<br>" + Math.round(pct(op[d] || 0, v)) + "% respondido a tiempo" : "sin requerimientos"; },
      alClic: function (dm) {
        var r = null; ctx.datos().forEach(function (d) { if (d.depMapa === dm) r = d.regional; });
        if (r) ctx.ponerFiltro("regional", r);
      }
    });
    T.apiladas($("a3"), apiladoOportuno(regs), PARTES_OP, { pie: pieOp });
    T.puntos($("l3"), regs.filter(function (g) { return calc(g.f).opDep.d; }).map(function (g) {
      var v = calc(g.f).opDep.v;
      return { k: g.k, v: v, c: semColor(v, INDICADORES[0].r), tip: pctTxt(v) + " a tiempo de " + mil(g.f.length) };
    }).sort(function (a, b) { return b.v - a.v; }), "#6B8E23", function (v) { return Math.round(v) + "%"; }, { max: 100, meta: 95 });
    var mm = T.agrupar(f.filter(function (d) { return d.muni; }), function (d) { return d.muni + "|" + d.deptoTxt; }).slice(0, 8);
    $("br3").innerHTML = mm.length ? mm.map(function (x) {
      var p = x.k.split("|");
      return '<div class="br"><div class="m">' + esc(p[0]) + '</div><div class="d">' + esc(p[1]) + '</div><div class="n">' + mil(x.v) + "<small>requerimientos</small></div></div>";
    }).join("") : '<p class="sub">Sin datos para esta selección.</p>';
  }

  /* ===================== 4. ¿QUIÉN LOS PIDE? ===================== */
  function tab4(f) {
    var entes = grupos(f, "ente");
    var conTipo = f.filter(function (d) { return d.tipoSol !== "Sin dato"; }).length;
    var ctrl = f.filter(function (d) { return /CONTROL/.test(norm(d.tipoSol)); }).length;
    var mejor = entes.filter(function (g) { return g.f.length >= 5 && calc(g.f).opDep.d; }).map(function (g) { return { k: g.k, v: calc(g.f).opDep.v }; }).sort(function (a, b) { return a.v - b.v; });
    T.kpis($("k4"), [
      { n: mil(entes.length), t: "Entidades distintas", d: "que nos escribieron", ico: "obra" },
      { n: entes[0] ? esc(entes[0].k) : "—", t: "La que más escribe", d: entes[0] ? mil(entes[0].f.length) + " requerimientos (" + Math.round(pct(entes[0].f.length, f.length)) + "%)" : "", c: "c" },
      { n: conTipo ? mil(ctrl) : "—", t: "De entes de control", d: conTipo ? Math.round(pct(ctrl, f.length)) + "% del total" : "sin datos para esta selección", c: "d" },
      { n: mejor[0] ? esc(mejor[0].k) : "—", t: "Donde más cuesta cumplir", d: mejor[0] ? Math.round(mejor[0].v) + "% a tiempo (entes con 5 o más)" : "", c: "b" }
    ]);
    T.apiladas($("a4"), apiladoOportuno(entes), PARTES_OP, { pie: pieOp });
    T.dona($("d4"), T.agrupar(f, "tipoSol").map(function (x, i) { return { l: x.k, v: x.v, c: T.PALETA[(i + 4) % T.PALETA.length] }; }), "requerimientos");
    T.barras($("b4"), T.agrupar(f, function (d) { return d.area || "Sin dato"; }).slice(0, 10), "#8E5BA6");
  }

  /* ===================== 5. ¿QUÉ PIDEN? ===================== */
  function tab5(f) {
    var crit = T.agrupar(f, "criterio"), tip = T.agrupar(f, "tipif"), sub = T.agrupar(f, "subtipif");
    var barreras = f.filter(function (d) { return /BARRERA/.test(norm(d.subtipif)); }).length;
    T.kpis($("k5"), [
      { n: crit[0] ? esc(crit[0].k) : "—", t: "Criterio principal", d: crit[0] ? Math.round(pct(crit[0].v, f.length)) + "% de los requerimientos" : "", ico: "lupa" },
      { n: tip[0] ? esc(tip[0].k) : "—", t: "Tipificación más frecuente", d: tip[0] ? mil(tip[0].v) + " requerimientos" : "", c: "c" },
      { n: sub[0] ? esc(sub[0].k) : "—", t: "El detalle que más se repite", d: sub[0] ? mil(sub[0].v) + " requerimientos" : "", c: "d" },
      { n: sub.filter(function (x) { return x.k !== "Sin dato"; }).length ? mil(barreras) : "—", t: "Por barreras de acceso", d: sub.filter(function (x) { return x.k !== "Sin dato"; }).length ? Math.round(pct(barreras, f.length)) + "% del total" : "sin datos para esta selección", c: "b" }
    ]);
    T.dona($("d5"), crit.map(function (x, i) { return { l: x.k, v: x.v, c: T.PALETA[i % T.PALETA.length] }; }), "requerimientos");
    T.barras($("b5"), tip.slice(0, 12), "#C77D2E");
    T.puntos($("l5"), sub.slice(0, 12), "#C77D2E");
    var rep = reiterados(f);
    if (rep.length) T.barras($("b5r"), rep.slice(0, 12), "#C0392B", function (v) { return mil(v) + " veces"; });
    else $("b5r").innerHTML = '<p class="sub">' + (f.some(function (d) { return d.conReit; }) ? "No hay casos repetidos en la selección." : "El archivo no trae este dato para la selección.") + "</p>";
    var critTop = crit.slice(0, 5).map(function (x) { return x.k; });
    var partes = critTop.map(function (k, i) { return { k: k, l: k, c: T.PALETA[i % T.PALETA.length] }; });
    if (crit.length > 5) partes.push({ k: "_otro", l: "Otros", c: "#B9C4D4" });
    T.apiladas($("a5"), grupos(f, "modelo").map(function (g) {
      var p = {}; g.f.forEach(function (d) { var k = critTop.indexOf(d.criterio) >= 0 ? d.criterio : "_otro"; p[k] = (p[k] || 0) + 1; });
      return { k: g.k, p: p };
    }), partes);
  }

  /* ===================== 6. EL EQUIPO ===================== */
  function tab6(f) {
    var an = porAnalista(f).filter(function (x) { return x.k !== "Sin analista"; });
    var c = calc(f);
    var mejor = an.filter(function (x) { return x.c.opDep.d; }).sort(function (a, b) { return b.c.opDep.v - a.c.opDep.v; })[0];
    T.kpis($("k6"), [
      { n: mil(an.length), t: "Analistas", d: "con requerimientos en la selección", ico: "gente" },
      { n: an.length ? mil(c.tot / an.length) : "0", t: "Requerimientos por analista", d: "promedio", c: "c" },
      { n: mejor ? esc(mejor.k) : "—", t: "Mejor oportunidad", d: mejor ? pctTxt(mejor.c.opDep.v) + " a tiempo" : "", c: "ok" },
      { n: mil(c.pen), t: "Abiertos del equipo", d: c.ven ? mil(c.ven) + " ya vencidos" : "ninguno vencido", c: c.pen ? "b" : "c" }
    ]);
    T.caras($("caras6"), an.map(function (x) {
      var v = x.c.opDep.v;
      return { n: x.k, v: x.f.length, tono: "#2F6FA8", d: mil(x.f.length) + " · <b style=\"color:" + semColor(v, INDICADORES[0].r) + "\">" + Math.round(v) + "% a tiempo</b>",
        tip: mil(x.f.length) + " requerimientos · " + pctTxt(v) + " a tiempo · " + mil(x.c.pen) + " abiertos" };
    }));
    T.apiladas($("a6"), apiladoOportuno(an), PARTES_OP, { pie: pieOp });
    var sems = {}; f.forEach(function (d) { if (d.semana) sems[d.semana] = 1; });
    var ls = Object.keys(sems).sort(function (a, b) { return a.localeCompare(b, "es", { numeric: true }); });
    var tonos = ["#BFD6EA", "#8AB6DA", "#5A95C6", "#2F6FA8", "#1F4E7A", "#163A5C"];
    T.apiladas($("a6b"), an.map(function (x) {
      var p = {}; x.f.forEach(function (d) { if (d.semana) p[d.semana] = (p[d.semana] || 0) + 1; });
      return { k: x.k, p: p };
    }), ls.map(function (s, i) { return { k: s, l: s, c: tonos[i % tonos.length] }; }));
    $("t6").innerHTML = "<tr><th>Analista</th><th class=\"num\">Recibidos</th><th class=\"num\">Cerrados</th><th class=\"num\">Abiertos</th>" +
      "<th class=\"num\">Vencidos</th><th class=\"num\">Oportunidad DEP</th><th class=\"num\">Oportunidad NEPS</th><th class=\"num\">Calidad</th><th class=\"num\">Reiteración</th><th class=\"num\">Días promedio</th></tr>" +
      an.map(function (x) {
        var k = x.c;
        return "<tr><td>" + esc(x.k) + '</td><td class="num">' + mil(k.tot) + '</td><td class="num">' + mil(k.cer) + '</td><td class="num">' + mil(k.pen) +
          '</td><td class="num">' + mil(k.ven) + '</td><td class="num">' + celInd(k.opDep, INDICADORES[0].r) + '</td><td class="num">' + celInd(k.opNeps, INDICADORES[1].r) +
          '</td><td class="num">' + celInd(k.cal, INDICADORES[2].r) + '</td><td class="num">' + celInd(k.reit, INDICADORES[3].r) + '</td><td class="num">' + k.diasProm.toFixed(1).replace(".", ",") + "</td></tr>";
      }).join("");
    /* pendientes del analista elegido (o de todo el equipo), del más atrasado al menos */
    var pe = f.filter(function (d) { return !d.cerrado; }).sort(function (a, b) { return (b.diasVenDep || 0) - (a.diasVenDep || 0) || (a.fPromDep || 0) - (b.fPromDep || 0); });
    $("t6p-t").textContent = "Pendientes · " + mil(pe.length);
    $("t6p").innerHTML = pe.length ? "<tr><th>Código</th><th>Analista</th><th class=\"num\" title=\"Días hábiles de atraso\">Días hábiles de atraso</th><th>Municipio</th><th>Ente</th><th>Tipificación</th><th>Ingreso DEP</th><th>Plazo DEP</th><th>Oportunidad DEP</th></tr>" +
      pe.map(function (d) {
        return "<tr><td>" + esc(d.codigo) + "</td><td>" + esc(d.analista) + '</td><td class="num">' + (d.diasVenDep == null ? "—" : mil(d.diasVenDep)) + "</td><td>" + esc(d.muni) + "</td><td>" + esc(d.ente) + "</td><td>" + esc(d.tipif) + "</td><td>" + (d.fIngreso ? T.fechaTxt(d.fIngreso) : "—") +
          "</td><td>" + (d.fPromDep ? T.fechaTxt(d.fPromDep) : "—") + "</td><td>" + (d.indDep ? '<span class="pill ' + (d.opDep ? "ok" : "ma") + '">' + d.indTxt + "</span>" : "—") + "</td></tr>";
      }).join("") : "<tr><td>No hay requerimientos pendientes en esta selección.</td></tr>";
  }

  /* ===================== 7. DETALLE ===================== */
  var pintarTabla = null;
  function tab7(f) {
    if (!pintarTabla) pintarTabla = T.tabla({
      th: "th7", tb: "tb7", pie: "pie7", buscador: "buscar7", orden: "fIngreso",
      cols: [
        { k: "codigo", t: "Código" }, { k: "fIngreso", t: "Ingreso" }, { k: "ente", t: "Ente" },
        { k: "muni", t: "Municipio" }, { k: "deptoTxt", t: "Departamento" }, { k: "modelo", t: "Modelo" },
        { k: "tipif", t: "Tipificación" }, { k: "analista", t: "Analista" },
        { k: "estadoTxt", t: "Estado", f: function (v, d) { return '<span class="pill ' + (d.cerrado ? "ok" : (d.vencido ? "ma" : "al")) + '">' + esc(v) + (d.vencido ? " · vencido" : "") + "</span>"; } },
        { k: "indTxt", t: "Respuesta DEP", f: function (v, d) { return d.indDep ? '<span class="pill ' + (d.opDep ? "ok" : "ma") + '">' + esc(v) + "</span>" : "—"; } },
        { k: "diasDep", t: "Días DEP", n: true, f: function (v) { return v == null ? "—" : mil(v); } },
        { k: "llegTxt", t: "Llegó a la DEP" }, { k: "reitTxt", t: "Reiterado" },
        { k: "asunto", t: "Asunto", w: true }
      ],
      buscar: function (d) { return norm([d.codigo, d.asunto, d.muni, d.deptoTxt, d.ente, d.analista, d.tipif, d.subtipif].join(" ")); }
    });
    pintarTabla(f);
  }

  /* ========================= MONTAJE ========================= */
  var CTX = T.montar({
    clave: "requerimientos", hojas: HOJAS,
    nombre: "Tablero de requerimientos",
    nombresPestanas: ["¿Cómo vamos?", "¿Cuánto llega?", "¿De dónde llegan?", "¿Quién los pide?", "¿Qué piden?", "¿Quién responde?", "Uno por uno"],
    tonos: [{ c: "#2E8B8B", t: "#EDF7F7" }, { c: "#3B4C9E", t: "#F1F3FC" }, { c: "#6B8E23", t: "#F4F7EC" }, { c: "#8E5BA6", t: "#F7F1FA" },
            { c: "#C77D2E", t: "#FCF4EA" }, { c: "#2F6FA8", t: "#EFF5FB" }, { c: "#B04A6E", t: "#FBF0F4" }],
    mapear: mapear,
    filtros: [
      { campo: "anio", todos: "Todos los años", orden: function (a, b) { return b - a; } },
      { campo: "mes", todos: "Todo el año", orden: function (a, b) { return a - b; }, bonito: function (v) { return T.MESES_L[+v - 1] || v; } },
      { campo: "semana", todos: "Todas las semanas", orden: function (a, b) { return a.localeCompare(b, "es", { numeric: true }); } },
      { campo: "regional", todos: "Todas las regionales" },
      { campo: "analista", todos: "Todo el equipo" },
      { campo: "ente", todos: "Todos los entes" }
    ],
    defecto: function (datos) {
      var a = 0; datos.forEach(function (d) { if (+d.anio > a) a = +d.anio; });
      return { anio: a ? String(a) : "" };
    },
    pintar: { 1: tab1, 2: tab2, 3: tab3, 4: tab4, 5: tab5, 6: tab6, 7: tab7 },
    alcance: function (f, total, hay, F) {
      var p = [];
      if (F.anio) p.push(F.anio);
      if (F.mes) p.push(T.MESES_L[+F.mes - 1].toLowerCase());
      if (F.semana) p.push(F.semana.toLowerCase());
      return "Viendo " + mil(f.length) + " de " + mil(total) + " requerimientos" + (p.length ? " · " + p.join(", ") : "");
    },
    exportar: {
      archivo: "requerimientos-dep.csv",
      cols: [{ k: "codigo", t: "Código" }, { k: "anio", t: "Año" }, { k: "fIngreso", t: "Fecha ingreso DEP" }, { k: "ente", t: "Ente" },
             { k: "tipoSol", t: "Tipo de solicitud" }, { k: "regional", t: "Regional" }, { k: "deptoTxt", t: "Departamento" }, { k: "muni", t: "Municipio" },
             { k: "modelo", t: "Modelo" }, { k: "criterio", t: "Criterio" }, { k: "tipif", t: "Tipificación" }, { k: "subtipif", t: "Subtipificación" },
             { k: "analista", t: "Analista" }, { k: "estadoTxt", t: "Estado" }, { k: "indTxt", t: "Respuesta DEP" }, { k: "diasDep", t: "Días DEP" },
             { k: "llegTxt", t: "Llegó a la DEP" }, { k: "reitTxt", t: "Reiterado" }, { k: "asunto", t: "Asunto" }]
    }
  });
  /* para la presentación (tablero-requerimientos-ppt.js) */
  window.REQ_DEP = { ctx: CTX, calc: calc, traza: traza, reiterados: reiterados, porAnalista: porAnalista, grupos: grupos, mesesDe: mesesDe, INDICADORES: INDICADORES,
    anterior: function () { return ANTERIOR; } };
})();
