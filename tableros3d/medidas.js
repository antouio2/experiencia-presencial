/* ============================================================
   TABLEROS 3D · qué muestra la escena en cada tablero
   La altura siempre es una cantidad y el color, qué tan bien va.
   Las cuentas son las mismas funciones de cada tablero.

   medidas:  t nombre · u unidad · v(filas) cantidad
             c(filas) proporción de 0 a 1 · ct cómo se llama
             de / a  extremos del color · inv: menos es mejor
             res(filas) frase corta con el total
   dims:     por qué se puede comparar (campo de la fila)
   tabs:     con qué abre cada pestaña: [escena, medida, comparar por]
   ============================================================ */
(function () {
  "use strict";
  var T = window.TableroDEP, mil = T.mil;
  function cuenta(f, q) { var n = 0; for (var i = 0; i < f.length; i++) if (q(f[i])) n++; return n; }
  function suma(f, k) { var s = 0; for (var i = 0; i < f.length; i++) s += +f[i][k] || 0; return s; }
  function parte(a, b) { return b ? a / b : null; }
  var DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

  window.MEDIDAS = {
    portafolio: {
      dep: "depto", medidas: {
        punto: { t: "Municipios", u: "municipios", v: function (f) { return f.length; }, c: function (f) { return parte(cuenta(f, function (d) { return d.hay; }), f.length); }, ct: "con punto propio", de: .3, a: 1 },
        afi: { t: "Afiliados", u: "afiliados", v: function (f) { return suma(f, "afiliados"); }, c: function (f) { return parte(suma(f.filter(function (d) { return d.hay; }), "afiliados"), suma(f, "afiliados")); }, ct: "de los afiliados tiene punto en su municipio", de: .7, a: 1 },
        equipo: { t: "Personas en los puntos", u: "personas", v: function (f) { return suma(f, "equipo"); } },
        indigena: { t: "Población indígena", u: "afiliados indígenas", v: function (f) { return suma(f, "indigena"); } }
      },
      col: { k: "modelo", t: "tipo de punto" }, dims: [["regional", "Regional"], ["analista", "Analista"], ["miasK", "Tipo de territorio"], ["regimen", "Régimen"]],
      tabs: { 1: ["mapa", "punto"], 2: ["mapa", "afi"], 3: ["cubo", "punto", "regional"], 4: ["cubo", "punto", "analista"], 5: ["mapa", "equipo"], 6: ["mapa", "punto"], 7: ["cubo", "punto", "miasK"], 8: ["mapa", "indigena"] }
    },
    capacidad: {
      dep: "deptoTxt", mes: "mes", munF: "muniK", medidas: {
        vis: { t: "Visitas", u: "visitas", v: function (f) { return suma(f, "visitas"); }, c: function (f) { return CAP_DEP.calc(f).nivel; }, ct: "de nivel de servicio", de: .3, a: .9, meta: .7 },
        sobre: { t: "Oficinas con sobrecarga", u: "oficinas con sobrecarga", prom: "promedio mensual", v: function (f, x) { return CAP_DEP.calc(f).sob / (x.meses || 1); }, c: function (f) { var c = CAP_DEP.calc(f); return parte(c.sob, c.ev); }, ct: "de las oficinas medidas, con sobrecarga", de: 0, a: .8, inv: true },
        espera: { t: "Tiempo de espera", u: "minutos", v: function (f) { var c = CAP_DEP.calc(f); return c.espera ? c.espera / 60 : 0; }, c: function (f) { return CAP_DEP.calc(f).nivel; }, ct: "de nivel de servicio", de: .3, a: .9, meta: .7, fmt: function (v) { return v ? CAP_DEP.mmss(v * 60) : "—"; }, ru: "de espera promedio" }
      },
      col: { k: "mesN", mes: true, t: "mes" }, dims: [["regional", "Regional"], ["tipo", "Tipo de oficina"]],
      tabs: { 1: ["mapa", "vis"], 2: ["mapa", "sobre"], 3: ["cubo", "vis", "tipo"], 4: ["mapa", "espera"], 5: ["cubo", "vis", "regional"], 6: ["mapa", "vis"] }
    },
    requerimientos: {
      dep: "deptoTxt", mes: "mes", filtroDep: { campo: "deptoTxt", t: "Departamento", todos: "Todos los departamentos" }, medidas: {
        req: { t: "Requerimientos", u: "requerimientos", v: function (f) { return f.length; }, c: function (f) { var o = REQ_DEP.calc(f).opDep; return o.d ? o.n / o.d : null; }, ct: "respondido a tiempo por la Dirección", de: .4, a: 1, meta: .95 },
        pen: { t: "Pendientes", u: "pendientes", v: function (f) { return REQ_DEP.calc(f).pen; }, c: function (f) { var c = REQ_DEP.calc(f); return parte(c.ven, c.pen); }, ct: "de los pendientes está vencido", de: 0, a: 1, inv: true }
      },
      col: { k: "mesN", mes: true, t: "mes" }, dims: [["regional", "Regional"], ["ente", "Ente"], ["criterio", "Criterio"], ["analista", "Analista"], ["modelo", "Tipo de punto"]],
      tabs: { 1: ["mapa", "req"], 2: ["cubo", "req", "regional"], 3: ["mapa", "req"], 4: ["cubo", "req", "ente"], 5: ["cubo", "req", "criterio"], 6: ["cubo", "req", "analista"], 7: ["mapa", "req"], 8: ["cubo", "req", "analista"], 9: ["mapa", "pen"] }
    },
    proyectos: {
      dep: "deptoTxt", medidas: {
        pry: { t: "Proyectos", u: "proyectos", v: function (f) { return f.length; }, c: function (f) { return f.length ? suma(f, "avPct") / f.length / 100 : null; }, ct: "de avance", de: 0, a: 1 }
      },
      cubo: function (f, dim) {   /* columnas: las fases; altura y color: su avance promedio */
        var F = PRY_DEP.fases(), g = agrupa(f, dim), fi = orden(g).slice(0, 9);
        return { fi: fi.map(function (k) { return { k: k, t: lindo(k), l: lindo(k) + " (" + mil(g[k].length) + (g[k].length === 1 ? " proyecto)" : " proyectos)") }; }), co: F.map(function (x, j) { return { k: j, t: x.corto, l: x.corta }; }), v: fi.map(function (k) { return F.map(function (x, j) { return suma(g[k].map(function (d) { return { a: d.fases[j] }; }), "a") / g[k].length * 100; }); }), c: fi.map(function (k) { return F.map(function (x, j) { return suma(g[k].map(function (d) { return { a: d.fases[j] }; }), "a") / g[k].length; }); }), t: "Avance de cada fase", s: "La altura y el color son el avance promedio de sus proyectos.", fmt: function (v) { return Math.round(v) + "%"; }, de: 0, a: 1, ct: "de avance", total: Object.keys(g).length, tope: 100 };
      },
      dims: [["regional", "Regional"], ["analista", "Analista"], ["arquitecto", "Arquitecto"], ["tipoProy", "Tipo de proyecto"], ["deptoTxt", "Departamento"]],
      tabs: { 7: ["mapa", "pry"], 8: ["cubo", "pry", "regional"], 9: ["cubo", "pry", "deptoTxt"], 3: ["cubo", "pry", "regional"], 2: ["mapa", "pry"], 10: ["cubo", "pry", "analista"], 4: ["cubo", "pry", "tipoProy"], 11: ["mapa", "pry"], 5: ["cubo", "pry", "arquitecto"], 6: ["mapa", "pry"] }
    },
    filas: {
      dep: "deptoM", medidas: {
        cont: { t: "Contrato", vista: "contrato", sinMapa: true, mes: "mes", u: "millones" },
        caso: { t: "Casos", vista: "incidentes", sinMapa: true, mes: "mesI", u: "casos", v: function (f) { return f.length; }, c: function (f) { return parte(cuenta(f, function (d) { return d.cumple; }), f.length); }, ct: "cumple el ANS", de: .3, a: 1 },
        sol: { t: "Solicitudes de visita", vista: "mantenimientos", u: "solicitudes", v: function (f) { return f.length; }, c: function (f) { return parte(cuenta(f, function (d) { return d.solTxt === "Sí"; }), f.length); }, ct: "solucionado", de: 0, a: 1 }
      },
      cubo: function (f, dim, med, ctx) {
        if (med !== "cont") return null; var B = FIL_DEP.base(), F = ctx.filtro, ult = B.ultimo, ms = B.meses.filter(function (m) { return m <= ult; }), co = ms.map(function (m) { return { k: m, t: FIL_DEP.mesTxt(m).split(" ")[0], l: FIL_DEP.mesTxt(m), campo: "mes" }; }), fm = function (v) { return "$ " + (v).toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " M"; };
        if (dim === "rubro") { var rs = F.rubro ? [F.rubro] : B.rubros; return { fi: rs.map(function (r) { return { k: r, t: r, campo: "rubro" }; }), co: co, v: rs.map(function (r) { return ms.map(function (m) { return (B.eje[r][m] || 0) / 1e6; }); }), t: "Ejecución por rubro", s: "La altura son millones de pesos ejecutados en el mes.", fmt: fm, total: rs.length }; }
        var s = FIL_DEP.contrato(Object.assign({}, F, { mes: "" })).serie.filter(function (x) { return x.m <= ult; });
        return { fi: [["eje", "Ejecutado"], ["fac", "Facturado vigente"], ["pag", "Pagado"]].map(function (x) { return { k: x[0], t: x[1] }; }), co: co, v: ["eje", "fac", "pag"].map(function (k) { return s.map(function (x) { return x[k] / 1e6; }); }), t: "Ejecutado, facturado y pagado", s: "La altura son millones de pesos de cada mes.", fmt: fm, total: 3 };
      },
      col: { k: "mesI", t: "mes", ult: 12, txt: function (k) { return FIL_DEP.mesTxt(k).split(" ")[0]; }, largo: function (k) { return FIL_DEP.mesTxt(k); } },
      colDe: { sol: { k: "regionalM", t: "regional" } },
      dimsDe: { cont: [["flujo", "Flujo de pagos"], ["rubro", "Rubro"]], caso: [["tipoCaso", "Tipo de caso"], ["elemento", "Elemento"], ["categoria", "Motivo"], ["estadoI", "Estado"]], sol: [["parte", "Equipo"], ["elementoM", "Elemento"], ["escalTxt", "A quién se escaló"], ["ansTxtM", "ANS"]] },
      tabs: { 1: ["cubo", "cont", "flujo"], 2: ["cubo", "cont", "rubro"], 3: ["cubo", "cont", "flujo"], 4: ["cubo", "cont", "rubro"], 5: ["cubo", "caso", "tipoCaso"], 6: ["cubo", "caso", "categoria"], 7: ["cubo", "caso", "elemento"], 8: ["cubo", "caso", "estadoI"], 9: ["mapa", "sol"], 10: ["cubo", "sol", "elementoM"], 11: ["mapa", "sol"], 12: ["mapa", "sol"] }
    },
    pac: {
      dep: "deptoTxt", mes: "mes", medidas: {
        vis: { t: "Visitas", u: "visitas", v: function (f) { return f.length; }, c: function (f) { var c = PAC_DEP.calc(f); return c.e15 == null ? null : c.e15 / 100; }, ct: "esperó 15 minutos o menos", de: .4, a: 1 },
        espera: { t: "Tiempo de espera", u: "minutos", v: function (f) { return (PAC_DEP.calc(f).esp || 0) / 60; }, c: function (f) { var c = PAC_DEP.calc(f); return c.e15 == null ? null : c.e15 / 100; }, ct: "esperó 15 minutos o menos", de: .4, a: 1, fmt: function (v) { return v ? Math.round(v) + " min" : "—"; }, ru: "de espera promedio" }
      },
      col: { k: "mesN", mes: true, t: "mes" }, colDim: { dow: { k: "hora", t: "hora del día", num: true, sin: "sin hora en la base", txt: function (h) { return h + ":00"; } } },
      dims: [["regional", "Regional"], ["dow", "Día y hora"], ["serv", "Servicio"], ["gr", "Grupo de edad"], ["fila", "Fila"]], txt: { dow: function (d) { return DIAS[+d] || d; } }, ord: { dow: function (a, b) { return (+a || 7) - (+b || 7); } },
      tabs: { 1: ["mapa", "vis"], 2: ["cubo", "vis", "gr"], 3: ["mapa", "vis"], 4: ["cubo", "vis", "serv"], 5: ["cubo", "vis", "dow"], 6: ["mapa", "vis"] }
    },
    quejas: {
      dep: "depto", mes: "mesNom", mesVal: function (m) { return T.MESES_L[m - 1]; }, medidas: {
        que: { t: "Quejas", u: "quejas", v: function (f) { return cuenta(f, function (d) { return !d.felicita; }); }, c: function (f) { var c = QJ_DEP.calc(f); return parte(c.cer, c.tot); }, ct: "cerrado o resuelto", de: .4, a: 1 },
        fel: { t: "Felicitaciones", u: "felicitaciones", v: function (f) { return cuenta(f, function (d) { return d.felicita; }); } }
      },
      col: { k: "mes", mes: true, t: "mes" }, dims: [["regional", "Regional"], ["tipo", "Motivo"], ["canal", "Canal"], ["estado", "Estado"]],
      tabs: { 1: ["mapa", "que"], 2: ["mapa", "que"], 3: ["cubo", "que", "tipo"], 4: ["cubo", "que", "regional"], 5: ["mapa", "que"] }
    },
    mejora: {
      dep: "deptoTxt", medidas: {
        hal: { t: "Hallazgos", u: "hallazgos", v: function (f) { return f.length; }, c: function (f) { return parte(cuenta(f, function (d) { return d.cerrado; }), f.length); }, ct: "cerrado", de: 0, a: 1 },
        ven: { t: "Hallazgos vencidos", u: "hallazgos vencidos", v: function (f) { return cuenta(f, function (d) { return d.vencido; }); }, c: function (f) { return parte(cuenta(f, function (d) { return d.vencido; }), f.length); }, ct: "vencido", de: 0, a: .6, inv: true }
      },
      col: { k: "etapaTxt", t: "etapa", ord: ["Pendiente aprobación del plan por la SNS", "Pendiente", "Pendiente evidencia de la oficina", "Pendiente aceptación de la SNS", "Cerrado"], corto: { "Pendiente aprobación del plan por la SNS": "Aprobación SNS", "Pendiente evidencia de la oficina": "Evidencia", "Pendiente aceptación de la SNS": "Aceptación SNS" } },
      dims: [["regional", "Regional"], ["criterio", "Criterio"], ["resp", "Área responsable"], ["analista", "Analista"], ["oficina", "Oficina"]],
      tabs: { 1: ["mapa", "hal"], 7: ["mapa", "ven"], 8: ["cubo", "hal", "oficina"], 2: ["mapa", "hal"], 3: ["cubo", "hal", "criterio"], 4: ["cubo", "hal", "resp"], 5: ["cubo", "hal", "analista"], 6: ["mapa", "hal"] }
    }
  };
  function lindo(s) { return MEDIDAS_UTIL.lindo(s); }
  function agrupa(f, k) { var g = {}; f.forEach(function (d) { var x = d[k]; x = x === "" || x == null ? "Sin dato" : String(x); (g[x] = g[x] || []).push(d); }); return g; }
  function orden(g) { return Object.keys(g).sort(function (a, b) { return g[b].length - g[a].length; }); }
  window.MEDIDAS_UTIL = { agrupa: agrupa };
})();
