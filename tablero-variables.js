/* ============================================================
   VARIABLES PARA CRUZAR Y COLOREAR EN LA VISTA «EXPLORAR»
   En «Cruzar» cada bola es una oficina, un municipio, un
   analista… y su lugar sale de tres variables a la vez. Las
   mismas variables sirven de altura o de color en el mapa y en
   «Comparar».

   vars:   k clave · t nombre · u unidad · v(filas, x) valor
           mal: "alto" si preocupa que suba, "bajo" si preocupa
           que baje, nada si no es ni bueno ni malo
           p: true si es un porcentaje (el valor va de 0 a 1)
   uni:    qué puede ser cada bola [campo, nombre en plural]
   ejes:   con qué abre [ancho, altura, fondo, tamaño, color]
   vista:  solo para esa vista del tablero (gestión de filas)
   Las cuentas usan las mismas funciones de cada tablero.
   ============================================================ */
(function () {
  "use strict";
  var W = window;
  function suma(f, k) { var s = 0; for (var i = 0; i < f.length; i++) s += +f[i][k] || 0; return s; }
  function cuenta(f, q) { var n = 0; for (var i = 0; i < f.length; i++) if (q(f[i])) n++; return n; }
  function parte(a, b) { return b ? a / b : null; }
  function prom(f, k) { var s = 0, n = 0; for (var i = 0; i < f.length; i++) { var v = f[i][k]; if (v != null && v !== "" && isFinite(v)) { s += +v; n++; } } return n ? s / n : null; }
  function dist(f, k) { var o = {}, n = 0; f.forEach(function (d) { if (d[k] != null && d[k] !== "" && !o[d[k]]) { o[d[k]] = 1; n++; } }); return n; }
  function mes(x) { return (x && x.meses) || 1; }
  function memo(fn) { var u = null, r = null; return function (f) { if (f !== u) { u = f; r = fn(f); } return r; }; }
  var cap = memo(function (f) { return W.CAP_DEP.calc(f); }), req = memo(function (f) { return W.REQ_DEP.calc(f); }), pac = memo(function (f) { return W.PAC_DEP.calc(f); }), qj = memo(function (f) { return W.QJ_DEP.calc(f); }), inc = memo(function (f) { return W.FIL_DEP.calcI(f); }), man = memo(function (f) { return W.FIL_DEP.calcM(f); });
  function ind(k) { return function (f) { var o = req(f)[k]; return o.d ? o.n / o.d : null; }; }

  W.VARIABLES = {
    portafolio: {
      uni: [["muni", "Municipios"], ["depto", "Departamentos"], ["regional", "Regionales"], ["analista", "Analistas"]], ejes: ["afi", "xper", "pob", "ind", "pen"],
      vars: [
        { k: "afi", t: "Afiliados", u: "afiliados", v: function (f) { return suma(f, "afiliados"); } },
        { k: "pob", t: "Habitantes", u: "habitantes", v: function (f) { return suma(f, "poblacion"); } },
        { k: "pen", t: "Afiliados de cada 100 habitantes", p: true, v: function (f) { return parte(suma(f, "afiliados"), suma(f, "poblacion")); } },
        { k: "eq", t: "Personas en los puntos", u: "personas", mal: "bajo", v: function (f) { return suma(f, "equipo"); } },
        { k: "xper", t: "Afiliados por persona", u: "afiliados por persona", mal: "alto", v: function (f) { return parte(suma(f, "afiliados"), suma(f, "equipo")); } },
        { k: "ind", t: "Afiliados indígenas", u: "afiliados indígenas", v: function (f) { return suma(f, "indigena"); } },
        { k: "cob", t: "Municipios con punto", p: true, mal: "bajo", v: function (f) { return parte(cuenta(f, function (d) { return d.hay; }), f.length); } },
        { k: "rs", t: "Parte del subsidiado", p: true, v: function (f) { return parte(suma(f, "rs"), suma(f, "afiliados")); } }]
    },
    capacidad: {
      uni: [["oficina", "Oficinas"], ["muni", "Municipios"], ["deptoTxt", "Departamentos"], ["regional", "Regionales"]], ejes: ["vis", "esp", "xas", "ase", "niv"],
      vars: [
        { k: "vis", t: "Visitas al mes", u: "visitas al mes", v: function (f, x) { return cap(f).vis / mes(x); } },
        { k: "esp", t: "Minutos de espera", u: "minutos", mal: "alto", v: function (f) { var c = cap(f); return c.espera == null ? null : c.espera / 60; } },
        { k: "niv", t: "Nivel de servicio", p: true, mal: "bajo", v: function (f) { return cap(f).nivel; } },
        { k: "uso", t: "Uso de la capacidad", p: true, mal: "alto", v: function (f) { return cap(f).usoProm; } },
        { k: "ase", t: "Asesores en planta", u: "asesores", mal: "bajo", v: function (f, x) { return cap(f).ases / mes(x); } },
        { k: "xas", t: "Visitas al día por asesor", u: "visitas al día por asesor", mal: "alto", v: function (f) { var c = cap(f); return parte(c.dia, c.ases); } },
        { k: "dis", t: "Disponibilidad operativa", p: true, mal: "bajo", v: function (f) { return cap(f).disp; } },
        { k: "age", t: "Visitas con cita", p: true, v: function (f) { return W.CAP_DEP.pond(f, "agenda"); } }]
    },
    requerimientos: {
      uni: [["muni", "Municipios"], ["deptoTxt", "Departamentos"], ["regional", "Regionales"], ["ente", "Entes"], ["analista", "Analistas"], ["subtipif", "Temas"]], ejes: ["req", "dia", "ops", "ven", "opd"],
      vars: [
        { k: "req", t: "Requerimientos", u: "requerimientos", mal: "alto", v: function (f) { return f.length; } },
        { k: "opd", t: "A tiempo, la Dirección", p: true, mal: "bajo", v: ind("opDep") },
        { k: "ops", t: "A tiempo, Nueva EPS", p: true, mal: "bajo", v: ind("opNeps") },
        { k: "cal", t: "Calidad de la respuesta", p: true, mal: "bajo", v: ind("cal") },
        { k: "rei", t: "Reiteración", p: true, mal: "alto", v: ind("reit") },
        { k: "dia", t: "Días para responder", u: "días", mal: "alto", v: function (f) { return prom(f, "diasDep"); } },
        { k: "pen", t: "Pendientes", u: "pendientes", mal: "alto", v: function (f) { return req(f).pen; } },
        { k: "ven", t: "Vencidos", u: "vencidos", mal: "alto", v: function (f) { return req(f).ven; } }]
    },
    proyectos: {
      uni: [["cod", "Proyectos"], ["deptoTxt", "Departamentos"], ["regional", "Regionales"], ["analista", "Analistas"], ["arquitecto", "Arquitectos"]], ejes: ["pob", "reg", "ava", "pob", "ava"], nombre: { cod: function (f) { return f[0].muni + " (" + f[0].cod + ")"; } },
      vars: [
        { k: "ava", t: "Avance total", p: true, mal: "bajo", v: function (f) { var v = prom(f, "avPct"); return v == null ? null : v / 100; } },
        { k: "dhi", t: "Días en el hito actual", u: "días", mal: "alto", v: function (f) { return prom(f, "diasH"); } },
        { k: "exc", t: "Días por encima del ANS", u: "días", mal: "alto", v: function (f) { return prom(f, "exceso"); } },
        { k: "pob", t: "Afiliados impactados", u: "afiliados", v: function (f) { return cuenta(f, function (d) { return +d.pob > 0; }) ? suma(f, "pob") : null; } },
        { k: "vis", t: "Visitas al mes", u: "visitas al mes", v: function (f) { return cuenta(f, function (d) { return +d.visMes > 0; }) ? suma(f, "visMes") : null; } },
        { k: "reg", t: "Registros en la bitácora", u: "registros", mal: "bajo", v: function (f) { return suma(f, "nReg"); } },
        { k: "num", t: "Proyectos", u: "proyectos", v: function (f) { return f.length; } }]
    },
    filas: {
      uni: [["oficina", "Oficinas", "incidentes"], ["elemento", "Elementos", "incidentes"], ["categoria", "Motivos", "incidentes"], ["oficina", "Oficinas", "mantenimientos"], ["elementoM", "Elementos", "mantenimientos"], ["deptoM", "Departamentos", "mantenimientos"], ["regionalM", "Regionales", "mantenimientos"]],
      ejes: { incidentes: ["cas", "hor", "ans", "abi", "ans"], mantenimientos: ["sol", "dpr", "val", "sol", "slu"] },
      vars: [
        { k: "cas", vista: "incidentes", t: "Casos", u: "casos", mal: "alto", v: function (f) { return f.length; } },
        { k: "ans", vista: "incidentes", t: "Cumple el ANS", p: true, mal: "bajo", v: function (f) { var c = inc(f); return parte(c.ok, c.ev); } },
        { k: "hor", vista: "incidentes", t: "Horas por caso", u: "horas", mal: "alto", v: function (f) { return prom(f, "horas"); } },
        { k: "abi", vista: "incidentes", t: "Casos abiertos", u: "abiertos", mal: "alto", v: function (f) { return inc(f).ab; } },
        { k: "jus", vista: "incidentes", t: "Casos justificados", p: true, v: function (f) { var c = inc(f); return parte(c.ju, c.tot); } },
        { k: "sol", vista: "mantenimientos", t: "Solicitudes", u: "solicitudes", mal: "alto", v: function (f) { return f.length; } },
        { k: "dpr", vista: "mantenimientos", t: "Días del proveedor", u: "días hábiles", mal: "alto", v: function (f) { return man(f).dp; } },
        { k: "dne", vista: "mantenimientos", t: "Días de Nueva EPS", u: "días hábiles", mal: "alto", v: function (f) { return man(f).dn; } },
        { k: "val", vista: "mantenimientos", t: "Valor", u: "millones de pesos", mal: "alto", v: function (f) { return (suma(f, "vElem") + suma(f, "vVis")) / 1e6; } },
        { k: "slu", vista: "mantenimientos", t: "Solucionado", p: true, mal: "bajo", v: function (f) { return parte(cuenta(f, function (d) { return d.solTxt === "Sí"; }), f.length); } },
        { k: "dab", vista: "mantenimientos", t: "Días sin solución", u: "días", mal: "alto", v: function (f) { return prom(f, "abiertoM"); } }]
    },
    pac: {
      uni: [["oficina", "Oficinas"], ["muni", "Municipios"], ["deptoTxt", "Departamentos"], ["regional", "Regionales"], ["sub", "Trámites"], ["ips", "IPS"]], ejes: ["vis", "esp", "ate", "may", "e15"],
      vars: [
        { k: "vis", t: "Visitas", u: "visitas", v: function (f) { return f.length; } },
        { k: "afi", t: "Afiliados distintos", u: "afiliados", v: function (f) { return dist(f, "a"); } },
        { k: "vxa", t: "Visitas por afiliado", u: "visitas por afiliado", mal: "alto", v: function (f) { return f.length / dist(f, "a"); } },
        { k: "esp", t: "Minutos de espera", u: "minutos", mal: "alto", v: function (f) { var v = prom(f, "esp"); return v == null ? null : v / 60; } },
        { k: "e15", t: "Esperó 15 minutos o menos", p: true, mal: "bajo", v: function (f) { var n = 0, s = 0; f.forEach(function (d) { if (d.esp != null) { n++; if (d.e15) s++; } }); return parte(s, n); } },
        { k: "ate", t: "Minutos de atención", u: "minutos", v: function (f) { var v = prom(f, "ate"); return v == null ? null : v / 60; } },
        { k: "may", t: "Visitas de adultos mayores", p: true, v: function (f) { return parte(cuenta(f, function (d) { return d.am; }), f.length); } },
        { k: "otr", t: "Vienen de otro municipio", p: true, mal: "alto", v: function (f) { var c = f.filter(function (d) { return d.res >= 0; }); return parte(cuenta(c, function (d) { return d.res === 0; }), c.length); } }]
    },
    quejas: {
      uni: [["muni", "Municipios"], ["zonal", "Zonales"], ["depto", "Departamentos"], ["regional", "Regionales"], ["tipo", "Motivos"], ["area", "Áreas"]], ejes: ["que", "ges", "fel", "que", "cer"],
      vars: [
        { k: "que", t: "Quejas", u: "quejas", mal: "alto", v: function (f) { return qj(f).que; } },
        { k: "fel", t: "Felicitaciones", u: "felicitaciones", v: function (f) { return qj(f).fel; } },
        { k: "ges", t: "En gestión", u: "sin cerrar", mal: "alto", v: function (f) { return qj(f).abi; } },
        { k: "cer", t: "Cerrado o resuelto", p: true, mal: "bajo", v: function (f) { return parte(qj(f).cer, f.length); } },
        { k: "mot", t: "Motivos distintos", u: "motivos", v: function (f) { return dist(f.filter(function (d) { return !d.felicita; }), "tipo"); } }]
    },
    mejora: {
      uni: [["oficina", "Oficinas"], ["deptoTxt", "Departamentos"], ["regional", "Regionales"], ["resp", "Áreas"], ["analista", "Analistas"], ["tipif", "Temas"]], ejes: ["hal", "atr", "ven", "abi", "cer"],
      vars: [
        { k: "hal", t: "Hallazgos", u: "hallazgos", mal: "alto", v: function (f) { return f.length; } },
        { k: "abi", t: "Hallazgos abiertos", u: "abiertos", mal: "alto", v: function (f) { return cuenta(f, function (d) { return !d.cerrado; }); } },
        { k: "ven", t: "Hallazgos vencidos", u: "vencidos", mal: "alto", v: function (f) { return cuenta(f, function (d) { return d.vencido; }); } },
        { k: "cer", t: "Cerrado", p: true, mal: "bajo", v: function (f) { return parte(cuenta(f, function (d) { return d.cerrado; }), f.length); } },
        { k: "atr", t: "Días del más atrasado", u: "días de atraso", mal: "alto", v: function (f) { return f.reduce(function (m, d) { return Math.max(m, d.diasVencido || 0); }, 0); } }]
    }
  };
})();
