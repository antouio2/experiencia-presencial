/* ============================================================
   TABLERO DE PROYECTOS
   Dirección de Experiencia Presencial · Nueva EPS

   Lee tres hojas del archivo completo, que llegan por consulta
   desde el archivo «Proyectos» del grupo de Experiencia:
     · Tabla proyectos          → la lista de proyectos (una fila por proyecto)
     · Tabla bitácora proyectos → cada novedad registrada (nada se borra)
     · Tabla hitos proyectos    → los hitos de cada fase con su peso y su ANS

   Los cálculos son los mismos del archivo de proyectos:
     · % de un hito  = el último «Avance acumulado» de ese hito en la bitácora
     · % de una fase = suma(peso del hito × % del hito) / suma(pesos de la fase)
     · Avance total  = suma(% de la fase × peso de la fase)
     · Semáforo      = 0% sin iniciar · 1% a 99% en curso · 100% terminado
     · Próximo hito  = el primero, en orden, que no está al 100%
     · Tiempo        = días desde el primer registro de ese hito (o, si aún
                       no tiene, desde el último hito que se cerró) frente al ANS
     · Oficina       = opera cuando el hito 6.1 o 6.2 está al 100%; tiene
                       pendientes si le quedan hitos de las fases 1 a 5

   PARA MANTENER: si en el Excel renombran una columna, se agrega
   el nombre nuevo a la lista de esa fila en COLS.
   ============================================================ */
(function () {
  "use strict";
  var T = window.TableroDEP;
  var $ = T.$, esc = T.esc, mil = T.mil, norm = T.norm, pct = T.pct, titulo = T.titulo;

  /* ========================= CONFIG ========================= */
  var HOJAS = [
    { id: "lista", etiqueta: "Lista de proyectos", requerida: true,
      nombres: ["Tabla proyectos", "Proyectos_Lista", "Lista de proyectos"],
      columnas: ["COD.", "TIPO DE PROYECTO A DESARROLLAR"] },
    { id: "bitacora", etiqueta: "Bitácora de proyectos", requerida: true,
      nombres: ["Tabla bitácora proyectos", "Proyectos_Bitacora", "Bitácora"],
      columnas: ["Código", "Hito", "Avance acumulado"] },
    { id: "hitos", etiqueta: "Hitos de los proyectos", requerida: true,
      nombres: ["Tabla hitos proyectos", "Proyectos_Hitos"],
      columnas: ["Hito", "Peso en la fase", "Tiempo (días)"] }
  ];

  var COLS = {
    cod:      ["COD.", "Código"],
    regional: ["REGIONAL_NEPS", "Regional"],
    depto:    ["DEPARTAMENTO POBLACION", "Departamento"],
    muni:     ["MUNICIPIO POBLACION", "Municipio"],
    pob:      ["TOTAL POBLACION ACTIVA"],
    coord:    ["COORD. RESPONSABLE"],
    origen:   ["ORIGEN DEL PROYECTO"],
    modelo:   ["MODELO ACTUAL DISPONIBLE EN TERRITORIO"],
    ofDes:    ["TIPO DE OFICINA A DESARROLLAR"],
    tipoProy: ["TIPO DE PROYECTO A DESARROLLAR"],
    req:      ["REQUERIMIENTO DE ENTES?", "REQUERIMIENTO DE ENTES"],
    reqQue:   ["QUÉ SOLICITA EL REQUERIMIENTO?"],
    reqEnt:   ["ENTIDAD QUE REALIZA EL REQUERIMIENTO?"],
    reqAnio:  ["AÑO DE SOLICITUD DEL REQUERIMIENTO?"],
    th:       ["TENEMOS EL TALENTO HUMANO CONTRATADO?"],
    capac:    ["CAPACIDADES ACTUALES DISPONIBLES EN TERRITORIO"],
    contrato: ["EXISTE CONTRATO DE NUEVO LOCAL?"],
    internet: ["HAY DISPONIBILIDAD DE INTERNET CORPORATIVO"],
    compu:    ["HAY ASIGNACION DE COMPUTADOR CORPORATIVO"],
    visMes:   ["Visitas Mensual"],
    visDia:   ["Visitas Diarias"],
    proyecto: ["PROYECTO A DESARROLLAR"],
    tInternet:["TIPO DE INTERNET EN EL PUNTO"],
    tCompu:   ["TIPO DE COMPUTADOR EN EL PUNTO"]
  };
  var COLS_BIT = {
    n: ["N.º", "Nº", "No"], fecha: ["Fecha"], cod: ["Código"], fase: ["Fase"], hito: ["Hito"],
    sumar: ["Avance a SUMAR %"], acum: ["Avance acumulado"], obs: ["Observación"], quien: ["Registró"]
  };
  var COLS_HIT = {
    orden: ["Orden"], cod: ["Código"], fase: ["Fase"], hito: ["Hito"], resp: ["Responsable"],
    peso: ["Peso en la fase"], ans: ["Tiempo (días)"], pesoFase: ["Peso de la fase"]
  };

  var SEMS = [
    { k: "sin", l: "Sin iniciar", d: "avance 0%", c: "#C0392B" },
    { k: "curso", l: "En curso", d: "avance de 1% a 99%", c: "#E0A030" },
    { k: "term", l: "Terminado", d: "avance 100%", c: "#2E8B57" }
  ];
  var TIEMPOS = [
    { k: "Vencido", l: "Fuera de ANS", c: "#C0392B" },
    { k: "A tiempo", l: "A tiempo", c: "#2E8B57" },
    { k: "Sin registro", l: "Sin registro del hito", c: "#9AA6B6" },
    { k: "Sin ANS", l: "Sin ANS", c: "#D5DCE6" },
    { k: "Cumplido", l: "Terminado", c: "#2F6FA8" }
  ];
  var TONO_FASE = ["#8E5BA6", "#2F6FA8", "#2E8B8B", "#C77D2E", "#B04A6E", "#2E8B57"];

  /* hitos y bitácora: se guardan aparte para las pestañas que los usan */
  var HITOS = [], FASES = [], BIT = [];

  /* ========================= LECTURA ========================= */
  function indice(filas, cols) {
    var idx = {};
    Object.keys(filas[0] || {}).forEach(function (k) { idx[norm(k)] = k; });
    var mapa = {};
    Object.keys(cols).forEach(function (campo) {
      for (var i = 0; i < cols[campo].length; i++) {
        var k = idx[norm(cols[campo][i])];
        if (k) { mapa[campo] = k; return; }
      }
    });
    return mapa;
  }
  function leer(filas, cols) {
    var m = indice(filas, cols);
    return filas.map(function (f) { var o = {}; Object.keys(cols).forEach(function (c) { o[c] = m[c] ? f[m[c]] : ""; }); return o; });
  }
  function nPct(v) { if (v === "" || v == null) return null; var n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : null; }
  /* el código del hito es lo que va antes del « · » (1.1, 2.10…) */
  function codHito(s) { return T.limpio(String(s == null ? "" : s).split("·")[0]); }
  function siNo(v) {
    var n = norm(v);
    if (n === "SI" || n.indexOf("COMPUTADOR CORPORATIVO") >= 0) return "Sí";
    if (n === "NO") return "No";
    return n ? bonitoTxt(v) : "Sin dato";
  }
  /* «Oficina de Atención al Afiliado», «TH»: conectores en minúscula y siglas en mayúscula */
  function bonitoTxt(v) {
    return titulo(T.limpio(v)).replace(/ (Al|De|Del|La|Las|El|Los|Y|En|Por|A) /g, function (m, x) { return " " + x.toLowerCase() + " "; })
      .replace(/\b(Th|Sns|Ips|Neps|Oaa|Paf|Paa|Pod)\b/g, function (x) { return x.toUpperCase(); });
  }
  function sinTel(s) { return T.limpio(String(s || "").replace(/[0-9]{6,}/g, "")); }

  function mapear(tablas) {
    /* ---- hitos ---- */
    HITOS = leer(tablas.hitos || [], COLS_HIT).filter(function (h) { return T.limpio(h.hito); }).map(function (h, i) {
      return { orden: parseInt(h.orden, 10) || i + 1, cod: T.limpio(h.cod) || codHito(h.hito), fase: T.limpio(h.fase), hito: T.limpio(h.hito),
               resp: T.limpio(h.resp) || "Por definir", peso: T.num(h.peso), ans: nPct(h.ans), pesoFase: nPct(h.pesoFase) };
    }).sort(function (a, b) { return a.orden - b.orden; });
    if (!HITOS.length) throw new Error("La hoja de hitos está vacía.");
    FASES = [];
    HITOS.forEach(function (h) {
      var f = FASES.filter(function (x) { return x.fase === h.fase; })[0];
      if (!f) { f = { fase: h.fase, n: FASES.length + 1, hitos: [], peso: h.pesoFase }; FASES.push(f); }
      f.hitos.push(h);
    });
    FASES.forEach(function (f) {
      if (f.peso == null) f.peso = 1 / FASES.length;
      f.corto = "F" + f.n;
      f.nombre = T.limpio(f.fase.replace(/^Fase\s*\d+\s*·?\s*/i, "")) || f.fase;
    });
    var ultimaFase = FASES[FASES.length - 1];

    /* ---- bitácora ---- */
    BIT = leer(tablas.bitacora || [], COLS_BIT).map(function (b, i) {
      return { i: i, n: parseInt(b.n, 10) || i + 1, fecha: T.fecha(b.fecha), cod: T.limpio(b.cod).toUpperCase(), fase: T.limpio(b.fase),
               hito: T.limpio(b.hito), hc: codHito(b.hito), sumar: nPct(b.sumar), acum: nPct(b.acum), obs: T.limpio(b.obs), quien: T.limpio(b.quien) };
    }).filter(function (b) { return b.cod; });
    var porCod = {};
    BIT.forEach(function (b) { (porCod[b.cod] = porCod[b.cod] || []).push(b); });

    /* ---- proyectos ---- */
    var hoy = T.hoy();
    var filas = leer(tablas.lista || [], COLS).filter(function (p) { return T.limpio(p.cod); });
    if (!filas.length) throw new Error("La lista de proyectos está vacía.");
    return filas.map(function (p) {
      var o = {};
      o.cod = T.limpio(p.cod).toUpperCase();
      o.regional = titulo(String(p.regional || "").replace(/^\s*regional\s+/i, "")) || "Sin regional";
      o.deptoTxt = T.depBonito(p.depto) || "Sin dato";
      o.depMapa = T.depMapa(p.depto);
      o.muni = titulo(p.muni) || "Sin dato";
      o.pob = T.num(p.pob);
      o.coord = titulo(sinTel(p.coord));
      o.origen = titulo(p.origen) || "Sin dato";
      o.modelo = T.limpio(p.modelo).toUpperCase() || "SIN DATO";
      o.ofDes = T.limpio(p.ofDes).toUpperCase() || "SIN DATO";
      o.tipoProy = titulo(p.tipoProy) || "Sin dato";
      o.req = norm(p.req) === "SI";
      o.reqTxt = o.req ? "Con requerimiento" : "Sin requerimiento";
      o.reqQue = T.limpio(p.reqQue); o.reqEnt = T.limpio(p.reqEnt); o.reqAnio = T.limpio(p.reqAnio);
      o.th = siNo(p.th); o.contrato = siNo(p.contrato); o.internet = siNo(p.internet); o.compu = siNo(p.compu);
      o.capac = T.limpio(p.capac); o.proyecto = T.limpio(p.proyecto);
      o.visMes = nPct(p.visMes); o.visDia = nPct(p.visDia);
      o.tInternet = T.limpio(p.tInternet); o.tCompu = T.limpio(p.tCompu);

      var rows = porCod[o.cod] || [];
      /* % de cada hito: el último acumulado que tenga */
      var pctH = {}, primero = {};
      rows.forEach(function (b) {
        if (!b.hc) return;
        if (!(b.hc in primero)) primero[b.hc] = b;
        var v = b.acum != null ? b.acum : null;
        if (v != null) pctH[b.hc] = Math.max(0, Math.min(100, v));
      });
      o.pctH = pctH;
      o.fases = FASES.map(function (f) {
        var s = 0, w = 0;
        f.hitos.forEach(function (h) { s += h.peso * (pctH[h.cod] || 0); w += h.peso; });
        return w ? s / 100 / w : 0;
      });
      o.avance = FASES.reduce(function (s, f, i) { return s + o.fases[i] * f.peso; }, 0);
      o.avPct = o.avance * 100;
      o.sem = o.avance <= 0 ? "sin" : (o.avance < 0.9999 ? "curso" : "term");
      o.semTxt = SEMS.filter(function (x) { return x.k === o.sem; })[0].l;

      /* próximo hito */
      var prox = HITOS.filter(function (h) { return (pctH[h.cod] || 0) < 100; })[0] || null;
      o.prox = prox; o.proxTxt = prox ? prox.hito : "Proyecto terminado";
      o.proxResp = prox ? prox.resp : "—";
      o.faseAct = prox ? prox.fase : "Terminado";
      /* desde cuándo está en ese hito */
      var inicio = null;
      if (prox) {
        if (primero[prox.cod] && primero[prox.cod].fecha) inicio = primero[prox.cod].fecha;
        else rows.forEach(function (b) { if (b.acum != null && b.acum >= 100 && b.fecha && (!inicio || b.fecha > inicio)) inicio = b.fecha; });
      }
      o.inicio = inicio;
      o.diasH = inicio ? T.dias(inicio, hoy) : null;
      o.ans = prox ? prox.ans : null;
      o.estT = !prox ? "Cumplido" : (o.ans == null ? "Sin ANS" : (o.diasH == null ? "Sin registro" : (o.diasH > o.ans ? "Vencido" : "A tiempo")));
      o.vencido = o.estT === "Vencido";
      o.exceso = o.vencido ? o.diasH - o.ans : 0;

      /* estado de la oficina: opera si algún hito de la última fase está al 100% */
      var opera = ultimaFase.hitos.some(function (h) { return (pctH[h.cod] || 0) >= 100; });
      var pend = HITOS.filter(function (h) { return h.fase !== ultimaFase.fase && (pctH[h.cod] || 0) < 100; });
      o.opera = opera;
      o.pendTodos = pend;
      o.pend = opera ? pend : [];
      o.estOf = !opera ? "Aún no opera" : (pend.length ? "Operando con pendientes" : "Operando sin pendientes");

      /* último seguimiento: el registro más reciente (si hay varios ese día, el último) */
      var ult = null;
      rows.forEach(function (b) { if (b.fecha && (!ult || b.fecha >= ult.fecha)) ult = b; });
      o.ult = ult; o.fUlt = ult ? ult.fecha : null;
      o.ultTxt = ult ? (ult.hito ? ult.hito + (ult.obs ? ": " + ult.obs : "") : ult.obs) : "";
      o.nReg = rows.length;
      return o;
    });
  }

  /* ========================= CÁLCULOS ========================= */
  function grupos(f, campo) {
    var m = {};
    f.forEach(function (d) { var k = d[campo] || "Sin dato"; (m[k] = m[k] || []).push(d); });
    return Object.keys(m).map(function (k) { return { k: k, f: m[k] }; }).sort(function (a, b) { return b.f.length - a.f.length; });
  }
  function prom(f, fn) { return f.length ? f.reduce(function (s, d) { return s + fn(d); }, 0) / f.length : 0; }
  function cuenta(f, fn) { return f.filter(fn).length; }
  function porTiempo(f) { var p = {}; f.forEach(function (d) { p[d.estT] = (p[d.estT] || 0) + 1; }); return p; }
  var PARTES_T = TIEMPOS.map(function (t) { return { k: t.k, l: t.l, c: t.c }; });
  function bitDe(f) { var s = {}; f.forEach(function (d) { s[d.cod] = 1; }); return BIT.filter(function (b) { return s[b.cod]; }); }
  function pctTxt0(v) { return Math.round(v) + "%"; }
  function calorTono(v) {
    if (v == null) return "background:#F3F5F9;color:#9AA6B6";
    var e = ["#FBE9E7", "#FCE3C8", "#FDF3E1", "#E3F1E3", "#C6E5CF", "#8DCBA2"], i = Math.min(5, Math.floor(v / 100 * 6));
    return "background:" + e[i] + ";color:" + (i >= 5 ? "#1D5C36" : "#33415C");
  }

  /* ===================== 1. ¿CÓMO VAMOS? ===================== */
  function tab1(f) {
    var n = f.length, av = prom(f, function (d) { return d.avPct; });
    var term = cuenta(f, function (d) { return d.sem === "term"; }), curso = cuenta(f, function (d) { return d.sem === "curso"; }), sin = cuenta(f, function (d) { return d.sem === "sin"; });
    var op = cuenta(f, function (d) { return d.opera; }), opP = cuenta(f, function (d) { return d.estOf === "Operando con pendientes"; });
    var ven = cuenta(f, function (d) { return d.vencido; }), req = cuenta(f, function (d) { return d.req; });
    T.kpis($("k1"), [
      { n: mil(n), t: "Proyectos", d: "en la selección actual", ico: "obra" },
      { n: pctTxt0(av), t: "Avance promedio", d: "ponderado por hitos y fases", c: "c", ico: "flecha" },
      { n: mil(term), t: "Terminados", d: mil(curso) + " en curso · " + mil(sin) + " sin iniciar", c: term ? "ok" : "d", ico: "check" },
      { n: mil(op), t: "Oficinas operando", d: op ? mil(opP) + " con hitos pendientes" : "ninguna atiende todavía", c: "b", ico: "gente" },
      { n: mil(ven), t: "Hito actual fuera de ANS", d: Math.round(pct(ven, n)) + "% de los proyectos", c: ven ? "m" : "ok", ico: "alerta" },
      { n: mil(req), t: "Con requerimiento de ente", d: "entes de control, alcaldías o usuarios", c: "d", ico: "sello" }
    ]);
    T.medidor($("g1"), av, "<b>" + pctTxt0(av) + "</b> de avance promedio en " + mil(n) + " proyectos", "#C77D2E");
    T.dona($("d1"), SEMS.map(function (s) { return { l: s.l, v: cuenta(f, function (d) { return d.sem === s.k; }), c: s.c }; }), "proyectos");
    T.barras($("b1"), FASES.map(function (fa, i) { return { k: fa.corto + " · " + fa.nombre, v: prom(f, function (d) { return d.fases[i] * 100; }), c: TONO_FASE[i % 6] }; }),
      "#C77D2E", pctTxt0, { max: 100 });
    var pasos = FASES.map(function (fa, i) {
      return { l: fa.corto + " · " + fa.nombre, d: fa.hitos.length + " hitos", v: cuenta(f, function (d) { return d.faseAct === fa.fase; }), c: TONO_FASE[i % 6], ico: ["bandera", "sello", "doc", "obra", "gente", "check"][i % 6] };
    });
    pasos.push({ l: "Terminados", d: "todos los hitos al 100%", v: term, c: "#2E8B57", ico: "estrella" });
    T.camino($("cam1"), pasos, n);
  }

  /* ===================== 2. ¿DÓNDE ESTÁN? ===================== */
  function tab2(f, ctx) {
    var regs = grupos(f, "regional");
    var deps = {}; f.forEach(function (d) { deps[d.deptoTxt] = 1; });
    var pob = f.reduce(function (s, d) { return s + d.pob; }, 0);
    T.kpis($("k2"), [
      { n: regs[0] ? esc(regs[0].k) : "—", t: "Regional con más proyectos", d: regs[0] ? mil(regs[0].f.length) + " de " + mil(f.length) + " proyectos" : "", ico: "bandera" },
      { n: mil(Object.keys(deps).length), t: "Departamentos", d: "con al menos un proyecto", c: "c" },
      { n: mil(pob), t: "Población activa", d: "afiliados en los municipios con proyecto", c: "d", ico: "gente" }
    ]);
    var fm = ctx.base(["deptoTxt"]), v = {}, tot = {};
    fm.forEach(function (d) { if (!d.depMapa) return; v[d.depMapa] = (v[d.depMapa] || 0) + 1; });
    var selDep = []; if (ctx.filtro.deptoTxt) ctx.datos().forEach(function (d) { if (d.deptoTxt === ctx.filtro.deptoTxt && d.depMapa && selDep.indexOf(d.depMapa) < 0) selDep.push(d.depMapa); });
    fm.forEach(function (d) { if (d.depMapa) tot[d.depMapa] = (tot[d.depMapa] || []).concat([d]); });
    T.mapa($("m2"), v, {
      sel: selDep,
      escala: ["#FCF4EA", "#F6DFC0", "#EDC28E", "#DFA05D", "#C77D2E", "#8E561C"],
      etiqueta: function (val, dm) {
        var L = tot[dm] || []; if (!L.length) return "sin proyectos";
        return mil(L.length) + (L.length === 1 ? " proyecto" : " proyectos") + "<br>avance promedio " + pctTxt0(prom(L, function (d) { return d.avPct; }));
      },
      alClic: function (dm) { var r = null; ctx.datos().forEach(function (d) { if (d.depMapa === dm) r = d.deptoTxt; }); if (r) ctx.ponerFiltro("deptoTxt", r); }
    });
    T.apiladas($("a2"), regs.map(function (g) { return { k: g.k, p: porTiempo(g.f) }; }), PARTES_T,
      { pie: function (x, t) { return mil(t) + "<small>" + pctTxt0(prom(regs.filter(function (g) { return g.k === x.k; })[0].f, function (d) { return d.avPct; })) + " de avance</small>"; } });
    $("hm2").innerHTML = "<tr><th>Regional</th><th>Proyectos</th>" + FASES.map(function (fa) { return '<th title="' + esc(fa.fase) + '">' + fa.corto + "</th>"; }).join("") + "<th>Total</th></tr>" +
      regs.map(function (g) {
        return "<tr><td>" + esc(g.k) + '</td><td class="n">' + mil(g.f.length) + "</td>" + FASES.map(function (fa, i) {
          var x = prom(g.f, function (d) { return d.fases[i] * 100; });
          return '<td style="' + calorTono(x) + '">' + pctTxt0(x) + "</td>";
        }).join("") + '<td style="' + calorTono(prom(g.f, function (d) { return d.avPct; })) + '"><b>' + pctTxt0(prom(g.f, function (d) { return d.avPct; })) + "</b></td></tr>";
      }).join("") +
      '<tr><td colspan="' + (FASES.length + 3) + '" class="n" style="text-align:left;font-size:11px">' + FASES.map(function (fa) { return fa.corto + " " + esc(fa.nombre); }).join(" · ") + "</td></tr>";
  }

  /* ===================== 3. ¿QUÉ LOS FRENA? ===================== */
  function tab3(f) {
    var act = f.filter(function (d) { return d.prox; });
    var areas = grupos(act, "proxResp");
    var hitos = T.agrupar(act, "proxTxt");
    var ven = f.filter(function (d) { return d.vencido; }).sort(function (a, b) { return b.exceso - a.exceso || a.avPct - b.avPct; });
    var conDias = act.filter(function (d) { return d.diasH != null; });
    T.kpis($("k3"), [
      { n: areas[0] ? esc(areas[0].k) : "—", t: "Área con más proyectos esperando", d: areas[0] ? mil(areas[0].f.length) + " proyectos con su próximo hito" : "", ico: "gente" },
      { n: hitos[0] ? esc(hitos[0].k) : "—", t: "Hito donde más se detienen", d: hitos[0] ? mil(hitos[0].v) + " proyectos" : "", c: "c" },
      { n: mil(ven.length), t: "Fuera de ANS", d: ven.length ? "su hito actual pasó el tiempo acordado" : "todos van a tiempo", c: ven.length ? "m" : "ok", ico: "alerta" },
      { n: conDias.length ? mil(prom(conDias, function (d) { return d.diasH; })) : "—", t: "Días promedio en el hito actual", d: "desde su primer registro", c: "d", ico: "reloj" }
    ]);
    T.apiladas($("a3"), areas.map(function (g) { return { k: g.k, p: porTiempo(g.f) }; }), PARTES_T);
    T.barras($("b3"), hitos.slice(0, 10), "#C0392B", null);
    var HAB = [{ k: "th", l: "Talento humano contratado" }, { k: "contrato", l: "Contrato del nuevo local" }, { k: "internet", l: "Internet corporativo" }, { k: "compu", l: "Computador corporativo" }];
    var valores = {}; f.forEach(function (d) { HAB.forEach(function (h) { valores[d[h.k]] = 1; }); });
    var orden = ["Sí", "No"].concat(Object.keys(valores).filter(function (v) { return v !== "Sí" && v !== "No"; }).sort());
    var tonos = { "Sí": "#2E8B57", "No": "#C0392B" }, extra = ["#E0A030", "#2F6FA8", "#8E5BA6", "#9AA6B6", "#B04A6E", "#2E8B8B"], j = 0;
    var partes = orden.filter(function (v) { return valores[v]; }).map(function (v) { return { k: v, l: v, c: tonos[v] || extra[j++ % extra.length] }; });
    T.apiladas($("a3b"), HAB.map(function (h) { var p = {}; f.forEach(function (d) { p[d[h.k]] = (p[d[h.k]] || 0) + 1; }); return { k: h.l, p: p }; }), partes, { porcentaje: true });
    $("ab3").innerHTML = ven.length ? ven.slice(0, 12).map(function (d) {
      return '<div class="ab rojo"><div class="ab-h"><span class="ab-c">' + esc(d.cod) + " · " + esc(d.muni) + "</span>" +
        '<span class="ab-d">' + mil(d.diasH) + " de " + mil(d.ans) + " días</span></div>" +
        '<div class="ab-m">' + esc(d.proxResp) + "</div>" +
        '<div class="ab-t" title="' + esc(d.proxTxt) + '">' + esc(d.proxTxt) + "</div>" +
        '<div class="ab-p">' + esc(d.deptoTxt) + " · " + esc(d.regional) + " · avance " + pctTxt0(d.avPct) + "</div></div>";
    }).join("") : '<p class="sub">Ningún proyecto tiene su hito actual fuera del ANS.</p>';
    $("ab3-mas").textContent = ven.length > 12 ? "Y " + mil(ven.length - 12) + " más. Véalos todos en «Proyecto por proyecto» con el filtro «Estado del tiempo»." : "";
  }

  /* ===================== 4. ¿POR QUÉ SE HACEN? ===================== */
  function tab4(f) {
    var req = f.filter(function (d) { return d.req; });
    var ent = T.agrupar(req, function (d) { return d.reqEnt && norm(d.reqEnt) !== "NO APLICA" ? d.reqEnt : "Sin entidad registrada"; });
    var org = T.agrupar(f, "origen");
    T.kpis($("k4"), [
      { n: org[0] ? esc(org[0].k) : "—", t: "Origen más frecuente", d: org[0] ? mil(org[0].v) + " de " + mil(f.length) + " proyectos" : "", ico: "bandera" },
      { n: mil(req.length), t: "Con requerimiento de ente", d: Math.round(pct(req.length, f.length)) + "% de los proyectos", c: "c", ico: "sello" },
      { n: ent[0] ? esc(ent[0].k) : "—", t: "Quien más solicita", d: ent[0] ? mil(ent[0].v) + " requerimientos" : "", c: "d" }
    ]);
    T.dona($("d4"), org.map(function (x, i) { return { l: x.k, v: x.v, c: T.PALETA[i % T.PALETA.length] }; }), "proyectos");
    T.barras($("b4"), T.agrupar(f, "tipoProy"), "#8E5BA6");
    T.barras($("b4b"), T.agrupar(f, function (d) { return bonitoTxt(d.ofDes); }), "#2F6FA8");
    T.barras($("b4c"), ent.slice(0, 10), "#C77D2E");
    var lst = req.slice().sort(function (a, b) { return String(b.reqAnio).localeCompare(String(a.reqAnio)) || a.cod.localeCompare(b.cod); });
    $("t4").innerHTML = "<tr><th>Código</th><th>Municipio</th><th>Qué solicita</th><th>Entidad</th><th>Año</th><th class=\"num\">Avance</th></tr>" +
      (lst.map(function (d) {
        return "<tr><td>" + esc(d.cod) + "</td><td>" + esc(d.muni) + '</td><td class="ancho" title="' + esc(d.reqQue) + '">' + esc(d.reqQue) + '</td><td class="ancho" title="' + esc(d.reqEnt) + '">' + esc(d.reqEnt) +
          "</td><td>" + esc(d.reqAnio) + '</td><td class="num">' + pctTxt0(d.avPct) + "</td></tr>";
      }).join("") || '<tr><td colspan="6">Sin requerimientos en la selección.</td></tr>');
  }

  /* ===================== 5. BITÁCORA ===================== */
  function tab5(f) {
    var B = bitDe(f), hoy = T.hoy();
    var conFecha = B.filter(function (b) { return b.fecha; });
    var ult = null; conFecha.forEach(function (b) { if (!ult || b.fecha > ult) ult = b.fecha; });
    var hace30 = new Date(hoy); hace30.setDate(hace30.getDate() - 30);
    var sinSeg = f.filter(function (d) { return !d.fUlt || d.fUlt < hace30; });
    var cerrados = B.filter(function (b) { return b.acum != null && b.acum >= 100 && b.sumar > 0; }).length;
    T.kpis($("k5"), [
      { n: mil(B.length), t: "Registros en la bitácora", d: "de " + mil(f.length) + " proyectos", ico: "doc" },
      { n: ult ? T.fechaTxt(ult) : "—", t: "Último registro", d: ult ? "hace " + mil(T.dias(ult, hoy)) + " días" : "", c: "c", ico: "reloj" },
      { n: mil(sinSeg.length), t: "Sin seguimiento en 30 días", d: "proyectos sin novedades recientes", c: sinSeg.length ? "b" : "ok", ico: "alerta" },
      { n: mil(cerrados), t: "Hitos cerrados", d: "registros que llevaron un hito al 100%", c: "ok", ico: "check" }
    ]);
    /* registros por mes, una serie por año (los dos últimos) */
    var anios = {}; conFecha.forEach(function (b) { anios[b.fecha.getFullYear()] = 1; });
    var la = Object.keys(anios).sort().slice(-2), tonos = ["#9AB8D8", "#2F6FA8"];
    T.columnas($("col5"), {
      etiquetas: T.MESES, etiquetasLargas: T.MESES_L, leyenda: la.length > 1, valores: true,
      barras: la.map(function (a, i) {
        return { n: a, c: tonos[(i + (la.length === 1 ? 1 : 0)) % 2], v: T.MESES.map(function (m, j) {
          var n = conFecha.filter(function (b) { return String(b.fecha.getFullYear()) === a && b.fecha.getMonth() === j; }).length; return n || null;
        }) };
      })
    });
    var opP = f.filter(function (d) { return d.estOf === "Operando con pendientes"; }).sort(function (a, b) { return b.pend.length - a.pend.length; });
    $("ab5").innerHTML = opP.length ? opP.slice(0, 6).map(function (d) {
      var areas = {}; d.pend.forEach(function (h) { areas[h.resp] = 1; }); var la = Object.keys(areas);
      return '<div class="ab"><div class="ab-h"><span class="ab-c">' + esc(d.cod) + " · " + esc(d.muni) + "</span>" +
        '<span class="ab-d">' + mil(d.pend.length) + (d.pend.length === 1 ? " hito pendiente" : " hitos pendientes") + "</span></div>" +
        '<div class="ab-p">' + esc(la.slice(0, 2).join(" · ") + (la.length > 2 ? " y " + (la.length - 2) + (la.length === 3 ? " área más" : " áreas más") : "")) + "</div>" +
        '<div class="ab-chips">' + FASES.map(function (fa) {
          var n = d.pend.filter(function (h) { return h.fase === fa.fase; }).length;
          return n ? '<span class="ab-chip" title="' + esc(fa.fase) + '"><b>' + fa.corto + "</b> " + esc(fa.nombre) + ": faltan " + mil(n) + " de " + mil(fa.hitos.length) + "</span>" : "";
        }).join("") + "</div>" +
        (d.prox ? '<div class="ab-sig"><span>Sigue:</span> ' + esc((function (t) { return t.length > 80 ? t.slice(0, 78) + "…" : t; })(d.prox.hito.replace(/^\d+(\.\d+)*\s*[·.\-–]?\s*/, ""))) + " <em>· " + esc(d.prox.resp) + "</em></div>" : "") + "</div>";
    }).join("") + (opP.length > 6 ? '<p class="tarjetas-mas">Y ' + mil(opP.length - 6) + " más.</p>" : "") : '<p class="sub">Ninguna oficina opera con hitos pendientes en esta selección.</p>';
    var muni = {}; f.forEach(function (d) { muni[d.cod] = d.muni; });
    var ultimos = conFecha.slice().sort(function (a, b) { return b.fecha - a.fecha || b.i - a.i; }).slice(0, 40);
    $("t5").innerHTML = "<tr><th>Fecha</th><th>Código</th><th>Municipio</th><th>Hito</th><th class=\"num\">Suma</th><th class=\"num\">Acumulado</th><th>Observación</th><th>Registró</th></tr>" +
      (ultimos.map(function (b) {
        return "<tr><td>" + T.fechaTxt(b.fecha) + "</td><td>" + esc(b.cod) + "</td><td>" + esc(muni[b.cod] || "") + '</td><td class="ancho" title="' + esc(b.hito) + '">' + esc(b.hito) +
          '</td><td class="num">' + (b.sumar == null ? "" : mil(b.sumar) + "%") + '</td><td class="num">' + (b.acum == null ? "" : mil(b.acum) + "%") +
          '</td><td class="ancho" title="' + esc(b.obs) + '">' + esc(b.obs) + "</td><td>" + esc(b.quien) + "</td></tr>";
      }).join("") || '<tr><td colspan="8">Sin registros en la selección.</td></tr>');
  }

  /* ===================== 6. PROYECTO POR PROYECTO ===================== */
  var pintarTabla = null;
  var PILL_T = { "Vencido": "ma", "A tiempo": "ok", "Cumplido": "ok", "Sin registro": "gr", "Sin ANS": "gr" };
  var PILL_S = { sin: "ma", curso: "al", term: "ok" };
  function tab6(f) {
    if (!pintarTabla) pintarTabla = T.tabla({
      th: "th6", tb: "tb6", pie: "pie6", buscador: "buscar6", orden: "cod", asc: true,
      cols: [
        { k: "cod", t: "Código" }, { k: "muni", t: "Municipio" }, { k: "deptoTxt", t: "Departamento" }, { k: "regional", t: "Regional" },
        { k: "tipoProy", t: "Tipo de proyecto" }, { k: "ofDes", t: "Oficina a desarrollar", f: function (v) { return esc(bonitoTxt(v)); } },
        { k: "avPct", t: "Avance", n: true, f: function (v, d) { return '<span class="pill ' + PILL_S[d.sem] + '">' + pctTxt0(v) + "</span>"; } },
        { k: "proxTxt", t: "Próximo hito", w: true }, { k: "proxResp", t: "Responsable" },
        { k: "diasH", t: "Días / ANS", n: true, f: function (v, d) { return v == null ? "—" : mil(v) + (d.ans != null ? " de " + mil(d.ans) : ""); } },
        { k: "estT", t: "Tiempo", f: function (v) { return '<span class="pill ' + (PILL_T[v] || "gr") + '">' + esc(v === "Vencido" ? "Fuera de ANS" : v) + "</span>"; } },
        { k: "estOf", t: "Oficina" },
        { k: "fUlt", t: "Último seguimiento" }, { k: "ultTxt", t: "Qué se registró", w: true }
      ],
      buscar: function (d) { return norm([d.cod, d.muni, d.deptoTxt, d.regional, d.tipoProy, d.ofDes, d.proxTxt, d.proxResp, d.proyecto, d.ultTxt].join(" ")); }
    });
    pintarTabla(f);
    FICHAS = {}; f.forEach(function (d) { FICHAS[d.cod] = d; });
    if (!tab6.ok) {
      tab6.ok = true;
      $("tb6").addEventListener("click", function (e) {
        var tr = e.target.closest("tr"); if (!tr || !tr.firstChild) return;
        var d = FICHAS[T.limpio(tr.firstChild.textContent).toUpperCase()]; if (d) abrirFicha(d);
      });
    }
  }

  /* ---- ficha técnica de un proyecto (igual a la hoja «Ficha técnica» del Excel) ---- */
  var FICHAS = {};
  function dato(t, v) {
    var x = v == null || v === "" ? "Sin dato" : v;
    return '<div class="fi-d"><span>' + esc(t) + "</span><b>" + (typeof x === "string" && x.indexOf("<") === 0 ? x : esc(x)) + "</b></div>";
  }
  function abrirFicha(d) {
    var dlg = $("ficha"), hoy = T.hoy();
    var pc = function (cod) { return Math.round(d.pctH[cod] || 0); };
    var rutaFase = FASES.map(function (fa, i) {
      var hs = fa.hitos.map(function (h) {
        var v = pc(h.cod), cl = v >= 100 ? "ok" : (v > 0 ? "al" : "ma");
        return '<li><span class="fi-h">' + esc(h.hito) + '</span><span class="fi-r">' + esc(h.resp) + (h.ans != null ? " · ANS " + mil(h.ans) + " d" : "") +
          '</span><span class="pill ' + cl + '">' + v + "%</span></li>";
      }).join("");
      var v = Math.round(d.fases[i] * 100);
      return '<div class="fi-fase"><div class="fi-fh" style="border-color:' + TONO_FASE[i % 6] + '"><b>' + esc(fa.corto + " · " + fa.nombre) + "</b><span>" + v + "%</span></div>" +
        '<div class="fi-bar"><i style="width:' + v + "%;background:" + TONO_FASE[i % 6] + '"></i></div><ul>' + hs + "</ul></div>";
    }).join("");
    var regs = BIT.filter(function (b) { return b.cod === d.cod; }).sort(function (a, b) {
      return (b.fecha ? +b.fecha : 0) - (a.fecha ? +a.fecha : 0) || b.i - a.i; }).slice(0, 12);
    var seg = regs.length ? "<table class=\"dt\"><tr><th>Fecha</th><th>Hito</th><th class=\"num\">Acumulado</th><th>Observación</th><th>Registró</th></tr>" +
      regs.map(function (b) {
        return "<tr><td>" + (b.fecha ? T.fechaTxt(b.fecha) : "—") + '</td><td class="ancho" title="' + esc(b.hito) + '">' + esc(b.hito) + '</td><td class="num">' +
          (b.acum == null ? "—" : mil(b.acum) + "%") + '</td><td class="ancho" title="' + esc(b.obs) + '">' + esc(b.obs) + "</td><td>" + esc(b.quien) + "</td></tr>";
      }).join("") + "</table>" : '<p class="sub">Este proyecto aún no tiene registros en la bitácora.</p>';
    var pill = '<span class="pill ' + PILL_T[d.estT] + '">' + esc(d.estT === "Vencido" ? "Fuera de ANS" : d.estT) + "</span>";
    dlg.innerHTML =
      '<div class="fi-cab"><div><small>FICHA TÉCNICA DEL PROYECTO</small><h3>' + esc(d.cod) + " · " + esc(d.muni) + "</h3>" +
      "<p>" + esc(d.deptoTxt + " · Regional " + d.regional) + "</p>" +
      (d.proyecto ? "<p><b>Proyecto a desarrollar:</b> " + esc(d.proyecto) + "</p>" : "") + "</div>" +
      '<div class="fi-der"><span>Corte: ' + T.fechaTxt(hoy) + '</span><button class="btn" id="fi-x" type="button">Cerrar</button></div></div>' +
      '<div class="fi-cols"><div><h4>Datos del proyecto</h4><div class="fi-g">' +
        dato("Población activa", d.pob != null ? mil(d.pob) : "") + dato("Origen del proyecto", bonitoTxt(d.origen)) +
        dato("¿Req. de ente?", d.req ? "Sí" : "No") + dato("Modelo actual", bonitoTxt(d.modelo)) +
        dato("Qué solicita", d.reqQue ? bonitoTxt(d.reqQue) : "") + dato("Oficina a desarrollar", bonitoTxt(d.ofDes)) +
        dato("Entidad", d.reqEnt) + dato("Tipo de proyecto", d.tipoProy) +
        dato("Año solicitud", d.reqAnio) + dato("Visitas mes / día", (d.visMes != null ? mil(d.visMes) : "—") + " / " + (d.visDia != null ? mil(d.visDia) : "—")) +
        dato("¿TH contratado?", d.th) + dato("¿Contrato de local?", d.contrato) +
        dato("Capacidades actuales", d.capac ? bonitoTxt(d.capac) : "") + dato("Internet en el punto", d.tInternet ? bonitoTxt(d.tInternet) : d.internet) +
        dato("Computador en el punto", d.tCompu ? bonitoTxt(d.tCompu) : d.compu) + dato("Hitos pendientes F1 a F5", mil(d.pendTodos.length)) +
      '</div></div><div><h4>Avance y estado</h4><div class="fi-av"><b>' + pctTxt0(d.avPct) + "</b><span>avance total</span></div><div class=\"fi-g fi-g1\">" +
        dato("Próximo hito", d.proxTxt) + dato("Responsable", d.proxResp) +
        dato("Días / tiempo", d.diasH == null ? "—" : mil(d.diasH) + (d.ans != null ? " de " + mil(d.ans) + " días" : " días")) +
        dato("Estado del tiempo", pill) + dato("Estado oficina", d.estOf) +
      "</div></div></div>" +
      '<h4>Ruta del proyecto · avance por fase y por hito</h4><div class="fi-ruta">' + rutaFase + "</div>" +
      "<h4>Últimos registros de la bitácora</h4><div class=\"tb-scroll\" style=\"max-height:260px\">" + seg + "</div>";
    $("fi-x").onclick = function () { dlg.close(); };
    dlg.scrollTop = 0;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }

  /* ========================= MONTAJE ========================= */
  var ORDEN_T = TIEMPOS.map(function (t) { return t.k; });
  /* datos incluidos en la página. El archivo central los reemplaza cuando
     ya los contiene: llega al menos a esa fecha y a ese número de registros */
  var BASE = window.PROYECTOS_BASE;
  if (BASE) BASE.vigente = function (tablas) {
    var filas = leer(tablas.bitacora || [], COLS_BIT).filter(function (b) { return /^DE-/i.test(T.limpio(b.cod)); });
    var corte = T.fecha(BASE.corte);
    return filas.length >= BASE.filas && filas.some(function (b) { var f = T.fecha(b.fecha); return f && f >= corte; });
  };

  var CTX = T.montar({
    clave: "proyectos", hojas: HOJAS, base: BASE,
    nombre: "Tablero de proyectos",
    nombresPestanas: ["¿Cómo vamos?", "¿Dónde están?", "¿Qué los frena?", "¿Por qué se hacen?", "Bitácora", "Proyecto por proyecto"],
    tonos: [{ c: "#C77D2E", t: "#FCF4EA" }, { c: "#2E8B8B", t: "#EDF7F7" }, { c: "#C0392B", t: "#FBEFEE" }, { c: "#8E5BA6", t: "#F7F1FA" },
            { c: "#2F6FA8", t: "#EFF5FB" }, { c: "#B04A6E", t: "#FBF0F4" }],
    mapear: mapear,
    filtros: [
      { campo: "regional", todos: "Todas", cascada: true },
      { campo: "deptoTxt", todos: "Todos", cascada: true },
      { campo: "tipoProy", todos: "Todos" },
      { campo: "ofDes", todos: "Todas", bonito: function (v) { return bonitoTxt(v); } },
      { campo: "reqTxt", todos: "Todos" },
      { campo: "semTxt", todos: "Todos", orden: function (a, b) { var o = SEMS.map(function (s) { return s.l; }); return o.indexOf(a) - o.indexOf(b); } },
      { campo: "estT", todos: "Todos", bonito: function (v) { return v === "Vencido" ? "Fuera de ANS" : v; },
        orden: function (a, b) { return ORDEN_T.indexOf(a) - ORDEN_T.indexOf(b); } }
    ],
    pintar: { 1: tab1, 2: tab2, 3: tab3, 4: tab4, 5: tab5, 6: tab6 },
    alcance: function (f, total) {
      return "Viendo " + mil(f.length) + " de " + mil(total) + " proyectos · " + mil(bitDe(f).length) + " registros de bitácora";
    },
    exportar: {
      archivo: "proyectos-dep.csv",
      cols: [{ k: "cod", t: "Código" }, { k: "regional", t: "Regional" }, { k: "deptoTxt", t: "Departamento" }, { k: "muni", t: "Municipio" },
             { k: "pob", t: "Población activa" }, { k: "origen", t: "Origen" }, { k: "modelo", t: "Modelo actual" }, { k: "ofDes", t: "Oficina a desarrollar" },
             { k: "tipoProy", t: "Tipo de proyecto" }, { k: "proyecto", t: "Proyecto a desarrollar" }, { k: "reqTxt", t: "Requerimiento de ente" },
             { k: "reqEnt", t: "Entidad" }, { k: "reqAnio", t: "Año del requerimiento" }, { k: "avPct", t: "Avance total (%)" }, { k: "semTxt", t: "Semáforo" },
             { k: "proxTxt", t: "Próximo hito" }, { k: "proxResp", t: "Responsable" }, { k: "diasH", t: "Días en el hito" }, { k: "ans", t: "ANS (días)" },
             { k: "estT", t: "Estado del tiempo" }, { k: "estOf", t: "Estado de la oficina" }, { k: "fUlt", t: "Último seguimiento" }, { k: "ultTxt", t: "Qué se registró" }]
    }
  });
  window.PRY_DEP = { ctx: CTX, fases: function () { return FASES; }, hitos: function () { return HITOS; }, bitacora: function () { return BIT; } };
})();
