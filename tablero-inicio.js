/* ============================================================
   INICIO · toda la Dirección en una pantalla
   Las cifras salen de las mismas cuentas de cada tablero: aquí
   se cargan sus archivos y se les piden los resultados.
   ============================================================ */
(function () {
  "use strict";
  var PX = window.PX, T = window.TableroDEP, D = document, C = window.PX_TABLEROS, CALMA = PX.calma;
  var $ = function (id) { return D.getElementById(id); }, mil = T.mil, esc = T.esc, nodo = PX.nodo;
  var ME = T.MESES, ML = T.MESES_L;
  function p0(a, b) { return (b ? Math.round(a / b * 100) : 0) + "%"; }
  function por(f, k) { var m = {}; f.forEach(function (d) { m[d[k]] = (m[d[k]] || 0) + 1; }); return m; }
  function url(k, q) { return "tablero-" + k + ".html" + (q ? "?" + q : ""); }

  /* ==================== 1. LEER UNA VEZ PARA TODOS ==================== */
  function hojas() {
    var l = [];
    Object.keys(C).forEach(function (k) {
      (C[k].cfg.hojas || []).forEach(function (h) { var x = Object.assign({}, h); x.id = k + "|" + h.id; x.requerida = false; l.push(x); });
    });
    return l;
  }
  function repartir(tablas, meta) {
    Object.keys(C).forEach(function (k) {
      var b = C[k], t = {}, falta = false;
      b.cfg.hojas.forEach(function (h) { var x = tablas[k + "|" + h.id]; if (x) t[h.id] = x; else if (h.requerida) falta = true; });
      b.crudo = t; b.rows = null;
      try {
        if (b.cfg.base && (falta || !b.cfg.base.vigente(t))) { t = b.cfg.base.tablas; falta = false; }
        if (!falta) { b.rows = b.cfg.mapear(t); var d = b.cfg.defecto ? b.cfg.defecto(b.rows) : {}; Object.keys(b.ctx.filtro).forEach(function (q) { delete b.ctx.filtro[q]; }); Object.assign(b.ctx.filtro, d); }
      } catch (e) { b.rows = null; if (window.console) console.warn(k, e); }
    });
    $("corte").innerHTML = "Datos al <b>" + esc(meta.fecha) + "</b>";
    D.body.classList.remove("sin-datos"); D.body.classList.add("con-datos");
    pintar();
  }

  /* ==================== 2. TARJETAS ==================== */
  function curvaMes(vals, o) {
    o = o || {}; var W = 420, H = o.h || 96, n = vals.length, mx = Math.max.apply(null, vals.map(function (v) { return v || 0; })) || 1, a = 10, b = H - 22, paso = (W - 24) / Math.max(1, n - 1);
    var P = []; vals.forEach(function (v, i) { if (v != null) P.push([12 + i * paso, b - (v / mx) * (b - a)]); });
    if (!P.length) return "";
    var d = PX.curva(P), u = P[P.length - 1], id = "g" + Math.random().toString(36).slice(2, 8);
    return '<svg class="mini" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
      '<path class="ar" d="' + d + "L" + u[0] + " " + b + "L" + P[0][0] + " " + b + 'Z" fill="url(#' + id + ')"/><path class="li" d="' + d + '" vector-effect="non-scaling-stroke"/></svg>' +
      '<div class="ejem">' + vals.map(function (v, i) { return '<span style="left:' + ((12 + i * paso) / W * 100) + '%"' + (v != null ? ' data-pt="' + esc(o.txt ? o.txt(v, i) : mil(v)) + '"' : "") + ">" + (o.et ? o.et[i] : ME[i]) + "</span>"; }).join("") + "</div>";
  }
  function barrasMes(a, b, et, txt) {
    var mx = Math.max.apply(null, a) || 1;
    return '<div class="bm">' + a.map(function (v, i) { return '<div data-pt="' + esc(txt(i)) + '"><i style="height:' + Math.max(3, v / mx * 96).toFixed(1) + 'px"><b style="height:' + (v ? b[i] / v * 100 : 0) + '%"></b></i><span>' + et[i] + "</span></div>"; }).join("") + "</div>";
  }
  function dato(n, t) { return "<li><b>" + n + "</b><span>" + t + "</span></li>"; }
  function tarjeta(k, tit, o) {
    var e = $("t-" + k); if (!e) return;
    if (!C[k].rows) { e.classList.add("vacia"); e.innerHTML = '<div class="tt-h">' + PX.trazo(k) + "<h3>" + tit + '</h3></div><p class="tt-s">El archivo no trae la hoja de este tablero.</p>'; return; }
    e.classList.remove("vacia");
    e.innerHTML = '<div class="tt-h">' + PX.trazo(k) + "<h3>" + tit + '</h3><em>Abrir</em></div><div class="tt-n"><b class="cu">' + o.n + "</b><p>" + o.t + "</p></div>" + (o.g || "") + '<ul class="tt-d">' + o.d.join("") + "</ul>";
    Array.prototype.forEach.call(e.querySelectorAll(".cu,.tt-d b"), function (n, i) { PX.contar(n, "ini" + k + i); });
  }
  var AVISOS = [];
  function aviso(n, t, d, k, q) { if (n > 0) AVISOS.push({ n: n, t: t, d: d, k: k, q: q }); }

  function pintar() {
    AVISOS = [];
    var b, f, c;
    /* requerimientos: el año más reciente, como abre el tablero */
    b = C.requerimientos; if (b.rows) {
      f = b.rows.filter(function (d) { return !b.ctx.filtro.anio || String(d.anio) === b.ctx.filtro.anio; }); c = REQ_DEP.calc(f);
      var mm = REQ_DEP.mesesDe(f), q = mm.map(function (m) { return REQ_DEP.calc(f.filter(function (d) { return d.mesN === m; })); });
      tarjeta("requerimientos", "Requerimientos", { n: num1(c.opDep.v) + "%", t: "respondidos a tiempo por la Dirección en " + esc(b.ctx.filtro.anio) + ". La meta es 95%.",
        g: barrasMes(q.map(function (x) { return x.tot; }), q.map(function (x) { return x.opDep.n; }), mm.map(function (m) { return ME[m - 1]; }), function (i) { return ML[mm[i] - 1] + ": " + mil(q[i].tot) + " recibidos, " + mil(q[i].opDep.n) + " a tiempo"; }),
        d: [dato(mil(c.tot), "recibidos"), dato(mil(c.pen), "pendientes"), dato(mil(c.ven), "vencidos")] });
      aviso(c.ven, c.ven === 1 ? "requerimiento vencido" : "requerimientos vencidos", "siguen pendientes y ya pasó su plazo", "requerimientos", "tab=9");
    } else tarjeta("requerimientos", "Requerimientos");

    b = C.filas; if (b.rows) {
      c = FIL_DEP.contrato({}); var B = FIL_DEP.base(), i = FIL_DEP.calcI(b.rows.filter(function (d) { return d.v === "incidentes" && d.justTxt === "No justificado"; })), m = FIL_DEP.calcM(b.rows.filter(function (d) { return d.v === "mantenimientos"; }));
      var pe = c.con ? c.eje / c.con * 100 : 0, ti = B.tiempo * 100;
      tarjeta("filas", "Gestión de filas", { n: Math.round(pe) + "%", t: "del contrato consumido al cierre de " + FIL_DEP.mesLargo(B.ultimo).toLowerCase() + ", con el " + num1(ti) + "% del tiempo transcurrido.",
        g: '<div class="regla" data-pt="Consumido ' + num1(pe) + "% · tiempo transcurrido " + num1(ti) + '%"><i style="width:' + Math.min(100, pe) + '%"></i><u style="left:' + Math.min(100, ti) + '%"></u></div><div class="regla-t"><span>Consumido ' + FIL_DEP.mm(c.eje) + "</span><span>Contrato " + FIL_DEP.mm(c.con) + "</span></div>",
        d: [dato(FIL_DEP.mm(c.dis), "disponible"), dato(p0(i.ok, i.tot), "de los casos cumple el ANS"), dato(mil(m.of), "oficinas escaladas a visita")] });
      var al = FIL_DEP.alertas().filter(function (a) { return a[0] === "Alta"; });
      aviso(al.length, al.length === 1 ? "aviso del contrato" : "avisos del contrato", al[0] ? al[0][1].toLowerCase() : "", "filas", "tab=1");
    } else tarjeta("filas", "Gestión de filas");

    b = C.capacidad; if (b.rows) {
      var O = CAP_DEP.vista(b.rows, b.ctx); c = CAP_DEP.calc(O); var mc = CAP_DEP.mesesDe(b.rows), vm = mc.map(function (x) { return b.rows.filter(function (d) { return d.mesN === x; }).reduce(function (s, d) { return s + d.visitas; }, 0); });
      tarjeta("capacidad", "Capacidad operativa", { n: mil(c.vis), t: "visitas de " + CAP_DEP.periodo(b.ctx) + ".",
        g: curvaMes(vm, { et: mc.map(function (x) { return ME[x - 1]; }), txt: function (v, i) { return ML[mc[i] - 1] + ": " + mil(v) + " visitas"; } }),
        d: [dato(c.nivel == null ? "—" : Math.round(c.nivel * 100) + "%", "nivel de servicio, meta " + CAP_DEP.META_SERVICIO + "%"), dato(CAP_DEP.mmss(c.espera), "de espera en promedio")] });
      var nv = CAP_DEP.calcNov(CAP_DEP.NOV()); aviso(nv.pen, nv.pen === 1 ? "novedad sin cerrar" : "novedades sin cerrar", "en las oficinas, de " + mil(nv.tot) + " registradas", "capacidad", "tab=5");
    } else tarjeta("capacidad", "Capacidad operativa");

    b = C.proyectos; if (b.rows) {
      f = b.rows; var F = PRY_DEP.fases(), av = f.reduce(function (s, d) { return s + d.avPct; }, 0) / f.length, ve = f.filter(function (d) { return d.vencido; });
      tarjeta("proyectos", "Proyectos", { n: Math.round(av) + "%", t: "de avance general en " + mil(f.length) + " proyectos.",
        g: '<div class="fases">' + F.map(function (x, j) { var v = f.reduce(function (s, d) { return s + d.fases[j]; }, 0) / f.length * 100; return '<div data-pt="' + esc(x.corta) + ": " + Math.round(v) + '%"><i><b style="height:' + Math.max(3, v) + '%"></b></i><span>' + x.corto + "</span></div>"; }).join("") + "</div>",
        d: [dato(mil(f.filter(function (d) { return d.opera; }).length), "oficinas ya operan"), dato(mil(ve.length), "fuera de ANS")] });
      aviso(ve.length, ve.length === 1 ? "proyecto fuera de ANS" : "proyectos fuera de ANS", "de " + mil(f.length) + "; su hito actual pasó el tiempo acordado", "proyectos", "tab=3");
    } else tarjeta("proyectos", "Proyectos");

    b = C.mejora; if (b.rows) {
      c = PM_DEP.calc(b.rows); var pl = PM_DEP.planesOrden(b.rows), vp = pl.filter(function (p) { return p.pl.estado === "Vencido"; }), pr = pl.filter(function (p) { return p.pl.estado === "Próximo a vencer"; });
      tarjeta("mejora", "Planes de mejora", { n: p0(c.cer, c.tot), t: "de los hallazgos cerrados: " + mil(c.cer) + " de " + mil(c.tot) + ".",
        g: '<div class="planes">' + pl.map(function (p) { return '<i class="' + ({ "Vencido": "v", "Próximo a vencer": "p", "Cerrado": "c" }[p.pl.estado] || "") + '" data-pt="' + esc(p.oficina + " " + p.anio + ": " + p.pl.estado.toLowerCase() + ", " + p.cer + " de " + p.tot + " cerrados") + '"><b style="height:' + (p.tot ? p.cer / p.tot * 100 : 0) + '%"></b></i>'; }).join("") + '</div><p class="tt-s">Una columna por plan. El relleno es lo que ya cerró.</p>',
        d: [dato(mil(c.planes), "planes"), dato(mil(vp.length), "vencidos"), dato(mil(pr.length), "por vencer")] });
      aviso(vp.length, vp.length === 1 ? "plan de mejora vencido" : "planes de mejora vencidos", vp[0] ? "el más atrasado es " + esc(vp[0].oficina) + ", " + mil(vp[0].pl.venc) + " días" : "", "mejora", "tab=7");
    } else tarjeta("mejora", "Planes de mejora");

    b = C.quejas; if (b.rows) {
      c = QJ_DEP.calc(b.rows); var qm = ME.map(function (x, j) { return b.rows.filter(function (d) { return d.mes === j + 1 && !d.felicita; }).length || null; });
      tarjeta("quejas", "Quejas", { n: mil(c.que), t: "quejas asociadas al proceso y " + mil(c.fel) + " felicitaciones.", g: curvaMes(qm, { txt: function (v, i) { return ML[i] + ": " + mil(v) + " quejas"; } }),
        d: [dato(p0(c.cer, c.tot), "cerradas o resueltas"), dato(mil(c.abi), "en gestión")] });
    } else tarjeta("quejas", "Quejas");

    b = C.pac; if (b.rows) {
      c = PAC_DEP.calc(b.rows); var am = ME.map(function (x, j) { return b.rows.filter(function (d) { return d.mesN === j + 1; }).length || null; });
      tarjeta("pac", "PAC", { n: mil(c.vis), t: "visitas de " + mil(c.af) + " afiliados del Plan de Atención Complementaria.", g: curvaMes(am, { txt: function (v, i) { return ML[i] + ": " + mil(v) + " visitas"; } }),
        d: [dato(p0(c.vuelven, c.af), "volvieron más de una vez"), dato(mil(c.oficinas), "oficinas")] });
    } else tarjeta("pac", "PAC");

    $("avisos").innerHTML = AVISOS.map(function (a) { return '<a href="' + url(a.k, a.q) + '" style="--rc:' + PX.COLOR[a.k] + '"><b>' + mil(a.n) + "</b><span><strong>" + a.t + "</strong>" + a.d + "</span></a>"; }).join("");
    $("sec-avisos").classList.toggle("oculto", !AVISOS.length);
    Array.prototype.forEach.call($("avisos").children, function (a, i) { PX.contar(a.firstChild, "av" + i); });
    luces();
    todosPt();
  }
  function num1(v) { return v.toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  function todosPt() {
    var tip = $("tip");
    $("bento").onpointermove = function (e) { var q = e.target.closest("[data-pt]"); if (!q) { tip.classList.remove("on"); return; } tip.textContent = q.getAttribute("data-pt"); tip.classList.add("on"); var w = tip.offsetWidth; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, e.clientX - w / 2)) + "px"; tip.style.top = (e.clientY - tip.offsetHeight - 16) + "px"; };
    $("bento").onpointerleave = function () { tip.classList.remove("on"); };
  }

  /* ==================== 3. EL PAÍS ==================== */
  /* cada municipio es una luz; su altura y su color dicen el dato elegido */
  var M = window.MAPA_CO, cv = $("pais"), g = cv.getContext("2d"), W = 0, H = 0, dpr = 1, ESC = 1, CX = 0, CY = 0;
  var GIRO = -.3, GIRO0 = -.3, INC = .66, META_G = null, ARR = null;
  var SUELO = new Path2D(Object.keys(M.dep).filter(function (k) { return !/SAN ANDRES/.test(k); }).map(function (k) { return M.dep[k]; }).join(""));
  Object.keys(M.dep).forEach(function (k) { if (/SAN ANDRES/.test(k)) SUELO.addPath(new Path2D(M.dep[k]), new DOMMatrix([1.4, 0, 0, 1.4, 158, 150])); });
  /* de latitud y longitud a este mapa: ajuste cuadrático contra los límites de los departamentos */
  function sitio(la, lo, dep) {
    if (/SAN ANDRES/.test(dep)) return la > 13 ? [190, 154] : [159, 210];
    var u = (lo + 73) / 6, v = (la - 4.5) / 8;
    return [448.679 + 298.993 * u + 47.034 * v - 3.429 * u * u + 12.842 * u * v - .051 * v * v, 488.244 + 46.872 * u - 403.955 * v + 5.927 * u * u + 6.541 * u * v + 7.798 * v * v];
  }
  var MODO = "afiliados", PTS = [], T0 = 0, SOBRE = null;
  var MODELOS = [["OAA", "Oficina (OAA)", "#6FA8FF"], ["PAF", "Funcional (PAF)", "#2FE3D3"], ["PAA", "Punto de atención (PAA)", "#B7F24A"], ["PAA-R", "Resolutivo (PAA-R)", "#FFFFFF"], ["A-IT", "Asesor itinerante (A-IT)", "#FF9BE2"], ["POD", "Orientación (POD)", "#FFC24A"], ["CNP", "Sin punto propio (CNP)", "#FF6B4A"]];
  var CMOD = {}; MODELOS.forEach(function (m) { CMOD[m[0]] = m[2]; });

  /* sin archivo: el mapa se dibuja con una trama de puntos, sin datos */
  function trama() {
    var l = [], x, y; for (y = 95; y < 950; y += 17) for (x = 125 + (Math.round(y / 17) % 2) * 8.5; x < 752; x += 17) if (g.isPointInPath(SUELO, x, y)) l.push([x, y]);
    return l;
  }
  function luces() {
    var b = C.portafolio; if (!b.rows) return;
    var crudo = (b.crudo.portafolio || []), por = {}, kk = {};
    if (crudo[0]) Object.keys(crudo[0]).forEach(function (k) { kk[T.norm(k)] = k; });
    crudo.forEach(function (r) { var la = T.num(r[kk["LATITUD"]]), lo = T.num(r[kk["LONGITUD"]]); if (la || lo) por[T.norm(r[kk["MUNICIPIO"]]) + "|" + T.norm(r[kk["DEPARTAMENTO NEPS"]])] = [la, lo]; });
    var vistos = {}, base = trama(), sin = 0; PTS = [];
    b.rows.forEach(function (d) {
      var k = T.norm(d.muni) + "|" + T.norm(d.depto), q = por[k]; if (!q) { sin++; return; }
      var p = vistos[k];
      if (!p) { var xy = sitio(q[0], q[1], T.norm(d.depto)); p = vistos[k] = { x: xy[0], y: xy[1], m: d.muni, dep: T.depBonito(d.depto) || d.depto, dk: d.depto, afi: 0, ind: 0, hay: false, mod: d.modelo }; PTS.push(p); }
      p.afi += d.afiliados || 0; p.ind += d.indigena || 0; if (d.hay) { p.hay = true; }
    });
    PTS.forEach(function (p, i) { var o = base[(i * 7) % base.length] || [p.x, p.y]; p.ox = o[0]; p.oy = o[1]; p.f = (i * 37 % 100) / 100; p.h = 0; p.r = p.gg = p.b = 200; });
    T0 = performance.now(); modo(MODO, true);
  }
  function resumen() {
    var f = C.portafolio.rows || [], s = function (k, q) { return f.reduce(function (a, d) { return a + (!q || q(d) ? d[k] || 0 : 0); }, 0); }, n = function (q) { return f.filter(q).length; };
    var con = n(function (d) { return d.hay; });
    return {
      afiliados: [mil(s("afiliados")), "afiliados en " + mil(f.length) + " municipios", "La altura de cada luz es el número de afiliados que viven allí."],
      modelo: [mil(con), "municipios con punto de atención, el " + p0(con, f.length), "El color dice qué tipo de punto tiene cada municipio."],
      sin: [mil(f.length - con), "municipios sin punto propio", "Allí viven " + mil(s("afiliados", function (d) { return !d.hay; })) + " afiliados que tienen que desplazarse a otro lado."],
      indigena: [mil(s("indigena")), "afiliados indígenas en " + mil(n(function (d) { return d.indigena > 0; })) + " municipios", "La altura de cada luz es la población indígena afiliada."]
    }[MODO];
  }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function modo(k, primera) {
    MODO = k;
    Array.prototype.forEach.call(D.querySelectorAll("#modos button"), function (b) { var si = b.getAttribute("data-k") === k; b.classList.toggle("on", si); b.setAttribute("aria-pressed", si); });
    var mx = Math.max.apply(null, PTS.map(function (p) { return k === "indigena" ? p.ind : p.afi; }).concat(1));
    PTS.forEach(function (p) {
      var v = k === "indigena" ? p.ind : p.afi, q = Math.pow(v / mx, .42), c;
      p.h0 = p.h; p.c0 = [p.r, p.gg, p.b];
      if (k === "afiliados") { p.h1 = 3 + q * 190; c = q > .5 ? [255, 214, 130] : q > .22 ? [120, 240, 232] : [70, 178, 230]; p.al = .35 + q * .65; }
      else if (k === "modelo") { p.h1 = p.hay ? 14 + q * 90 : 3; c = hex(CMOD[p.mod] || "#FFFFFF"); p.al = p.hay ? .95 : .4; }
      else if (k === "sin") { p.h1 = p.hay ? 1 : 10 + q * 260; c = p.hay ? [70, 130, 190] : [255, 138, 66]; p.al = p.hay ? .22 : 1; }
      else { p.h1 = p.ind ? 5 + q * 190 : 0; c = p.ind ? [255, 134, 205] : [70, 130, 190]; p.al = p.ind ? .45 + q * .55 : .16; }
      p.c1 = c;
    });
    if (!primera) T0 = performance.now() - 1200;
    TM = performance.now() + (primera ? 700 : 0);
    var r = resumen(); if (r) { $("h-n").textContent = r[0]; PX.contar($("h-n"), "hero"); $("h-t").textContent = r[1]; $("h-d").textContent = r[2]; }
    $("h-ley").innerHTML = k === "modelo" ? MODELOS.map(function (m) { var n = C.portafolio.rows.filter(function (d) { return d.modelo === m[0]; }).length; return n ? '<span><i style="background:' + m[2] + '"></i>' + m[1] + " <b>" + mil(n) + "</b></span>" : ""; }).join("") : "";
    if (CALMA) { T0 = -1e6; TM = -1e6; } vivo();
  }
  var TM = 0;
  function medir() {
    var r = cv.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr;
    ESC = Math.min((H - 40) / (880 * .80), (W - 40) / 760); CX = W * .5; CY = H * .56; cuadro(performance.now());
  }
  /* proyección: se gira el mapa sobre sí mismo y se recuesta */
  function pr(x, y) { var a = (x - 438) * ESC, b = (y - 521) * ESC, c = Math.cos(GIRO), s = Math.sin(GIRO); return [CX + a * c - b * s, CY + (a * s + b * c) * INC]; }
  function sale(t) { return t >= 1 ? 1 : t <= 0 ? 0 : 1 - Math.pow(1 - t, 4); }
  var HALO = {};
  function halo(c) {
    var k = c.join(); if (HALO[k]) return HALO[k];
    var o = D.createElement("canvas"); o.width = o.height = 48; var x = o.getContext("2d"), q = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(.16, "rgba(" + k + ",.95)"); q.addColorStop(.42, "rgba(" + k + ",.28)"); q.addColorStop(1, "rgba(" + k + ",0)"); x.fillStyle = q; x.fillRect(0, 0, 48, 48); return HALO[k] = o;
  }
  function cuadro(t) {
    if (!W) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var c = Math.cos(GIRO) * ESC, s = Math.sin(GIRO) * ESC;
    function suelo(dy) { g.setTransform(dpr * c, dpr * s * INC, -dpr * s, dpr * c * INC, dpr * (CX - 438 * c + 521 * s), dpr * (CY + dy + (-438 * s - 521 * c) * INC)); }
    suelo(22); g.fillStyle = "rgba(1,8,30,.55)"; g.fill(SUELO);
    suelo(9); g.fillStyle = "#0A4C86"; g.fill(SUELO);
    suelo(5); g.fillStyle = "#0E66A0"; g.fill(SUELO);
    suelo(0); g.fillStyle = "#0B2A66"; g.fill(SUELO); g.lineWidth = .8 / ESC; g.strokeStyle = "rgba(130,205,255,.34)"; g.stroke(SUELO);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!PTS.length) {
      var l = cuadro.tr || (cuadro.tr = trama());
      for (var i = 0; i < l.length; i++) { var q = pr(l[i][0], l[i][1]), o = .5 + .5 * Math.sin(t / 900 + l[i][0] / 60 + l[i][1] / 45); g.fillStyle = "rgba(120,225,240," + (.2 + o * .6).toFixed(2) + ")"; g.beginPath(); g.arc(q[0], q[1] - o * 5, 1.1 + o * 1.3, 0, 6.29); g.fill(); }
      return;
    }
    PTS.forEach(function (p) {
      var e = sale((t - T0 - p.f * 500) / 1100), k = sale((t - TM - p.f * 380) / 900);
      var q = pr(p.ox + (p.x - p.ox) * e, p.oy + (p.y - p.oy) * e); p.sx = q[0]; p.sy = q[1];
      p.h = p.h0 + (p.h1 - p.h0) * k; p.r = p.c0[0] + (p.c1[0] - p.c0[0]) * k; p.gg = p.c0[1] + (p.c1[1] - p.c0[1]) * k; p.b = p.c0[2] + (p.c1[2] - p.c0[2]) * k; p.k = k;
    });
    PTS.sort(function (a, b) { return a.sy - b.sy; });
    var z = Math.min(1.25, H / 520);
    PTS.forEach(function (p) {
      var h = p.h * z, rgb = (p.r | 0) + "," + (p.gg | 0) + "," + (p.b | 0), an = p.h > 90 ? 3.4 : p.h > 30 ? 2.4 : 1.7;
      if (h > 4) { var gr = g.createLinearGradient(0, p.sy, 0, p.sy - h); gr.addColorStop(0, "rgba(" + rgb + ",.04)"); gr.addColorStop(1, "rgba(" + rgb + "," + (p.al * .95).toFixed(2) + ")"); g.fillStyle = gr; g.fillRect(p.sx - an / 2, p.sy - h, an, h); }
      var tm = (h > 4 ? 6 + Math.min(20, h * .2) : 5.5) * (1 + .12 * Math.sin(t / 700 + p.f * 40));
      g.globalAlpha = p.al; g.drawImage(halo(p.k > .5 ? p.c1 : p.c0.map(Math.round)), p.sx - tm / 2, p.sy - h - tm / 2, tm, tm); g.globalAlpha = 1;
    });
    if (SOBRE) { var y = SOBRE.sy - SOBRE.h * z; g.strokeStyle = "#fff"; g.lineWidth = 1.6; g.beginPath(); g.arc(SOBRE.sx, y, 9, 0, 6.29); g.stroke(); g.beginPath(); g.ellipse(SOBRE.sx, SOBRE.sy, 9, 9 * INC, 0, 0, 6.29); g.globalAlpha = .5; g.stroke(); g.globalAlpha = 1; }
  }
  var RAF = 0, VE = true, ANT = 0;
  function vivo() {
    if (CALMA) { cuadro(performance.now()); return; } if (RAF) return;
    RAF = requestAnimationFrame(function paso(t) {
      if (t - ANT > 30) { ANT = t; GIRO += ((ARR ? META_G : GIRO0 + Math.sin(t / 5200) * .16) - GIRO) * .06; cuadro(t); }
      RAF = VE && !D.hidden ? requestAnimationFrame(paso) : 0;
    });
  }
  new IntersectionObserver(function (e) { VE = e[0].isIntersecting; if (VE) vivo(); }).observe(cv);
  D.addEventListener("visibilitychange", function () { if (!D.hidden && VE) vivo(); });
  new ResizeObserver(medir).observe(cv);
  function busca(e) {
    var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, z = Math.min(1.25, H / 520), m = null, dm = 15;
    PTS.forEach(function (p) { var h = p.h * z, dy = y > p.sy ? y - p.sy : y < p.sy - h ? p.sy - h - y : 0, d = Math.hypot((x - p.sx) * (dy ? 1 : 1.6), dy) - (h > 40 ? 2 : 0); if (d < dm) { dm = d; m = p; } });
    return m;
  }
  var tip = $("tip");
  cv.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") { return; } ARR = { x: e.clientX, g: GIRO, n: 0 }; META_G = GIRO; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
  cv.addEventListener("pointermove", function (e) {
    if (ARR) { ARR.n = Math.max(ARR.n, Math.abs(e.clientX - ARR.x)); META_G = ARR.g - (e.clientX - ARR.x) / 260; cv.style.cursor = "grabbing"; tip.classList.remove("on"); SOBRE = null; return; }
    SOBRE = busca(e); cv.style.cursor = SOBRE ? "pointer" : "grab";
    if (!SOBRE) { tip.classList.remove("on"); return; }
    var p = SOBRE, mo = MODELOS.filter(function (m) { return m[0] === p.mod; })[0];
    tip.innerHTML = "<b>" + esc(p.m) + "</b>" + esc(p.dep) + "<br>" + mil(p.afi) + " afiliados" + (p.ind ? "<br>" + mil(p.ind) + " indígenas" : "") + "<br>" + (mo ? mo[1] : esc(p.mod));
    tip.classList.add("on"); var w = tip.offsetWidth; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, e.clientX + 18)) + "px"; tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 14) + "px";
    if (CALMA) cuadro(performance.now());
  });
  function suelta() { if (ARR) { GIRO0 = META_G; var n = ARR.n; ARR = null; cv.style.cursor = "grab"; return n; } return 0; }
  cv.addEventListener("pointerup", function (e) { var n = suelta(); if (n < 5) { var p = busca(e); if (p) location.href = new URL(url("portafolio", "depto=" + encodeURIComponent(p.dk)), D.baseURI).href; } });
  cv.addEventListener("pointercancel", suelta);
  cv.addEventListener("pointerleave", function () { SOBRE = null; tip.classList.remove("on"); });
  $("modos").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) modo(b.getAttribute("data-k")); });

  /* ==================== 4. ARRANQUE ==================== */
  function lee(fn) {
    D.body.classList.add("px-carga"); $("ini-e").textContent = "";
    return Promise.resolve().then(fn).then(function (r) { D.body.classList.remove("px-carga"); return r; }, function (e) {
      D.body.classList.remove("px-carga"); var m = e && e.message || "";
      if (e && e.name === "AbortError" || /abort|cancelado/i.test(m)) return;
      $("ini-e").textContent = m === "permiso-denegado" ? "Hay que permitir la lectura del archivo para poder mostrar las cifras." : m;
    });
  }
  D.addEventListener("DOMContentLoaded", function () {
    Object.keys(PX.COLOR).forEach(function (k) { var e = $("t-" + k); if (e) e.href = url(k); });
    [["requerimientos", "Requerimientos", "Oportunidad, calidad y pendientes de lo que piden los entes de control."], ["filas", "Gestión de filas", "Contrato, facturas, incidentes y visitas en sitio."], ["capacidad", "Capacidad operativa", "Visitas, espera, presión y novedades de las oficinas."],
     ["proyectos", "Proyectos", "Avance por fases, cronograma y responsables."], ["mejora", "Planes de mejora", "Hallazgos, plazos y riesgo de cada plan."], ["quejas", "Quejas", "Cuántas llegan, por qué y quién responde."], ["pac", "PAC", "Visitas y afiliados del Plan de Atención Complementaria."]]
      .forEach(function (x) { $("t-" + x[0]).innerHTML = '<div class="tt-h">' + PX.trazo(x[0]) + "<h3>" + x[1] + '</h3><em>Abrir</em></div><p class="tt-s">' + x[2] + "</p>"; });
    var FD = window.DatosDEP, pide = function () { lee(function () { return FD.cargarCompleto(); }); }, act = function () { lee(function () { return FD.actualizar(); }); };
    $("btn-enlazar").onclick = pide; $("btn-actualizar").onclick = act; $("btn-otro").onclick = pide;
    lee(function () { return FD.iniciar({ clave: "inicio", hojas: hojas(), alCargar: repartir, alPedirHojas: function () {} }); }).then(function (r) {
      if (r && r.estado === "enlazado") { $("btn-enlazar").textContent = "Mostrar los datos"; $("btn-enlazar").onclick = act; $("ini-e").textContent = r.error || ""; }
    });
  });
  window.INICIO = { pts: function () { return PTS; }, avisos: function () { return AVISOS; }, modo: modo, tableros: C };
})();
