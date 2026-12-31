/* ============================================================
   MODELOS DE ATENCIÓN · interfaz
   Dirección de Experiencia Presencial · Nueva EPS

   Los textos salen de contenido-modelos.js: aquí no se escriben.
   Enlaces directos: modelos.html#oaa  #paf  #paa  #pod  #ait  #abt
   ============================================================ */
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); }, C = window.CONTENIDO, O = window.ORDEN, EN = window.ENFOQUE_DIFERENCIAL, K = null, TAB = "que", ET = -1, AUTO = 0, T3 = null, D3 = false;
  var COL = { oaa: ["#0B2E6F", "#E65404"], paf: ["#00807F", "#E65404"], paa: ["#1D5FC2", "#E65404"], pod: ["#683065", "#E65404"], ait: ["#AB1036", "#E65404"], abt: ["#B34203", "#0B2E6F"] };
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;"); } function corto(n) { var m = /\(([^)]+)\)\s*$/.exec(n); return m ? m[1] : n; } function largo(n) { return n.replace(/\s*\([^)]+\)\s*$/, ""); } function pal(k) { return { p: COL[k][0], a: COL[k][1] }; }
  $("volver").href = window.VOLVER;
  var IC = { plano: '<path d="M4 4h16v16H4zM4 9h16M9 20V9"/>', pin: '<path d="M20 10c0 6-8 11-8 11s-8-5-8-11a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>', ciclo: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>', escudo: '<path d="M12 3 20 6.5v5c0 5-3.5 8-8 9.5-4.5-1.5-8-4.5-8-9.5v-5Z"/><path d="m9 12 2 2 4-4"/>', edificio: '<path d="M4 9l8-5 8 5v11H4zM9 20v-6h6v6"/>', pantalla: '<path d="M3 5h18v11H3zM9 20h6M12 16v4"/>', personas: '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.2"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.3"/>', chip: '<path d="M6 6h12v12H6zM10 10h4v4h-4zM9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>' };
  function ico(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[k] || IC.plano) + "</svg>"; }

  /* ==================== SONIDO: solo el paso de una etapa a otra ==================== */
  var AC = null, SON = false; function nota(n, t, v) { var o = AC.createOscillator(), g = AC.createGain(), a = AC.currentTime + t; o.frequency.value = 440 * Math.pow(2, (n - 69) / 12); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v || .09, a + .01); g.gain.exponentialRampToValueAtTime(.0001, a + .8); o.connect(g); g.connect(AC.destination); o.start(a); o.stop(a + .85); }
  function suena(l) { if (SON) l.forEach(function (n, i) { nota(n, i * .09); }); }
  $("b-son").onclick = function () { SON = !SON; if (SON && !AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC) AC.resume(); this.classList.toggle("on", SON); this.setAttribute("aria-pressed", SON); this.querySelector(".si").toggleAttribute("hidden", !SON); this.querySelector(".no").toggleAttribute("hidden", SON); suena([72, 76]); };
  $("b-full").onclick = function () { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); };

  /* ==================== NAVEGACIÓN ==================== */
  $("riel").innerHTML = O.map(function (k) { return '<button data-k="' + k + '" style="--c:' + COL[k][0] + '"><b>' + esc(corto(C[k].nombre).replace(" y ", " / ")) + "</b><span>" + esc(largo(C[k].nombre)) + "</span></button>"; }).join("");
  $("riel").onclick = function (e) { var b = e.target.closest("button"); if (b) location.hash = b.dataset.k; };
  $("b-todo").onclick = function () { location.hash = ""; inicio(); };
  $("let").innerHTML = O.map(function (k) { return '<button class="le" data-k="' + k + '" style="--c:' + COL[k][0] + '"><b>' + esc(corto(C[k].nombre).split(" y ")[0]) + "</b><small>" + esc(C[k].ficha[1]) + "</small></button>"; }).join(""); var LE = Array.prototype.slice.call($("let").children); $("let").onclick = function (e) { var b = e.target.closest("button"); if (b) location.hash = b.dataset.k; };
  function deHash() { var h = location.hash.slice(1); return C[h] ? h : null; }
  addEventListener("hashchange", function () { var k = deHash(); k ? abre(k) : inicio(); });
  addEventListener("keydown", function (e) { if (e.key === "Escape") return cierra(); if (/INPUT/.test(e.target.tagName) || document.querySelector(".hoja.on")) return; if (e.key === "ArrowRight" || e.key === "ArrowLeft") { var i = K ? O.indexOf(K) : -1, n = i + (e.key === "ArrowRight" ? 1 : -1); if (n >= O.length) n = 0; if (n < 0) n = O.length - 1; location.hash = O[n]; } });

  function inicio() { K = null; para(); document.body.className = "ini"; document.title = "Experiencia presencial – Modelos de atención"; marca(); margen(); if (T3) { T3.quieto("", pal("oaa")); T3.todo(); } }
  function marca() { Array.prototype.forEach.call($("riel").children, function (b) { b.classList.toggle("on", b.dataset.k === K); if (b.dataset.k === K) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }); }
  function abre(k) {
    if (K === k) return; K = k; para(); ET = -1; TAB = "que"; document.body.className = "mod"; var d = C[k], r = document.documentElement.style; r.setProperty("--p", COL[k][0]); r.setProperty("--a", COL[k][1]); document.title = corto(d.nombre) + " · Modelos de atención · Experiencia presencial"; marca(); $("riel").querySelector(".on").scrollIntoView({ block: "nearest", inline: "center" });
    $("m-s").textContent = corto(d.nombre); $("m-n").textContent = largo(d.nombre); $("m-r").textContent = d.resumen; $("m-f").innerHTML = d.ficha.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join(""); $("foto").style.backgroundImage = 'url("hero-' + k + '.svg")';
    pinta(); margen(); if (T3) { T3.quieto(k, pal(k)); T3.modelo(k); } suena([67, 72, 76]);
  }

  /* ==================== PANEL ==================== */
  $("tabs").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; para(); TAB = b.dataset.t; pinta(); if (T3) { T3.quieto(K, pal(K)); if (TAB !== "como") T3.modelo(K); } if (TAB === "como") etapa(0); };
  function pinta() {
    var d = C[K], h = ""; Array.prototype.forEach.call($("tabs").children, function (b) { b.setAttribute("aria-selected", b.dataset.t === TAB); }); $("pie").hidden = TAB !== "como";
    if (TAB === "que") h = '<p class="ent">' + esc(d.entrada) + "</p>" + d.frentes.map(function (f, i) { return '<details class="fr" name="fr"' + (i ? "" : " open") + '><summary><i class="ic">' + ico(f.icono) + "</i>" + esc(f.t) + "</summary><p>" + esc(f.d) + "</p></details>"; }).join("");
    if (TAB === "como") h = '<p class="ent">' + esc(d.detalleIntro) + '</p><ol class="et">' + d.items.map(function (x, i) { return '<li><button data-e="' + i + '"><b>' + esc(x.t) + "</b><span>" + esc(x.d) + "</span></button></li>"; }).join("") + "</ol>";
    if (TAB === "car") h = '<p class="ent">' + esc(d.pasosIntro) + (T3 ? " Elija una para verla en el sitio." : "") + '</p><div class="ca">' + d.pasos.map(function (x, i) { return '<button data-c="' + i + '"><b>' + esc(x.t) + "</b><span>" + esc(x.d) + "</span></button>"; }).join("") + "</div>";
    if (TAB === "enf") h = '<p class="ent">' + esc(EN.intro) + "</p>" + EN.puntos.map(function (f) { return '<details class="fr" name="en"><summary><i class="ic">' + ico(f.icono) + "</i>" + esc(f.t) + "</summary><p>" + esc(f.d) + "</p></details>"; }).join("") + '<h3>Principios</h3><p class="pr">' + EN.principios.map(esc).join(", ") + '.</p><p class="ci">' + esc(EN.cierre) + '</p><p class="fu">' + esc(EN.fuente) + "</p>";
    $("cuerpo").innerHTML = h; $("cuerpo").scrollTop = 0;
  }
  $("cuerpo").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; if (b.dataset.e) { para(); etapa(+b.dataset.e); } if (b.dataset.c) carac(+b.dataset.c, b); };
  /* cada característica se señala donde se ve */
  var DON = [[/espera/i, "sala"], [/accesib|inclusiv/i, "rampa"], [/archivo|documental/i, "archivo"], [/confort/i, "aire"], [/tecnol|digital|m[oó]vil|internet|whatsapp|call|seguimiento/i, "pantalla"], [/desplazamiento|visitas/i, "vehiculo"], [/puesto|dotaci|gesti|atenci[oó]n (presencial|continua)|primer contacto|solicitudes|resoluci|integral|acompa/i, "puestos"], [/jornada|operaci[oó]n permanente|permanente/i, "puerta"]];
  function carac(i, b) { var x = C[K].pasos[i], q = DON.filter(function (d) { return d[0].test(x.t); })[0], n = q ? q[1] : "mapa"; Array.prototype.forEach.call($("cuerpo").querySelectorAll(".ca .on"), function (o) { o.classList.remove("on"); }); b.classList.add("on"); suena([76]); if (!T3) return; if (n === "vehiculo" && K !== "ait") n = "mapa"; var p = T3.senala(K, n, pal(K)); if (n === "mapa") T3.modelo(K); else T3.acerca(K, p, 9); }

  /* ==================== RECORRIDO ==================== */
  function etapa(i) {
    var d = C[K]; ET = i; Array.prototype.forEach.call($("cuerpo").querySelectorAll(".et li"), function (l, j) { l.className = j === i ? "on" : j < i ? "ya" : ""; }); var on = $("cuerpo").querySelector(".et .on"); if (on) on.scrollIntoView({ block: "nearest", behavior: "smooth" });
    $("e-n").textContent = i + 1 + " de " + d.items.length; $("b-ant").disabled = i === 0; $("b-sig").disabled = i === d.items.length - 1; suena([64 + i * 3, 71 + i * 3]); if (T3) { T3.etapa(K, i, pal(K)); T3.mirarEtapa(K, i); }
  }
  function para() { clearTimeout(AUTO); AUTO = 0; $("b-play").innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>Recorrerlo'; }
  function sigue() { AUTO = setTimeout(function () { if (ET < C[K].items.length - 1) { etapa(ET + 1); sigue(); } else para(); }, 7200); }
  $("b-play").onclick = function () { if (AUTO) return para(); if (ET >= C[K].items.length - 1) etapa(0); this.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>Pausar'; sigue(); };
  $("b-ant").onclick = function () { para(); etapa(Math.max(0, ET - 1)); }; $("b-sig").onclick = function () { para(); etapa(Math.min(C[K].items.length - 1, ET + 1)); };

  /* ==================== COMPARAR Y ELEGIR ==================== */
  function hoja(id) { cierra(); $(id).classList.add("on"); $("velo").classList.add("on"); $(id).querySelector(".cer").focus(); } function cierra() { ["h-com", "h-ele"].forEach(function (i) { $(i).classList.remove("on"); }); $("velo").classList.remove("on"); } $("velo").onclick = cierra;
  document.addEventListener("click", function (e) { if (e.target.closest(".cer")) cierra(); var v = e.target.closest("[data-ir]"); if (v) { cierra(); location.hash = v.dataset.ir; } });
  $("b-com").onclick = function () {
    var f = function (t, g) { return "<tr><th>" + t + "</th>" + O.map(function (k) { return "<td>" + g(C[k], k) + "</td>"; }).join("") + "</tr>"; };
    $("h-com").innerHTML = '<button class="cer" aria-label="Cerrar">×</button><h2>Los seis modelos, lado a lado</h2><div class="tw"><table><thead><tr><td></td>' + O.map(function (k) { return '<th style="--c:' + COL[k][0] + '"><button data-ir="' + k + '">' + esc(corto(C[k].nombre)) + "</button></th>"; }).join("") + "</tr></thead><tbody>" + f("Nombre", function (d) { return esc(largo(d.nombre)); }) + f("Tipo", function (d) { return esc(d.ficha[0]); }) + f("Dónde", function (d) { return esc(d.ficha[1]); }) + f("Lo distingue", function (d) { return esc(d.ficha[2]); }) + f("En una frase", function (d) { return esc(d.resumen); }) + f("Qué hace", function (d) { return "<ul>" + d.frentes.map(function (x) { return "<li>" + esc(x.t) + "</li>"; }).join("") + "</ul>"; }) + "</tbody></table></div>"; hoja("h-com");
  };
  /* preguntas tomadas de la ficha de cada modelo */
  var PRE = {
    a: { t: "¿Cuántos afiliados tiene el municipio?", r: [["Más de 10.000", "oaa"], ["De 5.000 a 10.000", "paf"], ["Menos de 5.000", "b"]] },
    b: { t: "¿Hay un tercero que facilite un espacio?", s: "Por ejemplo un prestador de salud, la alcaldía o la secretaría de salud.", r: [["Sí", "pod"], ["No", "c"]] },
    c: { t: "¿Los afiliados son pocos y viven dispersos?", s: "Baja concentración de población o difícil acceso.", r: [["Sí", "abt"], ["No", "d"]] },
    d: { t: "¿Habrá un punto físico en el municipio?", r: [["Sí", "paa"], ["No, solo visitas periódicas", "ait"]] }
  }, CAM = [];
  function pre(q) { var x = PRE[q]; $("h-ele").innerHTML = '<button class="cer" aria-label="Cerrar">×</button><h2>¿Qué modelo corresponde?</h2><p class="sub">Orienta según la ficha de cada modelo; la decisión la toma la Dirección con el análisis del territorio.</p><div class="pre"><h3>' + x.t + "</h3>" + (x.s ? "<p>" + x.s + "</p>" : "") + x.r.map(function (r) { return '<button data-r="' + r[1] + '">' + r[0] + "</button>"; }).join("") + (CAM.length ? '<button class="atr" data-r="<">Volver a la pregunta anterior</button>' : "") + "</div>"; }
  $("h-ele").addEventListener("click", function (e) { var b = e.target.closest("[data-r]"); if (!b) return; var r = b.dataset.r; if (r === "<") { CAM.pop(); return pre(CAM.length ? CAM[CAM.length - 1] : "a"); } suena([72]); if (PRE[r]) { CAM.push(r); return pre(r); } var d = C[r]; $("h-ele").innerHTML = '<button class="cer" aria-label="Cerrar">×</button><h2>¿Qué modelo corresponde?</h2><div class="res" style="--c:' + COL[r][0] + '"><b>' + esc(corto(d.nombre)) + "</b><h3>" + esc(largo(d.nombre)) + "</h3><p>" + esc(d.resumen) + '</p><ul class="fi">' + d.ficha.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + '</ul><button class="bt pri" data-ir="' + r + '">Verlo en el territorio</button><button class="bt" id="otra">Empezar de nuevo</button></div>'; $("otra").onclick = function () { CAM = []; pre("a"); }; suena([67, 71, 74, 79]); });
  $("b-ele").onclick = $("i-ele").onclick = function () { CAM = []; pre("a"); hoja("h-ele"); }; $("i-ver").onclick = function () { location.hash = "oaa"; };

  /* ==================== ARRANQUE ==================== */
  function margen() { if (!T3) return; var a = innerWidth; T3.margenes(a <= 820 ? { l: 0, r: 0, t: 60, b: K ? innerHeight * .5 : 200 } : K ? { l: 410, r: 0, t: 60, b: 100 } : { l: 0, r: 0, t: 170, b: 90 }); }
  /* si el equipo no puede con la escena, la página sigue completa: usa las ilustraciones de cada modelo */
  function plano() { D3 = false; T3 = null; document.documentElement.classList.add("plano"); if (K) pinta(); }
  var CAL = "auto"; try { CAL = localStorage.getItem("sim-calidad") || "auto"; } catch (e) {}
  if (CAL !== "0") { T3 = window.TERRITORIO.crear($("lienzo")); if (T3) { var n0 = CAL === "auto" ? T3.supone() : +CAL; if (!n0) plano(); else { T3.nivel(n0); D3 = true; T3.alTocar(function (e) { if (K) return; var m = null, md = 90; O.forEach(function (k) { var q = T3.punto(k), d = Math.hypot(q.x - e.clientX, q.y - e.clientY); if (d < md) { md = d; m = k; } }); if (m) location.hash = m; }); } } else plano(); } else plano();
  addEventListener("resize", function () { if (T3) { margen(); K ? (TAB === "como" && ET >= 0 ? T3.mirarEtapa(K, ET) : T3.modelo(K, true)) : T3.todo(true); } });
  var k0 = deHash(); if (T3) { T3.margenes({ l: 0, r: 0, t: 0, b: 0 }); T3.todo(true); } k0 ? abre(k0) : inicio(); if (T3 && !k0) { T3.todo(true); }
  var an = 0; function bucle(t) { if (!D3) return; requestAnimationFrame(bucle); var dt = an ? Math.min(.06, (t - an) / 1000) : 0; an = t; if (document.hidden || document.body.classList.contains("quieta")) return; T3.cuadro(dt, function () { var n = T3.enNivel(); if (CAL === "auto" && n > 1) { T3.nivel(n - 1); if (K) T3.quieto(K, pal(K)); } });
    LE.forEach(function (e, i) { var q = T3.punto(e.dataset.k); q.y -= i % 2 ? 52 : 0; e.style.transform = "translate(" + q.x.toFixed(1) + "px," + q.y.toFixed(1) + "px) translate(-50%,-100%)"; e.style.visibility = q.ve ? "" : "hidden"; }); }
  requestAnimationFrame(bucle); window.MOD3 = { T: function () { return T3; } };
})();
