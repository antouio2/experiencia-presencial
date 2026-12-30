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
    analista: ["ANALISTA RESPONSABLE"],
    arquitecto: ["ARQUITECTO RESPONSBABLE", "ARQUITECTO RESPONSABLE"],
    fIni:     ["FECHA DE INICIO (Comité de Compras)", "FECHA DE INICIO"],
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

  var CORTAS = ["Inicio", "Aprobaciones", "Contrato", "Adecuación", "Dotación", "Operación"];
  function persona(v) { return titulo(sinTel(v)).replace(/[\s·.\-–]+$/, "") || "Sin dato"; }
  function modelo(v) { v = norm(v); return !v ? 0 : v.indexOf("OFICINA") >= 0 ? 1 : v.indexOf("FUNCIONAL") >= 0 ? 2 : v.indexOf("NO RESOLUTIVO") >= 0 ? 4 : v.indexOf("RESOLUTIVO") >= 0 ? 3 : 0; }
  function lugar(v) {
    v = norm(v); function t(x) { return v.indexOf(x) >= 0; }
    return t("SIN ATENCI") ? "Sin atención (plaza sin contratar)" : t("LOCAL NUEVO") ? "Local nuevo de Nueva EPS" : t("LOCAL NEPS") ? "Oficina de Nueva EPS" : t("IPS") ? "IPS" :
      t("DUENO") || t("DUEÑO") || t("PRESTADOR") ? "Local del dueño o prestador" : t("CASA") ? "Casa" : t("ANFITRI") || t("SUPERNUMER") || t("CUBRIENDO") ? "Anfitrión o supernumerario" :
      t("CONTINGENCIA") ? "Plan de contingencia" : "Otro o sin dato";
  }

  function mapear(tablas) {
    /* ---- hitos ---- */
    /* los hitos sin peso ni tiempo (todavía «pendiente definir») no cuentan, igual que en el Excel */
    HITOS = leer(tablas.hitos || [], COLS_HIT).filter(function (h) { return T.limpio(h.hito) && (nPct(h.peso) != null || nPct(h.ans) != null); }).map(function (h, i) {
      return { orden: parseInt(h.orden, 10) || i + 1, cod: T.limpio(h.cod) || codHito(h.hito), fase: T.limpio(h.fase), hito: T.sinMarca(h.hito),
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
      f.nombre = T.limpio(f.fase.replace(/^Fase\s*\d+\s*(\([^)]*\))?\s*·?\s*/i, "")) || f.fase;
      f.corta = CORTAS[f.n - 1] || f.nombre;
    });
    var ultimaFase = FASES[FASES.length - 1];

    /* ---- bitácora ---- */
    BIT = leer(tablas.bitacora || [], COLS_BIT).map(function (b, i) {
      return { i: i, n: parseInt(b.n, 10) || i + 1, fecha: T.fecha(b.fecha), cod: T.limpio(b.cod).toUpperCase(), fase: T.limpio(b.fase),
               hito: T.sinMarca(b.hito), hc: codHito(b.hito), sumar: nPct(b.sumar), acum: nPct(b.acum), obs: T.sinMarca(b.obs), quien: T.limpio(b.quien) };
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
      o.analista = persona(p.analista); o.arquitecto = persona(p.arquitecto);
      o.modHoy = modelo(p.modelo); o.modFut = modelo(p.ofDes);
      o.hTh = norm(p.th) === "SI" ? 1 : /^AVANCE/.test(norm(p.th)) ? 2 : 3;
      o.hCon = norm(p.contrato) === "SI" ? 1 : 3; o.hNet = norm(p.internet) === "SI" ? 1 : 3;
      o.hPc = norm(p.compu) === "SI" || norm(p.compu).indexOf("CORPORATIVO") >= 0 ? 1 : 3;
      o.lugar = lugar(p.capac); o.lugarG = LUGARES.filter(function (l) { return l[0] === o.lugar; })[0][1];
      o.planMej = norm(o.reqQue).indexOf("PLAN DE MEJORA") >= 0;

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
      var fx = prox ? FASES.filter(function (x) { return x.fase === prox.fase; })[0] : null;
      o.faseN = fx ? fx.n : 0; o.faseCorta = fx ? fx.corta : "";
      /* inicio: el del comité de compras o, si falta, el primer registro */
      var pri = null; rows.forEach(function (b) { if (b.fecha && (!pri || b.fecha < pri)) pri = b.fecha; });
      o.fIni = T.fecha(p.fIni) || pri; o.fPri = pri;
      /* días en cada fase: hasta su último registro; en la fase actual, hasta hoy */
      var hastaF = pri;
      o.dFase = FASES.map(function (x) {
        if (!pri) return 0;
        var de = rows.filter(function (b) { return b.fecha && parseInt((b.fase.match(/\d+/) || [])[0], 10) === x.n; });
        if (!de.length) return 0;
        var fin = o.faseN === x.n ? hoy : de.reduce(function (m, b) { return b.fecha > m ? b.fecha : m; }, de[0].fecha);
        if (fin <= hastaF) return 0;
        var n = T.dias(hastaF, fin); hastaF = fin; return n;
      });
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

  /* ============================================================
     VISTA GERENCIAL (tablero de control gerencial del Excel)
     ============================================================ */
  var MODELOS = [
    { k: 4, hoy: "Hoy: PAA no resolutivo", l: "PAA no resolutivo (PAA)", c: "#9AA6B6" },
    { k: 2, hoy: "Hoy: Punto Funcional", l: "Punto Funcional (PAF)", c: "#00A6A5" },
    { k: 1, hoy: "Hoy: Oficina de Atención", l: "Oficina de Atención (OAA)", c: "#E65404" },
    { k: 3, hoy: "Hoy: PAA Resolutivo", l: "PAA Resolutivo (PAA-R)", c: "#132847" }
  ];
  var ETAPAS = [["Inicio", 1], ["Planeación", 1], ["Ejecución", 3], ["Cierre", 1]];
  var TONO_TIPO = ["#132847", "#00A6A5", "#E65404", "#683065", "#2F6FA8", "#AB1036"];

  /* ---- ¿qué vamos a hacer? ---- */
  function tabContexto(f, ctx) {
    var n = f.length, op = cuenta(f, function (d) { return d.opera; }), req = f.filter(function (d) { return d.req; });
    var pob = f.reduce(function (s, d) { return s + d.pob; }, 0);
    T.kpis($("k7"), [
      { n: mil(n), t: "Proyectos", d: "de " + mil(ctx.datos().length) + " en la base", ico: "obra" },
      { n: mil(pob), t: "Afiliados impactados", d: "población activa de los municipios", c: "c", ico: "gente" },
      { n: pctTxt0(prom(f, function (d) { return d.avPct; })), t: "Avance general", d: "promedio de las 6 fases", c: "d", ico: "flecha" },
      { n: mil(op), t: "Oficinas que ya operan", d: Math.round(pct(op, n)) + "% de los proyectos", c: "b", ico: "check" },
      { n: mil(req.length), t: "Con requerimiento de entes", d: Math.round(pct(req.length, n)) + "% de los proyectos", c: "m", ico: "sello" }
    ]);
    $("tp7").innerHTML = grupos(f, "tipoProy").map(function (g, i) {
      var av = prom(g.f, function (d) { return d.avPct; });
      return '<div class="tp" style="--cc:' + TONO_TIPO[i % 6] + '"><small>' + esc(g.k) + "</small><b>" + mil(g.f.length) + "</b><span>" + mil(g.f.reduce(function (s, d) { return s + d.pob; }, 0)) +
        " afiliados</span><span>Avance promedio " + pctTxt0(av) + '</span><div class="av"><i style="width:' + av + '%"></i></div></div>';
    }).join("");
    pintarMapa("m7", ctx);
    T.apiladas($("a7"), MODELOS.map(function (m) {
      var g = f.filter(function (d) { return d.modHoy === m.k; }), p = {}; g.forEach(function (d) { p[d.modFut] = (p[d.modFut] || 0) + 1; });
      return { k: m.hoy, p: p, n: g.length };
    }).filter(function (x) { return x.n; }), [MODELOS[2], MODELOS[1], MODELOS[3], MODELOS[0]].map(function (m) { return { k: m.k, l: m.l, c: m.c }; }));
    var an = {}; req.forEach(function (d) { var y = parseInt(d.reqAnio, 10) || 0; if (y) an[y] = 1; });
    var la = Object.keys(an).map(Number).sort(), tope = Math.max.apply(null, la.concat([0])), eti = [], val = [];
    la = la.filter(function (y) { return y > tope - 2; });
    var antes = req.filter(function (d) { var y = parseInt(d.reqAnio, 10) || 0; return y && y <= tope - 2; }).length;
    if (antes) { eti.push((tope - 2) + " o antes"); val.push(antes); }
    la.forEach(function (y) { eti.push("Desde " + y); val.push(cuenta(req, function (d) { return parseInt(d.reqAnio, 10) === y; })); });
    var sinA = cuenta(req, function (d) { return !parseInt(d.reqAnio, 10); }); if (sinA) { eti.push("Sin año"); val.push(sinA); }
    eti.push("Sin requerimiento"); val.push(n - req.length);
    T.columnas($("col7"), { etiquetas: eti, barras: [{ n: "Proyectos", v: val, c: function (v, i) { return i === eti.length - 1 ? "#B9C2D0" : "#AB1036"; } }] });
    $("col7-t").textContent = mil(req.length) + " de " + mil(n) + " proyectos responden a un requerimiento.";
    T.apiladas($("a7b"), [["hTh", "Personal contratado"], ["hCon", "Contrato del local"], ["hPc", "Computador corporativo"], ["hNet", "Internet corporativo"]].map(function (h) {
      var p = {}; f.forEach(function (d) { p[d[h[0]]] = (p[d[h[0]]] || 0) + 1; }); return { k: h[1], p: p };
    }), [{ k: 1, l: "Listo", c: "#00A6A5" }, { k: 2, l: "En proceso", c: "#E0A030" }, { k: 3, l: "Falta", c: "#C3CCD9" }], { pie: function (x, t) { return mil(x.p[1] || 0) + "<small>de " + mil(t) + "</small>"; } });
  }
  function pintarMapa(id, ctx) {
    var fm = ctx.base(["deptoTxt"]), v = {}, tot = {}, sel = [];
    fm.forEach(function (d) { if (d.depMapa) { v[d.depMapa] = (v[d.depMapa] || 0) + 1; (tot[d.depMapa] = tot[d.depMapa] || []).push(d); } });
    if (ctx.filtro.deptoTxt) ctx.datos().forEach(function (d) { if (d.deptoTxt === ctx.filtro.deptoTxt && d.depMapa && sel.indexOf(d.depMapa) < 0) sel.push(d.depMapa); });
    T.mapa($(id), v, {
      sel: sel, escala: ["#E3F4F4", "#B5E1E0", "#7DCAC9", "#3FB3B2", "#0E7F86", "#132847"],
      etiqueta: function (val, dm) {
        var L = tot[dm] || []; if (!L.length) return "sin proyectos";
        return mil(L.length) + (L.length === 1 ? " proyecto" : " proyectos") + "<br>avance promedio " + pctTxt0(prom(L, function (d) { return d.avPct; })) + "<br>" + esc(L.map(function (d) { return d.muni; }).join(", "));
      },
      alClic: function (dm) { var r = null; ctx.datos().forEach(function (d) { if (d.depMapa === dm) r = d.deptoTxt; }); if (r) ctx.ponerFiltro("deptoTxt", r); }
    });
  }

  /* ---- ¿cómo avanzamos? ---- */
  function tabAvance(f) {
    var n = f.length;
    $("fs8").innerHTML = ETAPAS.map(function (e) { return '<div class="fs-g" style="grid-column:span ' + e[1] + '">' + e[0] + "</div>"; }).join("") + FASES.map(function (fa, i) {
      var v = prom(f, function (d) { return d.fases[i] * 100; }), aqui = cuenta(f, function (d) { return d.faseAct === fa.fase; });
      return '<div class="fs-c" style="--cc:' + TONO_FASE[i % 6] + '"><small>FASE ' + fa.n + "</small><p>" + esc(fa.nombre) + "</p><b>" + pctTxt0(v) + '</b><div class="av"><i style="width:' + v + '%"></i></div><em>' +
        mil(aqui) + (aqui === 1 ? " proyecto está aquí" : " proyectos están aquí") + "</em></div>";
    }).join("");
    var act = f.filter(function (d) { return d.prox; }), areas = grupos(act, "proxResp"), hitos = grupos(act, "proxTxt"), ord = f.slice().sort(function (a, b) { return b.avPct - a.avPct; });
    function tj(c, t, b, d) { return '<div class="tp" style="--cc:' + c + '"><small>' + t + '</small><b class="tx">' + esc(b) + "</b><span>" + d + "</span></div>"; }
    $("cl8").innerHTML = n ? (areas[0] ? tj("#AB1036", "Quién tiene la gestión", areas[0].k, "tiene el próximo paso de " + mil(areas[0].f.length) + " de " + mil(n) + " proyectos") : "") +
      (hitos[0] ? tj("#E65404", "El paso que más proyectos esperan", hitos[0].k, mil(hitos[0].f.length) + (hitos[0].f.length === 1 ? " proyecto está" : " proyectos están") + " en este hito") : "") +
      tj("#2E8B57", "El más adelantado", ord[0].muni, pctTxt0(ord[0].avPct) + " de avance total") + tj("#683065", "Requiere atención", ord[n - 1].muni, pctTxt0(ord[n - 1].avPct) + " de avance total") : "";
    T.barras($("b8"), areas.map(function (g) { return { k: g.k, v: g.f.length }; }), "#AB1036");
    T.barras($("b8b"), grupos(f, "regional").map(function (g) { return { k: g.k, v: prom(g.f, function (d) { return d.avPct; }) }; }).sort(function (a, b) { return b.v - a.v; }), "#00A6A5", pctTxt0, { max: 100 });
    T.dona($("d8"), [["Operando sin pendientes", "#2E8B57"], ["Operando con pendientes", "#E0A030"], ["Aún no opera", "#C3CCD9"]].map(function (x) {
      return { l: x[0], v: cuenta(f, function (d) { return d.estOf === x[0]; }), c: x[1] }; }), "oficinas");
    var niv = [["0% a 25%", -1, 25], ["26% a 50%", 25, 50], ["51% a 75%", 50, 75], ["76% a 99%", 75, 99.99], ["100%", 99.99, 101]], ton = ["#C3CCD9", "#8FA3BC", "#4E6D94", "#1F4A7F", "#2E8B57"];
    T.columnas($("col8"), { etiquetas: niv.map(function (x) { return x[0]; }), barras: [{ n: "Proyectos", c: function (v, i) { return ton[i]; },
      v: niv.map(function (x) { return cuenta(f, function (d) { return d.avPct > x[1] && d.avPct <= x[2]; }); }) }] });
  }

  /* ---- Gantt ---- */
  function claro(c) { return "color-mix(in srgb," + c + " 28%,#fff)"; }
  var ABIERTOS = null;
  function tabCrono(f) {
    var g = f.filter(function (d) { return d.fIni; }).sort(function (a, b) { return b.avance - a.avance; });
    var dur = FASES.map(function (fa) { return fa.hitos.reduce(function (s, h) { return s + (h.ans || 0); }, 0); }), tot = dur.reduce(function (s, x) { return s + x; }, 0);
    $("ley9").innerHTML = FASES.map(function (fa, i) { return '<span><i style="background:' + TONO_FASE[i % 6] + '"></i>F' + fa.n + " · " + esc(fa.corta) + "</span>"; }).join("") +
      '<span><i class="ln" style="border-color:#AB1036"></i>Hoy</span><span>Color pleno: avanzado · color suave: por hacer</span>';
    if (!g.length) { $("cr9").innerHTML = '<p class="sub">Los proyectos de esta selección no tienen fecha de inicio ni registros.</p>'; return; }
    var mas = function (x, n) { var y = new Date(x); y.setDate(y.getDate() + Math.round(n)); return y; };
    var d0 = new Date(Math.min.apply(null, g.map(function (d) { return +d.fIni; }))), d1 = mas(new Date(Math.max.apply(null, g.map(function (d) { return +d.fIni; }))), tot);
    if (!ABIERTOS) { ABIERTOS = {}; ABIERTOS[g[0].cod] = true; }
    var caja = $("cr9");
    caja.onclick = function (e) {
      var b = e.target.closest(".cr-ab"); if (!b) return; e.stopPropagation();
      var w = caja.querySelector(".cr-w"), x = w.scrollLeft, k = b.getAttribute("data-ab"); ABIERTOS[k] = !ABIERTOS[k]; tabCrono(f); caja.querySelector(".cr-w").scrollLeft = x;
    };
    T.cronograma($("cr9"), { clase: "cr-gantt",
      desde: d0, hasta: d1, izq: "Proyecto", der: ["Avance", "Fase actual", "Hitos por cerrar", "Oficina"], anchoDer: [58, 92, 62, 112],
      filas: [].concat.apply([], g.map(function (d) {
        var a = d.fIni, bs = [], fases = [];
        FASES.forEach(function (fa, i) {
          var z = mas(a, dur[i]), m = new Date(+a + (z - a) * d.fases[i]), t = "<b>" + esc(d.muni) + "</b>" + esc(fa.corto + " · " + fa.nombre) + "<br>" + pctTxt0(d.fases[i] * 100) + " avanzado · calculado: " + T.fechaTxt(a) + " a " + T.fechaTxt(z);
          var par = [{ a: a, b: z, c: claro(TONO_FASE[i % 6]), tip: t }, { a: a, b: m, c: TONO_FASE[i % 6], tip: t }];
          bs.push(par[0], par[1]);
          fases.push({ sub: true, t: "F" + fa.n + " · " + fa.corta, s: mil(dur[i]) + " días de ANS", barras: par, der: [pctTxt0(d.fases[i] * 100), "", "", ""] });
          a = z;
        });
        var fila = { id: d.cod, t: d.muni, s: d.deptoTxt, barras: bs, abre: !!ABIERTOS[d.cod],
          der: ["<b>" + pctTxt0(d.avPct) + "</b>", esc(d.faseN ? "Fase " + d.faseN + " · " + d.faseCorta : "Terminado"), mil(d.pendTodos.length), '<span class="pill ' + (!d.opera ? "gr" : d.pend.length ? "al" : "ok") + '" style="white-space:normal">' + esc(d.estOf) + "</span>"] };
        return ABIERTOS[d.cod] ? [fila].concat(fases) : [fila];
      }))
    });
    $("cr9-n").textContent = "Cada fase dura la suma de los tiempos máximos (ANS) de sus hitos, " + mil(tot) + " días en total, puestas una tras otra; en la práctica varias se traslapan. Son fechas calculadas, no fechas reales de cada fase. Empieza en la fecha de inicio (Comité de Compras) de la lista de proyectos; si está vacía, en el primer registro de la bitácora.";
  }

  /* ============================================================
     VISTA OPERATIVA (tablero de control operativo del Excel)
     ============================================================ */
  var PARTES_D = [{ k: "det", l: "Detenidos (ANS vencido)", c: "#C0392B" }, { k: "dia", l: "Al día", c: "#00A6A5" }];
  function detenidos(f) { var p = { det: 0, dia: 0 }; f.forEach(function (d) { if (d.vencido) p.det++; else p.dia++; }); return p; }
  function pieAv(gs) { return function (x, t) { var g = gs.filter(function (y) { return y.k === x.k; })[0]; return mil(t) + "<small>" + pctTxt0(prom(g.f, function (d) { return d.avPct; })) + " de avance</small>"; }; }
  function apilaDet(id, gs) { T.apiladas($(id), gs.map(function (g) { return { k: g.k, p: detenidos(g.f) }; }), PARTES_D, { pie: pieAv(gs) }); }
  function estD(d) { return d.prox ? '<span class="pill ' + (d.vencido ? "ma" : "ok") + '">' + (d.vencido ? "Detenido" : "Al día") + "</span>" : '<span class="pill ok">Terminado</span>'; }
  function diasAns(d) { return d.diasH == null ? "—" : mil(d.diasH) + (d.ans != null ? " / " + mil(d.ans) : ""); }
  /* cols: [[título, fn, clase]] */
  function tablaP(id, f, cols, vacio) {
    $(id).innerHTML = "<tr><th>Código</th><th>Oficina</th>" + cols.map(function (c) { return "<th" + (c[2] ? ' class="' + c[2] + '"' : "") + ">" + c[0] + "</th>"; }).join("") + '<th class="num">Avance</th></tr>' +
      (f.map(function (d) {
        return '<tr data-cod="' + esc(d.cod) + '"><td>' + esc(d.cod) + "</td><td>" + esc(d.muni) + " (" + esc(d.deptoTxt) + ")</td>" + cols.map(function (c) { return "<td" + (c[2] ? ' class="' + c[2] + '"' : "") + ">" + c[1](d) + "</td>"; }).join("") +
          '<td class="num">' + pctTxt0(d.avPct) + "</td></tr>";
      }).join("") || '<tr><td colspan="' + (cols.length + 3) + '">' + (vacio || "Sin proyectos en la selección.") + "</td></tr>");
  }

  /* ---- ¿quién los lleva? ---- */
  function tabQuien(f) {
    var hay = f.some(function (d) { return d.analista !== "Sin dato" || d.arquitecto !== "Sin dato"; });
    $("sin10").classList.toggle("oculto", hay); $("con10").classList.toggle("oculto", !hay);
    if (!hay) return;
    var an = grupos(f, "analista"), ar = grupos(f, "arquitecto");
    function lider(g) { return g.slice().sort(function (a, b) { return prom(b.f, function (d) { return d.avPct; }) - prom(a.f, function (d) { return d.avPct; }); })[0]; }
    T.kpis($("k10"), [
      { n: esc(an[0].k), t: "Analista con más proyectos", d: mil(an[0].f.length) + " a cargo", ico: "gente" },
      { n: esc(ar[0].k), t: "Arquitecto con más proyectos", d: mil(ar[0].f.length) + " a cargo", c: "c", ico: "obra" },
      { n: esc(lider(an).k), t: "Mayor avance promedio (analista)", d: pctTxt0(prom(lider(an).f, function (d) { return d.avPct; })), c: "ok" },
      { n: esc(lider(ar).k), t: "Mayor avance promedio (arquitecto)", d: pctTxt0(prom(lider(ar).f, function (d) { return d.avPct; })), c: "ok" }
    ]);
    apilaDet("a10", an); apilaDet("a10b", ar);
    tablaP("t10", f.slice().sort(function (a, b) { return a.analista.localeCompare(b.analista) || b.vencido - a.vencido || a.avPct - b.avPct; }), [
      ["Analista", function (d) { return esc(d.analista); }], ["Arquitecto", function (d) { return esc(d.arquitecto); }], ["Coordinador", function (d) { return esc(d.coord || "—"); }],
      ["Próximo hito", function (d) { return esc(d.proxTxt); }, "ancho"], ["Estado", estD]]);
  }

  /* ---- ¿con qué trabajan? ---- */
  var LUGARES = [["Oficina de Nueva EPS", 0], ["Local nuevo de Nueva EPS", 0], ["IPS", 1], ["Local del dueño o prestador", 1], ["Casa", 1], ["Anfitrión o supernumerario", 1], ["Plan de contingencia", 1], ["Sin atención (plaza sin contratar)", 2], ["Otro o sin dato", 2]];
  var GRUPO_L = ["En oficinas de Nueva EPS", "En otros lugares", "Sin atención o sin dato"], TONO_L = ["#00A6A5", "#E0A030", "#C3CCD9"];
  function herr(v) { v = norm(v); return v === "CORPORATIVO" ? "c" : v === "PERSONAL" ? "p" : v === "DE PRESTADOR" ? "d" : "s"; }
  function tabTrabajo(f) {
    var con = f.filter(function (d) { return d.hTh === 1; }), gl = [0, 0, 0]; f.forEach(function (d) { gl[d.lugarG]++; });
    T.kpis($("k11"), [
      { n: mil(con.length), t: "Con personal contratado", d: "de " + mil(f.length) + " proyectos (" + Math.round(pct(con.length, f.length)) + "%)", ico: "gente" },
      { n: mil(cuenta(con, function (d) { return herr(d.tCompu) === "c"; })), t: "Con computador corporativo", d: "de los que tienen personal", c: "c" },
      { n: mil(cuenta(con, function (d) { return herr(d.tInternet) === "c"; })), t: "Con internet corporativo", d: "de los que tienen personal", c: "d" },
      { n: mil(gl[2]), t: "Sin atención", d: "plaza sin contratar o sin dato", c: gl[2] ? "b" : "ok", ico: "alerta" }
    ]);
    T.dona($("d11"), grupos(f, "th").map(function (g, i) { return { l: g.k === "Sí" ? "Contratado" : g.k, v: g.f.length, c: g.k === "Sí" ? "#00A6A5" : ["#E0A030", "#AB1036", "#9AA6B6"][(i + 2) % 3] }; }), "proyectos");
    T.apiladas($("a11"), [["Computador", "tCompu"], ["Internet", "tInternet"]].map(function (h) { var p = {}; con.forEach(function (d) { var k = herr(d[h[1]]); p[k] = (p[k] || 0) + 1; }); return { k: h[0], p: p }; }),
      [{ k: "c", l: "Corporativo", c: "#00A6A5" }, { k: "p", l: "Personal", c: "#E0A030" }, { k: "d", l: "De prestador", c: "#683065" }, { k: "s", l: "Sin", c: "#C3CCD9" }]);
    T.barras($("b11"), LUGARES.map(function (l) { return { k: l[0], v: cuenta(f, function (d) { return d.lugar === l[0]; }), c: TONO_L[l[1]] }; }).filter(function (x) { return x.v; }), "#00A6A5");
    $("b11-t").textContent = GRUPO_L.map(function (g, i) { return mil(gl[i]) + " " + g.toLowerCase().replace("nueva eps", "Nueva EPS"); }).join(" · ") + ".";
    tablaP("t11", f.slice().sort(function (a, b) { return a.lugarG - b.lugarG || a.lugar.localeCompare(b.lugar) || a.cod.localeCompare(b.cod); }), [
      ["Dónde trabaja", function (d) { return esc(d.lugar); }], ["Descripción registrada", function (d) { return esc(bonitoTxt(d.capac) || "—"); }, "ancho"], ["Talento humano", function (d) { return esc(d.th === "Sí" ? "Contratado" : d.th); }],
      ["Computador", function (d) { return esc(bonitoTxt(d.tCompu) || "—"); }], ["Internet", function (d) { return esc(bonitoTxt(d.tInternet) || "—"); }], ["Contrato de local", function (d) { return esc(d.contrato); }]]);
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
    pintarMapa("m2", ctx);
    apilaDet("a2d", grupos(f, "deptoTxt"));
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
    var gf = FASES.map(function (fa) { return { k: fa.corto + " · " + fa.corta, f: act.filter(function (d) { return d.faseAct === fa.fase; }) }; });
    T.apiladas($("a3f"), gf.map(function (g) { return { k: g.k, p: detenidos(g.f) }; }), PARTES_D, { pie: function (x, t) { var i = gf.map(function (g) { return g.k; }).indexOf(x.k); return mil(t) + "<small>" + pctTxt0(prom(f, function (d) { return d.fases[i] * 100; })) + " de avance</small>"; } });
    tablaP("t3", act.slice().sort(function (a, b) { return b.vencido - a.vencido || b.exceso - a.exceso || a.proxResp.localeCompare(b.proxResp); }), [
      ["Fase", function (d) { return "F" + d.faseN + " · " + esc(d.faseCorta); }], ["Hito detenido", function (d) { return esc(d.proxTxt); }, "ancho"], ["Área que debe gestionar", function (d) { return esc(d.proxResp); }],
      ["Días / ANS", diasAns, "num"], ["Estado", estD]]);
  }

  /* ===================== 4. ¿POR QUÉ SE HACEN? ===================== */
  function tab4(f) {
    var req = f.filter(function (d) { return d.req; });
    var ent = T.agrupar(req, function (d) { return d.reqEnt && norm(d.reqEnt) !== "NO APLICA" ? bonitoTxt(d.reqEnt).replace("Suspersalud", "Supersalud") : "Sin entidad registrada"; });
    var org = T.agrupar(f, "origen");
    T.kpis($("k4"), [
      { n: org[0] ? esc(org[0].k) : "—", t: "Origen más frecuente", d: org[0] ? mil(org[0].v) + " de " + mil(f.length) + " proyectos" : "", ico: "bandera" },
      { n: mil(req.length), t: "Con requerimiento de ente", d: Math.round(pct(req.length, f.length)) + "% de los proyectos", c: "c", ico: "sello" },
      { n: ent[0] ? esc(ent[0].k) : "—", t: "Quien más solicita", d: ent[0] ? mil(ent[0].v) + " requerimientos" : "", c: "d" },
      { n: mil(cuenta(f, function (d) { return d.planMej; })), t: "Asociados a un plan de mejora", d: "de la Superintendencia", c: "m", ico: "alerta" }
    ]);
    T.dona($("d4"), org.map(function (x, i) { return { l: x.k, v: x.v, c: T.PALETA[i % T.PALETA.length] }; }), "proyectos");
    T.barras($("b4"), T.agrupar(f, "tipoProy"), "#8E5BA6");
    T.barras($("b4b"), T.agrupar(f, function (d) { var m = MODELOS.filter(function (x) { return x.k === d.modFut; })[0]; return m ? m.l : bonitoTxt(d.ofDes); }), "#2F6FA8");
    T.barras($("b4c"), ent.slice(0, 10), "#C77D2E");
    /* lo que se solicita: se excluye «NO APLICA», igual que en el Excel */
    var sol = f.filter(function (d) { return d.reqQue && norm(d.reqQue) !== "NO APLICA"; });
    T.barras($("b4d"), T.agrupar(sol, function (d) { return bonitoTxt(d.reqQue); }).map(function (x) { return { k: x.k, v: x.v, c: norm(x.k).indexOf("PLAN DE MEJORA") >= 0 ? "#C0392B" : "#2F6FA8" }; }), "#2F6FA8");
    var lst = sol.slice().sort(function (a, b) { return b.planMej - a.planMej || String(b.reqAnio).localeCompare(String(a.reqAnio)) || a.cod.localeCompare(b.cod); });
    $("t4").innerHTML = "<tr><th>Código</th><th>Municipio</th><th>Qué solicita</th><th>Entidad</th><th>Año</th><th>Tipo</th><th class=\"num\">Avance</th></tr>" +
      (lst.map(function (d) {
        return '<tr data-cod="' + esc(d.cod) + '"><td>' + esc(d.cod) + "</td><td>" + esc(d.muni) + '</td><td class="ancho" title="' + esc(d.reqQue) + '">' + esc(d.reqQue) + '</td><td class="ancho" title="' + esc(d.reqEnt) + '">' + esc(d.reqEnt) +
          "</td><td>" + esc(d.reqAnio) + '</td><td><span class="pill ' + (d.planMej ? "ma" : "gr") + '">' + (d.planMej ? "Plan de mejora" : "Requerimiento") + '</span></td><td class="num">' + pctTxt0(d.avPct) + "</td></tr>";
      }).join("") || '<tr><td colspan="7">Sin requerimientos en la selección.</td></tr>');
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
    var lt = f.filter(function (d) { return d.fPri; }).sort(function (a, b) { return a.fPri - b.fPri || a.cod.localeCompare(b.cod); });
    var totD = function (d) { return d.dFase.reduce(function (s, x) { return s + x; }, 0); };
    T.apiladas($("a5"), lt.map(function (d) { var p = {}; d.dFase.forEach(function (x, i) { p[i] = x; }); return { k: d.cod + " · " + d.muni, p: p }; }),
      FASES.map(function (fa, i) { return { k: i, l: fa.corto + " · " + fa.corta, c: TONO_FASE[i % 6] }; }), { pie: function (x, t) { return mil(t) + " días"; } });
    $("a5-t").textContent = lt.length ? "Días desde el primer registro de la bitácora de cada proyecto. En promedio un proyecto lleva " + mil(prom(lt, totD)) + " días." : "";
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
        { k: "proxTxt", t: "Próximo hito", w: true }, { k: "proxResp", t: "Responsable" }, { k: "analista", t: "Analista" }, { k: "arquitecto", t: "Arquitecto" },
        { k: "diasH", t: "Días / ANS", n: true, f: function (v, d) { return v == null ? "—" : mil(v) + (d.ans != null ? " de " + mil(d.ans) : ""); } },
        { k: "estT", t: "Tiempo", f: function (v) { return '<span class="pill ' + (PILL_T[v] || "gr") + '">' + esc(v === "Vencido" ? "Fuera de ANS" : v) + "</span>"; } },
        { k: "estOf", t: "Oficina" },
        { k: "fUlt", t: "Último seguimiento" }, { k: "ultTxt", t: "Qué se registró", w: true }
      ],
      buscar: function (d) { return norm([d.cod, d.muni, d.deptoTxt, d.regional, d.tipoProy, d.ofDes, d.proxTxt, d.proxResp, d.analista, d.arquitecto, d.proyecto, d.ultTxt].join(" ")); }
    });
    pintarTabla(f);
    if (!tab6.ok) {
      tab6.ok = true;
      $("tb6").addEventListener("click", function (e) {
        var tr = e.target.closest("tr"); if (!tr || !tr.firstChild) return;
        fichaDe(tr.firstChild.textContent);
      });
      $("fi-todas").addEventListener("click", function () {
        var l = CTX.base().slice().sort(function (a, b) { return a.cod.localeCompare(b.cod); }); if (l.length) imprimirFichas(l);
      });
    }
    $("fi-todas").textContent = "Imprimir " + mil(f.length) + (f.length === 1 ? " ficha" : " fichas");
  }

  /* ---- ficha técnica de un proyecto (igual a la hoja «Ficha técnica» del Excel) ---- */
  function fichaDe(cod) {
    cod = T.limpio(cod).toUpperCase();
    var d = CTX.datos().filter(function (x) { return x.cod === cod; })[0]; if (d) abrirFicha(d);
  }
  /* cualquier fila o barra con data-cod abre la ficha */
  document.addEventListener("click", function (e) {
    var x = e.target.closest && e.target.closest(".ver-ficha [data-cod]"); if (x) fichaDe(x.getAttribute("data-cod"));
  });

  /* ---- ficha para imprimir o guardar en PDF: una hoja carta por proyecto ---- */
  function etapas(fa, d) {      /* junta los hitos seguidos que comparten nombre («Aprobación de CDP · …») */
    var g = [];
    fa.hitos.forEach(function (h) {
      var n = T.limpio(h.hito.split("·")[1] || h.hito).replace(/^./, function (x) { return x.toUpperCase(); }), u = g[g.length - 1];
      if (!u || u.n !== n) { u = { n: n, l: [] }; g.push(u); }
      u.l.push(h);
    });
    return g.map(function (x) {
      var w = 0, s = 0, ok = 0; x.l.forEach(function (h) { var v = d.pctH[h.cod] || 0; w += h.peso || 0; s += (h.peso || 0) * v; if (v >= 100) ok++; });
      return { n: x.n, t: x.l.length, ok: ok, v: w ? s / w : ok / x.l.length * 100 };
    });
  }
  function fichaImpresa(d) {
    function c(t, v) { return "<div><span>" + esc(t) + "</span><b>" + esc(v == null || v === "" ? "—" : v) + "</b></div>"; }
    function tono(v) { return v >= 100 ? "#1D7A46" : v > 0 ? "#B5791A" : "#7A8AA0"; }
    var regs = BIT.filter(function (b) { return b.cod === d.cod; });
    var ult = FASES.map(function (fa, i) {
      var u = null; regs.forEach(function (b) { if (parseInt((b.fase.match(/\d+/) || [])[0], 10) === fa.n && b.fecha && (!u || b.fecha >= u.fecha)) u = b; });
      return '<tr><td class="f" style="background:' + TONO_FASE[i % 6] + '">F' + fa.n + "<br>" + esc(fa.corta) + "</td><td>" + (u ? T.fechaTxt(u.fecha) : "—") + "</td><td>" + (u ? "<b>" + esc(u.hito) + "</b>" + (u.hito && u.obs ? "<br>" : "") + esc(u.obs) : "Sin registros") +
        "</td><td>" + esc(u ? u.quien : "") + '</td><td class="n">' + (u && u.acum != null ? mil(u.acum) + "%" : "—") + "</td></tr>";
    }).join("");
    return '<section class="fp' + (ult.length > 1900 ? " densa" : "") + '"><header><div><small>FICHA TÉCNICA DEL PROYECTO</small><h1>' + esc(d.cod) + " · " + esc(d.muni) + "</h1><p>" + esc(d.deptoTxt) + " · Regional " + esc(d.regional) + (d.proyecto ? " · " + esc(bonitoTxt(d.proyecto)) : "") +
      '</p></div><div class="d"><b>' + pctTxt0(d.avPct) + "</b><span>avance total</span><span>Corte: " + T.fechaTxt(T.hoy()) + "</span></div></header>" +
      '<div class="g">' + c("Población activa", mil(d.pob)) + c("Origen del proyecto", bonitoTxt(d.origen)) + c("Tipo de proyecto", d.tipoProy) + c("Modelo actual", bonitoTxt(d.modelo)) + c("Oficina a desarrollar", bonitoTxt(d.ofDes)) +
        c("Visitas mes / día", (d.visMes != null ? mil(d.visMes) : "—") + " / " + (d.visDia != null ? mil(d.visDia) : "—")) +
        c("¿Requerimiento de ente?", d.req ? "Sí" : "No") + c("Qué solicita", bonitoTxt(d.reqQue)) + c("Entidad", d.reqEnt) + c("Año de solicitud", d.reqAnio) + c("¿Talento humano contratado?", d.th) + c("¿Contrato de local?", d.contrato) +
        c("Capacidades actuales", bonitoTxt(d.capac)) + c("Internet en el punto", bonitoTxt(d.tInternet) || d.internet) + c("Computador en el punto", bonitoTxt(d.tCompu) || d.compu) + c("Analista", d.analista) + c("Arquitecto", d.arquitecto) + c("Coordinador", d.coord) + "</div>" +
      '<div class="g e">' + c("Próximo hito", d.proxTxt) + c("Responsable", d.proxResp) + c("Días / tiempo máximo", d.diasH == null ? "—" : mil(d.diasH) + (d.ans != null ? " de " + mil(d.ans) + " días" : " días")) +
        c("Estado del tiempo", d.estT === "Vencido" ? "Fuera de ANS" : d.estT) + c("Estado de la oficina", d.estOf) + c("Hitos pendientes F1 a F5", mil(d.pendTodos.length)) + "</div>" +
      "<h2>Ruta del proyecto · avance por fase y por etapa</h2><div class=\"r\">" + FASES.map(function (fa, i) {
        return '<div class="x"><div class="t" style="background:' + TONO_FASE[i % 6] + '"><b>' + fa.n + " · " + esc(fa.nombre) + "</b><b>" + pctTxt0(d.fases[i] * 100) + "</b></div>" + etapas(fa, d).map(function (e) {
          return "<p><span>" + esc(e.n) + (e.t > 1 ? " · " + e.ok + "/" + e.t : "") + '</span><i><u style="width:' + e.v + "%;background:" + TONO_FASE[i % 6] + '"></u></i><b style="color:' + tono(e.v) + '">' + pctTxt0(e.v) + "</b></p>"; }).join("") + "</div>";
      }).join("") + '</div><h2>Último seguimiento de cada fase</h2><table><tr><th>Fase</th><th>Fecha</th><th>Hito y observación</th><th>Registró</th><th class="n">Avance</th></tr>' + ult + "</table>" +
      "<footer>Dirección de Experiencia Presencial · Nueva EPS · Fuente: lista de proyectos y bitácora. Cada etapa agrupa hitos (n/m = hitos cerrados).</footer></section>";
  }
  function imprimirFichas(lista) {
    var caja = $("pr-fichas"), tit = document.title, est = document.createElement("style"), dlg = $("ficha"), abierta = dlg.open;
    caja.innerHTML = lista.map(fichaImpresa).join("");
    est.textContent = "@page{size:letter portrait;margin:9mm}";
    document.head.appendChild(est);
    document.title = lista.length === 1 ? "Ficha " + lista[0].cod + " " + lista[0].muni : "Fichas de proyectos (" + lista.length + ")";   /* nombre sugerido del PDF */
    if (abierta) dlg.close();
    document.body.classList.add("pr-ficha");
    window.addEventListener("afterprint", function fin() {
      window.removeEventListener("afterprint", fin);
      document.body.classList.remove("pr-ficha"); est.remove(); document.title = tit; caja.innerHTML = "";
      if (abierta && dlg.showModal) dlg.showModal();
    });
    setTimeout(function () { window.print(); }, 80);
  }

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
      '<div class="fi-der"><span>Corte: ' + T.fechaTxt(hoy) + '</span><button class="btn pri" id="fi-p" type="button">Imprimir o guardar PDF</button><button class="btn" id="fi-x" type="button">Cerrar</button></div></div>' +
      '<div class="fi-cols"><div><h4>Datos del proyecto</h4><div class="fi-g">' +
        dato("Población activa", d.pob != null ? mil(d.pob) : "") + dato("Origen del proyecto", bonitoTxt(d.origen)) +
        dato("¿Req. de ente?", d.req ? "Sí" : "No") + dato("Modelo actual", bonitoTxt(d.modelo)) +
        dato("Qué solicita", d.reqQue ? bonitoTxt(d.reqQue) : "") + dato("Oficina a desarrollar", bonitoTxt(d.ofDes)) +
        dato("Entidad", d.reqEnt) + dato("Tipo de proyecto", d.tipoProy) +
        dato("Año solicitud", d.reqAnio) + dato("Visitas mes / día", (d.visMes != null ? mil(d.visMes) : "—") + " / " + (d.visDia != null ? mil(d.visDia) : "—")) +
        dato("¿TH contratado?", d.th) + dato("¿Contrato de local?", d.contrato) +
        dato("Capacidades actuales", d.capac ? bonitoTxt(d.capac) : "") + dato("Internet en el punto", d.tInternet ? bonitoTxt(d.tInternet) : d.internet) +
        dato("Computador en el punto", d.tCompu ? bonitoTxt(d.tCompu) : d.compu) + dato("Hitos pendientes F1 a F5", mil(d.pendTodos.length)) +
        dato("Analista", d.analista) + dato("Arquitecto", d.arquitecto) + dato("Coordinador", d.coord) +
      '</div></div><div><h4>Avance y estado</h4><div class="fi-av"><b>' + pctTxt0(d.avPct) + "</b><span>avance total</span></div><div class=\"fi-g fi-g1\">" +
        dato("Próximo hito", d.proxTxt) + dato("Responsable", d.proxResp) +
        dato("Días / tiempo", d.diasH == null ? "—" : mil(d.diasH) + (d.ans != null ? " de " + mil(d.ans) + " días" : " días")) +
        dato("Estado del tiempo", pill) + dato("Estado oficina", d.estOf) +
      "</div></div></div>" +
      '<h4>Ruta del proyecto · avance por fase y por hito</h4><div class="fi-ruta">' + rutaFase + "</div>" +
      "<h4>Últimos registros de la bitácora</h4><div class=\"tb-scroll\" style=\"max-height:260px\">" + seg + "</div>";
    $("fi-x").onclick = function () { dlg.close(); };
    $("fi-p").onclick = function () { imprimirFichas([d]); };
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
    /* la 1 ya no existe: su contenido pasó a la vista gerencial (7, 8 y 9) */
    nombresPestanas: ["", "¿Dónde están?", "¿Qué los frena?", "¿Quién los pide?", "¿Cómo va el seguimiento?", "Proyecto por proyecto",
                      "¿Qué vamos a hacer?", "¿Cómo avanzamos?", "¿Cuándo terminamos?", "¿Quién los lleva?", "¿Con qué trabajan?"],
    tonos: [{ c: "#C77D2E", t: "#FCF4EA" }, { c: "#2E8B8B", t: "#EDF7F7" }, { c: "#C0392B", t: "#FBEFEE" }, { c: "#8E5BA6", t: "#F7F1FA" },
            { c: "#2F6FA8", t: "#EFF5FB" }, { c: "#B04A6E", t: "#FBF0F4" }, { c: "#0B2E6F", t: "#EEF2FA" }, { c: "#0E7F86", t: "#EAF6F6" }, { c: "#683065", t: "#F6F0F6" },
            { c: "#3B4C9E", t: "#F1F3FC" }, { c: "#C77D2E", t: "#FCF4EA" }],
    vistas: [
      { k: "gerencial", t: "Vista gerencial", d: "qué se hace, cómo avanza y cuándo termina", ico: "bandera", tabs: [7, 8, 9, 6] },
      { k: "operativa", t: "Vista operativa", d: "qué está detenido, quién lo gestiona y con qué", ico: "obra", tabs: [3, 2, 10, 4, 11, 5, 6] }
    ],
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
    pintar: { 2: tab2, 3: tab3, 4: tab4, 5: tab5, 6: tab6, 7: tabContexto, 8: tabAvance, 9: tabCrono, 10: tabQuien, 11: tabTrabajo },
    alcance: function (f, total) {
      return "Viendo " + mil(f.length) + " de " + mil(total) + " proyectos · " + mil(bitDe(f).length) + " registros de bitácora";
    },
    exportar: {
      archivo: "proyectos-dep.csv",
      cols: [{ k: "cod", t: "Código" }, { k: "regional", t: "Regional" }, { k: "deptoTxt", t: "Departamento" }, { k: "muni", t: "Municipio" },
             { k: "pob", t: "Población activa" }, { k: "origen", t: "Origen" }, { k: "modelo", t: "Modelo actual" }, { k: "ofDes", t: "Oficina a desarrollar" },
             { k: "tipoProy", t: "Tipo de proyecto" }, { k: "proyecto", t: "Proyecto a desarrollar" }, { k: "reqTxt", t: "Requerimiento de ente" },
             { k: "reqEnt", t: "Entidad" }, { k: "reqAnio", t: "Año del requerimiento" }, { k: "avPct", t: "Avance total (%)" }, { k: "semTxt", t: "Semáforo" },
             { k: "proxTxt", t: "Próximo hito" }, { k: "proxResp", t: "Responsable" }, { k: "analista", t: "Analista" }, { k: "arquitecto", t: "Arquitecto" }, { k: "diasH", t: "Días en el hito" }, { k: "ans", t: "ANS (días)" },
             { k: "estT", t: "Estado del tiempo" }, { k: "estOf", t: "Estado de la oficina" }, { k: "fUlt", t: "Último seguimiento" }, { k: "ultTxt", t: "Qué se registró" }]
    }
  });
  window.PRY_DEP = { ctx: CTX, fases: function () { return FASES; }, hitos: function () { return HITOS; }, bitacora: function () { return BIT; },
    grupos: grupos, prom: prom, cuenta: cuenta, detenidos: detenidos, porTiempo: porTiempo, bitDe: bitDe, bonito: bonitoTxt, herr: herr, MODELOS: MODELOS, LUGARES: LUGARES, TIEMPOS: TIEMPOS, TONO_FASE: TONO_FASE, tablaCrono: function (f) { return f.filter(function (d) { return d.fIni; }).sort(function (a, b) { return b.avance - a.avance; }); } };
})();
