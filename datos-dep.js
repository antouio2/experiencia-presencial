/* ============================================================
   CONEXIÓN A LOS ARCHIVOS DE DATOS
   Dirección de Experiencia Presencial · Nueva EPS

   Dos formas de alimentar un tablero:

   1. ARCHIVO COMPLETO (el centralizado). Se carga una vez y
      sirve a TODOS los tableros: cada uno busca sus hojas por
      nombre o, si cambió el nombre, por sus columnas.

   2. ARCHIVO SOLO PARA ESTE TABLERO. Cualquier Excel con la
      misma estructura de tablas. Siempre pregunta qué hoja (u
      hojas) usar.

   Nunca se lee una hoja protegida con contraseña ni un archivo
   cifrado. El archivo no se envía a ningún servidor: se lee en
   el navegador y solo se recuerda dónde está (por equipo y por
   navegador).

   Uso:
     DatosDEP.iniciar({
       clave: "requerimientos",
       hojas: [
         { id: "actual", etiqueta: "Requerimientos del año",
           nombres: ["Tabla requerimientos 2026"],      // cómo suele llamarse
           columnas: ["CERRADO/PENDIENTE", "INDICADOR DEP"], // con qué se reconoce
           requerida: true },
         { id: "historico", ..., requerida: false }
       ],
       alCargar: function (tablas, meta) { tablas.actual -> filas },
       alPedirHojas: function (pedido) { ... }
     });
   ============================================================ */
window.DatosDEP = (function () {
  "use strict";

  var BD = "dep-datos", ALM = "enlaces", CENTRAL = "excel-central";
  var cfg = null, handle = null, libro = null, info = null, origen = null, elegidas = {};

  function norm(s) {
    return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function clavePropia() { return "excel-" + cfg.clave; }
  function llaveOrigen() { return "dep-origen-" + cfg.clave; }
  function llaveHoja(id, org) { return "dep-hoja-" + cfg.clave + "-" + id + "-" + org; }

  /* ---------------- almacén de enlaces ---------------- */
  function abrirBD() {
    return new Promise(function (ok, no) {
      var r = indexedDB.open(BD, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ALM); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    });
  }
  async function guardar(clave, h) {
    try { var db = await abrirBD(); db.transaction(ALM, "readwrite").objectStore(ALM).put(h, clave); } catch (e) {}
  }
  async function leer(clave) {
    try {
      var db = await abrirBD();
      return await new Promise(function (ok) {
        var p = db.transaction(ALM, "readonly").objectStore(ALM).get(clave);
        p.onsuccess = function () { ok(p.result || null); };
        p.onerror = function () { ok(null); };
      });
    } catch (e) { return null; }
  }
  async function borrar(clave) {
    try { var db = await abrirBD(); db.transaction(ALM, "readwrite").objectStore(ALM).delete(clave); } catch (e) {}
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

  function elegirSuelto() {
    return new Promise(function (ok, no) {
      var i = document.createElement("input");
      i.type = "file"; i.accept = ".xlsx";
      i.onchange = function () {
        var f = i.files[0]; if (!f) return no(new Error("cancelado"));
        f.arrayBuffer().then(function (b) { ok({ buffer: b, nombre: f.name, fecha: new Date(f.lastModified) }); }, no);
      };
      i.click();
    });
  }
  async function elegirArchivo() {
    if (!soportaEnlace) return { info: await elegirSuelto(), h: null };
    var h = (await window.showOpenFilePicker({
      multiple: false,
      types: [{ description: "Libro de Excel", accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"] } }]
    }))[0];
    return { info: await leerDeHandle(h, true), h: h };
  }

  /* ---------------- hojas ---------------- */
  function encabezadosDe(filas) {
    var s = {}; if (filas[0]) Object.keys(filas[0]).forEach(function (k) { s[norm(k)] = 1; });
    return s;
  }
  function faltantes(filas, req) {
    var enc = encabezadosDe(filas);
    return (req.columnas || []).filter(function (c) { return !enc[norm(c)]; });
  }
  /* reconoce la hoja: la que quedó guardada, luego por nombre */
  function porNombre(req, org) {
    var cand = [lsGet(llaveHoja(req.id, org))].concat(req.nombres || []).filter(Boolean);
    for (var k = 0; k < cand.length; k++) {
      var i = libro.hojas.findIndex(function (h) { return norm(h) === norm(cand[k]); });
      if (i >= 0) return i;
    }
    return -1;
  }
  /* ...y si no, por sus columnas (el nombre de la hoja pudo cambiar) */
  async function porColumnas(req, usadas) {
    for (var i = 0; i < libro.hojas.length; i++) {
      if (libro.ocultas[i] || usadas.indexOf(i) >= 0) continue;
      try {
        if (await libro.protegida(i)) continue;
        var f = await libro.filas(i);
        if (f.length && !faltantes(f, req).length) return i;
      } catch (e) {}
    }
    return -1;
  }

  async function cargarHojas(mapa) {
    var tablas = {}, nombres = {};
    for (var k = 0; k < cfg.hojas.length; k++) {
      var req = cfg.hojas[k], i = mapa[req.id];
      if (i == null || i < 0) { if (req.requerida) throw new Error("Falta elegir la hoja de " + req.etiqueta + "."); continue; }
      var hoja = libro.hojas[i], f;
      try { f = await libro.filas(i); }
      catch (e) {
        if (e.message === "hoja-protegida") throw new Error("La hoja «" + hoja + "» está protegida con contraseña y no se puede cargar.");
        throw e;
      }
      var falta = faltantes(f, req);
      if (falta.length) throw new Error("La hoja «" + hoja + "» no tiene la estructura esperada. Le faltan: " + falta.join(", ") + ".");
      tablas[req.id] = f; nombres[req.id] = hoja;
    }
    for (var id in nombres) lsSet(llaveHoja(id, origen), nombres[id]);
    elegidas = nombres;
    cfg.alCargar(tablas, meta());
    return { estado: "cargado" };
  }

  function meta() {
    return {
      nombre: info.nombre,
      fecha: info.fecha.toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" }),
      hojas: Object.keys(elegidas).map(function (k) { return elegidas[k]; }),
      origen: origen, enlazado: !!handle
    };
  }

  /* pedido para la pantalla de elección de hojas */
  async function pedir(sugeridas, motivo) {
    var prot = [];
    for (var i = 0; i < libro.hojas.length; i++) {
      try { prot.push(await libro.protegida(i)); } catch (e) { prot.push(false); }
    }
    cfg.alPedirHojas({
      motivo: motivo,
      archivo: info.nombre,
      hojas: libro.hojas.map(function (h, i) { return { nombre: h, oculta: libro.ocultas[i], protegida: prot[i] }; })
        .filter(function (h) { return !h.oculta; }),
      necesita: cfg.hojas.map(function (r) { return { id: r.id, etiqueta: r.etiqueta, requerida: r.requerida, sugerida: sugeridas[r.id] }; })
    });
    return { estado: "elegir-hojas" };
  }

  async function abrirLibro(i) {
    info = i;
    try { libro = await window.LectorXLSX.abrir(i.buffer); }
    catch (e) {
      libro = null;
      if (e.message === "archivo-protegido") throw new Error("El archivo está protegido con contraseña. Quite la contraseña o use otro archivo.");
      throw e;
    }
  }

  /* resuelve hojas solas; pregunta solo si hace falta (o si se pidió) */
  async function resolver(preguntar) {
    var mapa = {}, sug = {}, usadas = [], falta = false;
    for (var k = 0; k < cfg.hojas.length; k++) {
      var req = cfg.hojas[k], i = porNombre(req, origen);
      if (i < 0) i = await porColumnas(req, usadas);
      if (i >= 0) { mapa[req.id] = i; sug[req.id] = libro.hojas[i]; usadas.push(i); }
      else if (req.requerida) falta = true;
    }
    if (falta) {
      var sin = cfg.hojas.filter(function (r) { return r.requerida && !(r.id in mapa); })
        .map(function (r) { return "«" + r.etiqueta + "»"; }).join(", ");
      throw new Error("El archivo no tiene la hoja de " + sin + ". Enlace el archivo de datos centralizado.");
    }
    return cargarHojas(mapa);
  }

  /* ---------------- acciones públicas ---------------- */
  /* archivo completo: queda para todos los tableros */
  async function cargarCompleto() {
    var r = await elegirArchivo();
    await abrirLibro(r.info);
    handle = r.h; origen = "central";
    if (r.h) await guardar(CENTRAL, r.h);
    /* todos los tableros vuelven a leer del archivo completo */
    try {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf("dep-origen-") === 0 || /^dep-hoja-.*-central$/.test(k)) localStorage.removeItem(k);
      });
    } catch (e) {}
    return resolver(false);
  }

  /* archivo solo para este tablero: siempre pregunta las hojas */
  async function cargarPropio() {
    var r = await elegirArchivo();
    await abrirLibro(r.info);
    handle = r.h; origen = "propio";
    if (r.h) await guardar(clavePropia(), r.h);
    lsSet(llaveOrigen(), "propio");
    return resolver(true);
  }

  async function confirmarHojas(sel) {
    if (!libro) throw new Error("Primero hay que cargar el archivo.");
    var mapa = {};
    Object.keys(sel).forEach(function (id) {
      var i = libro.hojas.indexOf(sel[id]);
      if (i >= 0) mapa[id] = i;
    });
    return cargarHojas(mapa);
  }

  async function actualizar() {
    if (handle) { await abrirLibro(await leerDeHandle(handle, true)); return resolver(false); }
    return origen === "propio" ? cargarPropio() : cargarCompleto();
  }

  async function desconectar() {
    if (origen === "propio") { await borrar(clavePropia()); lsSet(llaveOrigen(), null); }
    else await borrar(CENTRAL);
    cfg.hojas.forEach(function (r) { lsSet(llaveHoja(r.id, origen || "central"), null); });
    handle = null; libro = null; info = null; elegidas = {};
  }

  async function iniciar(opciones) {
    cfg = opciones;
    if (!soportaEnlace) return { estado: "sin-enlace" };
    var prop = await leer(clavePropia()), cen = await leer(CENTRAL);
    /* un único archivo alimenta todos los tableros: si este equipo recordaba uno
       independiente de antes, se olvida para que no reemplace al central */
    if (prop) { await borrar(clavePropia()); cfg.hojas.forEach(function (r) { lsSet(llaveHoja(r.id, "propio"), null); }); }
    lsSet(llaveOrigen(), null);
    if (cen) { handle = cen; origen = "central"; }
    if (!handle) return { estado: "sin-enlace" };
    try {
      var i = await leerDeHandle(handle, false);      /* sin molestar: solo si ya hay permiso */
      if (!i) return { estado: "enlazado", origen: origen };
      await abrirLibro(i);
      return await resolver(false);
    } catch (e) { return { estado: "enlazado", origen: origen, error: e.message }; }
  }

  return {
    iniciar: iniciar,
    cargarCompleto: cargarCompleto,
    cargarPropio: cargarPropio,
    confirmarHojas: confirmarHojas,
    actualizar: actualizar,
    desconectar: desconectar,
    soportaEnlace: soportaEnlace,
    origen: function () { return origen; },
    hojasElegidas: function () { return Object.assign({}, elegidas); }
  };
})();
