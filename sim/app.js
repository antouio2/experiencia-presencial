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
  var E, DATA = null, SEL = null, P = null, B = null, MO = null, corre = false, VI = 0, PRO = null, SEMI = 2026, avisado = false, ROL = null, FILTRO = null;
  var VELS = [.25, .5, 1, 2, 5, 10, 20, 30, 45, 60], NIV = M.NIVEL, DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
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
    afi: function () { var u = SEL.o && SEL.o.municipio; return ["Población afiliada", "Afiliados asignados a la oficina. Si sube o baja (crece el municipio, una IPS amplía servicios, trasladan afiliados de otra EPS), las visitas cambian en la misma proporción.", "Afiliados al día nuevos = afiliados al día × población nueva ÷ población actual", SEL.o ? "Portafolio: " + (SEL.o.afiBase || "sin dato") + "." + (u && u.pob ? " El municipio tiene " + mil(u.pob) + " habitantes (DANE 2025)." : "") : "Portafolio: suma de los municipios de la ruta."]; },
    fila0: function () { return ["Esperan antes de abrir", "Personas que ya están en la puerta a la hora de apertura.", "", "El archivo de datos no lo trae: use lo que reporte el coordinador."]; },
    v: function () { return ["Variabilidad", "Qué tanto cambia una atención frente al promedio. Con ±50 %, una de 10 minutos dura entre 5 y 15.", "", "Supuesto del simulador: no hay una medición."]; },
    pausa: function () { return ["Cierre al mediodía", "Mientras está cerrada nadie llama turnos y quien llega espera afuera.", "", "Portafolio (horario)."]; },
    ideal: function () { return ["Cumplir la promesa", "Pone los asesores mínimos para que la espera promedio no pase de " + (P ? P.promesa : 15) + " minutos y al menos 70 % se atienda a tiempo, y los tándems para que nadie espere de pie en un día típico. Lo demás queda igual."]; },
    base: function () { return ["Volver a los datos", "Devuelve todas las variables a las definidas por el archivo de datos centralizado."]; },
    reiniciar: function () { return ["Volver a la apertura", "Repite el mismo día con las variables actuales."]; },
    cierre: function () { return ["Ir al cierre", "Salta al final de la jornada."]; },
    velocidad: function () { return ["Velocidad", "Cuánto tiempo de la oficina pasa en cada segundo. Arranca en 15 segundos por segundo; para ver el día completo más rápido, súbala."]; },
    ficha: function () { return ["Ficha", "Lo que trae el archivo de datos centralizado sobre esta oficina."]; }, resultado: function () { return ["Resultado", "Qué pasa en un día típico y en un día malo, y qué necesita la oficina."]; },
    mapa: function () { return ["Cuántos asesores", "Compara muchas combinaciones de asesores y demanda a la vez."]; }, sonido: function () { return ["Sonido", "Suena lo que se ve: donde hay atril, un timbre avisa cada turno; en los puntos sin atril, el asesor llama de viva voz. La gente reclama cuando la espera se alarga y cada suceso tiene su sonido. Las voces se oyen hasta 1 minuto por segundo."]; },
  };
  var tipDe = null;
  function ponTip(h, x, y, arriba) { var t = $("tip"); t.innerHTML = h; t.classList.add("on"); var w = t.offsetWidth, a = t.offsetHeight; t.style.left = lim(x - w / 2, 8, innerWidth - w - 8) + "px"; var yy = arriba - a - 9; if (yy < 8) yy = y + 12; t.style.top = lim(yy, 8, innerHeight - a - 8) + "px"; }
  function tipEn(e) {
    var n = e.target.closest && e.target.closest("[data-tip]"); if (n === tipDe) return; tipDe = n; if (!n || (!SEL && !/^(sonido)$/.test(n.getAttribute("data-tip")))) return $("tip").classList.remove("on"); var id = n.getAttribute("data-tip"), qs = id.indexOf("q:") === 0 && QUE.filter(function (q) { return q.id === id.slice(2); })[0], f = qs ? function () { return [qs.c, qs.d, qs.ev ? (qs.dura ? "Empieza en este momento y termina solo. También se puede terminar antes con la ×" : "Pasa en este momento de la simulación") : qs.vuelve ? "Se queda puesto hasta que lo quite" : "Rige desde este momento hasta que lo quite. El día no se reinicia"]; } : TIPS[id]; if (!f) return; var x = f(), r = n.getBoundingClientRect(), h = "<b>" + esc(x[0]) + "</b>" + esc(x[1]) + (x[2] ? '<span class="fx">' + esc(x[2]) + "</span>" : "") + (x[3] ? '<span class="src">' + esc(x[3]) + "</span>" : "");
    if (n.classList.contains("k") && innerWidth > 820) { ponTip(h, r.right, r.bottom, r.top); var t = $("tip"); t.style.left = r.right + 10 + "px"; t.style.top = lim(r.top, 8, innerHeight - t.offsetHeight - 8) + "px"; } else if (n.closest("#vars") && innerWidth > 820) { ponTip(h, r.left, r.bottom, r.top); t = $("tip"); t.style.left = $("var").getBoundingClientRect().left - t.offsetWidth - 10 + "px"; t.style.top = lim(r.top - 6, 8, innerHeight - t.offsetHeight - 8) + "px"; } else if (n.classList.contains("q") && innerWidth > 1120) { ponTip(h, r.right, r.bottom, r.top); t = $("tip"); t.style.left = $("que").getBoundingClientRect().right + 10 + "px"; t.style.top = lim(r.top, 8, innerHeight - t.offsetHeight - 8) + "px"; } else ponTip(h, r.left + r.width / 2, r.bottom, r.top);
  }
  document.addEventListener("pointerover", function (e) { if (e.pointerType !== "touch") tipEn(e); }); document.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) tipEn(e); }); document.addEventListener("focusout", function () { tipDe = null; $("tip").classList.remove("on"); }); document.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") { tipDe = null; var k = e.target.closest(".k,.v label"); if (k) tipEn(e); else $("tip").classList.remove("on"); } });

  /* ==================== VARIABLES ==================== */
  function topes() { return DATA.maximos; }
  /* de la más a la menos importante; las que llevan «mas» salen al pulsar «Más variables» */
  var VARS = [
      { k: "dia", n: "Afiliados al día", tip: "dia", min: 1, max: function () { return Math.max(60, Math.ceil(Math.max(B.dia * 2.5, P.dia) / 20) * 20); }, st: function () { return B.dia > 200 ? 5 : 1; }, f: function (v) { return mil(v); } },
      { k: "c", n: "Asesores atendiendo", tip: "c", min: 1, max: function () { return Math.max(8, Math.ceil(B.c * 2.2), P.c); }, st: 1, f: mil },
      { k: "s", n: "Minutos por atención", tip: "s", min: 1, max: function () { return Math.max(30, Math.ceil(P.s)); }, st: .5, f: function (v) { return mil(v, 1); } },
      { k: "promesa", n: "Promesa de espera", tip: "promesa", op: [[15, "15 min"], [20, "20 min"], [30, "30 min"]] },
      { k: "tandems", n: "Tándems", tip: "tandems", min: 0, max: function () { return Math.max(12, Math.ceil(B.tandems * 1.8), P.tandems); }, st: 1, f: function (v) { return mil(v) + " <small>· " + mil(v * 3) + " sillas</small>"; } },
      { k: "afi", n: "Población", tip: "afi", min: 0, max: function () { return Math.max(5000, Math.ceil(Math.max(B.afi * 2.5, P.afi) / 1000) * 1000); }, st: function () { return B.afi > 50000 ? 1000 : B.afi > 8000 ? 500 : 100; }, f: mil, mas: 1 },
      { k: "jornada", n: "Horas de atención", tip: "jornada", min: 1, max: 12, st: .5, f: function (v) { return mil(v, 1) + " <small>h</small>"; }, mas: 1 },
      { k: "pausa", n: "Cierre al mediodía", tip: "pausa", op: [[0, "No"], [1, "1 h"], [1.5, "1½ h"], [2, "2 h"]], mas: 1 },
      { k: "fila0", n: "Esperan antes de abrir", tip: "fila0", min: 0, max: 100, st: 1, f: mil, mas: 1 },
      { k: "v", n: "Variabilidad", tip: "v", op: [[0, "Fija"], [.25, "±25 %"], [.5, "±50 %"], [.75, "±75 %"]], mas: 1 }];
  var masV = false; function nu(x) { return typeof x === "function" ? x() : x; }
  function igual(k) { return Math.abs((P[k] || 0) - (B[k] || 0)) < 1e-6; } function cambios() { return VARS.filter(function (d) { return !igual(d.k); }).length + (igual("paciencia") ? 0 : 1) + (igual("prio") ? 0 : 1); }
  function montaVars() {
    $("vars").classList.toggle("todas", masV); $("vars").innerHTML = VARS.map(function (d) {
      return '<div class="v' + (d.mas && !masV ? '" hidden' : '"') + ' data-k="' + d.k + '"><div class="a"><label data-tip="' + d.tip + '" for="r-' + d.k + '">' + d.n + "</label>" + '<button class="vuelve"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.700-6L4 8.500M4 3.500v5h5"/></svg></button>' + (d.op ? "" : '<button class="pm" data-d="-1" aria-label="Menos">−</button><span class="val"></span><button class="pm" data-d="1" aria-label="Más">+</button>') + "</div>" +
        (d.op ? '<div class="op" role="group">' + d.op.map(function (o) { return '<button data-v="' + o[0] + '">' + o[1] + "</button>"; }).join("") + "</div>" : '<div class="rg"><i class="marca-b"></i><input type="range" id="r-' + d.k + '"></div>') + "</div>";
    }).join("") + '<button id="mas">' + (masV ? "Menos variables" : "Más variables") + "</button>"; pintaVars();
  }
  function pintaVars() {
    if (!P) return; VARS.forEach(function (d) {
      var x = $("vars").querySelector('[data-k="' + d.k + '"]'); if (!x) return; x.classList.toggle("cambio", !igual(d.k));
      if (d.op) { Array.prototype.forEach.call(x.querySelectorAll(".op button"), function (b) { b.classList.toggle("on", Math.abs(+b.getAttribute("data-v") - P[d.k]) < 1e-6); }); }
      else { var i = x.querySelector("input"), mx = nu(d.max), st = nu(d.st), fr = function (v) { return lim((v - d.min) / (mx - d.min), 0, 1); }; i.min = d.min; i.max = mx; i.step = st; i.value = P[d.k]; i.style.setProperty("--f", fr(P[d.k]) * 100 + "%"); x.querySelector(".val").innerHTML = d.f(P[d.k]); x.querySelector(".marca-b").style.left = "calc(9px + (100% - 18px) * " + fr(B[d.k]) + ")"; }
      var o = d.op && d.op.filter(function (q) { return Math.abs(q[0] - B[d.k]) < 1e-6; })[0]; var vu = x.querySelector(".vuelve"); vu.title = "Volver a " + (o ? o[1] : d.op ? mil(B[d.k], 1) : d.f(B[d.k]).replace(/<[^>]+>/g, "")); vu.setAttribute("aria-label", vu.title);
    });
    
  }
  $("vars").addEventListener("input", function (e) { var k = e.target.closest(".v"); if (k && e.target.type === "range") cambia(k.getAttribute("data-k"), +e.target.value); });
  $("vars").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; if (b.id === "mas") { masV = !masV; montaVars(); $("vars").scrollTop = masV ? 999 : 0; return; } var k = b.closest(".v").getAttribute("data-k"), d = VARS.filter(function (x) { return x.k === k; })[0];
    if (b.classList.contains("vuelve")) cambia(k, B[k]); else if (b.hasAttribute("data-v")) cambia(k, +b.getAttribute("data-v")); else { var st = nu(d.st), v = Math.round((P[k] + st * +b.getAttribute("data-d")) / st) * st; cambia(k, lim(Math.round(v * 100) / 100, d.min, nu(d.max))); }
  });
  var tCam = 0, AFI0 = 0, INF = { hora: "", espera: "", puerta: "", c0: 0 };
  function cambia(k, v) {
    if (!SEL || P[k] === v) return; AFI0 = P.afi; var an0 = P[k], di0 = P.dia; P[k] = v; $("tip").classList.remove("on");
    if (k === "afi") { if (AFI0 > 0) P.dia = Math.max(1, Math.round(P.dia * v / AFI0 * 10) / 10); MO.set("dia", P.dia); }
    else if (k === "pausa") { P.pausaIni = v ? (B.pausaIni || lim(720 - P.apertura, 60, P.jornada * 60 - 30)) : null; MO.set("pausaIni", P.pausaIni); MO.set("pausa", v); }
    else MO.set(k, v);
    if (P0) { if (k === "promesa" || k === "v" || k === "pausa") P0[k] = v; else P0[k] = Math.max(k === "c" || k === "dia" ? 1 : 0, P0[k] + v - an0); if (k === "afi") P0.dia = Math.max(1, P0.dia + P.dia - di0); if (k === "pausa") P0.pausaIni = P.pausaIni; }
    if (MO.estado().t === 0 && !corre && !EVS.length) { MO.reset(); E.coloca(MO.estado()); }
    if (k === "c" || k === "tandems") { clearTimeout(tCam); tCam = setTimeout(reconstruye, 110); }
    pintaVars(); pronostica(); pintaInd(true); if (k === "c" || k === "dia") S.toque(k === "c" ? 74 + P.c % 12 : 67);
  }
  var APM = 0, REN = 0, PEND = [], EVS = [], ACT = {}, P0 = null;      /* apoyo y renuncias del día, lo que está por pasar, lo que está pasando y los supuestos activos */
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
    SEL.estim = !(o.visDia > 0); limpiaSup(); B = baseDe(o); SEL.durTxt = CAL[o.id].t; P = Object.assign({}, B); 
    $("of-t").textContent = o.tipo; $("of-n").textContent = titulo(o.nombre); $("of-l").textContent = titulo(o.muni) + ", " + titulo(o.depto); document.title = titulo(o.nombre) + " · Simulador · Experiencia presencial";
    try { localStorage.setItem("sim-ultima", o.id); } catch (e) {} history.replaceState(null, "", "#oficina=" + encodeURIComponent(o.id));
    montaVars(); MO = M.Oficina(P, SEMI); reconstruye(true); avisado = false; pronostica(true); pintaInd(true); if (!(o.visDia > 0)) mensaje(B.dia > 1 ? "Esta oficina no tiene visitas registradas. Se estiman " + mil(B.dia) + " al día con sus afiliados: ajústelas si conoce el dato." : "Esta oficina no tiene visitas registradas: ponga usted los afiliados al día.");
  }
  function lleva(p, msj) { var a = P; P = Object.assign({}, a, p); Object.keys(p).forEach(function (k) { if (k !== "tandems" && k !== "afi" && a[k] !== p[k]) MO.set(k, p[k]); }); if (MO.estado().t === 0) MO.reset(); reconstruye(); pronostica(); pintaVars(); pintaInd(true); if (msj) mensaje(msj); }
  $("b-ideal").onclick = function () {
    if (!SEL) return; var r = M.asesores(P); if (!r) return mensaje("Ni con 60 asesores se cumple: revise la duración de la atención.");
    var t = Math.max(P.tandems, tandemsDe(P), up(r.r.pico / 3)); if (r.c === P.c && t === P.tandems) return mensaje("Así como está, la oficina ya tiene lo justo para cumplir la promesa."); var dc = r.c - P.c, dt = t - P.tandems, q = function (n, a, b) { return !n ? "" : pl(Math.abs(n), a, b) + (n > 0 ? " más" : " menos"); };
    lleva({ c: r.c, tandems: t }, "Para cumplir " + P.promesa + " minutos: " + [q(dc, "asesor", "asesores"), q(dt, "tándem", "tándems")].filter(Boolean).join(" y ") + "."); S.fin();
  };
  $("b-base").onclick = function () { if (SEL) limpiaSup(), lleva(Object.assign({}, B), "Variables como están en el archivo de datos centralizado."); };

  /* ==================== PRONÓSTICO Y CURVA DEL DÍA ==================== */
  var tPro = 0, XH = null;
  function pronostica(ya) { clearTimeout(tPro); tPro = setTimeout(function () { if (!SEL) return; PRO = M.jornadas(P, 30, true); curva(); if ($("h-res").classList.contains("on")) pintaRes(); }, ya ? 0 : 140); if (ya) PRO = null; }
  function curva() {
    var cv = $("c-dia"), r = $("curva").getBoundingClientRect(), W = r.width, H = r.height, dp = Math.min(devicePixelRatio || 1, 2); if (!SEL || W < 40) return; if (cv.width !== Math.round(W * dp) || cv.height !== Math.round(H * dp)) { cv.width = Math.round(W * dp); cv.height = Math.round(H * dp); } var g = cv.getContext("2d"); g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, W, H); g.font = "500 12px Outfit, sans-serif";
    if (!PRO) return;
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
    g.textAlign = "right"; var pa = mx > 3200 ? 1000 : mx > 1300 ? 500 : mx > 650 ? 200 : mx > 320 ? 100 : mx > 160 ? 50 : mx > 70 ? 25 : mx > 28 ? 10 : 5; for (v = 0; v < mx * .97; v += pa) { g.fillStyle = "#6B7D9A"; if (v % (pa * (hh < 60 ? 2 : 1)) === 0) g.fillText(v, L - 7, y(v) + 4); }
    g.strokeStyle = "#C6D2E3"; g.lineWidth = 1; g.beginPath(); g.moveTo(L, y(0) + .5); g.lineTo(W - Rr, y(0) + .5); g.stroke(); if (est.t <= fin) { g.strokeStyle = "#E65404"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x(est.t), T); g.lineTo(x(est.t), y(0)); g.stroke(); g.fillStyle = "#E65404"; g.beginPath(); g.arc(x(est.t), y(Math.min(mx, est.cola.length)), 4.5, 0, 7); g.fill(); }
  }
  $("c-dia").addEventListener("pointermove", function (e) { if (!XH || !PRO || e.pointerType === "touch") return; var r = this.getBoundingClientRect(), m = XH.inv(e.clientX - r.left), c = PRO.curva[Math.min(PRO.curva.length - 1, Math.round(m / 10))], h = XH.hs.filter(function (q) { return q[0] === Math.floor((m + P.apertura) / 60); })[0], pf = SEL.o.perfil, k = Math.floor((m + P.apertura) / 60) - 7, er = pf && pf.esp[k]; ponTip("<b>" + hora(m + P.apertura) + "</b>Pronóstico: " + mil(c[1]) + " esperando" + (c[3] > c[2] ? ", entre " + mil(c[2]) + " y " + mil(c[3]) + " según el día" : "") + "." + (h ? '<span class="fx">En esta hora llegan ' + mil(h[1]) + "</span>" : "") + (er != null ? '<span class="src">Espera registrada en esta hora: ' + tiempo(er) + "</span>" : "") + '<span class="src">Clic para ir a esta hora</span>', e.clientX, r.bottom, r.top - 4); });
  $("c-dia").addEventListener("pointerleave", function () { $("tip").classList.remove("on"); });
  $("c-dia").addEventListener("click", function (e) { if (!XH) return; ir(XH.inv(e.clientX - this.getBoundingClientRect().left)); });
  /* el reloj avanza por tramos para que lo pendiente (un bus que viene, un apoyo en camino) ocurra en su minuto */
  function avanza(dt) { var o = [], fin = MO.estado().t + dt, t; PEND.sort(function (a, b) { return a.t - b.t; }); while (PEND.length && PEND[0].t <= fin) { t = MO.estado().t; o = o.concat(MO.avanzar(Math.max(0, PEND[0].t - t))); PEND.shift().f(); } t = MO.estado().t; return o.concat(MO.avanzar(Math.max(0, fin - t))); }
  function ir(m) { if (!SEL) return; var t = MO.estado().t; cierraPers(); if (m < t) { MO = M.Oficina(P, SEMI); avisado = false; PEND = []; EVS = []; t = 0; } avanza(m - t); E.coloca(MO.estado()); E.luz((P.apertura + m) / 60); pintaInd(true); curva(); }

  /* ==================== RELOJ ==================== */
  var IP = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>', IS = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
  function boton() { var t = MO && MO.estado().t; $("b-play").innerHTML = corre ? IS + "Pausar" : IP + (MO && MO.terminado && MO.terminado() ? "Repetir" : t > 0 ? "Continuar" : "Abrir"); }
  function anda() { if (!SEL) return; if (MO.terminado()) reinicia(); corre = true; boton(); } function para() { corre = false; boton(); }
  function reinicia() { if (!SEL) return; avisado = false; LUZ = false; PEND = []; EVS = []; APM = 0; globosFuera(); cierraPers(); MO = M.Oficina(P, SEMI); reconstruye(); if (REN) E.renuncia(REN); E.luz(P.apertura / 60); pintaInd(true); curva(); boton(); }
  $("b-play").onclick = function () { corre ? para() : anda(); }; $("b-rei").onclick = reinicia; $("b-fin").onclick = function () { if (SEL) { ir(MO.estado().cierre + 4000); } };
  function vels() { return VELS; } function vel() { return vels()[lim(VI, 0, vels().length - 1)]; }
  function velTxt() { var v = vel(); $("v-t").textContent = v < 1 ? v * 60 + " seg por segundo" : v + " min por segundo"; $("v-menos").disabled = VI <= 0; $("v-mas").disabled = VI >= VELS.length - 1; } $("v-menos").onclick = function () { VI = lim(VI - 1, 0, vels().length - 1); velTxt(); }; $("v-mas").onclick = function () { VI = lim(VI + 1, 0, vels().length - 1); velTxt(); };

  /* ==================== INDICADORES ==================== */
  function k(id, tip, n, v, d, c) { return '<div class="k ' + (c || "") + '" tabindex="0" data-tip="' + tip + '"><span>' + n + "</span><b>" + v + "</b><small>" + (d || "&nbsp;") + "</small></div>"; }
  var uI = 0, hI = "", uC = 0, LUZ = false;
  function pintaInd(ya) {
    var n = performance.now(); if (!ya && n - uI < 160) return; uI = n; if (!SEL) return; var h, nv, K = MO.kpi(), est = MO.estado();
    {
      var ah = MO.siLlegaAhora(), si = P.tandems * 3, q = E.plano(), pie = Math.max(0, K.esperando - si), fu = Math.max(0, pie - (q ? q.pie.length : 0)), u = uso(P.dia + P.fila0 + K.manuales, P.c); nv = nivel(u); pie -= fu;
      h = k("", "hora", K.t === 0 && !corre ? "Aún no abre" : K.terminado ? "Jornada terminada" : est.falla > 0 ? (LUZ ? "Sin luz" : "Sistema caído") : est.pausa ? "Cerrada al mediodía" : K.cerrado ? "Puertas cerradas" : est.lento > 0 ? "Sistema lento" : "Oficina abierta", hora(P.apertura + K.t), est.falla > 0 ? "vuelve en " + tiempo(est.falla) : est.pausa ? "abre a las " + hora(P.apertura + est.reabre) : K.cerrado ? "cerró a las " + hora(P.apertura + est.cierre) : "cierra a las " + hora(P.apertura + est.cierre), "hora") +
        k("", "espera", "Espera promedio", tiempo(K.esperaProm), "promesa: " + P.promesa + " min", K.llegaron ? clase(K.esperaProm, P.promesa) : "") + k("", "max", "Espera máxima", tiempo(K.esperaMax), K.colaMax ? "más gente a la vez: " + mil(K.colaMax) : "la del que más ha esperado", K.llegaron ? clase(K.esperaMax, P.promesa) : "") + k("", "ahora", "Si alguien llega ahora", K.cerrado ? "—" : tiempo(ah), K.cerrado ? "ya cerró" : "espera hasta el llamado", K.cerrado ? "" : clase(ah, P.promesa)) +
        k("", "sala", "Esperando", mil(K.esperando), !K.esperando ? "nadie en espera" : !pie && !fu ? "todos en silla" : [pie ? pie + " de pie" : "", fu ? fu + " afuera" : ""].filter(Boolean).join(", "), pie + fu > 0 ? "ojo" : "") +
        k("", "ok", "Atendidos a tiempo", pct(K.ok), K.idos ? pl(K.idos, "se fue", "se fueron") + " sin atención" : rango(K.ok), claseOk(K.ok)) + k("", "uso", "Uso de la capacidad", pct(u), nv[1], nv[0]);
      pinta0(); E.info(INF = { puerta: INF.puerta, c0: P.c + REN, hora: hora(P.apertura + K.t, true), espera: tiempo(K.esperaProm), color: { bien: "#6fe3b4", ojo: "#ffd27a", mal: "#ff9db0", "": "#fff" }[K.llegaron ? clase(K.esperaProm, P.promesa) : ""], alerta: est.falla > 0 ? "Sistema caído" : est.pausa ? "Cerrado al mediodía" : K.terminado ? "Jornada terminada" : "", rojo: est.falla > 0, detalle: est.falla > 0 ? "Los turnos se reanudan pronto" : est.pausa ? "Abre a las " + hora(P.apertura + est.reabre) : mil(K.atendidos) + " afiliados atendidos" });
      if (LUZ && !(est.falla > 0)) { LUZ = false; } E.sinLuz(LUZ);
    }
    if (h !== hI) { hI = h; var act = document.activeElement && document.activeElement.closest && document.activeElement.closest("#ind"); if (!act) $("ind").innerHTML = h; }
    if (ya || n - uC > 260) { uC = n; curva(); } if (ROL) pintaPers();
  }
  function mensaje(t, b, f, ms) { var m = $("mensaje"); m.textContent = t; if (b) { var x = document.createElement("button"); x.textContent = b; x.onclick = function () { m.classList.remove("on"); f(); }; m.appendChild(x); } m.classList.add("on"); clearTimeout(mensaje.t); mensaje.t = setTimeout(function () { m.classList.remove("on"); }, ms || (b ? 9000 : 4600)); }

  /* ==================== PERSONA ==================== */
  function abrePers(a) {
    if (ROL) ROL.marcada = false; ROL = a; a.marcada = true; var c = $("pers"); c.hidden = false; c.innerHTML = '<b></b><span></span><button data-a="seguir" title="Acompañar" aria-label="Acompañar"><svg viewBox="0 0 24 24"><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="5.5"/></svg></button><button data-a="ojos" title="Ver con sus ojos" aria-label="Ver con sus ojos"><svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/></svg></button><button data-a="x" title="Cerrar" aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="M6 6 18 18M18 6 6 18"/></svg></button>'; pintaPers();
    c.onclick = function (e) { var b = e.target.closest("button"); if (!b) return; var q = b.getAttribute("data-a"); if (q === "x") return cierraPers(); marcaVista(""); Array.prototype.forEach.call(c.querySelectorAll("button"), function (x) { x.classList.toggle("on", x === b); }); E.sigue(a, q === "ojos"); if (corre && vel() > 1) { VI = 0; velTxt(); mensaje("Bajé la velocidad para que lo pueda acompañar."); } };
  }
  function pintaPers() {
    var a = ROL; if (!a) return; if (!a.activa || !a.p) { if (!a.p && a.activa) return; return cierraPers(); } var es = MO.estado(), w = a.p.w != null ? a.p.w : es.t - a.p.a, d = es.cola.indexOf(a.p), c = $("pers"), h = "Llegó " + hora(P.apertura + a.p.a) + " · " + (a.donde === "sale" ? "esperó " + tiempo(w) + ", ya sale" : d >= 0 ? "espera hace " + tiempo(w) + ", " + (d ? "tiene " + d + " delante" : "es el siguiente") : "esperó " + tiempo(w) + ", puesto " + (a.p.k + 1));
    c.querySelector("b").textContent = "Turno " + (a.p.prio ? "P" : "") + a.p.turno; if (c.querySelector("span").textContent !== h) c.querySelector("span").textContent = h;
  }
  function cierraPers() { if (!ROL) return; ROL.marcada = false; ROL = null; $("pers").hidden = true; if (E.CAM.a) { E.vista("sala"); marcaVista("sala"); } }

  /* ==================== HOJAS ==================== */
  function hoja(id, h) { cierraHojas(); $(id).innerHTML = '<button class="cer" aria-label="Cerrar">×</button>' + h; $(id).classList.add("on"); $("velo").classList.add("on"); $(id).scrollTop = 0; $(id).querySelector(".cer").onclick = cierraHojas; }
  function cierraHojas() { ["h-fic", "h-res", "h-dec"].forEach(function (i) { $(i).classList.remove("on"); }); $("velo").classList.remove("on"); $("que").hidden = true; $("menu").hidden = true; $("b-que").classList.remove("on"); }
  $("velo").onclick = cierraHojas;
  function dl(l) { return '<dl class="dl">' + l.filter(Boolean).map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + x[1] + "</dd>"; }).join("") + "</dl>"; }
  function barras(vis, esp) { var mx = Math.max.apply(0, vis) || 1, W = 500, o = ""; vis.forEach(function (v, i) { var x = i * W / 11, h = v / mx * 92; o += '<rect x="' + (x + 3) + '" y="' + (112 - h) + '" width="' + (W / 11 - 6) + '" height="' + h + '" rx="4" fill="#9DB6DC"/><text x="' + (x + W / 22) + '" y="' + (106 - h) + '" text-anchor="middle" font-size="12" font-weight="600" fill="#0D2147">' + mil(v) + '</text><text x="' + (x + W / 22) + '" y="128" text-anchor="middle" font-size="12" fill="#6B7D9A">' + ((i + 7) % 12 || 12) + '</text><text x="' + (x + W / 22) + '" y="146" text-anchor="middle" font-size="12" font-weight="600" fill="' + (esp[i] == null ? "#6B7D9A" : { bien: "#12805A", ojo: "#B36A00", mal: "#C21F3F" }[clase(esp[i], 15)]) + '">' + (esp[i] == null ? "—" : Math.round(esp[i])) + "</text>"; }); return '<svg class="gra" viewBox="0 0 500 150" role="img" aria-label="Visitas y espera por hora">' + o + "</svg>"; }
  function ficha() {
    if (!SEL) return; 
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
    var x = M.jornadas(P, 40), ig = !cambios(), b = ig ? x : M.jornadas(B, 40), ne = M.asesores(P), so = M.soporta(P), L = [], u = uso(P.dia + P.fila0, P.c), nv = nivel(u), si = P.tandems * 3, tn = tandemsDe(P), cu = M.cumple(x, P);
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
    if (!SEL) return; var ce = P.c, cs = [], ds = [], i, z = Math.max(1, ce - 4), n = 9; for (i = 0; i < n; i++) cs.push(z + i); var pa = P.dia > 400 ? 50 : P.dia > 160 ? 25 : P.dia > 60 ? 10 : 5, d0 = Math.max(pa, Math.round(P.dia / pa) * pa - pa * 3); for (i = 0; i < 7; i++) ds.push(d0 + i * pa); var mio = ++idM, nd = ds.reduce(function (a, d) { return Math.abs(d - P.dia) < Math.abs(a - P.dia) ? d : a; });
    hoja("h-dec", "<h2>¿Cuántos asesores necesita " + esc(titulo(SEL.o.nombre)) + '?</h2><p class="sub">Espera promedio según los asesores y los afiliados al día. El recuadro oscuro es donde está ahora; elija otra casilla para probarla.</p><div id="mapa"><table><tr><th></th><th colspan="7">Afiliados al día</th></tr><tr><th>Asesores</th>' + ds.map(function (d) { return "<th>" + mil(d) + "</th>"; }).join("") + "</tr>" + cs.map(function (c) { return "<tr><th>" + c + "</th>" + ds.map(function (d) { return '<td><button class="n' + (c === P.c && d === nd ? " aqui" : "") + '" data-c="' + c + '" data-d="' + d + '">…</button></td>'; }).join("") + "</tr>"; }).join("") + '</table></div><p class="sub" style="margin-top:12px"><b style="color:#12805A">Verde</b>: cumple, con ' + P.promesa + ' minutos o menos de espera promedio y 70 % o más atendido a tiempo. <b style="color:#B36A00">Amarillo</b>: se queda cerca. <b style="color:#C21F3F">Rojo</b>: espera más del doble de la promesa. Cada casilla resume 10 días simulados.</p><ul class="lee" id="m-l"></ul>');
    var bs = Array.prototype.slice.call($("mapa").querySelectorAll("button")), j = 0; (function sigue() { if (mio !== idM || !$("h-dec").classList.contains("on")) return; var t = performance.now(); while (j < bs.length && performance.now() - t < 24) { var b = bs[j++], r = M.jornadas(Object.assign({}, P, { c: +b.dataset.c, dia: +b.dataset.d }), 10); b.textContent = r.espera < 1 ? "<1" : r.espera < 100 ? Math.round(r.espera) : Math.round(r.espera / 6) / 10 + " h"; b.textContent = b.textContent.replace(".", ","); b.className = (M.cumple(r, P) ? "g" : r.espera <= P.promesa * 2 ? "a" : "r") + (b.classList.contains("aqui") ? " aqui" : ""); b.title = tiempo(r.espera) + " de espera, " + pct(r.ok) + " a tiempo"; }
      if (j < bs.length) return setTimeout(sigue, 0); $("m-l").innerHTML = cs.map(function (c) { return [c, M.soporta(Object.assign({}, P, { c: c }))]; }).filter(function (q) { return q[1] > 0 && Math.abs(q[0] - P.c) <= 2; }).map(function (q) { return '<li class="' + (q[1] >= P.dia ? "bien" : "mal") + '">Con ' + pl(q[0], "asesor", "asesores") + " cumple hasta unos " + mil(q[1]) + " afiliados al día.</li>"; }).join(""); })();
    $("mapa").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; cierraHojas(); lleva({ c: +b.dataset.c, dia: +b.dataset.d }, pl(+b.dataset.c, "asesor", "asesores") + " y " + mil(+b.dataset.d) + " afiliados al día."); };
  }
  $("b-dec").onclick = mapa;

  /* ==================== RECLAMOS ==================== */
  var GLO = [], tQ = 0;
  function calma(a) { if (a.br === "saluda" || a.br === "furia") a.br = ""; if (a.alza) { a.alza = false; if (a.donde === "silla" && a.sit && !a.mov) { a.x = a.sit.x; a.z = a.sit.z; a.sm = 1; } } }
  function globosFuera() { GLO.forEach(function (g) { g.e.remove(); calma(g.a); }); GLO = []; }
  /* nivel 1: pregunta; 2: molesto; 3: furioso (se para, manotea y grita) */
  function globo(a, t, nv) {
    if (GLO.length > 6 || GLO.some(function (g) { return g.a === a; })) return false; var e = document.createElement("div"); e.className = "gl" + (nv > 1 ? " mal" : "") + (nv > 2 ? " furia" : ""); e.innerHTML = "<span></span>"; e.firstChild.textContent = t; $("glo").appendChild(e); GLO.push({ a: a, e: e, h: performance.now() + (nv > 2 ? 4200 : 3600) });
    if (a.donde !== "sale") { a.br = nv > 2 ? "furia" : "saluda"; if (nv > 2 && a.donde === "silla" && a.sit && !a.mov) { a.alza = true; a.sm = 0; a.x += Math.sin(a.yaw) * .34; a.z += Math.cos(a.yaw) * .34; } } return true;
  }
  function mueveGlobos() { var n = performance.now(); GLO = GLO.filter(function (g) { if (n > g.h || !g.a.activa || g.a.donde === "puesto") { g.e.remove(); calma(g.a); return false; } var q = E.punto(g.a); g.e.style.transform = "translate(" + q.x.toFixed(1) + "px," + q.y.toFixed(1) + "px) translate(-50%,-100%)"; g.e.style.display = q.ve ? "" : "none"; return true; }); }
  var DICHO = []; function elige1(l) { var f = l.filter(function (x) { return DICHO.indexOf(x) < 0; }), x = (f.length ? f : l)[Math.floor(Math.random() * (f.length || l.length))]; if (typeof x === "string") { DICHO.push(x); if (DICHO.length > 9) DICHO.shift(); } return x; }
  function frase(w, es, nv) {
    var t = Math.max(5, Math.round(w / 5) * 5), q = w >= 60 ? tiempo(Math.round(w / 10) * 10).replace(" h", w < 115 ? " hora" : " horas").replace(" min", " minutos").replace(/^1 hora/, "una hora").replace(/(hora|horas) (\d)/, "$1 y $2") : t + " minutos";
    if (es.falla > 0) return elige1(LUZ ? (nv > 2 ? ["¡Lo que faltaba, se fue la luz!", "¡Nadie da la cara, nadie explica nada!", "¡No me voy de aquí sin que me atiendan!"] : ["Oiga, ¿se fue la luz?", "¿Y ahora cómo nos van a atender?", "¿Saben cuánto se demora en volver?"]) : nv > 2 ? ["¡Otra vez el bendito sistema!", "¡Háganlo a mano, pero hagan algo!", "¡Siempre la misma historia con ese sistema!", "¡Nadie da la cara, nadie explica nada!"] : ["¿Se volvió a caer el sistema?", "Disculpe, ¿eso cuánto se demora?", "Ay no, otra vez el sistema", "¿Y no lo pueden hacer a mano?"]);
    if (es.pausa) return elige1(["¿A qué horas vuelven a abrir?", "¿Y es que todos almuerzan a la misma hora?", "Yo pedí permiso en el trabajo para venir"]);
    if (nv > 2) return elige1(["¡Llevo " + q + " esperando, esto es el colmo!", "¡Abran más puestos, por favor!", "¡Esto es una falta de respeto!", "¡Ya no más, atiéndanme ya!", "¡Quiero hablar con el jefe de esta oficina!", "¡Voy a poner una queja ahora mismo!", "¡Me hicieron perder toda la mañana!", "¿Quién responde aquí? ¡Que alguien me diga!", "¡Es que no puede ser, siempre es lo mismo!", "¡Tengo a mi mamá enferma y ustedes ahí tranquilos!"]);
    if (nv > 1) return elige1(["Oiga, ya llevo " + q + " aquí esperando", "Señorita, ¿es que no piensan llamar?", "Pero si esto no se mueve", "Yo llegué hace rato y nada que me llaman", "¿Por qué hay tan pocos asesores?", "Me van a cobrar el día en el trabajo", "Uy no, esto está muy demorado"]);
    return elige1(["Disculpe, ¿por qué turno van?", "¿Será que falta mucho?", "¿Usted qué turno tiene?", "Señorita, ¿ya casi me toca?", "Yo creo que ya casi me llaman", "Está como demorado hoy, ¿no?"]);
  }
  function reclamos(es) {
    if (!corre || vel() > 5) return; var n = performance.now(); if (n < tQ) return; var c = es.cola.filter(function (p) { return es.t - p.a > P.promesa * 1.2; }); tQ = n + 900 + Math.random() * 1200; if (!c.length) return;
    var niv = function (w) { return w > P.promesa * 3 ? 3 : w > P.promesa * 2 ? 2 : 1; }, fu = c.filter(function (p) { return niv(es.t - p.a) > 2; }).length / es.cola.length;
    tQ = n + (6500 - 4400 * Math.min(1, c.length / 18)) * (.7 + Math.random() * .6); var pl0 = E.plano().per, v = c.map(function (p) { return pl0[p.id]; }).filter(function (a) { return a && a.activa && !a.mov && (a.donde === "silla" || a.donde === "pie" || a.donde === "fuera"); }); if (!v.length) return;
    var a = elige1(v), w = es.t - a.p.a, nv = niv(w), tx = frase(w, es, nv); if (globo(a, tx, nv)) S.queja(tx, nv, a.lar, a.i);
    if (fu > .5 && c.length > 9 && Math.random() < .35 && S.palmas(c.length)) for (var i = 0; i < 4; i++) { a = elige1(v); w = es.t - a.p.a; globo(a, frase(w, es, niv(w)), niv(w)); }
  }

  var LEY = '<span><i style="background:#D3DEEF"></i>Llegadas por hora</span><span><i style="background:#0B2E6F"></i>Esperando, pronóstico</span><span><i style="background:#E65404"></i>Esperando, este día</span>';

  /* ==================== BUSCADOR ==================== */
  var OPC = [], iO = 0, FT = "", MASO = 0;
  function tipos() { var c = {}; DATA.oficinas.forEach(function (o) { c[o.tipo] = (c[o.tipo] || 0) + 1; }); $("tipos").innerHTML = [""].concat(D.MODELOS).map(function (k) { return '<button data-t="' + k + '"' + (k === FT ? ' class="on"' : "") + (k ? ' title="' + MODELO[k] + '"' : "") + ">" + (k || "Todas") + " <small>" + mil(k ? c[k] || 0 : DATA.oficinas.length) + "</small></button>"; }).join(""); }
  $("tipos").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; FT = b.getAttribute("data-t"); tipos(); lista(); $("q").focus(); };
  function busca() { cierraHojas(); $("busca").hidden = false; $("q").value = ""; $("q").placeholder = "Oficina, municipio o departamento"; MASO = 0; tipos(); lista(); $("q").focus(); }
  function lista() { var t = D.n($("q").value).split(" ").filter(Boolean); 
    { var to = DATA.oficinas.filter(function (o) { var s = D.n(o.nombre + " " + o.muni + " " + o.depto); return (!FT || o.tipo === FT) && t.every(function (x) { return s.indexOf(x) >= 0 || x === o.tipo; }); }).sort(function (a, b) { return FT || t.length ? a.nombre.localeCompare(b.nombre) : (b.visDia || 0) - (a.visDia || 0); }); MASO = Math.max(0, to.length - 120);
      OPC = to.slice(0, 120).map(function (o) { return { n: titulo(o.nombre), l: titulo(o.muni) + ", " + titulo(o.depto) + (o.visDia ? " · " + mil(o.visDia) + " al día" : " · sin visitas registradas"), t: o.tipo, f: function () { elige(o); } }; }); }
    iO = 0; $("lista").innerHTML = OPC.length ? OPC.map(function (o, i) { return '<li role="option" data-i="' + i + '"' + (i ? "" : ' class="on"') + "><b>" + esc(o.n) + "</b><small>" + esc(o.l) + "</small><i>" + esc(o.t) + "</i></li>"; }).join("") : "<p>No hay ninguna con ese nombre.</p>"; if (MASO) $("lista").insertAdjacentHTML("beforeend", "<p>Hay " + mil(MASO) + " más: escriba el nombre o el municipio.</p>"); $("lista").scrollTop = 0; }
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
  var TABS = [["afi", "Afiliados"], ["ase", "Asesores"], ["sis", "Sistema y luz"], ["dia", "Demanda y horario"]], TAB = "afi";
  var QUE = [
      { g: "afi", id: "juntos", d: "Baja un bus frente a la oficina y todos entran casi al tiempo. Las dos casillas se suman y cualquiera puede ir en 0. Los prioritarios pasan primero que los demás. Sirve para ver qué hace una llegada masiva, por ejemplo una brigada o una vereda que viaja junta.", i: "gente", c: "Llega un bus con gente", t: "", n: [20, 0, 2000, AF], m: [4, 0, 2000, "prioritarios"], llega: "bus", co: "#0B2E6F", vale: function (v) { return v.n + v.m < 1 ? "Escriba al menos una persona, sea afiliado o prioritario." : ""; }, ev: function (m, v) { m.llegan(v.n + v.m, 0, v.m); return 1; } },
      { g: "afi", id: "dificil", d: "Llegan personas cuyo trámite toma mucho más de lo normal. Mientras los atienden, esos puestos quedan ocupados y la fila avanza con los demás.", i: "caso", c: "Llegan casos difíciles", t: "Llegan {n} casos difíciles de {m} minutos cada uno", n: [2, 1, 500, "casos"], m: [40, 1, 600, "min c/u"], llega: "pie", co: "#683065", ev: function (m, v) { m.llegan(v.n, v.m); return 1; } },
      { g: "afi", id: "cansan", d: "Cada persona aguanta un tiempo parecido al que usted escriba (entre 30 % menos y 30 % más). Si no la han llamado, se va sin atención y cuenta como no atendida a tiempo. Rige desde este momento: quienes ya pasaron ese límite se van yendo en los minutos siguientes.", i: "cansa", c: "Se cansan de esperar y se van", t: "Los afiliados se cansan y se van a los {m} minutos de espera", m: [45, 1, 1440, "min"], va: function (v) { return { paciencia: v.m }; } },
      { g: "afi", id: "prio", d: "De cada 100 afiliados, los que usted escriba son personas mayores, embarazadas, con bebé en brazos o con muletas. Se llaman primero, así que los demás esperan más.", i: "estrella", c: "Más atención prioritaria", t: "{n} de cada 100 afiliados tienen atención prioritaria", n: [20, 0, 100, "de cada 100"], va: function (v) { return { prio: v.n / 100 }; } },
      { g: "ase", id: "ausente", d: "Los asesores salen de su puesto por ese tiempo (cita médica, reunión, permiso) y luego vuelven. Quien está atendiendo termina antes de salir.", i: "fuera", c: "Se ausentan asesores", t: "Se ausentan {n} asesores durante {m} minutos", n: [1, 1, 500, AS], m: [60].concat(MIN), dura: 1, co: "#E65404", vale: function (v) { return v.n > P.c ? "Hoy " + (P.c === 1 ? "atiende 1 asesor" : "atienden " + P.c + " asesores") + ": escriba " + P.c + " o menos." : ""; }, ev: function (m, v) { return m.sale(v.m, v.n); }, no: "No queda ningún asesor en su puesto." },
      { g: "ase", id: "apoyo", d: "Entran asesores de otra oficina, ocupan un puesto y atienden durante ese tiempo. Se ven de color turquesa.", i: "mas", c: "Llega apoyo", t: "Llegan {n} asesores de apoyo durante {m} minutos", n: [1, 1, 40, AS], m: [120].concat(MIN), dura: 1, llega: "apoyo", co: "#00A6A5", ev: function (m, v) { m.refuerza(v.n, v.m); return 1; } },
      { g: "ase", id: "renuncia", d: "Los asesores terminan la atención que llevan, salen y no vuelven. Los puestos quedan marcados como «Vacante».", i: "cansa", c: "Renuncian sin reemplazo", t: "Renuncian {n} asesores y no hay reemplazo", n: [1, 1, 500, AS], va: function (v) { return P.c - v.n >= 1 ? { c: P.c - v.n } : null; }, no: "No quedaría nadie atendiendo. Para eso use «Se ausentan asesores»." },
      { g: "ase", id: "corta", d: "Las atenciones que empiecen desde ahora duran menos, por ejemplo por un trámite más sencillo o un formato que ya llega diligenciado.", i: "reloj", c: "Atienden más rápido", t: "Cada atención dura {m} minutos menos", m: [2, .1, 600, "min menos"], va: function (v) { return P.s - v.m >= 1 ? { s: P.s - v.m } : null; }, no: "La atención quedaría en menos de un minuto: escriba menos minutos." },
      { g: "sis", id: "falla", d: "Nadie llama turnos y lo que se estaba atendiendo queda en pausa hasta que el sistema vuelva. La gente sigue llegando.", i: "caida", c: "Se cae el sistema", t: "Se cae el sistema durante {m} minutos", m: [30].concat(MIN), dura: 1, co: "#AB1036", ev: function (m, v) { m.falla(v.m); return 1; } },
      { g: "sis", id: "lento", d: "Se sigue atendiendo, pero cada atención que empiece en ese lapso dura más.", i: "lento", c: "El sistema va lento", t: "El sistema va lento: atender toma {n} % más durante {m} minutos", n: [30, 1, 1000, "% más"], m: [60].concat(MIN), dura: 1, co: "#B36A00", ev: function (m, v) { m.lento(v.n, v.m); return 1; } },
      { g: "sis", id: "luz", d: "La sala queda a oscuras y sin sistema. La atención se detiene hasta que vuelva y la gente sigue llegando.", i: "luz", c: "Se va la luz", t: "Se va la luz durante {m} minutos", m: [20].concat(MIN), dura: 1, co: "#1c2431", ev: function (m, v) { m.falla(v.m); return 1; }, fx: function () { LUZ = true; } },
      { g: "dia", id: "crece", d: "Más afiliados en la zona traen más visitas, en la misma proporción. Con un número negativo, la población baja.", i: "sube", c: "Crece la población afiliada", t: "La población afiliada crece {n} %", n: [10, -99, 1000, "%"], va: function (v) { return pobla(1 + v.n / 100); } },
      { g: "dia", id: "ips", d: "Los afiliados nuevos se suman a la población de la oficina y las visitas suben en la misma proporción.", i: "sede", c: "Una IPS amplía servicios", t: "Una IPS amplía sus servicios y atrae {n} afiliados nuevos", n: [500, 1, 500000, AF], va: function (v) { return P.afi > 0 ? pobla((P.afi + v.n) / P.afi) : null; }, no: "Esta oficina no tiene población registrada." },
      { g: "dia", id: "cierra", d: "La gente que iba a la otra oficina empieza a llegar a esta, con el mismo ritmo por hora de siempre.", i: "sede", c: "Cierra una oficina cercana", t: "Cierra una oficina cercana y llegan {n} afiliados más al día", n: [50, 1, 5000, "más al día"], va: function (v) { return { dia: P.dia + v.n }; } },
      { g: "dia", id: "digital", d: "Esa parte de las visitas ya no llega a la oficina porque se resuelve por la página, la aplicación o el chat.", i: "movil", c: "Más canales digitales", t: "{n} % de las visitas se resuelve por canales digitales", n: [15, 0, 100, "%"], va: function (v) { return { dia: Math.max(1, Math.round(P.dia * (1 - v.n / 100) * 10) / 10) }; } },
      { g: "dia", id: "antes", d: "La jornada se alarga y las mismas personas se reparten en más horas. Como cambia la hora de abrir, el día vuelve a empezar.", i: "reloj", c: "Abre más temprano", t: "La oficina abre {m} minutos antes", m: [60, 1, 480, "min antes"], vuelve: 1, va: function (v) { return P.jornada + v.m / 60 <= 18 && P.apertura - v.m >= 0 ? { estira: (P.estira || 0) + v.m, apertura: P.apertura - v.m, jornada: P.jornada + v.m / 60, pausaIni: P.pausaIni != null ? P.pausaIni + v.m : null } : null; }, no: "La jornada quedaría de más de 18 horas o empezaría el día anterior: escriba menos minutos." },
      { g: "dia", id: "despues", d: "La jornada se acorta y la gente que faltaba por venir llega en menos horas. Quien ya tiene turno se atiende después del cierre.", i: "reloj", c: "Cierra más temprano", t: "La oficina cierra {m} minutos antes", m: [60, 1, 900, "min antes"], va: function (v) { return P.jornada - v.m / 60 >= 1 ? { jornada: P.jornada - v.m / 60 } : null; }, no: "La jornada quedaría en menos de una hora: escriba menos minutos." }];
  function pobla(k) { return { afi: Math.round(P.afi * k), dia: Math.max(1, Math.round(P.dia * k * 10) / 10) }; }
  var QV = {};      /* lo que la persona escribió en cada casilla */
  function montaQue() {
    $("que").innerHTML = '<div class="cab"><h2>¿Y si…?</h2><button class="cer" aria-label="Cerrar">×</button></div><div class="tabs" role="tablist">' + TABS.map(function (t) { return '<button role="tab" data-t="' + t[0] + '" aria-selected="' + (TAB === t[0]) + '">' + t[1] + "</button>"; }).join("") + '</div><div class="li">' + QUE.map(function (q, i) {
      if (q.g !== TAB) return ""; var pu = ACT[q.id], cel = function (c) { var d = q[c], v = QV[q.id + c]; return d ? '<label><input type="number" inputmode="decimal" step="any" data-c="' + c + '" value="' + (pu ? pu.v[c] : v != null ? v : d[0]) + '"><span>' + d[3] + "</span></label>" : ""; };
      return '<div class="q" data-i="' + i + '" data-tip="q:' + q.id + '"><i class="ic">' + ico(q.i) + '</i><div class="ti"><b>' + q.c + "</b><small>" + (pu ? "Puesto" : q.ev ? (q.dura ? "Por un rato" : "En este momento") : q.vuelve ? "Vuelve a la apertura" : "De ahora en adelante") + '<em class="eq"></em></small></div><div class="ca">' + cel("n") + cel("m") + '</div><button class="bt' + (pu ? " no" : "") + '">' + (pu ? "Quitar" : "Probar") + '</button><p class="av" role="alert"></p></div>';
    }).join("") + "</div>"; equiv();
  }
  /* los minutos largos también se leen en horas o días */
  function equiv() { Array.prototype.forEach.call($("que").querySelectorAll(".q"), function (d) { var x = d.querySelector('[data-c="m"]'), v = x && +x.value; if (!QUE[+d.dataset.i].m) return; d.querySelector(".eq").textContent = v >= 90 && /^min/.test(QUE[+d.dataset.i].m[3]) ? " · " + tiempo(v) : ""; }); }
  function cierraQue() { $("que").hidden = true; $("b-que").classList.remove("on"); }
  $("b-que").onclick = function () { if (!SEL) return; if ($("que").hidden) { cierraHojas(); $("mensaje").classList.remove("on"); montaQue(); $("que").hidden = false; this.classList.add("on"); } else cierraQue(); };
  /* ---------- tarjetas de lo que está pasando ---------- */
  var hE = "";
  function pintaEvs() {
    var t = MO ? MO.estado().t : 0, h = EVS.filter(function (e) { return t < e.b; }).map(function (e) { var r = e.b - t, vi = t < e.a; return '<div class="ev" data-tip="q:' + e.id + '" style="--c:' + e.co + '"><i class="ic">' + ico(e.i) + "</i><div><b>" + esc(e.c) + "</b><small>" + (vi ? e.vi : e.du ? "termina en " + tiempo(Math.max(1, r)) : e.ya) + '</small><u style="width:' + Math.round(100 * (vi ? 1 : lim(r / (e.b - e.a), 0, 1))) + '%"></u></div>' + (e.du && !vi ? '<button data-e="' + e.n + '" aria-label="Terminar ya">×</button>' : "") + "</div>"; }).join("") +
      Object.keys(ACT).map(function (id) { return '<div class="ev fijo" data-tip="q:' + id + '"><i class="ic">' + ico(ACT[id].q.i) + "</i><div><b>" + esc(ACT[id].q.c) + "</b><small>" + ACT[id].x + '</small></div><button data-q="' + id + '" aria-label="Quitar este supuesto">×</button></div>'; }).join("");
    if (h !== hE) { hE = h; $("evs").innerHTML = h; }
  }
  $("evs").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; $("tip").classList.remove("on"); tipDe = null; if (b.hasAttribute("data-e")) acabaEv(+b.getAttribute("data-e")); else quitaSup(b.getAttribute("data-q")); };
  function limpiaSup() { if (MO) EVS.forEach(function (e) { if (e.du && e.b > MO.estado().t) MO.acaba(e.id === "luz" ? "falla" : e.id, e.b - MO.estado().t, e.b); }); ACT = {}; P0 = null; REN = 0; EVS = []; PEND = []; APM = 0; LUZ = false; if (MO && $("evs")) $("evs").innerHTML = hE = ""; }
  /* las variables con los supuestos que siguen puestos, en el orden en que se pusieron */
  function conSup() { var g = P, r = Object.assign({}, P0); Object.keys(ACT).forEach(function (id) { P = r; var p = ACT[id].q.va(ACT[id].v); if (p) r = Object.assign({}, r, p); }); P = g; return r; }
  function pasa(m, a, r) { Object.keys(r).forEach(function (k) { if (k !== "tandems" && k !== "afi" && a[k] !== r[k]) m.set(k, r[k]); }); }
  /* aplica las variables nuevas al día en curso, sin reiniciar. Solo vuelve a la apertura si cambia la hora de abrir */
  function aplica(r) {
    var a = P, an = corre; P = r; REN = ACT.renuncia ? ACT.renuncia.v.n : 0; if (a.apertura !== r.apertura) { reinicia(); pintaVars(); pronostica(); if (an) anda(); return; }
    pasa(MO, a, r); var q = E.plano(); if (!q || q.puestos.length < puestos()) reconstruye(); else if (MO.estado().t === 0 && !EVS.length) E.coloca(MO.estado()); pintaVars(); pronostica(); pintaInd(true); boton();
  }
  function quitaSup(id) { var a = ACT[id]; if (!a) return; delete ACT[id]; var r = conSup(), n = Object.keys(ACT).length, vu = r.apertura !== P.apertura; if (!n) P0 = null; aplica(r); if (!$("que").hidden) montaQue(); mensaje("Quitó «" + a.q.c + "»" + (vu ? ". Como cambia la hora de abrir, el día vuelve a la apertura" : ". El día sigue donde iba") + (n ? n === 1 ? "; el otro supuesto se conserva." : "; los otros " + n + " se conservan." : ".")); }
  /* termina ya algo que estaba pasando por un rato */
  function acabaEv(n) { var e = EVS.filter(function (x) { return x.n === n; })[0]; if (!e) return; var t = MO.estado().t; MO.acaba(e.id === "luz" ? "falla" : e.id, e.b - t, e.b); e.b = t; if (e.id === "luz" && !EVS.some(function (x) { return x.id === "luz" && x.b > t; })) LUZ = false; pintaInd(true); mensaje("Terminó antes: «" + e.c + "». Lo demás sigue igual."); }
  function finDe(m) { m.avanzar(m.estado().cierre - m.estado().t + 4000); return m.kpi(); }
  function nuevoMotor(p) { return M.Oficina(p, SEMI); }
  function cambioTxt(a, b, x, y) { var u = tiempo(a), w = tiempo(b), o = x != null && pct(x) !== pct(y) ? ", y los atendidos a tiempo, de " + pct(x) + " a " + pct(y) : ""; return u === w ? " casi no cambia: " + u + o : " pasa de " + u + " a " + w + o; }
  function dice(q, v) { if (q.id === "juntos") return (v.n + v.m === 1 ? "Llega " : "Llegan ") + [v.n ? pl(v.n, "afiliado", "afiliados") : "", v.m ? pl(v.m, "prioritario", "prioritarios") : ""].filter(Boolean).join(" y ") + (v.n + v.m > 1 ? " juntos" : ""); var t = q.t.replace(/\{([nm])\}/g, function (x, c) { return mil(v[c], 1); }); if (v.n === 1) t = t.replace(/^Llegan 1 /, "Llega 1 ").replace("Se ausentan", "Se ausenta").replace("Renuncian", "Renuncia").replace("Se suman", "Se suma").replace("1 asesores", "1 asesor").replace("1 casos difíciles", "1 caso difícil").replace(" cada uno", "").replace("1 afiliados", "1 afiliado").replace("afiliado juntos", "afiliado"); return t; }
  $("que").addEventListener("input", function (e) { var d = e.target.closest(".q"); if (!d) return; var q = QUE[+d.dataset.i], b = d.querySelector(".bt"); if (e.target.value !== "") QV[q.id + e.target.dataset.c] = +e.target.value; avisa(d, ""); if (ACT[q.id]) { b.textContent = "Cambiar"; b.classList.remove("no"); } equiv(); });
  /* el aviso sale en la misma fila, junto a la casilla */
  function avisa(d, t, x) { d.querySelector(".av").textContent = t; d.classList.toggle("mal", !!t); if (t && x) x.focus(); }
  $("que").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); e.target.closest(".q").querySelector(".bt").click(); } });
  $("que").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || !SEL) return; if (b.classList.contains("cer")) return cierraQue(); if (b.hasAttribute("data-t")) { TAB = b.getAttribute("data-t"); return montaQue(); } var d = b.closest(".q"), q = QUE[+d.dataset.i], v = {}, mal = false;
    if (b.classList.contains("no")) return quitaSup(q.id);
    Array.prototype.forEach.call(d.querySelectorAll("input"), function (x) { if (mal) return; var l = q[x.dataset.c], n = parseFloat(x.value); if (!isFinite(n)) { mal = true; return avisa(d, "Escriba un número.", x); } if (n < l[1] || n > l[2]) { mal = true; return avisa(d, n < l[1] ? "El mínimo es " + mil(l[1], 2) + "." : "El máximo es " + mil(l[2]) + ".", x); } if (x.dataset.c === "n" && !/%|100/.test(l[3])) n = Math.round(n); v[x.dataset.c] = n; }); if (mal) return;
    var cu = q.vale && q.vale(v); if (cu) return avisa(d, cu); var tx = dice(q, v), es = MO.estado(), pau = corre ? "" : " Pulse «" + (es.t > 0 ? "Continuar" : "Abrir") + "» para verlo.";
    if (es.cerrado && !q.vuelve) return avisa(d, "La oficina ya cerró: vuelva a la apertura para probarlo.");
    if (q.ev) {
      var es0 = es.t, le = q.llega ? lim(E.camina(), 1, 5) : 0, f = MO.foto(), an = nuevoMotor(P).revela(f), de = nuevoMotor(P).revela(f); if (le) { an.avanzar(le); de.avanzar(le); } if (!q.ev(de, v)) return avisa(d, q.no); var A = finDe(an), Z = finDe(de), tot = q.id === "juntos" ? v.n + v.m : v.n;
      cierraQue();
      if (le) { if (q.llega === "apoyo") { APM = Math.max(APM, v.n); if (E.plano().puestos.length < puestos()) reconstruye(); var ks = []; for (var k = 0; k < v.n; k++) ks.push(P.c + k); E.apoyo(ks, le); } else E.grupo(tot, le, q.llega === "bus", q.id === "juntos" ? v.m : Math.round(v.n * (P.prio || 0))); PEND.push({ t: es0 + le, f: function () { q.ev(MO, v); } }); } else { q.ev(MO, v); if (q.fx) q.fx(v); }
      EVS.push({ n: ++NEV, id: q.id, i: q.i, co: q.co, t: tx, a: es0 + le, b: q.id === "falla" || q.id === "luz" ? es0 + MO.estado().falla : es0 + le + (q.dura ? v.m : 12), du: q.dura, vi: q.llega === "bus" ? "vienen llegando" : "en camino", ya: "ya llegaron", c: q.c }); if (corre) S.suceso(q.id); pintaInd(true);
      mensaje(tx + ". Hoy la espera promedio" + cambioTxt(A.esperaProm, Z.esperaProm, A.ok, Z.ok) + "." + pau, null, null, 11000);
    } else {
      var g0 = P, act0 = Object.assign({}, ACT), p00 = P0; if (!P0) P0 = Object.assign({}, P); delete ACT[q.id]; P = conSup(); var p = q.va(v); P = g0; if (!p) { ACT = act0; P0 = p00; return avisa(d, q.no || "Con ese valor no se puede."); }
      ACT[q.id] = { q: q, v: v, x: ["n", "m"].filter(function (z) { return q[z]; }).map(function (z) { return mil(v[z], 1) + " " + (v[z] === 1 && q[z][3] === AS ? "asesor" : q[z][3]); }).join(", ") }; var r = conSup(), vu = r.apertura !== P.apertura, ff = MO.foto(), x0 = finDe(vu ? nuevoMotor(P) : nuevoMotor(P).revela(ff)), mo = vu ? nuevoMotor(r) : nuevoMotor(P).revela(ff); if (!vu) pasa(mo, P, r); var x1 = finDe(mo);
      cierraQue(); aplica(r); if (corre) S.suceso(q.id);
      mensaje(tx + (vu ? ". El día vuelve a la apertura" : es.t > 0 ? ", de ahora en adelante" : "") + ". Hoy la espera promedio" + cambioTxt(x0.esperaProm, x1.esperaProm, x0.ok, x1.ok) + (x1.idos ? ". Se " + (x1.idos === 1 ? "va 1" : "van " + mil(x1.idos)) + " sin atención" : "") + "." + pau, "Ver un día típico", pintaRes, 11000);
    }
  });
  var NEV = 0;
  $("b-son").onclick = function () { var v = !S.si(); S.poner(v); this.classList.toggle("on", v); this.setAttribute("aria-pressed", v); this.querySelector(".si").toggleAttribute("hidden", !v); this.querySelector(".no").toggleAttribute("hidden", v); if (v) S.toque(76); };
  $("b-full").onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); };
  $("b-men").onclick = function () { $("menu").hidden = !$("menu").hidden; menuCal(); }; function panel(v) { $("var").classList.toggle("cerrado", !v); $("b-abre").hidden = v; margenes(); } $("b-cierra").onclick = function () { panel(false); }; $("b-abre").onclick = function () { panel(true); };
  document.addEventListener("keydown", function (e) { if (/INPUT/.test(e.target.tagName) && e.target.type !== "range") { if (e.key === "Escape") $("busca").hidden = true; return; } if (e.key === "Escape") { cierraHojas(); cierraQue(); cierraPers(); $("busca").hidden = true; } else if (e.key === " " && !/BUTTON/.test(e.target.tagName)) { e.preventDefault(); corre ? para() : anda(); } });

  /* ==================== DATOS ==================== */
  function lista0(T, meta) {
    try { DATA = D.desdeTablas(T, meta); } catch (e) { return error(e.message); } CAL = {}; SEL = null; document.body.classList.remove("sin-datos"); $("entrada").classList.add("va"); $("m-arch").textContent = meta.nombre + " · " + meta.fecha; margenes();
    var h = location.hash.match(/#oficina=(.+)/), id = h && decodeURIComponent(h[1]); try { id = id || localStorage.getItem("sim-ultima"); } catch (e) {} var o = DATA.oficinas.filter(function (x) { return x.id === id; })[0]; elige(o || DATA.oficinas.slice().sort(function (a, b) { return (b.visDia || 0) - (a.visDia || 0); })[0]); if (!o) busca();
  }
  function error(t) { if (DATA) mensaje(t); else $("e-err").textContent = t; }
  async function carga(f) { $("e-err").textContent = ""; if (DATA) mensaje("Leyendo el archivo…"); else $("e-enl").textContent = "Leyendo el archivo…"; try { await f(); if (DATA) $("mensaje").classList.remove("on"); } catch (e) { var m = (e && e.message) || ""; if (!(e && (e.name === "AbortError" || /abort|cancelado/i.test(m)))) error(m === "permiso-denegado" ? "Hay que permitir la lectura del archivo para poder abrirlo." : m); else if (DATA) $("mensaje").classList.remove("on"); } $("e-enl").textContent = "Enlazar archivo de datos"; }
  $("e-enl").onclick = function () { carga(function () { return window.DatosDEP.cargarCompleto(); }); }; $("e-act").onclick = function () { carga(function () { return window.DatosDEP.actualizar(); }); };
  $("menu").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; $("menu").hidden = true; var x = b.getAttribute("data-x"); if (x === "act") $("e-act").onclick(); else if (x === "cam") $("e-enl").onclick(); else window.DatosDEP.desconectar().then(function () { location.hash = ""; location.reload(); }); };

  /* ==================== ARRANQUE ==================== */
  function margenes() { var a = innerWidth, m = a <= 820; E.margenes(!DATA ? { l: a > 900 ? a * .34 : 0, r: 0, t: 0, b: 0 } : m ? { l: 0, r: 0, t: 120, b: 190 } : { l: 284, r: $("var").classList.contains("cerrado") ? 10 : 284, t: 58, b: 172 }); }
  try { E = window.ESCENA.crear($("lienzo")); } catch (e) { $("e-p").textContent = "Este navegador no puede mostrar la oficina. Pruebe con Chrome o Edge actualizado."; $("e-enl").hidden = true; return; }
  /* calidad: automática según el equipo, o la que elija la persona */
  var NOMN = ["Plano", "Liviana", "Media", "Alta"], CALI = "auto"; try { CALI = localStorage.getItem("sim-calidad") || "auto"; } catch (e) {}
  function calidad(v) { CALI = v; try { localStorage.setItem("sim-calidad", v); } catch (e) {} E.nivel(v === "auto" ? E.supone() : +v, v === "auto"); if (SEL && MO) E.coloca(MO.estado()); menuCal(); }
  function menuCal() { $("cal").innerHTML = "<b>Calidad de la imagen</b>" + [["auto", "Automática"], ["3", "Alta"], ["2", "Media"], ["1", "Liviana"], ["0", "Plano"]].map(function (x) { return '<button data-n="' + x[0] + '"' + (CALI === x[0] ? ' class="on"' : "") + (+x[0] > 0 && !E.supone() && !E.ren ? " disabled" : "") + ">" + x[1] + (x[0] === "auto" && CALI === "auto" ? " <small>" + NOMN[E.enNivel()].toLowerCase() + "</small>" : "") + "</button>"; }).join("") + "<small>El resultado es el mismo en todas; solo cambia el dibujo.</small>"; }
  $("cal").onclick = function (e) { var b = e.target.closest("button"); if (b) { calidad(b.getAttribute("data-n")); e.stopPropagation(); } };
  E.nivel(CALI === "auto" ? E.supone() : +CALI, CALI === "auto");
  E.oye(function (t, e) { if (t === "llama") { var q0 = E.plano(); if (corre) S.llama(q0 ? lim(e.x / (q0.W / 2), -1, 1) * .8 : 0, e.k + 1, P.c > 1, vel(), e.p.prio, q0 && !q0.atril); return; } if (t === "nivel") { menuCal(); if (SEL && MO) E.coloca(MO.estado()); return; } if (!SEL) return; if (t === "abre") return S.suceso("abre"); if (t === "ido") { S.suceso("ido"); globo(e, elige1(["No espero más, me voy", "Vuelvo otro día", "Mejor pongo la queja"]), 2); return; } if (t === "deja") { marcaVista("sala"); if (ROL) { ROL.marcada = false; ROL = null; $("pers").hidden = true; } return; } var a = E.persona(e); if (a && a.rol !== "afiliado") a = null; if (t === "pasa") { $("lienzo").classList.toggle("apunta", !!a); return; } if (t === "toca") { if (a && a.p) abrePers(a); else if (ROL && !E.CAM.a) cierraPers(); } });
  if (innerWidth <= 820) { $("var").classList.add("cerrado"); $("b-abre").hidden = false; }
  $("ley").innerHTML = LEY; E.oficina({ puestos: 4, tandems: 8, anfitrion: true, vacio: true, clave: "" }); E.luz(9.5, true); margenes(); E.vista("sala", true); velTxt(); boton();
  addEventListener("resize", function () { E.medir(); margenes(); curva(); }); if (document.fonts) document.fonts.ready.then(function () { curva(); });
  var APO = 0, ant = 0, VAC = { t: 0, cola: [], srv: [], cierre: 1, falla: 0, lento: 0, pausa: false, P: { c: 4, dia: 0 } }, PAU = false, CER = false;
  function bucle(ts) {
    requestAnimationFrame(bucle); var dt = ant ? Math.min(.06, (ts - ant) / 1000) : 0; ant = ts; if (document.hidden) return;
    if (!SEL) { E.CAM.Y += dt * .05; E.sync(VAC, [], dt, 0, 15); return E.cuadro(dt, true); }
    var es = MO.estado(), ev = corre ? avanza(dt * vel()) : [], sal = false; es = MO.estado();
    {
      sal = !corre && MO.terminado() && E.enCamino(); E.sync(es, ev, dt, corre ? vel() : 0, P.promesa, MO.previstas, sal); reclamos(es); mueveGlobos(); E.luz((P.apertura + es.t) / 60); if (corre) { if (es.pausa !== PAU) S.suceso(es.pausa ? "cierra" : "abre"); if (es.cerrado && !CER) S.suceso("cierra"); } PAU = es.pausa; CER = es.cerrado;
      if (corre && MO.terminado() && !avisado) { avisado = true; para(); S.fin(); var K = MO.kpi(); pintaInd(true); mensaje("Jornada terminada: " + mil(K.atendidos) + " atendidos, " + tiempo(K.esperaProm) + " de espera promedio.", "Ver resultado", pintaRes); }
    }
    if (corre || ROL) pintaInd(false); pintaEvs(); E.cuadro(dt, corre || sal || !!ROL || GLO.length > 0);
  }
  requestAnimationFrame(bucle);
  window.SIM = { E: E, estado: function () { return { P: P, B: B, SEL: SEL, MO: MO, DATA: DATA, corre: corre }; }, elige: function (n) { var o = DATA.oficinas.filter(function (x) { return x.nombre === n; })[0]; if (o) elige(o); return !!o; }, ir: ir };
  window.DatosDEP.iniciar({ clave: "simulador", hojas: D.HOJAS, alCargar: lista0, alPedirHojas: function () { error("El archivo no tiene las hojas del simulador. Enlace el archivo de datos centralizado."); } }).then(function (r) { if (r && r.estado === "enlazado") { $("e-act").hidden = false; $("e-p").textContent = "El archivo de datos ya está enlazado. Actualícelo para abrir la oficina."; if (r.error) $("e-err").textContent = r.error; } });
})();
