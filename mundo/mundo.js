/* ============================================================
   MUNDO · cámara, cielo, recorrido y controles
   ============================================================ */
(function () {
  "use strict";
  var R = window.TRES, E = window.ESCENAS, S = window.SONIDO, T = window.TableroDEP, D = document, $ = function (i) { return D.getElementById(i); };
  var mil = T.mil, esc = T.esc, pct = E.pct, lim = E.lim, CALMA = E.CALMA, MOVIL = function () { return innerWidth < 820; };
  var DAT = null, PAR = [], ISLA = {}, ACT = -1, U = 0;

  /* ==================== LIENZO ==================== */
  var ren;
  try { ren = new R.WebGLRenderer({ canvas: $("lienzo"), antialias: true, powerPreference: "high-performance" }); }
  catch (e) { D.body.className = "sin-3d"; $("aviso-3d").hidden = false; return; }
  ren.toneMapping = R.NeutralToneMapping; ren.toneMappingExposure = 1.02; ren.shadowMap.enabled = true; ren.shadowMap.type = R.PCFShadowMap;
  var esce = new R.Scene(), cam = new R.PerspectiveCamera(38, 1, .5, 2600), DPR = Math.min(devicePixelRatio || 1, 1.75);
  esce.fog = new R.Fog("#fff", 150, 620);
  var sol = new R.DirectionalLight("#fff", 2.6), hem = new R.HemisphereLight("#fff", "#9fb4d6", 1.5); esce.add(sol, sol.target, hem);
  sol.castShadow = true; sol.shadow.mapSize.set(MOVIL() ? 1024 : 2048, MOVIL() ? 1024 : 2048); sol.shadow.camera.near = 10; sol.shadow.camera.far = 330; sol.shadow.bias = -.0006; sol.shadow.normalBias = .06; sol.shadow.radius = 3;

  /* el recorrido es un día: cada parada tiene su hora */
  var HORA = [
    /*  arriba     horizonte  sol        fza  luz   mar        alt  noche */
    ["#6B9BE2", "#FFDCC6", "#FFDDC2", 2.6, 1.45, "#6FA9D6", 20, 0], ["#2F7FE0", "#D9EDFF", "#FFF3E0", 2.7, 1.6, "#3F9AD8", 40, 0], ["#2874DC", "#CFE7FF", "#FFFFFF", 2.8, 1.65, "#2E8FD6", 58, 0],
    ["#3582DE", "#E3F0FA", "#FFF6E6", 2.8, 1.6, "#3C97D2", 46, 0], ["#4A8DDB", "#FBEBD3", "#FFE9C4", 2.7, 1.5, "#5AA3CF", 36, 0], ["#5A86CC", "#FFDDAF", "#FFD494", 2.7, 1.35, "#6E9CC4", 27, 0],
    ["#37468F", "#FF9F70", "#FFA468", 2.3, 1.1, "#5B5C95", 15, .7], ["#040919", "#1B2F69", "#A9C0FF", 1.0, .75, "#0A1536", 42, 1], ["#040919", "#22397C", "#B9CBFF", 1.0, .8, "#0A1536", 36, 1]
  ].map(function (h) { return { a: new R.Color(h[0]), h: new R.Color(h[1]), s: new R.Color(h[2]), f: h[3], l: h[4], m: new R.Color(h[5]), e: h[6] * Math.PI / 180, n: h[7] }; });
  var UC = { a: { value: new R.Color() }, h: { value: new R.Color() }, s: { value: new R.Color() }, d: { value: new R.Vector3(0, 1, 0) }, n: { value: 0 }, t: { value: 0 }, m: { value: new R.Color() }, c: { value: new R.Vector3() } };
  var cielo = new R.Mesh(new R.SphereGeometry(1600, 32, 20), new R.ShaderMaterial({ side: R.BackSide, depthWrite: false, fog: false, uniforms: UC,
    vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: "uniform vec3 a,h,s,d; uniform float n,t; varying vec3 v; float ha(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.54);} void main(){ vec3 q=normalize(v); float y=clamp(q.y,0.,1.); vec3 c=mix(h,a,pow(y,.52)); float k=max(dot(q,d),0.); c+=s*(pow(k,900.)*1.4+pow(k,34.)*.24*(1.-n*.7)); if(n>.05&&q.y>.02){ vec3 g=floor(q*150.); float r=ha(g); vec3 f=fract(q*150.)-.5; c+=step(.9965,r)*smoothstep(.42,.0,length(f))*n*(.6+.4*sin(t*2.+r*900.)); } gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}" }));
  esce.add(cielo);
  var mar = new R.Mesh(new R.CircleGeometry(1500, 96), new R.ShaderMaterial({ uniforms: UC, vertexShader: "varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
    fragmentShader: "uniform vec3 m,h,s,c,d; uniform float t,n; varying vec3 w; void main(){ float di=distance(w,c); vec2 p=w.xz*.15; float o=sin(p.x*1.7+t*.5+sin(p.y*1.3-t*.3)*1.6)+sin(p.y*2.1-t*.42+sin(p.x*.9+t*.2)*1.9); float b=smoothstep(1.52,1.9,o)*(1.-smoothstep(120.,420.,di)); vec3 q=m*(1.-.1*sin(w.x*.021+t*.1)*sin(w.z*.027))+b*.055*(1.-n*.8); vec3 v=normalize(w-c); float r=pow(max(dot(reflect(v,vec3(0.,1.,0.)),d),0.),26.); q+=s*r*.32; q=mix(q,h,smoothstep(130.,720.,di)); gl_FragColor=vec4(q,1.);\n#include <colorspace_fragment>\n}" }));
  mar.rotation.x = -Math.PI / 2; mar.position.y = -3.1; esce.add(mar);

  /* ==================== LETREROS ==================== */
  var LET = [], capa = $("letreros"), P3 = new R.Vector3();
  function etiqueta(g, h, p, cl, c) { var e = D.createElement("div"); e.className = "let " + cl; e.innerHTML = h; if (c) e.style.setProperty("--c", c); capa.appendChild(e); var o = { g: g, el: e, p: p }; LET.push(o); return o; }
  function letreros() {
    var W = innerWidth, H = innerHeight;
    LET.forEach(function (l) {
      var v = l.g, vis = true; while (v) { if (!v.visible) { vis = false; break; } v = v.parent; }
      if (vis && !(l.g.userData.activa || (l.g.parent && l.g.parent.userData.activa) || (l.g.parent && l.g.parent.parent && l.g.parent.parent.userData.activa))) vis = false;
      if (vis) { P3.copy(l.p); l.g.localToWorld(P3); var d = P3.distanceTo(cam.position); P3.project(cam); vis = P3.z < 1 && Math.abs(P3.x) < 1.15 && Math.abs(P3.y) < 1.15; if (vis) l.el.style.transform = "translate(-50%,-50%) translate(" + ((P3.x + 1) / 2 * W).toFixed(1) + "px," + ((1 - P3.y) / 2 * H).toFixed(1) + "px)"; }
      if (l.v !== vis) { l.v = vis; l.el.classList.toggle("on", vis); }
    });
  }

  /* ==================== CÁMARA ==================== */
  var GI = { yaw: 0, pitch: 0, zoom: 1 }, GD = { yaw: 0, pitch: 0, zoom: 1 }, FOCO = null, FOCOF = 0, MIRA = new R.Vector3(), OJO = new R.Vector3(), LIBRE = false, VUELO = null, tecla = {}, VCAM = 0;
  function pose(k, p) {
    var q = PAR[k], c = q.cam || q.i.cam; if (q.i === ISLA.esferas && VCAM > 0) { var v = q.i.camVaso; c = { r: c.r + (v.r - c.r) * VCAM, yaw: c.yaw + (v.yaw - c.yaw) * VCAM, pitch: c.pitch + (v.pitch - c.pitch) * VCAM, y: c.y + (v.y - c.y) * VCAM }; }
    var m = q.i.g.position; return { x: m.x + (c.x || 0), y: m.y + c.y, z: m.z, r: c.r * (MOVIL() ? 1.5 : 1) * (innerWidth / innerHeight < 1.3 && !MOVIL() ? 1.2 : 1), yaw: c.yaw + (CALMA ? 0 : (p - .5) * .22), pitch: c.pitch };
  }
  function suave(t) { return t * t * (3 - 2 * t); }
  function ubica(dt) {
    var k = Math.floor(U), f = U - k; if (k >= PAR.length - 1) { k = PAR.length - 1; f = 0; }
    var a = pose(k, PRO[k] || 0), s = suave(CALMA ? (f < .5 ? 0 : 1) : f), x, y, z, r, w, pi;
    if (f > 0) { var b = pose(k + 1, 0), mis = PAR[k].i === PAR[k + 1].i; x = a.x + (b.x - a.x) * s; y = a.y + (b.y - a.y) * s; z = a.z + (b.z - a.z) * s; r = a.r + (b.r - a.r) * s + (mis ? 0 : Math.sin(s * Math.PI) * 46); w = a.yaw + (b.yaw - a.yaw) * s; pi = a.pitch + (b.pitch - a.pitch) * s + (mis ? 0 : Math.sin(s * Math.PI) * .12); }
    else { x = a.x; y = a.y; z = a.z; r = a.r; w = a.yaw; pi = a.pitch; }
    var q = Math.min(1, dt * 7), am = f > .02 && f < .98 ? 1 - Math.min(1, dt * 3) : 1; GD.yaw *= am; GD.pitch *= am; if (am < 1) GD.zoom += (1 - GD.zoom) * (1 - am);
    GI.yaw += (GD.yaw - GI.yaw) * q; GI.pitch += (GD.pitch - GI.pitch) * q; GI.zoom += (GD.zoom - GI.zoom) * q;
    var i = PAR[k].i; if (i === ISLA.carrera && f === 0) { VCAM2 += ((i.mira || 0) - VCAM2) * Math.min(1, dt * 2.2); if (i.corre()) r *= .74; x += VCAM2; } else VCAM2 *= .9;
    if (!CALMA && U < .5) w += Math.sin(performance.now() / 9000) * .12;
    var fo = FOCO && f === 0 && i === ISLA.ciudad ? 1 : 0; FOCOF += (fo - FOCOF) * Math.min(1, dt * 3.2); if (FOCO) { x += FOCO.x * FOCOF; z += FOCO.z * FOCOF; y += (FOCO.h * .5 - 3) * FOCOF; r += (30 - r) * FOCOF * .94; }
    w += GI.yaw; pi = lim(pi + GI.pitch, .06, 1.45); r *= GI.zoom;
    MIRA.set(x, y, z); OJO.set(x + Math.sin(w) * Math.cos(pi) * r, y + Math.sin(pi) * r, z + Math.cos(w) * Math.cos(pi) * r);
    if (VUELO) volar(dt); else { cam.position.copy(OJO); if (cam.position.y < 1.5) cam.position.y = 1.5; cam.lookAt(MIRA); }
    var dx = VUELO ? 0 : MOVIL() ? 0 : -.155 * innerWidth * (1 - FOCOF * .6), dy = VUELO ? 0 : MOVIL() ? innerHeight * (-.26 + .46 * lim(U * 1.6, 0, 1)) : 0; cam.setViewOffset(innerWidth, innerHeight, dx, dy, innerWidth, innerHeight);
  }
  var VCAM2 = 0, PRO = [];
  function volar(dt) {
    var v = VUELO, vel = (tecla.shift ? 44 : 17) * dt, fx = -Math.sin(v.yaw) * Math.cos(v.pitch), fy = Math.sin(v.pitch), fz = -Math.cos(v.yaw) * Math.cos(v.pitch), ad = (tecla.w || tecla.arrowup ? 1 : 0) - (tecla.s || tecla.arrowdown ? 1 : 0) + v.em, la = (tecla.d || tecla.arrowright ? 1 : 0) - (tecla.a || tecla.arrowleft ? 1 : 0), su = (tecla.e || tecla[" "] ? 1 : 0) - (tecla.q ? 1 : 0);
    v.em *= Math.pow(.02, dt); v.vx += ((fx * ad + Math.cos(v.yaw) * la) * vel - v.vx) * Math.min(1, dt * 6); v.vy += ((fy * ad + su) * vel - v.vy) * Math.min(1, dt * 6); v.vz += ((fz * ad - Math.sin(v.yaw) * la) * vel - v.vz) * Math.min(1, dt * 6);
    v.x = lim(v.x + v.vx, v.cx - 85, v.cx + 85); v.y = lim(v.y + v.vy, 1.2, 90); v.z = lim(v.z + v.vz, v.cz - 85, v.cz + 85);
    cam.position.set(v.x, v.y, v.z); cam.rotation.set(v.pitch, v.yaw, 0, "YXZ");
  }

  /* ==================== HORA ==================== */
  var CA = new R.Color(), DIR = new R.Vector3();
  function hora(t) {
    var k = Math.min(HORA.length - 1, Math.floor(U)), j = Math.min(HORA.length - 1, k + 1), f = suave(U - Math.floor(U)), a = HORA[k], b = HORA[j];
    UC.a.value.copy(a.a).lerp(b.a, f); UC.h.value.copy(a.h).lerp(b.h, f); UC.s.value.copy(a.s).lerp(b.s, f); UC.m.value.copy(a.m).lerp(b.m, f); UC.n.value = a.n + (b.n - a.n) * f; UC.t.value = t; UC.c.value.copy(cam.position);
    var el = a.e + (b.e - a.e) * f, az = 2.3 - U * .22; DIR.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)); UC.d.value.copy(DIR);
    esce.fog.color.copy(UC.h.value); sol.color.copy(UC.s.value); sol.intensity = a.f + (b.f - a.f) * f; hem.intensity = a.l + (b.l - a.l) * f; hem.color.copy(UC.h.value).lerp(CA.set("#ffffff"), .55 * (1 - UC.n.value * .6)); hem.groundColor.copy(UC.m.value).lerp(CA.set("#ffffff"), .25);
    E.UNOCHE.value = UC.n.value; cielo.position.copy(cam.position).setY(0); mar.position.x = cam.position.x; mar.position.z = cam.position.z;
    var c = PAR.length ? PAR[Math.round(Math.min(U, PAR.length - 1))].i : null, ra = c ? c.radio : 60; if (c) { sol.target.position.copy(c.g.position); sol.position.copy(c.g.position).addScaledVector(DIR, 150); var sc = sol.shadow.camera; if (sc.right !== ra) { sc.left = sc.bottom = -ra; sc.right = sc.top = ra; sc.updateProjectionMatrix(); } }
    /* el reloj de arriba: el sol recorre el arco y se vuelve luna */
    var q = PAR.length > 1 ? U / (PAR.length - 1) : 0, an = Math.PI * (1 - q); $("astro").setAttribute("transform", "translate(" + (110 + Math.cos(an) * 96) + " " + (58 - Math.sin(an) * 46) + ")"); $("astro").classList.toggle("luna", UC.n.value > .75);
    D.body.classList.toggle("noche", UC.n.value > .5);
  }

  /* ==================== RECORRIDO ==================== */
  var SEC = [];
  function medir() {
    var w = innerWidth, h = innerHeight; ren.setPixelRatio(DPR); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    SEC = Array.prototype.map.call(D.querySelectorAll(".parada"), function (s) { return { t: s.offsetTop, h: s.offsetHeight }; }); lee();
  }
  function lee() {
    var y = scrollY, h = innerHeight; if (!SEC.length) return; U = 0;
    for (var k = 0; k < SEC.length; k++) { var s = SEC[k], rec = Math.max(1, s.h - h); PRO[k] = lim((y - s.t) / rec, 0, 1); if (y >= s.t) U = k + (k < SEC.length - 1 ? lim((y - (s.t + s.h - h)) / h, 0, 1) : 0); }
    U = Math.max(0, Math.min(U, PAR.length - 1));
  }
  function ve(k) { var s = SEC[k]; if (!s) return; salirLibre(); scrollTo({ top: s.t + (k ? Math.max(0, s.h - innerHeight) * .35 : 0), behavior: CALMA ? "auto" : "smooth" }); }
  function parada() {
    var k = Math.round(U); PAR.forEach(function (p) { p.i._v = 0; }); [Math.floor(U), Math.ceil(U)].forEach(function (j) { if (PAR[j]) PAR[j].i._v = 1; }); Object.keys(ISLA).forEach(function (n) { ISLA[n].g.visible = !!ISLA[n]._v; ISLA[n].g.userData.activa = PAR[k].i === ISLA[n] && k > 0; });
    if (k === ACT) return; var ant = PAR[ACT], nu = PAR[k]; ACT = k;
    if (ant && ant.i !== nu.i && ant.i.sale) ant.i.sale(); if (FOCO) cierraFicha(); quitaTip();
    if (k > 0 || !DAT) nu.i.entra(); S.viaje(); S.fondo(k);
    Array.prototype.forEach.call($("puntos").children, function (b, j) { b.classList.toggle("on", j === k); b.setAttribute("aria-current", j === k ? "step" : "false"); });
    Array.prototype.forEach.call(D.querySelectorAll(".parada"), function (s, j) { s.classList.toggle("on", j === k); }); $("hora").textContent = nu.h;
  }

  /* ==================== CURSOR ==================== */
  var lz = $("lienzo"), rc = new R.Raycaster(), PT = new R.Vector2(), AR = null, TIP = null, UM = 0;
  function apunta(e) { PT.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); rc.setFromCamera(PT, cam); var p = PAR[ACT]; return p && ACT > 0 && U % 1 < .02 ? p.i.toca(rc) : null; }
  function quitaTip() { TIP = null; $("tip").classList.remove("on"); lz.style.cursor = "grab"; }
  lz.addEventListener("pointerdown", function (e) { AR = { x: e.clientX, y: e.clientY, a: GD.yaw, b: GD.pitch, n: 0, va: VUELO && VUELO.yaw, vb: VUELO && VUELO.pitch }; try { lz.setPointerCapture(e.pointerId); } catch (x) {} });
  lz.addEventListener("pointermove", function (e) {
    if (AR) { var dx = e.clientX - AR.x, dy = e.clientY - AR.y; AR.n = Math.max(AR.n, Math.abs(dx) + Math.abs(dy)); if (AR.n > 4) { quitaTip(); if (VUELO) { VUELO.yaw = AR.va + dx * .0034; VUELO.pitch = lim(AR.vb + dy * .003, -1.3, 1.1); } else { GD.yaw = AR.a - dx * .0052; if (e.pointerType !== "touch" || LIBRE) GD.pitch = lim(AR.b + dy * .004, -1, 1); } lz.style.cursor = "grabbing"; } return; }
    var n = performance.now(); if (n - UM < 45) return; UM = n; TIP = apunta(e); if (!TIP) return quitaTip(); var t = $("tip"); t.innerHTML = TIP.h; t.classList.add("on"); lz.style.cursor = TIP.f ? "pointer" : "default"; var w = t.offsetWidth; t.style.left = lim(e.clientX + 18, 8, innerWidth - w - 8) + "px"; t.style.top = Math.max(8, e.clientY - t.offsetHeight - 14) + "px";
  });
  function fin(e) { var a = AR; AR = null; lz.style.cursor = "grab"; if (a && a.n < 5 && e.type === "pointerup") { var q = apunta(e); if (q && q.f) q.f(); else if (FOCO) cierraFicha(); } }
  lz.addEventListener("pointerup", fin); lz.addEventListener("pointercancel", fin); lz.addEventListener("pointerleave", function () { if (!AR) quitaTip(); });
  addEventListener("wheel", function (e) { if (!LIBRE && !VUELO) return; e.preventDefault(); if (VUELO) VUELO.em = lim(VUELO.em - e.deltaY / 60, -7, 7); else GD.zoom = lim(GD.zoom * Math.exp(e.deltaY * .0011), .22, 1.7); }, { passive: false });
  addEventListener("keydown", function (e) {
    if (/INPUT|SELECT/.test(e.target.tagName)) return; var k = e.key.toLowerCase(); if (k === "escape") { salirLibre(); if (FOCO) cierraFicha(); return; }
    if (VUELO) { tecla[k] = 1; tecla.shift = e.shiftKey; if (/^( |arrow)/.test(k)) e.preventDefault(); return; }
    if (k === "arrowright" || k === "pagedown") { e.preventDefault(); ve(Math.min(PAR.length - 1, Math.round(U) + 1)); } if (k === "arrowleft" || k === "pageup") { e.preventDefault(); ve(Math.max(0, Math.round(U) - 1)); }
  });
  addEventListener("keyup", function (e) { tecla[e.key.toLowerCase()] = 0; tecla.shift = e.shiftKey; }); addEventListener("blur", function () { tecla = {}; });
  function salirLibre() { LIBRE = false; VUELO = null; tecla = {}; D.documentElement.classList.remove("fijo"); D.body.classList.remove("libre", "vuela"); GD.zoom = 1; GD.yaw = GD.pitch = 0; }
  function explorar() { LIBRE = true; D.documentElement.classList.add("fijo"); D.body.classList.add("libre"); $("lib-t").textContent = "Arrastre para girar y use la rueda para acercarse."; }
  function vuela() { explorar(); D.body.classList.add("vuela"); var o = cam.position, m = ISLA.ciudad.g.position; cierraFicha(); var an = Math.atan2(o.x - m.x, o.z - m.z); VUELO = { x: m.x + Math.sin(an) * 60, y: 11, z: m.z + Math.cos(an) * 60, yaw: an, pitch: -.06, vx: 0, vy: 0, vz: 0, em: 0, cx: m.x, cz: m.z }; $("lib-t").textContent = "Vuele con W A S D o las flechas, mire arrastrando y suba o baje con E y Q. Shift acelera."; }
  $("lib-x").onclick = salirLibre; $("mas").onclick = function () { GD.zoom = lim(GD.zoom * .78, .22, 1.7); }; $("menos").onclick = function () { GD.zoom = lim(GD.zoom * 1.28, .22, 1.7); };

  /* ==================== TARJETAS ==================== */
  function num(n, t) { return '<p class="num"><b>' + n + "</b><span>" + t + "</span></p>"; }
  function boton(id, t, c) { return '<button id="' + id + '" class="bt ' + (c || "") + '">' + t + "</button>"; }
  function leyenda(l) { return '<ul class="ley">' + l.map(function (x) { return '<li><i style="background:' + x[1] + '"></i>' + x[0] + (x[2] != null ? " <b>" + x[2] + "</b>" : "") + "</li>"; }).join("") + "</ul>"; }
  function grupo(id, l) { return '<div class="gr" id="' + id + '" role="group">' + l.map(function (x, i) { return '<button data-k="' + esc(x[0]) + '"' + (i ? "" : ' class="on"') + ">" + esc(x[1]) + "</button>"; }).join("") + "</div>"; }
  function enGrupo(id, f) { $(id).addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; Array.prototype.forEach.call($(id).children, function (x) { x.classList.toggle("on", x === b); }); f(b.getAttribute("data-k")); }); }
  var EXP = '<button class="bt sec js-exp">Explorar</button>';
  function tarjeta(k, h) { $("c-" + k).innerHTML = h; var x = $("c-" + k).querySelector(".js-exp"); if (x) x.onclick = explorar; }
  function ir(u) { window.open(new URL(u, D.baseURI).href, "_blank", "noopener"); }
  var AVI = {};
  var API = { etiqueta: etiqueta, ir: ir, aviso: function (k, v) { if (AVI[k]) AVI[k](v); }, oficina: function (b) { abreFicha(b); } };

  function abreFicha(b) {
    FOCO = b; ISLA.ciudad.marca(b); GD.yaw = GD.pitch = 0; GD.zoom = 1; quitaTip(); S.marimba(76, .15); var mx = Math.max.apply(null, DAT.meses.map(function (m) { return b.o.v[m] ? b.o.v[m].vis : 0; })) || 1, act = ISLA.ciudad.actual();
    $("ficha").innerHTML = '<button class="cer" aria-label="Cerrar">×</button><h3>' + esc(b.o.n) + "</h3><p>" + ISLA.ciudad.ficha(b).replace(/^<b>.*?<\/b>/, "") + '</p><div class="mini">' + DAT.meses.map(function (m) { var v = b.o.v[m]; return '<button data-m="' + m + '"' + (m === act ? ' class="on"' : "") + ' title="' + T.MESES_L[m - 1] + ": " + (v ? mil(v.vis) + " visitas" : "sin datos") + '"><i style="height:' + (v ? Math.max(3, v.vis / mx * 58) : 2) + "px;background:" + E.MED[E.clase(v ? v.med : "")][1] + '"></i><span>' + T.MESES[m - 1][0] + "</span></button>"; }).join("") + '</div><button class="bt" id="fi-vaso">Llenar el vaso de esta oficina</button>';
    $("ficha").classList.add("on"); $("ficha").querySelector(".cer").onclick = cierraFicha; $("fi-vaso").onclick = function () { cierraFicha(); VAS.o = b; VAS.m = ISLA.ciudad.actual(); modoEsf("vaso"); ve(4); };
    Array.prototype.forEach.call($("ficha").querySelectorAll(".mini button"), function (x) { x.onclick = function () { ISLA.ciudad.anda(false); ponMes(+x.getAttribute("data-m")); setTimeout(function () { abreFicha(b); }, 30); }; });
  }
  function cierraFicha() { FOCO = null; if (ISLA.ciudad) ISLA.ciudad.marca(null); $("ficha").classList.remove("on"); }

  var VAS = { o: null, m: 0 };
  function ponMes(m) { ISLA.ciudad.mes(m); AVI["ciudad-mes"](); }
  function modoEsf(k) {
    Array.prototype.forEach.call($("g-esf").children, function (x) { x.classList.toggle("on", x.getAttribute("data-k") === k); }); $("esf-a").hidden = k !== "embudo"; $("esf-b").hidden = k === "embudo";
    ISLA.esferas._cam = k === "vaso" ? 1 : 0; if (k === "embudo") { ISLA.esferas.embudo(); $("b-suelta").textContent = "Soltar las esferas"; $("b-suelta").disabled = false; } else llena();
  }
  function llena() { var b = VAS.o, m = VAS.m, v = b.o.v[m]; $("vaso-of").value = b.o.n; $("vaso-mes").value = m; if (!v || v.uso == null) { $("vaso-r").innerHTML = "<strong>" + esc(b.o.n) + "</strong> no tiene medición de capacidad en " + T.MESES_L[m - 1].toLowerCase() + "."; ISLA.esferas.vaso({ v: {} }, m); return; }
    $("vaso-r").innerHTML = "<strong>" + esc(b.o.n) + "</strong> usó el <strong>" + pct(v.uso) + "</strong> de su capacidad en " + T.MESES_L[m - 1].toLowerCase() + ": " + mil(v.vis) + " visitas con cupo para " + mil(v.cap) + "." + (v.uso > 1 ? " Se desborda." : " Le cabe todo.") + (v.uso * 100 > 420 ? " Se muestran las primeras " + Math.max(DAT.req.length, 420) + " esferas." : ""); ISLA.esferas.vaso(b.o, m); }

  function pintaTarjetas() {
    var d = DAT, c = ISLA.ciudad, B = c.B;
    tarjeta(1, "<h2>El país</h2>" + num(mil(d.afi), "afiliados en los " + mil(d.muni.length) + " municipios del portafolio") + "<p>Cada figura son unos 10.000 afiliados, de pie cerca del municipio donde viven.</p>" + grupo("g-pais", [["todos", "Todos"], ["sin", "Sin punto propio"]]) + '<p class="res" id="pais-r"></p><div class="fila">' + EXP + "</div>");
    function rp(k) { $("pais-r").innerHTML = k === "sin" ? "<strong>" + mil(d.sinA) + "</strong> afiliados viven en " + mil(d.sinM) + " municipios sin punto de atención. Son las figuras naranjas." : "Pase el cursor por un departamento para ver sus cifras. Con un clic se abre su tablero."; } rp("todos"); enGrupo("g-pais", function (k) { ISLA.pais.modo(k); rp(k); });

    tarjeta(2, "<h2>La ciudad de las oficinas</h2><p>" + mil(d.of.length) + " oficinas, un edificio por cada una. La altura son sus visitas del mes y el color, qué tan llena está. Cada barrio es una regional.</p>" + '<div class="mes"><button id="ci-play" class="red" aria-label="Reproducir los meses"></button><input type="range" id="ci-mes" min="0" max="' + (d.meses.length - 1) + '" value="0" aria-label="Mes"><b id="ci-m"></b></div><div id="ci-r"></div><div class="busca"><input id="ci-b" list="l-of" placeholder="Buscar una oficina" aria-label="Buscar una oficina"><button class="bt sec" id="ci-ir">Ir</button></div><div class="fila">' + boton("ci-vuela", "Volar entre los edificios") + EXP + "</div>");
    $("l-of").innerHTML = d.of.map(function (o) { return "<option>" + esc(o.n) + "</option>"; }).join("");
    AVI["ciudad-mes"] = function () { var m = c.actual(), x = d.capMes[m], n = { opt: 0, cri: 0, muy: 0, "": 0 }; d.of.forEach(function (o) { if (o.v[m]) n[E.clase(o.v[m].med)]++; }); $("ci-m").textContent = T.MESES_L[m - 1]; $("ci-mes").value = d.meses.indexOf(m); $("ci-r").innerHTML = '<p class="res"><strong>' + mil(x.vis) + "</strong> visitas</p>" + leyenda(["opt", "cri", "muy", ""].map(function (k) { return [E.MED[k][0], E.MED[k][1], mil(n[k])]; })); if (FOCO && $("ficha").classList.contains("on")) { var q = FOCO; abreFicha(q); } };
    AVI["ciudad-para"] = function () { $("ci-play").classList.remove("on"); }; AVI["ciudad-mes"]();
    $("ci-play").onclick = function () { var on = !this.classList.contains("on"); this.classList.toggle("on", on); c.anda(on); AVI["ciudad-mes"](); }; $("ci-mes").oninput = function () { c.anda(false); $("ci-play").classList.remove("on"); ponMes(d.meses[+this.value]); S.toque(60 + this.value * 2, .12); };
    function buscaOf() { var b = c.busca($("ci-b").value); if (b) abreFicha(b); else $("ci-b").focus(); } $("ci-ir").onclick = buscaOf; $("ci-b").onchange = buscaOf; $("ci-b").onkeydown = function (e) { if (e.key === "Enter") buscaOf(); }; $("ci-vuela").onclick = vuela;

    var K = ISLA.carrera;
    tarjeta(3, "<h2>La carrera de las regionales</h2>" + grupo("g-car", [["nivel", "Nivel de servicio"], ["libre", "Oficinas sin sobrecarga"]]) + '<p id="car-t"></p><div id="car-f"></div><div class="fila">' + boton("b-car", "Arrancar") + EXP + "</div>");
    function apuesta() { $("car-t").innerHTML = (K.met() === "nivel" ? "Cada carro avanza lo que logró su regional en nivel de servicio, mes a mes. " : "Cada carro avanza según el porcentaje de sus oficinas medidas que no estuvo sobrecargado, mes a mes. ") + "¿Cuál cree que llega más lejos?"; $("car-f").innerHTML = '<div class="gr aps">' + K.regs.map(function (r, i) { return '<button data-r="' + esc(r) + '" style="--c:' + K.col[i % 7] + '"' + (K.fav() === r ? ' class="on"' : "") + ">" + esc(r) + "</button>"; }).join("") + "</div>"; $("b-car").textContent = "Arrancar"; $("b-car").disabled = false; }
    AVI["carrera-lista"] = apuesta; apuesta(); enGrupo("g-car", function (k) { K.metrica(k); });
    $("car-f").onclick = function (e) { var b = e.target.closest(".aps button"); if (!b) return; K.favorito(b.getAttribute("data-r")); Array.prototype.forEach.call(b.parentNode.children, function (x) { x.classList.toggle("on", x === b); }); S.toque(74, .15); };
    $("b-car").onclick = function () { K.arranca(); this.disabled = true; $("car-f").innerHTML = '<p class="res grande" id="car-m">Prepárese</p>'; };
    AVI["cuenta"] = function (q) { var e = $("cuenta"); e.textContent = q > 0 ? q : "¡Ya!"; e.classList.remove("on"); void e.offsetWidth; e.classList.add("on"); }; AVI["carrera-mes"] = function (m) { if ($("car-m")) $("car-m").textContent = T.MESES_L[m - 1]; };
    AVI["carrera-fin"] = function () { var o = K.orden(), f = K.fav(), p = o.findIndex(function (a) { return a.r === f; }); $("car-t").innerHTML = f ? (p === 0 ? "<strong>Acertó.</strong> " + esc(f) + " fue la que llegó más lejos." : "Ganó <strong>" + esc(o[0].r) + "</strong>. " + esc(f) + " llegó en el puesto " + (p + 1) + ".") : "Ganó <strong>" + esc(o[0].r) + "</strong>."; $("car-f").innerHTML = '<ol class="podio">' + o.map(function (a) { var v = K.valor(a.r); return '<li style="--c:' + a.c + '"><span>' + esc(a.r) + "</span><i><u style=\"width:" + (v * 100).toFixed(1) + '%"></u></i><b>' + pct(v, 1) + "</b></li>"; }).join("") + "</ol>"; $("b-car").disabled = false; $("b-car").textContent = "Correr otra vez"; };

    var F = ISLA.esferas, tar = d.req.filter(function (x) { return x.tarde; }).length;
    tarjeta(4, "<h2>El peso de cada caso</h2>" + grupo("g-esf", [["embudo", "Requerimientos"], ["vaso", "Capacidad"]]) + '<div id="esf-a"><p>Cada esfera es uno de los <strong>' + mil(d.req.length) + "</strong> requerimientos de " + esc(String(d.reqAnio)) + ". Caen al depósito según cómo los respondió la Dirección.</p>" + leyenda([["Llegó con plazo", "#1C62DB", mil(d.req.length - tar)], ["Llegó ya vencido", "#FF7A1F", mil(tar)]]) + '<div class="fila">' + boton("b-suelta", "Soltar las esferas") + EXP + '</div></div><div id="esf-b" hidden><p>En el vaso caben 100 esferas, que son la capacidad del mes. Cada esfera que cae es el 1% de lo que la oficina recibió.</p><div class="busca"><input id="vaso-of" list="l-of" aria-label="Oficina"><select id="vaso-mes" aria-label="Mes">' + d.meses.map(function (m) { return '<option value="' + m + '">' + T.MESES_L[m - 1] + "</option>"; }).join("") + '</select></div><p class="res" id="vaso-r"></p><div class="fila">' + boton("b-vaso", "Repetir") + EXP + "</div></div>");
    Array.prototype.forEach.call(D.querySelectorAll("#c-4 .js-exp"), function (b) { b.onclick = explorar; });
    VAS.m = d.meses[d.meses.length - 1]; VAS.o = B.filter(function (b) { var v = b.o.v[VAS.m]; return v && v.uso > 1.4 && v.uso < 2.2 && b.o.tipo === "OAA"; }).sort(function (a, b) { return b.o.tot - a.o.tot; })[0] || B[0];
    enGrupo("g-esf", modoEsf); $("b-suelta").onclick = function () { F.suelta(); this.disabled = true; this.textContent = "Cayendo"; }; $("b-vaso").onclick = llena; AVI["esferas-fin"] = function () { $("b-suelta").disabled = false; $("b-suelta").textContent = "Soltar otra vez"; S.aplauso(1); $("b-suelta").onclick = function () { F.embudo(); setTimeout(function () { F.suelta(); }, 1300); this.disabled = true; this.textContent = "Cayendo"; }; };
    $("vaso-of").onchange = function () { var b = c.busca(this.value); if (b) { VAS.o = b; llena(); } }; $("vaso-mes").onchange = function () { VAS.m = +this.value; llena(); };

    var est = {}; d.planes.forEach(function (p) { est[p.e] = (est[p.e] || 0) + 1; }); var cima = d.planes.filter(function (p) { return p.cer >= p.tot; }).length;
    tarjeta(5, "<h2>La montaña de los planes</h2>" + num(mil(cima) + " de " + mil(d.planes.length), "planes de mejora ya están en la cima") + "<p>Cada escalador es el plan de una oficina. Sube con cada hallazgo que cierra y el color dice si va a tiempo.</p>" + leyenda(Object.keys(est).sort(function (a, b) { return est[b] - est[a]; }).map(function (k) { return [k, E.EPL[k] || "#8FA0BC", mil(est[k])]; })) + '<div class="fila">' + boton("b-mon", "Subir otra vez") + EXP + "</div>"); $("b-mon").onclick = function () { ISLA.montana.repite(); };

    var ob = ISLA.obra, av = d.pry.reduce(function (s, p) { return s + p.av; }, 0) / d.pry.length, op = d.pry.filter(function (p) { return p.op; }).length;
    tarjeta(6, "<h2>La obra</h2>" + num(pct(av), "de avance en " + mil(d.pry.length) + " proyectos") + "<p>Cada edificio es un proyecto y cada piso, una de sus fases. Lo que falta se ve en líneas. " + (op ? "Los " + mil(op) + " que ya operan tienen una figura en el techo." : "") + "</p>" + leyenda(d.fases.map(function (f, i) { return [f, ob.col[i % 6]]; })) + '<div class="fila">' + boton("b-obra", "Construir otra vez") + EXP + "</div>"); $("b-obra").onclick = function () { ob.repite(); };

    var MU = ISLA.musica;
    function mudo() { $("mu-r").innerHTML = "Las visitas son el bajo, las quejas la melodía y los requerimientos el ritmo. El acorde es alegre cuando el nivel de servicio del mes supera el promedio (" + pct(MU.prom, 1) + ") y melancólico cuando no."; }
    tarjeta(7, "<h2>Así suena el año</h2>" + '<div id="mu-r" class="tx"></div>' + leyenda(MU.pistas.map(function (p) { return [p[0], p[2]]; })) + '<div class="fila">' + boton("b-mus", "Escuchar") + EXP + "</div>"); mudo();
    $("b-mus").onclick = function () { if (MU.suena()) { MU.para(); return; } if (!S.si()) sonido(true); MU.toca2(); this.textContent = "Detener"; }; AVI["musica-para"] = function () { $("b-mus").textContent = "Escuchar"; mudo(); };
    AVI["musica-mes"] = function (j) { $("mu-r").innerHTML = '<p class="res grande">' + T.MESES_L[MU.meses[j] - 1] + '</p><table class="tm">' + MU.pistas.map(function (p, k) { return '<tr><td><i style="background:' + p[2] + '"></i>' + p[0] + "</td><td>" + (k === 3 ? pct(p[3][j], 1) : mil(p[3][j])) + "</td></tr>"; }).join("") + "</table>"; };

    tarjeta(8, "<h2>Fin del recorrido</h2><p>Todo lo que vio sale del archivo centralizado con corte al " + esc(d.fecha) + ", con las mismas cuentas de los tableros. Para trabajar con filtros, tablas e informes, siga en ellos.</p>" + '<div class="ens">' + (window.TABLEROS || []).map(function (t) { return '<a href="' + t.url + '">' + esc(t.corto.replace(" DEP", "")) + "</a>"; }).join("") + '</div><div class="fila">' + boton("b-otra", "Volver a empezar") + "</div>"); $("b-otra").onclick = function () { ve(0); };
  }

  /* ==================== ARRANQUE ==================== */
  function armar(d) {
    DAT = d; var LUG = [["pais", 0, 0], ["ciudad", 210, 60], ["carrera", 420, -50], ["esferas", 610, 60], ["montana", 800, -40], ["obra", 1000, 50], ["musica", 1190, -30]];
    Object.keys(ISLA).forEach(function (k) { esce.remove(ISLA[k].g); }); ISLA = {}; LET = []; capa.innerHTML = ""; ACT = -1;
    if (!(d.muni && d.of && d.req && d.planes && d.pry && d.quejaMes)) throw new Error("Al archivo le falta alguna de las hojas que usa este recorrido.");
    LUG.forEach(function (l) { var i = ISLA[l[0]] = E[l[0]](d, API); i.g.position.set(l[1], 0, l[2]); esce.add(i.g); });
    PAR = [{ i: ISLA.pais, h: "Amanece", cam: { r: 158, yaw: -.35, pitch: .42, y: 4 } }, { i: ISLA.pais, h: "Mañana" }, { i: ISLA.ciudad, h: "Mediodía" }, { i: ISLA.carrera, h: "Una de la tarde" }, { i: ISLA.esferas, h: "Media tarde" }, { i: ISLA.montana, h: "Última luz" }, { i: ISLA.obra, h: "Atardece" }, { i: ISLA.musica, h: "Noche" }, { i: ISLA.ciudad, h: "Medianoche", cam: { r: 78, yaw: .75, pitch: .34, y: 6 } }];
    pintaTarjetas(); D.body.classList.remove("sin-datos", "cargando"); D.body.classList.add("con-datos");
    $("puntos").innerHTML = ["Inicio", "El país", "La ciudad", "La carrera", "Las esferas", "La montaña", "La obra", "La música", "Cierre"].map(function (t, k) { return '<button aria-label="' + t + '"><span>' + t + "</span></button>"; }).join(""); Array.prototype.forEach.call($("puntos").children, function (b, k) { b.onclick = function () { ve(k); }; });
    medir();
  }
  function sonido(v) { S.poner(v); $("b-son").setAttribute("aria-pressed", v); $("b-son").classList.toggle("on", v); $("b-son").title = v ? "Quitar el sonido" : "Poner el sonido"; if (v) S.fondo(ACT); }
  $("b-son").onclick = function () { sonido(!S.si()); };
  $("b-con").onclick = function () { sonido(true); ve(1); }; $("b-sin").onclick = function () { ve(1); };
  var ANTES = performance.now(), CUA = [], CAL = 0;
  function cuadro(ah) {
    requestAnimationFrame(cuadro); var dt = Math.min(.05, (ah - ANTES) / 1000), t = ah / 1000; CUA.push(ah - ANTES); ANTES = ah; if (D.hidden) return;
    if (PAR.length) { lee(); parada(); var i = PAR[ACT].i; VCAM += ((ISLA.esferas._cam || 0) - VCAM) * Math.min(1, dt * 3); i.tic(dt, t); [Math.floor(U), Math.ceil(U)].forEach(function (k) { if (PAR[k] && PAR[k].i !== i) PAR[k].i.tic(dt, t); }); ubica(dt); }
    else { cam.position.set(Math.sin(t * .04) * 60, 16, 120); cam.lookAt(0, 22, 0); cam.clearViewOffset(); }
    hora(t); if (PAR.length) letreros(); ren.render(esce, cam);
    /* si el equipo no da, se baja la nitidez y luego las sombras */
    if (CUA.length > 90) { CUA.sort(function (a, b) { return a - b; }); var md = CUA[45]; CUA = []; if (md > 30 && CAL < 4) { CAL++; if (DPR > 1) DPR = 1; else if (CAL >= 3 && ren.shadowMap.enabled) { ren.shadowMap.enabled = false; sol.castShadow = false; esce.traverse(function (o) { if (o.material) [].concat(o.material).forEach(function (m) { m.needsUpdate = true; }); }); } else DPR = Math.max(.7, DPR - .15); ren.setPixelRatio(DPR); ren.setSize(innerWidth, innerHeight, false); } }
  }
  addEventListener("resize", medir); medir(); requestAnimationFrame(cuadro);

  var MD = window.MUNDO_DATOS;
  function pide(fn) { D.body.classList.add("cargando"); $("err").textContent = ""; return Promise.resolve().then(fn).then(function (r) { if (!DAT) D.body.classList.remove("cargando"); return r; }, function (e) { D.body.classList.remove("cargando"); var m = e && e.message || ""; if (e && e.name === "AbortError" || /abort|cancelado/i.test(m)) return; $("err").textContent = m === "permiso-denegado" ? "Hay que permitir la lectura del archivo para armar el recorrido." : m; }); }
  $("b-enl").onclick = function () { pide(MD.pedir); };
  pide(function () { return MD.iniciar(armar); }).then(function (r) { if (r && r.estado === "enlazado") { $("b-enl").textContent = "Abrir el recorrido"; $("b-enl").onclick = function () { pide(MD.actualizar); }; } });
  window.MUNDO = { ve: ve, isla: function () { return ISLA; }, u: function () { return U; }, datos: function () { return DAT; }, cam: cam, esce: esce, ren: ren, dpr: function () { return DPR; }, cua: function () { return CUA.slice(); }, vuela: vuela, esf: modoEsf, modoCam: function () { return VCAM; } };
})();
