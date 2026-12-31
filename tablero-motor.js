/* ============================================================
   MOTOR COMÚN DE LOS TABLEROS
   Dirección de Experiencia Presencial · Nueva EPS

   Aquí está todo lo que comparten los tableros nuevos:
   utilidades, gráficos y el armado de la página (pestañas,
   filtros, menú, conexión al archivo, PDF y exportación).

   Cada tablero (requerimientos, planes de mejora…) solo
   define cómo se leen sus columnas y qué se pinta en cada
   pestaña. Lo de aquí no hay que tocarlo para cambiar un
   tablero.
   ============================================================ */
window.TableroDEP = (function () {
  "use strict";

  /* ========================= UTILES ========================= */
  var $ = function (id) { return document.getElementById(id); };
  function norm(s) {
    return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  }
  function num(v) { var n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : 0; }
  function mil(n) { return Math.round(n).toLocaleString("es-CO"); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function pct(a, b) { return b > 0 ? a / b * 100 : 0; }
  function pctTxt(v) { return (Math.round(v * 10) / 10).toLocaleString("es-CO") + "%"; }
  function titulo(s) {
    return String(s || "").trim().replace(/\s+/g, " ").toLowerCase()
      .replace(/(^|[\s\-(/])([a-záéíóúñü])/g, function (m, a, b) { return a + b.toUpperCase(); })
      .replace(/\b(De|Del|Y|En|Por|Para|A)\b/g, function (m, p, i) { return i ? m.toLowerCase() : m; });
  }
  function limpio(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
  /* el sistema de turnos se nombra por su función, no por la marca del proveedor */
  function sinMarca(s) {
    return limpio(s).replace(/digi\s*-?\s*turnos?/gi, function (m, i) { return i === 0 ? "Sistema de gestión de filas" : "sistema de gestión de filas"; });
  }

  var MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  var MESES_L = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  /* Excel guarda las fechas como número de días; también acepta texto */
  function fecha(v) {
    if (v == null || v === "") return null;
    if (v instanceof Date) return isNaN(v) ? null : v;
    var s = String(v).trim();
    if (/^\d+(\.\d+)?$/.test(s)) {
      var n = parseFloat(s);
      if (n < 20000 || n > 80000) return null;
      return new Date(1899, 11, 30 + Math.floor(n));
    }
    var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    return null;
  }
  function fechaTxt(d) {
    return d ? d.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" }).replace(".", "") : "—";
  }
  function hoy() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function dias(a, b) { return Math.round((b - a) / 86400000); }

  /* nombre del departamento en el archivo frente al del mapa */
  var ALIAS_DEP = {
    "BOGOTA": "SANTAFE DE BOGOTA D C", "BOGOTA D C": "SANTAFE DE BOGOTA D C", "DISTRITO CAPITAL": "SANTAFE DE BOGOTA D C",
    "SAN ANDRES": "ARCHIPIELAGO DE SAN ANDRES PROVIDENCIA Y SANTA CATALINA",
    "SAN ANDRES Y PROVIDENCIA": "ARCHIPIELAGO DE SAN ANDRES PROVIDENCIA Y SANTA CATALINA",
    "GUAJIRA": "LA GUAJIRA", "VALLE": "VALLE DEL CAUCA", "GUANIA": "GUAINIA", "NORTE SANTANDER": "NORTE DE SANTANDER"
  };
  var IDX_DEP = null;
  function depMapa(nombre) {
    if (!window.MAPA_CO) return null;
    if (!IDX_DEP) { IDX_DEP = {}; Object.keys(window.MAPA_CO.dep).forEach(function (d) { IDX_DEP[norm(d)] = d; }); }
    var n = norm(nombre);
    return IDX_DEP[norm(ALIAS_DEP[n] || n)] || null;
  }

  /* nombre bonito del departamento, a partir del nombre del mapa */
  var TILDES = { "ATLANTICO": "Atlántico", "BOYACA": "Boyacá", "BOLIVAR": "Bolívar", "CORDOBA": "Córdoba", "CHOCO": "Chocó",
    "QUINDIO": "Quindío", "GUAINIA": "Guainía", "VAUPES": "Vaupés", "CAQUETA": "Caquetá", "SANTAFE DE BOGOTA D.C": "Bogotá D.C.",
    "ARCHIPIELAGO DE SAN ANDRES PROVIDENCIA Y SANTA CATALINA": "San Andrés y Providencia" };
  function depBonito(nombre) {
    var m = depMapa(nombre);
    if (!m) return titulo(nombre) || "Sin dato";
    return TILDES[m] || titulo(m);
  }

  /* ===================== COLORES ===================== */
  var PALETA = ["#3B4C9E", "#2E8B8B", "#6B8E23", "#C77D2E", "#8E5BA6", "#B04A6E", "#5F75C4", "#2F6FA8", "#9A8C3A", "#7E8CA0"];
  var SEM = { ok: "#2E8B57", al: "#E0A030", ma: "#C0392B", gris: "#B9C4D4" };
  var ESCALA = ["#E8EDF9", "#C3CEEE", "#94A5DE", "#5F75C4", "#3B4C9E", "#22306E"];

  /* semáforo: rangos [deficiente si < a, aceptable hasta b, excelente si > b] */
  function semaforo(valor, r) {
    /* r.inv: menos es mejor. Rojo por encima de "a", verde por debajo de "b" */
    if (r.inv) return valor > r.a ? { k: "ma", t: "Deficiente", c: SEM.ma } : valor >= r.b ? { k: "al", t: "Aceptable", c: SEM.al } : { k: "ok", t: "Excelente", c: SEM.ok };
    if (valor < r.a) return { k: "ma", t: "Deficiente", c: SEM.ma };
    if (valor <= r.b) return { k: "al", t: "Aceptable", c: SEM.al };
    return { k: "ok", t: "Excelente", c: SEM.ok };
  }

  /* ===================== CUADRO FLOTANTE ===================== */
  /* cualquier elemento con data-tip muestra su texto al pasar */
  function tips(cont) {
    if (cont._tips) return; cont._tips = 1;
    var tip = $("tip");
    cont.addEventListener("mousemove", function (e) {
      var t = e.target.closest ? e.target.closest("[data-tip]") : null;
      if (t && cont.contains(t)) {
        tip.innerHTML = t.getAttribute("data-tip");
        tip.classList.add("on");
        tip.style.left = Math.min(window.innerWidth - 265, e.clientX + 14) + "px";
        tip.style.top = (e.clientY + 14) + "px";
      } else tip.classList.remove("on");
    });
    cont.addEventListener("mouseleave", function () { tip.classList.remove("on"); });
  }
  function vacio(cont) { cont.innerHTML = '<p class="sub">Sin datos para esta selección.</p>'; }

  /* ========================= KPIs ========================= */
  function kpis(cont, lista) {
    cont.innerHTML = lista.map(function (x) {
      var txt = /[a-záéíóúñ]{3}/i.test(String(x.n).replace(/<[^>]+>/g, "")) && String(x.n).replace(/<[^>]+>/g, "").length > 5;
      return '<div class="kpi ' + (x.c || "") + (txt ? " txt" : "") + '">' + (x.ico ? '<span class="kpi-ico">' + ICO[x.ico] + "</span>" : "") +
        '<div class="n">' + x.n + '</div><div class="t">' + esc(x.t) + "</div>" +
        (x.d ? '<div class="d">' + x.d + "</div>" : "") + "</div>";
    }).join("");
  }

  /* ========================= MAPA ========================= */
  function mapa(cont, valores, opt) {
    opt = opt || {};
    var M = window.MAPA_CO;
    if (!M) { cont.innerHTML = '<p class="sub">No se pudo cargar el contorno del país.</p>'; return; }
    var vals = Object.keys(valores).map(function (k) { return valores[k]; }).filter(function (v) { return v > 0; });
    var max = vals.length ? Math.max.apply(null, vals) : 0;
    var esc5 = opt.escala || ESCALA;
    function tono(v) {
      if (!v) return "#F4F6FA";
      var r = max > 0 ? v / max : 0;
      return esc5[Math.min(esc5.length - 1, Math.floor(Math.pow(r, 0.55) * esc5.length))];
    }
    var nIsla = M.isla ? M.isla.n : null;
    /* opt.sel: departamentos elegidos; se resaltan y los demás siguen visibles para poder cambiar la elección */
    var sel = {}, haySel = false;
    (opt.sel || []).forEach(function (k) { sel[k] = 1; haySel = true; });
    var paths = Object.keys(M.dep).filter(function (d) { return d !== nIsla; })
      .sort(function (a, b) { return (sel[a] ? 1 : 0) - (sel[b] ? 1 : 0); }).map(function (d) {
      var v = valores[d] || 0;
      var et = "<b>" + esc(TILDES[d] || titulo(d)) + "</b>" + (opt.etiqueta ? opt.etiqueta(v, d) : mil(v));
      return '<path class="dp" data-d="' + esc(d) + '" data-tip="' + esc(et) + '" d="' + M.dep[d] + '" fill="' + tono(v) +
        (sel[d] ? '" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" style="filter:drop-shadow(0 3px 5px rgba(15,26,77,.55))"/>'
                : '" stroke="#fff" stroke-width="1.1"' + (haySel ? ' opacity=".6"' : "") + "/>");
    }).join("");
    var vb = M.vb || [0, 0, M.w, M.h];
    cont.innerHTML = '<svg viewBox="' + vb.join(" ") + '" role="img" aria-label="Mapa de Colombia">' + paths + "</svg>";
    var ley = esc5.map(function (c, i) {
      var lo = Math.max(1, Math.round(Math.pow(i / esc5.length, 1 / 0.55) * max)), sig = Math.round(Math.pow((i + 1) / esc5.length, 1 / 0.55) * max);
      if (i < esc5.length - 1 && sig <= lo) return "";      /* con pocas cantidades, no repetir rangos */
      return '<span><i style="background:' + c + '"></i>' + (opt.fmt ? opt.fmt(lo) : mil(lo)) + "+</span>";
    }).join("");
    var elLey = $(cont.id + "-ley");
    if (elLey) elLey.innerHTML = '<span><i style="background:#F4F6FA;border:1px solid #d8e0ec"></i>sin dato</span>' + ley;
    tips(cont);
    if (opt.alClic) cont.querySelector("svg").addEventListener("click", function (e) {
      var t = e.target;
      if (t.classList && t.classList.contains("dp")) opt.alClic(t.getAttribute("data-d"));
    });
  }

  /* ========================= BARRAS ========================= */
  function barras(cont, datos, tono, fmt, opt) {
    opt = opt || {};
    if (!datos.length) return vacio(cont);
    var max = opt.max || Math.max.apply(null, datos.map(function (d) { return d.v; })) || 1;
    cont.innerHTML = datos.map(function (d, i) {
      var c = d.c || (typeof tono === "function" ? tono(d, i) : tono);
      return '<div class="bar" data-tip="<b>' + esc(d.k) + "</b>" + esc(d.tip || (fmt ? fmt(d.v) : mil(d.v))) + '">' +
        '<span class="et">' + esc(d.k) + "</span>" +
        '<span class="tr"><i class="fi" style="width:' + Math.max(1, d.v / max * 100) + "%;background:" + c + '"></i>' +
        (opt.meta != null ? '<b class="bar-meta" style="left:' + (opt.meta / max * 100) + '%"></b>' : "") + "</span>" +
        '<span class="vl">' + (fmt ? fmt(d.v) : mil(d.v)) + "</span></div>";
    }).join("");
    tips(cont);
  }
  function agrupar(f, campo, valor) {
    var m = {};
    f.forEach(function (d) {
      var k = limpio(typeof campo === "function" ? campo(d) : d[campo]) || "Sin dato";
      m[k] = (m[k] || 0) + (valor ? valor(d) : 1);
    });
    return Object.keys(m).map(function (k) { return { k: k, v: m[k] }; })
      .filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; });
  }

  /* ========================= ANILLO ========================= */
  function dona(cont, datos, centro) {
    datos = datos.filter(function (d) { return d.v > 0; });
    var tot = datos.reduce(function (s, d) { return s + d.v; }, 0);
    if (!tot) return vacio(cont);
    var R = 86, r = 58, cx = 100, cy = 100, a = -Math.PI / 2, gajos = "";
    datos.forEach(function (d, k) {
      var ang = d.v / tot * Math.PI * 2;
      if (ang >= Math.PI * 2 - 1e-6) ang = Math.PI * 2 - 1e-4;
      var b = a + ang;
      var x1 = cx + R * Math.cos(a), y1 = cy + R * Math.sin(a), x2 = cx + R * Math.cos(b), y2 = cy + R * Math.sin(b);
      var x3 = cx + r * Math.cos(b), y3 = cy + r * Math.sin(b), x4 = cx + r * Math.cos(a), y4 = cy + r * Math.sin(a);
      var g = ang > Math.PI ? 1 : 0;
      gajos += '<path class="gj" data-k="' + k + '" data-tip="<b>' + esc(d.l) + "</b>" + mil(d.v) + " · " + Math.round(d.v / tot * 100) + '%" d="M' +
        x1.toFixed(1) + " " + y1.toFixed(1) + "A" + R + " " + R + " 0 " + g + " 1 " + x2.toFixed(1) + " " + y2.toFixed(1) +
        "L" + x3.toFixed(1) + " " + y3.toFixed(1) + "A" + r + " " + r + " 0 " + g + " 0 " + x4.toFixed(1) + " " + y4.toFixed(1) +
        'Z" fill="' + (d.c || PALETA[k % PALETA.length]) + '"/>';
      a = b;
    });
    var t = mil(tot);
    cont.innerHTML = '<div class="dona"><svg viewBox="0 0 200 200">' + gajos +
      /* la cifra del centro se achica según sus dígitos para no tocar el anillo */
      '<text x="100" y="97" class="dt1" style="font-size:' + Math.min(25, Math.floor(98 / (t.length * 0.62))) + 'px">' + t + "</text>" +
      '<text x="100" y="116" class="dt2">' + esc(centro || "") + "</text></svg>" +
      '<div class="dleg">' + datos.map(function (d, k) {
        return '<span data-k="' + k + '"><i style="background:' + (d.c || PALETA[k % PALETA.length]) + '"></i><b>' + esc(d.l) +
          "</b><em>" + mil(d.v) + " · " + Math.round(d.v / tot * 100) + "%</em></span>";
      }).join("") + "</div></div>";
    var svg = cont.querySelector("svg"), leg = cont.querySelector(".dleg");
    function resalta(k) {
      Array.prototype.forEach.call(svg.querySelectorAll(".gj"), function (g) { g.style.opacity = (k === null || g.getAttribute("data-k") === k) ? 1 : .28; });
      Array.prototype.forEach.call(leg.children, function (g) { g.classList.toggle("off", !(k === null || g.getAttribute("data-k") === k)); });
    }
    [svg, leg].forEach(function (el) {
      el.addEventListener("mouseover", function (e) { var q = e.target.closest("[data-k]"); if (q) resalta(q.getAttribute("data-k")); });
      el.addEventListener("mouseleave", function () { resalta(null); });
    });
    tips(svg);
  }

  /* ========================= MEDIDOR ========================= */
  function medidor(cont, valor, texto, tono, meta) {
    var v = Math.max(0, Math.min(100, valor));
    var R = 78, cx = 100, cy = 96;
    function pt(p) { var a = Math.PI * (1 - p / 100); return [cx + R * Math.cos(a), cy - R * Math.sin(a)]; }
    var fin = pt(v), ini = pt(0), m = meta != null ? [pt(meta), [cx + (R - 16) * Math.cos(Math.PI * (1 - meta / 100)), cy - (R - 16) * Math.sin(Math.PI * (1 - meta / 100))]] : null;
    cont.innerHTML = '<svg viewBox="0 0 200 118" class="med">' +
      '<path d="M' + ini[0] + " " + ini[1] + "A" + R + " " + R + " 0 0 1 " + pt(100)[0] + " " + pt(100)[1] +
      '" fill="none" stroke="#E7ECF4" stroke-width="20" stroke-linecap="round"/>' +
      (v > 0 ? '<path d="M' + ini[0] + " " + ini[1] + "A" + R + " " + R + " 0 0 1 " + fin[0].toFixed(1) + " " + fin[1].toFixed(1) +
        '" fill="none" stroke="' + tono + '" stroke-width="20" stroke-linecap="round"/>' : "") +
      (m ? '<line x1="' + m[1][0].toFixed(1) + '" y1="' + m[1][1].toFixed(1) + '" x2="' + (cx + (R + 14) * Math.cos(Math.PI * (1 - meta / 100))).toFixed(1) +
        '" y2="' + (cy - (R + 14) * Math.sin(Math.PI * (1 - meta / 100))).toFixed(1) + '" stroke="#10314c" stroke-width="2.4" stroke-dasharray="3 2"/>' : "") +
      '<text x="100" y="88" class="mv">' + Math.round(v) + "%</text></svg>" +
      '<p class="mn">' + texto + "</p>";
  }

  /* ========================= PUNTOS ========================= */
  function puntos(cont, datos, tono, fmt, opt) {
    opt = opt || {};
    if (!datos.length) return vacio(cont);
    var max = opt.max || Math.max.apply(null, datos.map(function (d) { return d.v; })) || 1;
    cont.innerHTML = '<div class="lolly">' + datos.map(function (d) {
      var p = Math.max(2, Math.min(100, d.v / max * 100)), c = d.c || tono;
      return '<div class="lp" data-tip="<b>' + esc(d.k) + "</b>" + esc(d.tip || (fmt ? fmt(d.v) : mil(d.v))) + '"><span class="lp-l">' + esc(d.k) + "</span>" +
        '<span class="lp-t"><i class="lp-i" style="width:' + p + "%;background:" + c + '"></i>' +
        (opt.meta != null ? '<b class="lp-meta" style="left:' + (opt.meta / max * 100) + '%"></b>' : "") +
        '<b class="lp-d" style="left:calc(' + p + '% - 6px);background:' + c + '"></b></span>' +
        '<span class="lp-v">' + (fmt ? fmt(d.v) : mil(d.v)) + "</span></div>";
    }).join("") + "</div>";
    tips(cont);
  }

  /* ===================== BARRAS APILADAS ===================== */
  /* filas: [{k, p:{clave:valor}}]; partes: [{k, l, c}] */
  function apiladas(cont, filas, partes, opt) {
    opt = opt || {};
    if (!filas.length) return vacio(cont);
    var max = Math.max.apply(null, filas.map(function (f) { return partes.reduce(function (s, p) { return s + (f.p[p.k] || 0); }, 0); })) || 1;
    cont.innerHTML = '<div class="apl-ley">' + partes.map(function (p) { return '<span><i style="background:' + p.c + '"></i>' + esc(p.l) + "</span>"; }).join("") + "</div>" +
      '<div class="apl' + (opt.clase ? " " + opt.clase : "") + '">' + filas.map(function (f) {
        var tot = partes.reduce(function (s, p) { return s + (f.p[p.k] || 0); }, 0);
        var ancho = opt.porcentaje ? 100 : tot / max * 100;
        var seg = partes.map(function (p) {
          var v = f.p[p.k] || 0; if (!v) return "";
          return '<i style="flex:' + v + ";background:" + p.c + '" data-tip="<b>' + esc(f.k) + "</b>" + esc(p.l) + ": " + mil(v) + " de " + mil(tot) +
            " (" + Math.round(v / tot * 100) + '%)">' + (v / tot * ancho > 9 ? '<em>' + mil(v) + "</em>" : "") + "</i>";
        }).join("");
        var pie = opt.pie ? opt.pie(f, tot) : mil(tot);
        return '<div class="apl-f"><span class="apl-k" title="' + esc(f.k) + '">' + esc(f.k) + '</span><span class="apl-t"><span class="apl-b" style="width:' +
          Math.max(2, ancho) + '%">' + seg + '</span></span><span class="apl-v">' + pie + "</span></div>";
      }).join("") + "</div>";
    tips(cont);
    vigilar(cont, encajar);
  }

  /* Ningún rótulo dentro de una barra puede verse cortado: si la cifra no
     cabe en su tramo se oculta (sigue en el recuadro al pasar el mouse).
     Se revisa otra vez al cambiar el tamaño o al mostrarse la pestaña. */
  function encajar(cont) {
    Array.prototype.forEach.call(cont.querySelectorAll(".apl-b em"), function (e) {
      var i = e.parentNode;
      if (!i.clientWidth) return;
      e.style.visibility = "";
      if (e.offsetWidth > i.clientWidth - 6) e.style.visibility = "hidden";
    });
  }
  function vigilar(cont, fn) {
    fn(cont);
    if (window.ResizeObserver && !cont._vigila) { cont._vigila = new ResizeObserver(function () { fn(cont); }); cont._vigila.observe(cont); }
  }

  /* ===================== COLUMNAS POR MES ===================== */
  /* o = {etiquetas:[], barras:[{n,v:[],c}], linea:{n,v:[],c}, meta:{v,t}, pct:bool, promedio:bool, fmt:fn (opcional)} */
  function columnas(cont, o) {
    var W = Math.max(420, Math.min(1100, Math.round(cont.clientWidth || 640))), H = W < 700 ? 250 : 270, ml = 40, mr = o.meta ? 84 : 12, mt = 18, mb = 32;
    var n = o.etiquetas.length, gw = (W - ml - mr) / n;
    var todos = [];
    (o.barras || []).forEach(function (b) { b.v.forEach(function (x) { if (x != null) todos.push(x); }); });
    if (o.linea) o.linea.v.forEach(function (x) { if (x != null) todos.push(x); });
    if (!todos.some(function (x) { return x > 0; })) return vacio(cont);
    if (o.meta) todos.push(o.meta.v);
    var max = o.pct ? 100 : Math.max.apply(null, todos);
    if (!o.pct) {   /* tope redondo para que las rayas caigan en números limpios */
      var paso = max * 1.08 / 4, p10 = Math.pow(10, Math.floor(Math.log10(paso || 1)));
      paso = [1, 2, 2.5, 5, 10].map(function (m) { return m * p10; }).filter(function (m) { return m >= paso; })[0];
      max = paso * 4;
    }
    var y = function (v) { return mt + (H - mt - mb) * (1 - v / max); };
    var fmt = o.fmt || function (v) { return o.pct ? Math.round(v) + "%" : mil(v); };
    var g = "";
    for (var i = 0; i <= 4; i++) {
      var vv = max * i / 4;
      g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y(vv) + '" y2="' + y(vv) + '" class="cg"/>' +
        '<text x="' + (ml - 6) + '" y="' + (y(vv) + 3.5) + '" class="cy">' + fmt(vv) + "</text>";
    }
    var nb = (o.barras || []).length, bw = Math.min(30, gw * 0.62 / Math.max(1, nb));
    (o.barras || []).forEach(function (b, j) {
      b.v.forEach(function (v, i) {
        if (v == null) return;
        var x = ml + gw * i + gw / 2 - bw * nb / 2 + j * bw;
        var c = typeof b.c === "function" ? b.c(v, i) : b.c;
        g += '<rect class="cb" x="' + (x + 1) + '" y="' + y(v) + '" width="' + (bw - 2) + '" height="' + Math.max(0, y(0) - y(v)) + '" rx="3" fill="' + c +
          '" data-tip="<b>' + esc(o.etiquetasLargas ? o.etiquetasLargas[i] : o.etiquetas[i]) + "</b>" + esc(b.n) + ": " + fmt(v) + (b.extra ? esc(b.extra(i)) : "") + '"/>';
        if (o.valores !== false && nb === 1) g += '<text class="cv" x="' + (x + bw / 2) + '" y="' + (y(v) - 5) + '">' + fmt(v) + "</text>";
      });
    });
    if (o.linea) {
      var pts = [];
      o.linea.v.forEach(function (v, i) { if (v != null) pts.push([ml + gw * i + gw / 2, y(v), v, i]); });
      if (pts.length > 1) g += '<polyline class="cl" points="' + pts.map(function (p) { return p[0] + "," + p[1]; }).join(" ") + '" stroke="' + o.linea.c + '"/>';
      pts.forEach(function (p) {
        g += '<circle class="cp" cx="' + p[0] + '" cy="' + p[1] + '" r="4.2" fill="#fff" stroke="' + o.linea.c + '" data-tip="<b>' +
          esc(o.etiquetasLargas ? o.etiquetasLargas[p[3]] : o.etiquetas[p[3]]) + "</b>" + esc(o.linea.n) + ": " + fmt(p[2]) + '"/>';
      });
    }
    if (o.meta) {
      g += '<line class="cm" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y(o.meta.v) + '" y2="' + y(o.meta.v) + '"/>' +
        '<text class="cmt" x="' + (W - mr + 6) + '" y="' + (y(o.meta.v) + 3.5) + '">' + esc(o.meta.t) + "</text>";
    }
    o.etiquetas.forEach(function (e, i) { g += '<text class="cx" x="' + (ml + gw * i + gw / 2) + '" y="' + (H - mb + 17) + '">' + esc(e) + "</text>"; });
    var ley = (o.barras || []).map(function (b) { return '<span><i style="background:' + (typeof b.c === "function" ? "#7E8CA0" : b.c) + '"></i>' + esc(b.n) + "</span>"; });
    if (o.linea) ley.push('<span><i class="ln" style="border-color:' + o.linea.c + '"></i>' + esc(o.linea.n) + "</span>");
    if (o.meta) ley.push('<span><i class="ln dash"></i>' + esc(o.meta.t) + "</span>");
    cont.innerHTML = '<div class="cols"><svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet">' + g + "</svg>" +
      (ley.length > 1 || o.leyenda ? '<div class="apl-ley">' + ley.join("") + "</div>" : "") + "</div>";
    tips(cont);
  }

  /* ===================== COLUMNAS CON SU PORCENTAJE ===================== */
  /* Arriba la línea del indicador contra su meta; abajo las cantidades del mes.
     o = {etiquetas, etiquetasLargas, barras:[{n,c,v:[]}], apiladas:bool,
          linea:{n,c,v:[] en %}, meta:{v,t}} */
  function combinada(cont, o) {
    var W = Math.max(400, Math.min(1000, Math.round(cont.clientWidth || 560))), ml = 14, mr = 14, hp = 92, hb = 128, sep = 16, mt = 20, mb = 26;
    var H = mt + hp + sep + hb + mb, n = o.etiquetas.length;
    if (!n || !o.barras.some(function (b) { return b.v.some(function (x) { return x > 0; }); })) return vacio(cont);
    var gw = (W - ml - mr) / n, nb = o.barras.length;
    var max = Math.max.apply(null, o.etiquetas.map(function (e, i) {
      var l = o.barras.map(function (b) { return b.v[i] || 0; });
      return o.apiladas ? l.reduce(function (s, x) { return s + x; }, 0) : Math.max.apply(null, l);
    })) || 1;
    var y0 = mt + hp + sep + hb, yb = function (v) { return v / max * (hb - 16); }, yp = function (v) { return mt + hp * (1 - v / 100); };
    var et = function (i) { return "<b>" + esc((o.etiquetasLargas || o.etiquetas)[i]) + "</b>"; }, g = "";
    g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y0 + '" y2="' + y0 + '" class="cg" style="stroke:#C9D3E2"/>';
    if (o.meta) g += '<line class="cm" x1="' + ml + '" x2="' + (W - mr) + '" y1="' + yp(o.meta.v) + '" y2="' + yp(o.meta.v) + '"/>';
    var ancho = o.apiladas ? Math.min(34, gw * 0.62) : Math.min(24, gw * 0.76 / nb);
    o.etiquetas.forEach(function (e, i) {
      var base = y0, x0 = ml + gw * i + gw / 2 - (o.apiladas ? ancho / 2 : ancho * nb / 2);
      o.barras.forEach(function (b, j) {
        var v = b.v[i]; if (!v) return;
        var h = yb(v), x = o.apiladas ? x0 : x0 + j * ancho, y = o.apiladas ? base - h : y0 - h;
        g += '<rect class="cb" x="' + (x + 1).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (ancho - 2).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" fill="' + b.c + '" data-tip="' + esc(et(i)) + esc(b.n) + ": " + mil(v) + '"/>';
        if (o.apiladas) { if (h > 13) g += '<text class="cv" style="fill:#fff" x="' + (x + ancho / 2) + '" y="' + (y + h / 2 + 4) + '">' + mil(v) + "</text>"; base = y; }
        else if (ancho > 13) g += '<text class="cv" x="' + (x + ancho / 2) + '" y="' + (y - 4) + '">' + mil(v) + "</text>";
      });
      g += '<text class="cx" x="' + (ml + gw * i + gw / 2) + '" y="' + (y0 + 17) + '">' + esc(e) + "</text>";
    });
    if (o.linea) {
      var pts = [], tramo = "";
      o.linea.v.forEach(function (v, i) { if (v != null) { var p = [ml + gw * i + gw / 2, yp(v), v, i]; pts.push(p); tramo += p[0] + "," + p[1] + " "; } });
      if (pts.length > 1) g += '<polyline class="cl" points="' + tramo + '" stroke="' + o.linea.c + '"/>';
      pts.forEach(function (p) {
        g += '<circle class="cp" cx="' + p[0] + '" cy="' + p[1] + '" r="3.8" fill="#fff" stroke="' + o.linea.c + '" data-tip="' + esc(et(p[3])) + esc(o.linea.n) + ": " + pctTxt(p[2]) + '"/>' +
          '<text class="cv" x="' + p[0] + '" y="' + (p[1] - 8) + '">' + Math.round(p[2]) + "%</text>";
      });
    }
    var ley = o.barras.map(function (b) { return '<span><i style="background:' + b.c + '"></i>' + esc(b.n) + "</span>"; });
    if (o.linea) ley.push('<span><i class="ln" style="border-color:' + o.linea.c + '"></i>' + esc(o.linea.n) + "</span>");
    if (o.meta) ley.push('<span><i class="ln dash"></i>' + esc(o.meta.t) + "</span>");
    cont.innerHTML = '<div class="cols"><svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet">' + g + '</svg><div class="apl-ley">' + ley.join("") + "</div></div>";
    tips(cont);
  }

  /* ===================== CRONOGRAMA ===================== */
  /* o = {desde, hasta, izq:"título", der:["título",...], anchoDer:[px],
          filas:[{id, t, s, barras:[{a,b,c,tip,t}], marcas:[{f,s,tip}], der:[html,...]}]} */
  function cronograma(cont, o) {
    if (!o.filas.length) return vacio(cont);
    var a = new Date(o.desde.getFullYear(), o.desde.getMonth(), 1), z = new Date(o.hasta.getFullYear(), o.hasta.getMonth() + 1, 1);
    var tot = z - a, px = function (f) { return Math.max(0, Math.min(100, (f - a) / tot * 100)); };
    var meses = [], m = new Date(a);
    while (m < z) { var s = new Date(m.getFullYear(), m.getMonth() + 1, 1); meses.push({ i: px(m), w: px(s) - px(m), m: m.getMonth(), y: m.getFullYear() }); m = s; }
    var anios = {}; meses.forEach(function (x) { var y = anios[x.y] = anios[x.y] || { i: x.i, w: 0 }; y.w += x.w; });
    var h = hoy(), hoyL = h >= a && h <= z ? '<span class="cr-hoy" style="left:' + px(h) + '%"></span>' : "";
    var raya = meses.map(function (x) { return '<span class="cr-r" style="left:' + x.i + '%"></span>'; }).join("");
    var col = "--crd:" + (o.anchoDer || (o.der || []).map(function () { return 90; })).map(function (w) { return w + "px"; }).join(" ") + ";--crn:" + (o.der || []).length;
    cont.innerHTML = '<div class="cr-w"><div class="cr' + (o.clase ? " " + o.clase : "") + '" style="' + col + '"><div class="cr-f cr-cab"><span class="cr-k">' + esc(o.izq || "") + '</span><span class="cr-t"><span class="cr-as">' +
      Object.keys(anios).map(function (y) { return '<i style="left:' + anios[y].i + "%;width:" + anios[y].w + '%">' + y + "</i>"; }).join("") + '</span><span class="cr-ms">' +
      meses.map(function (x) { return '<i style="left:' + x.i + "%;width:" + x.w + '%">' + (meses.length > 24 ? MESES[x.m].charAt(0) : MESES[x.m]) + "</i>"; }).join("") + "</span></span>" +
      (o.der || []).map(function (t) { return '<span class="cr-d">' + esc(t) + "</span>"; }).join("") + "</div>" +
      o.filas.map(function (f) {
        return '<div class="cr-f' + (f.sub ? " cr-sub" : "") + '"' + (f.id ? ' data-cod="' + esc(f.id) + '"' : "") + '><span class="cr-k" title="' + esc(f.t) + '">' + (f.abre != null ? '<button type="button" class="cr-ab" data-ab="' + esc(f.id) + '" aria-expanded="' + f.abre + '" title="' + (f.abre ? "Ocultar fases" : "Ver fases") + '"></button>' : "") + esc(f.t) + (f.s ? "<small>" + esc(f.s) + "</small>" : "") + '</span><span class="cr-t">' + raya +
          (f.barras || []).filter(function (b) { return b.b > b.a; }).map(function (b) {
            return '<i class="cr-b" style="left:' + px(b.a) + "%;width:" + Math.max(0.25, px(b.b) - px(b.a)) + "%;background:" + b.c + '"' + (b.tip ? ' data-tip="' + esc(b.tip) + '"' : "") + ">" + (b.t && px(b.b) - px(b.a) > 4 ? "<em>" + esc(b.t) + "</em>" : "") + "</i>";
          }).join("") +
          (f.marcas || []).filter(function (k) { return k.f && k.f >= a && k.f <= z; }).map(function (k) { return '<i class="cr-m" style="left:' + px(k.f) + '%" data-tip="' + esc(k.tip) + '">' + k.s + "</i>"; }).join("") +
          hoyL + "</span>" + (f.der || []).map(function (x) { return '<span class="cr-d">' + x + "</span>"; }).join("") + "</div>";
      }).join("") + "</div></div>";
    tips(cont);
  }

  /* ===================== TARJETAS DE SEMÁFORO ===================== */
  /* lista: [{t, v, r:{a,b}, meta, sub, ico}] */
  function semaforos(cont, lista) {
    cont.innerHTML = lista.map(function (x) {
      var s = x.sinDato ? { k: "", t: "Sin datos", c: SEM.gris } : semaforo(x.v, x.r);
      var lo = x.r.inv ? 0 : 60, hi = x.r.inv ? 40 : 100, sc = function (v) { return Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)); };
      var p1 = x.r.inv ? x.r.b : x.r.a, p2 = x.r.inv ? x.r.a : x.r.b, c1 = x.r.inv ? SEM.ok : SEM.ma, c2 = x.r.inv ? SEM.ma : SEM.ok;
      return '<div class="sem ' + s.k + '">' +
        '<div class="sem-h"><span class="sem-ico">' + (ICO[x.ico] || "") + '</span><span class="sem-t">' + esc(x.t) + "</span>" +
        '<span class="sem-p" style="background:' + s.c + '">' + s.t + "</span></div>" +
        '<div class="sem-n">' + (x.sinDato ? "—" : pctTxt(x.v)) + "</div>" +
        '<div class="sem-d">' + x.sub + "</div>" +
        '<div class="sem-r"><span style="left:0;width:' + sc(p1) + '%;background:' + c1 + '"></span>' +
        '<span style="left:' + sc(p1) + "%;width:" + (sc(p2) - sc(p1)) + "%;background:" + SEM.al + '"></span>' +
        '<span style="left:' + sc(p2) + "%;width:" + (100 - sc(p2)) + "%;background:" + c2 + '"></span>' +
        (x.sinDato ? "" : '<b style="left:' + sc(x.v) + '%"></b>') + "</div>" +
        '<div class="sem-e"><span>' + lo + '%</span><span>meta ' + x.meta + "</span><span>" + hi + (x.r.inv ? "% o más" : "%") + "</span></div></div>";
    }).join("");
  }

  /* ===================== EL CAMINO (ETAPAS) ===================== */
  /* pasos: [{l, d, v, c, ico}] */
  function camino(cont, pasos, total) {
    cont.innerHTML = '<div class="cam">' + pasos.map(function (p, i) {
      return '<div class="cam-p" style="--cc:' + p.c + '">' +
        '<div class="cam-i">' + (ICO[p.ico] || "") + "</div>" +
        '<div class="cam-n">' + mil(p.v) + "</div>" +
        '<div class="cam-l">' + esc(p.l) + "</div>" +
        '<div class="cam-d">' + esc(p.d || "") + "</div>" +
        '<div class="cam-b"><i style="width:' + (total ? p.v / total * 100 : 0) + '%"></i></div>' +
        '<div class="cam-q">' + (total ? Math.round(p.v / total * 100) : 0) + "% del total</div>" +
        (i < pasos.length - 1 ? '<span class="cam-f"></span>' : "") + "</div>";
    }).join("") + "</div>";
  }

  /* ===================== ANILLO PEQUEÑO ===================== */
  function anillo(valor, tono, tam) {
    tam = tam || 54;
    var r = 21, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, valor));
    return '<svg class="ani" width="' + tam + '" height="' + tam + '" viewBox="0 0 54 54"><circle cx="27" cy="27" r="' + r +
      '" fill="none" stroke="#E7ECF4" stroke-width="6"/><circle cx="27" cy="27" r="' + r + '" fill="none" stroke="' + tono +
      '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + (c * v / 100).toFixed(1) + " " + c.toFixed(1) +
      '" transform="rotate(-90 27 27)"/><text x="27" y="31" text-anchor="middle">' + Math.round(v) + "%</text></svg>";
  }

  /* ===================== CARITAS DEL EQUIPO ===================== */
  var CARA = '<path d="M8 1.4a6.6 6.6 0 1 0 0 13.2A6.6 6.6 0 0 0 8 1.4Zm-2.4 5a.95.95 0 1 1 0 1.9.95.95 0 0 1 0-1.9Zm4.8 0a.95.95 0 1 1 0 1.9.95.95 0 0 1 0-1.9ZM4.9 10.2h6.2a3.2 3.2 0 0 1-6.2 0Z"/>';
  /* lista: [{n, v, d, tono}] */
  function caras(cont, lista) {
    if (!lista.length) return vacio(cont);
    var max = Math.max.apply(null, lista.map(function (x) { return x.v; })) || 1;
    cont.innerHTML = lista.map(function (x) {
      var tam = 42 + Math.round(x.v / max * 26);
      return '<div class="cara" data-tip="<b>' + esc(x.n) + "</b>" + esc(x.tip || "") + '">' +
        '<svg width="' + tam + '" height="' + tam + '" viewBox="0 0 16 16" fill="' + x.tono + '">' + CARA + "</svg>" +
        '<span class="cn">' + esc(x.n) + '</span><span class="cm">' + x.d + "</span></div>";
    }).join("");
    tips(cont);
  }

  /* ===================== ÍCONOS ===================== */
  var ICO = {
    reloj: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    check: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.6 2.6L16 9.5"/></svg>',
    estrella: '<svg viewBox="0 0 24 24"><path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.5Z"/></svg>',
    flecha: '<svg viewBox="0 0 24 24"><path d="M5 19 19 5M10 5h9v9"/></svg>',
    sobre: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/></svg>',
    doc: '<svg viewBox="0 0 24 24"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5Z"/><path d="M14 3v5h5M8 13h8M8 17h5"/></svg>',
    lupa: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
    sello: '<svg viewBox="0 0 24 24"><path d="M9 4h6l-1 6h-4L9 4Z"/><path d="M5 14h14v3H5zM4 20h16"/></svg>',
    obra: '<svg viewBox="0 0 24 24"><path d="M4 20V10l8-6 8 6v10"/><path d="M9 20v-6h6v6"/></svg>',
    alerta: '<svg viewBox="0 0 24 24"><path d="M12 4 2.5 20h19L12 4Z"/><path d="M12 10v4.5M12 17.5h.01"/></svg>',
    gente: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.6 3-5.5 6-5.5s5.4 1.9 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.6c2.6.2 4.4 2 5 5.4"/></svg>',
    bandera: '<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>'
  };

  /* ===================== ILUSTRACIONES ===================== */
  /* dibujos alusivos para la cabecera de cada pestaña; toman el color de la pestaña */
  var ILU = {
    meta: '<svg viewBox="0 0 160 110"><ellipse cx="80" cy="100" rx="62" ry="6" class="i-s"/><circle cx="72" cy="54" r="40" class="i-t"/><circle cx="72" cy="54" r="28" fill="#fff"/><circle cx="72" cy="54" r="16" class="i-c"/><circle cx="72" cy="54" r="6" fill="#fff"/><path d="M72 54 128 18" class="i-l"/><path d="m120 14 13 1-3 12" class="i-l"/><path d="M118 24 128 18" class="i-l"/><rect x="112" y="58" width="34" height="40" rx="5" fill="#fff" class="i-b"/><path d="M118 70h20M118 79h14M118 88h17" class="i-l2"/><circle cx="24" cy="24" r="4" class="i-c"/><circle cx="140" cy="48" r="3" class="i-a"/></svg>',
    calendario: '<svg viewBox="0 0 160 110"><ellipse cx="80" cy="102" rx="60" ry="6" class="i-s"/><rect x="26" y="20" width="88" height="78" rx="9" fill="#fff" class="i-b"/><rect x="26" y="20" width="88" height="20" rx="9" class="i-c"/><path d="M46 12v16M94 12v16" class="i-l"/><g class="i-t"><rect x="38" y="50" width="12" height="10" rx="2"/><rect x="56" y="50" width="12" height="10" rx="2"/><rect x="74" y="50" width="12" height="10" rx="2"/><rect x="38" y="66" width="12" height="10" rx="2"/><rect x="74" y="66" width="12" height="10" rx="2"/><rect x="92" y="66" width="12" height="10" rx="2"/><rect x="38" y="82" width="12" height="10" rx="2"/><rect x="56" y="82" width="12" height="10" rx="2"/></g><rect x="56" y="66" width="12" height="10" rx="2" class="i-a"/><rect x="104" y="52" width="40" height="46" rx="6" fill="#fff" class="i-b"/><path d="M112 88V76M121 88V66M130 88V72M139 88V60" class="i-l"/></svg>',
    mapa: '<svg viewBox="0 0 160 110"><ellipse cx="80" cy="102" rx="64" ry="6" class="i-s"/><path d="M18 32l38-12 44 12 42-12v66l-42 12-44-12-38 12z" fill="#fff" class="i-b"/><path d="M56 20v66M100 32v66" class="i-l2"/><path d="M18 32l38-12v66l-38 12z" class="i-t"/><path d="M100 32l42-12v66l-42 12z" class="i-t"/><path d="M78 74c-12-14-18-22-18-31a18 18 0 0 1 36 0c0 9-6 17-18 31z" class="i-c"/><circle cx="78" cy="43" r="7" fill="#fff"/><circle cx="122" cy="58" r="5" class="i-a"/><circle cx="36" cy="66" r="4" class="i-a"/></svg>',
    entes: '<svg viewBox="0 0 160 110"><ellipse cx="80" cy="102" rx="62" ry="6" class="i-s"/><path d="M30 42 80 16l50 26z" class="i-c"/><rect x="34" y="42" width="92" height="8" class="i-t"/><g fill="#fff" class="i-b"><rect x="40" y="52" width="10" height="34"/><rect x="62" y="52" width="10" height="34"/><rect x="88" y="52" width="10" height="34"/><rect x="110" y="52" width="10" height="34"/></g><rect x="30" y="86" width="100" height="10" rx="2" class="i-t"/><rect x="112" y="8" width="36" height="26" rx="4" fill="#fff" class="i-b"/><path d="m113 10 17 13 17-13" class="i-l"/><circle cx="148" cy="10" r="6" class="i-a"/></svg>',
    lupa: '<svg viewBox="0 0 160 110"><ellipse cx="80" cy="102" rx="60" ry="6" class="i-s"/><rect x="30" y="12" width="70" height="86" rx="7" fill="#fff" class="i-b"/><path d="M42 30h44M42 42h34M42 54h40M42 66h26" class="i-l2"/><rect x="42" y="76" width="22" height="10" rx="3" class="i-t"/><circle cx="102" cy="58" r="24" fill="#fff" class="i-c2"/><circle cx="102" cy="58" r="16" class="i-t"/><path d="m120 76 20 20" class="i-l" stroke-width="8"/><path d="m94 58 6 6 11-12" class="i-l"/><circle cx="132" cy="22" r="4" class="i-a"/></svg>',
    equipo: '<svg viewBox="0 0 160 110"><ellipse cx="80" cy="102" rx="64" ry="6" class="i-s"/><circle cx="80" cy="38" r="15" class="i-c"/><path d="M52 96c2-22 13-34 28-34s26 12 28 34z" class="i-c"/><circle cx="38" cy="50" r="11" class="i-t"/><path d="M16 96c1-17 9-27 22-27 8 0 14 4 18 10" class="i-t"/><circle cx="122" cy="50" r="11" class="i-t"/><path d="M144 96c-1-17-9-27-22-27-8 0-14 4-18 10" class="i-t"/><circle cx="80" cy="38" r="5" fill="#fff"/><path d="m118 18 4 8 9 1-6 6 1 9-8-4-8 4 1-9-6-6 9-1z" class="i-a"/></svg>',
    lista: '<svg viewBox="0 0 160 110"><ellipse cx="80" cy="102" rx="60" ry="6" class="i-s"/><rect x="36" y="14" width="76" height="86" rx="8" fill="#fff" class="i-b"/><rect x="58" y="8" width="32" height="14" rx="4" class="i-c"/><g class="i-l"><path d="m48 40 5 5 9-10M48 62l5 5 9-10"/></g><rect x="47" y="78" width="14" height="12" rx="3" class="i-b2"/><path d="M70 41h30M70 63h26M70 85h22" class="i-l2"/><circle cx="124" cy="70" r="22" class="i-t"/><path d="M124 58v13l8 5" class="i-l"/><circle cx="26" cy="30" r="4" class="i-a"/></svg>',
    camino: '<svg viewBox="0 0 160 110"><ellipse cx="80" cy="102" rx="66" ry="6" class="i-s"/><path d="M16 92h30V72h30V52h30V32h36" fill="none" class="i-l" stroke-width="5"/><rect x="16" y="92" width="30" height="6" class="i-t"/><rect x="46" y="72" width="30" height="26" class="i-t"/><rect x="76" y="52" width="30" height="46" class="i-t"/><rect x="106" y="32" width="36" height="66" class="i-t"/><path d="M128 32V8" class="i-l"/><path d="M128 8h20l-5 6 5 6h-20" class="i-a"/><circle cx="30" cy="80" r="7" class="i-c"/><path d="M30 87v6" class="i-l"/></svg>',
    responsable: '<svg viewBox="0 0 160 110"><ellipse cx="80" cy="102" rx="62" ry="6" class="i-s"/><rect x="22" y="30" width="56" height="64" rx="6" fill="#fff" class="i-b"/><path d="M32 46h36M32 58h28M32 70h32M32 82h20" class="i-l2"/><circle cx="110" cy="40" r="15" class="i-c"/><path d="M82 96c2-21 13-32 28-32s26 11 28 32z" class="i-c"/><circle cx="110" cy="40" r="5" fill="#fff"/><path d="m70 22 14-14" class="i-l"/><circle cx="66" cy="26" r="6" class="i-a"/><path d="M136 22h16M144 14v16" class="i-l"/></svg>'
  };
  function ilustracion(k) { return ILU[k] ? '<div class="ilu" aria-hidden="true">' + ILU[k] + "</div>" : ""; }

  /* ========================= TABLA ========================= */
  /* cols: [{k, t, n(numero), f(fn formato html), w}] */
  function tabla(cfg) {
    var estado = { c: cfg.orden || cfg.cols[0].k, asc: !!cfg.asc, busca: "" };
    function pintar(rows) {
      var b = norm(estado.busca);
      if (b) { var pal = b.split(" ").filter(Boolean); rows = rows.filter(function (d) { var tx = cfg.buscar(d); return tx.indexOf(b) >= 0 || pal.every(function (p) { return tx.indexOf(p) >= 0; }); }); }
      rows = rows.slice().sort(function (a, c) {
        var x = a[estado.c], y = c[estado.c], r;
        var vx = x === null || x === undefined || x === "", vy = y === null || y === undefined || y === "";
        if (vx || vy) return vx === vy ? 0 : (vx ? 1 : -1);   /* lo vacío siempre al final */
        if (x instanceof Date || y instanceof Date) r = (x ? +x : 0) - (y ? +y : 0);
        else if (typeof x === "number" || typeof y === "number") r = (x || 0) - (y || 0);
        else r = String(x || "").localeCompare(String(y || ""), "es");
        return estado.asc ? r : -r;
      });
      var ver = rows.slice(0, 400);
      $(cfg.th).innerHTML = "<tr>" + cfg.cols.map(function (c) {
        return '<th data-k="' + c.k + '" class="' + (c.n ? "num" : "") + '">' + c.t +
          (estado.c === c.k ? '<span class="fl">' + (estado.asc ? "▲" : "▼") + "</span>" : "") + "</th>";
      }).join("") + "</tr>";
      $(cfg.tb).innerHTML = ver.map(function (d) {
        return "<tr>" + cfg.cols.map(function (c) {
          var v = d[c.k];
          if (c.f) return '<td class="' + (c.n ? "num" : "") + (c.w ? " ancho" : "") + '">' + c.f(v, d) + "</td>";
          if (v instanceof Date) return "<td>" + fechaTxt(v) + "</td>";
          if (c.n) return '<td class="num">' + (v === "" || v == null ? "—" : mil(num(v))) + "</td>";
          return '<td class="' + (c.w ? "ancho" : "") + '"' + (c.w ? ' title="' + esc(v) + '"' : "") + ">" + esc(v || "—") + "</td>";
        }).join("") + "</tr>";
      }).join("");
      $(cfg.pie).textContent = "Mostrando " + mil(ver.length) + " de " + mil(rows.length) + " registros" +
        (rows.length > 400 ? " · acote con el buscador o los filtros" : "");
    }
    var ultimo = [];
    $(cfg.th).addEventListener("click", function (e) {
      var th = e.target.closest("th"); if (!th) return;
      var k = th.getAttribute("data-k");
      if (estado.c === k) estado.asc = !estado.asc; else { estado.c = k; estado.asc = false; }
      pintar(ultimo);
    });
    $(cfg.buscador).addEventListener("input", function (e) { estado.busca = e.target.value; pintar(ultimo); });
    return function (rows) { ultimo = rows; pintar(rows); };
  }

  /* ========================= PÁGINA ========================= */
  /*
    cfg = {
      clave, nombre, prototipo (opcional),
      hojas: [{id, etiqueta, nombres:[], columnas:[], requerida}],
      nombresPestanas:[], tonos:[{c,t}],
      mapear: function(tablas) -> datos   (tablas = {id: filas})
      filtros: [{campo, todos, orden(a,b), bonito(v)}],
      defecto: function(datos) -> {campo: valor},
      pintar: {1: fn(f, ctx), ...},
      ppt: {1: fn(f, ctx) -> [diapositivas], ...}   (opcional)
      vistas: [{k, t, d, tabs:[1,2]}]   (opcional) grupos de pestañas; una pestaña puede estar en varias
      alVista: function(k, ctx)          (opcional) al cambiar de vista
      deVista: function(fila, vista)     (opcional) cuando cada vista trabaja con filas distintas
      filtros[].vistas: ["k", ...]       (opcional) vistas en las que aparece y se aplica ese filtro
      alcance: function(f, total, hayFiltro, F) -> texto,
      exportar: {cols:[{k,t}], archivo}
    }
  */
  function montar(cfg) {
    var DATOS = [], TABLAS = {}, META = null, TAB = 1, FILTRO = {};
    var PARAMS = new URLSearchParams(location.search);
    var ctx = {
      datos: function () { return DATOS; }, tablas: function () { return TABLAS; }, filtro: FILTRO,
      ponerFiltro: function (campo, v) {
        FILTRO[campo] = FILTRO[campo] === v ? "" : v;
        opciones();
        render();
      },
      render: function () { render(); },
      meta: function () { return META; },
      cfg: cfg
    };

    /* ¿la fila cumple el filtro x? Los de selección múltiple guardan los valores unidos con "|" */
    function activo(x) { return !x.vistas || !VISTA || x.vistas.indexOf(VISTA.k) >= 0; }
    function enVista(d) { return !cfg.deVista || !VISTA || cfg.deVista(d, VISTA.k); }
    function coincide(d, x) {
      var v = FILTRO[x.campo]; if (!v || !activo(x)) return true;
      if (x.multiple) return v.split("|").indexOf(String(d[x.campo])) >= 0;
      return String(d[x.campo]) === v;
    }
    /* excluir: filtros que no se aplican (por ejemplo el mes, para ver la tendencia) */
    function base(excluir) {
      excluir = excluir || [];
      return DATOS.filter(function (d) {
        if (!enVista(d)) return false;
        for (var i = 0; i < cfg.filtros.length; i++) {
          if (excluir.indexOf(cfg.filtros[i].campo) >= 0) continue;
          if (!coincide(d, cfg.filtros[i])) return false;
        }
        return true;
      });
    }
    /* valores de la lista de un filtro. Los marcados "cascada" solo ofrecen lo que
       existe con lo ya elegido en los demás de su grupo (regional → zonal → departamento → municipio) */
    function listaOpc(x) {
      var s = {};
      DATOS.forEach(function (d) {
        if (!enVista(d)) return;
        if (x.cascada) for (var i = 0; i < cfg.filtros.length; i++) {
          var y = cfg.filtros[i]; if (y !== x && y.cascada && !coincide(d, y)) return;
        }
        var v = d[x.campo]; if (v !== "" && v != null) s[v] = 1;
      });
      return Object.keys(s).sort(x.orden || function (a, b) { return a.localeCompare(b, "es"); });
    }
    function hayFiltro() { return cfg.filtros.some(function (x) { return activo(x) && FILTRO[x.campo]; }); }
    ctx.base = base;
    /* texto de los filtros elegidos, para el PDF y las presentaciones */
    ctx.filtrosTexto = function () {
      var p = cfg.filtros.filter(function (x) { return activo(x) && FILTRO[x.campo]; }).map(function (x) {
        var et = ($("f-" + x.campo) && $("f-" + x.campo).closest(".tb-f")) ? $("f-" + x.campo).closest(".tb-f").querySelector("label").textContent : x.campo;
        var vs = x.multiple ? FILTRO[x.campo].split("|") : [FILTRO[x.campo]];
        return et + ": " + vs.map(function (v) { return x.bonito ? x.bonito(v) : v; }).join(", ");
      });
      return p.length ? p.join(" · ") : "Sin filtros: toda la información";
    };

    /* ---------- vistas: grupos de pestañas ---------- */
    var VISTA = null, ULTIMA = {};
    if (cfg.vistas) {
      VISTA = cfg.vistas.filter(function (v) { return v.k === PARAMS.get("vista"); })[0] || cfg.vistas[0];
      TAB = VISTA.tabs[0];
    }
    function irVista(k) {
      var v = cfg.vistas.filter(function (x) { return x.k === k; })[0]; if (!v) return;
      var previa = VISTA.k; VISTA = v;
      if (cfg.deVista) opciones();
      irA(ULTIMA[k] || v.tabs[0]);
      if (cfg.alVista && previa !== k) cfg.alVista(k, ctx);
      try { var u = new URL(location.href); u.searchParams.set("vista", k); history.replaceState(null, "", u); } catch (e) {}
    }
    function pintarVista() {
      if (!VISTA) return;
      Array.prototype.forEach.call(document.querySelectorAll(".vista"), function (b) { var si = b.getAttribute("data-v") === VISTA.k; b.classList.toggle("on", si); b.setAttribute("aria-selected", si); });
      Array.prototype.forEach.call(document.querySelectorAll(".tb-tab"), function (b) {
        var i = VISTA.tabs.indexOf(+b.getAttribute("data-t")); b.classList.toggle("oculto", i < 0); b.style.order = i;
      });
      cfg.filtros.forEach(function (x) { if (x.vistas && $("f-" + x.campo)) $("f-" + x.campo).closest(".tb-f").classList.toggle("oculto", !activo(x)); });
      $("btn-pdf-vista").textContent = "PDF de esta pestaña"; $("btn-pdf-todo").textContent = "PDF de la " + VISTA.t.toLowerCase();
      $("btn-ppt-vista").textContent = "PPTX de esta pestaña"; $("btn-ppt-todo").textContent = "PPTX de la " + VISTA.t.toLowerCase();
    }
    ctx.vista = function () { return VISTA ? VISTA.k : ""; };
    ctx.irVista = irVista;

    function render() {
      var f = base();
      $("alcance").textContent = cfg.alcance(f, cfg.deVista ? DATOS.filter(enVista).length : DATOS.length, hayFiltro(), FILTRO, VISTA && VISTA.k);
      try { cfg.pintar[TAB](f, ctx); }
      catch (e) { if (window.console) console.error(e); }
    }

    function irA(n) {
      TAB = n;
      if (VISTA) {
        if (VISTA.tabs.indexOf(n) < 0) { VISTA = cfg.vistas.filter(function (v) { return v.tabs.indexOf(n) >= 0; })[0] || VISTA; if (cfg.deVista) opciones(); }
        ULTIMA[VISTA.k] = n; pintarVista();
      }
      var tn = cfg.tonos[n - 1] || cfg.tonos[0];
      document.documentElement.style.setProperty("--tabc", tn.c);
      document.documentElement.style.setProperty("--tabt", tn.t);
      Array.prototype.forEach.call(document.querySelectorAll(".tb-tab"), function (b) {
        b.classList.toggle("on", +b.getAttribute("data-t") === n);
      });
      Array.prototype.forEach.call(document.querySelectorAll(".hoja"), function (s) {
        s.classList.toggle("oculto", +s.getAttribute("data-t") !== n);
      });
      render();
    }
    ctx.irA = irA;
    ctx.tab = function () { return TAB; };

    function pintarOpciones(x) {
      var el = $("f-" + x.campo); if (!el) return;
      var lista = listaOpc(x), cur = FILTRO[x.campo] || "";
      function txt(v) { return x.bonito ? x.bonito(v) : v; }
      if (x.multiple) {
        var sel = cur ? cur.split("|") : [];
        if (!el.querySelector("summary")) el.innerHTML = "<summary></summary><div class=\"mf-l\"></div>";
        var firma = lista.join("\u0001");
        if (el.__firma !== firma) {            /* la lista cambió: se arma de nuevo */
          el.__firma = firma;
          el.querySelector(".mf-l").innerHTML = lista.map(function (v) {
            return '<label class="mf-o"><input type="checkbox" value="' + esc(v) + '"><span>' + esc(txt(v)) + "</span></label>";
          }).join("");
        }
        Array.prototype.forEach.call(el.querySelectorAll("input"), function (i) { i.checked = sel.indexOf(i.value) >= 0; });
        el.querySelector("summary").textContent = sel.length ? (x.resumen ? x.resumen(sel) : sel.map(txt).join(", ")) : x.todos;
        el.classList.toggle("con-sel", sel.length > 0);
        return;
      }
      el.innerHTML = '<option value="">' + esc(x.todos) + "</option>" + lista.map(function (v) {
        return '<option value="' + esc(v) + '">' + esc(txt(v)) + "</option>";
      }).join("");
      el.value = cur;
    }
    function opciones() {
      /* si lo elegido ya no existe con los otros filtros, se suelta (hasta que todo quede coherente) */
      for (var pasada = 0; pasada < 4; pasada++) {
        var cambio = false;
        cfg.filtros.forEach(function (x) {
          var cur = FILTRO[x.campo] || ""; if (!cur || !activo(x)) return;
          var lista = listaOpc(x);
          if (x.multiple) {
            var ok = cur.split("|").filter(function (v) { return lista.indexOf(v) >= 0; }).join("|");
            if (ok !== cur) { FILTRO[x.campo] = ok; cambio = true; }
          } else if (lista.indexOf(cur) < 0) { FILTRO[x.campo] = ""; cambio = true; }
        });
        if (!cambio) break;
      }
      cfg.filtros.filter(activo).forEach(pintarOpciones);
    }

    var primeraVez = true;
    function arrancar(tablas, meta) {
      TABLAS = tablas;
      DATOS = cfg.mapear(tablas);
      META = meta;
      pantalla("cuerpo");
      $("btn-actualizar").classList.remove("oculto");
      $("corte").innerHTML = "Datos al <b>" + esc(meta.fecha) + "</b>";
      $("origen").textContent = (meta.origen === "base" ? "" : meta.origen === "propio" ? "Archivo solo de este tablero: " : "Archivo completo: ") + meta.nombre.replace(/\.xlsx$/i, "");
      $("hoja-actual").textContent = meta.hojas.join(" · ");
      var d = cfg.defecto ? cfg.defecto(DATOS) : {};
      cfg.filtros.forEach(function (x) { if (FILTRO[x.campo] === undefined) FILTRO[x.campo] = d[x.campo] || ""; });
      /* filtros que llegan en el enlace (?regional=...&mes=...) */
      if (primeraVez) cfg.filtros.forEach(function (x) { if (PARAMS.has(x.campo)) FILTRO[x.campo] = PARAMS.get(x.campo); });
      opciones();
      irA(TAB);
      if (primeraVez && PARAMS.get("descargar")) {
        var q = PARAMS.get("descargar");
        setTimeout(function () { presentacion(q === "tablero" ? (VISTA ? "completo" : true) : false); }, 400);
      }
      primeraVez = false;
    }

    function pantalla(cual) {
      ["vacio", "elegir-hoja", "cuerpo"].forEach(function (id) { $(id).classList.toggle("oculto", id !== cual); });
    }

    /* ---------- elección de hojas ---------- */
    function pedirHojas(p) {
      pantalla("elegir-hoja");
      $("eh-t").textContent = p.motivo === "no-encontrada" ? "No encontramos la hoja de este tablero" : "¿Qué hoja usar?";
      $("eh-d").textContent = p.archivo;
      $("eh-campos").innerHTML = p.necesita.map(function (n) {
        return '<label class="eh-f"><span>' + esc(n.etiqueta) + (n.requerida ? "" : " <em>(opcional)</em>") + "</span>" +
          '<select data-id="' + esc(n.id) + '"><option value="">' + (n.requerida ? "Elija una hoja" : "No usar") + "</option>" +
          p.hojas.map(function (h) {
            return '<option value="' + esc(h.nombre) + '"' + (h.protegida ? " disabled" : "") + (h.nombre === n.sugerida ? " selected" : "") + ">" +
              esc(h.nombre) + (h.protegida ? " · protegida" : "") + "</option>";
          }).join("") + "</select></label>";
      }).join("");
      $("eh-error").textContent = "";
    }
    function confirmarHojas() {
      var sel = {};
      Array.prototype.forEach.call($("eh-campos").querySelectorAll("select"), function (s) { if (s.value) sel[s.getAttribute("data-id")] = s.value; });
      $("eh-error").textContent = "Leyendo…";
      window.DatosDEP.confirmarHojas(sel).then(function () { $("eh-error").textContent = ""; },
        function (e) { $("eh-error").textContent = e.message; });
    }

    /* ---------- exportar ---------- */
    function exportar() {
      var ex = cfg.exportar.cols ? cfg.exportar : cfg.exportar[VISTA.k], f = base(), cols = ex.cols;
      if (ex.filtrar) f = f.filter(ex.filtrar);
      var csv = [cols.map(function (c) { return c.t; }).join(";")].concat(f.map(function (d) {
        return cols.map(function (c) {
          var v = d[c.k]; if (v instanceof Date) v = v.toLocaleDateString("es-CO");
          return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
        }).join(";");
      })).join("\r\n");
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
      a.download = ex.archivo; a.click();
    }

    function imprimir(todo) {
      $("pr-cab").innerHTML = "<b>" + esc(cfg.nombre) + "</b>" +
        "<span>" + (todo ? (VISTA && todo !== "completo" ? esc(VISTA.t) : "Todas las pestañas") : esc(cfg.nombresPestanas[TAB - 1])) + "</span>" +
        "<span>" + esc($("alcance").textContent || "") + "</span>" +
        "<span>" + (META ? "Datos al " + esc(META.fecha) : "") + "</span>";
      document.body.classList.add(todo ? "pr-todo" : "pr-vista");
      if (todo) {
        var t0 = TAB, v0 = VISTA, ya = {};
        (todo === "completo" && VISTA ? cfg.vistas : [VISTA]).forEach(function (v) {
          VISTA = v;
          Array.prototype.forEach.call(document.querySelectorAll(".hoja"), function (s) {
            var n = +s.getAttribute("data-t");
            if (ya[n] || (VISTA && VISTA.tabs.indexOf(n) < 0)) return;
            ya[n] = 1; s.classList.remove("oculto"); TAB = n;
            try { cfg.pintar[n](base(), ctx); } catch (e) {}
          });
        });
        TAB = t0; VISTA = v0;
      }
      setTimeout(function () { window.print(); }, 60);
    }
    window.addEventListener("afterprint", function () {
      document.body.classList.remove("pr-todo", "pr-vista");
      if (DATOS.length) irA(TAB);
    });

    /* ---------- presentaciones ---------- */
    function cargarScript(src) {
      return new Promise(function (ok, no) {
        var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { no(new Error("No se pudo cargar " + src)); };
        document.head.appendChild(s);
      });
    }
    async function listoPpt() {
      if (!window.PptxGenJS) await cargarScript("pptxgen.bundle.js?v=1");
      if (!window.PptDEP) await cargarScript("tablero-ppt.js?v=4");
    }
    /* el nombre que se ve en la pestaña del tablero (sin la palabra "Tablero") */
    function nombreCorto() {
      var l = (window.TABLEROS || []).filter(function (t) { return t.clave === cfg.clave; })[0];
      return l ? l.corto : cfg.nombre.replace(/^Tablero de\s+/i, "").replace(/^./, function (x) { return x.toUpperCase(); });
    }
    async function presentacion(todo) {
      if (!DATOS.length) return aviso("Primero cargue los datos.", true);
      if (!cfg.ppt) return aviso("Este tablero todavía no tiene presentación.", true);
      aviso("Armando la presentación…");
      try {
        await listoPpt();
        var t0 = TAB, v0 = VISTA, todos = todo === "completo" && VISTA, secciones = [], ya = {};
        try { (todos ? cfg.vistas : [VISTA]).forEach(function (v) {
        VISTA = v;
        var tabs = todo ? (VISTA ? VISTA.tabs : cfg.nombresPestanas.map(function (x, i) { return i + 1; })) : [t0];
        secciones = secciones.concat(tabs.filter(function (n) { return cfg.ppt[n] && !ya[n]; }).map(function (n) {
          ya[n] = 1; TAB = n;
          var p = cfg.pestanasPpt ? cfg.pestanasPpt[n - 1] : null;
          return { n: n, nombre: cfg.nombresPestanas[n - 1], titulo: p ? p.titulo : cfg.nombresPestanas[n - 1], sub: p ? p.sub : "",
                   diapositivas: cfg.ppt[n](base(), ctx) };
        }));
        }); } finally { TAB = t0; VISTA = v0; }
        await window.PptDEP.tablero({
          tablero: nombreCorto(), filtros: ctx.filtrosTexto(), corte: META ? META.fecha : "",
          alcance: $("alcance").textContent, secciones: secciones, todo: todo,
          archivo: cfg.clave + (VISTA && !todos ? "-" + VISTA.k : "") + (todo ? "-completo" : "-" + TAB)
        });
        aviso("");
      } catch (e) { if (window.console) console.error(e); aviso("No se pudo armar la presentación. " + (e && e.message ? e.message : ""), true); }
    }
    ctx.listoPpt = listoPpt;

    function aviso(txt, malo) { var e = $("estado"); e.textContent = txt || ""; e.classList.toggle("malo", !!malo); }

    function vacioSinDatos() {
      DATOS = []; META = null; pantalla("vacio");
      $("btn-actualizar").classList.add("oculto"); $("hoja-actual").textContent = ""; $("corte").textContent = ""; $("origen").textContent = "";
      $("vacio-t").textContent = "Conecte el archivo de datos";
      $("btn-actualizar-vacio").classList.add("oculto");
    }

    document.addEventListener("DOMContentLoaded", async function () {
      Array.prototype.forEach.call(document.querySelectorAll(".ilu-slot"), function (el) {
        el.outerHTML = ilustracion(el.getAttribute("data-ilu"));
      });
      if (cfg.prototipo) {
        var h1 = document.querySelector(".tb-top h1");
        if (h1) h1.insertAdjacentHTML("afterend", '<span class="sello-proto">Prototipo · en construcción</span>');
      }
      if (cfg.vistas) {
        var cv = document.createElement("div"); cv.className = "vistas"; cv.setAttribute("role", "tablist");
        cv.innerHTML = cfg.vistas.map(function (v) { return '<button class="vista" role="tab" data-v="' + v.k + '">' + (ICO[v.ico] ? "<i>" + ICO[v.ico] + "</i>" : "") + "<span>" + esc(v.t) + "<small>" + esc(v.d) + "</small></span></button>"; }).join("");
        var tt = document.querySelector(".tb-tabs"); tt.parentNode.insertBefore(cv, tt);
        cv.addEventListener("click", function (e) { var b = e.target.closest(".vista"); if (b) irVista(b.getAttribute("data-v")); });
      }
      Array.prototype.forEach.call(document.querySelectorAll(".tb-tab"), function (b) {
        b.addEventListener("click", function () { irA(+b.getAttribute("data-t")); });
      });
      cfg.filtros.forEach(function (x) {
        var s = $("f-" + x.campo);
        if (s) s.addEventListener("change", function (e) {
          if (x.multiple) FILTRO[x.campo] = Array.prototype.map.call(s.querySelectorAll("input:checked"), function (i) { return i.value; }).join("|");
          else FILTRO[x.campo] = e.target.value;
          opciones(); render();
        });
      });
      $("f-limpiar").addEventListener("click", function () {
        cfg.filtros.filter(activo).forEach(function (x) { FILTRO[x.campo] = ""; });
        opciones(); render();
      });

      var menu = document.querySelector(".menu");
      document.addEventListener("click", function (e) {
        if (menu.open && !menu.contains(e.target)) menu.open = false;
        Array.prototype.forEach.call(document.querySelectorAll("details.mf[open]"), function (d) { if (!d.contains(e.target)) d.open = false; });
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") { menu.open = false; $("ayuda").close && $("ayuda").open && $("ayuda").close(); } });
      Array.prototype.forEach.call(menu.querySelectorAll("button"), function (b) { b.addEventListener("click", function () { menu.open = false; }); });
      $("btn-exportar").addEventListener("click", exportar);
      /* con varias vistas también se puede bajar el tablero entero */
      if (cfg.vistas) [["pdf", "PDF", imprimir], ["ppt", "PPTX", presentacion]].forEach(function (x) {
        var b = document.createElement("button"); b.id = "btn-" + x[0] + "-completo"; b.textContent = x[1] + " del tablero completo";
        b.addEventListener("click", function () { x[2]("completo"); }); $("btn-" + x[0] + "-todo").insertAdjacentElement("afterend", b);
      });
      $("btn-pdf-vista").addEventListener("click", function () { imprimir(false); });
      $("btn-pdf-todo").addEventListener("click", function () { imprimir(true); });
      $("btn-ppt-vista").addEventListener("click", function () { presentacion(false); });
      $("btn-ppt-todo").addEventListener("click", function () { presentacion(true); });
      $("btn-ayuda").addEventListener("click", function () { $("ayuda").showModal(); });
      $("ayuda-cerrar").addEventListener("click", function () { $("ayuda").close(); });

      async function cargar(fn) {
        aviso("Leyendo el archivo…");
        try { await fn(); aviso(""); }
        catch (e) {
          var m = e && e.message || "";
          if (e && (e.name === "AbortError" || /abort|cancelado/i.test(m))) { aviso(""); return; }
          var msj = m === "permiso-denegado" ? "Hay que permitir la lectura del archivo para poder actualizarlo." : m;
          if (!DATOS.length && $("elegir-hoja").classList.contains("oculto")) { $("vacio-e").textContent = msj; aviso(""); }
          else if (!$("elegir-hoja").classList.contains("oculto")) { $("eh-error").textContent = msj; aviso(""); }
          else aviso(msj, true);
        }
      }
      var completo = function () { $("vacio-e").textContent = ""; return cargar(function () { return window.DatosDEP.cargarCompleto(); }); };
      var propio = function () { $("vacio-e").textContent = ""; return cargar(function () { return window.DatosDEP.cargarPropio(); }); };
      var actualizar = function () { return cargar(function () { return window.DatosDEP.actualizar(); }); };
      $("btn-completo").addEventListener("click", completo);
      $("btn-propio").addEventListener("click", propio);
      $("btn-actualizar-vacio").addEventListener("click", actualizar);
      $("btn-actualizar").addEventListener("click", actualizar);
      $("btn-m-completo").addEventListener("click", completo);
      $("btn-m-propio").addEventListener("click", propio);
      $("eh-cargar").addEventListener("click", confirmarHojas);
      $("eh-cancelar").addEventListener("click", function () { if (DATOS.length) pantalla("cuerpo"); else pantalla("vacio"); });
      $("btn-desconectar").addEventListener("click", async function () {
        if (!confirm("Se va a desconectar el archivo de datos y el tablero quedará vacío hasta que enlace otro. ¿Continuar?")) return;
        await window.DatosDEP.desconectar();
        vacioSinDatos(); aviso("");
        if (cfg.base) arrancar(cfg.base.tablas, cfg.base.meta);
      });

      var r = await window.DatosDEP.iniciar({
        clave: cfg.clave, hojas: cfg.hojas,
        alCargar: function (tablas, meta) {
          try {
            /* un archivo más viejo que los datos incluidos no los pisa */
            if (cfg.base && !cfg.base.vigente(tablas)) {
              arrancar(cfg.base.tablas, cfg.base.meta);
              setTimeout(function () { aviso("El archivo cargado está menos al día que los datos del tablero. Se muestran los del " + cfg.base.meta.fecha + ".", true); }, 50);
              return;
            }
            arrancar(tablas, meta);
          }
          catch (e) { if (window.console) console.error(e); aviso("No se pudo armar el tablero. " + (e && e.message ? e.message : ""), true); }
        },
        alPedirHojas: pedirHojas
      });
      if (r && r.estado === "enlazado") {
        $("vacio-t").textContent = "Archivo conectado";
        $("btn-actualizar-vacio").classList.remove("oculto");
        if (r.error) $("vacio-e").textContent = r.error;
      }
      /* sin archivo (o sin permiso todavía): se muestran los datos incluidos */
      if (cfg.base && !DATOS.length) arrancar(cfg.base.tablas, cfg.base.meta);
    });

    return ctx;
  }

  return {
    $: $, norm: norm, num: num, mil: mil, esc: esc, pct: pct, pctTxt: pctTxt, titulo: titulo, limpio: limpio, sinMarca: sinMarca,
    MESES: MESES, MESES_L: MESES_L, fecha: fecha, fechaTxt: fechaTxt, hoy: hoy, dias: dias, depMapa: depMapa, depBonito: depBonito,
    PALETA: PALETA, SEM: SEM, semaforo: semaforo, ICO: ICO,
    kpis: kpis, mapa: mapa, barras: barras, agrupar: agrupar, dona: dona, medidor: medidor, puntos: puntos,
    apiladas: apiladas, columnas: columnas, combinada: combinada, cronograma: cronograma, semaforos: semaforos, camino: camino, anillo: anillo, caras: caras,
    ilustracion: ilustracion, tabla: tabla, tips: tips, montar: montar
  };
})();
