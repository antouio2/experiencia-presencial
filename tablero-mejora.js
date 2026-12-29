/* ============================================================
   TABLERO DE PLANES DE MEJORA
   Dirección de Experiencia Presencial · Nueva EPS

   Lee la hoja «Tabla planes de mejora» del archivo central: una
   fila por hallazgo. Un plan es la combinación de vigencia, oficina
   y fecha del informe (igual que el Excel «Control de planes de
   mejora»), y se cumple cuando todos sus hallazgos están cerrados.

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
  var HOJAS = [
    { id: "matriz", etiqueta: "Matriz de planes de mejora", requerida: true,
      nombres: ["Tabla planes de mejora", "Planes_Mejora", "Planes de mejora"],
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
    estado:    ["Estado de Hallazgo", "Estado del hallazgo", "Estado", "Pendiente"],
    hallazgo:  ["DESCRIPCIÓN DEL HALLAZGO", "Descripción del hallazgo"],
    accion:    ["Acciones de mejoramiento"],
    fInf:      ["Fecha que llego el informe", "Fecha que llegó el informe"],
    fEnv:      ["Fecha se envío el plan de Mejora", "Fecha se envió el plan de Mejora"],
    riesgo:    ["Riesgo de traslado a investigación"],
    nota:      ["Seguimiento del plan"],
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
    { k: "aprob",  busca: "APROBACION", l: "Pendiente aprobación del plan por la SNS",  d: "La Superintendencia revisa el plan propuesto", c: "#8E5BA6", ico: "sello" },
    { k: "curso",  busca: null,         l: "Pendiente",     d: "El área responsable ejecuta la mejora",        c: "#E07A3F", ico: "reloj" },
    { k: "evid",   busca: "EVIDENCIA",  l: "Pendiente evidencia de la oficina", d: "La oficina debe enviar los soportes",          c: "#E0A030", ico: "doc" },
    { k: "acept",  busca: "ACEPTACION", l: "Pendiente aceptación de la SNS",   d: "Soportes enviados; falta el visto bueno",      c: "#2F6FA8", ico: "lupa" },
    { k: "cerr",   busca: "CERRADO",    l: "Cerrado",             d: "Hallazgo subsanado y aceptado",                c: "#2E8B57", ico: "check" }
  ];

  /* Criterios con nombre antiguo o escrito distinto → nombre vigente */
  var CRITERIOS = {
    "MODELO DE SERVICIO": "Modelo de atención", "MODELO DE ATENCION": "Modelo de atención",
    "INFRAESTRUCTURA": "Infraestructura física", "INFRAESTRUCTURA FISICA": "Infraestructura física",
    "DOTACION": "Dotación operativa", "DOTACION OPERATIVA": "Dotación operativa",
    "CAPACIDAD INSTALADA": "Capacidad instalada para la atención", "CAPACIDAD INSTALADA PARA LA ATENCION": "Capacidad instalada para la atención",
    "SST": "Seguridad y Salud en el Trabajo", "ELEMENTOS DE SST": "Seguridad y Salud en el Trabajo",
    "IDONEIDAD": "Formación e idoneidad", "SISTEMA DE ADMINISTRACION DE TURNOS": "Sistema Administración de Turnos", "FORMACION E IDONEIDAD": "Formación e idoneidad",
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

    var out = filas.map(function (f) {
      var o = {};
      Object.keys(mapa).forEach(function (c) { o[c] = f[mapa[c]]; });
      ["fAud", "fInf", "fEnv", "fIni", "fFin", "fUltSeg", "fProxSeg"].forEach(function (c) { o[c] = T.fecha(o[c]); });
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
      /* una terminación anterior al inicio está por revisar: no cuenta como fecha */
      o.fFinV = o.fFin && !(o.fIni && o.fFin < o.fIni) ? o.fFin : null;
      o.vencido = !o.cerrado && !!o.etapa && !!o.fFinV && o.fFinV < hoy;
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
      o.plan = o.anio + "|" + norm(o.oficina) + "|" + (o.fInf ? +o.fInf : "");
      o.riesgo = norm(o.riesgo); o.nota = T.sinMarca(o.nota);
      o.id = T.limpio(o.id);
      return o;
    }).filter(function (o) { return o.oficina && o.etapa; });   /* fuera las filas vacías */
    armarPlanes(out, hoy);
    return out;
  }

  /* fechas y estado de cada plan, con todos sus hallazgos:
     inicio más temprano, terminación más tardía, y los días hasta hoy */
  var PLAN = {}, AVISO = 30;      /* AVISO: días para «Próximo a vencer» */
  var EST_PLAN = [
    { k: "Vencido", c: "#C0392B", p: "ma" }, { k: "Próximo a vencer", c: "#E0A030", p: "al" }, { k: "En plazo", c: "#2F6FA8", p: "gr" },
    { k: "Sin fechas", c: "#9AA6B6", p: "gr" }, { k: "Revisar fechas", c: "#8E5BA6", p: "gr" }, { k: "Cerrado", c: "#2E8B57", p: "ok" }
  ];
  function armarPlanes(datos, hoy) {
    PLAN = {};
    function menor(a, b) { return !b ? a : (!a || b < a ? b : a); }
    function mayor(a, b) { return !b ? a : (!a || b > a ? b : a); }
    datos.forEach(function (d) {
      var p = PLAN[d.plan] = PLAN[d.plan] || { id: d.plan, oficina: d.oficina, anio: d.anio, regional: d.regional, depto: d.deptoTxt, tipo: d.tipoOf, fInf: d.fInf, abi: 0, riesgo: "", nota: "" };
      p.fAud = menor(p.fAud, d.fAud); p.fEnv = mayor(p.fEnv, d.fEnv); p.ini = menor(p.ini, d.fIni); p.fin = mayor(p.fin, d.fFin);
      if (!d.cerrado) p.abi++;
      p.riesgo = p.riesgo || d.riesgo; p.nota = p.nota || d.nota;
    });
    var rep = {};
    Object.keys(PLAN).forEach(function (k) { var p = PLAN[k], q = p.anio + "|" + norm(p.oficina); rep[q] = (rep[q] || 0) + 1; });
    Object.keys(PLAN).forEach(function (k) {
      var p = PLAN[k], mal = p.ini && p.fin && p.fin < p.ini;
      p.nombre = p.oficina + (rep[p.anio + "|" + norm(p.oficina)] > 1 ? " (inf. " + (p.fInf ? ("0" + p.fInf.getDate()).slice(-2) + "/" + ("0" + (p.fInf.getMonth() + 1)).slice(-2) : "sin fecha") + ")" : "");
      p.dias = p.ini && p.fin && !mal ? T.dias(p.ini, p.fin) : null;
      p.venc = p.fin && !mal && p.abi ? Math.max(0, T.dias(p.fin, hoy)) : 0;
      p.estado = !p.abi ? "Cerrado" : !p.fin ? "Sin fechas" : mal ? "Revisar fechas" : p.venc > 0 ? "Vencido" : T.dias(hoy, p.fin) <= AVISO ? "Próximo a vencer" : "En plazo";
    });
    datos.forEach(function (d) { d.planEst = PLAN[d.plan].estado; });
  }
  /* primero los vencidos con más días, luego por fecha de terminación, los sin fechas y los cerrados */
  function ordenPlan(p) {
    var f = p.fin ? +p.fin / 864e5 : 0;
    return p.estado === "Vencido" ? 1e5 - p.venc * 10 : p.estado === "Cerrado" ? 9e6 + f : p.estado === "Sin fechas" || p.estado === "Revisar fechas" ? 3e6 : 2e6 + f;
  }

  /* ========================= CÁLCULOS ========================= */
  function planes(f) {
    var m = {};
    f.forEach(function (d) {
      var p = m[d.plan] = m[d.plan] || { oficina: PLAN[d.plan].nombre, pl: PLAN[d.plan], anio: d.anio, depto: d.deptoTxt, tipo: d.tipoOf, tot: 0, cer: 0, ven: 0, an: {}, fAud: PLAN[d.plan].fAud };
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
      { n: mil(c.planes), t: "Planes de mejora", d: mil(c.planesOk) + " cerrados al 100%", ico: "doc" },
      { n: mil(c.tot), t: "Hallazgos", d: "en la selección actual", c: "c", ico: "lupa" },
      { n: mil(c.cer), t: "Hallazgos cerrados", d: Math.round(pct(c.cer, c.tot)) + "% del total", c: "ok", ico: "check" },
      { n: mil(c.abi), t: "Hallazgos pendientes", d: Math.round(pct(c.abi, c.tot)) + "% del total · " + mil(c.ven) + " vencidos", c: "b", ico: "reloj" },
      { n: Math.round(pct(c.cer, c.tot)) + "%", t: "Cumplimiento", d: "cerrados sobre el total de hallazgos", c: "d", ico: "flecha" }
    ]);
    T.medidor($("g1a"), pct(c.planesOk, c.planes), "<b>" + mil(c.planesOk) + "</b> de " + mil(c.planes) + " planes cumplidos", "#6B8E23");
    T.medidor($("g1b"), pct(c.cer, c.tot), "<b>" + mil(c.cer) + "</b> de " + mil(c.tot) + " hallazgos cerrados", "#2E8B57");
    var fv = ctx.base(["anio"]), vg = grupos(fv, "anio").sort(function (a, b) { return a.k.localeCompare(b.k); });
    $("t1v").innerHTML = "<tr><th>Estado del hallazgo</th>" + vg.map(function (g) { return '<th class="num">Vigencia ' + esc(g.k) + '</th><th class="num">%</th>'; }).join("") + "</tr>" +
      ETAPAS.slice().reverse().map(function (e) {
        return '<tr><td><i class="pt" style="background:' + e.c + '"></i>' + esc(e.l) + "</td>" + vg.map(function (g) { var n = porEtapa(g.f)[e.k] || 0; return '<td class="num">' + mil(n) + '</td><td class="num">' + Math.round(pct(n, g.f.length)) + "%</td>"; }).join("") + "</tr>";
      }).join("") + "<tr class=\"tot\"><td>Total</td>" + vg.map(function (g) { return '<td class="num">' + mil(g.f.length) + '</td><td class="num">' + Math.round(pct(calc(g.f).cer, g.f.length)) + "% cerrado</td>"; }).join("") + "</tr>";
    T.apiladas($("a1"), grupos(fv, "anio").sort(function (a, b) { return a.k.localeCompare(b.k); }).map(function (g) {
      return { k: g.k, p: porEtapa(g.f) };
    }), PARTES_ETAPA, { porcentaje: true, clase: "corta", pie: function (x, tot) { return mil(tot) + "<small>hallazgos</small>"; } });
    var pe = porEtapa(f);
    T.camino($("cam1"), ETAPAS.map(function (e) { return { l: e.l, d: e.d, v: pe[e.k] || 0, c: e.c, ico: e.ico }; }), c.tot);
  }

  /* ===================== 7. ¿VAN A TIEMPO? ===================== */
  var VER_PLANES = "todos";
  function planesOrden(f) { return planes(f).sort(function (a, b) { return ordenPlan(a.pl) - ordenPlan(b.pl) || a.oficina.localeCompare(b.oficina); }); }
  function pillEst(e) { var x = EST_PLAN.filter(function (y) { return y.k === e; })[0]; return '<span class="pill ' + x.p + '">' + esc(e) + "</span>"; }
  function tab7(f, ctx) {
    var pl = planesOrden(f), n = {}; pl.forEach(function (p) { n[p.pl.estado] = (n[p.pl.estado] || 0) + 1; });
    var peor = pl.filter(function (p) { return p.pl.estado === "Vencido"; })[0];
    T.kpis($("k7"), [
      { n: mil(n["Vencido"] || 0), t: "Planes vencidos sin cerrar", d: peor ? "el más atrasado lleva " + mil(peor.pl.venc) + " días (" + esc(peor.oficina) + ")" : "ninguno", c: n["Vencido"] ? "m" : "ok", ico: "alerta" },
      { n: mil(n["Próximo a vencer"] || 0), t: "Próximos a vencer", d: "terminan en " + AVISO + " días o menos", c: "b", ico: "reloj" },
      { n: mil(n["En plazo"] || 0), t: "En plazo", d: "abiertos con tiempo por delante", c: "c", ico: "bandera" },
      { n: mil((n["Sin fechas"] || 0) + (n["Revisar fechas"] || 0)), t: "Sin fechas o por revisar", d: "faltan o no cuadran en la matriz", c: "d", ico: "lupa" },
      { n: mil(n["Cerrado"] || 0), t: "Cerrados", d: "todos sus hallazgos cerrados", c: "ok", ico: "check" }
    ]);
    $("c7").innerHTML = [["todos", "Todos"], ["pend", "Pendientes"], ["cerr", "Cerrados"]].map(function (x) { return '<button class="chip' + (x[0] === VER_PLANES ? " on" : "") + '" data-k="' + x[0] + '">' + x[1] + "</button>"; }).join("");
    Array.prototype.forEach.call($("c7").querySelectorAll(".chip"), function (b) { b.onclick = function () { VER_PLANES = b.getAttribute("data-k"); tab7(ctx.base(), ctx); }; });
    var ver = pl.filter(function (p) { return VER_PLANES === "todos" || (VER_PLANES === "cerr") === (p.pl.estado === "Cerrado"); });
    if (!ver.length) { $("cr7").innerHTML = '<p class="sub">Sin planes para esta selección.</p>'; return; }
    var hoy = T.hoy(), fs = [hoy]; ver.forEach(function (p) { ["fAud", "fInf", "fEnv", "ini", "fin"].forEach(function (k) { if (p.pl[k]) fs.push(p.pl[k]); }); });
    var tope = new Date(hoy.getFullYear() + 1, 5, 30), piso = new Date(Math.min.apply(null, ver.map(function (p) { return parseInt(p.anio, 10) || hoy.getFullYear(); })), 0, 1);
    var a = new Date(Math.max(+piso, Math.min.apply(null, fs.map(Number)))), z = new Date(Math.min(+tope, Math.max.apply(null, fs.map(Number))));
    T.cronograma($("cr7"), {
      desde: a, hasta: z, izq: "Plan de mejora", der: ["Cerrados / total", "Días del plan", "Días vencidos", "Estado"], anchoDer: [66, 56, 62, 126],
      filas: ver.map(function (p) {
        var x = p.pl, bs = [], ok = x.dias != null, t = "<b>" + esc(p.oficina) + " · " + esc(p.anio) + "</b>";
        if (ok) {
          var et = t + "Plan programado: " + T.fechaTxt(x.ini) + " a " + T.fechaTxt(x.fin) + " (" + mil(x.dias) + " días)";
          if (x.estado === "Cerrado" || x.fin <= hoy) bs.push({ a: x.ini, b: x.fin, c: "#A9D8B4", tip: et, t: mil(x.dias) });
          else { bs.push({ a: x.ini, b: x.ini < hoy ? hoy : x.ini, c: "#A9D8B4", tip: et, t: mil(x.dias) }, { a: x.ini > hoy ? x.ini : hoy, b: x.fin, c: "#C9DDF2", tip: et }); }
          if (x.venc) bs.push({ a: x.fin, b: hoy, c: "#C0392B", tip: t + "Vencido sin cerrar: " + mil(x.venc) + " días" });
        }
        return { t: p.oficina, s: "Vigencia " + p.anio, barras: bs,
          marcas: [{ f: x.fAud, s: "●", tip: t + "Auditoría: " + T.fechaTxt(x.fAud) }, { f: x.fInf, s: "◆", tip: t + "Llegó el informe: " + T.fechaTxt(x.fInf) }, { f: x.fEnv, s: "▲", tip: t + "Se envió el plan: " + T.fechaTxt(x.fEnv) }],
          der: [mil(p.cer) + " / " + mil(p.tot), x.dias == null ? "—" : mil(x.dias), x.venc ? '<b style="color:#C0392B">' + mil(x.venc) + "</b>" : "—", pillEst(x.estado)] };
      })
    });
  }

  /* ===================== 8. ¿CUÁLES TIENEN RIESGO? ===================== */
  function tab8(f) {
    var pl = planesOrden(f), rg = function (r) { return pl.filter(function (p) { return p.pl.riesgo === r; }); };
    var alto = rg("ALTO"), sin = pl.filter(function (p) { return !p.pl.riesgo; }), abiertos = pl.filter(function (p) { return p.pl.estado !== "Cerrado"; });
    T.kpis($("k8"), [
      { n: mil(alto.length), t: "Riesgo alto de traslado", d: alto.length ? esc(alto.map(function (p) { return p.oficina; }).join(", ")) : "ninguno", c: alto.length ? "m" : "ok", ico: "alerta" },
      { n: mil(rg("MEDIO").length), t: "Riesgo medio", d: "planes registrados", c: "b" },
      { n: mil(rg("BAJO").length), t: "Riesgo bajo", d: "planes registrados", c: "ok" },
      { n: mil(sin.length), t: "Sin registro de riesgo", d: "falta en Parámetros y cálculos, tabla 6", c: sin.length ? "d" : "ok", ico: "lupa" },
      { n: mil(abiertos.filter(function (p) { return p.pl.nota; }).length), t: "Abiertos con nota de seguimiento", d: "de " + mil(abiertos.length) + " planes abiertos", c: "c", ico: "doc" }
    ]);
    var PR = { ALTO: "ma", MEDIO: "al", BAJO: "ok" };
    $("t8").innerHTML = "<tr><th>Oficina</th><th>Vigencia</th><th>Estado</th><th class=\"num\">Cerrados / total</th><th class=\"num\">Pendientes</th><th class=\"num\">Días vencidos</th><th>Riesgo de traslado</th><th>Seguimiento</th></tr>" +
      pl.map(function (p) {
        return "<tr><td><b>" + esc(p.oficina) + "</b><small>" + esc(p.depto) + " · Regional " + esc(p.pl.regional) + "</small></td><td>" + esc(p.anio) + "</td><td>" + pillEst(p.pl.estado) + '</td><td class="num">' + mil(p.cer) + " / " + mil(p.tot) + '</td><td class="num">' + mil(p.tot - p.cer) +
          '</td><td class="num">' + (p.pl.venc ? mil(p.pl.venc) : "—") + '</td><td><span class="pill ' + (PR[p.pl.riesgo] || "gr") + '">' + (p.pl.riesgo ? titulo(p.pl.riesgo) : "Sin registro") + '</span></td><td class="nota">' + esc(p.pl.nota || "—") + "</td></tr>";
      }).join("");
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
    $("t2").innerHTML = "<tr><th>Departamento</th><th class=\"num\">Hallazgos</th><th class=\"num\">Pendientes</th><th class=\"num\">Vencidos</th><th class=\"num\">% del total</th></tr>" + grupos(f, "deptoTxt").map(function (g) {
      var k = calc(g.f); return "<tr><td>" + esc(g.k) + '</td><td class="num">' + mil(k.tot) + '</td><td class="num">' + mil(k.abi) + '</td><td class="num">' + mil(k.ven) + '</td><td class="num">' + Math.round(pct(k.tot, c.tot)) + "%</td></tr>"; }).join("");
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
    T.apiladas($("b3"), grupos(f.filter(function (d) { return d.tipif !== SC; }), "tipif").slice(0, 10).map(function (g) { return { k: g.k, p: partesEstado(g.f) }; }), PARTES_EST);
    T.apiladas($("a3t"), grupos(f, "tipoOf").map(function (g) { return { k: g.k, p: partesEstado(g.f) }; }), PARTES_EST, { pie: pieCer });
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
    var ab = f.filter(function (d) { return !d.cerrado; }), entre = function (a, b) { return ab.filter(function (d) { return d.vencido && d.diasVencido >= a && d.diasVencido <= b; }).length; };
    T.barras($("b4"), [["Sin fecha o por revisar", ab.filter(function (d) { return !d.fFinV; }).length, "#9AA6B6"], ["En plazo", ab.filter(function (d) { return d.fFinV && !d.vencido; }).length, "#2F6FA8"],
      ["1 a 30 días vencidos", entre(1, 30), "#E0A030"], ["31 a 90 días vencidos", entre(31, 90), "#E07A3F"], ["91 a 180 días vencidos", entre(91, 180), "#C0392B"], ["Más de 180 días vencidos", entre(181, 1e6), "#7A1F16"]].map(function (x) { return { k: x[0], v: x[1], c: x[2] }; }), "#2F6FA8");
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

    /* hallazgos según el mes en que llegó el informe, una serie por año */
    var fm = ctx.base(["anio"]), anios = {};
    fm.forEach(function (d) { if (d.fInf) anios[d.fInf.getFullYear()] = 1; });
    var la = Object.keys(anios).sort().slice(-2);
    var tonos = ["#9AB8D8", "#2F6FA8"];
    T.columnas($("col5"), {
      etiquetas: T.MESES, etiquetasLargas: T.MESES_L, leyenda: true, valores: false,
      barras: la.map(function (a, i) {
        return { n: a, c: tonos[(i + (la.length === 1 ? 1 : 0)) % 2], v: T.MESES.map(function (m, j) {
          var n = fm.filter(function (d) { return d.fInf && String(d.fInf.getFullYear()) === a && d.fInf.getMonth() === j; }).length; return n || null;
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
    clave: "mejora", hojas: HOJAS,
    nombre: "Tablero de planes de mejora",
    nombresPestanas: ["¿Cómo vamos?", "¿Dónde están?", "¿Qué se encontró?", "¿Quién debe actuar?", "¿Quién hace seguimiento?", "Uno por uno", "¿Van a tiempo?", "¿Cuáles tienen riesgo?"],
    tonos: [{ c: "#6B8E23", t: "#F4F7EC" }, { c: "#2E8B8B", t: "#EDF7F7" }, { c: "#C77D2E", t: "#FCF4EA" }, { c: "#8E5BA6", t: "#F7F1FA" },
            { c: "#2F6FA8", t: "#EFF5FB" }, { c: "#B04A6E", t: "#FBF0F4" }, { c: "#0B2E6F", t: "#EEF2FA" }, { c: "#C0392B", t: "#FBEFEE" }],
    mapear: mapear,
    filtros: [
      { campo: "anio", todos: "Todas", orden: function (a, b) { return b.localeCompare(a); } },
      { campo: "regional", todos: "Todas", cascada: true },
      { campo: "deptoTxt", todos: "Todos", cascada: true },
      { campo: "oficina", todos: "Todas", cascada: true },
      { campo: "tipoOf", todos: "Todos" },
      { campo: "etapaTxt", todos: "Todos", orden: function (a, b) {
          var o = ETAPAS.map(function (e) { return e.l; }); return o.indexOf(a) - o.indexOf(b); } },
      { campo: "analista", todos: "Todos" }
    ],
    pintar: { 1: tab1, 2: tab2, 3: tab3, 4: tab4, 5: tab5, 6: tab6, 7: tab7, 8: tab8 },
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
  window.PM_DEP = { ctx: CTX, calc: calc, planes: planes, porEtapa: porEtapa, grupos: grupos, partesEstado: partesEstado, planesOrden: planesOrden, ETAPAS: ETAPAS };
})();
