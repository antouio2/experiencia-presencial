/* ============================================================
   PORTAFOLIO · DIAPOSITIVAS DE CADA PESTAÑA
   tablero-portafolio.js llama a PPT_PORTAFOLIO con sus nombres
   de puntos y colores; aquí se arman cuatro diapositivas por
   pestaña.
   ============================================================ */
window.PPT_PORTAFOLIO = function (H) {
  "use strict";
  var T = window.TableroDEP;
  var mil = T.mil, pct = T.pct;
  function pctS(a, b) { return Math.round(pct(a, b)) + "%"; }
  function suma(f, c) { return f.reduce(function (s, d) { return s + (d[c] || 0); }, 0); }
  function por(f, campo, valor) { return T.agrupar(f, campo, valor); }
  function nombre(k) { return H.QUEBAR[k] || k; }
  var t = H.titulo;
  var PPT = {};

  PPT[1] = function (f) {
    var con = f.filter(function (d) { return d.hay; }), sin = f.filter(function (d) { return !d.hay; });
    var tot = {}, hay = {}; f.forEach(function (d) { if (!d.depMapa) return; tot[d.depMapa] = (tot[d.depMapa] || 0) + 1; if (d.hay) hay[d.depMapa] = (hay[d.depMapa] || 0) + 1; });
    var v = {}; Object.keys(tot).forEach(function (k) { v[k] = Math.round((hay[k] || 0) / tot[k] * 100); });
    var mod = por(con, "modelo");
    var br = sin.filter(function (d) { return d.afiliados > 0; }).sort(function (a, b) { return b.afiliados - a.afiliados; });
    var deps = T.agrupar(f, "depto").map(function (x) { var g = f.filter(function (d) { return d.depto === x.k; }); return { k: t(x.k), t: g.length, c: g.filter(function (d) { return d.hay; }).length }; })
      .sort(function (a, b) { return a.c / a.t - b.c / b.t; });
    return [
      { titulo: "¿Dónde tenemos atención y dónde no?", sub: "Municipios con y sin punto de atención",
        kpis: [{ n: mil(con.length), t: "Municipios con punto", c: "c" }, { n: mil(sin.length), t: "Municipios sin punto", c: "b" },
          { n: mil(suma(sin, "afiliados")), t: "Afiliados sin punto propio", c: "b" }, { n: pctS(con.length, f.length), t: "Del territorio cubierto" }],
        izq: { tipo: "mapa", valores: v, max100: true, fmt: function (x) { return x + "%"; } },
        lectura: ["Entre más oscuro, mayor porcentaje de municipios con punto de atención.",
          mil(con.length) + " de " + mil(f.length) + " municipios tienen dónde atender al afiliado."] },
      { titulo: "Qué modelo hay", sub: "Solo municipios que sí tienen atención",
        izq: { tipo: "barra", cats: mod.map(function (x) { return nombre(x.k); }), series: [{ n: "Municipios", v: mod.map(function (x) { return x.v; }) }],
          colores: ["3B4C9E"] },
        lectura: mod.slice(0, 4).map(function (x) { return nombre(x.k) + ": " + mil(x.v) + " municipios."; }) },
      { titulo: "Municipios sin punto con más afiliados", sub: "Donde la gente tiene que desplazarse",
        izq: { tipo: "tarjetas", cols: 4, items: br.slice(0, 8).map(function (d) {
          return { tag: d.regional, t1: d.muni, t2: t(d.depto), t3: mil(d.afiliados) + " afiliados", color: "E07A3F" }; }) } },
      { titulo: "Cobertura por departamento", sub: "Departamentos con menor porcentaje de municipios cubiertos",
        izq: { tipo: "tabla", cols: ["Departamento", "Municipios", "Con punto", "Cobertura"], anchos: [0.4, 0.2, 0.2, 0.2],
          filas: deps.slice(0, 12).map(function (d) { return [d.k, mil(d.t), mil(d.c), pctS(d.c, d.t)]; }) } }
    ];
  };

  PPT[2] = function (f) {
    var afi = suma(f, "afiliados"), pob = suma(f, "poblacion"), rc = suma(f, "rc"), rs = suma(f, "rs"), ind = suma(f, "indigena");
    var m = {}; f.forEach(function (d) { if (d.depMapa) m[d.depMapa] = (m[d.depMapa] || 0) + d.afiliados; });
    var reg = por(f, "regional", function (d) { return d.afiliados; }), dep = por(f, "depto", function (d) { return d.afiliados; }).slice(0, 12);
    return [
      { titulo: "¿A cuánta gente atendemos?", sub: "Afiliados activos y régimen",
        kpis: [{ n: mil(afi), t: "Afiliados activos" }, { n: (pob ? (afi / pob * 100).toFixed(1).replace(".", ",") : "0") + "%", t: "De cada 100 habitantes", c: "d" },
          { n: mil(rc), t: "Contributivo", d: pctS(rc, afi), c: "c" }, { n: mil(rs), t: "Subsidiado", d: pctS(rs, afi), c: "b" }, { n: mil(ind), t: "Población indígena", d: pctS(ind, afi), c: "d" }],
        izq: { tipo: "mapa", valores: m },
        lectura: ["Entre más oscuro, más afiliados viven en ese departamento."] },
      { titulo: "Régimen y regional", sub: "Cómo se reparten los afiliados",
        izq: { tipo: "dona", titulo: "Por régimen", cats: ["Contributivo", "Subsidiado"], series: [{ n: "Afiliados", v: [rc, rs] }], colores: ["2E8B8B", "3B4C9E"], centro: { n: mil(afi), t: "afiliados" } },
        der: { tipo: "barra", titulo: "Afiliados por regional", cats: reg.map(function (x) { return x.k; }), series: [{ n: "Afiliados", v: reg.map(function (x) { return x.v; }) }], colores: ["3B4C9E"] } },
      { titulo: "Departamentos con más afiliados", sub: "Los doce primeros",
        izq: { tipo: "barra", cats: dep.map(function (x) { return t(x.k); }), series: [{ n: "Afiliados", v: dep.map(function (x) { return x.v; }) }], colores: ["2E8B8B"] } },
      { titulo: "Resumen por regional", sub: "Afiliados, régimen y población",
        izq: { tipo: "tabla", cols: ["Regional", "Afiliados", "Contributivo", "Subsidiado", "Indígena"], anchos: [0.28, 0.18, 0.18, 0.18, 0.18],
          filas: reg.map(function (x) { var g = f.filter(function (d) { return d.regional === x.k; }); return [x.k, mil(x.v), mil(suma(g, "rc")), mil(suma(g, "rs")), mil(suma(g, "indigena"))]; }) } }
    ];
  };

  PPT[3] = function (f) {
    var con = f.filter(function (d) { return d.hay; }), res = con.filter(function (d) { return d.resuelve; });
    var m = {}; con.forEach(function (d) { if (d.depMapa) m[d.depMapa] = (m[d.depMapa] || 0) + 1; });
    var mod = por(con, "modelo"), reg = por(con, "regional");
    return [
      { titulo: "¿Cuántos puntos tenemos?", sub: "Puntos de atención en el territorio",
        kpis: [{ n: mil(con.length), t: "Puntos de atención" }, { n: mil(res.length), t: "Resuelven en el sitio", d: pctS(res.length, con.length), c: "c" }],
        izq: { tipo: "mapa", valores: m, escala: ["EEF4E4", "D3E3B9", "B0CC85", "8DB357", "6B8E23", "45601A"] },
        lectura: ["Entre más oscuro, más puntos de atención hay en ese departamento."] },
      { titulo: "Modelos", sub: "Cuántos hay de cada modalidad",
        izq: { tipo: "dona", cats: mod.map(function (x) { return nombre(x.k); }), series: [{ n: "Puntos", v: mod.map(function (x) { return x.v; }) }],
          colores: mod.map(function (x) { return H.color(x.k); }), centro: { n: mil(con.length), t: "puntos" } },
        lectura: Object.keys(H.QUEES).map(function (k) { return k + ": " + H.QUEES[k] + "."; }), tituloLectura: "Qué significa cada sigla" },
      { titulo: "Puntos por regional", sub: "Distribución en el territorio",
        izq: { tipo: "barra", cats: reg.map(function (x) { return x.k; }), series: [{ n: "Puntos", v: reg.map(function (x) { return x.v; }) }], colores: ["6B8E23"] } },
      { titulo: "Regional y modelo", sub: "Cómo se compone la red de cada regional",
        izq: { tipo: "apilada", cats: reg.map(function (x) { return x.k; }),
          series: mod.map(function (mo) { return { n: mo.k, v: reg.map(function (r) { return con.filter(function (d) { return d.regional === r.k && d.modelo === mo.k; }).length; }) }; }),
          colores: mod.map(function (mo) { return H.color(mo.k); }) } }
    ];
  };

  PPT[4] = function (f) {
    var pa = {};
    f.forEach(function (d) { var a = String(d.analista || "").trim() || "Sin analista asignado"; pa[a] = pa[a] || { m: 0, p: 0, af: 0, r: {} }; pa[a].m++; if (d.hay) pa[a].p++; pa[a].af += d.afiliados; pa[a].r[d.regional] = 1; });
    var l = Object.keys(pa).map(function (a) { return { a: a, d: pa[a] }; }).sort(function (x, y) { return y.d.m - x.d.m; });
    var conA = l.filter(function (x) { return x.a !== "Sin analista asignado"; });
    return [
      { titulo: "¿Quién responde por cada zona?", sub: "Analista asignado a cada municipio",
        kpis: [{ n: mil(conA.length), t: "Analistas con zona" }, { n: mil(f.length), t: "Municipios asignados", c: "c" },
          { n: mil((pa["Sin analista asignado"] || { m: 0 }).m), t: "Municipios sin analista", c: "b" }],
        izq: { tipo: "barra", titulo: "Municipios por analista", cats: conA.slice(0, 14).map(function (x) { return t(x.a); }), series: [{ n: "Municipios", v: conA.slice(0, 14).map(function (x) { return x.d.m; }) }], colores: ["8E5BA6"] },
        lectura: conA.slice(0, 4).map(function (x) { return t(x.a) + ": " + mil(x.d.m) + " municipios."; }) },
      { titulo: "Resumen por analista", sub: "Zona, puntos y afiliados",
        izq: { tipo: "tabla", cols: ["Analista", "Regionales", "Municipios", "Puntos", "Afiliados"], anchos: [0.24, 0.34, 0.14, 0.12, 0.16],
          filas: l.slice(0, 12).map(function (x) { return [t(x.a), Object.keys(x.d.r).join(", "), mil(x.d.m), mil(x.d.p), mil(x.d.af)]; }) } },
      { titulo: "Afiliados a cargo", sub: "Afiliados en la zona de cada analista",
        izq: { tipo: "barra", cats: conA.slice(0, 14).map(function (x) { return t(x.a); }), series: [{ n: "Afiliados", v: conA.slice(0, 14).map(function (x) { return x.d.af; }) }], colores: ["8E5BA6"] } },
      { titulo: "Puntos por analista", sub: "Puntos de atención en la zona de cada analista",
        izq: { tipo: "col", cats: conA.slice(0, 14).map(function (x) { return t(x.a); }), series: [{ n: "Puntos", v: conA.slice(0, 14).map(function (x) { return x.d.p; }) }], colores: ["3B4C9E"] } }
    ];
  };

  PPT[5] = function (f) {
    var con = f.filter(function (d) { return d.hay; }), eq = suma(f, "equipo"), afi = suma(f, "afiliados");
    var roles = {}; f.forEach(function (d) { Object.keys(d.roles || {}).forEach(function (r) { roles[r] = (roles[r] || 0) + d.roles[r]; }); });
    var rl = Object.keys(roles).filter(function (r) { return roles[r] > 0; }).sort(function (a, b) { return roles[b] - roles[a]; });
    var m = {}; f.forEach(function (d) { if (d.depMapa) m[d.depMapa] = (m[d.depMapa] || 0) + d.equipo; });
    var reg = por(f, "regional", function (d) { return d.equipo; });
    var sinEq = con.filter(function (d) { return d.equipo === 0; });
    return [
      { titulo: "¿Con qué equipo contamos?", sub: "Personas asignadas a los puntos",
        kpis: [{ n: mil(eq), t: "Personas en los puntos" }, { n: eq ? mil(afi / eq) : "0", t: "Afiliados por persona", c: "d" },
          { n: con.length ? (eq / con.length).toFixed(1).replace(".", ",") : "0", t: "Personas por punto", c: "c" }, { n: mil(sinEq.length), t: "Puntos sin equipo registrado", c: "b" }],
        izq: { tipo: "mapa", valores: m, escala: ["E9F3F3", "C0DEDE", "8FC6C6", "5EADAD", "2E8B8B", "1B5C5C"] },
        lectura: ["Entre más oscuro, más personas trabajan en los puntos de ese departamento."] },
      { titulo: "Roles del equipo", sub: "Quiénes atienden en los puntos",
        izq: { tipo: "dona", cats: rl, series: [{ n: "Personas", v: rl.map(function (r) { return roles[r]; }) }], centro: { n: mil(eq), t: "personas" } },
        lectura: rl.map(function (r) { return r + ": " + mil(roles[r]) + "."; }) },
      { titulo: "Equipo por regional", sub: "Personas en los puntos de cada regional",
        izq: { tipo: "barra", cats: reg.map(function (x) { return x.k; }), series: [{ n: "Personas", v: reg.map(function (x) { return x.v; }) }], colores: ["3B4C9E"] } },
      { titulo: "Puntos sin equipo registrado", sub: "Revisar si falta el dato",
        izq: { tipo: "tabla", cols: ["Municipio", "Departamento", "Regional", "Modelo", "Afiliados"], anchos: [0.24, 0.22, 0.2, 0.18, 0.16],
          filas: sinEq.sort(function (a, b) { return b.afiliados - a.afiliados; }).slice(0, 12).map(function (d) { return [d.muni, t(d.depto), d.regional, d.modelo, mil(d.afiliados)]; }) } }
    ];
  };

  PPT[6] = function (f) {
    function tb(sub, lista) {
      return { titulo: "¿Cómo es cada punto?", sub: sub, izq: { tipo: "tabla", cols: ["Municipio", "Departamento", "Modelo", "Horario", "Equipo", "Afiliados"], anchos: [0.2, 0.18, 0.14, 0.22, 0.1, 0.16],
        filas: lista.slice(0, 12).map(function (d) { return [d.muni, t(d.depto), d.modelo, d.horario || "—", mil(d.equipo), mil(d.afiliados)]; }) } };
    }
    var con = f.filter(function (d) { return d.hay; });
    return [
      tb("Puntos con más afiliados", con.slice().sort(function (a, b) { return b.afiliados - a.afiliados; })),
      tb("Puntos con más personas", con.slice().sort(function (a, b) { return b.equipo - a.equipo; })),
      tb("Municipios sin punto con más afiliados", f.filter(function (d) { return !d.hay; }).sort(function (a, b) { return b.afiliados - a.afiliados; })),
      tb("Puntos con más afiliados por persona", con.filter(function (d) { return d.equipo > 0; }).sort(function (a, b) { return b.afiliados / b.equipo - a.afiliados / a.equipo; }))
    ];
  };
  var MT = { "METROPOLITANO": "Metropolitano", "URBANO - ALTA RURALIDAD": "Urbano y alta ruralidad", "DISPERSOS": "Disperso", "SIN CLASIFICAR": "Sin clasificar" };
  var MC = { "METROPOLITANO": "3B4C9E", "URBANO - ALTA RURALIDAD": "2E8B8B", "DISPERSOS": "C77D2E", "SIN CLASIFICAR": "7E8CA0" };
  function gruposMias(f) {
    return ["METROPOLITANO", "URBANO - ALTA RURALIDAD", "DISPERSOS", "SIN CLASIFICAR"].map(function (k) {
      var g = f.filter(function (d) { return d.miasK === k; }), con = g.filter(function (d) { return d.hay; });
      return { k: k, g: g, m: g.length, afi: suma(g, "afiliados"), con: con.length, sin: g.length - con.length,
        fijo: g.filter(function (d) { return ["OAA", "PAF", "PAA", "PAA-R", "POD"].indexOf(d.modelo) >= 0; }).length,
        itin: g.filter(function (d) { return d.modelo === "A-IT"; }).length };
    }).filter(function (x) { return x.m > 0; });
  }
  PPT[7] = function (f) {
    var G = gruposMias(f), dis = G.filter(function (x) { return x.k === "DISPERSOS"; })[0] || { m: 0, afi: 0, con: 0, sin: 0, g: [] };
    var sinP = dis.g.filter(function (d) { return !d.hay; }).sort(function (a, b) { return b.afiliados - a.afiliados; });
    return [
      { titulo: "¿Qué tipo de territorio es?", sub: "Clasificación MIAS de los municipios",
        kpis: [{ n: mil(dis.m), t: "Municipios dispersos", d: pctS(dis.m, f.length), c: "d" }, { n: mil(dis.afi), t: "Afiliados en dispersos", d: pctS(dis.afi, suma(f, "afiliados")), c: "c" },
          { n: dis.m ? pctS(dis.con, dis.m) : "—", t: "Dispersos con presencia" }, { n: mil(dis.sin), t: "Dispersos sin punto propio", c: "b" }],
        izq: { tipo: "dona", cats: G.map(function (x) { return MT[x.k]; }), series: [{ n: "Municipios", v: G.map(function (x) { return x.m; }) }],
          colores: G.map(function (x) { return MC[x.k]; }), centro: { n: mil(f.length), t: "municipios" } },
        lectura: ["La clasificación MIAS agrupa los municipios según qué tan concentrada o dispersa está su población."] },
      { titulo: "Cómo se atiende cada tipo de territorio", sub: "Puntos fijos, asesor itinerante y municipios sin punto propio",
        izq: { tipo: "tabla", cols: ["Tipo", "Municipios", "Afiliados", "Punto fijo", "Itinerante", "Sin punto", "Presencia"], anchos: [0.24, 0.12, 0.15, 0.12, 0.12, 0.12, 0.13],
          filas: G.map(function (x) { return [MT[x.k], mil(x.m), mil(x.afi), mil(x.fijo), mil(x.itin), mil(x.sin), pctS(x.con, x.m)]; }) } },
      { titulo: "Dispersos sin punto propio", sub: "Los de más afiliados",
        izq: { tipo: "tabla", cols: ["Municipio", "Departamento", "Regional", "Afiliados"], anchos: [0.28, 0.28, 0.24, 0.2],
          filas: sinP.slice(0, 12).map(function (d) { return [d.muni, t(d.depto), d.regional, mil(d.afiliados)]; }) } }
    ];
  };
  PPT[8] = function (f) {
    var afi = suma(f, "afiliados"), ind = suma(f, "indigena"), conAs = f.filter(function (d) { return d.asIndig > 0; });
    var m = {}; f.forEach(function (d) { if (d.depMapa) m[d.depMapa] = (m[d.depMapa] || 0) + d.indigena; });
    var por = {}, orden = [];
    f.filter(function (d) { return d.indigena > 0; }).forEach(function (d) {
      var nm = String(d.muni).replace(/\s*\(.*\)\s*$/, ""), k = nm + "|" + d.depto;
      if (!por[k]) { por[k] = { muni: nm, depto: d.depto, indigena: d.indigena, afiliados: d.afiliados, modelos: [], asIndig: 0 }; orden.push(k); }
      if (por[k].modelos.indexOf(d.modelo) < 0) por[k].modelos.push(d.modelo);
      por[k].asIndig += d.asIndig;
    });
    var top = orden.map(function (k) { return por[k]; }).sort(function (a, b) { return b.indigena - a.indigena; }).slice(0, 12);
    return [
      { titulo: "Atención diferencial", sub: "Afiliados indígenas y asesores indígenas",
        kpis: [{ n: mil(ind), t: "Afiliados indígenas", d: pctS(ind, afi), c: "d" }, { n: mil(f.filter(function (d) { return d.indigena > 0; }).length), t: "Municipios con población indígena" },
          { n: mil(suma(f, "asIndig")), t: "Asesores indígenas", d: "en " + mil(conAs.length) + " municipios", c: "c" },
          { n: ind ? pctS(suma(conAs, "indigena"), ind) : "—", t: "Indígenas con asesor propio", c: "b" }],
        izq: { tipo: "mapa", valores: m, escala: ["EAF6F4", "C2E5E0", "92D0C8", "5DB8AD", "2A9D8F", "176B61"] },
        lectura: ["Entre más oscuro, más afiliados indígenas hay en ese departamento."] },
      { titulo: "Municipios con más afiliados indígenas", sub: "Y si tienen asesor indígena",
        izq: { tipo: "tabla", cols: ["Municipio", "Departamento", "Indígenas", "Parte de sus afiliados", "Modelo", "Asesores indígenas"], anchos: [0.2, 0.2, 0.14, 0.18, 0.12, 0.16],
          filas: top.map(function (d) { return [d.muni, t(d.depto), mil(d.indigena), pctS(d.indigena, d.afiliados), d.modelos.join(", "), mil(d.asIndig)]; }) } }
    ];
  };
  return PPT;
};
