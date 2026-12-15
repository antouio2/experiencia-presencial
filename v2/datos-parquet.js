/* ============================================================
   CARGA DE DATOS DESDE ARCHIVOS PARQUET PUBLICADOS
   Dirección de Experiencia Presencial · Nueva EPS

   Reemplaza a datos-dep.js en esta versión de los tableros: aquí
   nadie carga ningún Excel. Un script (herramienta/publicar_datos.py)
   lee los Excel y deja los datos ya preparados en la carpeta
   "datos/"; la página solo los lee. Entrega a cada tablero lo
   mismo que entregaba el lector de Excel (filas con el nombre de
   cada columna), así que los tableros no cambian.
   ============================================================ */
window.DatosDEP = (function () {
  "use strict";

  var CARPETA = "datos/";
  /* hoja que pide el tablero -> archivo publicado */
  var ARCHIVO = {
    capacidad: "capacidad", novedades: "novedades", portafolio: "portafolio",
    actual: "req_actual", historico: "req_historico", matriz: "mejora"
  };
  var cfg = null, ultimo = null;

  function $(id) { return document.getElementById(id); }
  function fechaTxt(iso) {
    var p = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); if (!p) return "";
    return new Date(+p[1], +p[2] - 1, +p[3]).toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" });
  }

  async function traer(url, bin) {
    var r = await fetch(url + (url.indexOf("?") < 0 ? "?t=" + Date.now() : ""), { cache: "no-store" });
    if (!r.ok) throw new Error("No se encontró " + url.split("?")[0] + " (" + r.status + ")");
    return bin ? r.arrayBuffer() : r.json();
  }

  async function leerParquet(nombre) {
    var buf = await traer(CARPETA + nombre + ".parquet", true);
    var filas = await window.hyparquet.parquetReadObjects({ file: buf });
    return filas;
  }

  async function cargar() {
    var man = await traer(CARPETA + "manifiesto.json");
    var tablas = {}, hojas = [], fechas = [], nombre = "";
    for (var k = 0; k < cfg.hojas.length; k++) {
      var req = cfg.hojas[k], arch = ARCHIVO[req.id];
      var info = man.conjuntos && man.conjuntos[arch];
      if (!info) {
        if (req.requerida) throw new Error("Todavía no se han publicado los datos de «" + req.etiqueta + "».");
        continue;
      }
      tablas[req.id] = await leerParquet(arch);
      hojas.push(info.hoja);
      if (info.fecha_archivo) fechas.push(info.fecha_archivo);
      if (!nombre) nombre = info.archivo;
    }
    fechas.sort();
    var meta = {
      nombre: nombre || "Datos publicados",
      fecha: fechaTxt(fechas.length ? fechas[fechas.length - 1] : (man.generado || "").slice(0, 10)),
      hojas: hojas, origen: "central", enlazado: true
    };
    ultimo = { tablas: tablas, meta: meta };
    cfg.alCargar(tablas, meta);
    return { estado: "cargado" };
  }

  function error(e) {
    var t = $("vacio-t"), m = $("vacio-e");
    if (t) t.textContent = "No se pudieron cargar los datos";
    if (m) m.textContent = e && e.message ? e.message : String(e);
    var b = $("btn-actualizar-vacio"); if (b) b.classList.remove("oculto");
  }

  async function iniciar(opciones) {
    cfg = opciones;
    try { return await cargar(); }
    catch (e) { if (window.console) console.error(e); error(e); return { estado: "sin-enlace" }; }
  }

  /* "Actualizar datos": vuelve a leer lo último publicado */
  async function actualizar() { return cargar(); }
  async function nada() { return { estado: "cargado" }; }

  return {
    iniciar: iniciar, actualizar: actualizar,
    cargarCompleto: nada, cargarPropio: nada, confirmarHojas: nada, desconectar: nada,
    soportaEnlace: false,
    origen: function () { return "central"; },
    hojasElegidas: function () { return {}; }
  };
})();
