/* ============================================================
   TABLERO DE PORTAFOLIO DEL CANAL PRESENCIAL
   Dirección de Experiencia Presencial · Nueva EPS

   Lee el Excel "Datos - Información centralizada y tableros
   clave" en el propio navegador. Ningún dato se envía a
   ningún servidor: el archivo nunca sale del equipo.

   PARA MANTENER: lo único que suele cambiar es el bloque
   CONFIG. Si en el Excel renombran una columna, se agrega el
   nombre nuevo a la lista de esa fila: se admiten varios y se
   usa el primero que exista. Mayúsculas, tildes y espacios de
   más no importan, la comparación los ignora.
   ============================================================ */
(function () {
  "use strict";

  /* ========================= CONFIG ========================= */
  var HOJA = "Base Portafolio Actual";

  var COLS = {
    dane:        ["CODIGO_DANE"],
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
    poblacion:   ["POBLACION DANE_2025"],
    penetracion: ["PENETRACION EN POBLACION"],
    lat:         ["LATITUD"],
    lon:         ["LONGITUD"],
    clasTerr:    ["CLASIFICACION_TERRITORIAL"],
    clasMias:    ["CLASIFICACION_MIAS"],
    regimen:     ["REGIMEN"],
    direccion:   ["DIRECCION"],
    horario:     ["HORARIO"],
    estado:      ["ESTADO"],
    anio:        ["AÑO DE APERTURA"],
    analista:    ["ANALISTA_REFERENTE"],
    coordReg:    ["COORDINADOR (REGIONAL)"],
    coordZonal:  ["COORDINADOR (ZONAL - OFICINA)"],
    gteReg:      ["GERENTE REGIONAL"]
  };

  var EQUIPO = ["ASESOR TRADICIONAL", "ASESOR DE SERVICIO AL CLIENTE SUPERNUMERARIO - COMUNITARIO",
                "SUPERNUMERARIO TRADICIONAL", "ANFITRION", "PROMOTOR", "ASESOR INDIGENA"];

  var COLOR = { "OAA":"#3B4C9E", "PAF":"#2E8B8B", "PAA":"#6B8E23", "PAA-R":"#C77D2E",
                "A-IT":"#8E5BA6", "POD":"#B04A6E", "CNP":"#B9C4D4" };
  var OTRO = "#7E8CA0";
  var LLAVE = "tablero-portafolio-v1";

  /* ========================= UTILES ========================= */
  var $ = function (id) { return document.getElementById(id); };
  function norm(s) {
    return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  }
  function num(v) { var n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : 0; }
  function mil(n) { return Math.round(n).toLocaleString("es-CO"); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function color(m) { return COLOR[String(m).toUpperCase().trim()] || OTRO; }
  function si(v) { return norm(v) === "SI"; }

  /* ========================= ESTADO ========================= */
  var DATOS = [], CORTE = "", FILTRO = {}, OCULTOS = {}, ORDEN = { col: "afiliados", asc: false }, BUSCA = "";

  /* ==================== LECTURA DEL EXCEL ==================== */
  function mapear(filas) {
    if (!filas.length) return [];
    var llaves = Object.keys(filas[0]);
    var indice = {};
    llaves.forEach(function (k) { indice[norm(k)] = k; });

    var mapa = {};
    Object.keys(COLS).forEach(function (campo) {
      for (var i = 0; i < COLS[campo].length; i++) {
        var k = indice[norm(COLS[campo][i])];
        if (k) { mapa[campo] = k; return; }
      }
    });
    var equipoKeys = EQUIPO.map(function (e) { return indice[norm(e)]; }).filter(Boolean);

    var faltan = ["muni", "regional", "modelo", "afiliados"].filter(function (c) { return !mapa[c]; });
    if (faltan.length) throw new Error("La hoja no tiene las columnas esperadas (" + faltan.join(", ") + ").");

    return filas.map(function (f) {
      var o = {};
      Object.keys(mapa).forEach(function (c) { o[c] = f[mapa[c]]; });
      ["afiliados", "rc", "rs", "indigena", "poblacion", "penetracion", "lat", "lon"].forEach(function (c) { o[c] = num(o[c]); });
      o.equipo = equipoKeys.reduce(function (s, k) { return s + num(f[k]); }, 0);
      o.modelo = String(o.modelo || "").toUpperCase().trim() || "SIN DATO";
      o.conPresencia = si(o.presencia);
      o.esResolutivo = si(o.resolutivo);
      o.muni = String(o.muni || "").trim();
      o.depto = String(o.depto || "").trim();
      o.regional = String(o.regional || "").trim() || "SIN REGIONAL";
      return o;
    }).filter(function (o) { return o.muni; });
  }

  async function procesar(buf, nombreArchivo, fecha) {
    var libro = await window.LectorXLSX.abrir(buf);
    var i = libro.hojas.findIndex(function (h) { return norm(h) === norm(HOJA); });
    if (i < 0) i = 0;
    var filas = await libro.filas(i);
    DATOS = mapear(filas);
    CORTE = fecha || new Date().toLocaleDateString("es-CO");
    guardar(nombreArchivo);
    arrancar();
  }

  function guardar(nombreArchivo) {
    try {
      localStorage.setItem(LLAVE, JSON.stringify({ corte: CORTE, archivo: nombreArchivo || "", datos: DATOS }));
    } catch (e) { /* si no cabe, simplemente no se guarda */ }
  }
  function recuperar() {
    try {
      var r = JSON.parse(localStorage.getItem(LLAVE) || "null");
      if (r && r.datos && r.datos.length) { DATOS = r.datos; CORTE = r.corte; return true; }
    } catch (e) {}
    return false;
  }

  /* ========================= FILTROS ========================= */
  function unicos(campo) {
    var s = {};
    DATOS.forEach(function (d) { var v = String(d[campo] || "").trim(); if (v) s[v] = 1; });
    return Object.keys(s).sort(function (a, b) { return a.localeCompare(b, "es"); });
  }
  function filtrados() {
    return DATOS.filter(function (d) {
      if (FILTRO.regional && d.regional !== FILTRO.regional) return false;
      if (FILTRO.depto && d.depto !== FILTRO.depto) return false;
      if (FILTRO.modelo && d.modelo !== FILTRO.modelo) return false;
      if (FILTRO.regimen && String(d.regimen || "").trim() !== FILTRO.regimen) return false;
      if (FILTRO.presencia === "SI" && !d.conPresencia) return false;
      if (FILTRO.presencia === "NO" && d.conPresencia) return false;
      if (FILTRO.resolutivo === "SI" && !d.esResolutivo) return false;
      if (FILTRO.resolutivo === "NO" && d.esResolutivo) return false;
      if (OCULTOS[d.modelo]) return false;
      return true;
    });
  }

  /* ========================= KPIs ========================= */
  function pintarKpis(f) {
    var con = f.filter(function (d) { return d.conPresencia; });
    var sin = f.filter(function (d) { return !d.conPresencia; });
    var afi = f.reduce(function (s, d) { return s + d.afiliados; }, 0);
    var afiSin = sin.reduce(function (s, d) { return s + d.afiliados; }, 0);
    var pob = f.reduce(function (s, d) { return s + d.poblacion; }, 0);
    var eq = f.reduce(function (s, d) { return s + d.equipo; }, 0);
    var res = con.filter(function (d) { return d.esResolutivo; }).length;
    var pen = pob > 0 ? (afi / pob * 100) : 0;

    var k = [
      { n: mil(con.length), t: "Con presencia", d: con.length ? Math.round(con.length / f.length * 100) + "% del alcance" : "", c: "c" },
      { n: mil(sin.length), t: "Sin presencia", d: mil(afiSin) + " afiliados sin punto", c: "b" },
      { n: mil(afi), t: "Afiliados activos", d: "población afiliada total", c: "" },
      { n: pen.toFixed(1) + "<small>%</small>", t: "Penetración", d: "afiliados sobre población DANE", c: "d" },
      { n: mil(res), t: "Puntos resolutivos", d: con.length ? Math.round(res / con.length * 100) + "% de los puntos" : "", c: "c" },
      { n: mil(eq), t: "Equipo en punto", d: "personas asignadas a la atención", c: "" }
    ];
    $("kpis").innerHTML = k.map(function (x) {
      return '<div class="kpi ' + x.c + '"><div class="n">' + x.n + '</div><div class="t">' + x.t + '</div>' +
             (x.d ? '<div class="d">' + esc(x.d) + '</div>' : '') + '</div>';
    }).join("");
  }

  /* ========================= MAPA ========================= */
  function pintarMapa(f) {
    var pts = f.filter(function (d) { return d.lat && d.lon && Math.abs(d.lat) < 90 && Math.abs(d.lon) < 180; });
    var W = 620, H = 760, m = 18;
    if (!pts.length) { $("mapa").innerHTML = '<p class="sub">Sin coordenadas para el alcance seleccionado.</p>'; return; }
    var la = pts.map(function (d) { return d.lat; }), lo = pts.map(function (d) { return d.lon; });
    var la0 = Math.min.apply(null, la), la1 = Math.max.apply(null, la);
    var lo0 = Math.min.apply(null, lo), lo1 = Math.max.apply(null, lo);
    var dla = Math.max(.5, la1 - la0), dlo = Math.max(.5, lo1 - lo0);
    var k = Math.min((W - 2 * m) / dlo, (H - 2 * m) / dla);
    var ox = (W - dlo * k) / 2, oy = (H - dla * k) / 2;
    var X = function (d) { return ox + (d.lon - lo0) * k; };
    var Y = function (d) { return oy + (la1 - d.lat) * k; };

    var maxA = Math.max.apply(null, pts.map(function (d) { return d.afiliados; })) || 1;
    var r = function (d) { return 2.1 + Math.sqrt(d.afiliados / maxA) * 7.5; };

    var rej = "";
    for (var g = Math.ceil(lo0); g <= lo1; g += 2) { var x = ox + (g - lo0) * k; rej += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + H + '"/>'; }
    for (var h = Math.ceil(la0); h <= la1; h += 2) { var y = oy + (la1 - h) * k; rej += '<line x1="0" y1="' + y + '" x2="' + W + '" y2="' + y + '"/>'; }

    var orden = pts.slice().sort(function (a, b) { return b.afiliados - a.afiliados; });
    var circ = orden.map(function (d, i) {
      return '<circle class="pt" data-i="' + i + '" cx="' + X(d).toFixed(1) + '" cy="' + Y(d).toFixed(1) + '" r="' + r(d).toFixed(1) +
             '" fill="' + color(d.modelo) + '" fill-opacity="' + (d.conPresencia ? ".82" : ".5") + '" stroke="#fff" stroke-width=".7"/>';
    }).join("");

    $("mapa").innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Mapa de municipios">' +
      '<g stroke="#e4eaf4" stroke-width="1">' + rej + '</g>' + circ + '</svg>';
    $("mapa-n").textContent = mil(pts.length) + " municipios ubicados · el tamaño es la población afiliada";

    var svg = $("mapa").querySelector("svg"), tip = $("tip");
    svg.addEventListener("mousemove", function (e) {
      var t = e.target;
      if (t.classList && t.classList.contains("pt")) {
        var d = orden[+t.getAttribute("data-i")];
        tip.innerHTML = "<b>" + esc(d.muni) + "</b>" + esc(d.depto) + " · " + esc(d.regional) +
          "<br>" + esc(d.modelo) + (d.conPresencia ? "" : " · sin presencia") +
          "<br>" + mil(d.afiliados) + " afiliados" + (d.equipo ? " · " + mil(d.equipo) + " en equipo" : "");
        tip.classList.add("on");
        tip.style.left = Math.min(window.innerWidth - 265, e.clientX + 14) + "px";
        tip.style.top = (e.clientY + 14) + "px";
      } else tip.classList.remove("on");
    });
    svg.addEventListener("mouseleave", function () { tip.classList.remove("on"); });
  }

  /* ========================= BARRAS ========================= */
  function agrupar(f, campo, valor) {
    var m = {};
    f.forEach(function (d) {
      var k = String(d[campo] || "SIN DATO").trim() || "SIN DATO";
      m[k] = (m[k] || 0) + (valor ? d[valor] : 1);
    });
    return Object.keys(m).map(function (k) { return { k: k, v: m[k] }; }).sort(function (a, b) { return b.v - a.v; });
  }
  function barras(cont, datos, tono, sufijo) {
    var max = Math.max.apply(null, datos.map(function (d) { return d.v; })) || 1;
    cont.innerHTML = datos.map(function (d) {
      return '<div class="bar"><span class="et" title="' + esc(d.k) + '">' + esc(d.k) + '</span>' +
             '<span class="tr"><i class="fi" style="width:' + (d.v / max * 100) + '%;background:' + (tono === "modelo" ? color(d.k) : tono) + '"></i></span>' +
             '<span class="vl">' + mil(d.v) + (sufijo || "") + '</span></div>';
    }).join("");
  }

  /* ========================= TABLA ========================= */
  var COLUMNAS = [
    { k: "muni", t: "Municipio" }, { k: "depto", t: "Departamento" }, { k: "regional", t: "Regional" },
    { k: "modelo", t: "Modelo", etq: true }, { k: "afiliados", t: "Afiliados", n: true },
    { k: "poblacion", t: "Población", n: true }, { k: "equipo", t: "Equipo", n: true },
    { k: "horario", t: "Horario" }, { k: "direccion", t: "Dirección" }, { k: "analista", t: "Analista referente" }
  ];
  function pintarTabla(f) {
    var b = norm(BUSCA);
    var rows = b ? f.filter(function (d) {
      return norm(d.muni).indexOf(b) >= 0 || norm(d.depto).indexOf(b) >= 0 ||
             norm(d.regional).indexOf(b) >= 0 || norm(d.analista).indexOf(b) >= 0;
    }) : f;
    rows = rows.slice().sort(function (a, b2) {
      var x = a[ORDEN.col], y = b2[ORDEN.col], r;
      if (typeof x === "number" || typeof y === "number") r = (x || 0) - (y || 0);
      else r = String(x || "").localeCompare(String(y || ""), "es");
      return ORDEN.asc ? r : -r;
    });
    var ver = rows.slice(0, 300);
    $("thead").innerHTML = "<tr>" + COLUMNAS.map(function (c) {
      return '<th data-k="' + c.k + '" class="' + (c.n ? "num" : "") + '">' + c.t +
             (ORDEN.col === c.k ? '<span class="fl">' + (ORDEN.asc ? "▲" : "▼") + "</span>" : "") + "</th>";
    }).join("") + "</tr>";
    $("tbody").innerHTML = ver.map(function (d) {
      return "<tr>" + COLUMNAS.map(function (c) {
        var v = d[c.k];
        if (c.etq) return '<td><span class="etq" style="background:' + color(v) + '">' + esc(v) + "</span></td>";
        if (c.n) return '<td class="num">' + mil(num(v)) + "</td>";
        return "<td>" + esc(v || "—") + "</td>";
      }).join("") + "</tr>";
    }).join("");
    $("tb-pie").textContent = "Mostrando " + mil(ver.length) + " de " + mil(rows.length) + " municipios" +
      (rows.length > 300 ? " · use el buscador o los filtros para acotar" : "");
    Array.prototype.forEach.call($("thead").querySelectorAll("th"), function (th) {
      th.addEventListener("click", function () {
        var k = th.getAttribute("data-k");
        if (ORDEN.col === k) ORDEN.asc = !ORDEN.asc; else { ORDEN.col = k; ORDEN.asc = false; }
        pintarTabla(filtrados());
      });
    });
  }

  /* ========================= BRECHAS ========================= */
  function pintarBrechas(f) {
    var sin = f.filter(function (d) { return !d.conPresencia && d.afiliados > 0; })
               .sort(function (a, b) { return b.afiliados - a.afiliados; }).slice(0, 8);
    $("brechas").innerHTML = sin.length ? sin.map(function (d) {
      return '<div class="br"><div class="m">' + esc(d.muni) + '</div><div class="d">' + esc(d.depto) + " · " + esc(d.regional) +
             '</div><div class="n">' + mil(d.afiliados) + "<small>afiliados sin punto</small></div></div>";
    }).join("") : '<p class="sub">No hay municipios sin presencia en el alcance seleccionado.</p>';
  }

  /* ========================= EXPORTAR ========================= */
  function exportar() {
    var f = filtrados();
    var cols = COLUMNAS.map(function (c) { return c.k; });
    var csv = [COLUMNAS.map(function (c) { return c.t; }).join(";")]
      .concat(f.map(function (d) {
        return cols.map(function (k) { return '"' + String(d[k] == null ? "" : d[k]).replace(/"/g, '""') + '"'; }).join(";");
      })).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "portafolio-canal-presencial.csv";
    a.click();
  }

  /* ========================= RENDER ========================= */
  function render() {
    var f = filtrados();
    pintarKpis(f);
    pintarMapa(f);
    barras($("g-modelo"), agrupar(f.filter(function (d) { return d.conPresencia; }), "modelo"), "modelo");
    barras($("g-regional"), agrupar(f, "regional", "afiliados"), "#3B4C9E");
    barras($("g-depto"), agrupar(f, "depto", "afiliados").slice(0, 10), "#2E8B8B");
    pintarTabla(f);
    pintarBrechas(f);
  }

  function opciones(sel, lista, etiqueta) {
    sel.innerHTML = '<option value="">' + etiqueta + "</option>" +
      lista.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + "</option>"; }).join("");
  }

  function leyenda() {
    var ms = {};
    DATOS.forEach(function (d) { ms[d.modelo] = (ms[d.modelo] || 0) + 1; });
    $("leyenda").innerHTML = Object.keys(ms).sort().map(function (m) {
      return '<span data-m="' + esc(m) + '" class="' + (OCULTOS[m] ? "off" : "") + '"><i style="background:' + color(m) + '"></i>' +
             esc(m) + " (" + mil(ms[m]) + ")</span>";
    }).join("");
    Array.prototype.forEach.call($("leyenda").querySelectorAll("span"), function (s) {
      s.addEventListener("click", function () {
        var m = s.getAttribute("data-m");
        OCULTOS[m] = !OCULTOS[m];
        leyenda(); render();
      });
    });
  }

  function arrancar() {
    $("vacio").classList.add("oculto");
    $("panelones").classList.remove("oculto");
    $("corte").innerHTML = "Datos al <b>" + esc(CORTE) + "</b> · " + mil(DATOS.length) + " municipios";
    opciones($("f-regional"), unicos("regional"), "Todas las regionales");
    opciones($("f-depto"), unicos("depto"), "Todos los departamentos");
    opciones($("f-modelo"), unicos("modelo"), "Todos los modelos");
    opciones($("f-regimen"), unicos("regimen"), "Todos los regímenes");
    leyenda();
    render();
  }

  /* ========================= EVENTOS ========================= */
  function pedirArchivo() { $("file").click(); }

  function manejar(file) {
    if (!file) return;
    $("estado-carga").textContent = "Leyendo " + file.name + "…";
    var fr = new FileReader();
    fr.onload = function () {
      procesar(fr.result, file.name, new Date(file.lastModified).toLocaleDateString("es-CO"))
        .then(function () { $("estado-carga").textContent = ""; })
        .catch(function (e) { $("estado-carga").textContent = "No se pudo leer el archivo: " + e.message; });
    };
    fr.readAsArrayBuffer(file);
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("file").addEventListener("change", function (e) { manejar(e.target.files[0]); });
    $("btn-cargar").addEventListener("click", pedirArchivo);
    $("btn-actualizar").addEventListener("click", pedirArchivo);
    $("btn-exportar").addEventListener("click", exportar);
    ["regional", "depto", "modelo", "regimen", "presencia", "resolutivo"].forEach(function (c) {
      $("f-" + c).addEventListener("change", function (e) { FILTRO[c] = e.target.value; render(); });
    });
    $("f-busca").addEventListener("input", function (e) { BUSCA = e.target.value; pintarTabla(filtrados()); });
    $("f-limpiar").addEventListener("click", function () {
      FILTRO = {}; BUSCA = ""; OCULTOS = {};
      ["regional", "depto", "modelo", "regimen", "presencia", "resolutivo"].forEach(function (c) { $("f-" + c).value = ""; });
      $("f-busca").value = ""; leyenda(); render();
    });

    var z = $("vacio");
    ["dragenter", "dragover"].forEach(function (ev) { z.addEventListener(ev, function (e) { e.preventDefault(); z.classList.add("sobre"); }); });
    ["dragleave", "drop"].forEach(function (ev) { z.addEventListener(ev, function (e) { e.preventDefault(); z.classList.remove("sobre"); }); });
    z.addEventListener("drop", function (e) { manejar(e.dataTransfer.files[0]); });

    if (recuperar()) arrancar();
  });

  window.__procesarBuffer = procesar;   /* usado solo para pruebas */
})();
