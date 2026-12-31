/* ============================================================
   SUBPROCESOS · interfaz
   Dirección de Experiencia Presencial · Nueva EPS

   Los textos salen de contenido.js: aquí no se escriben.
   Enlaces directos: conocimiento.html#arquitectura  #operativa
   #informacion  #control  #ciclo (cómo se conectan)
   ============================================================ */
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); }, C = window.CONTENIDO, O = window.ORDEN, COL = window.COLORES, CX = window.CONEXION, K = null, TAB = "que", ET = -1, AUTO = 0, T3 = null, D3 = false;
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;"); } function pal(k) { var c = COL[k] || ["#0B2E6F", "#E65404"]; return { p: c[0], a: c[1] }; } function lista() { return K === "ciclo" ? CX.pasos : TAB === "d" ? C[K].items : C[K].pasos; }
  $("volver").href = window.VOLVER;
  var IC = { plano: '<path d="M4 4h16v16H4zM4 9h16M9 20V9"/>', pin: '<path d="M20 10c0 6-8 11-8 11s-8-5-8-11a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>', ciclo: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>', escudo: '<path d="M12 3 20 6.5v5c0 5-3.5 8-8 9.5-4.5-1.5-8-4.5-8-9.5v-5Z"/><path d="m9 12 2 2 4-4"/>', edificio: '<path d="M4 9l8-5 8 5v11H4zM9 20v-6h6v6"/>', pantalla: '<path d="M3 5h18v11H3zM9 20h6M12 16v4"/>', personas: '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.2"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.3"/>', grafica: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', chip: '<path d="M6 6h12v12H6zM10 10h4v4h-4zM9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>' };
  function ico(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[k] || IC.plano) + "</svg>"; }


  /* ==================== SONIDO: solo el paso de una etapa a otra ==================== */
  var AC = null, SON = false; function nota(n, t, v) { var o = AC.createOscillator(), g = AC.createGain(), a = AC.currentTime + t; o.frequency.value = 440 * Math.pow(2, (n - 69) / 12); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v || .09, a + .01); g.gain.exponentialRampToValueAtTime(.0001, a + .8); o.connect(g); g.connect(AC.destination); o.start(a); o.stop(a + .85); }
  function suena(l) { if (SON) l.forEach(function (n, i) { nota(n, i * .09); }); }
  $("b-son").onclick = function () { SON = !SON; if (SON && !AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC) AC.resume(); this.classList.toggle("on", SON); this.setAttribute("aria-pressed", SON); this.querySelector(".si").toggleAttribute("hidden", !SON); this.querySelector(".no").toggleAttribute("hidden", SON); suena([72, 76]); };
  $("b-full").onclick = function () { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); };

  /* ==================== NAVEGACIÓN ==================== */
  $("riel").innerHTML = O.map(function (k) { return '<button data-k="' + k + '" style="--c:' + COL[k][0] + '"><b>' + esc(C[k].nombre) + "</b><span>" + esc(C[k].resumen) + "</span></button>"; }).join("");
  $("let").innerHTML = O.map(function (k) { return '<button class="le" data-k="' + k + '" style="--c:' + COL[k][0] + '"><b>' + esc(C[k].nombre) + "</b><small>" + esc(C[k].ficha[0]) + "</small></button>"; }).join(""); var LE = Array.prototype.slice.call($("let").children);
  $("riel").onclick = $("let").onclick = function (e) { var b = e.target.closest("button"); if (b) location.hash = b.dataset.k; };
  $("b-todo").onclick = function () { location.hash = ""; inicio(); }; $("b-cic").onclick = $("i-ver").onclick = function () { if (K === "ciclo") etapa(0); else location.hash = "ciclo"; };
  function deHash() { var h = location.hash.slice(1); return C[h] || h === "ciclo" ? h : null; }
  addEventListener("hashchange", function () { var k = deHash(); k ? abre(k) : inicio(); });
  addEventListener("keydown", function (e) { if (e.key === "Escape") return cierra(); if (document.querySelector(".hoja.on")) return; if (e.key === "ArrowRight" || e.key === "ArrowLeft") { var i = O.indexOf(K), n = i + (e.key === "ArrowRight" ? 1 : -1); location.hash = O[(n + O.length + (i < 0 && n < 0 ? 1 : 0)) % O.length]; } });

  function inicio() { K = null; para(); document.body.className = "ini"; document.title = "Experiencia presencial – Subprocesos"; marca(); margen(); if (T3) { T3.quieto(""); T3.todo(); } }
  function marca() { Array.prototype.forEach.call($("riel").children, function (b) { b.classList.toggle("on", b.dataset.k === K); if (b.dataset.k === K) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }); $("b-cic").classList.toggle("on", K === "ciclo"); }
  function abre(k) {
    if (K === k) return; K = k; para(); ET = -1; var ci = k === "ciclo", d = ci ? CX : C[k], r = document.documentElement.style; TAB = ci ? "p" : "que"; document.body.className = "mod"; r.setProperty("--p", pal(k).p); r.setProperty("--a", pal(k).a); document.title = d.nombre + " · Subprocesos · Experiencia presencial"; marca();
    $("m-s").textContent = ci ? "" : "Subproceso"; $("m-n").textContent = d.nombre; $("m-r").textContent = d.resumen; $("m-f").innerHTML = (d.ficha || []).map(function (f) { return "<li>" + esc(f) + "</li>"; }).join(""); $("m-f").hidden = ci; $("tabs").hidden = ci; if (!ci) { $("tabs").children[1].textContent = d.pestana; $("foto").style.backgroundImage = 'url("img-' + k + '.jpg")'; }
    pinta(); margen(); if (ci) etapa(0); else if (T3) { T3.quieto(k); T3.sitio(k); } suena([67, 72, 76]);
  }

  /* ==================== PANEL ==================== */
  $("tabs").onclick = function (e) { var b = e.target.closest("button"); if (!b || b.dataset.t === TAB) return; para(); TAB = b.dataset.t; pinta(); if (TAB === "que") { if (T3) { T3.quieto(K); T3.sitio(K); } } else etapa(0); };
  function pinta() {
    var d = K === "ciclo" ? CX : C[K], h; Array.prototype.forEach.call($("tabs").children, function (b) { b.setAttribute("aria-selected", b.dataset.t === TAB); }); $("pie").hidden = TAB === "que";
    if (TAB === "que") h = '<p class="ent">' + esc(d.entrada) + "</p>" + d.frentes.map(function (f, i) { return '<details class="fr" name="fr"' + (i ? "" : " open") + '><summary><i class="ic">' + ico(f.icono) + "</i>" + esc(f.t) + "</summary><p>" + esc(f.d) + "</p></details>"; }).join("");
    else h = '<p class="ent">' + esc(K === "ciclo" ? d.entrada : TAB === "d" ? d.detalleIntro : d.pasosIntro) + '</p><ol class="et">' + lista().map(function (x, i) { return '<li><button data-e="' + i + '"><b>' + esc(x.t) + "</b>" + (x.sub ? '<em class="su">' + esc(x.sub) + "</em>" : "") + (x.de ? '<em class="co"><i style="--c:' + COL[x.de][0] + '">' + esc(C[x.de].nombre) + '</i><svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg><i style="--c:' + COL[x.a][0] + '">' + esc(C[x.a].nombre) + "</i></em>" : "") + "<span>" + esc(x.d) + (x.etiquetas ? '<em class="eq">' + (x.tipo ? [x.tipo] : []).concat(x.etiquetas).map(function (q) { return "<i>" + esc(q) + "</i>"; }).join("") + "</em>" : "") + "</span></button></li>"; }).join("") + "</ol>";
    $("cuerpo").innerHTML = h; $("cuerpo").scrollTop = 0;
  }
  $("cuerpo").onclick = function (e) { var b = e.target.closest("button"); if (b && b.dataset.e) { para(); etapa(+b.dataset.e); } };

  /* ==================== RECORRIDO ==================== */
  function etapa(i) {
    var l = lista(); ET = i; Array.prototype.forEach.call($("cuerpo").querySelectorAll(".et li"), function (x, j) { x.className = j === i ? "on" : j < i ? "ya" : ""; }); var on = $("cuerpo").querySelector(".et .on"), cu = $("cuerpo"); if (on) setTimeout(function () { if (!on.isConnected) return; var a = on.offsetTop - cu.offsetTop, b = a + on.offsetHeight; if (i === 0) cu.scrollTo({ top: 0, behavior: "smooth" }); else if (b > cu.scrollTop + cu.clientHeight || a < cu.scrollTop) cu.scrollTo({ top: Math.max(0, Math.min(a - 8, b - cu.clientHeight + 14)), behavior: "smooth" }); }, 560);
    $("e-n").textContent = i + 1 + " de " + l.length; $("b-ant").disabled = i === 0; $("b-sig").disabled = i === l.length - 1; suena([64 + i * 3, 71 + i * 3]); if (!T3) return; if (K === "ciclo") { T3.enlace(i, pal(l[i].a === "control" ? "operativa" : "arquitectura")); T3.mirarEnlace(i); } else { T3.etapa(K, TAB, i, pal(K)); T3.mirar(K, TAB, i); }
  }
  function para() { clearTimeout(AUTO); AUTO = 0; $("b-play").innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>Recorrerlo'; }
  function sigue() { AUTO = setTimeout(function () { if (ET < lista().length - 1) { etapa(ET + 1); sigue(); } else para(); }, 7200); }
  $("b-play").onclick = function () { if (AUTO) return para(); if (ET >= lista().length - 1) etapa(0); this.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>Pausar'; sigue(); };
  $("b-ant").onclick = function () { para(); etapa(Math.max(0, ET - 1)); }; $("b-sig").onclick = function () { para(); etapa(Math.min(lista().length - 1, ET + 1)); };

  /* ==================== ¿A CUÁL CORRESPONDE? ==================== */
  function cierra() { $("h-ele").classList.remove("on"); $("velo").classList.remove("on"); } $("velo").onclick = cierra;
  function preg() { $("h-ele").innerHTML = '<button class="cer" aria-label="Cerrar">×</button><h2>¿A cuál corresponde?</h2><p class="sub">Elija lo que está pasando.</p><div class="sit">' + window.SITUACIONES.map(function (s, i) { return '<button data-s="' + i + '">' + esc(s.t) + "</button>"; }).join("") + "</div>"; }
  $("h-ele").onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return; if (b.className === "cer") return cierra(); if (b.id === "otra") return preg(); if (b.dataset.ir) { cierra(); location.hash = b.dataset.ir; return; } if (!b.dataset.s) return; var s = window.SITUACIONES[+b.dataset.s]; suena([67, 71, 74, 79]);
    $("h-ele").innerHTML = '<button class="cer" aria-label="Cerrar">×</button><h2>' + esc(s.t) + '</h2><div class="res" style="--c:' + COL[s.k][0] + '"><b>Corresponde a</b><h3>' + esc(C[s.k].nombre) + "</h3><p>" + esc(s.d) + '</p><button class="bt pri" data-ir="' + s.k + '">Conocerlo</button><button class="bt" id="otra">Ver otra situación</button></div>';
  };
  $("b-ele").onclick = $("i-ele").onclick = function () { preg(); $("h-ele").classList.add("on"); $("velo").classList.add("on"); $("h-ele").querySelector(".cer").focus(); };

  /* ==================== ARRANQUE ==================== */
  function margen() { if (!T3) return; T3.margenes(innerWidth <= 820 ? { l: 0, r: 0, t: 60, b: K ? innerHeight * .5 : 200 } : K ? { l: 410, r: 0, t: 60, b: 90 } : { l: 0, r: 0, t: 215, b: 84 }); }
  /* si el equipo no puede con la escena, la página sigue completa con las fotos de cada subproceso */
  function plano() { D3 = false; T3 = null; document.documentElement.classList.add("plano"); }
  var CAL = "auto"; try { CAL = localStorage.getItem("sim-calidad") || "auto"; } catch (e) {}
  if (CAL !== "0") { T3 = window.CICLO.crear($("lienzo")); if (T3) { var n0 = CAL === "auto" ? T3.supone() : +CAL; if (!n0) plano(); else { T3.nivel(n0); D3 = true; T3.alTocar(function (e) { if (K) return; var m = null, md = 110; O.forEach(function (k) { var q = T3.punto(k), d = Math.hypot(q.x - e.clientX, q.y + 40 - e.clientY); if (d < md) { md = d; m = k; } }); if (m) location.hash = m; }); } } else plano(); } else plano();
  addEventListener("resize", function () { if (!T3) return; margen(); if (!K) T3.todo(true); else if (K === "ciclo") T3.mirarEnlace(ET); else if (TAB !== "que") T3.mirar(K, TAB, ET); else T3.sitio(K, true); });
  var k0 = deHash(); if (T3) { T3.margenes({ l: 0, r: 0, t: 0, b: 0 }); T3.quieto(""); T3.todo(true); } if (k0) abre(k0); else { inicio(); if (T3) T3.todo(true); }
  var an = 0; function bucle(t) { if (!D3) return; requestAnimationFrame(bucle); var dt = an ? Math.min(.06, (t - an) / 1000) : 0; an = t; if (document.hidden) return; T3.cuadro(dt, function () { var n = T3.enNivel(); if (CAL === "auto" && n > 1) { T3.nivel(n - 1); if (K && K !== "ciclo") T3.quieto(K); } });
    LE.forEach(function (e) { var q = T3.punto(e.dataset.k); e.style.transform = "translate(" + q.x.toFixed(1) + "px," + (q.y - 20).toFixed(1) + "px) translate(" + (e.dataset.k === "control" ? "0,-20%)" : "-50%,-100%)"); e.style.visibility = q.ve ? "" : "hidden"; }); }
  requestAnimationFrame(bucle);
})();
