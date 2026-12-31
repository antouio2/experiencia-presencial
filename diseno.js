/* ============================================================
   TABLEROS · DISEÑO NUEVO (comportamiento)
   Dirección de Experiencia Presencial · Nueva EPS

   No calcula nada: los datos y las cuentas son los de cada
   tablero. Aquí solo está lo que se ve y se toca:
   menú lateral, animaciones, filtro al pulsar un gráfico,
   ampliar, buscador (Ctrl K) y modo presentación.
   ============================================================ */
window.PX = (function () {
  "use strict";
  var T = window.TableroDEP, D = document, CALMA = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CTX = null, CFG = null, SUAVE = "cubic-bezier(.16,1,.3,1)";
  var $ = function (id) { return D.getElementById(id); };
  function todos(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  function nodo(tag, cl, html) { var e = D.createElement(tag); if (cl) e.className = cl; if (html != null) e.innerHTML = html; return e; }
  var esc = T.esc, mil = T.mil;

  /* ==================== TABLEROS DEL DISEÑO NUEVO ==================== */
  var TRAZO = {
    portafolio: '<path d="M12 21s7-6.2 7-11.4A7 7 0 0 0 5 9.6C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.6" r="2.6"/>',
    capacidad: '<path d="M4 18a8.5 8.5 0 1 1 16 0"/><path d="m12 15 4.2-5.2"/><circle cx="12" cy="15.6" r="1.6"/>',
    requerimientos: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.8 7 8.2 6.2L20.2 7"/>',
    proyectos: '<path d="M3 21h18M5 21V10l7-5.5L19 10v11"/><path d="M9.5 21v-6h5v6"/>',
    filas: '<circle cx="5.5" cy="7" r="2"/><circle cx="12" cy="7" r="2"/><circle cx="18.500" cy="7" r="2"/><path d="M3 17v-2.500a2.500 2.500 0 0 1 5 0V17M9.500 17v-2.500a2.500 2.500 0 0 1 5 0V17M16 17v-2.500a2.500 2.500 0 0 1 5 0V17"/>',
    pac: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.700 3-5.600 6-5.600s5.400 1.900 6 5.600"/><path d="m15.500 10.500 2 2 3.700-4"/>',
    quejas: '<path d="M20 4H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h3v4l5-4h8a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1Z"/><path d="M12 7.500v3.500M12 13.800h.01"/>',
    mejora: '<path d="M4 20h4v-5h4v-5h4V5h4"/><path d="m16.500 2.500 3.500 2.500-3.500 2.500"/>',
    volver: '<path d="M14 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4"/><path d="M13 11 20 4M15 4h5v5"/>'
  };
  var COLOR = { portafolio: "#0B2E6F", capacidad: "#3F45B8", requerimientos: "#00848A", proyectos: "#D24A00", filas: "#1550B8", pac: "#178456", quejas: "#B9143F", mejora: "#683065" };
  var MARCA = '<svg viewBox="0 0 24 28" fill="#fff"><path d="M12 3a2.9 2.9 0 1 0 0 5.8A2.9 2.9 0 0 0 12 3Z"/><path d="M4.6 11.2h5.1l2.3 7.2 2.3-7.2h5.1L13.4 25c-.5 1.3-2.3 1.3-2.8 0L4.6 11.2Z"/></svg>';
  function trazo(k) { return '<svg viewBox="0 0 24 24">' + (TRAZO[k] || "") + "</svg>"; }

  function riel(activo) {
    var n = nodo("nav", "riel"); n.setAttribute("aria-label", "Tableros");
    var CORTO = { capacidad: "Capacidad", filas: "Gestión de filas", quejas: "Quejas", mejora: "Planes de mejora" };
    n.innerHTML = '<a class="riel-m" href="' + (window.TABLEROS_VOLVER || "#") + '" title="Tableros de control en SharePoint" aria-label="Tableros de control en SharePoint"><span>' + MARCA + "</span></a>" +
      (window.TABLEROS || []).map(function (t) {
        return '<a class="rl' + (t.clave === activo ? " on" : "") + '" href="' + t.url + '" style="--rc:' + (COLOR[t.clave] || "#0B2E6F") + '"' + (t.clave === activo ? ' aria-current="page"' : "") + ">" + trazo(t.clave) + "<span>" + esc(CORTO[t.clave] || t.corto) + "</span></a>";
      }).join("") + '<span class="riel-sp"></span><a class="rl" href="' + (window.TABLEROS_VOLVER || "#") + '" style="--rc:#7486A3">' + trazo("volver") + "<span>SharePoint</span></a>";
    D.body.insertBefore(n, D.body.firstChild);
  }

  /* ==================== GENTE EN MOVIMIENTO ==================== */
  /* el fondo de las portadillas: la figura de la marca caminando en filas */
  var VIVOS = [], RAF = 0, ULT = 0;
  function gente(cv, op) {
    op = op || {};
    var c = cv.getContext("2d"), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1), P = [], filas = op.filas || 7, tono = op.tono || "255,255,255";
    function medir() {
      var r = cv.getBoundingClientRect(); if (!r.width) return;
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; P = [];
      for (var f = 0; f < filas; f++) {
        var z = f / (filas - 1 || 1), paso = 26 + z * 22, n = Math.ceil(W / paso) + 3, v = (op.vel || 1) * (9 + z * 15) * (f % 2 ? 1 : .8);
        for (var i = 0; i < n; i++) if ((i * 7 + f * 3) % 11 > 1) P.push({ f: f, z: z, x: i * paso + (f * 17) % paso, v: v, t: 7 + z * 11, a: (op.alfa || .16) + z * (op.alfa2 || .26), an: n * paso, d: (i * 37 % 17) / 17 * 6.28 });
      }
    }
    function figura(x, y, t) {
      c.beginPath(); c.arc(x, y - t * .62, t * .2, 0, 6.29); c.fill();
      c.beginPath(); c.moveTo(x - t * .5, y - t * .3); c.lineTo(x - t * .19, y - t * .3); c.lineTo(x, y + t * .24); c.lineTo(x + t * .19, y - t * .3); c.lineTo(x + t * .5, y - t * .3); c.lineTo(x + t * .12, y + t * .72); c.lineTo(x - t * .12, y + t * .72); c.closePath(); c.fill();
    }
    function pintar(s) {
      if (!W) medir(); if (!W) return;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i], x = (p.x + p.v * s) % p.an - 30, y = H * (.12 + p.z * .86) + Math.sin(x / 120 + p.f * .9 + s * .25) * H * .055 + Math.sin(s * 3.2 + p.d) * 1.1;
        c.fillStyle = "rgba(" + tono + "," + p.a.toFixed(2) + ")"; figura(x, y, p.t);
      }
    }
    var v = { cv: cv, pintar: pintar, ve: true };
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { v.ve = e[0].isIntersecting; if (v.ve) arrancar(); }).observe(cv);
    if (window.ResizeObserver) new ResizeObserver(function () { medir(); pintar(ULT / 1000); }).observe(cv);
    medir(); pintar(3); VIVOS.push(v); arrancar();
  }
  function arrancar() {
    if (CALMA || RAF) return;
    RAF = requestAnimationFrame(function paso(t) {
      var hay = false;
      if (t - ULT > 30 || t < ULT) { ULT = t; VIVOS.forEach(function (v) { if (v.ve && v.cv.isConnected) { hay = true; v.pintar(t / 1000); } }); } else hay = true;
      RAF = hay && !D.hidden ? requestAnimationFrame(paso) : 0;
    });
  }
  D.addEventListener("visibilitychange", function () { if (!D.hidden) arrancar(); });

  /* ==================== CIFRAS QUE CUENTAN ==================== */
  var ANTES = {};      /* lo último que mostró cada elemento, para animar desde ahí */
  var FIJO = false;
  function quieto() { return CALMA || FIJO || D.body.classList.contains("px-cine") || D.body.classList.contains("pr-vista") || D.body.classList.contains("pr-todo") || D.hidden; }
  function contar(el, llave) {
    var tn = el.firstChild; if (!tn || tn.nodeType !== 3) return;
    var tx = tn.nodeValue, m = tx.match(/^(\D*?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?/); if (!m) return;
    var dec = m[3] ? m[3].length : 0, fin = parseFloat(m[2].replace(/\./g, "") + (m[3] ? "." + m[3] : "")), cola = tx.slice(m[0].length), de = ANTES[llave];
    ANTES[llave] = fin; if (quieto() || de === fin) return;
    if (de == null) de = 0;
    var t0 = performance.now(), dur = 950;
    (function paso(t) {
      var p = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 4), v = de + (fin - de) * e;
      if (!tn.isConnected) return;
      tn.nodeValue = p >= 1 ? tx : m[1] + v.toLocaleString("es-CO", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + cola;
      if (p < 1) requestAnimationFrame(paso);
    })(t0);
  }

  function anima(el, cuadros, ms, demora, extra) { if (quieto() || !el.animate) return; el.animate(cuadros, Object.assign({ duration: ms, delay: demora || 0, easing: SUAVE, fill: "backwards" }, extra || {})); }
  /* crece desde el valor anterior de esa misma barra, o desde cero si es nueva */
  function crece(el, llave, i) {
    var w = parseFloat(el.style.width) || 0, de = ANTES[llave]; ANTES[llave] = w; if (de === w) return;
    anima(el, [{ width: (de == null ? 0 : de) + "%" }, { width: w + "%" }], de == null ? 950 : 700, de == null ? Math.min(i, 16) * 38 : 0);
  }

  /* ==================== FILTRAR AL PULSAR UN GRÁFICO ==================== */
  var MESL = T.MESES_L.map(function (m) { return T.norm(m); });
  function llaveTxt(s) { var n = T.norm(s); MESL.forEach(function (m) { n = n.replace(new RegExp("\\b" + m + "\\b"), m.slice(0, 3)); }); return n; }
  var INDICE = {};
  function indexar() {
    INDICE = {};
    todos(".tb-f").forEach(function (c) {
      if (c.classList.contains("oculto")) return;
      var s = c.querySelector("select"), mf = c.querySelector("details.mf");
      function pon(txt, val) { var k = llaveTxt(txt); if (!k) return; INDICE[k] = INDICE[k] ? { varios: 1 } : { s: s || mf, val: val, txt: txt, nom: c.querySelector("label").textContent }; }
      if (s) todos("option", s).forEach(function (o) { if (o.value) pon(o.textContent, o.value); });
      else if (mf) todos("input", mf).forEach(function (i) { pon(i.parentNode.textContent, i.value); });
      c.classList.toggle("puesto", !!(s ? s.value : mf && mf.querySelector("input:checked")));
    });
  }
  function busca(txt) { var x = INDICE[llaveTxt(txt)]; return x && !x.varios ? x : null; }
  function puesto(x) { return x.s.tagName === "SELECT" ? x.s.value === x.val : !!todos("input:checked", x.s).filter(function (i) { return i.value === x.val; })[0]; }
  function filtrar(x) {
    if (x.s.tagName === "SELECT") x.s.value = x.s.value === x.val ? "" : x.val;
    else todos("input", x.s).forEach(function (i) { if (i.value === x.val) i.checked = !i.checked; });
    x.s.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function etiquetaDe(el) {
    if (el.classList.contains("apl-f")) return el.querySelector(".apl-k").textContent;
    var t = el.getAttribute("data-tip"); if (t) { var m = t.match(/<b>(.*?)<\/b>/); if (m) { var d = nodo("i"); d.innerHTML = m[1]; return d.textContent; } }
    var b = el.querySelector("b,.et,.lp-l"); return b ? b.textContent : "";
  }
  function cruzar(el) {
    var x = busca(etiquetaDe(el)); if (!x) return;
    el.classList.add("cruza"); el._cruce = x; if (puesto(x)) el.classList.add("elegido");
  }
  D.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest(".cruza"); if (!el || !el._cruce || e.target.closest(".mapa")) return;
    var x = busca(el._cruce.txt) || el._cruce; $("tip") && $("tip").classList.remove("on"); filtrar(x);
  });

  function chips() {
    var c = $("px-chips"); if (!c) return; var l = [];
    todos(".tb-f").forEach(function (f) {
      if (f.classList.contains("oculto")) return;
      var s = f.querySelector("select"), mf = f.querySelector("details.mf"), n = f.querySelector("label").textContent;
      if (s && s.value) l.push([n, s.options[s.selectedIndex].textContent, function () { s.value = ""; s.dispatchEvent(new Event("change", { bubbles: true })); }]);
      if (mf) todos("input:checked", mf).forEach(function (i) { l.push([n, i.parentNode.textContent, function () { i.checked = false; mf.dispatchEvent(new Event("change", { bubbles: true })); }]); });
    });
    var firma = l.map(function (x) { return x[0] + x[1]; }).join("|") + (CTX && CTX.vista ? CTX.vista() : ""); if (c._f === firma) return; c._f = firma;
    c.innerHTML = "";
    l.forEach(function (x) { var b = nodo("button", "px-chip", "<span><small>" + esc(x[0]) + "</small> " + esc(x[1]) + "</span><i>×</i>"); b.title = "Quitar este filtro"; b.onclick = x[2]; c.appendChild(b); });
    if (l.length > 1) { var q = nodo("button", "px-chip todo", "Quitar todos"); q.onclick = function () { $("f-limpiar").click(); }; c.appendChild(q); }
    if (!l.length) c.appendChild(nodo("span", "px-pista", "Pulse cualquier barra, porción o departamento que coincida con un filtro para ver solo eso."));
  }

  /* ==================== PULIR LO QUE SE ACABA DE PINTAR ==================== */
  function dentro(el) { var p = el.closest("[id]"); return p ? p.id : ""; }
  var PEDIDA = new URLSearchParams(location.search).get("tab");   /* ?tab=7 abre en esa pestaña */
  function pulir() {
    var h = hojaActiva(); if (!h) return;
    var tc = parseInt(getComputedStyle(D.documentElement).getPropertyValue("--tabc").trim().slice(1), 16) || 0; D.documentElement.classList.toggle("calido", (tc >> 16) > (tc & 255) + 40);
    var tp = +PEDIDA; if (tp && CTX.datos().length) { PEDIDA = 0; if (D.querySelector('.tb-tab[data-t="' + tp + '"]')) { CTX.irA(tp); return pulir(); } }
    indexar();
    todos(".kpi", h).forEach(function (k, i) {
      if (k._px) return; k._px = 1; var n = k.querySelector(".n"); if (!n) return;
      if (n.firstChild && n.firstChild.nodeType === 3) n.firstChild.nodeValue = n.firstChild.nodeValue.replace(/^(\s*\d+)\.(\d{1,2})(\s*%?\s*)$/, "$1,$2$3");   /* coma decimal */
      var l = n.textContent.length; k.classList.toggle("largo", !k.classList.contains("txt") && l > 9);
      var g = dentro(k) + "k" + i; if (ANTES["v" + g] == null) { ANTES["v" + g] = 1; anima(k, [{ opacity: 0, transform: "translateY(26px) scale(.96)" }, { opacity: 1, transform: "none" }], 700, i * 55); }
      if (!k.classList.contains("txt")) contar(n, g);
    });
    todos(".cam-n,.sem-n,.rs-c b,.tz-c>b,.br .n,.tp>b", h).forEach(function (n, i) { if (n._px) return; n._px = 1; contar(n, "n" + dentro(n) + i); });
    todos(".cam-p,.sem", h).forEach(function (k, i) { if (k._px) return; k._px = 1; var g = "e" + dentro(k) + i; if (!ANTES[g]) { ANTES[g] = 1; anima(k, [{ opacity: 0, transform: "translateY(20px)" }, { opacity: 1, transform: "none" }], 650, i * 70); } });
    todos(".bar,.lp,.apl-f", h).forEach(function (b) {
      if (b._px) return; b._px = 1; var i = Array.prototype.indexOf.call(b.parentNode.children, b), et = etiquetaDe(b), f = b.querySelector(".fi,.lp-i,.apl-b");
      if (f) crece(f, "b" + dentro(b) + et, i);
      var pt = b.querySelector(".lp-d"); if (pt) anima(pt, [{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "none" }], 400, 500 + i * 38);
      cruzar(b);
    });
    todos(".cam-b i,.sem-r b,.av i,.mini-b i", h).forEach(function (b, i) { if (b._px) return; b._px = 1; if (b.tagName === "B") anima(b, [{ left: "0%" }, { left: b.style.left }], 1100, 200); else crece(b, "c" + dentro(b) + i, i % 8); });
    todos(".gj", h).forEach(function (g) {
      if (g._px) return; g._px = 1; var i = +g.getAttribute("data-k") || 0, k = "g" + dentro(g);
      anima(g, [{ opacity: 0, transform: "rotate(-70deg) scale(.55)" }, { opacity: 1, transform: "none" }], ANTES[k] ? 500 : 900, i * 60); setTimeout(function () { ANTES[k] = 1; }, 0); cruzar(g);
    });
    todos(".dleg span[data-k]", h).forEach(function (g) { if (g._px) return; g._px = 1; cruzar(g); });
    todos("svg.med", h).forEach(function (s) {
      if (s._px) return; s._px = 1; var p = s.querySelectorAll("path")[1]; if (!p || !p.getTotalLength) return;
      var L = p.getTotalLength(), k = "m" + dentro(s), de = ANTES[k] == null ? 0 : Math.min(L, ANTES[k]); ANTES[k] = L;
      anima(p, [{ strokeDasharray: L + " " + L, strokeDashoffset: L - de }, { strokeDasharray: L + " " + L, strokeDashoffset: 0 }], 1300);
    });
    todos(".mapa svg", h).forEach(relieve);
    todos("table.dt", h).forEach(barrasTabla);
    todos(".ab,.br,.tj,.avi,.bq", h).forEach(function (k, i) { if (k._px) return; k._px = 1; if (i < 24) anima(k, [{ opacity: 0, transform: "translateY(14px) scale(.98)" }, { opacity: 1, transform: "none" }], 500, i * 28); });
    todos(".cr-b", h).forEach(function (k, i) { if (k._px) return; k._px = 1; anima(k, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], 700, Math.min(900, i * 5)); });
    chips();
  }

  /* el país en relieve */
  function relieve(s) {
    if (s._px) return; s._px = 1;
    var ps = todos("path.dp", s); if (!ps.length) return;
    var d = ps.map(function (p) { return p.getAttribute("d"); }).join("");
    var ns = "http://www.w3.org/2000/svg";
    [["sombra", 26], ["losa", 11], ["losa", 6]].forEach(function (x) { var p = D.createElementNS(ns, "path"); p.setAttribute("class", x[0]); p.setAttribute("d", d); p.setAttribute("transform", "translate(0 " + x[1] + ")"); s.insertBefore(p, s.firstChild === null ? null : ps[0]); });
    var k = "p" + dentro(s), nuevo = !ANTES[k]; ANTES[k] = 1;
    if (nuevo) ps.forEach(function (p, i) { anima(p, [{ opacity: 0, transform: "translateY(-34px)" }, { opacity: 1, transform: "none" }], 620, 60 + (i * 7 % ps.length) * 20); });
    var caja = s.parentNode;
    caja.onpointermove = function (e) { if (CALMA || e.pointerType === "touch") return; var r = caja.getBoundingClientRect(); s.style.setProperty("--mry", ((e.clientX - r.left) / r.width - .5) * 12 + "deg"); s.style.setProperty("--mrx", 14 - ((e.clientY - r.top) / r.height - .5) * 12 + "deg"); };
    caja.onpointerleave = function () { s.style.removeProperty("--mry"); s.style.removeProperty("--mrx"); };
  }

  /* barra tenue detrás de cada número de una tabla */
  function barrasTabla(t) {
    var fs = todos("tr", t).filter(function (r) { return r.querySelector("td") && !r.classList.contains("tot"); }); if (!fs.length || fs[0]._px) return; fs[0]._px = 1;
    var col = {};
    fs.forEach(function (r) { Array.prototype.forEach.call(r.cells, function (c, j) { if (!c.classList.contains("num")) return; var m = c.textContent.replace(/[$\s]/g, "").match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?/); if (m) (col[j] = col[j] || []).push([c, parseFloat(m[1].replace(/\./g, "") + "." + (m[2] || 0)), /%/.test(c.textContent)]); }); });
    Object.keys(col).forEach(function (j) { var l = col[j]; if (l.length < 3) return; var mx = l[0][2] ? 100 : Math.max.apply(null, l.map(function (x) { return x[1]; })); if (!mx) return; l.forEach(function (x) { if (!x[1]) return; x[0].classList.add("conb"); x[0].style.setProperty("--b", "calc((100% - 14px) * " + Math.min(1, x[1] / mx).toFixed(3) + ")"); }); });
    if (!ANTES["t" + (t.id || dentro(t))]) { ANTES["t" + (t.id || dentro(t))] = 1; fs.slice(0, 14).forEach(function (r, i) { anima(r, [{ opacity: 0, transform: "translateX(-14px)" }, { opacity: 1, transform: "none" }], 420, i * 26); }); }
  }

  /* ==================== GRÁFICOS DE COLUMNAS ==================== */
  function hsl(hex) {
    var n = parseInt(String(hex).slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m, h = 0, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    if (d) h = 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4);
    return [h, s, l];
  }
  /* sobre el panel de noche los colores oscuros se aclaran, sin cambiar de tono */
  function luz(c, noche) { if (!noche || !/^#[0-9a-f]{6}$/i.test(c)) return c; var h = hsl(c); return "hsl(" + h[0].toFixed(0) + " " + Math.round(Math.min(1, h[1] < .12 ? h[1] : Math.max(.62, h[1])) * 100) + "% " + Math.round(Math.max(.64, h[2]) * 100) + "%)"; }
  function deNoche(cont) {
    var p = cont.closest(".panelx"), h = cont.closest(".hoja"); if (!p || !h) return false;
    if (!h.querySelector(".noche")) p.classList.add("noche");
    return p.classList.contains("noche");
  }
  var NID = 0;
  function rect(x, y, w, h, r) { r = Math.min(r, w / 2, h); return "M" + x + " " + (y + h) + "V" + (y + r) + "Q" + x + " " + y + " " + (x + r) + " " + y + "H" + (x + w - r) + "Q" + (x + w) + " " + y + " " + (x + w) + " " + (y + r) + "V" + (y + h) + "Z"; }
  function curva(p) { if (p.length < 3) return "M" + p.map(function (q) { return q[0] + " " + q[1]; }).join("L"); var d = "M" + p[0][0] + " " + p[0][1]; for (var i = 0; i < p.length - 1; i++) { var a = p[i], b = p[i + 1], m = (a[0] + b[0]) / 2; d += "C" + m + " " + a[1] + " " + m + " " + b[1] + " " + b[0] + " " + b[1]; } return d; }

  /* arma el svg común de columnas y combinada.
     g = {W,H,ml,mr,y0,cats:[{x,w,et,html}],...} */
  function montarCols(cont, o, S) {
    var tipo = S.tipo;
    cont.innerHTML = '<div class="cols"><svg viewBox="0 0 ' + S.W + " " + S.H + '" preserveAspectRatio="xMidYMid meet"><defs>' + S.defs + "</defs>" + S.fondo +
      S.cats.map(function (c, i) { return '<rect class="banda" data-i="' + i + '" x="' + c.x + '" y="6" width="' + c.w + '" height="' + (S.H - 8) + '" rx="12" data-tip="' + esc(c.tip) + '"/>'; }).join("") +
      S.cats.map(function (c, i) { return '<g class="cat" data-i="' + i + '" style="pointer-events:none">' + c.html + "</g>"; }).join("") + '<g style="pointer-events:none">' + S.encima + "</g></svg>" + S.ley + "</div>";
    var svg = cont.querySelector("svg"), bandas = todos(".banda", svg), cats = todos(".cat", svg);
    svg.addEventListener("pointermove", function (e) {
      var i = e.target.getAttribute && e.target.getAttribute("data-i"); svg.classList.toggle("hov", i != null);
      bandas.forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-i") === i); }); cats.forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-i") === i); });
    });
    svg.addEventListener("pointerleave", function () { svg.classList.remove("hov"); bandas.concat(cats).forEach(function (b) { b.classList.remove("on"); }); });
    bandas.forEach(cruzar);
    if (!quieto()) {
      var k = "h" + cont.id, prev = ANTES[k], act = {};
      todos(".cb", svg).forEach(function (r) {
        var id = r.getAttribute("data-c"), h = +r.getAttribute("data-h"), i = +id.split("-")[0], de = prev && prev[id] != null ? prev[id] / (h || 1) : 0; act[id] = h;
        r.style.transformBox = "view-box"; r.style.transformOrigin = "0 " + r.getAttribute("data-b") + "px";
        if (Math.abs(de - 1) > .004) anima(r, [{ transform: "scaleY(" + de + ")" }, { transform: "scaleY(1)" }], prev ? 650 : 900, prev ? 0 : i * 42);
      });
      todos(".cv", svg).forEach(function (t, i) { anima(t, [{ opacity: 0 }, { opacity: 1 }], 400, prev ? 250 : 500 + i * 22); });
      todos(".cl", svg).forEach(function (l) { l.setAttribute("pathLength", 1); anima(l, [{ strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDasharray: "1 1", strokeDashoffset: 0 }], prev ? 700 : 1500, prev ? 0 : 250, { easing: "cubic-bezier(.6,0,.2,1)" }); });
      todos(".ca", svg).forEach(function (l) { anima(l, [{ opacity: 0 }, { opacity: 1 }], 900, prev ? 200 : 1000); });
      todos(".cp", svg).forEach(function (l, i) { anima(l, [{ opacity: 0 }, { opacity: 1 }], 300, prev ? 300 : 500 + i * 90); });
      ANTES[k] = act;
    }
    T.tips(cont);
  }
  function filaTip(c, n, v) { return '<span class="tp-f"><i style="background:' + c + '"></i><span>' + esc(n) + "</span><em>" + v + "</em></span>"; }
  function grad(id, c) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity=".62"/></linearGradient>'; }
  function tope(max) { var paso = max * 1.05 / 4, p = Math.pow(10, Math.floor(Math.log10(paso || 1))); paso = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(function (m) { return m * p; }).filter(function (m) { return m >= paso; })[0]; return paso * 4; }
  function defs(uid) { var L = {}, t = ""; return { ref: function (c) { if (!L[c]) { L[c] = uid + "c" + Object.keys(L).length; t += grad(L[c], c); } return "url(#" + L[c] + ")"; }, txt: function () { return t; }, mas: function (x) { t += x; } }; }

  var columnas0 = T.columnas, combinada0 = T.combinada;
  /* en papel van las gráficas de siempre, que ya estaban probadas */
  var PAPEL = false;
  function enPapel() { return PAPEL || D.body.classList.contains("pr-vista") || D.body.classList.contains("pr-todo"); }
  addEventListener("beforeprint", function () { PAPEL = true; if (CTX && CTX.datos().length && !D.body.classList.contains("pr-todo")) CTX.render(); });
  addEventListener("afterprint", function () { PAPEL = false; if (CTX && CTX.datos().length) CTX.irA(CTX.tab()); });
  T.columnas = function (cont, o) {
    if (enPapel()) return columnas0(cont, o);
    var tt = []; (o.barras || []).forEach(function (b) { b.v.forEach(function (x) { if (x != null) tt.push(x); }); }); if (o.linea) o.linea.v.forEach(function (x) { if (x != null) tt.push(x); });
    if (!tt.some(function (x) { return x > 0; })) return columnas0(cont, o);
    var nc = deNoche(cont), amp = !!cont.closest(".ampliado"), W = Math.max(330, Math.min(1700, Math.round(cont.clientWidth || 640))), H = amp ? Math.max(260, Math.min(620, Math.round(W * .46), ALTO_AMP())) : W < 560 ? 250 : 300, mt = 26, mb = 34, mr = o.meta ? 86 : 8, ml = 50;
    if (o.meta) tt.push(o.meta.v);
    var max = o.pct ? 100 : tope(Math.max.apply(null, tt)), fmt = o.fmt || function (v) { return o.pct ? Math.round(v) + "%" : mil(v); }, n = o.etiquetas.length, gw = (W - ml - mr) / n, y0 = H - mb;
    var ejeTxt = fmt(max); ml = Math.max(34, ejeTxt.length * 7 + 14); gw = (W - ml - mr) / n;
    var y = function (v) { return mt + (y0 - mt) * (1 - v / max); }, uid = "px" + (++NID), D1 = defs(uid), fondo = "", i;
    for (i = 0; i <= 4; i++) { var vv = max * i / 4; fondo += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y(vv) + '" y2="' + y(vv) + '" class="cg"/><text x="' + (ml - 9) + '" y="' + (y(vv) + 4) + '" class="cy">' + fmt(vv) + "</text>"; }
    var B = o.barras || [], nb = B.length, bw = Math.min(nb === 1 ? 54 : 34, gw * (nb === 1 ? .56 : .74) / Math.max(1, nb)), lar = o.etiquetasLargas || o.etiquetas;
    var cats = o.etiquetas.map(function (e, i) {
      var h = "", tip = "<b>" + esc(lar[i]) + "</b>";
      B.forEach(function (b, j) {
        var v = b.v[i]; if (v == null) return; var c = luz(typeof b.c === "function" ? b.c(v, i) : b.c, nc), x = ml + gw * i + gw / 2 - bw * nb / 2 + j * bw, al = Math.max(0, y0 - y(v));
        tip += filaTip(c, b.n, fmt(v)) + (b.extra ? '<span class="tp-x">' + esc(b.extra(i)).replace(/^\s*·\s*/, "") + "</span>" : "");
        if (al > 0) h += '<path class="cb" data-c="' + i + "-" + j + '" data-h="' + al.toFixed(1) + '" data-b="' + y0 + '" d="' + rect(+(x + 1.5).toFixed(1), +y(v).toFixed(1), +(bw - 3).toFixed(1), +al.toFixed(1), 7) + '" fill="' + D1.ref(c) + '"/>';
        if (o.valores !== false && nb === 1 && fmt(v).length * 7 < gw + 6) h += '<text class="cv" x="' + (x + bw / 2) + '" y="' + (y(v) - 8) + '">' + fmt(v) + "</text>";
      });
      if (o.linea && o.linea.v[i] != null) tip += filaTip(luz(o.linea.c, nc), o.linea.n, fmt(o.linea.v[i]));
      if (o.meta) tip += filaTip("#FF5470", o.meta.t, "");
      var cada = gw < 30 ? 2 : 1; if (i % cada === 0) h += '<text class="cx" x="' + (ml + gw * i + gw / 2) + '" y="' + (y0 + 22) + '">' + esc(e) + "</text>";
      return { x: ml + gw * i, w: gw, tip: tip, html: h };
    });
    var enc = "";
    if (o.linea) enc += lineaSvg(o.linea.v.map(function (v, i) { return v == null ? null : [ml + gw * i + gw / 2, y(v)]; }), luz(o.linea.c, nc), D1, uid, y0, nc);
    if (o.meta) enc += '<line class="cm" stroke-dasharray="6 5" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y(o.meta.v) + '" y2="' + y(o.meta.v) + '"/><text class="cmt" x="' + (W - mr + 8) + '" y="' + (y(o.meta.v) + 4) + '">' + esc(o.meta.t) + "</text>";
    var ley = B.map(function (b) { return '<span><i style="background:' + (typeof b.c === "function" ? "#7E8CA0" : luz(b.c, nc)) + '"></i>' + esc(b.n) + "</span>"; });
    if (o.linea) ley.push('<span><i class="ln" style="border-color:' + luz(o.linea.c, nc) + '"></i>' + esc(o.linea.n) + "</span>");
    if (o.meta) ley.push('<span><i class="ln dash"></i>' + esc(o.meta.t) + "</span>");
    montarCols(cont, o, { W: W, H: H, defs: D1.txt(), fondo: fondo, cats: cats, encima: enc, ley: ley.length > 1 || o.leyenda ? '<div class="apl-ley">' + ley.join("") + "</div>" : "" });
  };
  function lineaSvg(pts, c, D1, uid, base, nc) {
    var tr = [], a = []; pts.forEach(function (p) { if (p) a.push(p); else if (a.length) { tr.push(a); a = []; } }); if (a.length) tr.push(a);
    var id = uid + "a" + (++NID); D1.mas('<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '" stop-opacity=".34"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></linearGradient>');
    return tr.map(function (t) { return t.length > 1 ? '<path class="ca" d="' + curva(t) + "L" + t[t.length - 1][0] + " " + base + "L" + t[0][0] + " " + base + 'Z" fill="url(#' + id + ')"/><path class="cl" d="' + curva(t) + '" stroke="' + c + '"' + (nc ? ' style="filter:drop-shadow(0 0 7px ' + c + ')"' : "") + "/>" : ""; }).join("") +
      pts.filter(Boolean).map(function (p) { return '<circle class="cp" cx="' + p[0] + '" cy="' + p[1] + '" r="4.500" fill="' + (nc ? "#0B1E4A" : "#fff") + '" stroke="' + c + '"/>'; }).join("");
  }

  T.combinada = function (cont, o) {
    if (enPapel()) return combinada0(cont, o);
    var n = o.etiquetas.length;
    if (!n || !o.barras.some(function (b) { return b.v.some(function (x) { return x > 0; }); })) return combinada0(cont, o);
    var nc = deNoche(cont), amp = !!cont.closest(".ampliado"), W = Math.max(320, Math.min(1700, Math.round(cont.clientWidth || 560))), ml = 10, mr = 10, lib = amp ? Math.max(230, Math.min(430, ALTO_AMP() - 90)) : 0, hp = amp ? Math.round(lib * .38) : 104, hb = amp ? Math.round(lib * .62) : 146, sep = 22, mt = 26, mb = 32, H = mt + hp + sep + hb + mb, gw = (W - ml - mr) / n, nb = o.barras.length;
    var max = Math.max.apply(null, o.etiquetas.map(function (e, i) { var l = o.barras.map(function (b) { return b.v[i] || 0; }); return o.apiladas ? l.reduce(function (s, x) { return s + x; }, 0) : Math.max.apply(null, l); })) || 1;
    var y0 = mt + hp + sep + hb, yb = function (v) { return v / max * (hb - 16); }, yp = function (v) { return mt + hp * (1 - v / 100); }, uid = "px" + (++NID), D1 = defs(uid), an = o.apiladas ? Math.min(46, gw * .6) : Math.min(28, gw * .76 / nb), lar = o.etiquetasLargas || o.etiquetas;
    var cats = o.etiquetas.map(function (e, i) {
      var h = "", tip = "<b>" + esc(lar[i]) + "</b>", base = y0, x0 = ml + gw * i + gw / 2 - (o.apiladas ? an / 2 : an * nb / 2), ult = -1; if (o.apiladas) o.barras.forEach(function (b, j) { if (b.v[i]) ult = j; });
      if (o.linea && o.linea.v[i] != null) tip += filaTip(luz(o.linea.c, nc), o.linea.n, T.pctTxt(o.linea.v[i]));
      o.barras.forEach(function (b, j) {
        var v = b.v[i], c = luz(b.c, nc); if (!v) return; tip += filaTip(c, b.n, mil(v));
        var al = yb(v), x = o.apiladas ? x0 : x0 + j * an, y = (o.apiladas ? base : y0) - al, red = !o.apiladas || j === ult;
        h += '<path class="cb" data-c="' + i + "-" + j + '" data-h="' + al.toFixed(1) + '" data-b="' + y0 + '" d="' + rect(+(x + 1).toFixed(1), +y.toFixed(1), +(an - 2).toFixed(1), +Math.max(1, al - (o.apiladas ? 1.500 : 0)).toFixed(1), red ? 6 : 0) + '" fill="' + (o.apiladas ? c : D1.ref(c)) + '"/>';
        if (o.apiladas) { if (al > 17 && an > mil(v).length * 6.6 + 1) h += '<text class="cv" style="fill:' + (nc ? "#071A45" : "#fff") + '" x="' + (x + an / 2) + '" y="' + (y + al / 2 + 4) + '">' + mil(v) + "</text>"; base = y; }
        else if (an > 10 && an + 6 > mil(v).length * 6.6) h += '<text class="cv" x="' + (x + an / 2) + '" y="' + (y - 6) + '">' + mil(v) + "</text>";
      });
      h += '<text class="cx" x="' + (ml + gw * i + gw / 2) + '" y="' + (y0 + 21) + '">' + esc(e) + "</text>";
      return { x: ml + gw * i, w: gw, tip: tip, html: h };
    });
    var fondo = '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y0 + '" y2="' + y0 + '" class="cg"/>', enc = "";
    if (o.meta) enc += '<line class="cm" stroke-dasharray="6 5" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + yp(o.meta.v) + '" y2="' + yp(o.meta.v) + '"/>';
    if (o.linea) {
      var pts = o.linea.v.map(function (v, i) { return v == null ? null : [ml + gw * i + gw / 2, yp(v)]; });
      enc += lineaSvg(pts, luz(o.linea.c, nc), D1, uid, mt + hp + 14, nc) + pts.map(function (p, i) { return p ? '<text class="cv" x="' + p[0] + '" y="' + (p[1] - 11) + '">' + Math.round(o.linea.v[i]) + "%</text>" : ""; }).join("");
    }
    var ley = o.barras.map(function (b) { return '<span><i style="background:' + luz(b.c, nc) + '"></i>' + esc(b.n) + "</span>"; });
    if (o.linea) ley.push('<span><i class="ln" style="border-color:' + luz(o.linea.c, nc) + '"></i>' + esc(o.linea.n) + "</span>");
    if (o.meta) ley.push('<span><i class="ln dash"></i>' + esc(o.meta.t) + "</span>");
    montarCols(cont, o, { W: W, H: H, defs: D1.txt(), fondo: fondo, cats: cats, encima: enc, ley: '<div class="apl-ley">' + ley.join("") + "</div>" });
  };

  /* ==================== AMPLIAR UN PANEL ==================== */
  var AMP = null, VELO = null;
  /* alto libre para una gráfica dentro de la tarjeta ampliada */
  function ALTO_AMP() { return Math.round(innerHeight * .92 - 190); }
  /* ENCUADRE de la tarjeta ampliada: según lo que trae, se le da su alto, sus columnas y su escala,
     para que se vea completa, ordenada y sin espacios muertos */
  var FILAS = ".bar,.apl-f,.lp";
  function cuerpoDe() { return [].filter.call(AMP.children, function (e) { return !e.matches("h3,.sub,.px-amp,[class*=ley],.chips,.cab,.pie-n,.pie") && !e.querySelector("h3") && e.offsetHeight; }); }
  function natural() { AMP.classList.add("midiendo"); var h = AMP.scrollHeight; AMP.classList.remove("midiendo"); return h; }
  function alto(px, min) { var max = Math.round(innerHeight * .92); AMP.style.setProperty("--amp-h", Math.min(max, Math.max(Math.min(min, max), Math.ceil(px))) + "px"); return max; }
  function llenar() {
    if (!AMP) return; encoger(AMP); AMP.onscroll = fijaCerrar;
    if (AMP.classList.contains("tb-tabla")) return encuadraTabla();
    var hs = cuerpoDe(), max = Math.round(innerHeight * .92);
    /* gráficas, mapas y líneas de tiempo: usan todo el alto */
    /* tarjetas con una tabla: su alto natural */
    var tabla = AMP.querySelector(".tb-scroll");
    if (tabla && !AMP.querySelector(".blk-map,.crono,.cr")) return alto(natural() + 2, 420);
    if (AMP.querySelector(".blk-map,.crono,.cr")) return alto(max, max);
    /* columnas y demás gráficas: la tarjeta toma el alto del dibujo, sin dejar un hueco debajo */
    if (hs.some(function (e) { return e.matches("svg") || e.querySelector("svg.cols,svg.col,.cols-svg") || (e.querySelector("svg") && e.querySelector("svg").getBoundingClientRect().width > AMP.clientWidth * .7); })) return alto(natural() + 28, 360);
    var filas = AMP.querySelectorAll(FILAS);
    if (filas.length) {
      /* listas largas: dos columnas antes que cortarlas */
      var cajas = []; [].forEach.call(filas, function (f) { if (cajas.indexOf(f.parentNode) < 0) cajas.push(f.parentNode); });
      cajas.forEach(function (c) { c.classList.add("amp-lista"); });
      if (innerWidth >= 900 && natural() > max) cajas.forEach(function (c) { if (c.children.length > 9) { c.classList.add("en2"); c.style.setProperty("--amp-n", Math.ceil(c.children.length / 2)); } });
      var n = natural(); alto(n + 40, 500);
      if (n > max) reducir(hs, max, n);
      return;
    }
    /* anillos, medidores, caritas y tarjetas */
    var n0 = natural();
    if (n0 > max) { alto(max, max); return reducir(hs, max, n0); }
    var h = alto(Math.max(n0 + 60, 600), 600); h = AMP.getBoundingClientRect().height;
    if (!hs.length) return;
    var libre = h - (hs[0].getBoundingClientRect().top - AMP.getBoundingClientRect().top) - parseFloat(getComputedStyle(AMP).paddingBottom);
    function mide() { return hs[hs.length - 1].getBoundingClientRect().bottom - hs[0].getBoundingClientRect().top; }
    function cabe() { return mide() <= libre + 1 && hs.every(function (e) { return e.scrollWidth <= e.clientWidth + 10; }) && AMP.scrollWidth <= AMP.clientWidth + 2; }
    var k = Math.min(1.7, libre * .9 / Math.max(1, mide()));
    for (var i = 0; i < 7 && k > 1.05; i++) { hs.forEach(function (e) { e.style.zoom = k; }); if (cabe()) break; k = 1 + (k - 1) * .74; }
    if (k <= 1.05 || !cabe()) hs.forEach(function (e) { e.style.zoom = ""; });
    hs[0].style.marginTop = "auto"; hs[hs.length - 1].style.marginBottom = "auto";
  }
  /* si por poco no cabe, se reduce; si es mucho, queda con desplazamiento */
  function reducir(hs, max, n) {
    var cuerpo = hs.reduce(function (s, e) { return s + e.offsetHeight; }, 0); if (!cuerpo) return;
    var k = (cuerpo - (n - max) - 4) / cuerpo; if (k < .68 || k >= 1) return;
    hs.forEach(function (e) { e.style.zoom = k.toFixed(3); });
  }
  function encuadraTabla() {
    var sc = AMP.querySelector(".tb-scroll"), t = sc && sc.querySelector("table"); if (!t) return;
    /* lo corto queda en un renglón y las columnas de texto largo tienen aire */
    [].forEach.call(t.querySelectorAll("td,th"), function (c) {
      var n = c.textContent.trim().length;
      if (c.tagName === "TD" && !c.classList.contains("num")) c.classList.add(n <= 20 ? "amp-c" : n > 110 ? "amp-xl" : n > 45 ? "amp-l" : "amp-m");
    });
    function cabe() { return sc.scrollWidth <= sc.clientWidth + 1; }
    function escala() { var k = 1; t.style.zoom = ""; for (var i = 0; i < 6 && !cabe() && k > .66; i++) { k = Math.max(.66, Math.min(k * .95, k * sc.clientWidth / sc.scrollWidth)); t.style.zoom = k.toFixed(3); } }
    escala();
    if (!cabe()) { t.classList.add("amp-apretada"); escala(); }
    /* si ni así cabe (muchas columnas en ventana angosta), se deja legible y con desplazamiento */
    if (!cabe()) { t.classList.remove("amp-apretada"); t.style.zoom = ".85"; }
    sc.scrollLeft = 0; sc.scrollTop = 0;
    var max = alto(natural() + 2, 340);
    /* con barras de desplazamiento clásicas (Windows) se pierde sitio: se recupera y se vuelve a encajar */
    for (var j = 0; j < 4; j++) {
      var falta = sc.scrollHeight - sc.clientHeight, h = AMP.getBoundingClientRect().height;
      if (falta > 0 && h < max - 1) alto(h + falta + 3, 340);
      if (cabe() && (falta <= 0 || h >= max - 1)) break;
      if (!cabe() && t.style.zoom !== "0.85") escala();
      alto(natural() + 2, 340);
    }
  }
  /* la «x» se queda a la vista aunque la tarjeta tenga desplazamiento */
  function fijaCerrar() { var b = this.querySelector(":scope > .px-amp"); if (b) b.style.transform = "translateY(" + this.scrollTop + "px)"; }
  function encoger(p) {
    p.style.removeProperty("--amp-h"); p.scrollTop = 0;
    var x = p.querySelector(":scope > .px-amp"); if (x) x.style.transform = "";
    [].forEach.call(p.querySelectorAll(".amp-lista"), function (c) { c.classList.remove("amp-lista", "en2"); c.style.removeProperty("--amp-n"); });
    [].forEach.call(p.querySelectorAll("table"), function (t) { t.style.zoom = ""; t.classList.remove("amp-apretada"); });
    [].forEach.call(p.querySelectorAll(".amp-c,.amp-m,.amp-l,.amp-xl"), function (c) { c.classList.remove("amp-c", "amp-m", "amp-l", "amp-xl"); });
    [].forEach.call(p.children, function (e) { e.style.zoom = ""; if (!e.matches("h3,.sub")) { e.style.marginTop = ""; e.style.marginBottom = ""; } });
  }
  function conTransicion(fn) { if (CALMA || D.body.classList.contains("px-cine") || !D.startViewTransition) return fn(); var t = D.startViewTransition(fn); if (t.finished) t.finished.catch(function () {}); if (t.ready) t.ready.catch(function () {}); return t; }
  function ampliar(p) {
    conTransicion(function () {
      if (AMP) { AMP.classList.remove("ampliado"); encoger(AMP); VELO.remove(); }
      AMP = AMP === p || !p ? null : p; D.body.classList.toggle("px-quieto", !!AMP);
      if (AMP) { AMP.classList.add("ampliado"); VELO = nodo("div", "px-velo"); VELO.onclick = function () { ampliar(null); }; D.body.appendChild(VELO); }
      todos(".px-amp").forEach(function (b) { b.title = b.parentNode === AMP ? "Cerrar" : "Ampliar"; b.innerHTML = b.parentNode === AMP ? '<svg viewBox="0 0 24 24"><path d="M5 5 19 19M19 5 5 19"/></svg>' : ICO_AMP; });
      if (CTX) CTX.render(); pulir(); llenar();
    });
  }
  var ICO_AMP = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';

  /* ==================== MODO PRESENTACIÓN ==================== */
  var CINE = null;
  function orden() { return todos(".tb-tab").filter(function (b) { return !b.classList.contains("oculto"); }).sort(function (a, b) { return (+a.style.order || 0) - (+b.style.order || 0); }).map(function (b) { return +b.getAttribute("data-t"); }); }
  function presentar() {
    if (CINE) return salir(); if (!CTX || !CTX.datos().length) return;
    D.body.classList.add("px-cine"); CINE = { i: Math.max(0, orden().indexOf(CTX.tab())), pausa: false, t: 0, dur: 0, ult: 0 }; pintaPausa();
    if (D.documentElement.requestFullscreen) D.documentElement.requestFullscreen().catch(function () {});
    escena(CINE.i); CINE.ult = performance.now(); CINE.raf = requestAnimationFrame(tictac); despierta();
  }
  function salir() { if (!CINE) return; cancelAnimationFrame(CINE.raf); CINE = null; D.body.classList.remove("px-cine", "px-dormido"); if (D.fullscreenElement) D.exitFullscreen().catch(function () {}); arriba(); CTX.render(); }
  /* en pantalla ancha el tablero se desplaza dentro de su panel, no en la ventana */
  function rodillo() { var l = $("lado"); return l && /auto|scroll/.test(getComputedStyle(l).overflowY) ? l : D.scrollingElement; }
  function sobrante() { var r = rodillo(); return r.scrollHeight - (r === D.scrollingElement ? innerHeight : r.clientHeight); }
  function arriba() { window.scrollTo({ top: 0, behavior: "instant" }); rodillo().scrollTop = 0; }
  function escena(i) {
    var l = orden(); i = (i + l.length) % l.length; CINE.i = i; CINE.t = 0;
    conTransicion(function () { arriba(); CTX.irA(l[i]); pulir(); arriba(); });
    $("px-cual").textContent = (CFG.nombresPestanas[l[i] - 1] || "") + "  " + (i + 1) + " de " + l.length;
    setTimeout(function () { if (CINE) CINE.dur = 9000 + Math.max(0, sobrante()) * 13; }, 700); CINE.dur = 14000;
  }
  function tictac(t) {
    if (!CINE) return; var d = Math.min(60, t - CINE.ult); CINE.ult = t;
    if (!CINE.pausa) {
      CINE.t += d; $("px-av").firstChild.style.width = Math.min(100, CINE.t / CINE.dur * 100) + "%";
      var alto = sobrante(), p = (CINE.t - 2500) / (CINE.dur - 6000);
      if (alto > 20 && p > 0) rodillo().scrollTo({ top: alto * Math.min(1, p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2), behavior: "instant" });
      if (CINE.t >= CINE.dur) escena(CINE.i + 1);
    }
    CINE.raf = requestAnimationFrame(tictac);
  }
  var SUENO = 0;
  function despierta() { D.body.classList.remove("px-dormido"); clearTimeout(SUENO); SUENO = setTimeout(function () { if (CINE && !CINE.pausa) D.body.classList.add("px-dormido"); }, 2600); }
  /* el botón muestra lo que hará al pulsarlo: pausar si está corriendo, seguir si está en pausa */
  function pintaPausa() { var b = $("px-pau"), p = CINE.pausa; b.innerHTML = p ? '<svg viewBox="0 0 24 24"><path d="M7 4.500v15l12-7.500z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>'; b.title = p ? "Continuar" : "Pausar"; b.setAttribute("aria-label", b.title); }
  function pausa() { CINE.pausa = !CINE.pausa; pintaPausa(); despierta(); }

  /* ==================== BUSCADOR ====================
     Busca a la vez en: las preguntas, gráficos y cifras de este tablero; los
     filtros; los datos (cada valor de cada columna descargable); los demás
     tableros (se leen sus páginas) y las acciones. No importa el orden de las
     palabras, las tildes ni una letra equivocada. */
  var OPC = [], SEL = 0, OTROS = null, RECI = [], ESPB = 0, LISTA = [];
  try { RECI = JSON.parse(localStorage.getItem("dep-buscados") || "[]"); } catch (e) {}
  /* texto sin tildes y en minúsculas, letra por letra para poder resaltar */
  function llano(t) { return Array.from(String(t == null ? "" : t)).map(function (c) { return c.length > 1 ? " " : c.normalize("NFD").charAt(0).toLowerCase(); }).join(""); }
  function agrega(g, t, k, c, f, peso, extra) { t = String(t).replace(/\s+/g, " ").trim(); if (t) OPC.push(Object.assign({ g: g, t: t, k: k, c: c, f: f, p: peso || 0, n: llano(t), m: llano(k) }, extra || {})); }
  function titulos(doc) { var o = []; todos(".hoja", doc).forEach(function (h) { var n = +h.getAttribute("data-t"); todos("h3", h).forEach(function (x) { if (!x.closest(".hoja-h,dialog")) o.push([n, x.textContent.replace(/\s+/g, " ").trim()]); }); }); return o; }
  /* las preguntas y los gráficos de los otros tableros salen de sus propias páginas */
  function leeOtros() {
    if (OTROS) return OTROS; return OTROS = Promise.all((window.TABLEROS || []).filter(function (t) { return t.url && t.clave !== CFG.clave; }).map(function (t) {
      return fetch(new URL(t.url, D.baseURI)).then(function (r) { return r.ok ? r.text() : ""; }).then(function (h) { var d = new DOMParser().parseFromString(h, "text/html"); return { t: t, tabs: todos(".tb-tab", d).map(function (b) { var m = b.querySelector("small"); return [+b.getAttribute("data-t"), (m ? b.textContent.replace(m.textContent, "") : b.textContent).trim()]; }), gr: titulos(d) }; }).catch(function () { return { t: t, tabs: [], gr: [] }; });
    }));
  }
  function enlace(t, tab, gr) { return new URL(t.url, D.baseURI).href.split("#")[0] + (tab ? "#ir=" + tab + (gr ? "&ver=" + encodeURIComponent(gr) : "") : ""); }
  function columnas() { var e = CFG.exportar; if (!e) return []; return e.cols ? [{ v: "", cols: e.cols, filas: CTX.datos() }] : (CFG.vistas || []).map(function (v) { var x = e[v.k]; return x && { v: v.k, vt: v.t, cols: x.cols, filas: CTX.datos().filter(function (d) { return (!CFG.deVista || CFG.deVista(d, v.k)) && (!x.filtrar || x.filtrar(d)); }) }; }).filter(Boolean); }
  var TXT = { de: null, l: [] };       /* los datos en texto, una sola vez por archivo cargado */
  function textos() {
    if (TXT.de === CTX.datos()) return TXT.l; TXT = { de: CTX.datos(), l: [] };
    columnas().forEach(function (q) {
      var ids = /^(c[oó]digo|id|factura|caso|a[ñn]o|vigencia)$/i, co = q.cols.map(function (c) { return { k: c.k, t: c.t, u: new Map() }; });
      q.filas.forEach(function (d) { co.forEach(function (c) { var v = d[c.k]; if (v == null || v === "" || v === "—") return; if (v instanceof Date) v = T.fechaTxt ? T.fechaTxt(v) : v.toLocaleDateString("es-CO"); else if (typeof v === "number" && !ids.test(c.t)) return; else if (typeof v === "boolean") return; v = String(v).trim(); if (v.length < 2) return; var x = c.u.get(v); if (x) x.c++; else c.u.set(v, { c: 1, d: d }); }); });
      co.forEach(function (c) { c.u.forEach(function (x, v) { TXT.l.push({ v: q.v, col: (q.vt ? q.vt + ", " + c.t.toLowerCase() : c.t), k0: q.cols[0].k, t: v, n: llano(v), c: x.c, d: x.d }); }); });
    }); return TXT.l;
  }
  function conTablero() { var b = $("e3-a"); if (b && b.querySelector("[data-k=solo].on")) b.querySelector("[data-k=mitad]").click(); }
  function senala(el) { if (!el) return; var p = el.closest(".panelx,.tb-tabla,.kpi") || el; p.scrollIntoView({ block: "center", behavior: CALMA ? "auto" : "smooth" }); p.classList.remove("px-halla"); void p.offsetWidth; p.classList.add("px-halla"); setTimeout(function () { p.classList.remove("px-halla"); }, 2600); }
  function irA(tab, tit) { conTablero(); ir(tab); if (tit) setTimeout(function () { senala(todos("h3", hojaActiva()).filter(function (x) { return x.textContent.replace(/\s+/g, " ").trim() === tit; })[0]); }, 420); }
  /* la tabla de detalle de cada vista */
  function tablaDe(vista) {
    var v = (CFG.vistas || []).filter(function (x) { return x.k === vista; })[0], l = todos(".hoja input[type=search]").filter(function (i) { return !v || v.tabs.indexOf(+i.closest(".hoja").getAttribute("data-t")) >= 0; });
    return l.filter(function (i) { var h = i.closest(".tb-tabla"); h = h && h.querySelector("h3"); return h && /^(detalle$|factura por)/i.test(h.textContent.trim()); }).pop() || l.pop();
  }
  function verRegistros(vista, q, d, k0) {
    conTablero(); var i = tablaDe(vista); if (!i) return; var n = +i.closest(".hoja").getAttribute("data-t"); if (AMP) ampliar(null); if (vista && CTX.vista() !== vista) CTX.irVista(vista);
    if (d && CTX.base().indexOf(d) < 0) $("f-limpiar").click();
    ir(n); setTimeout(function () { var pon = function (x) { i.value = x; i.dispatchEvent(new Event("input", { bubbles: true })); return i.closest(".tb-tabla").querySelectorAll("tbody tr").length; }; if (!pon(q) && !(d && d[k0] != null && pon(String(d[k0])))) pon(""); senala(i.closest(".tb-tabla")); }, 420);
  }
  function abrirBus() {
    var b = $("px-bus"), hay = CTX && CTX.datos().length; OPC = [];
    if (hay) {
      var act = CTX.tab(); todos(".tb-tab").forEach(function (x) { var n = +x.getAttribute("data-t"), v = (CFG.vistas || []).filter(function (w) { return w.tabs.indexOf(n) >= 0; })[0]; var sm = x.querySelector("small"), ex = sm ? sm.textContent.trim() : ""; agrega("tab", ex ? x.textContent.replace(sm.textContent, "") : x.textContent, [v && v.t, ex].filter(Boolean).join(", ") || "Pregunta", CFG.tonos[n - 1] && CFG.tonos[n - 1].c, function () { irA(n); }, n === act ? 0 : 6, { ini: 1 }); });
      var ya = {}; titulos(D).forEach(function (x) { var l = x[0] + x[1]; if (ya[l]) return; ya[l] = 1; agrega("gra", x[1], "En «" + (CFG.nombresPestanas[x[0] - 1] || "") + "»", "#1550B8", function () { irA(x[0], x[1]); }, 4); });
      todos(".hoja .kpi").forEach(function (k) { var h = k.closest(".hoja"), n = +h.getAttribute("data-t"), t = k.innerText || k.textContent; t = t.replace(/\s*\n\s*/g, " · ").trim(); if (t) agrega("cif", t.slice(0, 120), "En «" + (CFG.nombresPestanas[n - 1] || "") + "»", "#683065", function () { conTablero(); ir(n); setTimeout(function () { senala(k.isConnected ? k : todos(".kpi", h)[0]); }, 420); }, 3); });
      todos(".tb-f").forEach(function (c) { if (c.classList.contains("oculto")) return; var s = c.querySelector("select"), mf = c.querySelector("details.mf"), nom = c.querySelector("label").textContent.trim(), op = s ? todos("option", s).filter(function (o) { return o.value; }).map(function (o) { return [o.textContent, o.value]; }) : mf ? todos("input", mf).map(function (i) { return [i.parentNode.textContent, i.value]; }) : []; op.forEach(function (o) { agrega("fil", o[0], nom, "#00A6A5", function () { filtrar({ s: s || mf, val: o[1], txt: o[0], nom: nom }); }, 2); }); });
      [["Presentar en pantalla completa", presentar], ["Quitar todos los filtros", function () { $("f-limpiar").click(); }], ["Actualizar los datos", function () { $("btn-actualizar").click(); }], ["Ver solo el tablero", function () { $("e3-a").querySelector("[data-k=no]").click(); }], ["Ver solo la vista Explorar", function () { $("e3-a").querySelector("[data-k=solo]").click(); }], ["Ver Explorar y tablero juntos", function () { $("e3-a").querySelector("[data-k=mitad]").click(); }]].forEach(function (x) { agrega("acc", x[0], "Acción", "#0B2E6F", x[1], 0, { ini: x[0].charAt(0) === "P" || x[0].charAt(0) === "Q" }); });
      todos("[id^=btn-ppt],[id^=btn-pdf],#btn-exportar").forEach(function (x) { agrega("acc", "Descargar: " + x.textContent.trim(), "Descarga", "#0B2E6F", function () { x.click(); }); });
      var ay = $("btn-ayuda"); if (ay) agrega("acc", ay.textContent.trim(), "Ayuda", "#0B2E6F", function () { ay.click(); });
    }
    (window.TABLEROS || []).forEach(function (t) { if (t.clave !== CFG.clave) agrega("tab2", t.nombre, "Tablero", COLOR[t.clave], function () { location.href = enlace(t); }, 5, { ini: 1 }); });
    [["Simulador de oficinas", "simulador-nuevo.html"], ["Modelos de atención", "modelos.html"], ["Subprocesos de la Dirección", "conocimiento.html"]].forEach(function (x) { agrega("tab2", x[0], "Página", "#7486A3", function () { location.href = new URL(x[1], D.baseURI).href; }); });
    leeOtros().then(function (l) { if (!b.classList.contains("on") || OPC.otros) return; OPC.otros = 1; l.forEach(function (o) { o.tabs.forEach(function (x) { agrega("otr", x[1], o.t.nombre, COLOR[o.t.clave], function () { location.href = enlace(o.t, x[0]); }, 3); }); o.gr.forEach(function (x) { if (/^(Detalle|¿Cómo mantenerlo)/.test(x[1])) return; agrega("otr", x[1], o.t.nombre, COLOR[o.t.clave], function () { location.href = enlace(o.t, x[0], x[1]); }); }); }); var q = b.querySelector("input").value; if (q) listar(q); });
    b.classList.add("on"); var i = b.querySelector("input"); i.value = ""; listar(""); i.focus();
  }
  function cerrarBus() { $("px-bus").classList.remove("on"); }
  /* puntaje de un texto frente a las palabras buscadas; 0 = no coincide */
  function cerca(a, b) { if (Math.abs(a.length - b.length) > 1) return false; var i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a[i + 1] === b[j] && a[i] === b[j + 1]) { i += 2; j += 2; } else if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } return e + (a.length - i) + (b.length - j) <= 1; }
  function puntos(n, m, w, ent, flojo) {
    var s = n === ent ? 200 : n.indexOf(ent) === 0 ? 120 : n.indexOf(ent) > 0 ? 50 : 0, en = false;
    for (var i = 0; i < w.length; i++) { var p = n.indexOf(w[i]); if (p >= 0) { en = true; s += p === 0 || /[^a-z0-9ñ]/.test(n[p - 1]) ? 30 : w[i].length > 2 ? 10 : 0; if (!(p === 0 || /[^a-z0-9ñ]/.test(n[p - 1])) && w[i].length < 3) return 0; } else if (m && m.indexOf(w[i]) >= 0) s += 6; else if (flojo && w[i].length > 3 && n.split(/[^a-z0-9ñ]+/).some(function (x) { return x.length > 3 && (cerca(x, w[i]) || (x.length > w[i].length && cerca(x.slice(0, w[i].length), w[i]))); })) { en = true; s += 5; } else return 0; }
    return en ? s - Math.min(20, n.length / 12) : 0;
  }
  function resalta(t, w) { var n = llano(t), a = Array.from(t), m = []; w.forEach(function (x) { var p = -1; while ((p = n.indexOf(x, p + 1)) >= 0) if (x.length > 2 || p === 0 || n[p - 1] === " ") for (var j = 0; j < x.length; j++) m[p + j] = 1; }); var o = "", ab = false; a.forEach(function (c, i) { if (!!m[i] !== ab) { o += ab ? "</mark>" : "<mark>"; ab = !ab; } o += esc(c); }); return o + (ab ? "</mark>" : ""); }
  function recorta(t, w) { if (t.length <= 110) return t; var n = llano(t), p = Math.max(0, n.indexOf(w[0]) - 40); return (p ? "…" : "") + t.slice(p, p + 105).trim() + (p + 105 < t.length ? "…" : ""); }
  var GRU = { rec: "Búsquedas recientes", tab: "Preguntas de este tablero", gra: "Gráficos y tablas", cif: "Cifras a la vista", fil: "Filtrar por", dat: "En los datos", otr: "En otros tableros", tab2: "Tableros y páginas", acc: "Acciones" };
  function busqueda(q, flojo) {
    var ent = llano(q).replace(/\s+/g, " ").trim(), w = ent.split(" ").filter(Boolean), g = {}, hay = CTX && CTX.datos().length, me = function (k, o, s) { (g[k] || (g[k] = [])).push([s, o]); };
    OPC.forEach(function (o) { var s = puntos(o.n, o.m, w, ent, flojo); if (s > 0) me(o.g, o, s + o.p); });
    if (hay && ent.length > 1) {
      var fi = {}; (g.fil || []).forEach(function (x) { fi[x[1].n] = 1; });
      textos().forEach(function (x) { var s = puntos(x.n, "", w, ent, flojo); if (s > 0) me("dat", { t: recorta(x.t, w), k: x.col + ", " + (x.c === 1 ? "1 registro" : mil(x.c) + " registros"), c: "#D24A00", f: function () { verRegistros(x.v, x.t, x.d, x.k0); } }, s + Math.min(12, Math.log(x.c + 1) * 2) - (fi[x.n] ? 8 : 0)); });
      if (w.length > 1) columnas().forEach(function (c) { var n = 0, u = null; c.filas.forEach(function (d) { var t = llano(c.cols.map(function (z) { var v = d[z.k]; return v instanceof Date ? "" : v == null ? "" : v; }).join(" ")); if (w.every(function (z) { return t.indexOf(z) >= 0; })) { n++; u = u || d; } }); if (n) me("dat", { t: "Ver " + (n === 1 ? "el registro que tiene" : "los " + mil(n) + " registros que tienen") + " todas esas palabras", k: c.vt || "Detalle", c: "#D24A00", f: function () { verRegistros(c.v, q, u, c.cols[0].k); } }, 90); });
    } return { g: g, w: w };
  }
  function listar(q) {
    var u = $("px-bus").querySelector("ul"), n = q.trim(), r, or; u.innerHTML = ""; LISTA = []; SEL = 0;
    if (!n) { r = { g: {}, w: [] }; if (RECI.length) r.g.rec = RECI.map(function (x) { return [0, { t: x, k: "", c: "#C3CFE0", re: 1, f: function () { var i = $("px-bus").querySelector("input"); i.value = x; listar(x); i.focus(); } }]; }); OPC.forEach(function (o) { if (o.ini) (r.g[o.g] || (r.g[o.g] = [])).push([0, o]); }); or = ["rec", "tab", "tab2", "acc"]; }
    else { r = busqueda(n); if (!Object.keys(r.g).length) r = busqueda(n, true); or = Object.keys(r.g).sort(function (a, b) { var m = function (k) { return Math.max.apply(0, r.g[k].map(function (x) { return x[0]; })); }; return m(b) - m(a); }); }
    or.forEach(function (k) {
      var l = r.g[k]; if (!l) return; if (n) l.sort(function (a, b) { return b[0] - a[0]; }); var ab = 0, mx = !n ? 12 : or.length < 3 ? 14 : 6;
      u.appendChild(nodo("li", "gr", GRU[k] + (l.length > mx ? " <em>" + mil(l.length) + "</em>" : "")));
      var pinta = function (antes) {
        l.slice(ab, ab + mx).forEach(function (x) {
          var o = x[1], li = nodo("li", "op", '<i style="background:' + (o.c || "#0B2E6F") + '"></i><span>' + resalta(o.t, r.w) + "</span><small>" + esc(o.k) + "</small>");
          li.onclick = function () { if (!o.re) { if (n.length > 1) { RECI = [n].concat(RECI.filter(function (z) { return llano(z) !== llano(n); })).slice(0, 5); try { localStorage.setItem("dep-buscados", JSON.stringify(RECI)); } catch (e) {} } cerrarBus(); } o.f(); };
          u.insertBefore(li, antes || null);
        }); ab += mx;
        if (ab < l.length && ab < 80) { var m = nodo("li", "op vm", "Ver más"); m.onclick = function (e) { e.stopPropagation(); var sg = m.nextSibling; m.remove(); mx = 20; pinta(sg); enumera(); }; u.insertBefore(m, antes || null); }
      }; pinta();
    });
    if (!u.children.length) u.innerHTML = '<li class="na">No hay nada con «' + esc(n) + "». Pruebe con menos palabras o con parte del nombre.</li>"; enumera(true); u.scrollTop = 0;
  }
  function enumera(ini) { LISTA = todos("#px-bus li.op"); if (ini) SEL = 0; LISTA.forEach(function (l, i) { l.classList.toggle("on", i === SEL); }); }
  /* enlace que llega de otro tablero: #ir=pestaña&ver=gráfico */
  function llegada() { var m = location.hash.match(/^#ir=(\d+)(?:&ver=(.+))?$/); if (!m || !CTX || !CTX.datos().length || !D.querySelector('.tb-tab[data-t="' + m[1] + '"]')) return; history.replaceState(null, "", location.pathname + location.search); irA(+m[1], m[2] && decodeURIComponent(m[2])); }

  function hojaActiva() { return todos(".hoja").filter(function (h) { return !h.classList.contains("oculto"); })[0]; }
  function ir(n) { if (AMP) ampliar(null); conTransicion(function () { CTX.irA(n); pulir(); }); }

  /* ==================== ENGANCHE CON EL TABLERO ==================== */
  var montar0 = T.montar;
  T.montar = function (cfg) {
    CFG = cfg; CTX = montar0(cfg);
    var F = window.DatosDEP, cuerpo = D.body;
    ["iniciar", "actualizar", "cargarCompleto"].forEach(function (k) {
      var f = F[k]; F[k] = function () {
        if (k === "iniciar") cuerpo.classList.add("px-carga"); else $("btn-actualizar").classList.add("gira");
        var fin = function () { cuerpo.classList.remove("px-carga"); $("btn-actualizar").classList.remove("gira"); };
        return f.apply(F, arguments).then(function (r) { fin(); setTimeout(llegada, 350); return r; }, function (e) { fin(); throw e; });
      };
    });
    /* cifra oscura del tablero de un color por tablero */
    return CTX;
  };

  var BUS = '<div class="px-bus" id="px-bus" role="dialog" aria-label="Buscar"><div><input type="search" placeholder="Busque una oficina, un municipio, un caso, un gráfico…" aria-label="Buscar" autocomplete="off" spellcheck="false"><ul></ul></div></div>';
  var LEE = '<div class="px-lee" aria-live="polite"><div><canvas></canvas><b>Leyendo los datos</b><span>Se abren desde el archivo central, en este equipo.</span></div></div>';
  D.addEventListener("DOMContentLoaded", function () {
    if (!CTX) return;
    var B = D.body;
    /* las del portafolio no traen dibujo */
    var ILU = ["mapa", "equipo", "entes", "responsable", "equipo", "lista", "mapa", "equipo"];
    todos(".hoja-h").forEach(function (h, i) {
      if (!h.classList.contains("con-ilu")) { var d = nodo("div"); while (h.firstChild) d.appendChild(h.firstChild); h.appendChild(d); h.insertAdjacentHTML("beforeend", T.ilustracion(ILU[(+h.closest(".hoja").getAttribute("data-t") || 1) - 1])); h.classList.add("con-ilu"); }
      var c = nodo("canvas", "gente"); c.setAttribute("aria-hidden", "true"); h.appendChild(c); gente(c, { filas: 6 });
    });
    todos(".panelx,.tb-tabla").forEach(function (p) { if (p.closest(".hoja-h") || !p.querySelector("h3")) return; var b = nodo("button", "px-amp", ICO_AMP); b.title = "Ampliar"; b.setAttribute("aria-label", "Ampliar"); b.onclick = function (e) { e.stopPropagation(); ampliar(p); }; p.appendChild(b); });
    /* encabezado */
    var top = D.querySelector(".tb-top .wrap"), sp = top.querySelector(".tb-sp"), act = $("btn-actualizar");
    var bus = nodo("button", "px-b", '<svg viewBox="0 0 24 24"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></svg><span class="tx">Buscar</span><kbd>Ctrl K</kbd>'); bus.title = "Buscar en este tablero, en sus datos y en los demás"; bus.onclick = abrirBus;
    var pre = nodo("button", "px-b pri", '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12.500" rx="2"/><path d="M12 16.500V20M8.500 20h7M10.500 7.800v5l4-2.500z"/></svg><span class="tx">Presentar</span>'); pre.title = "Recorre las pestañas en pantalla completa"; pre.onclick = presentar;
    top.insertBefore(bus, act); top.insertBefore(pre, top.querySelector(".menu"));
    var li = nodo("div", "px-linea"), al = $("alcance"), ch = nodo("div", "px-chips"); ch.id = "px-chips"; al.parentNode.insertBefore(li, al); li.appendChild(al); li.appendChild(ch);
    var h1 = D.querySelector(".tb-top h1"); if (h1.textContent.length > 34) h1.classList.add("larga");
    /* piezas flotantes */
    B.insertAdjacentHTML("beforeend", '<div class="px-lee" aria-live="polite"><div><canvas></canvas><b>Leyendo los datos</b><span>Se abren desde el archivo central, en este equipo.</span></div></div>' +
      '<div class="px-av" id="px-av"><i></i></div><div class="px-ctl" id="px-ctl"><button data-a="ant" title="Anterior"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><button data-a="pau" id="px-pau" title="Pausar"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></button><button data-a="sig" title="Siguiente"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button><span id="px-cual"></span><button data-a="fin" title="Salir"><svg viewBox="0 0 24 24"><path d="M5 5 19 19M19 5 5 19"/></svg></button></div>' + BUS);
    gente(D.querySelector(".px-lee canvas"), { filas: 5, tono: "11,46,111", alfa: .12, alfa2: .4, vel: 3 });
    $("px-ctl").onclick = function (e) { var a = e.target.closest("button"); if (!a) return; a = a.getAttribute("data-a"); if (a === "ant") escena(CINE.i - 1); if (a === "sig") escena(CINE.i + 1); if (a === "pau") pausa(); if (a === "fin") salir(); };
    var ib = $("px-bus").querySelector("input"); ib.oninput = function () { clearTimeout(ESPB); ESPB = setTimeout(function () { listar(ib.value); }, 90); }; $("px-bus").onclick = function (e) { if (e.target.id === "px-bus") cerrarBus(); };
    D.addEventListener("keydown", function (e) {
      var ab = $("px-bus").classList.contains("on");
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); return ab ? cerrarBus() : abrirBus(); }
      if (ab) { if (e.key === "Escape") cerrarBus(); if ((e.key === "ArrowDown" || e.key === "ArrowUp") && LISTA.length) { e.preventDefault(); SEL = (SEL + (e.key === "ArrowDown" ? 1 : -1) + LISTA.length) % LISTA.length; enumera(); LISTA[SEL].scrollIntoView({ block: "nearest" }); } if (e.key === "Enter") { e.preventDefault(); clearTimeout(ESPB); if (LISTA[SEL]) LISTA[SEL].click(); } return; }
      if (CINE) { if (e.key === "ArrowRight") escena(CINE.i + 1); if (e.key === "ArrowLeft") escena(CINE.i - 1); if (e.key === " ") { e.preventDefault(); pausa(); } if (e.key === "Escape") salir(); return; }
      if (e.key === "Escape" && AMP) ampliar(null);
    });
    D.addEventListener("fullscreenchange", function () { if (!D.fullscreenElement && CINE) salir(); });
    D.addEventListener("pointermove", function (e) {
      if (CINE) despierta(); if (CALMA || e.pointerType === "touch") return;
      var k = e.target.closest && e.target.closest(".kpi"); if (k !== D._k && D._k) { D._k.style.cssText = ""; } D._k = k; if (!k) return;
      var r = k.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      k.style.setProperty("--mx", x + "px"); k.style.setProperty("--my", y + "px"); k.style.setProperty("--ry", (x / r.width - .5) * 9 + "deg"); k.style.setProperty("--rx", (.5 - y / r.height) * 9 + "deg");
    });
    /* pestañas y vistas con transición */
    var paso = false;
    D.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".tb-tab,.vista"); if (!b || paso || CALMA || !D.startViewTransition || b.classList.contains("on")) return;
      e.stopPropagation(); e.preventDefault(); conTransicion(function () { paso = true; b.click(); paso = false; pulir(); });
    }, true);
    /* cada vez que el tablero pinta algo */
    var ya = false;
    new MutationObserver(function () { if (ya) return; ya = true; queueMicrotask(function () { ya = false; pulir(); }); }).observe($("cuerpo"), { childList: true, subtree: true });
  });

  /* estilo activo cuanto antes, para que no se alcance a ver el anterior */
  D.body.classList.add("px");
  riel(D.body.getAttribute("data-tablero"));
  var tr = 0, an = innerWidth;
  /* al cambiar el ancho se vuelve a pintar, sin repetir las entradas */
  addEventListener("resize", function () { clearTimeout(tr); tr = setTimeout(function () { if (innerWidth === an || !CTX || !CTX.datos().length) return; an = innerWidth; FIJO = true; try { CTX.render(); pulir(); } finally { FIJO = false; } }, 180); });

  return { gente: gente, contar: contar, anima: anima, COLOR: COLOR, trazo: trazo, nodo: nodo, todos: todos, calma: CALMA, curva: curva, MARCA: MARCA };
})();
