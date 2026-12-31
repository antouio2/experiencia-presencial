/* ============================================================
   TABLERO DE PORTAFOLIO DEL CANAL PRESENCIAL
   Dirección de Experiencia Presencial · Nueva EPS

   Seis pestañas, pensadas para que las entienda alguien que
   no conoce el proceso. Los datos salen del Excel centralizado
   y se leen en el propio navegador.

   PARA MANTENER: el bloque CONFIG es lo único que suele
   cambiar. Si en el Excel renombran una columna, se agrega el
   nombre nuevo a la lista de esa fila. Mayúsculas, tildes y
   espacios de más no importan.
   ============================================================ */
(function () {
  "use strict";

  /* ========================= CONFIG ========================= */
  /* hoja que usa el tablero: cómo suele llamarse y con qué columnas se reconoce */
  var HOJAS = [
    { id: "portafolio", etiqueta: "Portafolio del canal presencial", requerida: true,
      nombres: ["Tabla Portafolio", "Base Portafolio Actual"],
      columnas: ["TOTAL POBLACION ACTIVA", "PRESENCIA CANAL", "REGIONAL_NEPS"] }
  ];

  var COLS = {
    muni:        ["MUNICIPIO", "MUNICIPIO POBLACION"],
    depto:       ["DEPARTAMENTO_NEPS", "DEPARTAMENTO POBLACION"],
    regional:    ["REGIONAL_NEPS"],
    zonal:       ["ZONAL_NEPS"],
    modelo:      ["ESTADO ACTUAL (OAA,PAF,PAA,CNP)", "ESTADO ACTUAL"],
    tipo:        ["TIPO"],
    presencia:   ["PRESENCIA CANAL"],
    resolutivo:  ["¿CANAL RESOLUTIVO?", "CANAL RESOLUTIVO"],
    acceso:      ["ACCESO A CANAL PRESENCIAL"],
    afiliados:   ["TOTAL POBLACION ACTIVA"],
    rc:          ["POBLACION RC"],
    rs:          ["POBLACION RS"],
    indigena:    ["TOTAL POBLACION INDIGENA ACTIVA"],
    poblacion:   ["POBLACION DANE_2025", "POBLACION DANE_2026", "POBLACION DANE_2027", "POBLACION DANE"],
    regimen:     ["REGIMEN"],
    direccion:   ["DIRECCION"],
    horario:     ["HORARIO"],
    estado:      ["ESTADO"],
    anio:        ["AÑO DE APERTURA"],
    analista:    ["ANALISTA_REFERENTE"],
    coordReg:    ["COORDINADOR (REGIONAL)"],
    coordZonal:  ["COORDINADOR (ZONAL - OFICINA)"],
    gteReg:      ["GERENTE REGIONAL"],
    clasTerr:    ["CLASIFICACION_TERRITORIAL"],
    mias:        ["CLASIFICACION_MIAS"]
  };

  /* roles que suman el equipo del punto */
  var ROLES = [
    { c: "ASESOR TRADICIONAL", l: "Asesores" },
    { c: "ASESOR DE SERVICIO AL CLIENTE SUPERNUMERARIO - COMUNITARIO", l: "Asesores comunitarios" },
    { c: "SUPERNUMERARIO TRADICIONAL", l: "Supernumerarios" },
    { c: "ANFITRION", l: "Anfitriones" },
    { c: "PROMOTOR", l: "Promotores" },
    { c: "ASESOR INDIGENA", l: "Asesores indígenas" }
  ];

  var COLOR = { "OAA":"#3B4C9E", "PAF":"#2E8B8B", "PAA":"#6B8E23", "PAA-R":"#C77D2E",
                "A-IT":"#8E5BA6", "POD":"#B04A6E", "CNP":"#B9C4D4" };
  var OTRO = "#7E8CA0";

  /* qué significa cada sigla, en palabras */
  var QUEES = {
    "OAA":"Oficina de atención al afiliado", "PAF":"Punto de atención funcional",
    "PAA":"Punto de atención al afiliado", "PAA-R":"Punto de atención al afiliado resolutivo",
    "A-IT":"Asesor itinerante", "POD":"Punto de operación descentralizado",
    "CNP":"Municipio sin punto propio"
  };

  /* nombre corto para las barras */
  var QUEBAR = {
    "OAA":"Oficina (OAA)", "PAF":"Punto funcional (PAF)", "PAA":"Punto de atención (PAA)",
    "PAA-R":"Punto resolutivo (PAA-R)", "A-IT":"Asesor itinerante", "POD":"Punto descentralizado (POD)",
    "CNP":"Sin punto propio"
  };

  /* el nombre del departamento en el Excel frente al del mapa */
  var ALIAS = {
    "BOGOTA":"SANTAFE DE BOGOTA D C", "BOGOTA D C":"SANTAFE DE BOGOTA D C",
    "DISTRITO CAPITAL":"SANTAFE DE BOGOTA D C", "CUNDINAMARCA BOGOTA":"SANTAFE DE BOGOTA D C",
    "SAN ANDRES":"ARCHIPIELAGO DE SAN ANDRES PROVIDENCIA Y SANTA CATALINA",
    "SAN ANDRES Y PROVIDENCIA":"ARCHIPIELAGO DE SAN ANDRES PROVIDENCIA Y SANTA CATALINA",
    "GUAJIRA":"LA GUAJIRA", "SUBREGION DE URABA":"ANTIOQUIA", "SUBREGION URABA":"ANTIOQUIA",
    "NORTE DE SANTANDERI":"NORTE DE SANTANDER", "ZONAL SANTANDER":"SANTANDER"
  };

  /* ========================= UTILES ========================= */
  var $ = function (id) { return document.getElementById(id); };
  function norm(s) {
    return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  }
  function num(v) { var n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : 0; }
  function mil(n) { return Math.round(n).toLocaleString("es-CO"); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
  function color(m) { return COLOR[String(m).toUpperCase().trim()] || OTRO; }
  function esSi(v) { return norm(v) === "SI"; }
  function pct(a, b) { return b > 0 ? Math.round(a / b * 100) : 0; }
  function titulo(s) {
    return String(s || "").toLowerCase().replace(/(^|[\s\-(/])([a-záéíóúñ])/g, function (m, a, b) { return a + b.toUpperCase(); })
      .replace(/\b(De|Del|Y|En|Por|Para)\b/g, function (m, p, i) { return i ? m.toLowerCase() : m; });
  }

  /* clasificación MIAS de cada municipio, de lo más urbano a lo más disperso */
  var MIAS_ORD = ["METROPOLITANO", "URBANO - ALTA RURALIDAD", "DISPERSOS"];
  var MIAS_TXT = { "METROPOLITANO": "Metropolitano", "URBANO - ALTA RURALIDAD": "Urbano y alta ruralidad", "DISPERSOS": "Disperso", "SIN CLASIFICAR": "Sin clasificar" };
  var MIAS_COL = { "METROPOLITANO": "#3B4C9E", "URBANO - ALTA RURALIDAD": "#2E8B8B", "DISPERSOS": "#C77D2E", "SIN CLASIFICAR": "#7E8CA0" };
  var FIJOS = ["OAA", "PAF", "PAA", "PAA-R", "POD"];

  /* ========================= ESTADO ========================= */
  var DATOS = [], META = null, TAB = 1, FILTRO = {}, BUSCA = "", ORDEN = { c: "afiliados", asc: false };
  var SIN_MAPA = [];

  /* =================== MAPEO DEL EXCEL =================== */
  function mapear(filas) {
    if (!filas.length) throw new Error("La hoja está vacía.");
    var idx = {};
    Object.keys(filas[0]).forEach(function (k) { idx[norm(k)] = k; });
    var mapa = {};
    Object.keys(COLS).forEach(function (campo) {
      for (var i = 0; i < COLS[campo].length; i++) {
        var k = idx[norm(COLS[campo][i])];
        if (k) { mapa[campo] = k; return; }
      }
    });
    var faltan = ["muni", "depto", "regional", "modelo", "afiliados"].filter(function (c) { return !mapa[c]; });
    if (faltan.length) throw new Error("A la hoja le faltan columnas: " + faltan.join(", ") + ".");
    var rolesK = ROLES.map(function (r) { return { k: idx[norm(r.c)], l: r.l }; }).filter(function (r) { return r.k; });

    var deps = window.MAPA_CO ? Object.keys(window.MAPA_CO.dep) : [];
    var depIdx = {}; deps.forEach(function (d) { depIdx[norm(d)] = d; });
    var noMapea = {};

    var out = filas.map(function (f) {
      var o = {};
      Object.keys(mapa).forEach(function (c) { o[c] = f[mapa[c]]; });
      ["afiliados", "rc", "rs", "indigena", "poblacion"].forEach(function (c) { o[c] = num(o[c]); });
      o.roles = {}; o.equipo = 0;
      rolesK.forEach(function (r) { var v = num(f[r.k]); o.roles[r.l] = v; o.equipo += v; });
      o.modelo = String(o.modelo || "").toUpperCase().trim() || "SIN DATO";
      o.regimen = String(o.regimen || "").trim();
      o.muni = titulo(o.muni);
      o.depto = String(o.depto || "").trim().toUpperCase();
      o.regional = titulo(o.regional) || "Sin regional";
      o.hay = esSi(o.presencia);
      o.resuelve = esSi(o.resolutivo);
      o.miasK = MIAS_ORD.filter(function (k) { return norm(k) === norm(o.mias); })[0] || "SIN CLASIFICAR";
      o.asIndig = (o.roles["Asesores indígenas"] || 0);
      var n = norm(o.depto);
      o.depMapa = depIdx[norm(ALIAS[n] || n)] || null;
      if (!o.depMapa && o.depto) noMapea[o.depto] = 1;
      return o;
    }).filter(function (o) { return o.muni; });

    SIN_MAPA = Object.keys(noMapea);
    return out;
  }

  /* ========================= FILTROS ========================= */
  function unicos(campo) {
    var s = {};
    DATOS.forEach(function (d) { var v = String(d[campo] || "").trim(); if (v) s[v] = 1; });
    return Object.keys(s).sort(function (a, b) { return a.localeCompare(b, "es"); });
  }
  function base() {
    return DATOS.filter(function (d) {
      if (FILTRO.regional && d.regional !== FILTRO.regional) return false;
      if (FILTRO.depto && d.depto !== FILTRO.depto) return false;
      if (FILTRO.modelo && d.modelo !== FILTRO.modelo) return false;
      if (FILTRO.regimen && String(d.regimen || "").trim() !== FILTRO.regimen) return false;
      return true;
    });
  }

  /* ========================= MAPA ========================= */
  var ESCALA = ["#E8EDF9", "#C3CEEE", "#94A5DE", "#5F75C4", "#3B4C9E", "#22306E"];

  function mapa(cont, valores, opt) {
    opt = opt || {};
    var M = window.MAPA_CO;
    if (!M) { cont.innerHTML = '<p class="sub">No se pudo cargar el contorno del país.</p>'; return; }
    var vals = Object.keys(valores).map(function (k) { return valores[k]; }).filter(function (v) { return v > 0; });
    var max = vals.length ? Math.max.apply(null, vals) : 0;
    var esc5 = opt.escala || ESCALA;

    function tono(v) {
      if (!v) return "#F4F6FA";
      if (opt.max100) return esc5[Math.min(esc5.length - 1, Math.floor(v / 100.0001 * esc5.length))];
      var r = max > 0 ? v / max : 0;
      return esc5[Math.min(esc5.length - 1, Math.floor(Math.pow(r, 0.55) * esc5.length))];
    }

    var nIsla = M.isla ? M.isla.n : null;
    var sel = opt.sel || null;      /* departamento elegido: se resalta, los demás siguen visibles para elegir otro */
    var paths = Object.keys(M.dep).filter(function (d) { return d !== nIsla; })
      .sort(function (a, b) { return (a === sel ? 1 : 0) - (b === sel ? 1 : 0); }).map(function (d) {
      var v = valores[d] || 0;
      return '<path class="dp" data-d="' + esc(d) + '" data-v="' + v + '" d="' + M.dep[d] + '" fill="' + tono(v) +
             (d === sel ? '" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" style="filter:drop-shadow(0 3px 5px rgba(15,26,77,.55))"/>'
                        : '" stroke="#fff" stroke-width="1.1"' + (sel ? ' opacity=".6"' : "") + "/>");
    }).join("");

    var vb = M.vb || [0, 0, M.w, M.h];

    cont.innerHTML = '<svg viewBox="' + vb.join(" ") + '" role="img" aria-label="Mapa de Colombia">' + paths + "</svg>";

    /* leyenda graduada */
    var ley = esc5.map(function (c, i) {
      var lo = opt.max100 ? Math.round(i / esc5.length * 100) : Math.round(Math.pow(i / esc5.length, 1 / 0.55) * max);
      return '<span><i style="background:' + c + '"></i>' + (opt.fmt ? opt.fmt(lo) : mil(lo)) + "+</span>";
    }).join("");
    var elLey = document.getElementById(cont.id + "-ley");
    if (elLey) elLey.innerHTML = '<span><i style="background:#F4F6FA;border:1px solid #d8e0ec"></i>sin dato</span>' + ley;

    var tip = $("tip");
    var svg = cont.querySelector("svg");
    svg.addEventListener("mousemove", function (e) {
      var t = e.target;
      if (t.classList && t.classList.contains("dp")) {
        var d = t.getAttribute("data-d"), v = +t.getAttribute("data-v");
        tip.innerHTML = "<b>" + esc(titulo(d)) + "</b>" + (opt.etiqueta ? opt.etiqueta(v, d) : mil(v));
        tip.classList.add("on");
        tip.style.left = Math.min(window.innerWidth - 265, e.clientX + 14) + "px";
        tip.style.top = (e.clientY + 14) + "px";
      } else tip.classList.remove("on");
    });
    svg.addEventListener("mouseleave", function () { tip.classList.remove("on"); });
    svg.addEventListener("click", function (e) {
      var t = e.target;
      if (t.classList && t.classList.contains("dp")) {
        var d = t.getAttribute("data-d");
        var real = null;
        DATOS.forEach(function (x) { if (x.depMapa === d) real = x.depto; });
        if (real && CTX) CTX.ponerFiltro("depto", real);
      }
    });
  }

  /* datos para pintar los mapas: todos los filtros menos el de departamento,
     así al elegir un departamento los demás siguen coloreados y se puede cambiar de elección */
  function paraMapa() { return CTX ? CTX.base(["depto"]) : DATOS; }
  function depSel() {
    if (!FILTRO.depto) return null;
    var r = null; DATOS.forEach(function (x) { if (x.depto === FILTRO.depto && x.depMapa) r = x.depMapa; });
    return r;
  }

  function porDepto(f, fn) {
    var m = {};
    f.forEach(function (d) { if (d.depMapa) m[d.depMapa] = (m[d.depMapa] || 0) + fn(d); });
    return m;
  }

  /* ========================= BARRAS ========================= */
  function barras(cont, datos, tono, fmt) {
    if (!datos.length) { cont.innerHTML = '<p class="sub">Sin datos para esta selección.</p>'; return; }
    var max = Math.max.apply(null, datos.map(function (d) { return d.v; })) || 1;
    cont.innerHTML = datos.map(function (d) {
      return '<div class="bar"><span class="et" title="' + esc(d.k) + '">' + esc(d.k) + '</span>' +
             '<span class="tr"><i class="fi" style="width:' + Math.max(1, d.v / max * 100) + '%;background:' +
             (tono === "modelo" ? color(d.kk || d.k) : tono) + '"></i></span>' +
             '<span class="vl">' + (fmt ? fmt(d.v) : mil(d.v)) + "</span></div>";
    }).join("");
  }
  function agrupar(f, campo, valor) {
    var m = {};
    f.forEach(function (d) {
      var k = String(d[campo] || "Sin dato").trim() || "Sin dato";
      m[k] = (m[k] || 0) + (valor ? valor(d) : 1);
    });
    return Object.keys(m).map(function (k) { return { k: k, v: m[k] }; })
      .filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; });
  }

  /* ===================== COLOR DE CADA PESTAÑA ===================== */
  var TONOTAB = [
    { c: "#3B4C9E", t: "#F1F3FC" }, { c: "#2E8B8B", t: "#EDF7F7" }, { c: "#6B8E23", t: "#F4F7EC" },
    { c: "#8E5BA6", t: "#F7F1FA" }, { c: "#C77D2E", t: "#FCF4EA" }, { c: "#2F6FA8", t: "#EFF5FB" },
    { c: "#B04A6E", t: "#FBF0F4" }, { c: "#2A9D8F", t: "#EAF6F4" }
  ];
  var PALETA = ["#3B4C9E", "#2E8B8B", "#6B8E23", "#C77D2E", "#8E5BA6", "#B04A6E", "#5F75C4", "#7E8CA0"];

  /* carita neutra para los analistas */
  var FIG = { cara: '<path d="M8 1.4a6.6 6.6 0 1 0 0 13.2A6.6 6.6 0 0 0 8 1.4Zm-2.4 5a.95.95 0 1 1 0 1.9.95.95 0 0 1 0-1.9Zm4.8 0a.95.95 0 1 1 0 1.9.95.95 0 0 1 0-1.9ZM4.9 10.2h6.2a3.2 3.2 0 0 1-6.2 0Z"/>' };

  /* ===================== GRÁFICOS ===================== */

  /* anillo con el total en el centro */
  function dona(cont, datos, centroTitulo) {
    datos = datos.filter(function (d) { return d.v > 0; });
    var tot = datos.reduce(function (s, d) { return s + d.v; }, 0);
    if (!tot) { cont.innerHTML = '<p class="sub">Sin datos para esta selección.</p>'; return; }
    var R = 86, r = 60, cx = 100, cy = 100, a = -Math.PI / 2, gajos = "";
    datos.forEach(function (d, k) {
      var ang = d.v / tot * Math.PI * 2, b = a + ang;
      var x1 = cx + R * Math.cos(a), y1 = cy + R * Math.sin(a), x2 = cx + R * Math.cos(b), y2 = cy + R * Math.sin(b);
      var x3 = cx + r * Math.cos(b), y3 = cy + r * Math.sin(b), x4 = cx + r * Math.cos(a), y4 = cy + r * Math.sin(a);
      var g = ang > Math.PI ? 1 : 0;
      gajos += '<path class="gj" data-k="' + k + '" d="M' + x1.toFixed(1) + " " + y1.toFixed(1) +
        "A" + R + " " + R + " 0 " + g + " 1 " + x2.toFixed(1) + " " + y2.toFixed(1) +
        "L" + x3.toFixed(1) + " " + y3.toFixed(1) + "A" + r + " " + r + " 0 " + g + " 0 " + x4.toFixed(1) + " " + y4.toFixed(1) +
        'Z" fill="' + d.c + '"/>';
      a = b;
    });
    cont.innerHTML =
      '<div class="dona"><svg viewBox="0 0 200 200">' + gajos +
      '<text x="100" y="96" class="dt1" style="font-size:' + (mil(tot).length > 8 ? 17 : (mil(tot).length > 6 ? 20 : 25)) + 'px">' + mil(tot) + "</text>" +
      '<text x="100" y="115" class="dt2">' + esc(centroTitulo || "") + "</text></svg>" +
      '<div class="dleg">' + datos.map(function (d, k) {
        return '<span data-k="' + k + '"><i style="background:' + d.c + '"></i><b>' + esc(d.l) +
          "</b><em>" + mil(d.v) + " · " + Math.round(d.v / tot * 100) + "%</em></span>";
      }).join("") + "</div></div>";
    var svg = cont.querySelector("svg"), leg = cont.querySelector(".dleg");
    function resalta(k) {
      Array.prototype.forEach.call(svg.querySelectorAll(".gj"), function (g) {
        g.style.opacity = (k === null || g.getAttribute("data-k") === k) ? 1 : .28;
      });
      Array.prototype.forEach.call(leg.children, function (g) {
        g.classList.toggle("off", !(k === null || g.getAttribute("data-k") === k));
      });
    }
    [svg, leg].forEach(function (el) {
      el.addEventListener("mouseover", function (e) {
        var t = e.target.closest("[data-k]"); if (t) resalta(t.getAttribute("data-k"));
      });
      el.addEventListener("mouseleave", function () { resalta(null); });
    });
  }

  /* medidor de media luna */
  function medidor(cont, valor, texto, tono) {
    var v = Math.max(0, Math.min(100, valor));
    var R = 78, cx = 100, cy = 96;
    function pt(p) { var a = Math.PI * (1 - p / 100); return [cx + R * Math.cos(a), cy - R * Math.sin(a)]; }
    var fin = pt(v), ini = pt(0);
    cont.innerHTML = '<svg viewBox="0 0 200 118" class="med">' +
      '<path d="M' + ini[0] + " " + ini[1] + "A" + R + " " + R + " 0 0 1 " + pt(100)[0] + " " + pt(100)[1] +
      '" fill="none" stroke="#E7ECF4" stroke-width="20" stroke-linecap="round"/>' +
      '<path d="M' + ini[0] + " " + ini[1] + "A" + R + " " + R + " 0 0 1 " + fin[0].toFixed(1) + " " + fin[1].toFixed(1) +
      '" fill="none" stroke="' + tono + '" stroke-width="20" stroke-linecap="round"/>' +
      '<text x="100" y="88" class="mv">' + Math.round(v) + "%</text></svg>" +
      '<p class="mn">' + esc(texto) + "</p>";
  }

  /* mapa de bloques proporcionales */
  function bloques(cont, datos, alto) {
    datos = datos.filter(function (d) { return d.v > 0; }).slice(0, 14);
    var tot = datos.reduce(function (s, d) { return s + d.v; }, 0);
    if (!tot) { cont.innerHTML = '<p class="sub">Sin datos para esta selección.</p>'; return; }
    var W = 100, H = alto || 62, libres = { x: 0, y: 0, w: W, h: H }, out = [];
    var resto = datos.slice();
    while (resto.length) {
      var d = resto.shift();
      var area = d.v / tot * (W * H) * (tot / (d.v + resto.reduce(function (s, q) { return s + q.v; }, 0)));
      var horizontal = libres.w >= libres.h;
      var lado = Math.min(horizontal ? libres.w : libres.h, area / (horizontal ? libres.h : libres.w));
      if (!resto.length) lado = horizontal ? libres.w : libres.h;
      var caja = horizontal ? { x: libres.x, y: libres.y, w: lado, h: libres.h } : { x: libres.x, y: libres.y, w: libres.w, h: lado };
      out.push({ d: d, b: caja });
      if (horizontal) { libres.x += lado; libres.w -= lado; } else { libres.y += lado; libres.h -= lado; }
      if (libres.w <= .5 || libres.h <= .5) break;
    }
    cont.innerHTML = '<div class="blk-map">' + out.map(function (o, k) {
      var grande = o.b.w > 13 && o.b.h > 11;
      return '<div class="bq" style="left:' + o.b.x + "%;top:" + (o.b.y / H * 100) + "%;width:" + o.b.w + "%;height:" + (o.b.h / H * 100) +
        "%;background:" + PALETA[k % PALETA.length] + '" title="' + esc(o.d.l) + ": " + mil(o.d.v) + '">' +
        (grande ? '<span class="bq-l">' + esc(o.d.l) + '</span><span class="bq-v">' + mil(o.d.v) + "</span>" : "") + "</div>";
    }).join("") + "</div>";
    var mapaB = cont.querySelector(".blk-map");
    ajustarBloques(mapaB);
    /* se vuelve a ajustar cuando cambia el tamaño o la pestaña se hace visible */
    if (window.ResizeObserver) new ResizeObserver(function () { ajustarBloques(mapaB); }).observe(mapaB);
  }

  /* Ningún rótulo puede verse apretado ni cortado. Si el nombre no cabe
     derecho y la caja es alta y angosta, se escribe en vertical; si
     tampoco cabe, se achica un poco; y si aun así no cabe, se oculta
     (el nombre y la cifra siguen al pasar el mouse). */
  function cabe(b) {
    var br = b.getBoundingClientRect();
    return Array.prototype.every.call(b.children, function (c) {
      var r = c.getBoundingClientRect();
      return c.scrollWidth <= c.clientWidth + 1 && c.scrollHeight <= c.clientHeight + 1 &&
        r.left >= br.left + 5 && r.right <= br.right - 5 && r.top >= br.top + 5 && r.bottom <= br.bottom - 5;
    });
  }
  function ajustarBloques(mapaB) {
    if (!mapaB || !mapaB.clientWidth) return;       /* pestaña oculta: se ajusta al mostrarse */
    Array.prototype.forEach.call(mapaB.querySelectorAll(".bq"), function (b) {
      if (!b.children.length) return;
      b.classList.remove("vert", "chico", "sin");
      if (cabe(b)) return;
      var pruebas = b.clientHeight > b.clientWidth * 1.2 ? [["vert"], ["vert", "chico"], ["chico"]] : [["chico"], ["vert"], ["vert", "chico"]];
      for (var i = 0; i < pruebas.length; i++) {
        b.classList.remove("vert", "chico");
        pruebas[i].forEach(function (c) { b.classList.add(c); });
        if (cabe(b)) return;
      }
      b.classList.remove("vert", "chico");
      b.classList.add("sin");
    });
  }

  /* puntos sobre una línea */
  function puntos(cont, datos, tono, fmt) {
    if (!datos.length) { cont.innerHTML = '<p class="sub">Sin datos para esta selección.</p>'; return; }
    var max = Math.max.apply(null, datos.map(function (d) { return d.v; })) || 1;
    cont.innerHTML = '<div class="lolly">' + datos.map(function (d) {
      var p = Math.max(2, d.v / max * 100);
      return '<div class="lp"><span class="lp-l" title="' + esc(d.k) + '">' + esc(d.k) + "</span>" +
        '<span class="lp-t"><i class="lp-i" style="width:' + p + "%;background:" + tono + '"></i>' +
        '<b class="lp-d" style="left:calc(' + p + '% - 6px);background:' + tono + '"></b></span>' +
        '<span class="lp-v">' + (fmt ? fmt(d.v) : mil(d.v)) + "</span></div>";
    }).join("") + "</div>";
  }

  /* ========================= KPIs ========================= */
  function kpis(cont, lista) {
    cont.innerHTML = lista.map(function (x) {
      return '<div class="kpi ' + (x.c || "") + '"><div class="n">' + x.n + "</div><div class=\"t\">" + esc(x.t) + "</div>" +
             (x.d ? '<div class="d">' + esc(x.d) + "</div>" : "") + "</div>";
    }).join("");
  }

  /* ===================== PESTAÑA 1 ===================== */
  function tab1(f) {
    var con = f.filter(function (d) { return d.hay; }), sin = f.filter(function (d) { return !d.hay; });
    var afiSin = sin.reduce(function (s, d) { return s + d.afiliados; }, 0);
    kpis($("k1"), [
      { n: mil(con.length), t: "Municipios con punto", d: "ahí el afiliado tiene dónde ir", c: "c" },
      { n: mil(sin.length), t: "Municipios sin punto", d: "tienen que desplazarse a otro lado", c: "b" },
      { n: mil(afiSin), t: "Afiliados sin punto propio", d: "viven donde no hay atención presencial", c: "b" },
      { n: pct(con.length, f.length) + "<small>%</small>", t: "Del territorio cubierto", d: "municipios con punto sobre el total" }
    ]);
    var tot = {}, hay = {};
    paraMapa().forEach(function (d) { if (!d.depMapa) return; tot[d.depMapa] = (tot[d.depMapa] || 0) + 1; if (d.hay) hay[d.depMapa] = (hay[d.depMapa] || 0) + 1; });
    var v = {};
    Object.keys(tot).forEach(function (k) { v[k] = Math.round((hay[k] || 0) / tot[k] * 100); });
    mapa($("m1"), v, {
      sel: depSel(), max100: true, fmt: function (x) { return x + "%"; },
      etiqueta: function (val, d) { return (hay[d] || 0) + " de " + (tot[d] || 0) + " municipios con punto<br>" + val + "% cubierto"; }
    });
    $("m1-t").textContent = "Entre más oscuro, mayor porcentaje de municipios con punto de atención.";
    medidor($("g1"), f.length ? con.length / f.length * 100 : 0,
      mil(con.length) + " de " + mil(f.length) + " municipios tienen punto de atención", TONOTAB[0].c);
    barras($("b1"), agrupar(con, "modelo").map(function (x) { return { k: (QUEBAR[x.k] || x.k), kk: x.k, v: x.v }; }), "modelo");
    var br = sin.filter(function (d) { return d.afiliados > 0; }).sort(function (a, b) { return b.afiliados - a.afiliados; }).slice(0, 9);
    $("br1").innerHTML = br.length ? br.map(function (d) {
      return '<div class="br"><div class="m">' + esc(d.muni) + '</div><div class="d">' + esc(titulo(d.depto)) + " · " + esc(d.regional) +
             '</div><div class="n">' + mil(d.afiliados) + "<small>afiliados</small></div></div>";
    }).join("") : '<p class="sub">No hay municipios sin punto en esta selección.</p>';
  }

  /* ===================== PESTAÑA 2 ===================== */
  function tab2(f) {
    var afi = f.reduce(function (s, d) { return s + d.afiliados; }, 0);
    var pob = f.reduce(function (s, d) { return s + d.poblacion; }, 0);
    var rc = f.reduce(function (s, d) { return s + d.rc; }, 0);
    var rs = f.reduce(function (s, d) { return s + d.rs; }, 0);
    var ind = f.reduce(function (s, d) { return s + d.indigena; }, 0);
    kpis($("k2"), [
      { n: mil(afi), t: "Afiliados activos", d: "personas que hoy atendemos" },
      { n: (pob ? (afi / pob * 100).toFixed(1) : "0") + "<small>%</small>", t: "De cada 100 habitantes", d: "cuántos están afiliados a Nueva EPS", c: "d" },
      { n: mil(rc), t: "Régimen contributivo", d: pct(rc, afi) + "% de los afiliados", c: "c" },
      { n: mil(rs), t: "Régimen subsidiado", d: pct(rs, afi) + "% de los afiliados", c: "b" },
      { n: mil(ind), t: "Población indígena", d: pct(ind, afi) + "% de los afiliados", c: "d" }
    ]);
    mapa($("m2"), porDepto(paraMapa(), function (d) { return d.afiliados; }), {
      sel: depSel(),
      etiqueta: function (v) { return mil(v) + " afiliados"; }
    });
    $("m2-t").textContent = "Entre más oscuro, más afiliados viven en ese departamento.";
    dona($("p2"), [
      { l: "Contributivo", v: rc, c: "#2E8B8B" },
      { l: "Subsidiado", v: rs, c: "#3B4C9E" }
    ], "afiliados");
    bloques($("tm2"), agrupar(f, "depto", function (d) { return d.afiliados; })
      .map(function (x) { return { l: titulo(x.k), v: x.v }; }), 62);
    barras($("b2"), agrupar(f, "regional", function (d) { return d.afiliados; }), "#3B4C9E");
    barras($("b2b"), agrupar(f, "depto", function (d) { return d.afiliados; }).slice(0, 10)
      .map(function (x) { return { k: titulo(x.k), v: x.v }; }), "#2E8B8B");
  }

  /* ===================== PESTAÑA 3 ===================== */
  function tab3(f) {
    var con = f.filter(function (d) { return d.hay; });
    var res = con.filter(function (d) { return d.resuelve; });
    kpis($("k3"), [
      { n: mil(con.length), t: "Puntos de atención", d: "en la selección actual" },
      { n: mil(res.length), t: "Resuelven en el sitio", d: pct(res.length, con.length) + "% de los puntos", c: "c" },
      { n: mil(new Set(con.map(function (d) { return d.regional; })).size), t: "Regionales", d: "con al menos un punto" },
      { n: mil(new Set(con.map(function (d) { return d.depto; })).size), t: "Departamentos", d: "con al menos un punto", c: "d" }
    ]);
    mapa($("m3"), porDepto(paraMapa().filter(function (d) { return d.hay; }), function () { return 1; }), {
      sel: depSel(),
      etiqueta: function (v) { return v + (v === 1 ? " punto de atención" : " puntos de atención"); }
    });
    $("m3-t").textContent = "Entre más oscuro, más puntos de atención hay en ese departamento.";
    dona($("p3"), agrupar(con, "modelo").map(function (x) {
      return { l: (QUEBAR[x.k] || x.k), v: x.v, c: color(x.k) };
    }), "puntos");
    barras($("b3"), agrupar(con, "modelo").map(function (x) { return { k: (QUEBAR[x.k] || x.k), kk: x.k, v: x.v }; }), "modelo");
    barras($("b3b"), agrupar(con, "regional"), "#6B8E23");
    $("leyenda-modelos").innerHTML = Object.keys(QUEES).map(function (k) {
      return '<span><i style="background:' + color(k) + '"></i><b>' + k + "</b> " + QUEES[k] + "</span>";
    }).join("");
  }

  /* ===================== PESTAÑA 4 ===================== */
  function tab4(f) {
    var con = f.filter(function (d) { return d.hay; });
    var porAna = {};
    f.forEach(function (d) {
      var a = String(d.analista || "").trim() || "Sin analista asignado";
      porAna[a] = porAna[a] || { muni: 0, puntos: 0, afi: 0, regs: {} };
      porAna[a].muni++; if (d.hay) porAna[a].puntos++;
      porAna[a].afi += d.afiliados; porAna[a].regs[d.regional] = 1;
    });
    var lista = Object.keys(porAna).map(function (a) { return { a: a, d: porAna[a] }; })
      .sort(function (x, y) { return y.d.muni - x.d.muni; });
    var sinA = (porAna["Sin analista asignado"] || { muni: 0 }).muni;
    kpis($("k4"), [
      { n: mil(lista.filter(function (x) { return x.a !== "Sin analista asignado"; }).length), t: "Analistas con zona", d: "personas con municipios a cargo" },
      { n: mil(f.length), t: "Municipios asignados", d: "en la selección actual", c: "c" },
      { n: mil(sinA), t: "Municipios sin analista", d: sinA ? "quedan sin responsable visible" : "todos tienen responsable", c: sinA ? "b" : "c" },
      { n: mil(con.length ? Math.round(con.length / Math.max(1, lista.length)) : 0), t: "Puntos por analista", d: "promedio en la selección", c: "d" }
    ]);
    var maxM = Math.max.apply(null, lista.map(function (x) { return x.d.muni; })) || 1;
    $("caras").innerHTML = lista.filter(function (x) { return x.a !== "Sin analista asignado"; }).slice(0, 24)
      .map(function (x) {
        var r = x.d.muni / maxM;
        var tam = 40 + Math.round(r * 28);
        var tono = TONOTAB[3].c;
        return '<div class="cara" title="' + esc(titulo(x.a)) + ": " + x.d.muni + ' municipios">' +
          '<svg width="' + tam + '" height="' + tam + '" viewBox="0 0 16 16" fill="' + tono + '">' + FIG.cara + "</svg>" +
          '<span class="cn">' + esc(titulo(x.a)) + '</span><span class="cm">' + x.d.muni + " municipios</span></div>";
      }).join("");
    puntos($("b4"), lista.slice(0, 14).map(function (x) { return { k: titulo(x.a), v: x.d.muni }; }), TONOTAB[3].c);
    $("t4").innerHTML = "<tr><th>Analista</th><th>Regionales</th><th class=\"num\">Municipios</th><th class=\"num\">Puntos</th><th class=\"num\">Afiliados</th></tr>" +
      lista.map(function (x) {
        return "<tr><td>" + esc(titulo(x.a)) + "</td><td>" + esc(Object.keys(x.d.regs).join(", ")) +
          '</td><td class="num">' + mil(x.d.muni) + '</td><td class="num">' + mil(x.d.puntos) +
          '</td><td class="num">' + mil(x.d.afi) + "</td></tr>";
      }).join("");
  }

  /* ===================== PESTAÑA 5 ===================== */
  function tab5(f) {
    var con = f.filter(function (d) { return d.hay; });
    var eq = f.reduce(function (s, d) { return s + d.equipo; }, 0);
    var afi = f.reduce(function (s, d) { return s + d.afiliados; }, 0);
    var sinEq = con.filter(function (d) { return d.equipo === 0; });
    kpis($("k5"), [
      { n: mil(eq), t: "Personas en los puntos", d: "equipo asignado a la atención" },
      { n: eq ? mil(Math.round(afi / eq)) : "0", t: "Afiliados por persona", d: "cuánta gente le toca a cada una", c: "d" },
      { n: con.length ? (eq / con.length).toFixed(1) : "0", t: "Personas por punto", d: "promedio en la selección", c: "c" },
      { n: mil(sinEq.length), t: "Puntos sin equipo registrado", d: sinEq.length ? "revisar si falta el dato" : "todos tienen equipo", c: sinEq.length ? "b" : "c" }
    ]);
    mapa($("m5"), porDepto(paraMapa(), function (d) { return d.equipo; }), {
      sel: depSel(),
      escala: ["#E9F3F3", "#C0DEDE", "#8FC6C6", "#5EADAD", "#2E8B8B", "#1B5C5C"],
      etiqueta: function (v) { return v + (v === 1 ? " persona" : " personas") + " en los puntos"; }
    });
    $("m5-t").textContent = "Entre más oscuro, más personas trabajan en los puntos de ese departamento.";
    var roles = {};
    f.forEach(function (d) { Object.keys(d.roles || {}).forEach(function (r) { roles[r] = (roles[r] || 0) + d.roles[r]; }); });
    dona($("p5"), Object.keys(roles).filter(function (r) { return roles[r] > 0; })
      .map(function (r, i) { return { l: r, v: roles[r], c: PALETA[i % PALETA.length] }; }), "personas");
    barras($("b5"), Object.keys(roles).map(function (r) { return { k: r, v: roles[r] }; })
      .filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; }), "#2E8B8B");
    barras($("b5b"), agrupar(f, "regional", function (d) { return d.equipo; }), "#3B4C9E");
  }

  /* ===================== PESTAÑA 6 ===================== */
  var COLU = [
    { k: "muni", t: "Municipio" }, { k: "depto", t: "Departamento", tit: true }, { k: "regional", t: "Regional" },
    { k: "modelo", t: "Modelo", etq: true }, { k: "direccion", t: "Dirección" }, { k: "horario", t: "Horario" },
    { k: "estado", t: "Estado" }, { k: "equipo", t: "Equipo", n: true }, { k: "afiliados", t: "Afiliados", n: true },
    { k: "analista", t: "Analista", tit: true }
  ];
  function tab6(f) {
    var b = norm(BUSCA);
    var rows = f.filter(function (d) { return d.hay || !FILTRO.soloPuntos; });
    if (b) rows = rows.filter(function (d) {
      return norm(d.muni).indexOf(b) >= 0 || norm(d.depto).indexOf(b) >= 0 ||
             norm(d.regional).indexOf(b) >= 0 || norm(d.analista).indexOf(b) >= 0 || norm(d.direccion).indexOf(b) >= 0;
    });
    rows = rows.slice().sort(function (a, c) {
      var x = a[ORDEN.c], y = c[ORDEN.c], r;
      if (typeof x === "number" || typeof y === "number") r = (x || 0) - (y || 0);
      else r = String(x || "").localeCompare(String(y || ""), "es");
      return ORDEN.asc ? r : -r;
    });
    var ver = rows.slice(0, 300);
    $("th6").innerHTML = "<tr>" + COLU.map(function (c) {
      return '<th data-k="' + c.k + '" class="' + (c.n ? "num" : "") + '">' + c.t +
        (ORDEN.c === c.k ? '<span class="fl">' + (ORDEN.asc ? "▲" : "▼") + "</span>" : "") + "</th>";
    }).join("") + "</tr>";
    $("tb6").innerHTML = ver.map(function (d) {
      return "<tr>" + COLU.map(function (c) {
        var v = d[c.k];
        if (c.etq) return '<td><span class="etq" title="' + esc(QUEES[v] || "") + '" style="background:' + color(v) + '">' + esc(v) + "</span></td>";
        if (c.n) return '<td class="num">' + mil(num(v)) + "</td>";
        return "<td>" + esc(c.tit ? titulo(v) : (v || "—")) + "</td>";
      }).join("") + "</tr>";
    }).join("");
    $("pie6").textContent = "Mostrando " + mil(ver.length) + " de " + mil(rows.length) + " municipios" +
      (rows.length > 300 ? " · acote con el buscador o los filtros" : "");
    Array.prototype.forEach.call($("th6").querySelectorAll("th"), function (th) {
      th.addEventListener("click", function () {
        var k = th.getAttribute("data-k");
        if (ORDEN.c === k) ORDEN.asc = !ORDEN.asc; else { ORDEN.c = k; ORDEN.asc = false; }
        tab6(CTX.base());
      });
    });
  }


  /* ===================== PESTAÑA 7 · TIPO DE TERRITORIO (MIAS) ===================== */
  function resumenMias(f) {
    return MIAS_ORD.concat(["SIN CLASIFICAR"]).map(function (k) {
      var g = f.filter(function (d) { return d.miasK === k; });
      var con = g.filter(function (d) { return d.hay; });
      return {
        k: k, g: g, m: g.length, afi: g.reduce(function (s, d) { return s + d.afiliados; }, 0),
        indig: g.reduce(function (s, d) { return s + d.indigena; }, 0),
        fijo: g.filter(function (d) { return FIJOS.indexOf(d.modelo) >= 0; }).length,
        itin: g.filter(function (d) { return d.modelo === "A-IT"; }).length,
        sin: g.filter(function (d) { return !d.hay; }).length, con: con.length,
        res: g.filter(function (d) { return d.resuelve; }).length
      };
    }).filter(function (x) { return x.m > 0; });
  }
  function tab7(f) {
    var R = resumenMias(f), totM = f.length, totA = f.reduce(function (s, d) { return s + d.afiliados; }, 0);
    var dis = R.filter(function (x) { return x.k === "DISPERSOS"; })[0] || { m: 0, afi: 0, con: 0, sin: 0, g: [] };
    kpis($("k7"), [
      { n: mil(dis.m), t: "Municipios dispersos", d: pct(dis.m, totM) + "% de los municipios en la selección", c: "d" },
      { n: mil(dis.afi), t: "Afiliados en municipios dispersos", d: pct(dis.afi, totA) + "% de los afiliados", c: "c" },
      { n: dis.m ? pct(dis.con, dis.m) + "%" : "—", t: "Dispersos con presencia", d: mil(dis.con) + " de " + mil(dis.m) + " tienen punto o asesor itinerante" },
      { n: mil(dis.sin), t: "Dispersos sin punto propio", d: mil(dis.g.filter(function (d) { return !d.hay; }).reduce(function (s, d) { return s + d.afiliados; }, 0)) + " afiliados viven allí", c: dis.sin ? "b" : "c" }
    ]);
    dona($("p7"), R.map(function (x) { return { l: MIAS_TXT[x.k], v: x.m, c: MIAS_COL[x.k] }; }), "municipios");
    barras($("b7"), R.map(function (x) { return { k: MIAS_TXT[x.k], v: pct(x.con, x.m), kk: x.k }; }), "#2E8B8B", function (v) { return v + "%"; });
    $("t7").innerHTML = "<tr><th>Tipo de territorio</th><th class=\"num\">Municipios</th><th class=\"num\">Afiliados</th><th class=\"num\">Con punto fijo</th>" +
      "<th class=\"num\">Con asesor itinerante</th><th class=\"num\">Sin punto propio</th><th class=\"num\">Con presencia</th><th class=\"num\">Resuelven en el sitio</th></tr>" +
      R.map(function (x) {
        return "<tr><td><span class=\"etq\" style=\"background:" + MIAS_COL[x.k] + "\">" + esc(MIAS_TXT[x.k]) + "</span></td><td class=\"num\">" + mil(x.m) +
          "</td><td class=\"num\">" + mil(x.afi) + "</td><td class=\"num\">" + mil(x.fijo) + "</td><td class=\"num\">" + mil(x.itin) +
          "</td><td class=\"num\">" + mil(x.sin) + "</td><td class=\"num\">" + pct(x.con, x.m) + "%</td><td class=\"num\">" + pct(x.res, x.m) + "%</td></tr>";
      }).join("");
    var dm = paraMapa().filter(function (d) { return d.miasK === "DISPERSOS"; });
    mapa($("m7"), porDepto(dm, function () { return 1; }), {
      sel: depSel(), escala: ["#FCF4EA", "#F6DDBA", "#EDC38A", "#DFA25A", "#C77D2E", "#8F5416"],
      etiqueta: function (v) { return v + (v === 1 ? " municipio disperso" : " municipios dispersos"); }
    });
    $("m7-t").textContent = "Entre más oscuro, más municipios dispersos tiene ese departamento.";
    barras($("b7b"), agrupar(f.filter(function (d) { return d.miasK === "DISPERSOS"; }), "regional"), "#C77D2E");
    var sinP = f.filter(function (d) { return d.miasK === "DISPERSOS" && !d.hay; }).sort(function (a, b) { return b.afiliados - a.afiliados; });
    $("t7b").innerHTML = "<tr><th>Municipio</th><th>Departamento</th><th>Regional</th><th class=\"num\">Afiliados</th><th class=\"num\">Afiliados indígenas</th><th>Estado</th></tr>" +
      (sinP.length ? sinP.slice(0, 12).map(function (d) {
        return "<tr><td>" + esc(d.muni) + "</td><td>" + esc(titulo(d.depto)) + "</td><td>" + esc(d.regional) + "</td><td class=\"num\">" + mil(d.afiliados) +
          "</td><td class=\"num\">" + mil(d.indigena) + "</td><td>" + esc(d.modelo || "") + "</td></tr>";
      }).join("") : "<tr><td colspan=\"6\">Todos los municipios dispersos de esta selección tienen presencia.</td></tr>");
    $("t7b-t").textContent = sinP.length > 12 ? "Los 12 con más afiliados, de " + mil(sinP.length) + " municipios dispersos sin punto propio." : "Municipios dispersos sin punto propio, de mayor a menor número de afiliados.";
  }

  /* ===================== PESTAÑA 8 · ATENCIÓN DIFERENCIAL (POBLACIÓN INDÍGENA) ===================== */
  function tab8(f) {
    var totA = f.reduce(function (s, d) { return s + d.afiliados; }, 0), ind = f.reduce(function (s, d) { return s + d.indigena; }, 0);
    var conInd = f.filter(function (d) { return d.indigena > 0; });
    var asesores = f.reduce(function (s, d) { return s + d.asIndig; }, 0), muniAs = f.filter(function (d) { return d.asIndig > 0; });
    var indConAs = muniAs.reduce(function (s, d) { return s + d.indigena; }, 0);
    kpis($("k8"), [
      { n: mil(ind), t: "Afiliados indígenas", d: pct(ind, totA) + "% de los afiliados", c: "d" },
      { n: mil(conInd.length), t: "Municipios con población indígena", d: "de " + mil(f.length) + " en la selección" },
      { n: mil(asesores), t: "Asesores indígenas", d: "en " + mil(muniAs.length) + (muniAs.length === 1 ? " municipio" : " municipios"), c: "c" },
      { n: ind ? pct(indConAs, ind) + "%" : "—", t: "Indígenas con asesor propio", d: "viven en municipios donde hay asesor indígena", c: "b" }
    ]);
    mapa($("m8"), porDepto(paraMapa(), function (d) { return d.indigena; }), {
      sel: depSel(), escala: ["#EAF6F4", "#C2E5E0", "#92D0C8", "#5DB8AD", "#2A9D8F", "#176B61"],
      etiqueta: function (v) { return mil(v) + " afiliados indígenas"; }
    });
    $("m8-t").textContent = "Entre más oscuro, más afiliados indígenas hay en ese departamento.";
    barras($("b8"), agrupar(f, "regional", function (d) { return d.indigena; }), "#2A9D8F");
    barras($("b8b"), resumenMias(f).map(function (x) { return { k: MIAS_TXT[x.k], v: x.afi ? Math.round(x.indig / x.afi * 1000) / 10 : 0 }; }).filter(function (x) { return x.v > 0; }),
      "#C77D2E", function (v) { return String(v).replace(".", ",") + "%"; });
    /* un municipio puede tener varias filas (un punto cada una): se junta en una sola línea */
    var por = {}, orden = [];
    f.filter(function (d) { return d.indigena > 0; }).forEach(function (d) {
      var nm = String(d.muni).replace(/\s*\(.*\)\s*$/, "").trim(), k = nm + "|" + d.depto;
      if (!por[k]) { por[k] = { muni: nm, depto: d.depto, indigena: d.indigena, afiliados: d.afiliados, modelos: [], asIndig: 0 }; orden.push(k); }
      else { por[k].indigena += d.indigena; por[k].afiliados += d.afiliados; }   /* el portafolio reparte el municipio entre sus puntos */
      if (por[k].modelos.indexOf(d.modelo) < 0) por[k].modelos.push(d.modelo);
      por[k].asIndig += d.asIndig;
    });
    var top = orden.map(function (k) { return por[k]; }).sort(function (a, b) { return b.indigena - a.indigena; }).slice(0, 15);
    $("t8").innerHTML = "<tr><th>Municipio</th><th>Departamento</th><th class=\"num\">Afiliados indígenas</th><th class=\"num\">Parte de sus afiliados</th><th>Modelos de punto</th><th class=\"num\">Asesores indígenas</th></tr>" +
      top.map(function (d) {
        return "<tr><td>" + esc(d.muni) + "</td><td>" + esc(titulo(d.depto)) + "</td><td class=\"num\">" + mil(d.indigena) + "</td><td class=\"num\">" + pct(d.indigena, d.afiliados) +
          "%</td><td>" + d.modelos.map(function (m) { return "<span class=\"etq\" title=\"" + esc(QUEES[m] || "") + "\" style=\"background:" + color(m) + "\">" + esc(m) + "</span>"; }).join(" ") + "</td><td class=\"num\">" + mil(d.asIndig) + "</td></tr>";
      }).join("");
  }

  /* ========================= MONTAJE ========================= */
  /* la carga del archivo, filtros, menú, PDF y presentaciones los pone el
     motor común (tablero-motor.js); aquí solo va lo propio del portafolio */
  var CTX = null;
  var T = window.TableroDEP;
  CTX = T.montar({
    clave: "portafolio", hojas: HOJAS,
    nombre: "Tablero de portafolio",
    nombresPestanas: ["¿Dónde estamos?", "¿A cuánta gente atendemos?", "¿Cuántos puntos tenemos?",
                      "¿Quién responde por cada zona?", "¿Con qué equipo contamos?", "¿Cómo es cada punto?",
                      "¿Qué tipo de territorio es?", "Atención diferencial"],
    tonos: TONOTAB,
    mapear: function (tablas) {
      DATOS = mapear(tablas.portafolio || []);
      FILTRO = CTX.filtro;
      setTimeout(function () {
        $("aviso-dep").innerHTML = SIN_MAPA.length
          ? "Estos departamentos del archivo no coinciden con el mapa y no se pintan: <b>" + esc(SIN_MAPA.join(", ")) + "</b>."
          : "";
        $("aviso-dep").classList.toggle("oculto", !SIN_MAPA.length);
      }, 0);
      return DATOS;
    },
    filtros: [
      { campo: "regional", todos: "Todo el país" },
      { campo: "depto", todos: "Todos los departamentos", bonito: titulo },
      { campo: "modelo", todos: "Todos los modelos" },
      { campo: "regimen", todos: "Todos los regímenes" }
    ],
    pintar: { 1: tab1, 2: tab2, 3: tab3, 4: tab4, 5: tab5, 6: tab6, 7: tab7, 8: tab8 },
    ppt: window.PPT_PORTAFOLIO ? window.PPT_PORTAFOLIO({ QUEBAR: QUEBAR, QUEES: QUEES, color: color, titulo: titulo }) : null,
    alcance: function (f, total, hay) {
      return hay ? "Viendo " + mil(f.length) + " de " + mil(total) + " municipios" : "Viendo los " + mil(total) + " municipios del país";
    },
    exportar: { archivo: "portafolio-canal-presencial.csv", cols: COLU }
  });

  document.addEventListener("DOMContentLoaded", function () {
    $("buscar6").addEventListener("input", function (e) { BUSCA = e.target.value; tab6(CTX.base()); });
  });
})();
