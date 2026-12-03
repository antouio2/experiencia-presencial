/* ============================================================
   CONEXIÓN AL ARCHIVO DE DATOS
   Dirección de Experiencia Presencial · Nueva EPS

   Se enlaza UNA SOLA VEZ al Excel centralizado (el que OneDrive
   sincroniza desde SharePoint). A partir de ahí basta pulsar
   "Actualizar" y vuelve a leerlo del disco con lo último que
   haya dejado la consulta.

   El archivo NUNCA se envía a ningún servidor: se lee en el
   propio navegador, y lo único que se guarda es dónde está.

   Un mismo archivo con varias hojas alimenta todos los
   tableros: cada tablero pide la hoja que le corresponde y,
   si no la encuentra, deja elegirla de una lista.

   El enlace es por equipo y por navegador: cada persona lo
   hace una vez en el suyo.

   Uso:
     DatosDEP.iniciar({
       clave: "portafolio",                 // identifica al tablero
       hojaPorDefecto: "Base Portafolio Actual",
       alCargar: function (filas, info) { ... },
       alPedirHoja: function (hojas) { ... } // opcional
       archivo: "excel-requerimientos",     // opcional: enlace propio
       sinPreguntar: true                   // opcional: no pide hoja si
     });                                    //   ya está la esperada

   Si el tablero necesita leer otra hoja del mismo libro (por
   ejemplo la del año anterior) usa DatosDEP.filasDe("Nombre").
   ============================================================ */
window.DatosDEP = (function () {
  "use strict";

  var BD = "dep-datos", ALM = "enlaces", CLAVE_CENTRAL = "excel-central";
  var cfg = null, handle = null, libro = null, infoArchivo = null, hojaActual = null, preguntar = false;

  function norm(s) {
    return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  }
  /* por defecto todos los tableros comparten el archivo central; un
     tablero puede tener su propio enlace mientras sus datos no estén ahí */
  function claveArchivo() { return (cfg && cfg.archivo) || CLAVE_CENTRAL; }
  function llaveHoja() { return "dep-hoja-" + (cfg && cfg.clave ? cfg.clave : "x"); }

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
    try { var db = await abrirBD(); db.transaction(ALM, "readwrite").objectStore(ALM).put(h, claveArchivo()); } catch (e) {}
  }
  async function leerEnlace() {
    try {
      var db = await abrirBD();
      return await new Promise(function (ok) {
        var p = db.transaction(ALM, "readonly").objectStore(ALM).get(claveArchivo());
        p.onsuccess = function () { ok(p.result || null); };
        p.onerror = function () { ok(null); };
      });
    } catch (e) { return null; }
  }
  async function desconectar() {
    try { var db = await abrirBD(); db.transaction(ALM, "readwrite").objectStore(ALM).delete(claveArchivo()); } catch (e) {}
    try { localStorage.removeItem(llaveHoja()); } catch (e) {}
    handle = null; libro = null; infoArchivo = null; hojaActual = null;
  }

  var soportaEnlace = typeof window.showOpenFilePicker === "function";

  /* ---------------- lectura del archivo ---------------- */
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

  function meta() {
    return {
      nombre: infoArchivo.nombre,
      fecha: infoArchivo.fecha.toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" }),
      hoja: hojaActual,
      hojas: libro.hojas.slice(),
      enlazado: !!handle
    };
  }

  /* Elige la hoja. Al conectar un archivo nuevo SIEMPRE pregunta,
     porque es el único momento en que tiene sentido hacerlo. Al
     actualizar usa la que quedó guardada, sin molestar. */
  async function entregar() {
    var guardada = null;
    try { guardada = localStorage.getItem(llaveHoja()); } catch (e) {}
    var candidatas = [guardada, cfg.hojaPorDefecto].filter(Boolean);
    var i = -1;
    for (var k = 0; k < candidatas.length && i < 0; k++) {
      i = libro.hojas.findIndex(function (h) { return norm(h) === norm(candidatas[k]); });
    }
    var hayQuePreguntar = (preguntar && libro.hojas.length > 1 && !(cfg.sinPreguntar && i >= 0)) || i < 0;
    preguntar = false;
    if (hayQuePreguntar && cfg.alPedirHoja) {
      cfg.alPedirHoja(libro.hojas.slice(), i >= 0 ? libro.hojas[i] : null);
      return { estado: "elegir-hoja" };
    }
    if (i < 0) throw new Error("El archivo no tiene la hoja «" + cfg.hojaPorDefecto + "». Tiene: " + libro.hojas.join(", ") + ".");
    hojaActual = libro.hojas[i];
    try { localStorage.setItem(llaveHoja(), hojaActual); } catch (e) {}
    cfg.alCargar(await libro.filas(i), meta());
    return { estado: "cargado" };
  }

  async function usarArchivo(info) {
    infoArchivo = info;
    libro = await window.LectorXLSX.abrir(info.buffer);
    return entregar();
  }

  async function usarHoja(nombre) {
    if (!libro) throw new Error("Primero hay que conectar el archivo.");
    var i = libro.hojas.findIndex(function (h) { return norm(h) === norm(nombre); });
    if (i < 0) throw new Error("Esa hoja ya no está en el archivo.");
    hojaActual = libro.hojas[i];
    try { localStorage.setItem(llaveHoja(), hojaActual); } catch (e) {}
    cfg.alCargar(await libro.filas(i), meta());
    return { estado: "cargado" };
  }

  /* ---------------- acciones públicas ---------------- */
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

  async function enlazar() {
    if (!soportaEnlace) return elegirSuelto();
    var h = (await window.showOpenFilePicker({
      multiple: false,
      types: [{ description: "Libro de Excel", accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"] } }]
    }))[0];
    handle = h;
    await guardarEnlace(h);
    try { localStorage.removeItem(llaveHoja()); } catch (e) {}   /* archivo nuevo, hoja nueva */
    preguntar = true;
    return usarArchivo(await leerDeHandle(h, true));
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
          if (info) return await usarArchivo(info);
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
    usarHoja: usarHoja,
    desconectar: desconectar,
    soportaEnlace: soportaEnlace,
    hojas: function () { return libro ? libro.hojas.slice() : []; },
    filasDe: async function (nombre) {
      if (!libro) return null;
      var i = libro.hojas.findIndex(function (h) { return norm(h) === norm(nombre); });
      return i < 0 ? null : await libro.filas(i);
    },
    hojaActual: function () { return hojaActual; }
  };
})();
