/* ============================================================
   LECTOR DE EXCEL EN EL NAVEGADOR
   Dirección de Experiencia Presencial · Nueva EPS

   Abre un archivo .xlsx sin ninguna librería externa: un .xlsx
   es un ZIP, y el navegador ya sabe descomprimir. Nada se sube
   a ningún servidor; todo ocurre en el equipo de quien abre la
   página.

   Uso:  var libro = await LectorXLSX.abrir(arrayBuffer);
         libro.hojas            -> ["Base Portafolio Actual", ...]
         libro.ocultas          -> [false, true, ...]
         await libro.filas(0)   -> [{ENCABEZADO: valor, ...}, ...]
         await libro.protegida(0) -> true si la hoja tiene contraseña

   Un archivo cifrado con contraseña no se puede leer: abrir()
   falla con el mensaje "archivo-protegido". Una hoja protegida
   con contraseña tampoco: filas() falla con "hoja-protegida".
   ============================================================ */
window.LectorXLSX = (function () {
  "use strict";

  var td = new TextDecoder();

  /* ---------- lectura del ZIP ---------- */
  function entradas(buf) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf), fin = -1;
    var tope = Math.max(0, buf.byteLength - 66000);
    for (var i = buf.byteLength - 22; i >= tope; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { fin = i; break; }
    }
    if (fin < 0) throw new Error("El archivo no parece un .xlsx válido.");
    var n = dv.getUint16(fin + 10, true), p = dv.getUint32(fin + 16, true), lista = {};
    for (var k = 0; k < n; k++) {
      var ln = dv.getUint16(p + 28, true), le = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true);
      var nombre = td.decode(u8.subarray(p + 46, p + 46 + ln));
      lista[nombre] = { metodo: dv.getUint16(p + 10, true), comprimido: dv.getUint32(p + 20, true), inicio: dv.getUint32(p + 42, true) };
      p += 46 + ln + le + lc;
    }
    return lista;
  }

  async function texto(buf, ent) {
    if (!ent) return "";
    var dv = new DataView(buf);
    var ln = dv.getUint16(ent.inicio + 26, true), le = dv.getUint16(ent.inicio + 28, true);
    var ini = ent.inicio + 30 + ln + le;
    var crudo = buf.slice(ini, ini + ent.comprimido);
    if (ent.metodo === 0) return td.decode(crudo);
    var ds = new DecompressionStream("deflate-raw");
    var w = ds.writable.getWriter(); w.write(new Uint8Array(crudo)); w.close();
    return new Response(ds.readable).text();
  }

  /* ---------- utilidades de XML ---------- */
  function desescapar(s) {
    return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(+d); })
            .replace(/&amp;/g, "&");
  }
  function col(ref) { /* "BC12" -> 54 */
    var m = /^([A-Z]+)/.exec(ref); if (!m) return -1;
    var n = 0, s = m[1];
    for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64);
    return n - 1;
  }

  /* ---------- API ---------- */
  async function abrir(buf) {
    /* un .xlsx cifrado con contraseña ya no es un ZIP sino un
       contenedor de Office (empieza por D0 CF 11 E0) */
    var cab = new Uint8Array(buf.slice(0, 4));
    if (cab[0] === 0xD0 && cab[1] === 0xCF && cab[2] === 0x11 && cab[3] === 0xE0) throw new Error("archivo-protegido");
    var ent = entradas(buf);

    var cadenas = [];
    var ss = await texto(buf, ent["xl/sharedStrings.xml"]);
    if (ss) {
      var sis = ss.match(/<si>[\s\S]*?<\/si>|<si\/>/g) || [];
      cadenas = sis.map(function (s) {
        var ts = s.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || [];
        return desescapar(ts.map(function (t) { return t.replace(/<[^>]+>/g, ""); }).join(""));
      });
    }

    var wb = await texto(buf, ent["xl/workbook.xml"]);
    var rels = await texto(buf, ent["xl/_rels/workbook.xml.rels"]);
    var mapaRel = {};
    (rels.match(/<Relationship[^>]*\/>/g) || []).forEach(function (r) {
      var id = (r.match(/Id="([^"]+)"/) || [])[1];
      var t = (r.match(/Target="([^"]+)"/) || [])[1] || "";
      if (id) mapaRel[id] = t.replace(/^\/?xl\//, "").replace(/^\//, "");
    });
    var hojas = (wb.match(/<sheet [^>]*\/>/g) || []).map(function (s) {
      return {
        nombre: desescapar((s.match(/name="([^"]+)"/) || [])[1] || ""),
        oculta: /state="(hidden|veryHidden)"/.test(s),
        ruta: "xl/" + (mapaRel[(s.match(/r:id="([^"]+)"/) || [])[1]] || "")
      };
    });

    var cache = {};
    async function xmlDe(i) {
      if (!(i in cache)) cache[i] = await texto(buf, ent[hojas[i].ruta]);
      return cache[i];
    }
    /* protegida con contraseña: la protección guarda una clave o su huella */
    function conClave(xml) {
      var m = xml.match(/<sheetProtection[^>]*>/);
      return !!m && /\s(password|hashValue)="/.test(m[0]);
    }
    async function protegida(indice) {
      var i = typeof indice === "number" ? indice : 0;
      return hojas[i] ? conClave(await xmlDe(i)) : false;
    }

    async function filas(indice) {
      var i0 = typeof indice === "number" ? indice : 0, h = hojas[i0];
      if (!h) return [];
      var xml = await xmlDe(i0);
      if (conClave(xml)) throw new Error("hoja-protegida");
      var crudas = xml.match(/<row[^>]*>[\s\S]*?<\/row>/g) || [];
      var datos = crudas.map(function (f) {
        var out = [];
        var cs = f.match(/<c[^>]*\/>|<c[^>]*>[\s\S]*?<\/c>/g) || [];
        cs.forEach(function (c) {
          var ref = (c.match(/ r="([A-Z]+\d+)"/) || [])[1];
          var i = ref ? col(ref) : out.length;
          var tipo = (c.match(/ t="([^"]+)"/) || [])[1];
          var v;
          if (tipo === "inlineStr") {
            v = desescapar((c.match(/<t[^>]*>([\s\S]*?)<\/t>/) || [])[1] || "");
          } else {
            var raw = (c.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
            if (raw === undefined) v = "";
            else if (tipo === "s") v = cadenas[+raw];
            else if (tipo === "b") v = raw === "1" ? "SI" : "NO";
            else v = raw;
          }
          out[i] = v === undefined ? "" : v;
        });
        return out;
      });
      if (!datos.length) return [];
      /* encabezados repetidos (pasa con tablas dinámicas pegadas al
         lado) no deben pisar la columna original: se numeran */
      var vistos = {};
      var enc = (datos[0] || []).map(function (x) {
        var t = String(x == null ? "" : x).trim();
        if (!t) return t;
        var k = t.toUpperCase();
        if (vistos[k]) { vistos[k]++; return t + " (" + vistos[k] + ")"; }
        vistos[k] = 1; return t;
      });
      return datos.slice(1).map(function (f) {
        var o = {};
        for (var i = 0; i < enc.length; i++) if (enc[i]) o[enc[i]] = f[i] == null ? "" : f[i];
        return o;
      });
    }

    return {
      hojas: hojas.map(function (h) { return h.nombre; }),
      ocultas: hojas.map(function (h) { return h.oculta; }),
      filas: filas, protegida: protegida
    };
  }

  return { abrir: abrir };
})();
