/* ============================================================
   SIMULADOR DE OFICINAS · interfaz
   Dirección de Experiencia Presencial · Nueva EPS

   Se activa igual que los tableros: con el archivo de datos
   centralizado (datos-dep.js). Si el navegador ya lo tiene
   enlazado, abre solo.
   ============================================================ */
(function () {
  "use strict";
  var D = window.DatosSim, M = window.MotorSim, S = window.SONIDO, $ = function (i) { return document.getElementById(i); }, lim = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var VOLVER = "https://nuevaeps.sharepoint.com/sites/EXPERIENCIAPRESENCIAL-GESTIN/SitePages/Modelos.aspx";
  var E, RU, DATA = null, MODO = "of", SEL = null, P = null, B = null, MO = null, corre = false, VI = 1, PRO = null, SEMI = 2026, avisado = false, ROL = null, FILTRO = null;
  var VELS = [.5, 1, 2, 5, 10, 20, 30, 45, 60], NIV = M.NIVEL, DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
  $("volver").href = VOLVER;

  /* ==================== FORMATO ==================== */
  function mil(v, d) { return v == null || !isFinite(v) ? "—" : Number(v).toLocaleString("es-CO", { maximumFractionDigits: d || 0 }); }
  function pct(v) { return v == null || !isFinite(v) ? "—" : Math.round(v * 100) + " %"; }
  function tiempo(m) { if (m == null || !isFinite(m)) return "—"; if (m < 1) return "0 min"; if (m < 60) return Math.round(m) + " min"; if (m < 1440) { var t = Math.round(m); return Math.floor(t / 60) + " h" + (t % 60 ? " " + (t % 60) + " min" : ""); } return mil(m / 1440, 1) + (mil(m / 1440, 1) === "1" ? " día" : " días"); }
  function hora(m, c) { m = ((Math.floor(m + 1e-6) % 1440) + 1440) % 1440; var h = Math.floor(m / 60), k = m % 60; return (h % 12 || 12) + ":" + (k < 10 ? "0" : "") + k + (c ? "" : h < 12 ? " a. m." : " p. m."); }
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function titulo(t) { return String(t || "").toLowerCase().replace(/(^|[\s(\/-])([a-záéíóúñü])/g, function (x, a, b) { return a + b.toUpperCase(); }).replace(/\b(De|Del|La|Las|Los|Y|En|El)\b(?!$)/g, function (w, a, i) { return i ? w.toLowerCase() : w; }).replace(/\b(Paa|Paf|Pod|Rs|Oaa|D\.c\.)(?=\W|$)/g, function (w) { return w.toUpperCase(); }); }
  var MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function meses(o) { var m = (o && o.mesesUsados) || []; return !m.length ? "sin meses con datos" : m.length === 1 ? MES[m[0] - 1] : "promedio de " + MES[m[0] - 1] + " a " + MES[m[m.length - 1] - 1]; }
  function pl(n, a, b) { return mil(n) + " " + (n === 1 ? a : b); }
  var MODELO = { OAA: "Oficina de Atención al Afiliado", PAF: "Punto de Atención Funcional", PAA: "Punto de Atención al Afiliado", "PAA-R": "Punto de Atención al Afiliado resolutivo" };
  function clase(w, p) { return w == null || !isFinite(w) ? "" : w > p * 2 ? "mal" : w > p ? "ojo" : "bien"; }
  function claseOk(v) { return v == null ? "" : v >= NIV.min ? "bien" : "mal"; }
  function rango(v) { return v == null ? "mínimo: 70 %" : v >= NIV.sob ? "sobresaliente (90 % o más)" : v >= NIV.sat ? "satisfactorio (80 % o más)" : v >= NIV.min ? "cumple el mínimo de 70 %" : "por debajo del mínimo, 70 %"; }
  function uso(d, c) { return c > 0 ? d / (c * D.CAP_DIA) : null; }
  function nivel(u) { return u == null ? ["", "sin dato"] : u <= 1 ? ["bien", "capacidad óptima"] : u <= 1.1 ? ["ojo", "capacidad crítica"] : ["mal", "capacidad muy crítica"]; }
  function up(x) { return Math.ceil(Math.round(x * 1e6) / 1e6); }
  function tandemsDe(p) { return Math.max(1, up(M.horaPico(p) * p.promesa / 60 / 3)); }

  /* ==================== EXPLICACIONES (al pasar el cursor) ==================== */
  var TIPS = {
    hora: function () { return ["Hora en la oficina", "La jornada sale del horario del portafolio." + (P.pausa ? " Esta oficina cierra al mediodía." : ""), "", SEL.o ? "Horario: " + (SEL.o.horario || "sin registro; se asumen 8 horas") : ""]; },
    espera: function () { return ["Espera promedio", "Minutos entre la llegada y el llamado, de todos los que han llegado hasta ahora. A quien sigue esperando se le cuenta lo que lleva.", "Verde: dentro de la promesa. Amarillo: hasta el doble. Rojo: más del doble."]; },
    max: function () { return ["Espera máxima", "Lo que esperó, o lleva esperando, la persona que más ha tenido que esperar hoy.", "", "Un promedio bueno puede esconder a alguien con una espera muy larga."]; },
    r_max: function () { return ["Espera máxima", "La solicitud que más ha esperado desde que empezó el recorrido."]; }, r_vis: function () { return ["Municipios visitados", "Paradas hechas desde que empezó el recorrido."]; },
    ahora: function () { return ["Si alguien llega ahora", "Lo que esperaría: cuántos tiene delante y cuándo se desocupa cada puesto."]; },
    sala: function () { return ["Esperando", "Personas con turno que aún no llaman. Primero se llenan las sillas; los demás quedan de pie y, si no caben, hacen fila afuera.", "Sillas = tándems × 3"]; },
    ok: function () { return ["Atendidos a tiempo", "De los que ya fueron llamados o ya pasaron la promesa, cuántos esperaron " + P.promesa + " minutos o menos. Hasta ahora terminaron " + mil(MO.kpi().atendidos) + " de los " + mil(MO.kpi().llegaron) + " que han llegado.", "Atendidos en " + P.promesa + " min o menos ÷ (llamados + los que ya pasaron de " + P.promesa + " min" + (P.paciencia ? " + los que se fueron" : "") + ")", "Se cumple desde 70 %, el mínimo de la ficha técnica del nivel de servicio y la misma marca de los tableros. Desde 80 % es satisfactorio y desde 90 %, sobresaliente."]; },
    uso: function () { return ["Uso de la capacidad", "La fórmula del informe de capacidad, llevada a un día. Hasta 100 % es óptima; hasta 110 %, crítica; más, muy crítica.", "Afiliados del día ÷ (asesores × 71)", "71 es la capacidad diaria por asesor que usa el informe."]; },
    dia: function () { return ["Afiliados al día", "Llegan al azar, con el ritmo de cada hora de esta oficina.", "", SEL.o ? (SEL.estim ? "Esta oficina no tiene visitas registradas: se estiman con sus afiliados y la tasa de visitas del departamento. " : "Informe de capacidad, " + meses(SEL.o) + ". ") + (SEL.o.perfil ? "Ritmo por hora: tabla de sillas y tándems." : "Esta oficina no está en la tabla de sillas: se reparten por igual en la jornada.") : ""]; },
    c: function () { return ["Asesores atendiendo", "Se puede cambiar con la simulación en marcha: quien se retira termina primero la atención que lleva.", "", SEL.o ? "Informe de capacidad: asesores conectados, " + meses(SEL.o) + " (" + mil(SEL.o.ases, 1) + ")." : ""]; },
    tandems: function () { var o = SEL.o, pf = o && o.perfil; return ["Tándems de 3 sillas", "Quien no alcanza silla espera de pie.", "Los que pide la promesa = visitas de la hora pico × promesa ÷ 60 ÷ 3", "Catálogo de oficinas" + (o && o.catalogo && o.catalogo.tandems != null ? ": " + o.catalogo.tandems + " en la oficina." : ": sin dato. " + (pf ? "Se asumen los que pide la tabla de sillas para 15 minutos." : "Arranca en 0.")) + (pf ? " La tabla de sillas pide " + pf.t[15] + ", " + pf.t[20] + " o " + pf.t[30] + " para esperas de 15, 20 o 30 min." : "")]; },
    s: function () { return ["Duración de la atención", "Minutos promedio de cada atención. El archivo de datos centralizado no trae este dato.", "", SEL.durTxt || ""]; },
    jornada: function () { return ["Horas de atención", "Al cierre ya no entra nadie más, pero se atiende a quienes tienen turno.", "", SEL.o && SEL.o.jornada ? "Portafolio: " + SEL.o.horario : "Sin horario en el portafolio: arranca en 8 horas."]; },
    promesa: function () { return ["Promesa de espera", "El tiempo máximo que se quiere hacer esperar. Cambia los colores, la meta y los tándems que se necesitan.", "", "La tabla de sillas usa 15, 20 y 30 minutos."]; },
    afi: function () { var u = SEL.o && SEL.o.municipio; return ["Población afiliada", "Si sube o baja (crece el municipio, una IPS amplía servicios, trasladan afiliados de otra EPS), las visitas cambian en la misma proporción.", "Afiliados al día nuevos = afiliados al día × población nueva ÷ población actual", SEL.o ? "Portafolio: " + (SEL.o.afiBase || "sin dato") + "." + (u && u.pob ? " El municipio tiene " + mil(u.pob) + " habitantes (DANE 2025)." : "") : "Portafolio: suma de los municipios de la ruta."]; },
    fila0: function () { return ["Esperan antes de abrir", "Personas que ya están en la puerta a la hora de apertura.", "", "El archivo de datos no lo trae: use lo que reporte el coordinador."]; },
    v: function () { return ["Variabilidad", "Qué tanto cambia una atención frente al promedio. Con ±50 %, una de 10 minutos dura entre 5 y 15.", "", "Supuesto del simulador: no hay una medición."]; },
    pausa: function () { return ["Cierre al mediodía", "Mientras está cerrada nadie llama turnos y quien llega espera afuera.", "", "Portafolio (horario)."]; },
    ideal: function () { return MODO === "ait" ? ["Cubrir la demanda", "Pone los asesores mínimos para atender a todos los que llegan en un ciclo, y luego las horas mínimas por municipio que lo siguen logrando: así el ciclo es más corto."] : ["Cumplir la promesa", "Pone los asesores mínimos para que la espera promedio no pase de " + (P ? P.promesa : 15) + " minutos y al menos 70 % se atienda a tiempo, y los tándems para que nadie espere de pie en un día típico. Lo demás queda igual."]; },
    base: function () { return ["Volver a los datos", "Devuelve todas las variables a las definidas por el archivo de datos centralizado."]; },
    reiniciar: function () { return ["Volver a la apertura", "Repite el mismo día con las variables actuales."]; },
    cierre: function () { return ["Ir al cierre", "Salta al final de la jornada."]; },
    velocidad: function () { return ["Velocidad", "Cuánto tiempo de la oficina pasa en cada segundo."]; },
    ficha: function () { return ["Ficha", MODO === "ait" ? "Los municipios de la ruta y sus afiliados." : "Lo que trae el archivo de datos centralizado sobre esta oficina."]; }, resultado: function () { return ["Resultado", MODO === "ait" ? "Qué tan bien cubre la ruta la demanda y el calendario de visitas." : "Qué pasa en un día típico y en un día malo, y qué necesita la oficina."]; },
    mapa: function () { return ["Cuántos asesores", "Compara muchas combinaciones de asesores y demanda a la vez."]; }, sonido: function () { return ["Sonido", "Suena lo que se ve: el murmullo crece con la gente que espera, cada llamado sale del lado de su puesto, los reclamos van con su globo y cada suceso tiene su sonido."]; },
    r_t: function () { return ["Día del recorrido", "El día 1 es lunes. El asesor viaja y atiende entre 7:00 a. m. y 6:00 p. m., los días de trabajo de la semana. La noche pasa más rápido en la simulación."]; }, r_esp: function () { return ["Espera promedio", "Desde que el afiliado pide atención hasta que el asesor lo llama en su municipio."]; }, r_ahora: function () { return ["Si alguien pide atención ahora", "Lo que tardaría en llegarle el turno, en promedio de los municipios de la ruta."]; },
    r_cob: function () { return ["Cobertura", "Atendidos sobre todos los que han pedido atención."]; }, r_uso: function () { return ["Uso de la capacidad del ciclo", "Lo que llega en una vuelta completa frente a lo que se alcanza a atender en todas las paradas.", "Solicitudes de una vuelta ÷ (asesores × horas por municipio × 60 ÷ duración × municipios)"]; },
    diaR: function () { return ["Solicitudes al día", "Afiliados de la ruta que buscan atención, repartidos según la población de cada municipio.", "", SEL.tasa ? "Tasa de visitas de las oficinas del departamento: " + mil(SEL.tasa, 1) + " al mes por cada 10.000 afiliados." : ""]; }, nM: function () { return ["Municipios en la ruta", "Más municipios alargan la vuelta y la espera entre visitas.", "", "Portafolio: municipios con modelo A-IT."]; },
    viaje: function () { return ["Viaje entre municipios", "Horas de un municipio al siguiente, en promedio. Los tramos largos tardan más y los cortos menos, según la distancia.", "", "El archivo de datos no trae tiempos de viaje. " + (SEL.km ? "La distancia en línea recta es de " + mil(SEL.km) + " km en promedio; arranca en 1 hora por cada 30 km." : "Ajústelo a la vía.")]; }, jorR: function () { return ["Horas por municipio", "Lo que el asesor atiende en cada parada.", "", "Mediana de las jornadas de las oficinas del departamento."]; }, semana: function () { return ["Días de trabajo", "Los días que no trabaja, la ruta se detiene y nadie pide atención."]; }, cR: function () { return ["Asesores itinerantes", "Viajan juntos y atienden al mismo tiempo."]; }
  };
  var tipDe = null;
  function ponTip(h, x, y, arriba) { var t = $("tip"); t.innerHTML = h; t.classList.add("on"); var w = t.offsetWidth, a = t.offsetHeight; t.style.left = lim(x - w / 2, 8, innerWidth - w - 8) + "px"; var yy = arriba - a - 9; if (yy < 8) yy = y + 12; t.style.top = lim(yy, 8, innerHeight - a - 8) + "px"; }
  function tipEn(e) {
    var n = e.target.closest && e.target.closest("[data-tip]"); if (n === tipDe) return; tipDe = n; if (!n || (!SEL && !/^(sonido)$/.test(n.getAttribute("data-tip")))) return $("tip").classList.remove("on"); var f = TIPS[n.getAttribute("data-tip")]; if (!f) return; var x = f(), r = n.getBoundingClientRect(), h = "<b>" + esc(x[0]) + "</b>" + esc(x[1]) + (x[2] ? '<span class="fx">' + esc(x[2]) + "</span>" : "") + (x[3] ? '<span class="src">' + esc(x[3]) + "</span>" : "");
    if (n.classList.contains("k") && innerWidth > 820) { ponTip(h, r.right, r.bottom, r.top); var t = $("tip"); t.style.left = r.right + 10 + "px"; t.style.top = lim(r.top, 8, innerHeight - t.offsetHeight - 8) + "px"; } else if (n.closest("#vars") && innerWidth > 820) { ponTip(h, r.left, r.bottom, r.top); t = $("tip"); t.style.left = $("var").getBoundingClientRect().left - t.offsetWidth - 10 + "px"; t.style.top = lim(r.top - 6, 8, innerHeight - t.offsetHeight - 8) + "px"; } else ponTip(h, r.left + r.width / 2, r.bottom, r.top);
  }
  document.addEventListener("pointerover", function (e) { if (e.pointerType !== "touch") tipEn(e); }); document.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) tipEn(e); }); document.addEventListener("focusout", function () { tipDe = null; $("tip").classList.remove("on"); }); document.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") { tipDe = null; var k = e.target.closest(".k,.v label"); if (k) tipEn(e); else $("tip").classList.remove("on"); } });

  /* ==================== VARIABLES ==================== */
  function topes() { return DATA.maximos; }
  var VARS = {
    of: [
      { k: "dia", n: "Afiliados al día", tip: "dia", min: 1, max: function () { return Math.max(60, Math.ceil(Math.max(B.dia * 2.5, P.dia) / 20) * 20); }, st: function () { return B.dia > 200 ? 5 : 1; }, f: function (v) { return mil(v); } },
      { k: "afi", n: "Población afiliada", tip: "afi", min: 0, max: function () { return Math.max(5000, Math.ceil(Math.max(B.afi * 2.5, P.afi) / 1000) * 1000); }, st: function () { return B.afi > 50000 ? 1000 : B.afi > 8000 ? 500 : 100; }, f: mil },
      { k: "c", n: "Asesores atendiendo", tip: "c", min: 1, max: function () { return Math.max(8, Math.ceil(B.c * 2.2), P.c); }, st: 1, f: mil },
      { k: "tandems", n: "Tándems", tip: "tandems", min: 0, max: function () { return Math.max(12, Math.ceil(B.tandems * 1.8), P.tandems); }, st: 1, f: function (v) { return mil(v) + " <small>· " + mil(v * 3) + " sillas</small>"; } },
      { k: "s", n: "Duración de la atención", tip: "s", min: 1, max: function () { return Math.max(30, Math.ceil(P.s)); }, st: .5, f: function (v) { return mil(v, 1) + " <small>min</small>"; } },
      { k: "promesa", n: "Promesa de espera", tip: "promesa", op: [[15, "15 min"], [20, "20 min"], [30, "30 min"]] },
      { k: "jornada", n: "Horas de atención", tip: "jornada", min: 1, max: 12, st: .5, f: function (v) { return mil(v, 1) + " <small>h</small>"; }, mas: 1 },
      { k: "pausa", n: "Cierre al mediodía", tip: "pausa", op: [[0, "No"], [1, "1 h"], [1.5, "1½ h"], [2, "2 h"]], mas: 1 },
      { k: "fila0", n: "Esperan antes de abrir", tip: "fila0", min: 0, max: 100, st: 1, f: mil, mas: 1 },
      { k: "v", n: "Variabilidad de la atención", tip: "v", op: [[0, "Fija"], [.25, "±25 %"], [.5, "±50 %"], [.75, "±75 %"]], mas: 1 }],
    ait: [
      { k: "dia", n: "Solicitudes al día", tip: "diaR", min: .5, max: function () { return Math.max(20, Math.ceil(B.dia * 3)); }, st: .5, f: function (v) { return mil(v, 1); } },
      { k: "afi", n: "Población afiliada", tip: "afi", min: 0, max: function () { return Math.max(5000, Math.ceil(Math.max(B.afi * 2.5, P.afi) / 1000) * 1000); }, st: 100, f: mil },
      { k: "nM", n: "Municipios en la ruta", tip: "nM", min: 1, max: function () { return SEL.ruta.length; }, st: 1, f: mil },
      { k: "c", n: "Asesores itinerantes", tip: "cR", min: 1, max: 6, st: 1, f: mil },
      { k: "jornada", n: "Horas por municipio", tip: "jorR", min: 1, max: 10, st: .5, f: function (v) { return mil(v, 1) + " <small>h</small>"; } },
      { k: "viaje", n: "Viaje entre municipios", tip: "viaje", min: .5, max: 12, st: .5, f: function (v) { return mil(v, 1) + " <small>h</small>"; } },
      { k: "s", n: "Duración de la atención", tip: "s", min: 1, max: 60, st: .5, f: function (v) { return mil(v, 1) + " <small>min</small>"; } },
      { k: "semana", n: "Días de trabajo a la semana", tip: "semana", op: [[5, "5"], [6, "6"], [7, "7"]], mas: 1 },
      { k: "fila0", n: "Esperan al iniciar", tip: "fila0", min: 0, max: 100, st: 1, f: mil, mas: 1 },
      { k: "v", n: "Variabilidad de la atención", tip: "v", op: [[0, "Fija"], [.25, "±25 %"], [.5, "±50 %"], [.75, "±75 %"]], mas: 1 }]
  };
  var masV = false; function nu(x) { return typeof x === "function" ? x() : x; }
  function igual(k) { return Math.abs((P[k] || 0) - (B[k] || 0)) < 1e-6; } function cambios() { return VARS[MODO].filter(function (d) { return !igual(d.k); }).length + (igual("paciencia") ? 0 : 1) + (igual("prio") ? 0 : 1); }
  function montaVars() {
    $("vars").innerHTML = VARS[MODO].map(function (d) {
      return '<div class="v' + (d.mas && !masV ? '" hidden' : '"') + ' data-k="' + d.k + '"><div class="a"><label data-tip="' + d.tip + '" for="r-' + d.k + '">' + d.n + "</label>" + (d.op ? "" : '<button class="pm" data-d="-1" aria-label="Menos">−</button><span class="val"></span><button class="pm" data-d="1" aria-label="Más">+</button>') + "</div>" +
        (d.op ? '<div class="op" role="group">' + d.op.map(function (o) { return '<button data-v="' + o[0] + '">' + o[1] + "</button>"; }).join("") + "</div>" : '<div class="rg"><i class="marca-b"></i><input type="range" id="r-' + d.k + '"></div>') + '<button class="vuelve"></button>' + "</div>";
    }).join("") + '<button id="mas">' + (masV ? "Menos variables" : "Más variables") + "</button>"; pintaVars();
  }
  function pintaVars() {
    if (!P) return; VARS[MODO].forEach(function (d) {
      var x = $("vars").querySelector('[data-k="' + d.k + '"]'); if (!x) return; x.classList.toggle("cambio", !igual(d.k));
      if (d.op) { Array.prototype.forEach.call(x.querySelectorAll(".op button"), function (b) { b.classList.toggle("on", Math.abs(+b.getAttribute("data-v") - P[d.k]) < 1e-6); }); }
      else { var i = x.querySelector("input"), mx = nu(d.max), st = nu(d.st), fr = function (v) { return lim((v - d.min) / (mx - d.min), 0, 1); }; i.min = d.min; i.max = mx; i.step = st; i.value = P[d.k]; i.style.setProperty("--f", fr(P[d.k]) * 100 + "%"); x.querySelector(".val").innerHTML = d.f(P[d.k]); x.querySelector(".marca-b").style.left = "calc(9px + (100% - 18px) * " + fr(B[d.k]) + ")"; }
      var o = d.op && d.op.filter(function (q) { return Math.abs(q[0] - B[d.k]) < 1e-6; })[0]; x.querySelector(".vuelve").innerHTML = "Volver a " + (o ? o[1] : d.op ? mil(B[d.k], 1) : d.f(B[d.k]).replace(/<[^>]+>/g, "")) ;
    });
    $("b-ideal").textContent = MODO === "ait" ? "Cubrir la demanda" : "Cumplir la promesa";
  }
  $("vars").addEventListener("input", function (e) { var k = e.target.closest(".v"); if (k && e.target.type === "range") cambia(k.getAttribute("data-k"), +e.target.value); });
  $("vars").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; if (b.id === "mas") { masV = !masV; montaVars(); $("vars").scrollTop = masV ? 999 : 0; return; } var k = b.closest(".v").getAttribute("data-k"), d = VARS[MODO].filter(function (x) { return x.k === k; })[0];
    if (b.classList.contains("vuelve")) cambia(k, B[k]); else if (b.hasAttribute("data-v")) cambia(k, +b.getAttribute("data-v")); else { var st = nu(d.st), v = Math.round((P[k] + st * +b.getAttribute("data-d")) / st) * st; cambia(k, lim(Math.round(v * 100) / 100, d.min, nu(d.max))); }
  });
  var tCam = 0, AFI0 = 0, INF = { hora: "", espera: "", puerta: "", c0: 0 };
  function cambia(k, v) {
    if (!SEL || P[k] === v) return; AFI0 = P.afi; P[k] = v; $("tip").classList.remove("on");
    if (MODO === "ait") {
      if (k === "nM") armaRuta(); else if (k === "afi") { if (AFI0 > 0) { P.dia = Math.max(.5, Math.round(P.dia * v / AFI0 * 10) / 10); MO.set("dia", P.dia); } } else MO.set(k, v); AFI0 = P.afi; pintaVars(); pintaInd(true); return;
    }
    if (k === "afi") { if (AFI0 > 0) P.dia = Math.max(1, Math.round(P.dia * v / AFI0 * 10) / 10); MO.set("dia", P.dia); }
    else if (k === "pausa") { P.pausaIni = v ? (B.pausaIni || lim(720 - P.apertura, 60, P.jornada * 60 - 30)) : null; MO.set("pausaIni", P.pausaIni); MO.set("pausa", v); }
    else MO.set(k, v);
    if (MO.estado().t === 0 && !corre) { MO.reset(); E.coloca(MO.estado()); }
    if (k === "c" || k === "tandems") { clearTimeout(tCam); tCam = setTimeout(reconstruye, 110); }
    pintaVars(); pronostica(); pintaInd(true); if (k === "c" || k === "dia") S.toque(k === "c" ? 74 + P.c % 12 : 67);
  }
  var APM = 0, REN = 0, PEND = [], EVS = [], ACT = {};      /* apoyo y renuncias del día, lo que está por pasar, lo que está pasando y los supuestos activos */
  function puestos() { return Math.max(SEL.puestos, P.c + Math.max(APM, REN), 1); }
  function vecinas(o) { var l = DATA.oficinas.filter(function (x) { return x !== o && x.tipo === o.tipo && x.depto === o.depto; }); if (!l.length) l = DATA.oficinas.filter(function (x) { return x !== o && x.tipo === o.tipo && x.regional === o.regional; }); return l.slice(0, 40).map(function (x) { return x.nombre; }); }
  function reconstruye(forzar) { var q = E.plano(); if (forzar || !q || q.o.clave !== SEL.clave || q.puestos.length !== puestos() || q.tand.length !== P.tandems) { cierraPers(); E.oficina({ puestos: puestos(), tandems: P.tandems, anfitrion: SEL.anf, clave: SEL.clave, tipo: SEL.o.tipo, nombre: SEL.o.nombre, vecinas: vecinas(SEL.o) }); if (E.CAM.n !== "seguir") marcaVista(E.CAM.n); } pinta0(); E.coloca(MO.estado()); }
  function pinta0() { var est = MO.estado(), K = MO.kpi(); INF.puerta = K.t === 0 && !corre ? "Cerrado|Abre " + hora(P.apertura) : est.pausa ? "Cerrado|Abre " + hora(P.apertura + est.reabre) : "Cerrado"; INF.c0 = P.c + REN; E.info(INF); }

  /* ==================== OFICINA ==================== */
  var CAL = {};
  function baseDe(o) {
    var c = o.catalogo || {}, ap = o.apertura != null ? o.apertura : 480, ta = DATA.tasaDep[D.n(o.depto)], est = !(o.visDia > 0) && o.afi && ta && DATA.diasMes ? o.afi * ta / 10000 / DATA.diasMes : 0, p = { paciencia: 0, prio: 0, estira: 0, afi: o.afi || 0, dia: Math.max(1, Math.round((o.visDia || est) * 10) / 10), fila0: 0, jornada: o.jornada ? Math.round(o.jornada * 2) / 2 : 8, c: Math.max(1, Math.round(o.ases != null ? o.ases : o.planta || 1)), v: .5, tandems: c.tandems != null ? Math.round(c.tandems) : o.perfil && o.perfil.t[15] != null ? Math.round(o.perfil.t[15]) : 0, promesa: 15, apertura: ap,
      pausa: o.pausa ? (o.pausa.fin - o.pausa.ini) / 60 : 0, pausaIni: o.pausa ? o.pausa.ini - ap : null, perfil: o.perfil ? o.perfil.vis : null, s: 0 };
    if (!CAL[o.id]) {
      var ref = Math.round(p.jornada * 60 / D.CAP_DIA * 2) / 2, r = o.espera != null && o.visDia > 0 ? M.calibrar(p, o.espera) : { ok: false };
      CAL[o.id] = r.ok && r.s >= 2 && r.s <= 45 ? { s: r.s, t: "Es la que reproduce en este simulador la espera promedio registrada: " + tiempo(o.espera) + " (" + meses(o) + ")." }
        : { s: ref, t: (o.espera == null ? "Esta oficina no tiene espera registrada" : "Con la espera registrada (" + tiempo(o.espera) + ") no se puede deducir") + ": se usa la referencia del informe de capacidad, 71 atenciones por asesor al día." };
    }
    p.s = CAL[o.id].s; return p;
  }
  function elige(o) {
    para(); cierraHojas(); $("busca").hidden = true; SEL = { o: o, clave: o.id, puestos: Math.round((o.catalogo && o.catalogo.puestos) || 0), anf: o.portafolio && o.portafolio.roles.anfitrion > 0 };
    SEL.estim = !(o.visDia > 0); limpiaSup(); B = baseDe(o); SEL.durTxt = CAL[o.id].t; P = Object.assign({}, B); if (MODO !== "of") ponModo("of");
    $("of-t").textContent = o.tipo; $("of-n").textContent = titulo(o.nombre); $("of-l").textContent = titulo(o.muni) + ", " + titulo(o.depto); document.title = titulo(o.nombre) + " · Simulador · Experiencia presencial";
    try { localStorage.setItem("sim-ultima", o.id); } catch (e) {} history.replaceState(null, "", "#oficina=" + encodeURIComponent(o.id));
    montaVars(); MO = M.Oficina(P, SEMI); reconstruye(true); avisado = false; pronostica(true); pintaInd(true); if (!(o.visDia > 0)) mensaje(B.dia > 1 ? "Esta oficina no tiene visitas registradas. Se estiman " + mil(B.dia) + " al día con sus afiliados: ajústelas si conoce el dato." : "Esta oficina no tiene visitas registradas: ponga usted los afiliados al día.");
  }
  function lleva(p, msj) { var a = P; P = Object.assign({}, a, p); Object.keys(p).forEach(function (k) { if (k !== "tandems" && k !== "afi" && a[k] !== p[k]) MO.set(k, p[k]); }); if (MODO === "ait") { armaRuta(); } else { if (MO.estado().t === 0) MO.reset(); reconstruye(); pronostica(); } pintaVars(); pintaInd(true); if (msj) mensaje(msj); }
  $("b-ideal").onclick = function () {
    if (!SEL) return; if (MODO === "ait") return idealRuta(); var r = M.asesores(P); if (!r) return mensaje("Ni con 60 asesores se cumple: revise la duración de la atención.");
    var t = Math.max(P.tandems, tandemsDe(P), up(r.r.pico / 3)); if (r.c === P.c && t === P.tandems) return mensaje("Así como está, la oficina ya tiene lo justo para cumplir la promesa."); var dc = r.c - P.c, dt = t - P.tandems, q = function (n, a, b) { return !n ? "" : pl(Math.abs(n), a, b) + (n > 0 ? " más" : " menos"); };
    lleva({ c: r.c, tandems: t }, "Para cumplir " + P.promesa + " minutos: " + [q(dc, "asesor", "asesores"), q(dt, "tándem", "tándems")].filter(Boolean).join(" y ") + "."); S.fin();
  };
  $("b-base").onclick = function () { if (SEL) limpiaSup(), lleva(Object.assign({}, B), "Variables como están en el archivo de datos centralizado."); };

  /* ==================== PRONÓSTICO Y CURVA DEL DÍA ==================== */
  var tPro = 0, XH = null;
  function pronostica(ya) { clearTimeout(tPro); tPro = setTimeout(function () { if (!SEL || MODO !== "of") return; PRO = M.jornadas(P, 30, true); curva(); if ($("h-res").classList.contains("on")) pintaRes(); }, ya ? 0 : 140); if (ya) PRO = null; }
  function curva() {
    var cv = $("c-dia"), r = $("curva").getBoundingClientRect(), W = r.width, H = r.height, dp = Math.min(devicePixelRatio || 1, 2); if (!SEL || W < 40) return; if (cv.width !== Math.round(W * dp) || cv.height !== Math.round(H * dp)) { cv.width = Math.round(W * dp); cv.height = Math.round(H * dp); } var g = cv.getContext("2d"); g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, W, H); g.font = "500 12px Outfit, sans-serif";
    if (MODO === "ait") return curvaRuta(g, W, H); if (!PRO) return;
    var est = MO.estado(), cie = est.cierre, fin = Math.max(cie + 20, Math.min(cie + 240, PRO.curva[PRO.curva.length - 1][0]), est.t), L = 34, Rr = 6, T = 14, Bb = 20, hh = H - T - Bb, x = function (m) { return L + (W - L - Rr) * m / fin; }, HI = MO.historia(), mx = 6, i;
    PRO.curva.forEach(function (c) { if (c[0] <= fin) mx = Math.max(mx, c[3]); }); HI.forEach(function (h) { mx = Math.max(mx, h[1]); }); mx *= 1.08; var y = function (v) { return T + hh * (1 - v / mx); }; XH = { x: x, inv: function (px) { return lim((px - L) / (W - L - Rr) * fin, 0, fin); }, fin: fin };
    /* llegadas por hora */
    var li = MO.ritmo(), ma = 0, hs = [], ap = P.apertura; for (var h = Math.floor(ap / 60); h * 60 - ap < cie; h++) { var v = M.integra(li, h * 60 - ap, h * 60 + 60 - ap); ma = Math.max(ma, v); hs.push([h, v]); } XH.hs = hs;
    hs.forEach(function (q) { var a = Math.max(0, q[0] * 60 - ap), b = Math.min(cie, q[0] * 60 + 60 - ap), al = q[1] / (ma || 1) * hh * .82; g.fillStyle = "#E6EDF7"; g.beginPath(); g.roundRect(x(a) + 1.5, y(0) - al, Math.max(1, x(b) - x(a) - 3), al, [5, 5, 0, 0]); g.fill(); });
    if (est.reabre) { var tr = MO.tramos(); g.fillStyle = "rgba(107,125,154,.13)"; g.fillRect(x(tr[0][1]), T, x(tr[1][0]) - x(tr[0][1]), hh); }
    EVS.forEach(function (e) { var a = x(lim(e.a, 0, fin)), b = Math.max(a + 3, x(lim(e.b, 0, fin))); g.globalAlpha = .16; g.fillStyle = e.co; g.fillRect(a, T, b - a, hh); g.globalAlpha = 1; g.fillRect(a, T, b - a, 3); });
    g.fillStyle = "rgba(11,46,111,.13)"; g.beginPath(); var C = PRO.curva.filter(function (c) { return c[0] <= fin; }); C.forEach(function (c, j) { g[j ? "lineTo" : "moveTo"](x(c[0]), y(c[3])); }); for (i = C.length - 1; i >= 0; i--) g.lineTo(x(C[i][0]), y(C[i][2])); g.fill();
    g.strokeStyle = "#0B2E6F"; g.lineWidth = 1.8; g.setLineDash([5, 4]); g.beginPath(); C.forEach(function (c, j) { g[j ? "lineTo" : "moveTo"](x(c[0]), y(c[1])); }); g.stroke(); g.setLineDash([]);
    /* este día */
    if (est.t > 0) { g.strokeStyle = "#E65404"; g.lineWidth = 2.6; g.lineJoin = "round"; g.beginPath(); HI.forEach(function (q, j) { g[j ? "lineTo" : "moveTo"](x(q[0]), y(q[1])); }); g.lineTo(x(est.t), y(est.cola.length)); g.stroke(); }
    g.fillStyle = "#6B7D9A"; g.textAlign = "center"; var paso = (W - L) / hs.length < 44 ? 2 : 1; hs.forEach(function (q, j) { if (j % paso) return; var m = q[0] * 60 - ap; if (m < -1) return; g.fillText((q[0] % 12 || 12) + (q[0] < 12 ? " a. m." : " p. m."), x(m) + (m < 5 ? 14 : 0), H - 5); });
    g.textAlign = "right"; var pa = mx > 160 ? 50 : mx > 70 ? 25 : mx > 28 ? 10 : 5; for (v = 0; v < mx * .97; v += pa) { g.fillStyle = "#6B7D9A"; if (v % (pa * (hh < 60 ? 2 : 1)) === 0) g.fillText(v, L - 7, y(v) + 4); }
    g.strokeStyle = "#C6D2E3"; g.lineWidth = 1; g.beginPath(); g.moveTo(L, y(0) + .5); g.lineTo(W - Rr, y(0) + .5); g.stroke(); if (est.t <= fin) { g.strokeStyle = "#E65404"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x(est.t), T); g.lineTo(x(est.t), y(0)); g.stroke(); g.fillStyle = "#E65404"; g.beginPath(); g.arc(x(est.t), y(Math.min(mx, est.cola.length)), 4.5, 0, 7); g.fill(); }
  }
  function curvaRuta(g, W, H) { var h = MO.historia(), t = MO.estado().t, fin = Math.max(2880, t), ini = Math.max(0, fin - 14400), v = h.filter(function (q) { return q[0] >= ini; }), mx = v.reduce(function (a, q) { return Math.max(a, q[1]); }, 8) * 1.1, x = function (m) { return 34 + (W - 42) * (m - ini) / (fin - ini); }, y = function (q) { return 14 + (H - 34) * (1 - q / mx); }; XH = null; g.fillStyle = "#6B7D9A"; g.textAlign = "center"; for (var d = Math.ceil(ini / 1440); d * 1440 <= fin; d++) { g.fillText("Día " + (d + 1), Math.min(W - 22, x(d * 1440) + 16), H - 5); g.fillStyle = "#E1E8F2"; g.fillRect(x(d * 1440), 14, 1, H - 34); g.fillStyle = "#6B7D9A"; } g.textAlign = "right"; g.fillText(Math.round(mx / 1.1), 27, 24); g.fillText(0, 27, H - 20); g.strokeStyle = "#E65404"; g.lineWidth = 2.6; g.beginPath(); v.forEach(function (q, i) { g[i ? "lineTo" : "moveTo"](x(q[0]), y(q[1])); }); g.stroke(); }
  $("c-dia").addEventListener("pointermove", function (e) { if (!XH || !PRO || e.pointerType === "touch") return; var r = this.getBoundingClientRect(), m = XH.inv(e.clientX - r.left), c = PRO.curva[Math.min(PRO.curva.length - 1, Math.round(m / 10))], h = XH.hs.filter(function (q) { return q[0] === Math.floor((m + P.apertura) / 60); })[0], pf = SEL.o.perfil, k = Math.floor((m + P.apertura) / 60) - 7, er = pf && pf.esp[k]; ponTip("<b>" + hora(m + P.apertura) + "</b>Pronóstico: " + mil(c[1]) + " esperando" + (c[3] > c[2] ? ", entre " + mil(c[2]) + " y " + mil(c[3]) + " según el día" : "") + "." + (h ? '<span class="fx">En esta hora llegan ' + mil(h[1]) + "</span>" : "") + (er != null ? '<span class="src">Espera registrada en esta hora: ' + tiempo(er) + "</span>" : "") + '<span class="src">Clic para ir a esta hora</span>', e.clientX, r.bottom, r.top - 4); });
  $("c-dia").addEventListener("pointerleave", function () { $("tip").classList.remove("on"); });
  $("c-dia").addEventListener("click", function (e) { if (!XH) return; ir(XH.inv(e.clientX - this.getBoundingClientRect().left)); });
  /* el reloj avanza por tramos para que lo pendiente (un bus que viene, un apoyo en camino) ocurra en su minuto */
  function avanza(dt) { var o = [], fin = MO.estado().t + dt, t; PEND.sort(function (a, b) { return a.t - b.t; }); while (PEND.length && PEND[0].t <= fin) { t = MO.estado().t; o = o.concat(MO.avanzar(Math.max(0, PEND[0].t - t))); PEND.shift().f(); } t = MO.estado().t; return o.concat(MO.avanzar(Math.max(0, fin - t))); }
  function ir(m) { if (!SEL || MODO !== "of") return; var t = MO.estado().t; cierraPers(); if (m < t) { MO = M.Oficina(P, SEMI); avisado = false; PEND = []; EVS = []; t = 0; } avanza(m - t); E.coloca(MO.estado()); E.luz((P.apertura + m) / 60); pintaInd(true); curva(); }

  /* ==================== RELOJ ==================== */
  var IP = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>', IS = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
  function boton() { var t = MO && MO.estado().t; $("b-play").innerHTML = corre ? IS + "Pausar" : IP + (MODO === "of" && MO && MO.terminado && MO.terminado() ? "Repetir" : t > 0 ? "Continuar" : MODO === "ait" ? "Salir" : "Abrir"); }
  function anda() { if (!SEL) return; if (MODO === "of" && MO.terminado()) reinicia(); corre = true; boton(); } function para() { corre = false; boton(); }
  function reinicia() { if (!SEL) return; avisado = false; LUZ = false; PEND = []; EVS = []; APM = 0; globosFuera(); cierraPers(); if (MODO === "ait") { RU.limpia(); MO.reset(); } else { MO = M.Oficina(P, SEMI); reconstruye(); if (REN) E.renuncia(REN); E.luz(P.apertura / 60); } pintaInd(true); curva(); boton(); }
  $("b-play").onclick = function () { corre ? para() : anda(); }; $("b-rei").onclick = reinicia; $("b-fin").onclick = function () { if (MODO === "ait") { if (SEL) { MO.avanzar(1440 * 7); pintaInd(true); curva(); } return; } if (SEL) { ir(MO.estado().cierre + 4000); } };
  function vels() { return VELS; } function vel() { return vels()[lim(VI, 0, vels().length - 1)]; }
  function velTxt() { var v = vel(); $("v-t").textContent = v < 1 ? "30 seg por segundo" : v + " min por segundo"; $("v-menos").disabled = VI <= 0; $("v-mas").disabled = VI >= VELS.length - 1; } $("v-menos").onclick = function () { VI = lim(VI - 1, 0, vels().length - 1); velTxt(); }; $("v-mas").onclick = function () { VI = lim(VI + 1, 0, vels().length - 1); velTxt(); };

  /* ==================== INDICADORES ==================== */
  function k(id, tip, n, v, d, c) { return '<div class="k ' + (c || "") + '" tabindex="0" data-tip="' + tip + '"><span>' + n + "</span><b>" + v + "</b><small>" + (d || "&nbsp;") + "</small></div>"; }
  var uI = 0, hI = "", uC = 0, LUZ = false;
  function pintaInd(ya) {
    var n = performance.now(); if (!ya && n - uI < 160) return; uI = n; if (!SEL) return; var h, K = MO.kpi(), est = MO.estado();
    if (MODO === "ait") {
      var A = anaRuta(P), nv = nivel(A.uso), eq = est.eq, mu = RUTA_ACT[eq.i]; h = k("", "r_t", "Recorrido", "Día " + (Math.floor(K.t / 1440) + 1), DIAS[Math.floor(K.t / 1440) % 7] + ", " + hora(K.t) + (est.incap > 0 ? " · asesor incapacitado" : est.sinRed > 0 ? " · sin internet" : eq.duerme ? " · descansa" : mu ? " · " + (eq.estado === "viaja" ? "hacia " : "en ") + esc(titulo(mu.muni)) : ""), "hora") + k("", "r_esp", "Espera promedio", tiempo(K.esperaProm), "desde que piden atención", K.esperaProm > 4320 ? "mal" : K.esperaProm > 1440 ? "ojo" : "bien") + k("", "r_max", "Espera máxima", tiempo(K.esperaMax), "la solicitud más antigua") + k("", "r_ahora", "Si pide ahora", tiempo(MO.siLlegaAhora()), "promedio de la ruta") + k("", "r_cob", "Cobertura", pct(K.cobertura), mil(K.atendidos) + " de " + mil(K.llegaron) + " atendidos") + k("", "r_vis", "Paradas hechas", mil(K.visitas), mil(K.esperando) + " esperan en la ruta") + k("", "r_uso", "Uso del ciclo", pct(A.uso), nv[1], nv[0]);
    } else {
      var ah = MO.siLlegaAhora(), si = P.tandems * 3, q = E.plano(), pie = Math.max(0, K.esperando - si), fu = Math.max(0, pie - (q ? q.pie.length : 0)), u = uso(P.dia + P.fila0 + K.manuales, P.c); nv = nivel(u); pie -= fu;
      h = k("", "hora", K.t === 0 && !corre ? "Aún no abre" : K.terminado ? "Jornada terminada" : est.falla > 0 ? (LUZ ? "Sin luz" : "Sistema caído") : est.pausa ? "Cerrada al mediodía" : K.cerrado ? "Puertas cerradas" : est.lento > 0 ? "Sistema lento" : "Oficina abierta", hora(P.apertura + K.t), est.falla > 0 ? "vuelve en " + tiempo(est.falla) : est.pausa ? "abre a las " + hora(P.apertura + est.reabre) : K.cerrado ? "cerró a las " + hora(P.apertura + est.cierre) : "cierra a las " + hora(P.apertura + est.cierre), "hora") +
        k("", "espera", "Espera promedio", tiempo(K.esperaProm), "promesa: " + P.promesa + " min", K.llegaron ? clase(K.esperaProm, P.promesa) : "") + k("", "max", "Espera máxima", tiempo(K.esperaMax), K.colaMax ? "más gente a la vez: " + mil(K.colaMax) : "la del que más ha esperado", K.llegaron ? clase(K.esperaMax, P.promesa) : "") + k("", "ahora", "Si alguien llega ahora", K.cerrado ? "—" : tiempo(ah), K.cerrado ? "ya cerró" : "espera hasta el llamado", K.cerrado ? "" : clase(ah, P.promesa)) +
        k("", "sala", "Esperando", mil(K.esperando), !K.esperando ? "nadie en espera" : !pie && !fu ? "todos en silla" : [pie ? pie + " de pie" : "", fu ? fu + " afuera" : ""].filter(Boolean).join(", "), pie + fu > 0 ? "ojo" : "") +
        k("", "ok", "Atendidos a tiempo", pct(K.ok), K.idos ? pl(K.idos, "se fue", "se fueron") + " sin atención" : rango(K.ok), claseOk(K.ok)) + k("", "uso", "Uso de la capacidad", pct(u), nv[1], nv[0]);
      pinta0(); E.info(INF = { puerta: INF.puerta, c0: P.c + REN, hora: hora(P.apertura + K.t, true), espera: tiempo(K.esperaProm), color: { bien: "#6fe3b4", ojo: "#ffd27a", mal: "#ff9db0", "": "#fff" }[K.llegaron ? clase(K.esperaProm, P.promesa) : ""], alerta: est.falla > 0 ? "Sistema caído" : est.pausa ? "Cerrado al mediodía" : K.terminado ? "Jornada terminada" : "", rojo: est.falla > 0, detalle: est.falla > 0 ? "Los turnos se reanudan pronto" : est.pausa ? "Abre a las " + hora(P.apertura + est.reabre) : mil(K.atendidos) + " afiliados atendidos" });
      S.ambiente(est.falla > 0 ? K.esperando * 1.6 : K.esperando, corre && K.t > 0); if (LUZ && !(est.falla > 0)) { LUZ = false; } E.sinLuz(LUZ);
    }
    if (h !== hI) { hI = h; var act = document.activeElement && document.activeElement.closest && document.activeElement.closest("#ind"); if (!act) $("ind").innerHTML = h; }
    if (ya || n - uC > 260) { uC = n; curva(); } if (ROL) pintaPers();
  }
  function mensaje(t, b, f, ms) { var m = $("mensaje"); m.textContent = t; if (b) { var x = document.createElement("button"); x.textContent = b; x.onclick = function () { m.classList.remove("on"); f(); }; m.appendChild(x); } m.classList.add("on"); clearTimeout(mensaje.t); mensaje.t = setTimeout(function () { m.classList.remove("on"); }, ms || (b ? 9000 : 4600)); }

  /* ==================== PERSONA ==================== */
  function abrePers(a) { if (ROL) ROL.marcada = false; ROL = a; a.marcada = true; $("pers").hidden = false; $("pers").innerHTML = '<button class="cer" aria-label="Cerrar">×</button><h3></h3><p></p><div class="f"><button class="bt" data-a="seguir">Acompañar</button><button class="bt pri" data-a="ojos">Ver con sus ojos</button></div>'; pintaPers(); $("pers").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; if (b.className === "cer") return cierraPers(); marcaVista(""); if (!corre) anda(); E.sigue(a, b.getAttribute("data-a") === "ojos"); if (MODO === "of" && vel() > 1) { VI = 0; velTxt(); mensaje("Bajé la velocidad para que lo pueda acompañar."); } }; }
  function pintaPers() { var a = ROL; if (!a) return; if (!a.activa || !a.p) { if (!a.p && a.activa) return; return cierraPers(); } var es = MO.estado(), w = a.p.w != null ? a.p.w : es.t - a.p.a, d = es.cola.indexOf(a.p); $("pers").querySelector("h3").textContent = "Turno " + (a.p.prio ? "P" : "") + a.p.turno + (a.p.prio ? ", prioritario" : ""); $("pers").querySelector("p").innerHTML = "Llegó a las " + hora(P.apertura + a.p.a) + " " + (a.donde === "sale" ? "Esperó " + tiempo(w) + " y ya va de salida." : d >= 0 ? "Lleva <b>" + tiempo(w) + "</b> esperando y tiene <b>" + d + "</b> delante." : "Esperó <b>" + tiempo(w) + "</b> y lo atienden en el puesto " + (a.p.k + 1) + "."); }
  function cierraPers() { if (!ROL) return; ROL.marcada = false; ROL = null; $("pers").hidden = true; if (E.CAM.a) { E.vista("sala"); marcaVista("sala"); } }

  /* ==================== HOJAS ==================== */
  function hoja(id, h) { cierraHojas(); $(id).innerHTML = '<button class="cer" aria-label="Cerrar">×</button>' + h; $(id).classList.add("on"); $("velo").classList.add("on"); $(id).scrollTop = 0; $(id).querySelector(".cer").onclick = cierraHojas; }
  function cierraHojas() { ["h-fic", "h-res", "h-dec"].forEach(function (i) { $(i).classList.remove("on"); }); $("velo").classList.remove("on"); $("que").hidden = true; $("menu").hidden = true; $("b-que").classList.remove("on"); }
  $("velo").onclick = cierraHojas;
  function dl(l) { return '<dl class="dl">' + l.filter(Boolean).map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + x[1] + "</dd>"; }).join("") + "</dl>"; }
  function barras(vis, esp) { var mx = Math.max.apply(0, vis) || 1, W = 500, o = ""; vis.forEach(function (v, i) { var x = i * W / 11, h = v / mx * 92; o += '<rect x="' + (x + 3) + '" y="' + (112 - h) + '" width="' + (W / 11 - 6) + '" height="' + h + '" rx="4" fill="#9DB6DC"/><text x="' + (x + W / 22) + '" y="' + (106 - h) + '" text-anchor="middle" font-size="12" font-weight="600" fill="#0D2147">' + mil(v) + '</text><text x="' + (x + W / 22) + '" y="128" text-anchor="middle" font-size="12" fill="#6B7D9A">' + ((i + 7) % 12 || 12) + '</text><text x="' + (x + W / 22) + '" y="146" text-anchor="middle" font-size="12" font-weight="600" fill="' + (esp[i] == null ? "#6B7D9A" : { bien: "#12805A", ojo: "#B36A00", mal: "#C21F3F" }[clase(esp[i], 15)]) + '">' + (esp[i] == null ? "—" : Math.round(esp[i])) + "</text>"; }); return '<svg class="gra" viewBox="0 0 500 150" role="img" aria-label="Visitas y espera por hora">' + o + "</svg>"; }
  function ficha() {
    if (!SEL) return; if (MODO === "ait") { var R = RUTA_ACT, s = function (q) { return R.reduce(function (a, m) { return a + (m[q] || 0); }, 0); }; return hoja("h-fic", "<h2>Ruta en " + esc(titulo(SEL.dep)) + '</h2><p class="sub">' + pl(R.length, "municipio", "municipios") + " de " + (DATA.aitDep[SEL.dep] || []).length + " con asesor itinerante en el departamento</p><h3>Municipios</h3><table class=\"tab\"><tr><th>Municipio</th><th>Afiliados</th><th>Indígenas</th></tr>" + R.map(function (m) { return "<tr><td>" + esc(titulo(m.muni)) + "</td><td>" + mil(m.afi) + "</td><td>" + mil(m.ind) + "</td></tr>"; }).join("") + "</table><h3>Total de la ruta</h3>" + dl([["Afiliados", mil(s("afi"))], ["Contributivo", mil(s("rc"))], ["Subsidiado", mil(s("rs"))]])); }
    var o = SEL.o, mu = o.municipio || {}, p = o.portafolio || {}, r = p.roles || {}, c = o.catalogo || {}, pf = o.perfil;
    hoja("h-fic", "<h2>" + esc(titulo(o.nombre)) + '</h2><p class="sub">' + esc(MODELO[o.tipo] || o.tipo) + " · " + esc(titulo(o.muni)) + ", " + esc(titulo(o.depto)) + " · Regional " + esc(titulo(o.regional)) + "</p><p>" + esc(o.horario || "Sin horario en el portafolio") + "</p>" +
      "<h3>Demanda, " + meses(o) + "</h3>" + dl([["Afiliados al día", mil(o.visDia)], ["Visitas al mes", mil(o.visMes)], ["Espera promedio", tiempo(o.espera)], ["Atendidos en 15 minutos", pct(o.en15)], ["Uso de la capacidad en " + (o.mesUlt ? MES[o.mesUlt - 1] : "el último mes"), pct(o.usoUlt)], o.medUlt ? ["Medición", esc(titulo(o.medUlt))] : null, o.novedades ? ["Novedades del año", mil(o.novedades.total)] : null]) +
      (pf ? '<h3>Visitas por hora</h3><p class="sub">Abajo, minutos de espera registrados en cada hora</p>' + barras(pf.vis, pf.esp) : "") +
      "<h3>Población</h3>" + dl([["Habitantes del municipio (DANE 2025)", mil(mu.pob)], mu.pob && mu.afi ? ["De cada 100 habitantes, afiliados a Nueva EPS", mil(mu.afi / mu.pob * 100)] : null, ["Asignados a esta oficina (" + esc(o.afiBase || "sin dato") + ")", mil(o.afi)], ["Afiliados del municipio", mil(mu.afi)], ["Contributivo del municipio", mil(mu.rc)], ["Subsidiado del municipio", mil(mu.rs)], ["Población indígena", mil(mu.ind)], ["Asesores por norma (1 por cada 10.000)", o.afi ? Math.max(1, Math.ceil(o.afi / 10000)) : "—"]]) +
      "<h3>Equipo</h3>" + dl([["Asesores conectados", mil(o.ases, 1)], ["Asesores de planta", mil(o.planta, 1)], ["Tradicionales", mil(r.trad)], ["Supernumerarios", mil((r.supCom || 0) + (r.supTrad || 0))], ["Anfitrión", mil(r.anfitrion)], ["Promotor", mil(r.promotor)], ["Asesor indígena", mil(r.indigena)]]) +
      "<h3>Espacio</h3>" + dl([["Tándems", c.tandems != null ? mil(c.tandems) + " (" + mil(c.tandems * 3) + " sillas)" : "sin dato"], ["Tándems en buen estado", c.tandemsBuenos != null ? mil(c.tandemsBuenos) : "sin dato"], ["Tándems ideal, según el catálogo", c.tandemsIdeal != null ? mil(c.tandemsIdeal) : "sin dato"], pf ? ["Tándems para esperar 15, 20 o 30 min, según la tabla de sillas", pf.t[15] + ", " + pf.t[20] + " o " + pf.t[30]] : null, ["Puestos de trabajo", c.puestos != null ? mil(c.puestos) : "sin dato"], ["Estado de la infraestructura", esc(c.infra || "sin dato")]]));
  }
  $("b-fic").onclick = ficha;
  function pintaRes() {
    if (MODO === "ait") return resRuta(); var x = M.jornadas(P, 40), ig = !cambios(), b = ig ? x : M.jornadas(B, 40), ne = M.asesores(P), so = M.soporta(P), L = [], u = uso(P.dia + P.fila0, P.c), nv = nivel(u), si = P.tandems * 3, tn = tandemsDe(P), cu = M.cumple(x, P);
    var f = function (n, q, c) { return "<tr><td>" + n + "</td>" + (ig ? "" : "<td>" + q(b, B) + "</td>") + '<td class="' + (c || "") + '">' + q(x, P) + "</td></tr>"; };
    var falta = ne && ne.c > P.c ? ne.c - P.c : 0; L.push([cu ? "bien" : "mal", cu ? "Cumple la promesa de " + P.promesa + " minutos" + (ne && ne.c < P.c ? " y podría hacerlo con " + pl(ne.c, "asesor", "asesores") + "." : ".") : ne ? "Para cumplir " + P.promesa + " minutos necesita " + pl(ne.c, "asesor", "asesores") + (falta ? ": " + pl(falta, "más", "más") + " de los que tiene." : ".") : "Ni con 60 asesores cumple: el problema es la duración de la atención."]);
    L.push([so >= P.dia ? "bien" : "ojo", "Con " + pl(P.c, "asesor", "asesores") + " cumple hasta unos " + mil(so) + " afiliados al día. Hoy recibe " + mil(P.dia) + "."]);
    L.push([x.pico > si ? "ojo" : "bien", x.pico > si ? "En un día típico la fila llega a " + mil(x.pico) + " personas y hay " + mil(si) + " sillas: " + mil(x.pico - si) + " esperan de pie." : "Las " + mil(si) + " sillas alcanzan para la fila de un día típico (" + mil(x.pico) + " personas)."]);
    L.push(["", "Si cumpliera la promesa de " + P.promesa + " minutos le bastarían " + pl(tn, "tándem", "tándems") + ", con la fórmula de la tabla de sillas."]);
    if (SEL.puestos && P.c > SEL.puestos) L.push(["ojo", "El catálogo registra " + pl(SEL.puestos, "puesto", "puestos") + " de trabajo: para " + P.c + " asesores habría que instalar más."]); L.push([nv[0], "Uso de la capacidad de " + pct(u) + ": " + nv[1] + " según el informe."]);
    hoja("h-res", "<h2>" + (cu ? "Un día típico cumple la promesa" : "Un día típico no cumple la promesa") + '</h2><p class="sub">Así sale el promedio de repetir este mismo día 40 veces, porque la gente nunca llega igual dos días seguidos.</p><table class="tab"><tr><th></th>' + (ig ? "<th>Con los datos de la oficina</th>" : "<th>Datos de la oficina</th><th>Con los cambios</th>") + "</tr>" +
      f("Espera promedio", function (r) { return tiempo(r.espera); }, clase(x.espera, P.promesa)) + f("Espera promedio en un día malo (1 de cada 10)", function (r) { return tiempo(r.p90); }, clase(x.p90, P.promesa)) + f("Atendidos a tiempo (mínimo 70 %)", function (r) { return pct(r.ok); }, claseOk(x.ok)) + (P.paciencia ? f("Se van sin ser atendidos", function (r) { return mil(r.idos, 1); }, x.idos >= .5 ? "ojo" : "bien") : "") + f("La espera más larga", function (r) { return tiempo(r.max); }) + f("Más gente esperando a la vez", function (r) { return mil(r.pico); }) + f("Sale el último afiliado", function (r, p) { return hora(p.apertura + r.fin); }) + (ig ? "" : f("Afiliados al día", function (r, p) { return mil(p.dia); }) + f("Población afiliada", function (r, p) { return mil(p.afi); }) + f("Asesores", function (r, p) { return p.c; }) + f("Tándems", function (r, p) { return p.tandems; }) + f("Minutos por atención", function (r, p) { return mil(p.s, 1); })) +
      '</table><h3>Qué significa</h3><ul class="lee">' + L.map(function (l) { return '<li class="' + l[0] + '">' + l[1] + "</li>"; }).join("") + "</ul>" + (cu ? "" : '<button class="bt pri" id="r-id" style="margin-top:12px">Ajustar para cumplir la promesa</button>') + '<p class="sub" style="margin-top:16px">Es un modelo para dimensionar' + (P.paciencia ? "" : ": supone que nadie se va sin ser atendido") + '. La duración de la atención no viene en el archivo de datos: ' + esc(SEL.durTxt.charAt(0).toLowerCase() + SEL.durTxt.slice(1)) + "</p>");
    if ($("r-id")) $("r-id").onclick = function () { cierraHojas(); $("b-ideal").click(); };
  }
  $("b-res").onclick = function () { if (SEL) pintaRes(); };
  var idM = 0;
  function mapa() {
    if (!SEL || MODO !== "of") return; var ce = P.c, cs = [], ds = [], i, z = Math.max(1, ce - 4), n = 9; for (i = 0; i < n; i++) cs.push(z + i); var pa = P.dia > 400 ? 50 : P.dia > 160 ? 25 : P.dia > 60 ? 10 : 5, d0 = Math.max(pa, Math.round(P.dia / pa) * pa - pa * 3); for (i = 0; i < 7; i++) ds.push(d0 + i * pa); var mio = ++idM, nd = ds.reduce(function (a, d) { return Math.abs(d - P.dia) < Math.abs(a - P.dia) ? d : a; });
    hoja("h-dec", "<h2>¿Cuántos asesores necesita " + esc(titulo(SEL.o.nombre)) + '?</h2><p class="sub">Espera promedio según los asesores y los afiliados al día. El recuadro oscuro es donde está ahora; elija otra casilla para probarla.</p><div id="mapa"><table><tr><th></th><th colspan="7">Afiliados al día</th></tr><tr><th>Asesores</th>' + ds.map(function (d) { return "<th>" + mil(d) + "</th>"; }).join("") + "</tr>" + cs.map(function (c) { return "<tr><th>" + c + "</th>" + ds.map(function (d) { return '<td><button class="n' + (c === P.c && d === nd ? " aqui" : "") + '" data-c="' + c + '" data-d="' + d + '">…</button></td>'; }).join("") + "</tr>"; }).join("") + '</table></div><p class="sub" style="margin-top:12px"><b style="color:#12805A">Verde</b>: cumple, con ' + P.promesa + ' minutos o menos de espera promedio y 70 % o más atendido a tiempo. <b style="color:#B36A00">Amarillo</b>: se queda cerca. <b style="color:#C21F3F">Rojo</b>: espera más del doble de la promesa. Cada casilla resume 10 días simulados.</p><ul class="lee" id="m-l"></ul>');
    var bs = Array.prototype.slice.call($("mapa").querySelectorAll("button")), j = 0; (function sigue() { if (mio !== idM || !$("h-dec").classList.contains("on")) return; var t = performance.now(); while (j < bs.length && performance.now() - t < 24) { var b = bs[j++], r = M.jornadas(Object.assign({}, P, { c: +b.dataset.c, dia: +b.dataset.d }), 10); b.textContent = r.espera < 1 ? "<1" : r.espera < 100 ? Math.round(r.espera) : Math.round(r.espera / 6) / 10 + " h"; b.textContent = b.textContent.replace(".", ","); b.className = (M.cumple(r, P) ? "g" : r.espera <= P.promesa * 2 ? "a" : "r") + (b.classList.contains("aqui") ? " aqui" : ""); b.title = tiempo(r.espera) + " de espera, " + pct(r.ok) + " a tiempo"; }
      if (j < bs.length) return setTimeout(sigue, 0); $("m-l").innerHTML = cs.map(function (c) { return [c, M.soporta(Object.assign({}, P, { c: c }))]; }).filter(function (q) { return q[1] > 0 && Math.abs(q[0] - P.c) <= 2; }).map(function (q) { return '<li class="' + (q[1] >= P.dia ? "bien" : "mal") + '">Con ' + pl(q[0], "asesor", "asesores") + " cumple hasta unos " + mil(q[1]) + " afiliados al día.</li>"; }).join(""); })();
    $("mapa").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; cierraHojas(); lleva({ c: +b.dataset.c, dia: +b.dataset.d }, pl(+b.dataset.c, "asesor", "asesores") + " y " + mil(+b.dataset.d) + " afiliados al día."); };
  }
  $("b-dec").onclick = mapa;

  /* ==================== ASESOR ITINERANTE ==================== */
  var RUTA_ACT = [];
  function activos(n) { var s = SEL.ruta.slice(0, n), c = s.filter(function (m) { return m.lat != null && m.lon != null; }); if (c.length === s.length && n > 2) { var x = c.reduce(function (a, m) { return a + m.lon; }, 0) / n, y = c.reduce(function (a, m) { return a + m.lat; }, 0) / n; s.sort(function (a, b) { return Math.atan2(a.lat - y, a.lon - x) - Math.atan2(b.lat - y, b.lon - x); }); } return s; }
  function km(a, b) { var r = Math.PI / 180, x = Math.pow(Math.sin((b.lat - a.lat) * r / 2), 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.pow(Math.sin((b.lon - a.lon) * r / 2), 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function conPesos(p, m) { m = m || RUTA_ACT; return Object.assign({}, p, { pesos: m.map(function (q) { return q.afi || 1; }), tramo: tramos(m) }); }
  /* cuánto dura llegar a cada municipio frente al viaje promedio, según la distancia en línea recta */
  function tramos(m) { var d = m.map(function (b, i) { var a = m[(i - 1 + m.length) % m.length]; return a !== b && a.lat != null && b.lat != null ? km(a, b) : null; }), v = d.filter(function (x) { return x != null; }), pr = v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : 0; return d.map(function (x) { return x != null && pr ? x / pr : 1; }); }
  /* una vuelta en horas de trabajo (11 al día) y en días de calendario */
  function anaRuta(p) { var ci = p.nM * (p.viaje + p.jornada), de = p.dia * ci / 11, ag = M.agenda(Object.assign({}, p, { pesos: null, tramo: null }), p.nM + 1), dc = (ag[p.nM].llega - ag[0].llega) / 1440, ca = p.s > 0 ? p.c * p.jornada * 60 / p.s * p.nM : 0; return { ciclo: ci, dias: dc, dem: de, cap: ca, uso: ca ? de / ca : null }; }
  function eligeRuta(dep) {
    para(); limpiaSup(); cierraHojas(); $("busca").hidden = true; var l = (DATA.aitDep[dep] || []).slice().sort(function (a, b) { return b.afi - a.afi; }); if (!l.length) return; var dn = D.n(dep), ta = DATA.tasaDep[dn]; if (ta == null) { var v = Object.keys(DATA.tasaDep).map(function (q) { return DATA.tasaDep[q]; }).filter(Boolean); ta = v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; }
    SEL = { dep: dep, ruta: l.slice(0, 6), tasa: ta, clave: "ait-" + dep }; if (MODO !== "ait") ponModo("ait", true);
    var du = DATA.oficinas.filter(function (o) { return D.n(o.depto) === dn && (o.tipo === "PAA" || o.tipo === "PAF") && o.visDia > 0; }).sort(function (a, b) { return b.visMes - a.visMes; }).slice(0, 8).map(function (o) { return baseDe(o).s; }).sort(function (a, b) { return a - b; }), s = du.length ? du[Math.floor(du.length / 2)] : 15; SEL.durTxt = du.length ? "Mediana de las oficinas PAA y PAF del departamento en este simulador." : "Sin oficinas PAA o PAF con datos en el departamento: ajústela a la realidad de la ruta.";
    RUTA_ACT = activos(SEL.ruta.length); var ds = []; RUTA_ACT.forEach(function (a, i) { var b = RUTA_ACT[(i + 1) % RUTA_ACT.length]; if (a !== b && a.lat != null && b.lat != null) ds.push(km(a, b)); }); SEL.km = ds.length ? ds.reduce(function (a, b) { return a + b; }, 0) / ds.length : null; var af = RUTA_ACT.reduce(function (a, m) { return a + (m.afi || 0); }, 0);
    B = { semana: 5, afi: af, dia: Math.max(.5, Math.round((ta && DATA.diasMes ? af * ta / 10000 / DATA.diasMes : 1) * 2) / 2), fila0: 0, nM: RUTA_ACT.length, jornada: DATA.jornadaDep[dn] ? Math.round(DATA.jornadaDep[dn] * 2) / 2 : 8, viaje: SEL.km ? lim(Math.round(SEL.km / 30 * 2) / 2, .5, 12) : 2, c: 1, s: s, v: .5, promesa: 15 }; P = Object.assign({}, B);
    $("of-t").textContent = "A-IT"; $("of-n").textContent = titulo(dep); $("of-l").textContent = "Ruta de " + pl(B.nM, "municipio", "municipios"); document.title = "Ruta en " + titulo(dep) + " · Simulador · Experiencia presencial"; history.replaceState(null, "", "#ruta=" + encodeURIComponent(dep)); montaVars(); armaRuta(true); pintaInd(true); boton();
  }
  var F0 = null;
  function armaRuta(nueva) { var q = RUTA_ACT.length; RUTA_ACT = activos(P.nM); if (!nueva && q !== P.nM) { var a0 = SEL.ruta.reduce(function (a, m) { return a + (m.afi || 0); }, 0) || 1; var sm = RUTA_ACT.reduce(function (a, m) { return a + (m.afi || 0); }, 0); P.dia = Math.max(.5, Math.round(B.dia * sm / a0 * 2) / 2); P.afi = sm; } MO = M.Ruta(conPesos(P), SEMI); if (nueva || q !== P.nM) RU.construir(RUTA_ACT); else RU.limpia(); E.luz(7); letreros(); $("of-l").textContent = "Ruta de " + pl(P.nM, "municipio", "municipios"); }
  function idealRuta() { var p = Object.assign({}, P); for (p.c = 1; p.c < 6 && anaRuta(p).uso > 1; p.c++); for (var j = 1; j <= P.jornada; j += .5) { p.jornada = j; if (anaRuta(p).uso <= 1) break; } p.jornada = Math.min(j, P.jornada); var a = anaRuta(p); if (p.c === P.c && p.jornada === P.jornada) return mensaje("La ruta ya tiene lo justo para cubrir la demanda."); lleva({ c: p.c, jornada: p.jornada }, a.uso <= 1 ? pl(p.c, "asesor", "asesores") + " y " + mil(p.jornada, 1) + " h por municipio: la vuelta toma " + mil(a.dias, 1) + " días." : "Ni con 6 asesores alcanza: acorte la ruta o reduzca municipios."); }
  function diaTxt(t) { var d = Math.floor(t / 1440); return DIAS[d % 7].charAt(0).toUpperCase() + DIAS[d % 7].slice(1) + ", semana " + (Math.floor(d / 7) + 1); }
  function resRuta() {
    var a = anaRuta(P), b = anaRuta(B), ig = !cambios(), sim = function (p, m) { var r = M.Ruta(conPesos(p, m), 5); r.avanzar(1440 * 90); return r.kpi(); }, mB = activos(B.nM), x = sim(P, activos(P.nM)), y = ig ? x : sim(B, mB), f = function (n, u, v, c) { return "<tr><td>" + n + "</td>" + (ig ? "" : "<td>" + v + "</td>") + '<td class="' + (c || "") + '">' + u + "</td></tr>"; }, nv = nivel(a.uso), mu = activos(P.nM), pp = conPesos(P, mu), ag = M.agenda(pp, Math.min(24, P.nM * 2)), tp = pp.pesos.reduce(function (q, w) { return q + w; }, 0);
    var cupo = P.c * P.jornada * 60 / P.s;
    hoja("h-res", "<h2>" + (a.uso <= 1 ? "La ruta alcanza a cubrir la demanda" : "La ruta no alcanza a cubrir la demanda") + '</h2><p class="sub">Promedio de 90 días de recorrido</p><table class="tab"><tr><th></th>' + (ig ? "<th>Con los datos de la ruta</th>" : "<th>Datos de la ruta</th><th>Con los cambios</th>") + "</tr>" +
      f("Espera promedio", tiempo(x.esperaProm), tiempo(y.esperaProm)) + f("La espera más larga", tiempo(x.esperaMax), tiempo(y.esperaMax)) + f("Cobertura", pct(x.cobertura), pct(y.cobertura)) + f("Una vuelta completa", mil(a.dias, 1) + " días", mil(b.dias, 1) + " días") + f("Solicitudes en una vuelta", mil(a.dem), mil(b.dem)) + f("Atenciones que caben en una vuelta", mil(a.cap), mil(b.cap)) + f("Uso de la capacidad", pct(a.uso), pct(b.uso), nv[0]) + f("Visitas a cada municipio en el mes", mil(30 / a.dias, 1), mil(30 / b.dias, 1)) +
      '</table><h3>Qué significa</h3><ul class="lee"><li>Entre dos visitas al mismo municipio pasan ' + mil(a.dias, 1) + ' días: esa es la espera de quien pide atención apenas se va el asesor.</li><li>Para bajar la espera sirve más acortar la vuelta (menos municipios o menos horas por parada) que sumar asesores, siempre que la demanda quepa.</li>' +
      mu.map(function (m, i) { var d = a.dem * pp.pesos[i] / tp; return d > cupo ? '<li class="mal">En ' + esc(titulo(m.muni)) + " se juntan unas " + mil(d) + " solicitudes entre visita y visita y solo caben " + mil(cupo) + ": necesita más horas de parada.</li>" : ""; }).join("") +
      '</ul><h3>Calendario de visitas</h3><p class="sub">Saliendo un lunes a las 7:00 a. m.</p><table class="tab"><tr><th>Municipio</th><th>Día</th><th>Horario</th></tr>' + ag.map(function (v) { return v.tramos.map(function (t, i) { return "<tr><td>" + (i ? "" : esc(titulo(mu[v.m].muni))) + "</td><td>" + diaTxt(t[0]) + "</td><td>" + hora(t[0]) + " a " + hora(t[1]) + "</td></tr>"; }).join(""); }).join("") +
      '</table><p class="sub" style="margin-top:14px">El asesor viaja y atiende de 7:00 a. m. a 6:00 p. m. y ' + (P.semana === 7 ? "trabaja todos los días" : P.semana === 6 ? "descansa los domingos" : "descansa los fines de semana") + ". No se descuentan festivos.</p>");
  }
  var LET = [];
  var LCAR = null;
  function letreros() { $("let").innerHTML = ""; LCAR = null; if (MODO === "ait") { LCAR = document.createElement("div"); LCAR.className = "le av"; LCAR.style.display = "none"; $("let").appendChild(LCAR); } LET = MODO === "ait" ? RUTA_ACT.map(function (m) { var e = document.createElement("div"); e.className = "le"; e.innerHTML = "<b>" + esc(titulo(m.muni)) + "</b><span></span>"; $("let").appendChild(e); return e; }) : []; }
  function varado(est) { return est.eq.estado === "viaja" && EVS.some(function (e) { return e.id === "r-dem" && est.t >= e.a && est.t < e.b; }); }
  var LF = null, uF = 0;
  function mueveLet() { if (!LET.length) return; var est = MO.estado(), ah = performance.now(); if (LCAR) { var av = est.incap > 0 ? "Asesor incapacitado, vuelve en " + tiempo(est.incap) : varado(est) ? "Vía cerrada o vehículo varado" : est.sinRed > 0 ? "Sin internet, vuelve en " + tiempo(est.sinRed) : "", pc = av && RU.carro(); LCAR.style.display = av && pc && pc.ve ? "" : "none"; if (av && pc) { if (LCAR.textContent !== av) LCAR.textContent = av; LCAR.style.transform = "translate(" + pc.x.toFixed(1) + "px," + pc.y.toFixed(1) + "px) translate(-50%,-100%)"; } } if (ah - uF > 400) { uF = ah; LF = MO.faltan(); } RU.letreros().forEach(function (l, i) { var e = LET[i]; if (!e) return; e.style.transform = "translate(" + (l.x * innerWidth).toFixed(1) + "px," + (l.y * innerHeight).toFixed(1) + "px) translate(-50%,-50%)"; e.style.display = l.ve ? "" : "none"; var n = est.colas[i].length, fa = LF && LF[i], t = n + (n === 1 ? " espera" : " esperan") + (est.eq.estado === "atiende" && est.eq.i === i ? "" : fa != null ? ", llega en " + (fa < 1440 ? tiempo(Math.round(fa / 10) * 10) : mil(fa / 1440, 1) + " días") : ""); if (e.lastChild.textContent !== t) e.lastChild.textContent = t; e.classList.toggle("on", est.eq.estado === "atiende" && est.eq.i === i); }); }

  function abreMuni(i) {
    var m = RUTA_ACT[i], es = MO.estado(), fa = MO.faltan()[i], n = es.colas[i].length, c = $("pers"); if (!m) return; ROL = null; c.hidden = false;
    c.innerHTML = '<button class="cer" aria-label="Cerrar">×</button><h3>' + esc(titulo(m.muni)) + "</h3><p>" + mil(m.afi) + " afiliados" + (m.pob ? " de " + mil(m.pob) + " habitantes" : "") + (m.ind ? ", " + mil(m.ind) + " indígenas" : "") + ". Esperan <b>" + mil(n) + "</b> y van <b>" + mil(es.atendidos[i]) + "</b> atendidos. " + (es.eq.estado === "atiende" && es.eq.i === i ? "El asesor está aquí." : "El asesor llega en <b>" + (fa < 1440 ? tiempo(fa) : mil(fa / 1440, 1) + " días") + "</b>.") + "</p>"; c.querySelector(".cer").onclick = function () { c.hidden = true; };
  }

  /* ==================== RECLAMOS ==================== */
  var GLO = [], tQ = 0;
  function globosFuera() { GLO.forEach(function (g) { g.e.remove(); if (g.a.br === "saluda") g.a.br = ""; }); GLO = []; }
  function globo(a, t, mal) { if (GLO.length > 6 || GLO.some(function (g) { return g.a === a; })) return; var e = document.createElement("div"); e.className = "gl" + (mal ? " mal" : ""); e.textContent = t; $("glo").appendChild(e); GLO.push({ a: a, e: e, h: performance.now() + 3400 }); }
  function mueveGlobos() { var n = performance.now(); GLO = GLO.filter(function (g) { if (n > g.h || !g.a.activa) { g.e.remove(); if (g.a.br === "saluda") g.a.br = ""; return false; } var q = E.punto(g.a); g.e.style.transform = "translate(" + q.x.toFixed(1) + "px," + q.y.toFixed(1) + "px) translate(-50%,-100%)"; g.e.style.display = q.ve ? "" : "none"; return true; }); }
  var DICHO = []; function elige1(l) { var f = l.filter(function (x) { return DICHO.indexOf(x) < 0; }), x = (f.length ? f : l)[Math.floor(Math.random() * (f.length || l.length))]; if (typeof x === "string") { DICHO.push(x); if (DICHO.length > 5) DICHO.shift(); } return x; }
  function frase(w, es) {
    var t = Math.max(5, Math.round(w / 5) * 5), q = w >= 60 ? "Llevo " + tiempo(Math.round(w / 10) * 10).replace(" h", w < 120 ? " hora" : " horas").replace(" min", " minutos") : "Llevo " + t + " minutos";
    if (es.falla > 0) return elige1(LUZ ? ["¿Y ahora se fue la luz?", "¿Nos van a atender sin luz?", "¿Y ahora qué hacemos?", "Nadie explica nada"] : ["¿Otra vez se cayó el sistema?", "¿Y cuánto se demora en volver?", "Siempre es lo mismo con el sistema", "Nadie explica nada", "¿Y si lo hacen a mano?"]);
    if (es.pausa) return elige1(["¿A qué hora vuelven a abrir?", "¿Todos almuerzan a la misma hora?"]);
    if (w > P.promesa * 3) return elige1(["¡" + q + " esperando!", "¡Abran más puestos!", "¡Esto es una falta de respeto!", "¡Quiero poner una queja!", "¡Perdí toda la mañana!", "¿Quién responde aquí?"]);
    return elige1([q + " esperando", "¿Cuánto falta para mi turno?", "¿Ya casi me llaman?", "Tengo que volver al trabajo", "Esto no se mueve", "Señorita, ¿por qué turno van?"]);
  }
  function reclamos(es) {
    if (!corre || vel() > 5) return; var n = performance.now(); if (n < tQ) return; var li = P.promesa * 1.5, c = es.cola.filter(function (p) { return es.t - p.a > li; }), peor = c.filter(function (p) { return es.t - p.a > P.promesa * 3; }).length, fu = es.cola.length ? peor / es.cola.length : 0; tQ = n + 900 + Math.random() * 1200; if (!c.length) return;
    tQ = n + (6500 - 4200 * Math.min(1, c.length / 18)) * (.7 + Math.random() * .6); var pl0 = E.plano().per, v = c.map(function (p) { return pl0[p.id]; }).filter(function (a) { return a && a.activa && !a.mov && (a.donde === "silla" || a.donde === "pie" || a.donde === "fuera"); }); if (!v.length) return;
    var a = elige1(v), w = es.t - a.p.a, tx = frase(w, es), f = Math.min(1, w / P.promesa / 5); globo(a, tx, w > P.promesa * 3); a.br = "saluda"; S.queja(tx.replace(/[¡¿]/g, ""), Math.max(-1, Math.min(1, a.x / (E.plano().W / 2))) * .8, f, a.lar); if (fu > .5 && c.length > 9 && Math.random() < .35 && S.abucheo(c.length)) for (var i = 0; i < 4; i++) { a = elige1(v); globo(a, "¡Buuu!", true); a.br = "saluda"; }
  }

  function ponModo(m, sin) {
    if (m === MODO && SEL) return; para(); cierraPers(); MODO = m; Array.prototype.forEach.call(document.querySelectorAll(".modos button"), function (b) { b.classList.toggle("on", b.getAttribute("data-m") === m); }); var a = m === "ait"; $("vistas").hidden = a; $("b-dec").hidden = a; cierraQue(); globosFuera();
    E.G.vacia(); E.mostrar(!a); E.G.visible(true); RU.mostrar(a); $("ley").innerHTML = a ? '<span><i style="background:#E65404"></i>Esperando en toda la ruta</span>' : LEY; VI = a ? 5 : 1; velTxt(); E.sol.shadow.camera.right = 0; if (!a) { letreros(); var q = E.plano(); if (q) q.o.clave = ""; }
    if (sin) return; if (a) { var ds = Object.keys(DATA.aitDep).sort(), d = SEL && SEL.o && ds.filter(function (x) { return D.n(x) === D.n(SEL.o.depto); })[0]; OF_ANT = SEL && SEL.o; eligeRuta(d || ds[0]); } else if (!SEL || !SEL.o) elige(OF_ANT || DATA.oficinas.filter(function (o) { return o.visDia > 0; })[0]);
  }
  var OF_ANT = null, LEY = '<span><i style="background:#D3DEEF"></i>Llegadas por hora</span><span><i style="background:#0B2E6F"></i>Esperando, pronóstico</span><span><i style="background:#E65404"></i>Esperando, este día</span>';
  document.querySelector(".modos").onclick = function (e) { var b = e.target.closest("button"); if (b && DATA) ponModo(b.getAttribute("data-m")); };

  /* ==================== BUSCADOR ==================== */
  var OPC = [], iO = 0, FT = "", MASO = 0;
  function tipos() { var a = MODO === "ait"; $("tipos").hidden = a; if (a) return; var c = {}; DATA.oficinas.forEach(function (o) { c[o.tipo] = (c[o.tipo] || 0) + 1; }); $("tipos").innerHTML = [""].concat(D.MODELOS).map(function (k) { return '<button data-t="' + k + '"' + (k === FT ? ' class="on"' : "") + (k ? ' title="' + MODELO[k] + '"' : "") + ">" + (k || "Todas") + " <small>" + mil(k ? c[k] || 0 : DATA.oficinas.length) + "</small></button>"; }).join(""); }
  $("tipos").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; FT = b.getAttribute("data-t"); tipos(); lista(); $("q").focus(); };
  function busca() { cierraHojas(); $("busca").hidden = false; $("q").value = ""; $("q").placeholder = MODO === "ait" ? "Departamento" : "Oficina, municipio o departamento"; MASO = 0; tipos(); lista(); $("q").focus(); }
  function lista() { var t = D.n($("q").value).split(" ").filter(Boolean); if (MODO === "ait") OPC = Object.keys(DATA.aitDep).sort().filter(function (d) { return t.every(function (x) { return D.n(d).indexOf(x) >= 0; }); }).map(function (d) { return { n: titulo(d), l: pl(DATA.aitDep[d].length, "municipio con asesor itinerante", "municipios con asesor itinerante"), t: "A-IT", f: function () { eligeRuta(d); } }; });
    else { var to = DATA.oficinas.filter(function (o) { var s = D.n(o.nombre + " " + o.muni + " " + o.depto); return (!FT || o.tipo === FT) && t.every(function (x) { return s.indexOf(x) >= 0 || x === o.tipo; }); }).sort(function (a, b) { return FT || t.length ? a.nombre.localeCompare(b.nombre) : (b.visDia || 0) - (a.visDia || 0); }); MASO = Math.max(0, to.length - 120);
      OPC = to.slice(0, 120).map(function (o) { return { n: titulo(o.nombre), l: titulo(o.muni) + ", " + titulo(o.depto) + (o.visDia ? " · " + mil(o.visDia) + " al día" : " · sin visitas registradas"), t: o.tipo, f: function () { elige(o); } }; }); }
    iO = 0; $("lista").innerHTML = OPC.length ? OPC.map(function (o, i) { return '<li role="option" data-i="' + i + '"' + (i ? "" : ' class="on"') + "><b>" + esc(o.n) + "</b><small>" + esc(o.l) + "</small><i>" + esc(o.t) + "</i></li>"; }).join("") : "<p>No hay ninguna con ese nombre.</p>"; if (MODO !== "ait" && MASO) $("lista").insertAdjacentHTML("beforeend", "<p>Hay " + mil(MASO) + " más: escriba el nombre o el municipio.</p>"); $("lista").scrollTop = 0; }
  $("b-of").onclick = function (e) { e.stopPropagation(); $("busca").hidden ? busca() : $("busca").hidden = true; }; $("q").addEventListener("input", lista); $("lista").onclick = function (e) { var l = e.target.closest("li"); if (l) OPC[+l.dataset.i].f(); };
  $("q").addEventListener("keydown", function (e) { if (e.key === "Enter" && OPC[iO]) OPC[iO].f(); else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); iO = lim(iO + (e.key === "ArrowDown" ? 1 : -1), 0, OPC.length - 1); Array.prototype.forEach.call($("lista").children, function (l, i) { l.classList.toggle("on", i === iO); if (i === iO) l.scrollIntoView({ block: "nearest" }); }); } });
  document.addEventListener("pointerdown", function (e) { if (!e.target.closest("#busca,#b-of")) $("busca").hidden = true;  if (!e.target.closest("#menu,#b-men")) $("menu").hidden = true; });

  /* ==================== BOTONES ==================== */
  function marcaVista(v) { Array.prototype.forEach.call($("vistas").children, function (b) { b.classList.toggle("on", b.getAttribute("data-v") === v); }); }
  $("vistas").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; cierraPers(); marcaVista(b.getAttribute("data-v")); E.vista(b.getAttribute("data-v")); };
  /* ==================== ¿Y SI…? ====================
     ev(m, v): algo que pasa en este momento, sobre el motor «m».
     va(v): cambia las variables y repite el día. {n} y {m} son las
     casillas que llena la persona. */
  var MIN = [1, 1440, "min"], AF = "afiliados", AS = "asesores";
  var ICO = { gente: '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.3M15 5.2a3.25 3.25 0 0 1 0 6.1"/>', caso: '<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5M12 11.5v3.5M12 17.5v.01"/>', cansa: '<path d="M13 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M10 8l-4 4 4 4M6 12h9"/>', estrella: '<path d="m12 4 2.4 5 5.600.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.600 9z"/>', fuera: '<path d="M10 11.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5M4 20v-1.5A3.5 3.5 0 0 1 7.5 15H12M16 14l5 5M21 14l-5 5"/>', mas: '<path d="M10 11.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5M4 20v-1.5A3.5 3.5 0 0 1 7.5 15H12M18.5 13.5v6M15.5 16.5h6"/>', caida: '<path d="M4 5h16v11H4zM9 20h6M12 16v4M10 8.5l4 4M14 8.5l-4 4"/>', luz: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>', lento: '<path d="M7 4h10M7 20h10M8 4c0 5 8 5.5 8 8s-8 3-8 8M16 4c0 5-8 5.5-8 8s8 3 8 8"/>', reloj: '<path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3.5 2"/>', sube: '<path d="M4 17l6-6 4 4 6-7M15 8h5v5"/>', baja: '<path d="M4 7l6 6 4-4 6 7M15 16h5v-5"/>', sede: '<path d="M4 21V8l8-4 8 4v13M9 21v-6h6v6"/>', movil: '<path d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M11 18h2"/>', carro: '<path d="M4 16v-4l2-5h9l4 5h1v4h-2M4 16h2M10 16h4"/><circle cx="8" cy="16.5" r="2"/><circle cx="16" cy="16.5" r="2"/>' };
  function ico(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[k] + "</svg>"; }
  /* c: título; t: la frase completa; ev: pasa ahora; va: cambia las variables y repite el día;
     llega: gente o apoyo que viene en camino (se ve llegar antes de que cuente); dura: cuánto se ve en la tarjeta */
  var TABS = { of: [["afi", "Afiliados"], ["ase", "Asesores"], ["sis", "Sistema y luz"], ["dia", "Demanda y horario"]], ait: [["via", "Viaje y asesor"], ["dem", "Demanda"]] }, TAB = { of: "afi", ait: "via" };
  var QUE = {
    of: [
      { g: "afi", id: "juntos", i: "gente", c: "Llega un bus con gente", t: "Llegan {n} afiliados juntos", n: [20, 1, 300, AF], llega: "bus", co: "#0B2E6F", ev: function (m, v) { m.llegan(v.n); return 1; } },
      { g: "afi", id: "dificil", i: "caso", c: "Llegan casos difíciles", t: "Llegan {n} casos difíciles de {m} minutos cada uno", n: [2, 1, 60, "casos"], m: [40, 5, 240, "min c/u"], llega: "pie", co: "#683065", ev: function (m, v) { m.llegan(v.n, v.m); return 1; } },
      { g: "afi", id: "cansan", i: "cansa", c: "Se cansan de esperar y se van", t: "Los afiliados se cansan y se van a los {m} minutos de espera", m: [45, 5, 480, "min"], va: function (v) { return { paciencia: v.m }; } },
      { g: "afi", id: "prio", i: "estrella", c: "Más atención prioritaria", t: "{n} de cada 100 afiliados tienen atención prioritaria", n: [20, 1, 100, "de cada 100"], va: function (v) { return { prio: v.n / 100 }; } },
      { g: "ase", id: "ausente", i: "fuera", c: "Se ausentan asesores", t: "Se ausentan {n} asesores durante {m} minutos", n: [1, 1, 60, AS], m: [60].concat(MIN), dura: 1, co: "#E65404", ev: function (m, v) { return m.sale(v.m, v.n); }, no: "No queda ningún asesor en su puesto." },
      { g: "ase", id: "apoyo", i: "mas", c: "Llega apoyo", t: "Llegan {n} asesores de apoyo durante {m} minutos", n: [1, 1, 20, AS], m: [120].concat(MIN), dura: 1, llega: "apoyo", co: "#00A6A5", ev: function (m, v) { m.refuerza(v.n, v.m); return 1; } },
      { g: "ase", id: "renuncia", i: "cansa", c: "Renuncian sin reemplazo", t: "Renuncian {n} asesores y no hay reemplazo", n: [1, 1, 60, AS], va: function (v) { return P.c - v.n >= 1 ? { c: P.c - v.n } : null; }, no: "La oficina quedaría sin asesores." },
      { g: "ase", id: "corta", i: "reloj", c: "Atienden más rápido", t: "Cada atención dura {m} minutos menos", m: [2, .5, 60, "min menos"], va: function (v) { return P.s - v.m >= 1 ? { s: P.s - v.m } : null; }, no: "La atención quedaría en menos de un minuto." },
      { g: "sis", id: "falla", i: "caida", c: "Se cae el sistema", t: "Se cae el sistema durante {m} minutos", m: [30].concat(MIN), dura: 1, co: "#AB1036", ev: function (m, v) { m.falla(v.m); return 1; } },
      { g: "sis", id: "lento", i: "lento", c: "El sistema va lento", t: "El sistema va lento: atender toma {n} % más durante {m} minutos", n: [30, 5, 300, "% más"], m: [60].concat(MIN), dura: 1, co: "#B36A00", ev: function (m, v) { m.lento(v.n, v.m); return 1; } },
      { g: "sis", id: "luz", i: "luz", c: "Se va la luz", t: "Se va la luz durante {m} minutos", m: [20].concat(MIN), dura: 1, co: "#1c2431", ev: function (m, v) { m.falla(v.m); return 1; }, fx: function () { LUZ = true; } },
      { g: "dia", id: "crece", i: "sube", c: "Crece la población afiliada", t: "La población afiliada crece {n} %", n: [10, -90, 300, "%"], va: function (v) { return pobla(1 + v.n / 100); } },
      { g: "dia", id: "ips", i: "sede", c: "Una IPS amplía servicios", t: "Una IPS amplía sus servicios y atrae {n} afiliados nuevos", n: [500, 1, 500000, AF], va: function (v) { return P.afi > 0 ? pobla((P.afi + v.n) / P.afi) : null; }, no: "Esta oficina no tiene población registrada." },
      { g: "dia", id: "cierra", i: "sede", c: "Cierra una oficina cercana", t: "Cierra una oficina cercana y llegan {n} afiliados más al día", n: [50, 1, 2000, "más al día"], va: function (v) { return { dia: P.dia + v.n }; } },
      { g: "dia", id: "digital", i: "movil", c: "Más canales digitales", t: "{n} % de las visitas se resuelve por canales digitales", n: [15, 1, 95, "%"], va: function (v) { return { dia: Math.max(1, Math.round(P.dia * (1 - v.n / 100) * 10) / 10) }; } },
      { g: "dia", id: "antes", i: "reloj", c: "Abre más temprano", t: "La oficina abre {m} minutos antes", m: [60, 15, 240, "min antes"], va: function (v) { return P.jornada + v.m / 60 <= 14 && P.apertura - v.m >= 240 ? { estira: (P.estira || 0) + v.m, apertura: P.apertura - v.m, jornada: P.jornada + v.m / 60, pausaIni: P.pausaIni != null ? P.pausaIni + v.m : null } : null; }, no: "La jornada quedaría demasiado larga." },
      { g: "dia", id: "despues", i: "reloj", c: "Cierra más temprano", t: "La oficina cierra {m} minutos antes", m: [60, 15, 480, "min antes"], va: function (v) { return P.jornada - v.m / 60 >= 1 ? { jornada: P.jornada - v.m / 60 } : null; }, no: "La jornada quedaría en menos de una hora." }],
    ait: [
      { g: "via", id: "r-dem", i: "carro", c: "Vía cerrada o vehículo varado", t: "El viaje se demora {m} minutos más", m: [180, 10, 10080, "min más"], dura: 1, co: "#E65404", ev: function (m, v) { m.demora(v.m); return 1; } },
      { g: "via", id: "r-inc", i: "fuera", c: "El asesor se incapacita", t: "El asesor se incapacita {m} minutos", m: [1440, 60, 43200, "min"], dura: 1, co: "#683065", ev: function (m, v) { m.incapacita(v.m); return 1; } },
      { g: "via", id: "r-red", i: "caida", c: "Municipio sin internet", t: "El municipio se queda sin internet {m} minutos", m: [120, 5, 2880, "min"], dura: 1, co: "#AB1036", ev: function (m, v) { m.red(v.m); return 1; } },
      { g: "via", id: "r-ase", i: "mas", c: "Más asesores en la ruta", t: "Se suman {n} asesores a la ruta", n: [1, 1, 5, AS], va: function (v) { return P.c + v.n <= 6 ? { c: P.c + v.n } : null; }, no: "El simulador llega hasta 6 asesores en la ruta." },
      { g: "via", id: "r-via", i: "carro", c: "Viajes más cortos", t: "Cada viaje dura {m} minutos menos", m: [30, 5, 600, "min menos"], va: function (v) { return P.viaje - v.m / 60 >= .25 ? { viaje: P.viaje - v.m / 60 } : null; }, no: "El viaje quedaría en menos de 15 minutos." },
      { g: "via", id: "r-cor", i: "reloj", c: "Atienden más rápido", t: "Cada atención dura {m} minutos menos", m: [2, .5, 60, "min menos"], va: function (v) { return P.s - v.m >= 1 ? { s: P.s - v.m } : null; }, no: "La atención quedaría en menos de un minuto." },
      { g: "dem", id: "r-bri", i: "gente", c: "Brigada de salud", t: "Una brigada de salud lleva {n} afiliados al municipio que sigue o donde está", n: [30, 1, 500, AF], co: "#0B2E6F", ev: function (m, v) { m.llegan(v.n, m.estado().eq.i); return 1; } },
      { g: "dem", id: "r-jun", i: "gente", c: "Solicitudes de más en la ruta", t: "Llegan {n} solicitudes más, repartidas en la ruta", n: [20, 1, 500, "solicitudes"], co: "#0B2E6F", ev: function (m, v) { m.llegan(v.n); return 1; } },
      { g: "dem", id: "r-cre", i: "sube", c: "Crece la población afiliada", t: "La población afiliada crece {n} %", n: [10, -90, 300, "%"], va: function (v) { return pobla(1 + v.n / 100, 2); } },
      { g: "dem", id: "r-dig", i: "movil", c: "Más canales digitales", t: "{n} % de las solicitudes se resuelve por canales digitales", n: [15, 1, 95, "%"], va: function (v) { return { dia: Math.max(.5, Math.round(P.dia * (1 - v.n / 100) * 10) / 10) }; } }]
  };
  function pobla(k) { return { afi: Math.round(P.afi * k), dia: Math.max(MODO === "ait" ? .5 : 1, Math.round(P.dia * k * 10) / 10) }; }
  var QV = {};      /* lo que la persona escribió en cada casilla */
  function montaQue() {
    $("que").innerHTML = '<div class="cab"><h2>¿Y si…?</h2><button class="cer" aria-label="Cerrar">×</button></div><div class="tabs" role="tablist">' + TABS[MODO].map(function (t) { return '<button role="tab" data-t="' + t[0] + '" aria-selected="' + (TAB[MODO] === t[0]) + '">' + t[1] + "</button>"; }).join("") + '</div><div class="li">' + QUE[MODO].map(function (q, i) {
      if (q.g !== TAB[MODO]) return ""; var pu = ACT[q.id], cel = function (c) { var d = q[c], v = QV[q.id + c]; return d ? '<label><input type="number" inputmode="decimal" data-c="' + c + '" value="' + (v != null ? v : d[0]) + '" min="' + d[1] + '" max="' + d[2] + '"><span>' + d[3] + "</span></label>" : ""; };
      return '<div class="q" data-i="' + i + '"><i class="ic">' + ico(q.i) + '</i><div class="ti"><b>' + q.c + "</b><small>" + (q.ev ? "Pasa ahora" : "Todo el día") + '<em class="eq"></em></small></div><div class="ca">' + cel("n") + cel("m") + '</div><button class="bt' + (pu ? " no" : "") + '">' + (pu ? "Quitar" : "Probar") + "</button></div>";
    }).join("") + "</div>"; equiv();
  }
  /* los minutos largos también se leen en horas o días */
  function equiv() { Array.prototype.forEach.call($("que").querySelectorAll(".q"), function (d) { var x = d.querySelector('[data-c="m"]'), v = x && +x.value; d.querySelector(".eq").textContent = v >= 90 ? " · " + tiempo(v) : ""; }); }
  function cierraQue() { $("que").hidden = true; $("b-que").classList.remove("on"); }
  $("b-que").onclick = function () { if (!SEL) return; if ($("que").hidden) { cierraHojas(); montaQue(); $("que").hidden = false; this.classList.add("on"); } else cierraQue(); };
  /* ---------- tarjetas de lo que está pasando ---------- */
  var hE = "";
  function pintaEvs() {
    var t = MO ? MO.estado().t : 0, h = EVS.filter(function (e) { return t < e.b; }).map(function (e) { var r = e.b - t, vi = t < e.a; return '<div class="ev" style="--c:' + e.co + '"><i class="ic">' + ico(e.i) + "</i><div><b>" + esc(e.c) + "</b><small>" + (vi ? e.vi : e.du ? "termina en " + tiempo(Math.max(1, r)) : e.ya) + '</small><u style="width:' + Math.round(100 * (vi ? 1 : lim(r / (e.b - e.a), 0, 1))) + '%"></u></div></div>'; }).join("") +
      Object.keys(ACT).map(function (id) { return '<div class="ev fijo"><i class="ic">' + ico(ACT[id].i) + "</i><div><b>" + esc(ACT[id].c) + "</b><small>" + ACT[id].x + '</small></div><button data-q="' + id + '" aria-label="Quitar este supuesto">×</button></div>'; }).join("");
    if (h !== hE) { hE = h; $("evs").innerHTML = h; }
  }
  $("evs").onclick = function (e) { var b = e.target.closest("button"); if (b) quitaSup(b.getAttribute("data-q")); };
  function limpiaSup() { ACT = {}; REN = 0; EVS = []; PEND = []; APM = 0; LUZ = false; if (MO && $("evs")) $("evs").innerHTML = hE = ""; }
  /* deshace un supuesto: devuelve lo que cambió, sin tocar lo demás */
  function quitaSup(id) { var a = ACT[id]; if (!a) return; delete ACT[id]; if (id === "renuncia") REN = 0; var p = {}; Object.keys(a.de).forEach(function (k) { p[k] = typeof a.de[k] === "number" && typeof a.a[k] === "number" && typeof P[k] === "number" && k !== "paciencia" && k !== "prio" ? Math.round((P[k] - a.a[k] + a.de[k]) * 1000) / 1000 : a.de[k]; if (k === "dia") p[k] = Math.max(MODO === "ait" ? .5 : 1, p[k]); if (k === "c") p[k] = Math.max(1, p[k]); }); desdeCero(p); if (!$("que").hidden) montaQue(); mensaje("Listo: el día vuelve a correr sin ese supuesto."); }
  function finDe(m) { if (MODO === "ait") m.avanzar(30 * 1440); else m.avanzar(m.estado().cierre - m.estado().t + 4000); return m.kpi(); }
  function nuevoMotor(p) { return MODO === "ait" ? M.Ruta(conPesos(p), SEMI) : M.Oficina(p, SEMI); }
  function cambioTxt(a, b, x, y) { var u = tiempo(a), w = tiempo(b), o = x != null && pct(x) !== pct(y) ? ", y los atendidos a tiempo, de " + pct(x) + " a " + pct(y) : ""; return u === w ? " casi no cambia: " + u + o : " pasa de " + u + " a " + w + o; }
  function dice(q, v) { var t = q.t.replace(/\{([nm])\}/g, function (x, c) { return mil(v[c], 1); }); if (v.n === 1) t = t.replace(/^Llegan 1 /, "Llega 1 ").replace("Se ausentan", "Se ausenta").replace("Renuncian", "Renuncia").replace("Se suman", "Se suma").replace("1 asesores", "1 asesor").replace("1 casos difíciles", "1 caso difícil").replace(" cada uno", "").replace("1 afiliados", "1 afiliado").replace("afiliado juntos", "afiliado"); return t; }
  $("que").addEventListener("input", function (e) { var d = e.target.closest(".q"); if (!d) return; var q = QUE[MODO][+d.dataset.i]; if (e.target.value !== "") QV[q.id + e.target.dataset.c] = +e.target.value; equiv(); });
  $("que").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); e.target.closest(".q").querySelector(".bt").click(); } });
  $("que").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || !SEL) return; if (b.classList.contains("cer")) return cierraQue(); if (b.hasAttribute("data-t")) { TAB[MODO] = b.getAttribute("data-t"); return montaQue(); } var d = b.closest(".q"), q = QUE[MODO][+d.dataset.i], v = {}, mal = false;
    if (b.classList.contains("no")) return quitaSup(q.id);
    Array.prototype.forEach.call(d.querySelectorAll("input"), function (x) { var l = q[x.dataset.c], n = parseFloat(x.value); if (!isFinite(n) || n < l[1] || n > l[2]) { mal = true; x.focus(); mensaje("Escriba un número entre " + mil(l[1], 1) + " y " + mil(l[2]) + "."); } if (x.dataset.c === "n") n = Math.round(n); v[x.dataset.c] = n; }); if (mal) return;
    var tx = dice(q, v);
    if (q.ev) {
      var es = MO.estado(); if (MODO === "of" && es.cerrado) return mensaje("La oficina ya cerró: vuelva a la apertura para probarlo.");
      var es0 = es.t, le = q.llega ? lim(E.camina(), 1, 5) : 0, f = MO.foto(), an = nuevoMotor(P).revela(f), de = nuevoMotor(P).revela(f); if (le) { an.avanzar(le); de.avanzar(le); } if (!q.ev(de, v)) return mensaje(q.no); var A = finDe(an), Z = finDe(de);
      cierraQue(); if (es.t === 0 && !corre && le) { anda(); }
      if (le) { if (q.llega === "apoyo") { APM = Math.max(APM, v.n); reconstruye(); var ks = []; for (var k = 0; k < v.n; k++) ks.push(P.c + k); E.apoyo(ks, le); } else E.grupo(v.n, le, q.llega === "bus"); PEND.push({ t: es0 + le, f: function () { q.ev(MO, v); } }); } else { q.ev(MO, v); if (q.fx) q.fx(v); }
      EVS.push({ id: q.id, i: q.i, co: q.co, t: tx, a: es0 + le, b: es0 + le + (q.dura ? v.m : MODO === "ait" ? 240 : 12), du: q.dura, vi: q.llega === "bus" ? "vienen llegando" : "en camino", ya: "ya llegaron", c: q.c }); S.suceso(q.id);
      mensaje(tx + ". " + (MODO === "ait" ? "En los próximos 30 días la espera promedio" + cambioTxt(A.esperaProm, Z.esperaProm) : "Hoy la espera promedio" + cambioTxt(A.esperaProm, Z.esperaProm, A.ok, Z.ok)) + ".", null, null, 11000); if (!corre) anda();
    } else {
      var p = q.va(v); if (!p) return mensaje(q.no || "Con ese valor no se puede."); var a0 = Object.assign({}, P), r0, r1, ant = {}; Object.keys(p).forEach(function (k) { ant[k] = a0[k]; }); cierraQue(); ACT[q.id] = { i: q.i, c: q.c, x: ["n", "m"].filter(function (z) { return q[z]; }).map(function (z) { return mil(v[z], 1) + " " + q[z][3]; }).join(", "), t: tx, de: ant, a: p }; if (q.id === "renuncia") REN = v.n; desdeCero(p); S.suceso(q.id);
      if (MODO === "ait") { r0 = anaRuta(a0); r1 = anaRuta(P); mensaje(tx + ". El uso de la capacidad pasa de " + pct(r0.uso) + " a " + pct(r1.uso) + ".", null, null, 11000); }
      else { r0 = M.jornadas(a0, 30); r1 = M.jornadas(P, 30); mensaje(tx + ". En un día típico la espera" + cambioTxt(r0.espera, r1.espera, r0.ok, r1.ok) + (r1.idos >= .5 ? ". Se irían " + mil(r1.idos) + " sin atención" : "") + ".", "Ver resultado", pintaRes, 11000); } if (!corre) anda();
    }
  });
  function desdeCero(p) { var an = corre; lleva(p); reinicia(); if (an) anda(); }
  $("b-son").onclick = function () { var v = !S.si(); S.poner(v); this.classList.toggle("on", v); this.setAttribute("aria-pressed", v); this.querySelector(".si").toggleAttribute("hidden", !v); this.querySelector(".no").toggleAttribute("hidden", v); if (v) S.toque(76); };
  $("b-full").onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); };
  $("b-men").onclick = function () { $("menu").hidden = !$("menu").hidden; menuCal(); }; function panel(v) { $("var").classList.toggle("cerrado", !v); $("b-abre").hidden = v; margenes(); } $("b-cierra").onclick = function () { panel(false); }; $("b-abre").onclick = function () { panel(true); };
  document.addEventListener("keydown", function (e) { if (/INPUT/.test(e.target.tagName) && e.target.type !== "range") { if (e.key === "Escape") $("busca").hidden = true; return; } if (e.key === "Escape") { cierraHojas(); cierraQue(); cierraPers(); $("busca").hidden = true; } else if (e.key === " " && !/BUTTON/.test(e.target.tagName)) { e.preventDefault(); corre ? para() : anda(); } });

  /* ==================== DATOS ==================== */
  function lista0(T, meta) {
    try { DATA = D.desdeTablas(T, meta); } catch (e) { return error(e.message); } CAL = {}; SEL = null; document.body.classList.remove("sin-datos"); $("entrada").classList.add("va"); $("m-arch").textContent = meta.nombre + " · " + meta.fecha; margenes();
    var h = location.hash.match(/#(oficina|ruta)=(.+)/), id = h && decodeURIComponent(h[2]); if (h && h[1] === "ruta" && DATA.aitDep[id]) { MODO = ""; ponModo("ait", true); return eligeRuta(id); } MODO = "of"; try { id = id || localStorage.getItem("sim-ultima"); } catch (e) {} var o = DATA.oficinas.filter(function (x) { return x.id === id; })[0]; elige(o || DATA.oficinas.slice().sort(function (a, b) { return (b.visDia || 0) - (a.visDia || 0); })[0]); if (!o) busca();
  }
  function error(t) { if (DATA) mensaje(t); else $("e-err").textContent = t; }
  async function carga(f) { $("e-err").textContent = ""; if (DATA) mensaje("Leyendo el archivo…"); else $("e-enl").textContent = "Leyendo el archivo…"; try { await f(); if (DATA) $("mensaje").classList.remove("on"); } catch (e) { var m = (e && e.message) || ""; if (!(e && (e.name === "AbortError" || /abort|cancelado/i.test(m)))) error(m === "permiso-denegado" ? "Hay que permitir la lectura del archivo para poder abrirlo." : m); else if (DATA) $("mensaje").classList.remove("on"); } $("e-enl").textContent = "Enlazar archivo de datos"; }
  $("e-enl").onclick = function () { carga(function () { return window.DatosDEP.cargarCompleto(); }); }; $("e-act").onclick = function () { carga(function () { return window.DatosDEP.actualizar(); }); };
  $("menu").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; $("menu").hidden = true; var x = b.getAttribute("data-x"); if (x === "act") $("e-act").onclick(); else if (x === "cam") $("e-enl").onclick(); else window.DatosDEP.desconectar().then(function () { location.hash = ""; location.reload(); }); };

  /* ==================== ARRANQUE ==================== */
  function margenes() { var a = innerWidth, m = a <= 820; E.margenes(!DATA ? { l: a > 900 ? a * .34 : 0, r: 0, t: 0, b: 0 } : m ? { l: 0, r: 0, t: 120, b: 190 } : { l: 262, r: $("var").classList.contains("cerrado") ? 10 : 262, t: 58, b: 172 }); }
  try { E = window.ESCENA.crear($("lienzo")); } catch (e) { $("e-p").textContent = "Este navegador no puede mostrar gráficos 3D. Pruebe con Chrome o Edge actualizado."; $("e-enl").hidden = true; return; }
  /* calidad: automática según el equipo, o la que elija la persona */
  var NOMN = ["Plano, sin 3D", "Liviana", "Media", "Alta"], CALI = "auto"; try { CALI = localStorage.getItem("sim-calidad") || "auto"; } catch (e) {}
  function calidad(v) { CALI = v; try { localStorage.setItem("sim-calidad", v); } catch (e) {} E.nivel(v === "auto" ? E.supone() : +v, v === "auto"); if (RU && MODO === "ait" && SEL) { RU.construir(RUTA_ACT); E.mostrar(false); E.G.visible(true); } else if (SEL && MO) E.coloca(MO.estado()); menuCal(); }
  function menuCal() { $("cal").innerHTML = "<b>Calidad de la imagen</b>" + [["auto", "Automática"], ["3", "Alta"], ["2", "Media"], ["1", "Liviana"], ["0", "Plano, sin 3D"]].map(function (x) { return '<button data-n="' + x[0] + '"' + (CALI === x[0] ? ' class="on"' : "") + (+x[0] > 0 && !E.supone() && !E.ren ? " disabled" : "") + ">" + x[1] + (x[0] === "auto" && CALI === "auto" ? " <small>" + NOMN[E.enNivel()].toLowerCase() + "</small>" : "") + "</button>"; }).join("") + "<small>El resultado es el mismo en todas; solo cambia el dibujo.</small>"; }
  $("cal").onclick = function (e) { var b = e.target.closest("button"); if (b) { calidad(b.getAttribute("data-n")); e.stopPropagation(); } };
  E.nivel(CALI === "auto" ? E.supone() : +CALI, CALI === "auto");
  RU = window.RUTA.crear(E); E.oye(function (t, e) { if (t === "nivel") { menuCal(); if (MODO === "ait" && SEL) { RU.construir(RUTA_ACT); E.mostrar(false); E.G.visible(true); } else if (SEL && MO) E.coloca(MO.estado()); return; } if (t === "plano") return RU.plano(e); if (!SEL) return; if (t === "abre") return S.suceso("abre"); if (t === "ido") { S.suceso("ido"); globo(e, elige1(["No espero más, me voy", "Vuelvo otro día", "Mejor pongo la queja"]), true); return; } if (t === "deja") { marcaVista("sala"); if (ROL) { ROL.marcada = false; ROL = null; $("pers").hidden = true; } return; } if (MODO !== "of") { if (t !== "toca" && t !== "pasa") return; var im = RU.municipio(e); if (t === "pasa") $("lienzo").classList.toggle("apunta", im >= 0); else if (im >= 0) abreMuni(im); else $("pers").hidden = true; return; } var a = E.persona(e); if (a && a.rol !== "afiliado") a = null; if (t === "pasa") { $("lienzo").classList.toggle("apunta", !!a); return; } if (t === "toca") { if (a && a.p) abrePers(a); else if (ROL && !E.CAM.a) cierraPers(); } });
  if (innerWidth <= 820) { $("var").classList.add("cerrado"); $("b-abre").hidden = false; }
  $("ley").innerHTML = LEY; E.oficina({ puestos: 4, tandems: 8, anfitrion: true, vacio: true, clave: "" }); E.luz(9.5, true); margenes(); E.vista("sala", true); velTxt(); boton();
  addEventListener("resize", function () { E.medir(); margenes(); curva(); }); if (document.fonts) document.fonts.ready.then(function () { curva(); });
  var APO = 0, ant = 0, VAC = { t: 0, cola: [], srv: [], cierre: 1, falla: 0, lento: 0, pausa: false, P: { c: 4, dia: 0 } }, PAU = false, CER = false;
  function bucle(ts) {
    requestAnimationFrame(bucle); var dt = ant ? Math.min(.06, (ts - ant) / 1000) : 0; ant = ts; if (document.hidden) return;
    if (!SEL) { E.CAM.Y += dt * .05; E.sync(VAC, [], dt, 0, 15); return E.cuadro(dt, true); }
    var es = MO.estado(), ev = corre ? avanza(dt * vel() * (MODO === "ait" && es.eq.duerme ? 10 : 1)) : [], sal = false; es = MO.estado();
    if (MODO === "ait") { es.varado = varado(es); RU.sync(es, P, dt, corre ? vel() * 4 : 0, corre); E.luz(lim((es.t % 1440) / 60, 5.6, 18.6)); mueveLet(); sal = true; }
    else {
      ev.forEach(function (e) { if (e.t === "llama") { var q = E.plano(), p = q && q.puestos[e.k]; S.llama(p ? lim(p.x / (q.W / 2), -1, 1) * .8 : 0, e.p.turno, e.k + 1, vel(), e.p.prio); } }); sal = !corre && MO.terminado() && E.enCamino(); E.sync(es, ev, dt, corre ? vel() : 0, P.promesa, MO.previstas, sal); reclamos(es); mueveGlobos(); E.luz((P.apertura + es.t) / 60); if (corre) { if (es.pausa !== PAU) S.suceso(es.pausa ? "cierra" : "abre"); if (es.cerrado && !CER) S.suceso("cierra"); } PAU = es.pausa; CER = es.cerrado;
      if (corre && MO.terminado() && !avisado) { avisado = true; para(); S.fin(); var K = MO.kpi(); pintaInd(true); mensaje("Jornada terminada: " + mil(K.atendidos) + " atendidos, " + tiempo(K.esperaProm) + " de espera promedio.", "Ver resultado", pintaRes); }
    }
    if (corre || ROL) pintaInd(false); pintaEvs(); E.cuadro(dt, corre || sal || !!ROL || GLO.length > 0);
  }
  requestAnimationFrame(bucle);
  window.SIM = { E: E, estado: function () { return { P: P, B: B, SEL: SEL, MO: MO, MODO: MODO, DATA: DATA, corre: corre }; }, elige: function (n) { var o = DATA.oficinas.filter(function (x) { return x.nombre === n; })[0]; if (o) elige(o); return !!o; }, ir: ir };
  window.DatosDEP.iniciar({ clave: "simulador", hojas: D.HOJAS, alCargar: lista0, alPedirHojas: function () { error("El archivo no tiene las hojas del simulador. Enlace el archivo de datos centralizado."); } }).then(function (r) { if (r && r.estado === "enlazado") { $("e-act").hidden = false; $("e-p").textContent = "El archivo de datos ya está enlazado. Actualícelo para abrir la oficina."; if (r.error) $("e-err").textContent = r.error; } });
})();
