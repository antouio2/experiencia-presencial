/* ============================================================
   CONEXIÓN AL ARCHIVO DE DATOS
   Dirección de Experiencia Presencial · Nueva EPS

   Se enlaza UNA SOLA VEZ al Excel centralizado (el que está
   sincronizado en el equipo desde SharePoint). A partir de ahí
   basta pulsar "Actualizar" y vuelve a leerlo del disco con lo
   último que haya dejado la consulta.

   El archivo NUNCA se envía a ningún servidor: se lee en el
   propio navegador.

   Cada tablero pide la hoja que le corresponde, así que un
   mismo archivo con varias hojas alimenta todos los tableros.

   Uso:
     DatosDEP.iniciar({
       hoja: "Base Portafolio Actual",
       alCargar: function (filas, info) { ... }
     });
   ============================================================ */
window.DatosDEP = (function () {
  "use strict";

  var BD = "dep-datos", ALM = "enlaces", CLAVE = "excel-central";
  var cfg = null, handle = null, ultimoBuffer = null;

  /* ---------------- almacén del enlace ---------------- */
  function abrirBD() {
    return new Promise(function (ok, no) {
      var r = indexedDB.open(BD, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ALM); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    });
  }
  async function guardarEnlace(h) {
    try { var db = await abrirBD(); db.transaction(ALM, "readwrite").objectStore(ALM).put(h, CLAVE); } catch (e) {}
  }
  async function leerEnlace() {
    try {
      var db = await abrirBD();
      return await new Promise(function (ok) {
        var p = db.transaction(ALM, "readonly").objectStore(ALM).get(CLAVE);
        p.onsuccess = function () { ok(p.result || null); };
        p.onerror = function () { ok(null); };
      });
    } catch (e) { return null; }
  }
  async function borrarEnlace() {
    try { var db = await abrirBD(); db.transaction(ALM, "readwrite").objectStore(ALM).delete(CLAVE); } catch (e) {}
    handle = null;
  }

  var soportaEnlace = typeof window.showOpenFilePicker === "function";

  /* ---------------- lectura ---------------- */
  async function leerDeHandle(h, pedirPermiso) {
    var opt = { mode: "read" };
    var p = await h.queryPermission(opt);
    if (p !== "granted") {
      if (!pedirPermiso) return null;
      p = await h.requestPermission(opt);
      if (p !== "granted") throw new Error("permiso-denegado");
    }
    var f = await h.getFile();
    return { buffer: await f.arrayBuffer(), nombre: f.name, fecha: new Date(f.lastModified) };
  }

  async function usarArchivo(info) {
    ultimoBuffer = info.buffer;
    var libro = await window.LectorXLSX.abrir(info.buffer);
    var i = libro.hojas.findIndex(function (h) { return norm(h) === norm(cfg.hoja); });
    if (i < 0) {
      throw new Error("El archivo no tiene la hoja «" + cfg.hoja + "». Tiene: " + libro.hojas.join(", ") + ".");
    }
    var filas = await libro.filas(i);
    var meta = {
      nombre: info.nombre,
      fecha: info.fecha.toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" }),
      hoja: libro.hojas[i],
      hojas: libro.hojas,
      enlazado: !!handle
    };
    cfg.alCargar(filas, meta);
    return meta;
  }

  function norm(s) {
    return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  }

  /* ---------------- acciones públicas ---------------- */
  async function enlazar() {
    if (!soportaEnlace) { return elegirSuelto(); }
    var h = (await window.showOpenFilePicker({
      multiple: false,
      types: [{ description: "Libro de Excel", accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"] } }]
    }))[0];
    handle = h;
    await guardarEnlace(h);
    return usarArchivo(await leerDeHandle(h, true));
  }

  function elegirSuelto() {
    return new Promise(function (ok, no) {
      var i = document.createElement("input");
      i.type = "file"; i.accept = ".xlsx";
      i.onchange = function () {
        var f = i.files[0]; if (!f) return;
        var fr = new FileReader();
        fr.onload = function () {
          usarArchivo({ buffer: fr.result, nombre: f.name, fecha: new Date(f.lastModified) }).then(ok, no);
        };
        fr.readAsArrayBuffer(f);
      };
      i.click();
    });
  }

  async function actualizar() {
    if (handle) return usarArchivo(await leerDeHandle(handle, true));
    return enlazar();
  }

  async function iniciar(opciones) {
    cfg = opciones;
    if (soportaEnlace) {
      var h = await leerEnlace();
      if (h) {
        handle = h;
        try {
          var info = await leerDeHandle(h, false);   /* sin molestar: solo si ya hay permiso */
          if (info) { await usarArchivo(info); return { estado: "cargado" }; }
          return { estado: "enlazado" };             /* hay enlace, falta un clic */
        } catch (e) { return { estado: "enlazado" }; }
      }
    }
    return { estado: "sin-enlace" };
  }

  return {
    iniciar: iniciar,
    enlazar: enlazar,
    actualizar: actualizar,
    desenlazar: borrarEnlace,
    soportaEnlace: soportaEnlace,
    hojasDelArchivo: async function () {
      if (!ultimoBuffer) return [];
      return (await window.LectorXLSX.abrir(ultimoBuffer)).hojas;
    }
  };
})();
