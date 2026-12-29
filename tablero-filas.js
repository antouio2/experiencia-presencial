/* ============================================================
   TABLERO DE CONTROL INTEGRAL DEL SISTEMA DE GESTIÓN DE FILAS
   Dirección de Experiencia Presencial · Nueva EPS

   Tres vistas, con las seis tablas del archivo central:

   Contrato        Tabla facturación, presupuesto, descuentos y
                   tarifas (vienen de «Control de facturación y
                   presupuestos»)
   Incidentes      Tabla incidentes
   Mantenimientos  Tabla mantenimientos (las dos vienen de «Control
                   de incidentes, visitas, mantenimientos y ANS»)

   Las cuentas son las mismas de los Excel:
   Consumido    = ejecutado del mes por rubro, menos descuentos
   Disponible   = valor pactado menos lo ejecutado hasta el cierre
   Facturado    = líneas de factura que no están anuladas
   Por régimen  = lo ejecutado se reparte según las facturas del mes
   ANS          = casos con «C o N» en cumple / total de casos
   Mantenimientos: se cuentan oficinas distintas (ID), no solicitudes

   PARA MANTENER: el bloque CONFIG. Si en el Excel renombran una
   columna, se agrega el nombre nuevo a la lista de esa fila.
   ============================================================ */
(function () {
  "use strict";
  var T = window.TableroDEP;
  var $ = T.$, esc = T.esc, mil = T.mil, norm = T.norm, pct = T.pct, titulo = T.titulo;

  /* ========================= CONFIG ========================= */
  /* reglas del contrato (hoja «Parámetros y cálculos» del Excel de facturación) */
  var CONTRATO = {
    inicio: new Date(2026, 2, 4), fin: new Date(2027, 2, 3),
    diaRadica: 20,      /* las facturas se reciben hasta este día del mes */
    plazoPago: 60,      /* días para el pago */
    aviso: 5,           /* días de anticipación de los avisos */
    margen: 0.10        /* un rubro va «Adelantado» si supera el % de tiempo en más de esto */
  };
  /* rubros que comparten bolsa: se muestran como uno solo */
  var BOLSA = { "MANTENIMIENTOS PRESENCIAL VISITAS": "Mantenimientos presencial", "MANTENIMIENTOS PRESENCIAL ELEMENTOS": "Mantenimientos presencial" };
  var PRESENCIAL = "Mantenimientos presencial";

  /* estado de la factura -> grupo de la ruta, y área que la tiene */
  var ESTADOS = {
    "RECIBIDA": ["En revisión", "Dirección de Experiencia Presencial"], "EN REVISION": ["En revisión", "Contabilidad"],
    "DEVUELTA": ["Devueltas", "Proveedor"], "PENDIENTE SUBSANACION": ["Devueltas", "Proveedor"], "SUBSANADA": ["En revisión", "Dirección de Experiencia Presencial"],
    "RADICADA": ["Radicadas", "Contabilidad"], "EN FIRMAS SOLICITUD DE GIRO": ["En giro", "Dirección de Experiencia Presencial / Interventoría"],
    "APROBADA": ["En giro", "Tesorería"], "PAGADA": ["Pagadas", "Tesorería (cerrado)"], "ANULADA": ["Anuladas", "No aplica"]
  };
  var RUTA = [
    { k: "En revisión", c: "#683065", ico: "lupa", d: "por validar" }, { k: "Radicadas", c: "#0B2E6F", ico: "sobre", d: "en Contabilidad" },
    { k: "En giro", c: "#00A6A5", ico: "doc", d: "en firmas o Tesorería" }, { k: "Pagadas", c: "#2E8B57", ico: "check", d: "trámite cerrado" },
    { k: "Devueltas", c: "#C0392B", ico: "alerta", d: "las corrige el proveedor" }, { k: "Anuladas", c: "#7E8CA0", ico: "sello", d: "no cuentan como facturado" }
  ];
  var C_EJE = "#0B2E6F", C_FAC = "#00A6A5", C_PAG = "#2E8B57", C_OK = "#2E8B8B", C_NO = "#E07A3F", C_MAL = "#C0392B";
  var COLR = ["#0B2E6F", "#00A6A5", "#683065", "#E65404", "#AB1036", "#7E8CA0"];

  var HOJAS = [
    { id: "fac", etiqueta: "Facturación", requerida: true, nombres: ["Tabla facturación"], columnas: ["N.º factura", "Rubro presupuestal", "Estado de la factura"] },
    { id: "pre", etiqueta: "Presupuesto", requerida: true, nombres: ["Tabla presupuesto"], columnas: ["Nivel", "Rubro o régimen", "Valor pactado", "Ejecutado"] },
    { id: "des", etiqueta: "Descuentos", requerida: false, nombres: ["Tabla descuentos"], columnas: ["Concepto", "Valor del descuento"] },
    { id: "tar", etiqueta: "Tarifas", requerida: false, nombres: ["Tabla tarifas"], columnas: ["Tipo", "Visita correctiva", "Valor con IVA"] },
    { id: "inc", etiqueta: "Incidentes", requerida: true, nombres: ["Tabla incidentes"], columnas: ["Numero del caso", "Tipo de caso", "C o N"] },
    { id: "man", etiqueta: "Mantenimientos", requerida: true, nombres: ["Tabla mantenimientos"], columnas: ["Escaladas a", "Programado", "Solucionado", "Cumplimiento ANS"] }
  ];

  /* campo: nombres posibles de la columna (una función busca por patrón) */
  var COLS = {
    fac: { num: ["N.º factura"], mesF: ["Período del servicio"], concepto: ["Concepto facturado"], rubro0: ["Rubro presupuestal"], regimen: ["Régimen / cuenta"],
      vPres: ["Valor presentado"], vVal: ["Valor validado"], fRec: ["Fecha de recepción / radicación"], estado: ["Estado de la factura"], motivo: ["Motivo / hallazgo / observación"],
      fDev: ["Fecha devolución"], fNueva: ["Fecha nueva radicación"], reemplazo: ["N.º factura que la reemplaza"] },
    pre: { nivel: ["Nivel"], rubro0: ["Rubro o régimen"], pactado: ["Valor pactado"], fijo: ["Valor fijo mensual"], mesF: ["Mes"], eje: ["Ejecutado"], cant: ["Cantidad"] },
    des: { mesF: ["Mes"], concepto: ["Concepto"], motivo: ["Motivo"], base: ["Valor de las visitas incumplidas"], pc: ["% aplicado"], valor: ["Valor del descuento"] },
    tar: { tipo: ["Tipo"], nombre: ["Nombre"], regional: ["Regional"], zonal: ["Zonal"], depto: ["Departamento"], regimen: ["Régimen"], id: ["ID"],
      corr: ["Visita correctiva"], prev: ["Visita preventiva"], sinIva: ["Valor sin IVA"], iva: ["IVA"], conIva: ["Valor con IVA"] },
    inc: { caso: ["Numero del caso"], tipoCaso: ["Tipo de caso"], estadoI: ["Estado"], prioridad: ["Prioridad"], asunto: ["Asunto"], fReg: ["Fecha de registro"], fSol: ["Fecha de solucion"],
      min: ["Tiempo Soporte Digiturno"], limite: ["ANS por Prioridad"], ans: ["C o N"], just: ["JUSTIFICADOS"], causa: ["Categoria de Revisión (Justificación)"],
      oficina: ["Oficina"], elemento: ["Elemento"], categoria: ["Categoria solución"], tarea: ["Tarea Realizada"], reapertura: ["Reapertura"] },
    man: { cons: ["Consecutivo"], fCaso: ["Fecha Caso Mesa de Ayuda"], caso: ["#Caso mesa de Ayuda Aranda Nueva EPS"], falla: ["Descripción falla"], idOf: ["ID_DIGITURNO"], regionalM: ["Regional"], depto: ["Departamento"],
      oficina: ["Oficina"], parte: ["Parte del sistema que presenta la falla"], tipoM: ["Tipo de Mantenimiento"], elementoM: ["Parte o Elemento con falla"], obs: ["Observaciones"],
      vElem: ["VALOR ELEMENTO"], vVis: ["VALOR VISITA"], total: ["TOTAL"], categoriaM: ["Categoria"], fase: ["Contemplado en Fase 1 - 1.1"], fApr: ["Fecha Aprobación NEPS"],
      fVis: function (n) { return /^FECHA VISITA TECNICA /.test(n) && !/ NEPS$/.test(n); }, fVisN: ["Fecha Visita Técnica NEPS"], fVis2: function (n) { return /^FECHA 2DA VISITA/.test(n); },
      prog: ["Programado"], solu: ["Solucionado"], ansM: ["Cumplimiento ANS"], falta: ["¿Que falta para solucion?"], escal: ["Escaladas a"],
      dProv: function (n) { return /^DIAS VISITA /.test(n) && !/ NEPS$/.test(n); }, dNeps: ["Dias Visita NEPS"] }
  };

  /* ========================= LECTURA ========================= */
  function leer(filas, cual) {
    var idx = {}, mapa = {}, def = COLS[cual];
    Object.keys((filas || [])[0] || {}).forEach(function (k) { idx[norm(k)] = k; });
    Object.keys(def).forEach(function (c) {
      if (typeof def[c] === "function") { var n = Object.keys(idx).filter(def[c])[0]; if (n) mapa[c] = idx[n]; return; }
      for (var i = 0; i < def[c].length; i++) if (idx[norm(def[c][i])]) { mapa[c] = idx[norm(def[c][i])]; return; }
    });
    return { mapa: mapa, filas: (filas || []).map(function (f) { var o = {}; Object.keys(mapa).forEach(function (c) { o[c] = f[mapa[c]]; }); return o; }) };
  }
  function nn(v) { if (v === "" || v == null) return null; var n = typeof v === "number" ? v : parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : null; }
  function claveMes(d) { return d ? d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) : ""; }
  function mesTxt(k) { var p = String(k).split("-"); return T.MESES[+p[1] - 1] + " " + p[0]; }
  function mesLargo(k) { var p = String(k).split("-"); return T.MESES_L[+p[1] - 1] + " " + p[0]; }
  function mayus1(s) { s = T.sinMarca(s); return s ? s.charAt(0).toUpperCase() + s.slice(1) : ""; }
  function rubroDe(r) { r = T.limpio(r); return BOLSA[norm(r)] || r; }
  function sino(v) { var n = norm(v); return n === "SI" ? "Sí" : n === "NO" ? "No" : ""; }

  /* lo que se calcula una sola vez al cargar */
  var B = null;

  function mapear(tablas) {
    var hoy = T.hoy(), out = [];
    B = { meses: [], rubros: [], pact: {}, eje: {}, cant: {}, cuenta: {}, tarifaOf: 0, desc: {}, descuentos: [], fac: [], tar: [], hoy: hoy };

    /* --- presupuesto: una fila por rubro y mes --- */
    var visto = {};
    leer(tablas.pre, "pre").filas.forEach(function (o) {
      var m = claveMes(T.fecha(o.mesF)), nom = T.limpio(o.rubro0); if (!m || !nom) return;
      if (norm(o.nivel) === "REGIMEN") { if (nn(o.pactado)) B.cuenta[nom] = nn(o.pactado); return; }
      var r = rubroDe(nom);
      if (B.meses.indexOf(m) < 0) B.meses.push(m);
      if (B.rubros.indexOf(r) < 0) { B.rubros.push(r); B.pact[r] = 0; B.eje[r] = {}; }
      if (!visto[nom]) { visto[nom] = 1; B.pact[r] += nn(o.pactado) || 0; }
      B.eje[r][m] = (B.eje[r][m] || 0) + (nn(o.eje) || 0);
      B.det = B.det || {}; B.det[nom] = B.det[nom] || {}; B.det[nom][m] = nn(o.eje) || 0;
      var q = norm(nom), t = /MIGRACION/.test(q) ? "oficinas" : /VISITAS$/.test(q) ? "visitas" : /ELEMENTOS$/.test(q) ? "elementos" : "";
      if (t) { B.cant[t] = B.cant[t] || {}; B.cant[t][m] = nn(o.cant) || 0; }
      out.push({ v: "contrato", eje: true, mes: m, rubro: r });
    });
    if (!B.meses.length) throw new Error("La tabla de presupuesto está vacía.");
    B.meses.sort();

    /* --- descuentos --- */
    leer(tablas.des, "des").filas.forEach(function (o) {
      var m = claveMes(T.fecha(o.mesF)), v = nn(o.valor); if (!m || !v) return;
      B.desc[m] = (B.desc[m] || 0) + v;
      B.descuentos.push({ mes: m, concepto: T.limpio(o.concepto), motivo: T.limpio(o.motivo), base: nn(o.base), pc: nn(o.pc), valor: v });
    });

    /* --- facturación: una fila por concepto facturado --- */
    var estadosDe = {};
    leer(tablas.fac, "fac").filas.forEach(function (o) {
      o.num = T.limpio(o.num); if (!o.num) return;
      o.v = "contrato"; o.mes = claveMes(T.fecha(o.mesF)); o.rubro = rubroDe(o.rubro0); o.regimen = T.limpio(o.regimen);
      o.concepto = T.sinMarca(o.concepto); o.motivo = T.limpio(o.motivo); o.reemplazo = T.limpio(o.reemplazo); if (norm(o.reemplazo) === "NO APLICA") o.reemplazo = "";
      ["fRec", "fDev", "fNueva"].forEach(function (c) { o[c] = T.fecha(o[c]); });
      var e = ESTADOS[norm(o.estado)]; o.estado = T.limpio(o.estado) || "Sin estado"; o.grupo = e ? e[0] : "Sin estado"; o.area = e ? e[1] : "Por definir";
      o.anulada = o.grupo === "Anuladas"; o.pagada = o.grupo === "Pagadas"; o.devuelta = o.grupo === "Devueltas";
      o.valor = nn(o.vVal) != null ? nn(o.vVal) : nn(o.vPres) || 0;
      o.vigente = o.anulada ? 0 : o.valor;
      semaforoFactura(o, hoy);
      (estadosDe[o.num] = estadosDe[o.num] || {})[o.estado] = 1;
      B.fac.push(o); out.push(o);
    });
    B.mezcladas = Object.keys(estadosDe).filter(function (n) { return Object.keys(estadosDe[n]).length > 1; });

    /* --- tarifas --- */
    B.tar = leer(tablas.tar, "tar").filas.filter(function (o) { return T.limpio(o.nombre); }).map(function (o) {
      ["corr", "prev", "sinIva", "iva", "conIva"].forEach(function (c) { o[c] = nn(o[c]); });
      o.esOf = norm(o.tipo) === "OFICINA"; o.nombre = o.esOf ? titulo(o.nombre) : T.limpio(o.nombre); o.regional = titulo(o.regional); o.zonal = titulo(o.zonal); o.regimen = titulo(o.regimen); o.deptoTxt = o.esOf ? T.depBonito(o.depto) : "";
      return o;
    });

    /* --- incidentes --- */
    leer(tablas.inc, "inc").filas.forEach(function (o) {
      if (o.caso === "" || o.caso == null) return;
      o.v = "incidentes"; o.caso = String(o.caso);
      o.fReg = T.fecha(o.fReg); o.fSol = T.fecha(o.fSol); o.mesI = claveMes(o.fReg);
      o.esInc = /^INCIDENTE/.test(norm(o.tipoCaso)); o.tipoCaso = o.esInc ? "Incidente" : "Requerimiento de servicio";
      o.estadoI = titulo(o.estadoI) || "Sin estado"; o.abierto = /^(PENDIENTE|REACTIVADO)$/.test(norm(o.estadoI));
      o.cumple = norm(o.ans) === "CUMPLE"; o.ansTxt = o.cumple ? "Cumple" : norm(o.ans) === "NO CUMPLE" ? "No cumple" : "Sin dato";
      o.justTxt = +o.just === 1 ? "Justificado" : "No justificado";
      o.min = nn(o.min); o.horas = o.min == null ? null : o.min / 60;
      o.asunto = mayus1(o.asunto); o.causa = T.limpio(o.causa) || "Sin revisión registrada";
      var of = T.limpio(o.oficina); o.masivo = norm(of) === "NACIONAL MASIVO"; o.sinOf = !of || of === "0"; o.oficina = o.masivo ? "Nacional (masivo)" : o.sinOf ? "" : titulo(of);
      var el = T.limpio(o.elemento); o.elemento = !el || el === "0" ? "Sin registrar" : el.length > 40 ? "Texto que no es un elemento" : titulo(el);
      o.categoria = mayus1(T.limpio(o.categoria).replace(/\.(?=\S)/g, " › ")) || "Sin registrar"; var ta = T.limpio(o.tarea); o.tarea = !ta || ta === "0" ? "Sin registrar" : T.sinMarca(ta);
      out.push(o);
    });

    /* --- mantenimientos: el nombre del proveedor sale del título de la columna y se muestra como «Proveedor» --- */
    var lm = leer(tablas.man, "man"), prov = "";
    if (lm.mapa.fVis) prov = norm(lm.mapa.fVis).replace(/^FECHA VISITA TECNICA /, "");
    function sinProv(s) { s = T.sinMarca(s); return prov ? s.replace(new RegExp("\\b" + prov + "\\b", "gi"), "proveedor") : s; }
    lm.filas.forEach(function (o) {
      if (o.cons === "" || o.cons == null) return;
      o.v = "mantenimientos"; o.idOf = T.limpio(o.idOf); o.caso = T.limpio(o.caso);
      ["fCaso", "fApr", "fVis", "fVisN", "fVis2"].forEach(function (c) { o[c] = T.fecha(o[c]); });
      o.regionalM = titulo(o.regionalM) || "Sin regional"; o.deptoM = T.depBonito(o.depto); o.depMapa = T.depMapa(o.depto); o.oficina = titulo(o.oficina);
      var e = norm(o.escal); o.escalTxt = !e ? "Sin dato" : /NEPS/.test(e) ? "Soporte Nueva EPS" : /DEFINIR/.test(e) ? "Por definir (fase 2)" : "Proveedor";
      o.progTxt = sino(o.prog) || "Sin dato"; o.solTxt = sino(o.solu) || "Sin dato"; o.faseTxt = sino(o.fase) || "Sin dato";
      var a = norm(o.ansM); o.ansTxtM = a === "CUMPLE" ? "Cumple" : a === "NO CUMPLE" ? "No cumple" : /ESCALADO/.test(a) ? "Escalado a Nueva EPS" : /SIN PROGRAMACION/.test(a) ? "Sin programar (fase 2)" : "Sin dato";
      o.categoriaM = titulo(o.categoriaM) || "Sin dato"; if (o.categoriaM === "Garantia") o.categoriaM = "Garantía";
      o.elementoM = T.limpio(o.elementoM) || "Sin dato"; o.parte = T.limpio(o.parte) || "Sin dato"; o.tipoM = T.limpio(o.tipoM) || "Sin dato";
      o.dProv = nn(o.dProv); o.dNeps = nn(o.dNeps); ["vElem", "vVis", "total"].forEach(function (c) { o[c] = nn(o[c]) || 0; });
      o.falla = mayus1(sinProv(o.falla)); o.obs = mayus1(sinProv(o.obs)); o.falta = mayus1(sinProv(o.falta));
      o.abiertoM = o.solTxt !== "Sí" && o.fCaso ? T.dias(o.fCaso, hoy) : null;
      out.push(o);
    });
    calcularBase();
    return out;
  }

  /* igual que la columna «Semáforo del trámite», pero con la fecha de hoy */
  function semaforoFactura(o, hoy) {
    var C = CONTRATO; o.diasT = !o.pagada && !o.anulada && o.fRec ? T.dias(o.fRec, hoy) : null;
    if (o.pagada) { o.sem = "Pagada"; o.semP = "ok"; }
    else if (o.anulada) { o.sem = o.reemplazo ? "Anulada con reemplazo" : "Anulada sin reemplazo"; o.semP = o.reemplazo ? "gr" : "ma"; }
    else if (o.devuelta) {
      if (o.fNueva) { o.sem = "Re-radicada"; o.semP = "gr"; }
      else if (!o.fDev) { o.sem = "Devuelta: registrar fecha"; o.semP = "ma"; }
      else {
        var lim = new Date(o.fDev.getFullYear(), o.fDev.getMonth() + (o.fDev.getDate() > C.diaRadica ? 1 : 0), C.diaRadica), q = T.dias(hoy, lim);
        o.sem = q < 0 ? "Corrección vencida" : q <= C.aviso ? "Corrección por vencer" : "Corrección en plazo"; o.semP = q < 0 ? "ma" : q <= C.aviso ? "al" : "gr";
      }
    }
    else if (!o.fRec) { o.sem = "Sin fecha de recepción"; o.semP = "al"; }
    else if (o.diasT > C.plazoPago) { o.sem = "Pago fuera de plazo"; o.semP = "ma"; }
    else if (o.diasT > C.plazoPago - C.aviso) { o.sem = "Pago por vencer"; o.semP = "al"; }
    else { o.sem = "En trámite"; o.semP = "gr"; }
  }

  /* ==================== CÁLCULOS DEL CONTRATO ==================== */
  function suma(l, f) { return l.reduce(function (s, x) { return s + (f(x) || 0); }, 0); }
  function calcularBase() {
    /* parte de cada régimen en el mes, según las facturas vigentes */
    B.reg = {}; B.facMes = {};
    B.fac.forEach(function (o) { (B.reg[o.mes] = B.reg[o.mes] || {})[o.regimen] = ((B.reg[o.mes] || {})[o.regimen] || 0) + o.vigente; B.facMes[o.mes] = (B.facMes[o.mes] || 0) + o.vigente; });
    B.bruto = function (m, r) { return r ? B.eje[r][m] || 0 : suma(B.rubros, function (x) { return B.eje[x][m]; }); };
    B.neto = function (m) { return B.bruto(m) - (B.desc[m] || 0); };
    B.ultimo = B.meses.filter(function (m) { return B.neto(m) !== 0; }).pop() || "";
    var u = B.ultimo.split("-"), cierre = B.ultimo ? new Date(+u[0], +u[1], 0) : CONTRATO.inicio;
    B.tiempo = B.ultimo ? Math.min(1, (T.dias(CONTRATO.inicio, cierre) + 1) / (T.dias(CONTRATO.inicio, CONTRATO.fin) + 1)) : 0;
    B.valor = suma(B.rubros, function (r) { return B.pact[r]; });
    B.sinFacturar = B.meses.filter(function (m) { return B.neto(m) - (B.facMes[m] || 0) > 1000; });
  }
  function parte(m, reg) { if (!reg) return 1; var t = B.facMes[m]; return t ? ((B.reg[m] || {})[reg] || 0) / t : 0; }

  function contrato(F) {
    var rs = F.rubro ? [F.rubro] : B.rubros, conDesc = !F.rubro || F.rubro === PRESENCIAL, per = function (m) { return !F.mes || m === F.mes; };
    var eje = function (m) { return (suma(rs, function (r) { return B.eje[r] ? B.eje[r][m] : 0; }) - (conDesc ? B.desc[m] || 0 : 0)) * parte(m, F.regimen); };
    var lin = B.fac.filter(function (o) { return (!F.rubro || o.rubro === F.rubro) && (!F.regimen || o.regimen === F.regimen); });
    var x = { con: suma(rs, function (r) { return B.pact[r]; }), meses: B.meses, hasta: F.mes || B.ultimo };
    x.serie = B.meses.map(function (m) { var l = lin.filter(function (o) { return o.mes === m; }); return { m: m, eje: eje(m), fac: suma(l, function (o) { return o.vigente; }), pag: suma(l, function (o) { return o.pagada ? o.valor : 0; }) }; });
    var en = x.serie.filter(function (s) { return per(s.m); });
    x.eje = suma(en, function (s) { return s.eje; }); x.fac = suma(en, function (s) { return s.fac; }); x.pag = suma(en, function (s) { return s.pag; });
    x.dis = x.con - suma(B.meses.filter(function (m) { return !F.mes || m <= F.mes; }), function (m) { return suma(rs, function (r) { return B.eje[r][m]; }); });
    var acu = 0; x.saldo = B.meses.map(function (m) { acu += suma(rs, function (r) { return B.eje[r][m]; }); return m > B.ultimo ? null : x.con - acu; });
    x.rubros = rs.map(function (r) {
      var tot = suma(B.meses, function (m) { return B.eje[r][m]; }), e = suma(B.meses.filter(per), function (m) { return B.eje[r][m] * parte(m, F.regimen); });
      var gas = suma(B.meses.filter(function (m) { return !F.mes || m <= F.mes; }), function (m) { return B.eje[r][m]; });
      return { r: r, con: B.pact[r], eje: e, pc: B.pact[r] ? e / B.pact[r] : 0, sal: B.pact[r] - gas, est: tot >= B.pact[r] ? "Sin saldo" : tot / B.pact[r] > B.tiempo + CONTRATO.margen ? "Adelantado" : "Normal" };
    });
    x.desc = conDesc ? suma(B.meses.filter(per), function (m) { return (B.desc[m] || 0); }) : 0;
    x.lin = lin.filter(function (o) { return per(o.mes); });
    x.cant = function (t) { return suma(B.meses.filter(per), function (m) { return (B.cant[t] || {})[m]; }); };
    x.ofic = F.mes ? (B.cant.oficinas || {})[F.mes] || 0 : (B.meses.map(function (m) { return (B.cant.oficinas || {})[m]; }).filter(Boolean).pop() || 0);
    return x;
  }
  /* una fila por factura: las líneas del mismo número se suman */
  function facturas(lin) {
    var m = {};
    lin.forEach(function (o) {
      var f = m[o.num]; if (!f) { f = m[o.num] = Object.assign({}, o, { valor: 0, lineas: [] }); }
      f.valor += o.valor; f.lineas.push(o);
    });
    return Object.keys(m).map(function (k) {
      var f = m[k]; f.conceptos = f.lineas.map(function (l) { return l.concepto; }).join(" · "); f.nLin = f.lineas.length; return f;
    });
  }
  /* avisos: los mismos del Excel, sobre todo el contrato */
  function alertas() {
    var fs = facturas(B.fac), l = [], C = function (f) { return fs.filter(f); }, nom = function (x) { return x.map(function (f) { return f.num; }).join(", "); }, s = function (n, a, b) { return mil(n) + " " + (n === 1 ? a : b); };
    var a = C(function (f) { return f.devuelta; }); if (a.length) l.push(["Alta", s(a.length, "factura devuelta", "facturas devueltas") + " por subsanar", nom(a)]);
    if (B.sinFacturar.length) l.push(["Alta", "Meses con ejecución sin facturar completa", B.sinFacturar.map(mesTxt).join(", ")]);
    a = C(function (f) { return f.sem === "Anulada sin reemplazo"; }); if (a.length) l.push(["Alta", s(a.length, "factura anulada", "facturas anuladas") + " sin otra que la reemplace", nom(a)]);
    a = C(function (f) { return f.sem === "Pago fuera de plazo" || f.sem === "Corrección vencida"; }); if (a.length) l.push(["Media", s(a.length, "factura", "facturas") + " fuera del plazo de pago o de corrección", nom(a)]);
    a = C(function (f) { return f.sem === "Sin fecha de recepción" || f.sem === "Devuelta: registrar fecha"; }); if (a.length) l.push(["Media", s(a.length, "factura", "facturas") + " sin fecha de recepción o de devolución", nom(a)]);
    a = contrato({}).rubros.filter(function (r) { return r.est !== "Normal"; }); if (a.length) l.push(["Media", "Rubros por revisar", a.map(function (r) { return r.r + " (" + r.est.toLowerCase() + ")"; }).join(", ")]);
    a = B.fac.filter(function (o) { return !o.regimen; }); if (a.length) l.push(["Media", s(a.length, "línea", "líneas") + " de factura sin régimen", ""]);
    if (B.mezcladas.length) l.push(["Baja", s(B.mezcladas.length, "factura", "facturas") + " con estados distintos entre sus líneas", B.mezcladas.join(", ")]);
    return l;
  }

  /* ========================= FORMATOS ========================= */
  function mm(v) { return "$ " + (v / 1e6).toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " M"; }
  function m1(v) { return v ? (v).toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "0"; }
  function pesos(v) { return v == null ? "—" : "$ " + Math.round(v).toLocaleString("es-CO"); }
  function p0(n, d) { return Math.round(pct(n, d)) + "%"; }
  function p1(v) { return (Math.round(v * 1000) / 10).toLocaleString("es-CO") + "%"; }
  function horasTxt(min) { if (min == null) return "—"; var h = Math.floor(min / 60), r = Math.round(min - h * 60); if (r === 60) { h++; r = 0; } return h ? mil(h) + " h" + (r ? " " + r + " min" : "") : r + " min"; }
  function pill(c, t) { return '<span class="pill ' + c + '">' + esc(t) + "</span>"; }
  function cont(l, f) { return l.filter(f).length; }
  function unicas(l) { var s = {}; l.forEach(function (d) { s[d.idOf || d.oficina] = 1; }); return Object.keys(s).length; }
  /* oficinas distintas por grupo, como el Excel */
  function agrupaOf(l, campo) {
    var m = {}; l.forEach(function (d) { (m[d[campo]] = m[d[campo]] || []).push(d); });
    return Object.keys(m).map(function (k) { return { k: k, v: unicas(m[k]), n: m[k].length, f: m[k] }; }).sort(function (a, b) { return b.v - a.v; });
  }
  function grupos(l, campo) {
    var m = {}; l.forEach(function (d) { var k = d[campo] || "Sin dato"; (m[k] = m[k] || []).push(d); });
    return Object.keys(m).map(function (k) { return { k: k, f: m[k] }; }).sort(function (a, b) { return b.f.length - a.f.length; });
  }

  /* ===================== 1. ¿CÓMO VA EL CONTRATO? ===================== */
  function tab1(f, ctx) {
    var F = ctx.filtro, x = contrato(F), al = alertas();
    T.kpis($("k1"), [
      { n: mm(x.con), t: F.rubro ? "Valor del rubro" : "Valor del contrato", d: F.rubro ? "bolsa del rubro elegido" : B.rubros.length + " bolsas", ico: "doc" },
      { n: mm(x.eje), t: "Consumido", d: p1(x.con ? x.eje / x.con : 0) + " del valor", c: "c", ico: "flecha" },
      { n: mm(x.dis), t: "Disponible", d: "al cierre de " + mesTxt(x.hasta), c: "ok", ico: "check" },
      { n: mm(x.fac), t: "Facturado vigente", d: "falta por facturar " + mm(Math.max(0, x.eje - x.fac)), c: "d", ico: "sobre" },
      { n: mm(x.pag), t: "Pagado", d: "por pagar " + mm(x.fac - x.pag), c: "b", ico: "sello" },
      { n: mil(al.length), t: "Avisos activos", d: mil(cont(al, function (a) { return a[0] === "Alta"; })) + " de severidad alta", c: al.length ? "m" : "ok", ico: "alerta" }
    ]);
    var et = x.serie.map(function (s) { return T.MESES[+s.m.slice(5) - 1]; }), lar = x.serie.map(function (s) { return mesLargo(s.m); }), M = function (k) { return x.serie.map(function (s) { return s[k] / 1e6; }); };
    T.columnas($("cm1"), { etiquetas: et, etiquetasLargas: lar, fmt: m1, barras: [{ n: "Ejecutado", c: C_EJE, v: M("eje") }, { n: "Facturado vigente", c: C_FAC, v: M("fac") }, { n: "Pagado", c: C_PAG, v: M("pag") }] });
    T.columnas($("cm1b"), { etiquetas: et, etiquetasLargas: lar, fmt: function (v) { return mil(v); }, barras: [{ n: "Disponible", c: C_FAC, v: x.saldo.map(function (v) { return v == null ? null : v / 1e6; }) }] });
    $("t1").innerHTML = "<tr><th>Rubro</th><th class=\"num\">Contrato</th><th class=\"num\">Ejecutado</th><th>% ejecutado</th><th class=\"num\">Saldo</th><th>Estado</th></tr>" + x.rubros.map(function (r) {
      return "<tr><td><b>" + esc(r.r) + '</b></td><td class="num">' + pesos(r.con) + '</td><td class="num">' + pesos(r.eje) + '</td><td><span class="mini-b"><i style="width:' + Math.min(100, r.pc * 100) + '%"></i></span> ' + p1(r.pc) + '</td><td class="num">' + pesos(r.sal) + "</td><td>" + pill(r.est === "Normal" ? "ok" : r.est === "Adelantado" ? "al" : "ma", r.est) + "</td></tr>";
    }).join("") + '<tr class="tot"><td>Total' + (x.desc ? " (menos descuentos)" : "") + '</td><td class="num">' + pesos(x.con) + '</td><td class="num">' + pesos(x.eje) + "</td><td>" + p1(x.con ? x.eje / x.con : 0) + '</td><td class="num">' + pesos(x.dis) + "</td><td></td></tr>";
    $("t1-n").textContent = "Ha pasado el " + p1(B.tiempo) + " del tiempo del contrato al cierre de " + mesLargo(B.ultimo).toLowerCase() + ". Un rubro va «Adelantado» si su ejecución supera ese porcentaje en más de " + Math.round(CONTRATO.margen * 100) + " puntos.";
    pintarAlertas($("al1"), al);
  }
  function pintarAlertas(c, al) {
    c.innerHTML = al.length ? al.map(function (a) { return '<div class="avi ' + (a[0] === "Alta" ? "ma" : a[0] === "Media" ? "al" : "gr") + '"><i></i><span><b>' + esc(a[1]) + "</b>" + (a[2] ? "<small>" + esc(a[2]) + "</small>" : "") + "</span>" + pill(a[0] === "Alta" ? "ma" : a[0] === "Media" ? "al" : "gr", a[0]) + "</div>"; }).join("") : '<p class="sub">Sin avisos activos.</p>';
  }

  /* ===================== 2. ¿EN QUÉ SE HA GASTADO? ===================== */
  function tab2(f, ctx) {
    var F = ctx.filtro, x = contrato(F), con = B.meses.filter(function (m) { return m <= B.ultimo; }), rs = x.rubros.map(function (r) { return r.r; });
    var vis = suma(B.meses.filter(function (m) { return !F.mes || m === F.mes; }), function (m) { return suma(Object.keys(B.det), function (r) { return /VISITAS$/.test(norm(r)) || /DIGITAL$/.test(norm(r)) ? B.det[r][m] : 0; }); });
    var ele = suma(B.meses.filter(function (m) { return !F.mes || m === F.mes; }), function (m) { return suma(Object.keys(B.det), function (r) { return /ELEMENTOS$/.test(norm(r)) ? B.det[r][m] : 0; }); });
    T.kpis($("k2"), [
      { n: mil(x.ofic), t: "Oficinas migradas", d: F.mes ? "que se cobran en " + mesTxt(F.mes) : "última cifra cobrada", ico: "obra" },
      { n: mil(x.cant("visitas")), t: "Visitas", d: mm(vis) + ", con mantenimientos digitales", c: "c", ico: "bandera" },
      { n: mil(x.cant("elementos")), t: "Elementos", d: mm(ele), c: "d", ico: "sello" },
      { n: mm(suma(B.meses.filter(function (m) { return !F.mes || m === F.mes; }), function (m) { return B.desc[m]; })), t: "Descuentos", d: "descontado al proveedor", c: "b", ico: "flecha" }
    ]);
    T.apiladas($("a2"), con.map(function (m) { var p = {}; rs.forEach(function (r, i) { p[i] = Math.round((B.eje[r][m] || 0) * parte(m, F.regimen)); }); return { k: mesTxt(m), p: p }; }),
      rs.map(function (r, i) { return { k: i, l: r, c: COLR[B.rubros.indexOf(r) % COLR.length] }; }), { clase: "sin-n", pie: function (q, t) { return mm(t); } });
    T.columnas($("cm2"), { etiquetas: con.map(function (m) { return T.MESES[+m.slice(5) - 1]; }), etiquetasLargas: con.map(mesLargo), barras: [{ n: "Oficinas migradas que se cobran", c: "#683065", v: con.map(function (m) { return (B.cant.oficinas || {})[m] || 0; }) }] });
    var regs = Object.keys(B.cuenta), er = regs.map(function (g) { return suma(B.meses, function (m) { return B.neto(m) * parte(m, g); }); }), pend = suma(B.meses, function (m) { return B.neto(m); }) - suma(er, function (v) { return v; });
    $("t2r").innerHTML = '<tr><th>Régimen</th><th class="num">Presupuesto de la cuenta</th><th class="num">Ejecutado</th><th class="num">Disponible</th><th class="num">% ejecutado</th></tr>' + regs.map(function (g, i) {
      return "<tr><td><b>" + esc(g) + '</b></td><td class="num">' + pesos(B.cuenta[g]) + '</td><td class="num">' + pesos(er[i]) + '</td><td class="num">' + pesos(B.cuenta[g] - er[i]) + '</td><td class="num">' + p1(er[i] / B.cuenta[g]) + "</td></tr>"; }).join("") +
      (Math.abs(pend) > 1 ? '<tr><td>Pendiente de asignar régimen</td><td class="num">—</td><td class="num">' + pesos(pend) + '</td><td class="num">—</td><td class="num">—</td></tr>' : "");
    var ds = B.descuentos.filter(function (d) { return !F.mes || d.mes === F.mes; });
    $("t2d").innerHTML = ds.length ? '<tr><th>Mes</th><th>Concepto</th><th>Motivo</th><th class="num">Visitas incumplidas</th><th class="num">% aplicado</th><th class="num">Descuento</th></tr>' + ds.map(function (d) {
      return "<tr><td>" + mesTxt(d.mes) + '</td><td class="nota">' + esc(d.concepto) + '</td><td class="nota">' + esc(d.motivo) + '</td><td class="num">' + pesos(d.base) + '</td><td class="num">' + (d.pc == null ? "—" : p1(d.pc)) + '</td><td class="num"><b>' + pesos(d.valor) + "</b></td></tr>"; }).join("") : "<tr><td>Sin descuentos en la selección.</td></tr>";
    $("t2").innerHTML = "<tr><th>Rubro</th>" + con.map(function (m) { return '<th class="num">' + mesTxt(m) + "</th>"; }).join("") + '<th class="num">Total</th></tr>' + Object.keys(B.det).filter(function (r) { return !F.rubro || rubroDe(r) === F.rubro; }).map(function (r) {
      return "<tr><td><b>" + esc(r) + "</b></td>" + con.map(function (m) { return '<td class="num">' + (B.det[r][m] ? mil(B.det[r][m]) : "—") + "</td>"; }).join("") + '<td class="num"><b>' + mil(suma(con, function (m) { return B.det[r][m]; })) + "</b></td></tr>"; }).join("") +
      (F.rubro ? "" : "<tr><td>Descuentos</td>" + con.map(function (m) { return '<td class="num">' + (B.desc[m] ? "-" + mil(B.desc[m]) : "—") + "</td>"; }).join("") + '<td class="num">-' + mil(suma(con, function (m) { return B.desc[m]; })) + '</td></tr><tr class="tot"><td>Total</td>' + con.map(function (m) { return '<td class="num">' + mil(B.neto(m)) + "</td>"; }).join("") + '<td class="num">' + mil(suma(con, B.neto)) + "</td></tr>");
  }

  /* ===================== 3. ¿DÓNDE ESTÁ CADA FACTURA? ===================== */
  var pintaFac = null;
  function tab3(f, ctx) {
    var x = contrato(ctx.filtro), fs = facturas(x.lin), tr = fs.filter(function (q) { return q.diasT != null; }).sort(function (a, b) { return b.diasT - a.diasT; });
    T.camino($("ca3"), RUTA.map(function (r) { var l = fs.filter(function (q) { return q.grupo === r.k; }); return { l: r.k, v: l.length, c: r.c, ico: r.ico, d: l.length ? mm(suma(l, function (q) { return q.valor; })) : r.d }; }), fs.length);
    T.kpis($("k3"), [
      { n: mil(fs.length), t: "Facturas", d: mil(x.lin.length) + " conceptos facturados", ico: "doc" },
      { n: mm(x.fac), t: "Valor vigente", d: "sin las anuladas", c: "c", ico: "sobre" },
      { n: mm(x.fac - x.pag), t: "Por pagar", d: "facturado menos pagado", c: "b", ico: "reloj" },
      { n: tr[0] ? mil(tr[0].diasT) : "—", t: "Días de la más demorada", d: tr[0] ? esc(tr[0].num) + ", plazo de " + CONTRATO.plazoPago : "ninguna en trámite con fecha", c: tr[0] && tr[0].diasT > CONTRATO.plazoPago ? "m" : "ok", ico: "alerta" }
    ]);
    pintaFac = pintaFac || T.tabla({ th: "th3", tb: "tb3", pie: "pie3", buscador: "buscar3", orden: "mes", asc: true,
      cols: [{ k: "num", t: "Factura" }, { k: "mes", t: "Período", f: function (v) { return v ? mesTxt(v) : "—"; } }, { k: "regimen", t: "Régimen" }, { k: "valor", t: "Valor", n: 1, f: pesos }, { k: "estado", t: "Estado" },
             { k: "sem", t: "Semáforo", f: function (v, d) { return pill(d.semP, v); } }, { k: "fRec", t: "Recepción" }, { k: "diasT", t: "Días en trámite", n: 1 }, { k: "area", t: "Quién la tiene" }, { k: "reemplazo", t: "La reemplaza" }, { k: "conceptos", t: "Conceptos", w: 1 }, { k: "motivo", t: "Observación", w: 1 }],
      buscar: function (d) { return norm([d.num, d.estado, d.area, d.sem, d.conceptos, d.motivo, d.regimen, d.mes ? mesLargo(d.mes) : ""].join(" ")); } });
    pintaFac(fs);
  }

  /* ===================== 4. ¿CUÁNTO CUESTA CADA SERVICIO? ===================== */
  var pintaTar = null;
  function tab4() {
    var of = B.tar.filter(function (o) { return o.esOf; }), el = B.tar.filter(function (o) { return !o.esOf; }), prom = function (l, k) { var q = l.filter(function (o) { return o[k]; }); return q.length ? suma(q, function (o) { return o[k]; }) / q.length : 0; };
    if (!B.tar.length) { $("k4").innerHTML = '<p class="sub">El archivo no trae la tabla de tarifas.</p>'; return; }
    var car = of.slice().sort(function (a, b) { return b.corr - a.corr; })[0], ec = el.slice().sort(function (a, b) { return b.conIva - a.conIva; });
    T.kpis($("k4"), [
      { n: mil(of.length), t: "Oficinas con tarifa", d: "visita correctiva y preventiva", ico: "obra" },
      { n: pesos(prom(of, "corr")), t: "Visita correctiva", d: "promedio por oficina", c: "c" },
      { n: pesos(prom(of, "prev")), t: "Visita preventiva", d: "promedio por oficina", c: "ok" },
      { n: car ? pesos(car.corr) : "—", t: "La correctiva más costosa", d: car ? esc(car.nombre) : "", c: "b" },
      { n: mil(el.length), t: "Elementos con precio", d: ec[0] ? "el mayor: " + esc(ec[0].nombre) : "", c: "d", ico: "sello" }
    ]);
    var g = grupos(of, "regional").map(function (q) { return { k: q.k, v: prom(q.f, "corr"), tip: pesos(prom(q.f, "corr")) + " en promedio · " + mil(q.f.length) + " oficinas" }; }).sort(function (a, b) { return b.v - a.v; });
    T.barras($("b4"), g, "#0B2E6F", pesos);
    $("t4").innerHTML = '<tr><th>Elemento</th><th class="num">Sin IVA</th><th class="num">Con IVA</th></tr>' + ec.map(function (o) { return "<tr><td>" + esc(o.nombre) + '</td><td class="num">' + pesos(o.sinIva) + '</td><td class="num"><b>' + pesos(o.conIva) + "</b></td></tr>"; }).join("");
    pintaTar = pintaTar || T.tabla({ th: "th4", tb: "tb4", pie: "pie4", buscador: "buscar4", orden: "nombre", asc: true,
      cols: [{ k: "nombre", t: "Oficina" }, { k: "regional", t: "Regional" }, { k: "zonal", t: "Zonal" }, { k: "deptoTxt", t: "Departamento" }, { k: "regimen", t: "Régimen" }, { k: "corr", t: "Visita correctiva", n: 1, f: pesos }, { k: "prev", t: "Visita preventiva", n: 1, f: pesos }],
      buscar: function (d) { return norm([d.nombre, d.regional, d.zonal, d.deptoTxt, d.regimen].join(" ")); } });
    pintaTar(of);
  }

  /* ===================== 5. INCIDENTES: ¿CÓMO VAMOS? ===================== */
  /* igual que en el Excel: un caso justificado no cuenta en el ANS */
  function cuentaAns(d) { return d.justTxt !== "Justificado"; }
  function calcI(f) {
    var n = f.filter(function (d) { return d.min != null; }), ev = cont(f, cuentaAns), ok = cont(f, function (d) { return d.cumple && cuentaAns(d); }), inc = cont(f, function (d) { return d.esInc; });
    return { tot: f.length, inc: inc, req: f.length - inc, ev: ev, ju: f.length - ev, ok: ok, no: cont(f, function (d) { return d.ansTxt === "No cumple" && cuentaAns(d); }), ab: cont(f, function (d) { return d.abierto; }), min: n.length ? suma(n, function (d) { return d.min; }) / n.length : null };
  }
  function mesesI(f) { var s = {}; f.forEach(function (d) { if (d.mesI) s[d.mesI] = 1; }); return Object.keys(s).sort(); }
  function apilaAns(gr) { return gr.map(function (g) { return { k: g.k, p: { ok: cont(g.f, function (d) { return d.cumple && cuentaAns(d); }), no: cont(g.f, function (d) { return d.ansTxt === "No cumple" && cuentaAns(d); }), ju: cont(g.f, function (d) { return !cuentaAns(d); }) } }; }); }
  var P_ANS = [{ k: "ok", l: "Dentro del plazo", c: C_OK }, { k: "no", l: "Fuera del plazo", c: C_NO }, { k: "ju", l: "Justificado, no cuenta", c: "#B9C4D4" }];
  function pieAns(q, t) { return mil(t) + "<small>" + (q.p.ok + q.p.no ? p0(q.p.ok, q.p.ok + q.p.no) + " cumple" : "no cuentan") + "</small>"; }
  var C_EST = { "Cerrado": "#2E8B57", "Solucionado": "#2E8B8B", "Pendiente": "#C0392B", "Reactivado": "#E07A3F", "Anulado": "#B9C4D4" };
  function tab5(f, ctx) {
    var c = calcI(f), fm = ctx.base(["mesI"]), ms = mesesI(fm).slice(-13), todos = ctx.base(["justTxt"]), ju = todos.filter(function (d) { return d.justTxt === "Justificado"; });
    T.kpis($("k5"), [
      { n: mil(c.tot), t: "Casos registrados", d: c.ju ? mil(c.ju) + " con justificación" : "en la selección", ico: "sobre" },
      { n: mil(c.inc), t: "Incidentes", d: p0(c.inc, c.tot) + " de los casos", c: "m", ico: "alerta" },
      { n: mil(c.req), t: "Requerimientos de servicio", d: c.req ? "por cada uno, " + (c.inc / c.req).toLocaleString("es-CO", { maximumFractionDigits: 1 }) + " incidentes" : "", c: "c", ico: "doc" },
      { n: c.ev ? p0(c.ok, c.ev) : "—", t: "Cumplen el ANS", d: mil(c.ok) + " de " + mil(c.ev) + " que cuentan, primer nivel", c: "ok", ico: "check" },
      { n: horasTxt(c.min), t: "Tiempo promedio de atención", d: "por caso", c: "d", ico: "reloj" },
      { n: mil(c.ab), t: "Siguen abiertos", d: "pendientes o reactivados", c: c.ab ? "b" : "ok", ico: "bandera" }
    ]);
    var g = ms.map(function (m) { return calcI(fm.filter(function (d) { return d.mesI === m; })); });
    T.combinada($("cm5"), { etiquetas: ms.map(function (m) { return T.MESES[+m.slice(5) - 1]; }), etiquetasLargas: ms.map(mesLargo), apiladas: true,
      barras: [{ n: "Incidentes", c: "#0B2E6F", v: g.map(function (x) { return x.inc; }) }, { n: "Requerimientos de servicio", c: "#00A6A5", v: g.map(function (x) { return x.req; }) }],
      linea: { n: "% que cumple el ANS", c: "#AB1036", v: g.map(function (x) { return x.ev ? pct(x.ok, x.ev) : null; }) } });
    T.dona($("d5"), grupos(f, "estadoI").map(function (x) { return { l: x.k, v: x.f.length, c: C_EST[x.k] || "#8E5BA6" }; }), "casos");
    T.apiladas($("a5"), apilaAns(grupos(f, "tipoCaso")), P_ANS, { pie: pieAns });
    T.apiladas($("a5b"), apilaAns([["Hasta 1 hora", 0, 60], ["1 a 4 horas", 60, 240], ["4 a 24 horas", 240, 1440], ["1 a 3 días", 1440, 4320], ["Más de 3 días", 4320, 1e12]].map(function (r, i) { return { k: r[0], f: f.filter(function (d) { return d.min != null && (i ? d.min > r[1] : d.min >= 0) && d.min <= r[2]; }) }; })), P_ANS, { pie: pieAns });
    $("t5j").textContent = mil(ju.length) + " de " + mil(todos.length) + " casos tienen una causa que justifica el tiempo y no cuentan en el ANS, igual que en el Excel. Con el filtro «Justificación» se ven solo unos u otros.";
    T.barras($("b5"), T.agrupar(ju, "causa"), "#683065");
  }

  /* ===================== 6. ¿QUÉ FALLA? ===================== */
  function tab6(f) {
    var cat = T.agrupar(f, "categoria"), el = grupos(f, "elemento"), top3 = suma(cat.slice(0, 3), function (x) { return x.v; }), sr = cont(f, function (d) { return d.elemento === "Sin registrar"; });
    T.kpis($("k6"), [
      { n: esc(cat[0] ? cat[0].k : "—"), t: "Lo que más se repite", d: cat[0] ? mil(cat[0].v) + " casos, " + p0(cat[0].v, f.length) : "", ico: "alerta" },
      { n: p0(top3, f.length), t: "En tres motivos", d: esc(cat.slice(0, 3).map(function (x) { return x.k; }).join(", ")), c: "c" },
      { n: mil(cat.length), t: "Motivos distintos", d: "en la selección", c: "d", ico: "lupa" },
      { n: mil(sr), t: "Sin elemento registrado", d: p0(sr, f.length) + " de los casos", c: sr ? "b" : "ok" }
    ]);
    T.barras($("b6"), cat.slice(0, 18), "#0B2E6F");
    T.apiladas($("a6"), apilaAns(el.slice(0, 10)), P_ANS, { pie: pieAns });
    T.barras($("b6t"), T.agrupar(f.filter(function (d) { return d.tarea !== "Sin registrar"; }), "tarea").slice(0, 10), "#00A6A5");
  }

  /* ===================== 7. ¿EN QUÉ OFICINAS? ===================== */
  function tab7(f) {
    var con = f.filter(function (d) { return d.oficina && !d.masivo; }), gr = grupos(con, "oficina"), mas = cont(f, function (d) { return d.masivo; }), sin = cont(f, function (d) { return d.sinOf; }), rep = gr.filter(function (g) { return g.f.length >= 5; });
    T.kpis($("k7"), [
      { n: mil(gr.length), t: "Oficinas con casos", d: mil(con.length) + " casos con oficina", ico: "obra" },
      { n: esc(gr[0] ? gr[0].k : "—"), t: "La que más reporta", d: gr[0] ? mil(gr[0].f.length) + " casos" : "", c: "c" },
      { n: mil(rep.length), t: "Con cinco casos o más", d: mil(suma(rep, function (g) { return g.f.length; })) + " casos entre todas", c: "d" },
      { n: mil(mas), t: "Fallas masivas", d: "casos de alcance nacional", c: mas ? "m" : "ok", ico: "alerta" },
      { n: mil(sin), t: "Sin oficina registrada", d: p0(sin, f.length) + " de los casos", c: sin ? "b" : "ok" }
    ]);
    T.apiladas($("a7"), apilaAns(gr.slice(0, 20)), P_ANS, { pie: pieAns });
    $("t7").innerHTML = '<tr><th>Oficina</th><th class="num">Casos</th><th class="num">Incidentes</th><th class="num">Cumplen ANS</th><th class="num">Tiempo promedio</th><th>Motivo más frecuente</th></tr>' + gr.slice(0, 20).map(function (g) {
      var c = calcI(g.f), k = T.agrupar(g.f, "categoria")[0]; return "<tr><td><b>" + esc(g.k) + '</b></td><td class="num">' + mil(c.tot) + '</td><td class="num">' + mil(c.inc) + '</td><td class="num">' + (c.ev ? p0(c.ok, c.ev) : "—") + '</td><td class="num">' + horasTxt(c.min) + "</td><td>" + esc(k.k) + "</td></tr>"; }).join("");
  }

  /* ===================== 8. UNO POR UNO (INCIDENTES) ===================== */
  var pintaInc = null;
  function tab8(f) {
    var ab = f.filter(function (d) { return d.abierto; }).sort(function (a, b) { return a.fReg - b.fReg; });
    $("t8").innerHTML = ab.length ? '<tr><th>Caso</th><th>Registro</th><th class="num">Días abierto</th><th>Oficina</th><th>Asunto</th><th>Prioridad</th><th>Estado</th><th>ANS</th></tr>' + ab.map(function (d) {
      return "<tr><td>" + esc(d.caso) + "</td><td>" + T.fechaTxt(d.fReg) + '</td><td class="num"><b>' + (d.fReg ? mil(T.dias(d.fReg, B.hoy)) : "—") + "</b></td><td>" + esc(d.oficina || "Sin registrar") + '</td><td class="nota">' + esc(d.asunto) + "</td><td>" + esc(PRI[norm(d.prioridad)] || d.prioridad || "—") + "</td><td>" + esc(d.estadoI) + "</td><td>" + pill(d.cumple ? "ok" : "ma", d.ansTxt) + "</td></tr>"; }).join("") : "<tr><td>No hay casos abiertos en la selección.</td></tr>";
    pintaInc = pintaInc || T.tabla({ th: "th8", tb: "tb8", pie: "pie8", buscador: "buscar8", orden: "fReg",
      cols: [{ k: "caso", t: "Caso" }, { k: "tipoCaso", t: "Tipo" }, { k: "fReg", t: "Registro" }, { k: "oficina", t: "Oficina" }, { k: "asunto", t: "Asunto", w: 1 }, { k: "elemento", t: "Elemento" }, { k: "categoria", t: "Motivo", w: 1 }, { k: "estadoI", t: "Estado" },
             { k: "min", t: "Tiempo", n: 1, f: function (v) { return horasTxt(v); } }, { k: "ansTxt", t: "ANS", f: function (v) { return pill(v === "Cumple" ? "ok" : v === "No cumple" ? "ma" : "gr", v); } }, { k: "justTxt", t: "Justificación" }],
      buscar: function (d) { return norm([d.caso, d.tipoCaso, d.oficina, d.asunto, d.elemento, d.categoria, d.estadoI].join(" ")); } });
    pintaInc(f);
  }
  var PRI = { "HIGH": "Alta", "MEDIUM": "Media", "LOW": "Baja", "MUY BAJA": "Muy baja" };

  /* ===================== 9. MANTENIMIENTOS: ¿CÓMO VAN LAS VISITAS? ===================== */
  var C_ESC = { "Proveedor": "#0B2E6F", "Soporte Nueva EPS": "#00A6A5", "Por definir (fase 2)": "#B9C4D4" };
  var C_ANSM = { "Cumple": "#2E8B57", "No cumple": "#C0392B", "Escalado a Nueva EPS": "#00A6A5", "Sin programar (fase 2)": "#B9C4D4" };
  var SEG = [ /* categoría -> en qué va */
    { k: "Visita", t: "Programación de la primera visita", c: "#2F6FA8", ico: "reloj", d: "categoría Visita" }, { k: "Laboratorio", t: "Aprobación del elemento", c: "#683065", ico: "lupa", d: "categoría Laboratorio" },
    { k: "Comercial", t: "Cotización del elemento", c: "#C77D2E", ico: "doc", d: "categoría Comercial" }, { k: "Garantía", t: "En garantía", c: "#2E8B57", ico: "check", d: "categoría Garantía" }, { k: "Robo", t: "Robo", c: "#C0392B", ico: "alerta", d: "categoría Robo" }
  ];
  function calcM(f) {
    var a = f.filter(function (d) { return d.dProv != null; }), b = f.filter(function (d) { return d.dNeps != null; });
    return { of: unicas(f), n: f.length, dp: a.length ? suma(a, function (d) { return d.dProv; }) / a.length : null, nP: a.length, dn: b.length ? suma(b, function (d) { return d.dNeps; }) / b.length : null, nN: b.length,
      sol: unicas(f.filter(function (d) { return d.solTxt === "Sí"; })), v2: cont(f, function (d) { return d.fVis2; }), si: unicas(f.filter(function (d) { return d.progTxt === "Sí"; })), no: unicas(f.filter(function (d) { return d.progTxt === "No"; })) };
  }
  function dec1(v) { return v == null ? "—" : v.toLocaleString("es-CO", { maximumFractionDigits: 1 }); }
  /* incidentes no justificados de todo el periodo: base del % de escalamiento */
  function incidentesBase(ctx) { return cont(ctx.datos(), function (d) { return d.v === "incidentes" && d.esInc && d.justTxt === "No justificado"; }); }
  function barrasOf(id, l, tot, et) {
    T.barras($(id), l.map(function (x) { var e = et(x.k); return { k: e[0], v: x.v, c: e[1], tip: mil(x.v) + " oficinas · " + mil(x.n) + " solicitudes" }; }), null, function (v) { return mil(v) + " · " + p0(v, tot); }, { max: tot });
  }
  function pieU(q) { return mil(q.u); }
  function tab9(f, ctx) {
    var c = calcM(f), ib = incidentesBase(ctx);
    T.kpis($("k9"), [
      { n: mil(c.of), t: "Oficinas escaladas a visita", d: mil(c.n) + " solicitudes", ico: "obra" },
      { n: p0(c.of, ib), t: "Escalamiento a sitio", d: "oficinas frente a " + mil(ib) + " incidentes", c: "d", ico: "flecha" },
      { n: dec1(c.dp), t: "Días hábiles del proveedor", d: c.nP ? "promedio de " + mil(c.nP) + " visitas" : "sin visitas en la selección", c: "c", ico: "reloj" },
      { n: dec1(c.dn), t: "Días hábiles de Nueva EPS", d: c.nN ? "promedio de " + mil(c.nN) + " visitas" : "sin visitas en la selección", c: "b", ico: "reloj" },
      { n: mil(c.sol), t: "Oficinas solucionadas", d: p0(c.sol, c.of) + " de las escaladas", c: "ok", ico: "check" },
      { n: mil(c.v2), t: "Con segunda visita", d: "fecha ya registrada", c: "", ico: "bandera" }
    ]);
    T.camino($("ca9"), SEG.map(function (s) { return { l: s.t, d: s.d, v: unicas(f.filter(function (d) { return d.categoriaM === s.k; })), c: s.c, ico: s.ico }; }), c.of);
    /* barras sobre el total de oficinas: una oficina con dos solicitudes puede estar en dos grupos, por eso no suman 100% */
    barrasOf("d9", agrupaOf(f, "escalTxt"), c.of, function (k) { return [k, C_ESC[k]]; });
    barrasOf("d9b", agrupaOf(f, "progTxt"), c.of, function (k) { return k === "Sí" ? ["Programada", "#2E8B8B"] : [k === "No" ? "Sin programar" : k, "#E0A030"]; });
    barrasOf("d9c", agrupaOf(f, "solTxt"), c.of, function (k) { return k === "Sí" ? ["Solucionada", "#2E8B57"] : [k === "No" ? "Sin solucionar" : k, "#C0392B"]; });
    barrasOf("b9", agrupaOf(f, "ansTxtM"), c.of, function (k) { return [k, C_ANSM[k]]; });
    var es = agrupaOf(f, "escalTxt");
    T.apiladas($("a9"), es.map(function (x) { return { k: x.k, u: x.v, p: { s: unicas(x.f.filter(function (d) { return d.solTxt === "Sí"; })), n: unicas(x.f.filter(function (d) { return d.solTxt !== "Sí"; })) } }; }), [{ k: "s", l: "Solucionadas", c: "#2E8B57" }, { k: "n", l: "Sin solucionar", c: "#E07A3F" }], { pie: pieU });
  }

  /* ===================== 10. ¿QUÉ SE DAÑA? ===================== */
  var PCAT = SEG.map(function (s) { return { k: s.k, l: s.k, c: s.c }; });
  function tab10(f) {
    var el = agrupaOf(f, "elementoM"), pa = agrupaOf(f, "parte"), vv = suma(f, function (d) { return d.vVis; }), ve = suma(f, function (d) { return d.vElem; }), fa = T.agrupar(f.filter(function (d) { return d.falta; }), "falta");
    T.kpis($("k10"), [
      { n: esc(el[0] ? el[0].k : "—"), t: "Lo que más se daña", d: el[0] ? mil(el[0].v) + " oficinas" : "", ico: "alerta" },
      { n: esc(pa[0] ? pa[0].k : "—"), t: "Parte del sistema", d: pa[0] ? mil(pa[0].v) + " oficinas" : "", c: "c" },
      { n: mm(vv), t: "Valor de las visitas", d: mil(cont(f, function (d) { return d.vVis; })) + " solicitudes con valor", c: "d" },
      { n: mm(ve), t: "Valor de los elementos", d: mil(cont(f, function (d) { return d.vElem; })) + " solicitudes con valor", c: "b" }
    ]);
    T.apiladas($("a10"), el.map(function (x) { var p = {}; PCAT.forEach(function (q) { p[q.k] = unicas(x.f.filter(function (d) { return d.categoriaM === q.k; })); }); return { k: x.k, u: x.v, p: p }; }), PCAT, { pie: pieU });
    barrasOf("d10", pa, unicas(f), function (k) { return [k, "#0B2E6F"]; });
    T.barras($("b10"), fa.slice(0, 14), "#C77D2E");
    $("b10-n").textContent = "Lo que se anotó en la visita. " + mil(f.length - suma(fa, function (x) { return x.v; })) + " de " + mil(f.length) + " solicitudes no lo tienen registrado.";
  }

  /* ===================== 11. ¿DÓNDE ESTÁN? ===================== */
  function tab11(f, ctx) {
    var dep = agrupaOf(f, "deptoM"), reg = agrupaOf(f, "regionalM"), vals = {};
    f.forEach(function (d) { if (d.depMapa) (vals[d.depMapa] = vals[d.depMapa] || {})[d.idOf] = 1; }); Object.keys(vals).forEach(function (k) { vals[k] = Object.keys(vals[k]).length; });
    var rep = grupos(f, "idOf").filter(function (g) { return g.f.length > 1; });
    T.kpis($("k11"), [
      { n: mil(unicas(f)), t: "Oficinas", d: "en " + mil(dep.length) + " departamentos", ico: "obra" },
      { n: esc(reg[0] ? reg[0].k : "—"), t: "Regional con más", d: reg[0] ? mil(reg[0].v) + " oficinas" : "", c: "c" },
      { n: esc(dep[0] ? dep[0].k : "—"), t: "Departamento con más", d: dep[0] ? mil(dep[0].v) + " oficinas" + (dep[1] && dep[1].v === dep[0].v ? ", igual que " + esc(dep[1].k) : "") : "", c: "d" },
      { n: mil(rep.length), t: "Con más de una solicitud", d: "oficinas que repiten", c: "b" }
    ]);
    T.mapa($("m11"), vals, { sel: ctx.filtro.deptoM ? [T.depMapa(ctx.filtro.deptoM)] : [], etiqueta: function (v) { return mil(v) + (v === 1 ? " oficina" : " oficinas"); }, alClic: function (d) { var n = T.depBonito(d); if (dep.some(function (x) { return x.k === n; }) || ctx.filtro.deptoM === n) ctx.ponerFiltro("deptoM", n); } });
    T.apiladas($("a11"), reg.map(function (x) { return { k: x.k, u: x.v, p: { s: unicas(x.f.filter(function (d) { return d.solTxt === "Sí"; })), p: unicas(x.f.filter(function (d) { return d.solTxt !== "Sí" && d.progTxt === "Sí"; })), n: unicas(x.f.filter(function (d) { return d.solTxt !== "Sí" && d.progTxt !== "Sí"; })) } }; }),
      [{ k: "s", l: "Solucionadas", c: "#2E8B57" }, { k: "p", l: "Con visita programada", c: "#E0A030" }, { k: "n", l: "Sin programar", c: "#C0392B" }], { pie: pieU });
    T.barras($("b11"), dep.slice(0, 10), "#6B8E23");
  }

  /* ===================== 12. UNO POR UNO (MANTENIMIENTOS) ===================== */
  var pintaMan = null;
  function tab12(f) {
    pintaMan = pintaMan || T.tabla({ th: "th12", tb: "tb12", pie: "pie12", buscador: "buscar12", orden: "fCaso", asc: true,
      cols: [{ k: "caso", t: "Caso" }, { k: "oficina", t: "Oficina" }, { k: "regionalM", t: "Regional" }, { k: "deptoM", t: "Departamento" }, { k: "fCaso", t: "Fecha del caso" }, { k: "abiertoM", t: "Días abierto", n: 1 }, { k: "parte", t: "Parte" }, { k: "elementoM", t: "Elemento", w: 1 },
             { k: "categoriaM", t: "Categoría" }, { k: "escalTxt", t: "Escalado a" }, { k: "fVis", t: "Visita del proveedor" }, { k: "dProv", t: "Días hábiles", n: 1 }, { k: "ansTxtM", t: "ANS", f: function (v) { return pill(v === "Cumple" ? "ok" : v === "No cumple" ? "ma" : "gr", v); } },
             { k: "solTxt", t: "Solucionado", f: function (v) { return pill(v === "Sí" ? "ok" : "al", v); } }, { k: "falta", t: "Qué falta", w: 1 }, { k: "falla", t: "Falla reportada", w: 1 }],
      buscar: function (d) { return norm([d.caso, d.oficina, d.regionalM, d.deptoM, d.elementoM, d.parte, d.categoriaM, d.escalTxt, d.falla, d.falta].join(" ")); } });
    pintaMan(f);
  }

  /* ========================= MONTAJE ========================= */
  var az = { c: "#0B2E6F", t: "#EEF2FA" }, te = { c: "#0E7F86", t: "#EAF6F6" }, mo = { c: "#683065", t: "#F6F0F6" }, na = { c: "#C77D2E", t: "#FCF4EA" }, ro = { c: "#B04A6E", t: "#FBF0F4" }, ve = { c: "#6B8E23", t: "#F4F7EC" };
  var CTX = T.montar({
    clave: "filas", hojas: HOJAS,
    nombre: "Tablero de control integral del sistema de gestión de filas",
    nombresPestanas: ["¿Cómo va el contrato?", "¿En qué se ha gastado?", "¿Dónde está cada factura?", "¿Cuánto cuesta cada servicio?", "¿Cómo vamos con los casos?", "¿Qué falla?", "¿En qué oficinas?", "Caso por caso",
                      "¿Cómo van las visitas?", "¿Qué se daña?", "¿Dónde están?", "Solicitud por solicitud"],
    tonos: [az, te, mo, na, az, te, ve, ro, az, na, ve, ro],
    vistas: [
      { k: "contrato", t: "Vista del contrato", d: "presupuesto, facturación, descuentos y tarifas", ico: "doc", tabs: [1, 2, 3, 4] },
      { k: "incidentes", t: "Vista de incidentes", d: "casos de soporte y cumplimiento del ANS", ico: "alerta", tabs: [5, 6, 7, 8] },
      { k: "mantenimientos", t: "Vista de mantenimientos", d: "visitas en sitio, elementos y seguimiento", ico: "obra", tabs: [9, 10, 11, 12] }
    ],
    deVista: function (d, k) { return d.v === k; },
    mapear: mapear,
    filtros: [
      { campo: "mes", todos: "Todos", vistas: ["contrato"], bonito: mesTxt },
      { campo: "rubro", todos: "Todos", vistas: ["contrato"], orden: function (a, b) { return B.rubros.indexOf(a) - B.rubros.indexOf(b); } },
      { campo: "regimen", todos: "Todos", vistas: ["contrato"] },
      { campo: "mesI", todos: "Todos", vistas: ["incidentes"], bonito: mesTxt },
      { campo: "tipoCaso", todos: "Todos", vistas: ["incidentes"] },
      { campo: "estadoI", todos: "Todos", vistas: ["incidentes"] },
      { campo: "ansTxt", todos: "Todos", vistas: ["incidentes"] },
      { campo: "justTxt", todos: "Todos los casos", vistas: ["incidentes"] },
      { campo: "regionalM", todos: "Todas", vistas: ["mantenimientos"], cascada: true },
      { campo: "deptoM", todos: "Todos", vistas: ["mantenimientos"], cascada: true },
      { campo: "escalTxt", todos: "Todos", vistas: ["mantenimientos"] },
      { campo: "progTxt", todos: "Todos", vistas: ["mantenimientos"] },
      { campo: "solTxt", todos: "Todos", vistas: ["mantenimientos"] },
      { campo: "faseTxt", todos: "Todos", vistas: ["mantenimientos"] }
    ],
    pintar: { 1: tab1, 2: tab2, 3: tab3, 4: tab4, 5: tab5, 6: tab6, 7: tab7, 8: tab8, 9: tab9, 10: tab10, 11: tab11, 12: tab12 },
    alcance: function (f, total, hay, F, vista) {
      if (vista === "contrato") { var n = f.filter(function (d) { return !d.eje; }), t = {}; n.forEach(function (d) { t[d.num] = 1; }); return "Viendo " + (F.mes ? mesLargo(F.mes).toLowerCase() : "todo el contrato, con ejecución hasta " + mesLargo(B.ultimo).toLowerCase()) + " · " + mil(Object.keys(t).length) + " facturas"; }
      return "Viendo " + mil(f.length) + " de " + mil(total) + (vista === "incidentes" ? " casos" : " solicitudes · " + mil(unicas(f)) + " oficinas");
    },
    exportar: {
      contrato: { archivo: "facturacion-filas.csv", filtrar: function (d) { return !d.eje; }, cols: [{ k: "num", t: "Factura" }, { k: "mes", t: "Período" }, { k: "concepto", t: "Concepto" }, { k: "rubro0", t: "Rubro" }, { k: "regimen", t: "Régimen" }, { k: "vPres", t: "Valor presentado" }, { k: "vVal", t: "Valor validado" }, { k: "estado", t: "Estado" }, { k: "area", t: "Quién la tiene" }, { k: "fRec", t: "Fecha de recepción" }, { k: "diasT", t: "Días en trámite" }, { k: "sem", t: "Semáforo" }, { k: "reemplazo", t: "Factura que la reemplaza" }, { k: "motivo", t: "Observación" }] },
      incidentes: { archivo: "incidentes-filas.csv", cols: [{ k: "caso", t: "Caso" }, { k: "tipoCaso", t: "Tipo" }, { k: "fReg", t: "Fecha de registro" }, { k: "fSol", t: "Fecha de solución" }, { k: "oficina", t: "Oficina" }, { k: "asunto", t: "Asunto" }, { k: "elemento", t: "Elemento" }, { k: "categoria", t: "Motivo" }, { k: "tarea", t: "Tarea realizada" }, { k: "estadoI", t: "Estado" }, { k: "min", t: "Tiempo (minutos)" }, { k: "ansTxt", t: "ANS" }, { k: "justTxt", t: "Justificación" }, { k: "causa", t: "Causa" }] },
      mantenimientos: { archivo: "mantenimientos-filas.csv", cols: [{ k: "caso", t: "Caso" }, { k: "oficina", t: "Oficina" }, { k: "regionalM", t: "Regional" }, { k: "deptoM", t: "Departamento" }, { k: "fCaso", t: "Fecha del caso" }, { k: "parte", t: "Parte" }, { k: "tipoM", t: "Tipo" }, { k: "elementoM", t: "Elemento" }, { k: "categoriaM", t: "Categoría" }, { k: "faseTxt", t: "Fase 1" }, { k: "escalTxt", t: "Escalado a" }, { k: "progTxt", t: "Programado" }, { k: "fVis", t: "Visita del proveedor" }, { k: "dProv", t: "Días hábiles del proveedor" }, { k: "fVisN", t: "Visita de Nueva EPS" }, { k: "dNeps", t: "Días hábiles de Nueva EPS" }, { k: "ansTxtM", t: "ANS" }, { k: "solTxt", t: "Solucionado" }, { k: "falta", t: "Qué falta" }, { k: "vVis", t: "Valor visita" }, { k: "vElem", t: "Valor elemento" }, { k: "falla", t: "Falla" }] }
    }
  });
  window.FIL_DEP = { ctx: CTX, base: function () { return B; }, contrato: contrato, facturas: facturas, alertas: alertas, calcI: calcI, cuentaAns: cuentaAns, calcM: calcM, mesesI: mesesI, grupos: grupos, agrupaOf: agrupaOf, unicas: unicas, incidentesBase: incidentesBase,
    RUTA: RUTA, SEG: SEG, C_EST: C_EST, C_ESC: C_ESC, mm: mm, pesos: pesos, p1: p1, p0: p0, dec1: dec1, horasTxt: horasTxt, mesTxt: mesTxt, mesLargo: mesLargo, suma: suma, parte: parte, COLR: COLR };
})();
