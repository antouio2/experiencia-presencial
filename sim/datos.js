/* ============================================================
   DATOS DEL SIMULADOR
   Recibe las tablas del archivo de datos centralizado (las lee
   datos-dep.js, igual que en los tableros) y arma la ficha de
   cada oficina: capacidad, portafolio, catálogo, novedades y la
   tabla de sillas, de donde salen las visitas por hora.
   ============================================================ */
window.DatosSim = (function () {
  "use strict";
  var D = { n: function (x) { return n(x); } };

  var CAP_DIA = 71;          /* atenciones por asesor de planta al día (informe de capacidad) */
  /* oficinas propias. Los POD quedan por fuera: funcionan en espacios de terceros (IPS, alcaldías),
     según la guía GOM-GU-05, así que la Dirección no decide sus puestos ni sus sillas */
  var MODELOS = ["OAA", "PAF", "PAA-R", "PAA"];

  function n(s) {
    return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toUpperCase().replace(/\s+/g, " ").trim();
  }
  function num(v) {
    if (v === null || v === undefined || v === "") return null;
    if (typeof v === "number") return isFinite(v) ? v : null;
    var s = String(v).trim().replace(/\s/g, "");
    if (!s || /^(SD|N\/A|NA|-|#N\/D|#N\/A)$/i.test(s)) return null;
    if (/^-?\d+(\.\d+)?(e-?\d+)?$/i.test(s)) return parseFloat(s);
    if (/^-?\d{1,3}(\.\d{3})*(,\d+)?$/.test(s)) return parseFloat(s.replace(/\./g, "").replace(",", "."));
    if (/^-?\d+,\d+$/.test(s)) return parseFloat(s.replace(",", "."));
    return null;
  }
  /* minutos desde una hora de Excel (fracción del día) o un texto hh:mm:ss */
  function minutos(v) {
    if (v === null || v === undefined || v === "") return null;
    var s = String(v).trim();
    var m = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (m) return +m[1] * 60 + +m[2] + (m[3] ? +m[3] / 60 : 0);
    var x = num(v);
    if (x === null) return null;
    return x < 2 ? x * 1440 : null;
  }
  function campo(fila, mapa, claves) {
    for (var i = 0; i < claves.length; i++) {
      var k = mapa[claves[i]];
      if (k !== undefined && fila[k] !== undefined && fila[k] !== "") return fila[k];
    }
    return "";
  }
  function mapaDe(fila) {
    var m = {};
    Object.keys(fila || {}).forEach(function (k) { var c = n(k); if (!(c in m)) m[c] = k; });
    return m;
  }
  function tiene(m, claves) { return claves.every(function (c) { return c in m; }); }

  /* ---------- horario del portafolio -> tramos en minutos del día ---------- */
  function horario(txt) {
    var s = String(txt || "").toLowerCase().replace(/\s+/g, " ");
    if (!/\d/.test(s)) return null;
    var i0 = s.search(/\d/);
    var resto = s.slice(i0);
    var md = resto.search(/(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado)/);
    var seg = md >= 0 ? resto.slice(0, md) : resto;
    seg = seg.replace(/12:00 m\b/g, "12:00 pm");
    var re = /(\d{1,2})(?::(\d{2}))?\s*(am|pm|m\b)?/g, t, out = [], prev = null;
    while ((t = re.exec(seg))) {
      var hh = +t[1], mm = +(t[2] || 0), ap = t[3];
      if (ap === "pm" && hh < 12) hh += 12;
      if (!ap && prev !== null && hh < prev / 60 && hh < 12) hh += 12;
      if (hh >= 20) hh -= 12;
      var v = hh * 60 + mm;
      if (prev !== null && v <= prev && hh < 12) v += 720;
      out.push(v); prev = v;
    }
    var iv = [];
    for (var i = 0; i + 1 < out.length; i += 2) if (out[i + 1] > out[i]) iv.push([out[i], out[i + 1]]);
    return iv.length ? iv : null;
  }

  /* ---------- tablas que entrega DatosDEP (archivo de datos centralizado) ---------- */
  var HOJAS = [
    { id: "cap", etiqueta: "Capacidad operativa", nombres: ["Tabla capacidad operativa"], columnas: ["NombreOficina", "Total Visitas Efectivas", "Asesores_Planta"], requerida: true },
    { id: "port", etiqueta: "Portafolio", nombres: ["Tabla Portafolio"], columnas: ["CODIGO_DANE", "TOTAL POBLACION ACTIVA", "HORARIO"], requerida: true },
    { id: "cat", etiqueta: "Catálogo de oficinas", nombres: ["Tabla catálogo oficinas"], columnas: ["ID Oficina", "Nombre Oficina"], requerida: false },
    { id: "nov", etiqueta: "Novedades", nombres: ["Tabla novedades"], columnas: ["Novedad", "NombreOficina"], requerida: false },
    { id: "sil", etiqueta: "Sillas y tándems", nombres: ["Tabla sillas y tándems"], columnas: ["Oficina", "Visitas 8:00", "Tándems con promesa de 15 min"], requerida: false }
  ];
  function desdeTablas(T, meta) {
    var h = function (f, nom) { return f && f.length ? { nombre: nom, filas: f, mapa: mapaDe(f[0]) } : null; };
    var c = h(T.cap, "capacidad"); if (c) c.conMes = "MES" in c.mapa;
    var H = { cap: c && c.conMes ? [c] : [], port: h(T.port, "portafolio"), cat: h(T.cat, "catálogo"), nov: h(T.nov, "novedades"), sil: h(T.sil, "sillas") };
    if (!H.cap.length) throw new Error("La hoja de capacidad operativa no tiene la columna Mes.");
    var D0 = armar(H, meta ? [meta.nombre] : []); D0.meta = meta || {}; return D0;
  }

  /* nombre sin tildes, espacios ni signos: las tablas escriben distinto los guiones */
  function llave(s) { return n(s).replace(/A[“‘]/g, "N").replace(/[^A-Z0-9]/g, ""); }
  function perfiles(H) {
    var P = {}; if (!H) return P; var m = H.mapa;
    H.filas.forEach(function (r) {
      var of = String(campo(r, m, ["OFICINA"]) || "").trim(); if (!of || /INTERNO/.test(n(campo(r, m, ["TIPO DE REGISTRO"])))) return;
      var x = { vis: [], esp: [] };
      for (var h = 7; h <= 17; h++) { x.vis.push(num(campo(r, m, ["VISITAS " + h + ":00"])) || 0); x.esp.push(num(campo(r, m, ["ESPERA " + h + ":00 (MIN)"]))); }
      x.dia = num(campo(r, m, ["VISITAS AL DIA"])); x.max = num(campo(r, m, ["MAXIMO DE VISITAS EN UNA HORA"])); x.hora = num(campo(r, m, ["HORA DE MAYOR VOLUMEN"])); x.espMax = num(campo(r, m, ["ESPERA PROMEDIO EN ESA HORA (MIN)"]));
      x.tMax = num(campo(r, m, ["TANDEMS SEGUN EL MAXIMO DE VISITAS EN UNA HORA"])); x.tEsp = num(campo(r, m, ["TANDEMS SEGUN LA ESPERA DE ESA HORA"]));
      x.t = { 15: num(campo(r, m, ["TANDEMS CON PROMESA DE 15 MIN"])), 20: num(campo(r, m, ["TANDEMS CON PROMESA DE 20 MIN"])), 30: num(campo(r, m, ["TANDEMS CON PROMESA DE 30 MIN"])) };
      if (x.vis.some(function (v) { return v > 0; })) P[llave(of)] = x;
    });
    return P;
  }

  /* ---------- armado de las fichas ---------- */
  function armar(H, nombres) {
    var porId = {}, lista = [];

    /* 1. capacidad, mes a mes */
    H.cap.forEach(function (h) {
      var m = h.mapa;
      h.filas.forEach(function (r) {
        var mes = h.conMes ? num(r[m.MES]) : h.mesHoja;
        var nom = String(campo(r, m, ["NOMBREOFICINA"]) || "").trim();
        if (!mes || !nom) return;
        var id = String(campo(r, m, ["ID_DIGITURNO", "ID_DIGITURNO_NEW", "ID_DIGITURNO_OLD"]) || "").trim() || ("N:" + n(nom));
        var o = porId[id];
        if (!o) {
          o = porId[id] = { id: id, nombre: nom, tipo: "", regional: "", zonal: "", depto: "", muni: "", dane: "", meses: {} };
          lista.push(o);
        }
        var tipo = n(campo(r, m, ["TIPO"]));
        o.nombre = nom;
        if (tipo && tipo !== "SD") o.tipo = tipo;
        o.regional = String(campo(r, m, ["REGIONAL"]) || o.regional).trim();
        o.zonal = String(campo(r, m, ["ZONAL"]) || o.zonal).trim();
        o.depto = String(campo(r, m, ["DEPARTAMENTO"]) || o.depto).trim();
        o.muni = String(campo(r, m, ["MUNICIPIO"]) || o.muni).trim();
        var dn = num(campo(r, m, ["DANE"]));
        if (dn) o.dane = String(Math.round(dn));
        o.meses[mes] = {
          vis: num(campo(r, m, ["TOTAL VISITAS EFECTIVAS"])),
          dia: num(campo(r, m, ["PROMEDIO DIA"])),
          ases: num(campo(r, m, ["ASESORES_EN_OAA"])),
          planta: num(campo(r, m, ["ASESORES_PLANTA"])),
          cap: num(campo(r, m, ["CAPACIDAD_MES"])),
          uso: num(campo(r, m, ["%CAPACIDAD_USO"])),
          espera: minutos(campo(r, m, ["PROMEDIO DE ESPERA EN SALA"])),
          en15: num(campo(r, m, ["PROMEDIO DE 15 MINUTOS"])),
          disp: num(campo(r, m, ["DISPONIBILIDAD OPERATIVA"])),
          med: String(campo(r, m, ["MEDICION"]) || "").trim(),
          estado: String(campo(r, m, ["ESTADO", "ESTADO PORTAFOLIO"]) || "").trim()
        };
      });
    });

    /* 2. portafolio: municipios y puntos */
    var muni = {}, portAnt = {}, portNue = {}, ait = [];
    if (H.port) {
      var pm = H.port.mapa;
      H.port.filas.forEach(function (r) {
        var dn = num(campo(r, pm, ["CODIGO_DANE", "CODIGO_DANE_1"]));
        if (!dn) return;
        var d = String(Math.round(dn));
        var mu = muni[d] || (muni[d] = {
          dane: d,
          muni: String(campo(r, pm, ["MUNICIPIO", "MUNICIPIO POBLACION"]) || "").trim(),
          depto: String(campo(r, pm, ["DEPARTAMENTO_NEPS", "DEPARTAMENTO POBLACION"]) || "").trim(),
          regional: String(campo(r, pm, ["REGIONAL_NEPS"]) || "").trim(),
          zonal: String(campo(r, pm, ["ZONAL_NEPS"]) || "").trim(),
          provincia: String(campo(r, pm, ["PROVINCIA"]) || "").trim(),
          afi: num(campo(r, pm, ["TOTAL POBLACION ACTIVA"])) || 0,
          pob: num(campo(r, pm, ["POBLACION DANE_2025", "POBLACION DANE"])),
          rc: num(campo(r, pm, ["POBLACION RC"])) || 0,
          rs: num(campo(r, pm, ["POBLACION RS"])) || 0,
          ind: num(campo(r, pm, ["TOTAL POBLACION INDIGENA ACTIVA"])) || 0,
          lat: num(campo(r, pm, ["LATITUD"])), lon: num(campo(r, pm, ["LONGITUD"])),
          clasif: String(campo(r, pm, ["CLASIFICACION_TERRITORIAL"]) || "").trim()
        });
        /* el portafolio reparte los afiliados del municipio entre sus puntos: el total es la suma de sus filas */
        var parte = num(campo(r, pm, ["TOTAL POBLACION ACTIVA"])) || 0; mu.filasP = (mu.filasP || 0) + 1;
        if (mu.filasP > 1) { mu.afi += parte; mu.rc += num(campo(r, pm, ["POBLACION RC"])) || 0; mu.rs += num(campo(r, pm, ["POBLACION RS"])) || 0; mu.ind += num(campo(r, pm, ["TOTAL POBLACION INDIGENA ACTIVA"])) || 0; mu.pob = (mu.pob || 0) + (num(campo(r, pm, ["POBLACION DANE_2025", "POBLACION DANE"])) || 0); }
        var mod = n(campo(r, pm, ["ESTADO ACTUAL (OAA,PAF,PAA,CNP)"]));
        var rol = function (k) { return num(campo(r, pm, [k])) || 0; };
        var si = function (k) { var v = n(campo(r, pm, [k])); return v && !/^(-|N\/A|0|NO|NONE)$/.test(v) ? 1 : 0; };
        var p = {
          dane: d, modelo: mod, afi: parte,
          nombre: String(campo(r, pm, ["NOMBRE_DIGITURNO"]) || "").trim(),
          horario: String(campo(r, pm, ["HORARIO"]) || "").replace(/\s+/g, " ").trim(),
          estado: String(campo(r, pm, ["ESTADO"]) || "").trim(),
          regimen: String(campo(r, pm, ["REGIMEN"]) || "").trim(),
          roles: {
            trad: rol("ASESOR TRADICIONAL"),
            supCom: rol("ASESOR DE SERVICIO AL CLIENTE SUPERNUMERARIO - COMUNITARIO"),
            supTrad: rol("SUPERNUMERARIO TRADICIONAL"),
            anfitrion: rol("ANFITRION"),
            promotor: rol("PROMOTOR"),
            indigena: rol("ASESOR INDIGENA")
          },
          coordZonal: si("COORDINADOR (ZONAL - OFICINA)"),
          coordSub: si("COORDINADOR SUBSIDIDADO")
        };
        [["ID_DIGITURNO ANTIGUO", portAnt], ["ID_DIGITURNO NUEVO", portNue]].forEach(function (x) {
          var v = String(campo(r, pm, [x[0]]) || "").trim();
          if (v && v !== "-") (x[1][v] || (x[1][v] = [])).push(p);
        });
        (mu.puntos || (mu.puntos = [])).push(p);
        if (mod === "A-IT") ait.push(mu);
      });
    }

    /* 3. catálogo */
    var catPorId = {};
    if (H.cat) {
      var cm = H.cat.mapa, kT = null, kTi = null, kTb = null, kP = null, kPi = null, kPob = null, kInf = null, kTipo = null;
      Object.keys(cm).forEach(function (k) {
        if (/TANDEMS/.test(k) && /ACTUAL/.test(k)) kT = cm[k];
        else if (/TANDEMS/.test(k) && /IDEAL/.test(k)) kTi = cm[k];
        else if (/TANDEMS/.test(k) && /BUENO/.test(k)) kTb = cm[k];
        else if (/PUESTOS/.test(k) && /ACTUAL/.test(k)) kP = cm[k];
        else if (/PUESTOS/.test(k) && /IDEAL/.test(k)) kPi = cm[k];
        else if (k === "POBLACION AFILIADA") kPob = cm[k];
        else if (/^ESTADO INFRAESTRUCTURA/.test(k)) kInf = cm[k];
        else if (k === "TIPO") kTipo = cm[k];
      });
      H.cat.filas.forEach(function (r) {
        var id = String(r[cm["ID OFICINA"]] || "").trim();
        if (!id || id === "CNP") return;
        catPorId[id] = {
          tandems: kT ? num(r[kT]) : null, tandemsIdeal: kTi ? num(r[kTi]) : null, tandemsBuenos: kTb ? num(r[kTb]) : null,
          puestos: kP ? num(r[kP]) : null, puestosIdeal: kPi ? num(r[kPi]) : null,
          afi: kPob ? num(r[kPob]) : null, infra: kInf ? String(r[kInf] || "").trim() : "",
          tipo: kTipo ? n(r[kTipo]) : ""
        };
      });
    }

    /* 4. novedades por oficina */
    var nov = {};
    if (H.nov) {
      var nm = H.nov.mapa;
      H.nov.filas.forEach(function (r) {
        var k = n(campo(r, nm, ["NOMBREOFICINA"]));
        if (!k) return;
        var t = String(campo(r, nm, ["NOVEDAD"]) || "Otra").replace(/_/g, " ").trim();
        var o = nov[k] || (nov[k] = { total: 0, tipos: {} });
        o.total++; o.tipos[t] = (o.tipos[t] || 0) + 1;
      });
    }

    var PER = perfiles(H.sil);

    /* 5. ficha de cada oficina */
    var ultimoMes = 0;
    lista.forEach(function (o) { Object.keys(o.meses).forEach(function (k) { if (+k > ultimoMes) ultimoMes = +k; }); });
    var oficinas = [];
    lista.forEach(function (o) {
      /* el Id_Digiturno del informe es el antiguo; el nuevo solo si coincide el municipio */
      var cand = (portAnt[o.id] || []).concat(portNue[o.id] || []);
      var p = cand.filter(function (x) { return x.dane === o.dane && D.n(x.nombre) === D.n(o.nombre); })[0] ||
              cand.filter(function (x) { return x.dane === o.dane; })[0] || null;
      var c = catPorId[o.id] || null;
      if (!o.tipo || o.tipo === "SD") o.tipo = (c && c.tipo && c.tipo !== "CNP" ? c.tipo : "") || (p ? p.modelo : "");
      if (MODELOS.indexOf(o.tipo) < 0) return;
      var meses = Object.keys(o.meses).map(Number).filter(function (k) { return o.meses[k].vis; }).sort(function (a, b) { return a - b; });
      var ult = meses.slice(-3), M = ult.map(function (k) { return o.meses[k]; });
      var prom = function (k) { var v = M.map(function (x) { return x[k]; }).filter(function (x) { return x !== null && x !== undefined; }); return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; };
      var u = M.length ? M[M.length - 1] : {};
      var mu = muni[o.dane] || null;
      var iv = horario(p && p.horario);
      o.portafolio = p; o.catalogo = c; o.municipio = mu;
      o.mesesUsados = ult;
      o.visMes = prom("vis"); o.visDia = prom("dia"); o.ases = prom("ases"); o.planta = prom("planta");
      o.espera = prom("espera"); o.en15 = prom("en15"); o.disp = prom("disp");
      o.dias = (o.visMes && o.visDia) ? o.visMes / o.visDia : null;
      o.usoUlt = u.uso != null ? u.uso : null; o.medUlt = u.med || ""; o.mesUlt = ult.length ? ult[ult.length - 1] : null;
      o.horario = p ? p.horario : ""; o.tramos = iv;
      o.jornada = iv ? iv.reduce(function (a, x) { return a + x[1] - x[0]; }, 0) / 60 : null;
      o.apertura = iv ? iv[0][0] : null;
      o.novedades = nov[n(o.nombre)] || null;
      o.perfil = PER[llave(o.nombre)] || null;
      o.pausa = iv && iv.length > 1 ? { ini: iv[0][1], fin: iv[1][0] } : null;
      o.rs = /(^|[\s-])RS([\s-]|$)/.test(n(o.nombre));
      /* afiliados que atiende la oficina */
      var afi = null, base = "";
      if (mu && mu.afi) {
        var np = mu.filasP || 1; afi = p && p.afi ? p.afi : mu.afi / np;
        base = np > 1 ? "los del municipio repartidos entre sus " + np + " puntos, como los trae el portafolio" : "todos los del municipio";
      } else if (c && c.afi) { afi = c.afi; base = "catálogo de oficinas"; }
      o.afi = afi; o.afiBase = base;
      oficinas.push(o);
    });
    oficinas.sort(function (a, b) { return a.depto.localeCompare(b.depto) || a.nombre.localeCompare(b.nombre); });

    /* tasa de visitas por departamento (para el asesor itinerante) */
    var tasaDep = {}, durDep = {};
    var porDep = {};
    oficinas.forEach(function (o) {
      if (!o.visMes || !o.municipio) return;
      var d = n(o.depto), g = porDep[d] || (porDep[d] = { vis: 0, dane: {}, afi: 0, jornadas: [] });
      g.vis += o.visMes;
      if (!g.dane[o.dane]) { g.dane[o.dane] = 1; g.afi += o.municipio.afi || 0; }
      if (o.jornada) g.jornadas.push(o.jornada);
    });
    Object.keys(porDep).forEach(function (d) {
      var g = porDep[d];
      tasaDep[d] = g.afi ? g.vis / g.afi * 10000 : null;
      var j = g.jornadas.sort(function (a, b) { return a - b; });
      durDep[d] = j.length ? j[Math.floor(j.length / 2)] : null;
    });
    var diasMes = (function () {
      var v = oficinas.map(function (o) { return o.dias; }).filter(Boolean);
      return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null;
    })();

    /* asesor itinerante: municipios por departamento */
    var aitDep = {};
    ait.forEach(function (m) {
      var d = m.depto || "SIN DEPARTAMENTO";
      (aitDep[d] || (aitDep[d] = [])).push(m);
    });
    Object.keys(aitDep).forEach(function (d) {
      var vistos = {};
      aitDep[d] = aitDep[d].filter(function (m) { if (vistos[m.dane]) return false; vistos[m.dane] = 1; return true; })
        .sort(function (a, b) { return a.muni.localeCompare(b.muni); });
    });

    var maximos = { dia: 0, tandems: 0, ases: 0, afi: 0 };
    oficinas.forEach(function (o) {
      if (o.visDia > maximos.dia) maximos.dia = o.visDia;
      if (o.ases > maximos.ases) maximos.ases = o.ases;
      if (o.planta > maximos.ases) maximos.ases = o.planta;
      if (o.afi > maximos.afi) maximos.afi = o.afi;
      if (o.catalogo) ["tandems", "tandemsIdeal"].forEach(function (k) { if (o.catalogo[k] > maximos.tandems) maximos.tandems = o.catalogo[k]; });
    });

    return {
      oficinas: oficinas, aitDep: aitDep, tasaDep: tasaDep, jornadaDep: durDep, diasMes: diasMes,
      maximos: maximos, ultimoMes: ultimoMes, archivos: nombres,
      hojas: {
        cap: H.cap.length ? H.cap.map(function (h) { return h.nombre; }).join(", ") : "",
        port: H.port ? H.port.nombre : "", cat: H.cat ? H.cat.nombre : "", nov: H.nov ? H.nov.nombre : "", sil: H.sil ? H.sil.nombre : ""
      }
    };
  }

  return { HOJAS: HOJAS, desdeTablas: desdeTablas, horario: horario, CAP_DIA: CAP_DIA, MODELOS: MODELOS, n: n, llave: llave };
})();
