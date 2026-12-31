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
  var E, RU, DATA = null, MODO = "of", SEL = null, P = null, B = null, MO = null, corre = false, VI = 3, PRO = null, SEMI = 2026, avisado = false, ROL = null, FILTRO = null;
  var VELS = [.25, .5, 1, 2, 5, 10, 20, 40], VELR = [15, 30, 60, 120, 240, 480];
  $("volver").href = VOLVER;

  /* ==================== FORMATO ==================== */
  function mil(v, d) { return v == null || !isFinite(v) ? "—" : Number(v).toLocaleString("es-CO", { maximumFractionDigits: d || 0 }); }
  function pct(v) { return v == null || !isFinite(v) ? "—" : Math.round(v * 100) + " %"; }
  function tiempo(m) { if (m == null || !isFinite(m)) return "—"; if (m < 1) return "0 min"; if (m < 60) return Math.round(m) + " min"; if (m < 1440) { var t = Math.round(m); return Math.floor(t / 60) + " h" + (t % 60 ? " " + (t % 60) + " min" : ""); } return mil(m / 1440, 1) + " días"; }
  function hora(m, c) { m = ((Math.floor(m + 1e-6) % 1440) + 1440) % 1440; var h = Math.floor(m / 60), k = m % 60; return (h % 12 || 12) + ":" + (k < 10 ? "0" : "") + k + (c ? "" : h < 12 ? " a. m." : " p. m."); }
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function titulo(t) { return String(t || "").toLowerCase().replace(/(^|[\s(\/-])([a-záéíóúñü])/g, function (x, a, b) { return a + b.toUpperCase(); }).replace(/\b(De|Del|La|Las|Los|Y|En|El)\b(?!$)/g, function (w, a, i) { return i ? w.toLowerCase() : w; }).replace(/\b(Paa|Paf|Pod|Rs|Oaa|D\.c\.)(?=\W|$)/g, function (w) { return w.toUpperCase(); }); }
  var MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function meses(o) { var m = (o && o.mesesUsados) || []; return !m.length ? "sin meses con datos" : m.length === 1 ? MES[m[0] - 1] : "promedio de " + MES[m[0] - 1] + " a " + MES[m[m.length - 1] - 1]; }
  function pl(n, a, b) { return mil(n) + " " + (n === 1 ? a : b); }
  var MODELO = { OAA: "Oficina de Atención al Afiliado", PAF: "Punto de Atención Facilitado", PAA: "Punto de Atención al Afiliado", "PAA-R": "Punto de Atención al Afiliado resolutivo", POD: "Punto de Operación Delegada" };
  function clase(w, p) { return w == null || !isFinite(w) ? "" : w > p * 2 ? "mal" : w > p ? "ojo" : "bien"; }
  function uso(d, c) { return c > 0 ? d / (c * D.CAP_DIA) : null; }
  function nivel(u) { return u == null ? ["", "sin dato"] : u <= 1 ? ["bien", "capacidad óptima"] : u <= 1.1 ? ["ojo", "capacidad crítica"] : ["mal", "capacidad muy crítica"]; }
  function up(x) { return Math.ceil(Math.round(x * 1e6) / 1e6); }
  function tandemsDe(p) { return Math.max(1, up(M.horaPico(p) * p.promesa / 60 / 3)); }

  /* ==================== EXPLICACIONES (al pasar el cursor) ==================== */
  var TIPS = {
    hora: function () { return ["Hora en la oficina", "La jornada sale del horario del portafolio." + (P.pausa ? " Esta oficina cierra al mediodía." : ""), "", SEL.o ? "Horario: " + (SEL.o.horario || "sin registro; se asumen 8 horas") : ""]; },
    espera: function () { return ["Espera promedio", "Minutos entre la llegada y el llamado, de todos los que han llegado hasta ahora. A quien sigue esperando se le cuenta lo que lleva.", "Verde: dentro de la promesa. Amarillo: hasta el doble. Rojo: más del doble."]; },
    ahora: function () { return ["Si alguien llega ahora", "Lo que esperaría: cuántos tiene delante y cuándo se desocupa cada puesto."]; },
    sala: function () { return ["Esperando", "Personas con turno que aún no llaman. Primero se llenan las sillas; los demás quedan de pie y, si no caben, hacen fila afuera.", "Sillas = tándems × 3"]; },
    ok: function () { return ["Atendidos a tiempo", "De los que ya fueron llamados o ya pasaron la promesa, cuántos esperaron " + P.promesa + " minutos o menos. Hasta ahora terminaron " + mil(MO.kpi().atendidos) + " de los " + mil(MO.kpi().llegaron) + " que han llegado.", "", "Meta del informe de capacidad: 70 %"]; },
    uso: function () { return ["Uso de la capacidad", "La fórmula del informe de capacidad, llevada a un día. Hasta 100 % es óptima; hasta 110 %, crítica; más, muy crítica.", "Afiliados del día ÷ (asesores × 71)", "71 es la capacidad diaria por asesor que usa el informe."]; },
    dia: function () { return ["Afiliados al día", "Llegan al azar, con el ritmo de cada hora de esta oficina.", "", SEL.o ? "Informe de capacidad, " + meses(SEL.o) + ". " + (SEL.o.perfil ? "Ritmo por hora: tabla de sillas y tándems." : "Esta oficina no está en la tabla de sillas: se reparten por igual en la jornada.") : ""]; },
    c: function () { return ["Asesores atendiendo", "Se puede cambiar con la simulación en marcha: quien se retira termina primero la atención que lleva.", "", SEL.o ? "Informe de capacidad: asesores conectados, " + meses(SEL.o) + " (" + mil(SEL.o.ases, 1) + ")." : ""]; },
    tandems: function () { var o = SEL.o, pf = o && o.perfil; return ["Tándems de 3 sillas", "Quien no alcanza silla espera de pie.", "Los que pide la promesa = visitas de la hora pico × promesa ÷ 60 ÷ 3", "Catálogo de oficinas" + (o && o.catalogo && o.catalogo.tandems != null ? ": " + o.catalogo.tandems + " en la oficina." : ": sin dato, arranca en 0.") + (pf ? " La tabla de sillas pide " + pf.t[15] + ", " + pf.t[20] + " o " + pf.t[30] + " para esperas de 15, 20 o 30 min." : "")]; },
    s: function () { return ["Duración de la atención", "Minutos promedio de cada atención. Las bases no registran este dato.", "", SEL.durTxt || ""]; },
    jornada: function () { return ["Horas de atención", "Al cierre ya no entra nadie más, pero se atiende a quienes tienen turno.", "", SEL.o && SEL.o.jornada ? "Portafolio: " + SEL.o.horario : "Sin horario en el portafolio: arranca en 8 horas."]; },
    promesa: function () { return ["Promesa de espera", "El tiempo máximo que se quiere hacer esperar. Cambia los colores, la meta y los tándems que se necesitan.", "", "La tabla de sillas usa 15, 20 y 30 minutos."]; },
    afi: function () { return ["Población afiliada", "Si cambia, la demanda cambia en la misma proporción: la gente sigue visitando la oficina con la misma frecuencia.", "", SEL.o ? "Portafolio: " + (SEL.o.afiBase || "sin dato") + "." : "Portafolio: suma de los municipios de la ruta."]; },
    fila0: function () { return ["Esperan antes de abrir", "Personas que ya están en la puerta a la hora de apertura.", "", "No está en las bases: use lo que reporte el coordinador."]; },
    v: function () { return ["Variabilidad", "Qué tanto cambia una atención frente al promedio. Con ±50 %, una de 10 minutos dura entre 5 y 15.", "", "Supuesto del simulador: las bases no lo miden."]; },
    pausa: function () { return ["Cierre al mediodía", "Mientras está cerrada nadie llama turnos y quien llega espera afuera.", "", "Portafolio (horario)."]; },
    ideal: function () { return MODO === "ait" ? ["Cubrir la demanda", "Pone los asesores mínimos para atender a todos los que llegan en un ciclo, y luego las horas mínimas por municipio que lo siguen logrando: así el ciclo es más corto."] : ["Cumplir la promesa", "Pone los asesores mínimos para que la espera promedio no pase de " + (P ? P.promesa : 15) + " minutos y al menos 70 % se atienda a tiempo, y los tándems para que nadie espere de pie en un día típico. Lo demás queda igual."]; },
    base: function () { return ["Datos de la oficina", "Devuelve todas las variables a lo que dicen las bases."]; },
    reiniciar: function () { return ["Volver a la apertura", "Repite el mismo día con las variables actuales."]; },
    cierre: function () { return ["Ir al cierre", "Salta al final de la jornada."]; },
    velocidad: function () { return ["Velocidad", "Cuánto tiempo de la oficina pasa en cada segundo."]; },
    calor: function () { return ["Mapa de calor", "Pinta en el piso dónde se acumula la gente: por dónde pasa y dónde espera."]; },
    ficha: function () { return ["Ficha", "Lo que dicen las bases de esta oficina."]; }, resultado: function () { return ["Resultado", "Qué pasa en un día típico y en un día malo, y qué necesita la oficina."]; },
    mapa: function () { return ["Cuántos asesores", "Compara muchas combinaciones de asesores y demanda a la vez."]; }, sonido: function () { return ["Sonido", "Se oye la sala: el murmullo crece con la gente, cada llamado suena del lado de su puesto y el fondo se tensa cuando la espera pasa la promesa."]; },
    r_t: function () { return ["Tiempo de recorrido", "La ruta funciona de día y de noche: el reloj cuenta viajes y horas de atención."]; }, r_esp: function () { return ["Espera promedio", "Desde que el afiliado pide atención hasta que el asesor lo llama en su municipio."]; }, r_ahora: function () { return ["Si alguien pide atención ahora", "Lo que tardaría en llegarle el turno, en promedio de los municipios de la ruta."]; },
    r_cob: function () { return ["Cobertura", "Atendidos sobre todos los que han pedido atención."]; }, r_uso: function () { return ["Uso de la capacidad del ciclo", "Lo que llega en una vuelta completa frente a lo que se alcanza a atender en todas las paradas.", "Solicitudes de un ciclo ÷ (asesores × horas × 60 ÷ duración × municipios)"]; },
    diaR: function () { return ["Solicitudes al día", "Afiliados de la ruta que buscan atención, repartidos según la población de cada municipio.", "", SEL.tasa ? "Tasa de visitas de las oficinas del departamento: " + mil(SEL.tasa, 1) + " al mes por cada 10.000 afiliados." : ""]; }, nM: function () { return ["Municipios en la ruta", "Más municipios alargan la vuelta y la espera entre visitas.", "", "Portafolio: municipios con modelo A-IT."]; },
    viaje: function () { return ["Viaje entre municipios", "Horas de un municipio al siguiente.", "", "Las bases no traen tiempos de viaje. " + (SEL.km ? "La distancia en línea recta es de " + mil(SEL.km) + " km en promedio; arranca en 1 hora por cada 30 km." : "Ajústelo a la vía.")]; }, jorR: function () { return ["Horas por municipio", "Lo que el asesor atiende en cada parada.", "", "Mediana de las jornadas de las oficinas del departamento."]; }, cR: function () { return ["Asesores itinerantes", "Viajan juntos y atienden al mismo tiempo."]; }
  };
  var tipDe = null;
  function ponTip(h, x, y, arriba) { var t = $("tip"); t.innerHTML = h; t.classList.add("on"); var w = t.offsetWidth, a = t.offsetHeight; t.style.left = lim(x - w / 2, 8, innerWidth - w - 8) + "px"; var yy = arriba - a - 9; if (yy < 8) yy = y + 12; t.style.top = lim(yy, 8, innerHeight - a - 8) + "px"; }
  function tipEn(e) {
    var n = e.target.closest && e.target.closest("[data-tip]"); if (n === tipDe) return; tipDe = n; if (!n || (!SEL && !/^(sonido|calor)$/.test(n.getAttribute("data-tip")))) return $("tip").classList.remove("on"); var f = TIPS[n.getAttribute("data-tip")]; if (!f) return; var x = f(), r = n.getBoundingClientRect(), h = "<b>" + esc(x[0]) + "</b>" + esc(x[1]) + (x[2] ? '<span class="fx">' + esc(x[2]) + "</span>" : "") + (x[3] ? '<span class="src">' + esc(x[3]) + "</span>" : "");
    if (n.classList.contains("k") && innerWidth > 820) { ponTip(h, r.right, r.bottom, r.top); var t = $("tip"); t.style.left = r.right + 10 + "px"; t.style.top = lim(r.top, 8, innerHeight - t.offsetHeight - 8) + "px"; } else if (n.closest("#vars") && innerWidth > 820) { ponTip(h, r.left, r.bottom, r.top); t = $("tip"); t.style.left = $("var").getBoundingClientRect().left - t.offsetWidth - 10 + "px"; t.style.top = lim(r.top - 6, 8, innerHeight - t.offsetHeight - 8) + "px"; } else ponTip(h, r.left + r.width / 2, r.bottom, r.top);
  }
  document.addEventListener("pointerover", function (e) { if (e.pointerType !== "touch") tipEn(e); }); document.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) tipEn(e); }); document.addEventListener("focusout", function () { tipDe = null; $("tip").classList.remove("on"); }); document.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") { tipDe = null; var k = e.target.closest(".k,.v label"); if (k) tipEn(e); else $("tip").classList.remove("on"); } });

  /* ==================== VARIABLES ==================== */
  function topes() { return DATA.maximos; }
  var VARS = {
    of: [
      { k: "dia", n: "Afiliados al día", tip: "dia", min: 1, max: function () { return Math.max(60, Math.ceil(Math.max(B.dia * 2.5, P.dia) / 20) * 20); }, st: function () { return B.dia > 200 ? 5 : 1; }, f: function (v) { return mil(v); } },
      { k: "c", n: "Asesores atendiendo", tip: "c", min: 1, max: function () { return Math.max(8, Math.ceil(B.c * 2.2), P.c); }, st: 1, f: mil },
      { k: "tandems", n: "Tándems", tip: "tandems", min: 0, max: function () { return Math.max(12, Math.ceil(B.tandems * 1.8), P.tandems); }, st: 1, f: function (v) { return mil(v) + " <small>· " + mil(v * 3) + " sillas</small>"; } },
      { k: "s", n: "Duración de la atención", tip: "s", min: 1, max: function () { return Math.max(30, Math.ceil(P.s)); }, st: .5, f: function (v) { return mil(v, 1) + " <small>min</small>"; } },
      { k: "promesa", n: "Promesa de espera", tip: "promesa", op: [[15, "15 min"], [20, "20 min"], [30, "30 min"]] },
      { k: "jornada", n: "Horas de atención", tip: "jornada", min: 1, max: 12, st: .5, f: function (v) { return mil(v, 1) + " <small>h</small>"; }, mas: 1 },
      { k: "pausa", n: "Cierre al mediodía", tip: "pausa", op: [[0, "No"], [1, "1 h"], [1.5, "1½ h"], [2, "2 h"]], mas: 1 },
      { k: "afi", n: "Población afiliada", tip: "afi", min: 0, max: function () { return Math.max(5000, Math.ceil(B.afi * 2.5 / 1000) * 1000); }, st: 100, f: mil, mas: 1 },
      { k: "fila0", n: "Esperan antes de abrir", tip: "fila0", min: 0, max: 100, st: 1, f: mil, mas: 1 },
      { k: "v", n: "Variabilidad de la atención", tip: "v", op: [[0, "Fija"], [.25, "±25 %"], [.5, "±50 %"], [.75, "±75 %"]], mas: 1 }],
    ait: [
      { k: "dia", n: "Solicitudes al día", tip: "diaR", min: .5, max: function () { return Math.max(20, Math.ceil(B.dia * 3)); }, st: .5, f: function (v) { return mil(v, 1); } },
      { k: "nM", n: "Municipios en la ruta", tip: "nM", min: 1, max: function () { return SEL.ruta.length; }, st: 1, f: mil },
      { k: "c", n: "Asesores itinerantes", tip: "cR", min: 1, max: 6, st: 1, f: mil },
      { k: "jornada", n: "Horas por municipio", tip: "jorR", min: 1, max: 10, st: .5, f: function (v) { return mil(v, 1) + " <small>h</small>"; } },
      { k: "viaje", n: "Viaje entre municipios", tip: "viaje", min: .5, max: 12, st: .5, f: function (v) { return mil(v, 1) + " <small>h</small>"; } },
      { k: "s", n: "Duración de la atención", tip: "s", min: 1, max: 60, st: .5, f: function (v) { return mil(v, 1) + " <small>min</small>"; } },
      { k: "fila0", n: "Esperan al iniciar", tip: "fila0", min: 0, max: 100, st: 1, f: mil, mas: 1 },
      { k: "v", n: "Variabilidad de la atención", tip: "v", op: [[0, "Fija"], [.25, "±25 %"], [.5, "±50 %"], [.75, "±75 %"]], mas: 1 }]
  };
  var masV = false; function nu(x) { return typeof x === "function" ? x() : x; }
  function igual(k) { return Math.abs((P[k] || 0) - (B[k] || 0)) < 1e-6; } function cambios() { return VARS[MODO].filter(function (d) { return !igual(d.k); }).length; }
  function montaVars() {
    $("vars").innerHTML = VARS[MODO].map(function (d) {
      return '<div class="v' + (d.mas && !masV ? '" hidden' : '"') + ' data-k="' + d.k + '"><div class="a"><label data-tip="' + d.tip + '" for="r-' + d.k + '">' + d.n + "</label>" + (d.op ? "" : '<button class="pm" data-d="-1" aria-label="Menos">−</button><span class="val"></span><button class="pm" data-d="1" aria-label="Más">+</button>') + "</div>" +
        (d.op ? '<div class="op" role="group">' + d.op.map(function (o) { return '<button data-v="' + o[0] + '">' + o[1] + "</button>"; }).join("") + "</div>" : '<div class="rg"><i class="marca-b"></i><input type="range" id="r-' + d.k + '"></div>') + '<button class="vuelve"></button></div>';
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
  var tCam = 0;
  function cambia(k, v) {
    if (!SEL || P[k] === v) return; P[k] = v; $("tip").classList.remove("on");
    if (MODO === "ait") {
      if (k === "nM") { armaRuta(); } else MO.set(k, v); pintaVars(); pintaInd(true); return;
    }
    if (k === "afi") { P.dia = B.afi ? Math.max(1, Math.round(B.dia * v / B.afi * 10) / 10) : P.dia; MO.set("dia", P.dia); }
    else if (k === "dia" && B.afi) { P.afi = Math.round(B.afi * v / B.dia); MO.set("dia", v); }
    else if (k === "pausa") { P.pausaIni = v ? (B.pausaIni || lim(720 - P.apertura, 60, P.jornada * 60 - 30)) : null; MO.set("pausaIni", P.pausaIni); MO.set("pausa", v); }
    else MO.set(k, v);
    if (MO.estado().t === 0 && !corre) { MO.reset(); E.coloca(MO.estado()); }
    if (k === "c" || k === "tandems") { clearTimeout(tCam); tCam = setTimeout(reconstruye, 110); }
    pintaVars(); pronostica(); pintaInd(true); if (k === "c" || k === "dia") S.toque(k === "c" ? 74 + P.c % 12 : 67);
  }
  function puestos() { return Math.max(SEL.puestos, P.c, 1); }
  function reconstruye(forzar) { var q = E.plano(); if (forzar || !q || q.o.clave !== SEL.clave || q.puestos.length !== puestos() || q.tand.length !== P.tandems) { cierraPers(); E.oficina({ puestos: puestos(), tandems: P.tandems, anfitrion: SEL.anf, clave: SEL.clave }); if (E.CAM.n !== "seguir") marcaVista(E.CAM.n); } E.coloca(MO.estado()); }

  /* ==================== OFICINA ==================== */
  var CAL = {};
  function baseDe(o) {
    var c = o.catalogo || {}, ap = o.apertura != null ? o.apertura : 480, p = { afi: o.afi || 0, dia: Math.max(1, Math.round((o.visDia || 0) * 10) / 10), fila0: 0, jornada: o.jornada ? Math.round(o.jornada * 2) / 2 : 8, c: Math.max(1, Math.round(o.ases != null ? o.ases : o.planta || 1)), v: .5, tandems: c.tandems != null ? Math.round(c.tandems) : 0, promesa: 15, apertura: ap,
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
    B = baseDe(o); SEL.durTxt = CAL[o.id].t; P = Object.assign({}, B); if (MODO !== "of") ponModo("of");
    $("of-t").textContent = o.tipo; $("of-n").textContent = titulo(o.nombre); $("of-l").textContent = titulo(o.muni) + ", " + titulo(o.depto); document.title = titulo(o.nombre) + " · Simulador de oficinas";
    try { localStorage.setItem("sim-ultima", o.id); } catch (e) {} history.replaceState(null, "", "#oficina=" + encodeURIComponent(o.id));
    montaVars(); MO = M.Oficina(P, SEMI); reconstruye(true); E.limpiaCalor(); avisado = false; pronostica(true); pintaInd(true); if (!(o.visDia > 0)) mensaje("Esta oficina no tiene visitas en el informe de capacidad: ponga usted la demanda.");
  }
  function lleva(p, msj) { var a = P; P = Object.assign({}, a, p); Object.keys(p).forEach(function (k) { if (k !== "tandems" && k !== "afi" && a[k] !== p[k]) MO.set(k, p[k]); }); if (MODO === "ait") { armaRuta(); } else { if (MO.estado().t === 0) MO.reset(); reconstruye(); pronostica(); } pintaVars(); pintaInd(true); if (msj) mensaje(msj); }
  $("b-ideal").onclick = function () {
    if (!SEL) return; if (MODO === "ait") return idealRuta(); var r = M.asesores(P); if (!r) return mensaje("Ni con 60 asesores se cumple: revise la duración de la atención.");
    var t = Math.max(P.tandems, tandemsDe(P), up(r.r.pico / 3)); if (r.c === P.c && t === P.tandems) return mensaje("Así como está, la oficina ya tiene lo justo para cumplir la promesa."); var dc = r.c - P.c, dt = t - P.tandems, q = function (n, a, b) { return !n ? "" : pl(Math.abs(n), a, b) + (n > 0 ? " más" : " menos"); };
    lleva({ c: r.c, tandems: t }, "Para cumplir " + P.promesa + " minutos: " + [q(dc, "asesor", "asesores"), q(dt, "tándem", "tándems")].filter(Boolean).join(" y ") + "."); S.fin();
  };
  $("b-base").onclick = function () { if (SEL) lleva(Object.assign({}, B), "Variables en los datos de la oficina."); };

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
  function ir(m) { if (!SEL || MODO !== "of") return; var t = MO.estado().t; cierraPers(); if (m < t) { MO = M.Oficina(P, SEMI); E.limpiaCalor(); avisado = false; t = 0; } MO.avanzar(m - t); E.coloca(MO.estado()); E.luz((P.apertura + m) / 60); pintaInd(true); curva(); }

  /* ==================== RELOJ ==================== */
  var IP = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>', IS = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
  function boton() { var t = MO && MO.estado().t; $("b-play").innerHTML = corre ? IS + "Pausar" : IP + (MODO === "of" && MO && MO.terminado && MO.terminado() ? innerWidth <= 820 ? "Repetir" : "Repetir el día" : t > 0 ? "Continuar" : MODO === "ait" ? "Salir a la ruta" : innerWidth <= 820 ? "Abrir" : "Abrir la oficina"); }
  function anda() { if (!SEL) return; if (MODO === "of" && MO.terminado()) reinicia(); corre = true; boton(); } function para() { corre = false; boton(); }
  function reinicia() { if (!SEL) return; avisado = false; cierraPers(); if (MODO === "ait") { RU.limpia(); MO.reset(); } else { MO = M.Oficina(P, SEMI); E.limpiaCalor(); E.coloca(MO.estado()); E.luz(P.apertura / 60); } pintaInd(true); curva(); boton(); }
  $("b-play").onclick = function () { corre ? para() : anda(); }; $("b-rei").onclick = reinicia; $("b-fin").onclick = function () { if (MODO === "ait") { if (SEL) { MO.avanzar(1440 * 7); pintaInd(true); curva(); } return; } if (SEL) { ir(MO.estado().cierre + 4000); } };
  function vels() { return MODO === "ait" ? VELR : VELS; } function vel() { return vels()[lim(VI, 0, vels().length - 1)]; }
  function velTxt() { var v = vel(); $("v-t").textContent = v < 1 ? v * 60 + " s por segundo" : v < 60 ? v + " min por segundo" : v / 60 + " h por segundo"; } $("v-menos").onclick = function () { VI = lim(VI - 1, 0, vels().length - 1); velTxt(); }; $("v-mas").onclick = function () { VI = lim(VI + 1, 0, vels().length - 1); velTxt(); };

  /* ==================== INDICADORES ==================== */
  function k(id, tip, n, v, d, c) { return '<div class="k ' + (c || "") + '" tabindex="0" data-tip="' + tip + '"><span>' + n + "</span><b>" + v + "</b><small>" + (d || "&nbsp;") + "</small></div>"; }
  var uI = 0, hI = "", uC = 0;
  function pintaInd(ya) {
    var n = performance.now(); if (!ya && n - uI < 160) return; uI = n; if (!SEL) return; var h, K = MO.kpi(), est = MO.estado();
    if (MODO === "ait") {
      var A = anaRuta(P), nv = nivel(A.uso), eq = est.eq, mu = RUTA_ACT[eq.i]; h = k("", "r_t", "Recorrido", "Día " + (Math.floor(K.t / 1440) + 1), hora(K.t + 420) + (mu ? " · " + (eq.estado === "viaja" ? "hacia " : "en ") + esc(titulo(mu.muni)) : ""), "hora") + k("", "r_esp", "Espera promedio", tiempo(K.esperaProm), "desde que piden atención", K.esperaProm > 4320 ? "mal" : K.esperaProm > 1440 ? "ojo" : "bien") + k("", "r_ahora", "Si pide ahora", tiempo(MO.siLlegaAhora()), "promedio de la ruta") + k("", "r_cob", "Cobertura", pct(K.cobertura), mil(K.atendidos) + " de " + mil(K.llegaron) + " atendidos") + k("", "r_uso", "Uso del ciclo", pct(A.uso), nv[1], nv[0]);
    } else {
      var ah = MO.siLlegaAhora(), si = P.tandems * 3, q = E.plano(), pie = Math.max(0, K.esperando - si), fu = Math.max(0, pie - (q ? q.pie.length : 0)), u = uso(P.dia + P.fila0 + K.manuales, P.c); nv = nivel(u); pie -= fu;
      h = k("", "hora", K.terminado ? "Jornada terminada" : est.falla > 0 ? "Sistema caído" : est.pausa ? "Cerrada al mediodía" : K.cerrado ? "Puertas cerradas" : K.t === 0 ? "Hora de apertura" : "Oficina abierta", hora(P.apertura + K.t), est.falla > 0 ? "vuelve en " + tiempo(est.falla) : est.pausa ? "abre a las " + hora(P.apertura + est.reabre) : K.cerrado ? "cerró a las " + hora(P.apertura + est.cierre) : "cierra a las " + hora(P.apertura + est.cierre), "hora") +
        k("", "espera", "Espera promedio", tiempo(K.esperaProm), "promesa: " + P.promesa + " min", K.llegaron ? clase(K.esperaProm, P.promesa) : "") + k("", "ahora", "Si alguien llega ahora", K.cerrado ? "—" : tiempo(ah), K.cerrado ? "ya cerró" : "espera hasta el llamado", K.cerrado ? "" : clase(ah, P.promesa)) +
        k("", "sala", "Esperando", mil(K.esperando), !K.esperando ? "nadie en espera" : !pie && !fu ? "todos en silla" : [pie ? pie + " de pie" : "", fu ? fu + " afuera" : ""].filter(Boolean).join(", "), pie + fu > 0 ? "ojo" : "") +
        k("", "ok", "Atendidos a tiempo", pct(K.ok), "meta: 70 %", K.ok == null ? "" : K.ok >= .7 ? "bien" : K.ok >= .5 ? "ojo" : "mal") + k("", "uso", "Uso de la capacidad", pct(u), nv[1], nv[0]);
      E.info({ hora: hora(P.apertura + K.t, true), espera: tiempo(K.esperaProm), color: { bien: "#6fe3b4", ojo: "#ffd27a", mal: "#ff9db0", "": "#fff" }[K.llegaron ? clase(K.esperaProm, P.promesa) : ""], alerta: est.falla > 0 ? "Sistema caído" : est.pausa ? "Cerrado al mediodía" : K.terminado ? "Jornada terminada" : "", rojo: est.falla > 0, detalle: est.falla > 0 ? "Los turnos se reanudan pronto" : est.pausa ? "Abre a las " + hora(P.apertura + est.reabre) : mil(K.atendidos) + " afiliados atendidos" });
      S.ambiente(K.esperando, K.esperaProm / P.promesa, corre);
    }
    if (h !== hI) { hI = h; var act = document.activeElement && document.activeElement.closest && document.activeElement.closest("#ind"); if (!act) $("ind").innerHTML = h; }
    if (ya || n - uC > 260) { uC = n; curva(); } if (ROL) pintaPers();
  }
  function mensaje(t, b, f) { var m = $("mensaje"); m.textContent = t; if (b) { var x = document.createElement("button"); x.textContent = b; x.onclick = function () { m.classList.remove("on"); f(); }; m.appendChild(x); } m.classList.add("on"); clearTimeout(mensaje.t); mensaje.t = setTimeout(function () { m.classList.remove("on"); }, b ? 9000 : 4600); }

  /* ==================== PERSONA ==================== */
  function abrePers(a) { if (ROL) ROL.marcada = false; ROL = a; a.marcada = true; $("pers").hidden = false; $("pers").innerHTML = '<button class="cer" aria-label="Cerrar">×</button><h3></h3><p></p><div class="f"><button class="bt" data-a="seguir">Acompañar</button><button class="bt pri" data-a="ojos">Ver con sus ojos</button></div>'; pintaPers(); $("pers").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; if (b.className === "cer") return cierraPers(); marcaVista(""); if (!corre) anda(); E.sigue(a, b.getAttribute("data-a") === "ojos"); if (MODO === "of" && vel() > 2) { VI = 2; velTxt(); mensaje("Bajé la velocidad para que lo pueda acompañar."); } }; }
  function pintaPers() { var a = ROL; if (!a) return; if (!a.activa || !a.p) { if (!a.p && a.activa) return; return cierraPers(); } var es = MO.estado(), w = a.p.w != null ? a.p.w : es.t - a.p.a, d = es.cola.indexOf(a.p); $("pers").querySelector("h3").textContent = "Turno " + a.p.turno; $("pers").querySelector("p").innerHTML = "Llegó a las " + hora(P.apertura + a.p.a) + " " + (a.donde === "sale" ? "Esperó " + tiempo(w) + " y ya va de salida." : d >= 0 ? "Lleva <b>" + tiempo(w) + "</b> esperando y tiene <b>" + d + "</b> delante." : "Esperó <b>" + tiempo(w) + "</b> y lo atienden en el puesto " + (a.p.k + 1) + "."); }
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
      "<h3>Afiliados</h3>" + dl([["Atiende la oficina (" + esc(o.afiBase || "sin dato") + ")", mil(o.afi)], ["Contributivo del municipio", mil(mu.rc)], ["Subsidiado del municipio", mil(mu.rs)], ["Población indígena", mil(mu.ind)], ["Asesores por norma (1 por cada 10.000)", o.afi ? Math.max(1, Math.ceil(o.afi / 10000)) : "—"]]) +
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
    hoja("h-res", "<h2>" + (cu ? "Un día típico cumple la promesa" : "Un día típico no cumple la promesa") + '</h2><p class="sub">Resultado de 40 días simulados' + (ig ? " con los datos de la oficina" : "") + '</p><table class="tab"><tr><th></th>' + (ig ? "<th>Con los datos de la oficina</th>" : "<th>Datos de la oficina</th><th>Con sus cambios</th>") + "</tr>" +
      f("Espera promedio", function (r) { return tiempo(r.espera); }, clase(x.espera, P.promesa)) + f("Espera promedio en un día malo (1 de cada 10)", function (r) { return tiempo(r.p90); }, clase(x.p90, P.promesa)) + f("Atendidos a tiempo", function (r) { return pct(r.ok); }, x.ok >= .7 ? "bien" : x.ok >= .5 ? "ojo" : "mal") + f("La espera más larga", function (r) { return tiempo(r.max); }) + f("Más gente esperando a la vez", function (r) { return mil(r.pico); }) + f("Sale el último afiliado", function (r, p) { return hora(p.apertura + r.fin); }) + (ig ? "" : f("Afiliados al día", function (r, p) { return mil(p.dia); }) + f("Asesores", function (r, p) { return p.c; }) + f("Tándems", function (r, p) { return p.tandems; }) + f("Minutos por atención", function (r, p) { return mil(p.s, 1); })) +
      '</table><h3>Qué significa</h3><ul class="lee">' + L.map(function (l) { return '<li class="' + l[0] + '">' + l[1] + "</li>"; }).join("") + "</ul>" + (cu ? "" : '<button class="bt pri" id="r-id" style="margin-top:12px">Ajustar para cumplir la promesa</button>') + '<p class="sub" style="margin-top:16px">Es un modelo para dimensionar: supone que nadie se va sin ser atendido. La duración de la atención no está en las bases: ' + esc(SEL.durTxt.charAt(0).toLowerCase() + SEL.durTxt.slice(1)) + "</p>");
    if ($("r-id")) $("r-id").onclick = function () { cierraHojas(); $("b-ideal").click(); };
  }
  $("b-res").onclick = function () { if (SEL) pintaRes(); };
  var idM = 0;
  function mapa() {
    if (!SEL || MODO !== "of") return; var ce = P.c, cs = [], ds = [], i, z = Math.max(1, ce - 4), n = 9; for (i = 0; i < n; i++) cs.push(z + i); var pa = P.dia > 400 ? 50 : P.dia > 160 ? 25 : P.dia > 60 ? 10 : 5, d0 = Math.max(pa, Math.round(P.dia / pa) * pa - pa * 3); for (i = 0; i < 7; i++) ds.push(d0 + i * pa); var mio = ++idM, nd = ds.reduce(function (a, d) { return Math.abs(d - P.dia) < Math.abs(a - P.dia) ? d : a; });
    hoja("h-dec", "<h2>¿Cuántos asesores necesita " + esc(titulo(SEL.o.nombre)) + '?</h2><p class="sub">Espera promedio según los asesores y los afiliados al día. El recuadro oscuro es donde está ahora; elija otra casilla para probarla.</p><div id="mapa"><table><tr><th></th><th colspan="7">Afiliados al día</th></tr><tr><th>Asesores</th>' + ds.map(function (d) { return "<th>" + mil(d) + "</th>"; }).join("") + "</tr>" + cs.map(function (c) { return "<tr><th>" + c + "</th>" + ds.map(function (d) { return '<td><button class="n' + (c === P.c && d === nd ? " aqui" : "") + '" data-c="' + c + '" data-d="' + d + '">…</button></td>'; }).join("") + "</tr>"; }).join("") + '</table></div><p class="sub" style="margin-top:12px"><b style="color:#12805A">Verde</b>: cumple, con ' + P.promesa + ' minutos o menos de espera promedio y 70 % atendido a tiempo. <b style="color:#B36A00">Amarillo</b>: se queda cerca. <b style="color:#C21F3F">Rojo</b>: espera más del doble de la promesa. Cada casilla resume 10 días simulados.</p><ul class="lee" id="m-l"></ul>');
    var bs = Array.prototype.slice.call($("mapa").querySelectorAll("button")), j = 0; (function sigue() { if (mio !== idM || !$("h-dec").classList.contains("on")) return; var t = performance.now(); while (j < bs.length && performance.now() - t < 24) { var b = bs[j++], r = M.jornadas(Object.assign({}, P, { c: +b.dataset.c, dia: +b.dataset.d }), 10); b.textContent = r.espera < 1 ? "<1" : r.espera < 100 ? Math.round(r.espera) : Math.round(r.espera / 6) / 10 + " h"; b.textContent = b.textContent.replace(".", ","); b.className = (M.cumple(r, P) ? "g" : r.espera <= P.promesa * 2 ? "a" : "r") + (b.classList.contains("aqui") ? " aqui" : ""); b.title = tiempo(r.espera) + " de espera, " + pct(r.ok) + " a tiempo"; }
      if (j < bs.length) return setTimeout(sigue, 0); $("m-l").innerHTML = cs.map(function (c) { return [c, M.soporta(Object.assign({}, P, { c: c }))]; }).filter(function (q) { return q[1] > 0 && Math.abs(q[0] - P.c) <= 2; }).map(function (q) { return '<li class="' + (q[1] >= P.dia ? "bien" : "mal") + '">Con ' + pl(q[0], "asesor", "asesores") + " cumple hasta unos " + mil(q[1]) + " afiliados al día.</li>"; }).join(""); })();
    $("mapa").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; cierraHojas(); lleva({ c: +b.dataset.c, dia: +b.dataset.d, afi: B.afi ? Math.round(B.afi * b.dataset.d / B.dia) : 0 }, pl(+b.dataset.c, "asesor", "asesores") + " y " + mil(+b.dataset.d) + " afiliados al día."); };
  }
  $("b-dec").onclick = mapa;

  /* ==================== ASESOR ITINERANTE ==================== */
  var RUTA_ACT = [];
  function activos(n) { var s = SEL.ruta.slice(0, n), c = s.filter(function (m) { return m.lat != null && m.lon != null; }); if (c.length === s.length && n > 2) { var x = c.reduce(function (a, m) { return a + m.lon; }, 0) / n, y = c.reduce(function (a, m) { return a + m.lat; }, 0) / n; s.sort(function (a, b) { return Math.atan2(a.lat - y, a.lon - x) - Math.atan2(b.lat - y, b.lon - x); }); } return s; }
  function km(a, b) { var r = Math.PI / 180, x = Math.pow(Math.sin((b.lat - a.lat) * r / 2), 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.pow(Math.sin((b.lon - a.lon) * r / 2), 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function anaRuta(p) { var ci = p.nM * (p.viaje + p.jornada), de = p.dia * ci / 24, ca = p.s > 0 ? p.c * p.jornada * 60 / p.s * p.nM : 0; return { ciclo: ci, dem: de, cap: ca, uso: ca ? de / ca : null }; }
  function eligeRuta(dep) {
    para(); cierraHojas(); $("busca").hidden = true; var l = (DATA.aitDep[dep] || []).slice().sort(function (a, b) { return b.afi - a.afi; }); if (!l.length) return; var dn = D.n(dep), ta = DATA.tasaDep[dn]; if (ta == null) { var v = Object.keys(DATA.tasaDep).map(function (q) { return DATA.tasaDep[q]; }).filter(Boolean); ta = v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; }
    SEL = { dep: dep, ruta: l.slice(0, 6), tasa: ta, clave: "ait-" + dep }; if (MODO !== "ait") ponModo("ait", true);
    var du = DATA.oficinas.filter(function (o) { return D.n(o.depto) === dn && (o.tipo === "PAA" || o.tipo === "PAF") && o.visDia > 0; }).sort(function (a, b) { return b.visMes - a.visMes; }).slice(0, 8).map(function (o) { return baseDe(o).s; }).sort(function (a, b) { return a - b; }), s = du.length ? du[Math.floor(du.length / 2)] : 15; SEL.durTxt = du.length ? "Mediana de las oficinas PAA y PAF del departamento en este simulador." : "Sin oficinas PAA o PAF con datos en el departamento: ajústela a la realidad de la ruta.";
    RUTA_ACT = activos(SEL.ruta.length); var ds = []; RUTA_ACT.forEach(function (a, i) { var b = RUTA_ACT[(i + 1) % RUTA_ACT.length]; if (a !== b && a.lat != null && b.lat != null) ds.push(km(a, b)); }); SEL.km = ds.length ? ds.reduce(function (a, b) { return a + b; }, 0) / ds.length : null; var af = RUTA_ACT.reduce(function (a, m) { return a + (m.afi || 0); }, 0);
    B = { afi: af, dia: Math.max(.5, Math.round((ta && DATA.diasMes ? af * ta / 10000 / DATA.diasMes : 1) * 2) / 2), fila0: 0, nM: RUTA_ACT.length, jornada: DATA.jornadaDep[dn] ? Math.round(DATA.jornadaDep[dn] * 2) / 2 : 8, viaje: SEL.km ? lim(Math.round(SEL.km / 30 * 2) / 2, .5, 12) : 2, c: 1, s: s, v: .5, promesa: 15 }; P = Object.assign({}, B);
    $("of-t").textContent = "A-IT"; $("of-n").textContent = titulo(dep); $("of-l").textContent = "Ruta de " + pl(B.nM, "municipio", "municipios"); document.title = "Ruta en " + titulo(dep) + " · Simulador de oficinas"; history.replaceState(null, "", "#ruta=" + encodeURIComponent(dep)); montaVars(); armaRuta(true); pintaInd(true); boton();
  }
  function armaRuta(nueva) { var q = RUTA_ACT.length; RUTA_ACT = activos(P.nM); if (!nueva && q !== P.nM) { var a0 = SEL.ruta.reduce(function (a, m) { return a + (m.afi || 0); }, 0) || 1; P.dia = Math.max(.5, Math.round(B.dia * RUTA_ACT.reduce(function (a, m) { return a + (m.afi || 0); }, 0) / a0 * 2) / 2); } MO = M.Ruta(Object.assign({}, P, { pesos: RUTA_ACT.map(function (m) { return m.afi || 1; }) }), SEMI); if (nueva || q !== P.nM) RU.construir(RUTA_ACT); else RU.limpia(); E.luz(7); letreros(); $("of-l").textContent = "Ruta de " + pl(P.nM, "municipio", "municipios"); }
  function idealRuta() { var p = Object.assign({}, P); for (p.c = 1; p.c < 6 && anaRuta(p).uso > 1; p.c++); for (var j = 1; j <= P.jornada; j += .5) { p.jornada = j; if (anaRuta(p).uso <= 1) break; } p.jornada = Math.min(j, P.jornada); var a = anaRuta(p); if (p.c === P.c && p.jornada === P.jornada) return mensaje("La ruta ya tiene lo justo para cubrir la demanda."); lleva({ c: p.c, jornada: p.jornada }, a.uso <= 1 ? pl(p.c, "asesor", "asesores") + " y " + mil(p.jornada, 1) + " h por municipio: la vuelta toma " + mil(a.ciclo, 1) + " h." : "Ni con 6 asesores alcanza: acorte la ruta o reduzca municipios."); }
  function resRuta() { var a = anaRuta(P), b = anaRuta(B), ig = !cambios(), sim = function (p, m) { var r = M.Ruta(Object.assign({}, p, { pesos: m.map(function (q) { return q.afi || 1; }) }), 5); r.avanzar(43200); return r.kpi(); }, x = sim(P, activos(P.nM)), y = ig ? x : sim(B, activos(B.nM)), f = function (n, u, v, c) { return "<tr><td>" + n + "</td>" + (ig ? "" : "<td>" + v + "</td>") + '<td class="' + (c || "") + '">' + u + "</td></tr>"; }, nv = nivel(a.uso);
    hoja("h-res", "<h2>" + (a.uso <= 1 ? "La ruta alcanza a cubrir la demanda" : "La ruta no alcanza a cubrir la demanda") + '</h2><p class="sub">Resultado de 30 días de recorrido simulado</p><table class="tab"><tr><th></th>' + (ig ? "<th>Con los datos de las bases</th>" : "<th>Datos de las bases</th><th>Con sus cambios</th>") + "</tr>" + f("Espera promedio", tiempo(x.esperaProm), tiempo(y.esperaProm)) + f("La espera más larga", tiempo(x.esperaMax), tiempo(y.esperaMax)) + f("Cobertura", pct(x.cobertura), pct(y.cobertura)) + f("Una vuelta completa", mil(a.ciclo, 1) + " h", mil(b.ciclo, 1) + " h") + f("Solicitudes en una vuelta", mil(a.dem), mil(b.dem)) + f("Atenciones que caben en una vuelta", mil(a.cap), mil(b.cap)) + f("Uso de la capacidad", pct(a.uso), pct(b.uso), nv[0]) + '</table><h3>Qué significa</h3><ul class="lee"><li>Entre dos visitas al mismo municipio pasan ' + mil(a.ciclo, 1) + ' horas: esa es la espera de quien pide atención apenas se va el asesor.</li><li>Para bajar la espera sirve más acortar la vuelta (menos municipios o menos horas por parada) que sumar asesores, siempre que la demanda quepa.</li></ul><p class="sub" style="margin-top:14px">El recorrido se simula sin noches de descanso ni fines de semana.</p>'); }
  var LET = [];
  function letreros() { $("let").innerHTML = ""; LET = MODO === "ait" ? RUTA_ACT.map(function (m) { var e = document.createElement("div"); e.className = "le"; e.innerHTML = "<b>" + esc(titulo(m.muni)) + "</b><span></span>"; $("let").appendChild(e); return e; }) : []; }
  function mueveLet() { if (!LET.length) return; var est = MO.estado(); RU.letreros().forEach(function (l, i) { var e = LET[i]; if (!e) return; e.style.transform = "translate(" + (l.x * innerWidth).toFixed(1) + "px," + (l.y * innerHeight).toFixed(1) + "px) translate(-50%,-50%)"; e.style.display = l.ve ? "" : "none"; var t = est.colas[i].length + (est.colas[i].length === 1 ? " espera" : " esperan"); if (e.lastChild.textContent !== t) e.lastChild.textContent = t; e.classList.toggle("on", est.eq.estado === "atiende" && est.eq.i === i); }); }

  function ponModo(m, sin) {
    if (m === MODO && SEL) return; para(); cierraPers(); MODO = m; Array.prototype.forEach.call(document.querySelectorAll(".modos button"), function (b) { b.classList.toggle("on", b.getAttribute("data-m") === m); }); var a = m === "ait"; $("vistas").hidden = a; $("b-calor").hidden = a; $("b-dec").hidden = a; Array.prototype.forEach.call(document.querySelectorAll('#que [data-q="falla"],#que [data-q="sale"]'), function (b) { b.hidden = a; });
    E.G.vacia(); E.mostrar(!a); E.G.visible(true); RU.mostrar(a); $("ley").innerHTML = a ? '<span><i style="background:#E65404"></i>Esperando en toda la ruta</span>' : LEY; VI = a ? 2 : 3; velTxt(); E.sol.shadow.camera.right = 0; if (!a) { letreros(); var q = E.plano(); if (q) q.o.clave = ""; }
    if (sin) return; if (a) { var ds = Object.keys(DATA.aitDep).sort(), d = SEL && SEL.o && ds.filter(function (x) { return D.n(x) === D.n(SEL.o.depto); })[0]; OF_ANT = SEL && SEL.o; eligeRuta(d || ds[0]); } else if (!SEL || !SEL.o) elige(OF_ANT || DATA.oficinas.filter(function (o) { return o.visDia > 0; })[0]);
  }
  var OF_ANT = null, LEY = '<span><i style="background:#D3DEEF"></i>Llegadas por hora</span><span><i style="background:#0B2E6F"></i>Esperando, pronóstico</span><span><i style="background:#E65404"></i>Esperando, este día</span>';
  document.querySelector(".modos").onclick = function (e) { var b = e.target.closest("button"); if (b && DATA) ponModo(b.getAttribute("data-m")); };

  /* ==================== BUSCADOR ==================== */
  var OPC = [], iO = 0;
  function busca() { cierraHojas(); $("busca").hidden = false; $("q").value = ""; $("q").placeholder = MODO === "ait" ? "Departamento" : "Oficina, municipio o departamento"; lista(); $("q").focus(); }
  function lista() { var t = D.n($("q").value).split(" ").filter(Boolean); if (MODO === "ait") OPC = Object.keys(DATA.aitDep).sort().filter(function (d) { return t.every(function (x) { return D.n(d).indexOf(x) >= 0; }); }).map(function (d) { return { n: titulo(d), l: pl(DATA.aitDep[d].length, "municipio con asesor itinerante", "municipios con asesor itinerante"), t: "A-IT", f: function () { eligeRuta(d); } }; });
    else OPC = DATA.oficinas.filter(function (o) { var s = D.n(o.nombre + " " + o.muni + " " + o.depto + " " + o.tipo); return t.every(function (x) { return s.indexOf(x) >= 0; }); }).sort(function (a, b) { return (b.visDia || 0) - (a.visDia || 0); }).slice(0, 60).map(function (o) { return { n: titulo(o.nombre), l: titulo(o.muni) + ", " + titulo(o.depto) + (o.visDia ? " · " + mil(o.visDia) + " al día" : " · sin visitas registradas"), t: o.tipo, f: function () { elige(o); } }; });
    iO = 0; $("lista").innerHTML = OPC.length ? OPC.map(function (o, i) { return '<li role="option" data-i="' + i + '"' + (i ? "" : ' class="on"') + "><b>" + esc(o.n) + "</b><small>" + esc(o.l) + "</small><i>" + esc(o.t) + "</i></li>"; }).join("") : "<p>No hay ninguna con ese nombre.</p>"; $("lista").scrollTop = 0; }
  $("b-of").onclick = function (e) { e.stopPropagation(); $("busca").hidden ? busca() : $("busca").hidden = true; }; $("q").addEventListener("input", lista); $("lista").onclick = function (e) { var l = e.target.closest("li"); if (l) OPC[+l.dataset.i].f(); };
  $("q").addEventListener("keydown", function (e) { if (e.key === "Enter" && OPC[iO]) OPC[iO].f(); else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); iO = lim(iO + (e.key === "ArrowDown" ? 1 : -1), 0, OPC.length - 1); Array.prototype.forEach.call($("lista").children, function (l, i) { l.classList.toggle("on", i === iO); if (i === iO) l.scrollIntoView({ block: "nearest" }); }); } });
  document.addEventListener("pointerdown", function (e) { if (!e.target.closest("#busca,#b-of")) $("busca").hidden = true; if (!e.target.closest("#que,#b-que")) { $("que").hidden = true; $("b-que").classList.remove("on"); } if (!e.target.closest("#menu,#b-men")) $("menu").hidden = true; });

  /* ==================== BOTONES ==================== */
  function marcaVista(v) { Array.prototype.forEach.call($("vistas").children, function (b) { b.classList.toggle("on", b.getAttribute("data-v") === v); }); }
  $("vistas").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; cierraPers(); marcaVista(b.getAttribute("data-v")); E.vista(b.getAttribute("data-v")); };
  $("b-calor").onclick = function () { var v = !this.classList.contains("on"); this.classList.toggle("on", v); E.ver(v ? "calor" : "espera"); }; $("b-que").onclick = function () { var v = $("que").hidden; $("que").hidden = !v; this.classList.toggle("on", v); };
  $("que").onclick = function (e) { var b = e.target.closest("button"); if (!b || !SEL) return; $("que").hidden = true; $("b-que").classList.remove("on"); var q = b.getAttribute("data-q"), es = MO.estado(); if (MODO === "of" && es.cerrado) return mensaje("La oficina ya cerró: vuelva a la apertura para probarlo.");
    if (q === "golpe") { MO.llegan(20); mensaje("Llegan 20 afiliados juntos."); } else if (q === "falla") { MO.falla(30); S.falla(); mensaje("Se cayó el sistema. Vuelve en 30 minutos."); } else if (MO.sale(60)) mensaje("Un asesor se ausenta 1 hora."); else mensaje("No queda ningún asesor en su puesto."); if (!corre) anda(); };
  $("b-son").onclick = function () { var v = !S.si(); S.poner(v); this.classList.toggle("on", v); this.setAttribute("aria-pressed", v); this.querySelector(".si").toggleAttribute("hidden", !v); this.querySelector(".no").toggleAttribute("hidden", v); if (v) S.toque(76); };
  $("b-full").onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); };
  $("b-men").onclick = function () { $("menu").hidden = !$("menu").hidden; }; function panel(v) { $("var").classList.toggle("cerrado", !v); $("b-abre").hidden = v; margenes(); } $("b-cierra").onclick = function () { panel(false); }; $("b-abre").onclick = function () { panel(true); };
  document.addEventListener("keydown", function (e) { if (/INPUT/.test(e.target.tagName) && e.target.type !== "range") { if (e.key === "Escape") $("busca").hidden = true; return; } if (e.key === "Escape") { cierraHojas(); cierraPers(); $("busca").hidden = true; } else if (e.key === " " && !/BUTTON/.test(e.target.tagName)) { e.preventDefault(); corre ? para() : anda(); } });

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
  function margenes() { var a = innerWidth, m = a <= 820; E.margenes(!DATA ? { l: a > 900 ? a * .34 : 0, r: 0, t: 0, b: 0 } : m ? { l: 0, r: 0, t: 120, b: 190 } : { l: 184, r: $("var").classList.contains("cerrado") ? 10 : 300, t: 58, b: 172 }); }
  try { E = window.ESCENA.crear($("lienzo")); } catch (e) { $("e-p").textContent = "Este navegador no puede mostrar gráficos 3D. Pruebe con Chrome o Edge actualizado."; $("e-enl").hidden = true; return; }
  RU = window.RUTA.crear(E); E.oye(function (t, e) { if (!SEL) return; if (t === "deja") { marcaVista("sala"); if (ROL) { ROL.marcada = false; ROL = null; $("pers").hidden = true; } return; } if (MODO !== "of") return; var a = E.persona(e); if (a && a.rol !== "afiliado") a = null; if (t === "pasa") { $("lienzo").classList.toggle("apunta", !!a); return; } if (t === "toca") { if (a && a.p) abrePers(a); else if (ROL && !E.CAM.a) cierraPers(); } });
  if (innerWidth <= 820) { $("var").classList.add("cerrado"); $("b-abre").hidden = false; }
  $("ley").innerHTML = LEY; E.oficina({ puestos: 4, tandems: 8, anfitrion: true, vacio: true, clave: "" }); E.luz(9.5, true); margenes(); E.vista("sala", true); velTxt(); boton();
  addEventListener("resize", function () { E.medir(); margenes(); curva(); }); if (document.fonts) document.fonts.ready.then(function () { curva(); });
  var ant = 0, VAC = { t: 0, cola: [], srv: [], cierre: 1, falla: 0, pausa: false };
  function bucle(ts) {
    requestAnimationFrame(bucle); var dt = ant ? Math.min(.06, (ts - ant) / 1000) : 0; ant = ts; if (document.hidden) return;
    if (!SEL) { E.CAM.Y += dt * .05; E.sync(VAC, [], dt, 0, 15); return E.cuadro(dt); }
    var ev = corre ? MO.avanzar(dt * vel()) : [], es = MO.estado();
    if (MODO === "ait") { RU.sync(es, P, dt, corre ? vel() : 0, corre); E.luz(6.6 + ((es.t / 60) % 12) * .92); mueveLet(); }
    else {
      ev.forEach(function (e) { if (e.t === "llama") { var q = E.plano(), p = q && q.puestos[e.k]; S.llama(p ? lim(p.x / (q.W / 2), -1, 1) * .8 : 0, e.p.turno, e.k + 1, vel()); } }); E.sync(es, ev, dt, corre ? vel() : 0, P.promesa); E.luz((P.apertura + es.t) / 60);
      if (corre && MO.terminado() && !avisado) { avisado = true; para(); S.fin(); var K = MO.kpi(); pintaInd(true); mensaje("Jornada terminada: " + mil(K.atendidos) + " atendidos, " + tiempo(K.esperaProm) + " de espera promedio.", "Ver resultado", pintaRes); }
    }
    if (corre || ROL) pintaInd(false); E.cuadro(dt);
  }
  requestAnimationFrame(bucle);
  window.SIM = { E: E, estado: function () { return { P: P, B: B, SEL: SEL, MO: MO, MODO: MODO, DATA: DATA, corre: corre }; }, elige: function (n) { var o = DATA.oficinas.filter(function (x) { return x.nombre === n; })[0]; if (o) elige(o); return !!o; }, ir: ir };
  window.DatosDEP.iniciar({ clave: "simulador", hojas: D.HOJAS, alCargar: lista0, alPedirHojas: function () { error("El archivo no tiene las hojas del simulador. Enlace el archivo de datos centralizado."); } }).then(function (r) { if (r && r.estado === "enlazado") { $("e-act").hidden = false; $("e-p").textContent = "El archivo de datos ya está enlazado. Actualícelo para abrir la oficina."; if (r.error) $("e-err").textContent = r.error; } });
})();
