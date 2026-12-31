/* ============================================================
   ESCENA · la oficina que se ve
   La sala se arma a la medida de cada oficina: tantos puestos y
   tándems como tenga. Cámara, cielo, calle, gente y tablero de
   turnos. No sabe de indicadores: solo muestra lo que el motor
   le cuenta.
   ============================================================ */
window.ESCENA = (function () {
  "use strict";
  var R = window.TRES, PI = Math.PI, lim = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var MAR = "#0B2E6F", TUR = "#00A6A5", CAR = "#AB1036", NAR = "#E65404", MOR = "#683065";

  /* ---------- acumulador de piezas: todo lo quieto queda en una sola malla ---------- */
  function Taller() {
    var g = [], C = new R.Color();
    function mete(q, c, x, y, z, ry, rx, rz) { if (rx) q.rotateX(rx); if (rz) q.rotateZ(rz); if (ry) q.rotateY(ry); q.translate(x, y, z); q = q.index ? q.toNonIndexed() : q; q.deleteAttribute("uv"); C.set(c); var n = q.attributes.position.count, a = new Float32Array(n * 3); for (var i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } q.setAttribute("color", new R.BufferAttribute(a, 3)); g.push(q); }
    return {
      caja: function (w, h, d, x, y, z, c, ry, rx) { mete(new R.BoxGeometry(w, h, d), c, x, y, z, ry, rx); },
      suave: function (w, h, d, x, y, z, c, ry, r, rx) { mete(new R.RoundedBoxGeometry(w, h, d, 2, r || Math.min(w, h, d) * .3), c, x, y, z, ry, rx); },
      cil: function (a, b, h, x, y, z, c, n, rx, rz) { mete(new R.CylinderGeometry(a, b, h, n || 14), c, x, y, z, 0, rx, rz); },
      bola: function (r, x, y, z, c, sy) { var s = new R.IcosahedronGeometry(r, 1); if (sy) s.scale(1, sy, 1); mete(s, c, x, y, z); },
      malla: function (mat, som) { if (!g.length) return new R.Group(); var m = new R.Mesh(R.mergeGeometries(g), mat); m.castShadow = som !== false; m.receiveShadow = true; return m; }
    };
  }
  function lienzo(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function textura(c) { var t = new R.CanvasTexture(c); t.colorSpace = R.SRGBColorSpace; t.anisotropy = 4; return t; }

  /* ---------- calidad: 3 alta, 2 media, 1 liviana, 0 plano ----------
     media y liviana usan un material más simple y la sombra de los muebles se calcula una sola vez */
  var NIVEL = 2;
  function Mat(o) { if (NIVEL > 2) return new R.MeshStandardMaterial(o); o = Object.assign({}, o); delete o.roughness; delete o.metalness; return new R.MeshLambertMaterial(o); }
  /* ---------- logo ---------- */
  var LOGO = { b: null, c: null }, ESPERA = [];
  [["b", "sim/logo-blanco.png"], ["c", "sim/logo.png"]].forEach(function (x) { var i = new Image(); i.onload = function () { LOGO[x[0]] = i; if (LOGO.b && LOGO.c) { ESPERA.forEach(function (f) { f(); }); ESPERA = []; } }; i.src = x[1]; });
  function conLogo(f) { if (LOGO.b && LOGO.c) f(); else ESPERA.push(f); }
  function ponLogo(g, cual, cx, cy, w) { var i = LOGO[cual], h = w * i.height / i.width; g.drawImage(i, cx - w / 2, cy - h / 2, w, h); }

  function crear(cv) {
    var ren = null; try { ren = new R.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" }); } catch (e) { NIVEL = 0; }
    if (ren) { ren.toneMapping = R.NeutralToneMapping; ren.toneMappingExposure = 1.0; ren.shadowMap.enabled = true; ren.shadowMap.type = R.PCFShadowMap; }
    var esc = new R.Scene(), cam = new R.PerspectiveCamera(32, 1, .1, 900), DPR = 1;
    if (ren) { var pm = new R.PMREMGenerator(ren); esc.environment = pm.fromScene(new R.RoomEnvironment(), .04).texture; esc.environmentIntensity = .3; pm.dispose(); }
    esc.fog = new R.Fog("#dfe9f2", 70, 260);
    var sol = new R.DirectionalLight("#fff", 2.6), hem = new R.HemisphereLight("#dfeafb", "#a99f8e", .8); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0005; sol.shadow.normalBias = .03; sol.shadow.radius = 4; esc.add(sol, sol.target, hem);
    var UC = { a: { value: new R.Color("#5d9be0") }, h: { value: new R.Color("#e6eff7") }, s: { value: new R.Color("#fff2d8") }, d: { value: new R.Vector3(0, 1, 0) } };
    var cielo = new R.Mesh(new R.SphereGeometry(600, 24, 16), new R.ShaderMaterial({ side: R.BackSide, depthWrite: false, fog: false, uniforms: UC, vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "uniform vec3 a,h,s,d; varying vec3 v; void main(){ vec3 q=normalize(v); float y=clamp(q.y*1.6,0.,1.); vec3 c=mix(h,a,pow(y,.7)); float k=max(dot(q,d),0.); c+=s*(pow(k,600.)*1.2+pow(k,18.)*.18); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}" })); esc.add(cielo);
    var G = window.GENTE.Gente(esc, 460), MV = Mat({ vertexColors: true, roughness: .62 }), MVB = Mat({ vertexColors: true, roughness: .9 });
    var veci = null, alla = null, SUCIO = 8, fuera = null, sala = null, Q = null, T0 = 0, HORA = 9, oyente = function () {};

    /* ==================== CALLE ==================== */
    var CARROS = [], piso = null;
    function calle(D) {
      if (fuera) esc.remove(fuera); fuera = new R.Group(); var t = Taller(), zc = D / 2, r = window.MotorSim.rng(41);
      var suelo = new R.Mesh(new R.PlaneGeometry(700, 700), Mat({ color: "#b4c4a8", roughness: 1 })); suelo.rotation.x = -PI / 2; suelo.position.y = -.16; suelo.receiveShadow = true; fuera.add(suelo);
      t.caja(150, .14, 5.2, 0, -.07, zc + 2.6, "#c9c4b8"); for (var i = -36; i <= 36; i++) t.caja(.03, .005, 5.2, i * 2, .001, zc + 2.6, "#b3ad9f");
      t.caja(150, .02, .18, 0, .004, zc + 5.12, "#b5b0a4"); t.caja(240, .06, 8, 0, -.12, zc + 9.2, "#5a626e"); for (i = -20; i <= 20; i++) t.caja(2.2, .01, .14, i * 5, -.083, zc + 9.2, "#e9e6da");
      for (i = 0; i < 9; i++) t.caja(.55, .012, 6.6, -4 + i, -.082, zc + 9.2, "#eceae2"); t.caja(150, .14, 4, 0, -.07, zc + 15.2, "#c9c4b8");
      var arb = function (x, z, k) { t.cil(.09 * k, .13 * k, 1.7 * k, x, .85 * k, z, "#7a5b43", 7); t.bola(.95 * k, x, 2.4 * k, z, "#6fa06c", 1.05); t.bola(.7 * k, x + .55 * k, 2.05 * k, z + .2, "#7fb07a"); t.bola(.62 * k, x - .5 * k, 2.15 * k, z - .25, "#5f9260"); };
      [-26, -17, 17, 26, 35, -35].forEach(function (x) { arb(x + r() * 2, zc + 4.3, .95 + r() * .3); }); for (i = 0; i < 10; i++) { var xa = -46 + i * 10 + r() * 4; if (Math.abs(xa) > 13) arb(xa, zc + 16.4, .9 + r() * .5); }
      fuera.add(t.malla(MVB)); t = Taller();
      /* manzanas vecinas, sin detalle: solo dan escala */
      var tono = ["#d8c7ad", "#b9c6d1", "#d9cfc0", "#c98f74", "#cfc2a8"];
      for (i = 0; i < 14; i++) { var h = 3.2 + r() * 6, w = 7 + r() * 5, x = -72 + i * 11; t.caja(w, h, 9, x, h / 2 - .1, zc + 24, tono[i % 5]); for (var p = 0; p < Math.floor(h / 2.2); p++) for (var k = 0; k < 3; k++) t.caja(1.1, 1, .06, x - w / 3.2 + k * w / 3.2, 1.3 + p * 2.1, zc + 19.48, "#9fb2c4"); }
      alla = t.malla(MVB); alla.visible = NIVEL > 1; fuera.add(alla); t = Taller();
      for (i = 0; i < 12; i++) { h = 3 + r() * 5; x = -78 + i * 14; if (Math.abs(x) < 34) continue; t.caja(11, h, 12, x, h / 2 - .1, -2 + r() * 4, tono[(i + 2) % 5]); }
      for (i = 0; i < 12; i++) { h = 3 + r() * 7; t.caja(10, h, 9, -70 + i * 13, h / 2 - .1, -D / 2 - 24 - r() * 6, tono[(i + 1) % 5]); }
      veci = t.malla(MVB); veci.visible = NIVEL > 1; fuera.add(veci); CARROS = [];
      [["#f2f0ea", 1], [NAR, -1], ["#8fa6bd", 1], [TUR, -1]].forEach(function (c, j) {
        var q = Taller(), bus = j === 3, L = bus ? 7 : 3.9, H = bus ? 2.3 : .62; q.suave(L, H, 1.75, 0, H / 2 + .3, 0, c[0], 0, .16); if (!bus) q.suave(2, .55, 1.5, -.15, 1.15, 0, "#2c3a4c", 0, .2); else q.caja(L * .9, .75, 1.79, 0, 1.75, 0, "#2c3a4c"); [-L * .31, L * .31].forEach(function (x) { [-.8, .8].forEach(function (z) { q.cil(.31, .31, .2, x, .3, z, "#1c2027", 14, PI / 2); }); });
        var m = q.malla(MV); m.position.set(-60 + j * 34, -.09, zc + 9.2 + c[1] * 1.95); m.userData = { v: c[1] * (bus ? 6 : 8 + j) }; fuera.add(m); CARROS.push(m);
      });
      esc.add(fuera);
    }

    /* ==================== SALA ==================== */
    /* modelo de la sede: el hecho a mano, si lo que se pide cabe en él, o el que sale de su ficha (oficinas.js) */
    function real(o) {
      var r = (window.OFICINAS_3D || {})[window.DatosSim.llave(o.nombre || "")]; if (r && o.nombre && (r.puestos ? o.puestos <= r.puestos.length && o.tandems <= r.sillas.length : Math.max(1, o.puestos) * 2.15 + 1.6 <= r.W && o.tandems <= r.filas * 4)) return r;
      return window.SEDE_CHICA(o);
    }
    /* sala pequeña: cada mueble en su lugar */
    function planoSede(r, o) {
      var W = r.W, D = r.D, S = { W: W, D: D, z0: -D / 2, zD: 0, zE: 0, zH: D / 2, px: r.puerta.x, dx: .24, hub: r.centro, puestos: [], sillas: [], tand: [], pie: [], fila: [] }, i, j;
      for (i = 0; i < Math.max(1, o.puestos); i++) { var p = r.puestos[i], L = p.lado; S.puestos.push(L ? { x: p.x, z: p.z, lado: L, modulo: p.modulo, ax: p.x + L * .78, az: p.z, cx: p.x - L * .85, cz: p.z } : { x: p.x, z: p.z, lado: 0, modulo: p.modulo, ax: p.x, az: p.z - .78, cx: p.x, cz: p.z + .85 }); }
      for (i = 0; i < o.tandems; i++) { var q = r.sillas[i], a = q[2], f = [Math.sin(a), Math.cos(a)]; S.tand.push([q[0], q[1], a]); for (j = -1; j <= 1; j++) { var x = q[0] + f[1] * j * .6, z = q[1] - f[0] * j * .6; S.sillas.push({ x: x, z: z, gx: x + f[0] * .6, gz: z + f[1] * .6, yaw: a, i: S.sillas.length, a: null }); } }
      for (z = -D / 2 + .5; z < D / 2 - .45; z += .66) for (x = -W / 2 + .5; x < W / 2 - .4; x += .66) {
        if (S.sillas.some(function (s) { return Math.hypot(s.x - x, s.z - z) < .7 || Math.hypot(s.gx - x, s.gz - z) < .3; }) || S.puestos.some(function (p) { return Math.abs(p.x - x) < 1.45 && Math.abs(p.z - z) < 1.15; }) || (r.cosas || []).some(function (c) { return Math.hypot(c[1] - x, c[2] - z) < .55; }) || (Math.abs(x - S.px) < .75 && z > r.centro[1] - .2)) continue; S.pie.push({ x: x, z: z, a: null }); }
      S.pie.sort(function (a, b) { return Math.hypot(b.x - S.puestos[0].cx, b.z - S.puestos[0].cz) - Math.hypot(a.x - S.puestos[0].cx, a.z - S.puestos[0].cz); }); return S;
    }
    function filaAfuera(S) { var LF = Math.floor((S.W / 2 + 7 + S.px) / .62); for (var r = 0; r < 5; r++) for (var i = 0; i < LF; i++) S.fila.push({ x: S.px - (S.dx > .4 ? 1.5 : 1.0) - (r % 2 ? LF - 1 - i : i) * .62, z: S.D / 2 + .85 + r * .78, a: null }); return S; }
    function plano(o) {
      var fijo = real(o), S0 = fijo && fijo.puestos ? planoSede(fijo, o) : null; if (S0) { S0.real = fijo; return filaAfuera(S0); }
      var pa = fijo ? fijo.pasillo || 0 : 0;
      var n = Math.max(1, o.puestos), T = o.tandems, paso = 2.15, mej = null;
      for (var b = n <= 9 ? n : Math.ceil(n * .34); b <= Math.min(n, 13); b++) for (var m = 1; m <= 6; m++) {   /* busca la sala más compacta y proporcionada */
        var la = n - b, f = T ? Math.ceil(T / (2 * m)) : 0, w = Math.max(b * paso + 1.6 + (la ? 4.6 : 0), 2 * (m * 2.02 + 1.0 + (la ? 3.4 : .8)), 8.6), d = Math.max(8.9, 4.75 + f * 1.36 + 4.3, la ? 4.2 + Math.ceil(la / 2) * 2.25 + 2.4 : 0), c = w * d * (1 + Math.pow(Math.max(0, Math.abs(w / d - 1.42) - .18), 2) * 1.6);
        if (!mej || c < mej.c - .01) mej = { c: c, m: m, f: f, W: w, D: d, nb: b, la: la };
      }
      if (fijo) mej = { m: 2, f: Math.ceil(T / 4), W: fijo.W, D: fijo.D, nb: n, la: 0 };
      var nb = mej.nb, lados = mej.la;
      var W = mej.W, D = mej.D, z0 = -D / 2, S = { W: W, D: D, z0: z0, zD: z0 + 3.55, zE: D / 2 - (pa ? pa + .3 : 3.7), zH: D / 2 - pa, px: 0, dx: .45, real: fijo, puestos: [], sillas: [], tand: [], pie: [], fila: [] };
      for (var i = 0; i < nb; i++) { var x = (i - (nb - 1) / 2) * paso; S.puestos.push({ x: x, z: z0 + 1.7, ry: 0, ax: x, az: z0 + .92, cx: x, cz: z0 + 2.55 }); }
      for (i = 0; i < lados; i++) { var iz = i % 2 === 0 ? -1 : 1, z = z0 + 4.5 + Math.floor(i / 2) * 2.25; S.puestos.push({ x: iz * (W / 2 - 1.7), z: z, ry: -iz * PI / 2 + (iz > 0 ? PI : PI), lado: iz, ax: iz * (W / 2 - .92), az: z, cx: iz * (W / 2 - 2.55), cz: z }); }
      for (var q = 0, k = 0; q < T; q++) { var fi = Math.floor(q / (2 * mej.m)), co = q % (2 * mej.m), sg = co % 2 ? 1 : -1, cc = Math.floor(co / 2), xx = sg * (1.05 + .98 + cc * 2.02), zz = z0 + 4.85 + fi * 1.36; S.tand.push([xx, zz]); for (var j = -1; j <= 1; j++, k++) S.sillas.push({ x: xx + j * .6, z: zz + .02, gx: xx + j * .6, gz: zz - .62, yaw: PI, f: fi, i: k, a: null }); }
      var zF = pa ? S.zH + .1 : D / 2; for (var zz2 = zF - .75; zz2 > zF - (pa ? 1.3 : 3.5); zz2 -= .72) { for (x = 3.1; x < W / 2 - .45; x += .72) S.pie.push({ x: x, z: zz2, a: null }); for (x = -3.7; x > -W / 2 + .45; x -= .72) S.pie.push({ x: x, z: zz2, a: null }); }
      if (!fijo) S.real = window.SEDE_GRANDE(o, S);
      S.pie = S.pie.filter(function (a) { return !(S.real.cosas || []).some(function (c) { return Math.hypot(c[1] - a.x, c[2] - a.z) < .62; }); }); S.pie.sort(function (a, b) { return Math.abs(a.x) + (D / 2 - a.z) * .4 - Math.abs(b.x) - (D / 2 - b.z) * .4; });
      return filaAfuera(S);
    }
    function pared(t, x0, z0, x1, z1, h, c, vent) { /* pared recta con ventanas opcionales */
      var L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ux = (x1 - x0) / L, uz = (z1 - z0) / L;
      if (!vent) { t.caja(L, h, .16, cx, h / 2, cz, c, ry); return; }
      t.caja(L, .85, .16, cx, .425, cz, c, ry); t.caja(L, .45, .16, cx, h - .225, cz, c, ry); var n = Math.max(2, Math.round(L / 2.6)); for (var i = 0; i <= n; i++) { var p = (i / n - .5) * L, w = i === 0 || i === n ? .5 : .3; p = lim(p, -L / 2 + w / 2, L / 2 - w / 2); t.caja(w, h, .16, cx + ux * p, h / 2, cz + uz * p, c, ry); }
      t.caja(L, .06, .3, cx, .88, cz, "#ffffff", ry);
    }
    var PAREDES = [];
    function mata(t, x, z, k) { t.cil(.2 * k, .15 * k, .42 * k, x, .21 * k, z, "#efeae0", 10); for (var j = 0; j < 7; j++) { var a = j * .9, q = .2 * k; t.suave(.11 * k, .72 * k, .03, x + Math.cos(a) * q, .72 * k, z + Math.sin(a) * q, j % 2 ? "#4f8f5d" : "#69a874", -a, .014, .28); } }
    /* letrero con texto: fondo azul de la fachada o letras sueltas sobre el muro */
    function letrero(w, h, b, x, y, z, ry, suelto) {      /* suelto: el logo solo, sobre el muro ("b" en blanco, "c" a color) */
      var c = lienzo(1024, Math.round(1024 * h / w)), g = c.getContext("2d"), H0 = c.height, tx = textura(c);
      conLogo(function () {
        if (suelto) ponLogo(g, suelto, 512, H0 / 2, Math.min(1000, H0 * .96 * LOGO.b.width / LOGO.b.height));
        else {
          g.fillStyle = "#17357f"; g.fillRect(0, 0, 1024, H0); var lw = Math.min(b ? 560 : 900, H0 * .74 * LOGO.b.width / LOGO.b.height); ponLogo(g, "b", b ? 1000 - lw / 2 : 512, H0 * .53, lw);
          if (b) { var li = b.split("|"), t = Math.min(H0 * .3, 96), an = 960 - lw; g.fillStyle = "#fff"; g.textBaseline = "middle"; g.textAlign = "left"; do { g.font = "600 " + Math.round(t) + "px Outfit, sans-serif"; t *= .93; } while (Math.max.apply(0, li.map(function (q) { return g.measureText(q).width; })) > an - 40 && t > 12); li.forEach(function (q, k) { g.fillText(q, 52, H0 / 2 + (k - (li.length - 1) / 2) * t * 1.2); }); g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(30, H0 * .24, 4, H0 * .52); }
        }
        tx.needsUpdate = true; SUCIO = 3;
      });
      var m = new R.Mesh(new R.PlaneGeometry(w, h), Mat({ map: tx, roughness: .6, transparent: !!suelto })); m.position.set(x, y, z); m.rotation.y = ry || 0; return m;
    }
    function lamina(w, h, x, y, z, ry, f) { var c = lienzo(256, Math.round(256 * h / w)), g = c.getContext("2d"), tx = textura(c); conLogo(function () { f(g, 256, c.height); tx.needsUpdate = true; SUCIO = 3; }); var m = new R.Mesh(new R.PlaneGeometry(w, h), Mat({ map: tx, roughness: .7, side: R.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; return m; }
    /* detalles de la sede: [qué, x, z, …] */
    var COSAS = {
      columna: function (t, gr, k) { t.cil(.19, .19, 2.95, k[1], 1.47, k[2], "#f1efe9", 20); },
      pendon: function (t, gr, k) { gr.add(lamina(.86, 1.95, k[1], 1.06, k[2], k[3], function (g, w, h) { g.fillStyle = k[4]; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.2)"; g.beginPath(); g.arc(w * .75, h * .52, w * .42, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.14)"; g.beginPath(); g.arc(w * .2, h * .8, w * .5, 0, 7); g.fill(); ponLogo(g, "b", w / 2, h * .14, w * .72); })); t.caja(.92, .05, .2, k[1], .05, k[2], "#b9c0c8", k[3]); },
      afiche: function (t, gr, k) { gr.add(lamina(.8, 1.15, k[1], k[3], k[2] + .03, k[4], function (g, w, h) { g.fillStyle = k[5]; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(w * .5, h * .3, w * .36, h * .13, 0, 0, 7); g.fill(); g.fillStyle = "#c2183c"; g.fillRect(w * .15, h * .78, w * .7, h * .08); })); },
      cartelera: function (t, gr, k) { var ry = k[4], n = [Math.sin(ry), Math.cos(ry)]; t.suave(1.16, .82, .04, k[1], k[3], k[2], "#c3c9d0", ry, .015); gr.add(lamina(1.08, .74, k[1] + n[0] * .03, k[3], k[2] + n[1] * .03, ry, function (g, w, h) { g.fillStyle = k[5]; g.fillRect(0, 0, w, h); g.fillStyle = "#4a8fe0"; g.fillRect(0, 0, w, h * .16); g.fillStyle = "#f7f8fa"; [[.08, .28], [.38, .24], [.68, .3], [.1, .64], [.42, .62], [.7, .66]].forEach(function (p) { g.fillRect(w * p[0], h * p[1], w * .22, h * .26); }); })); },
      camilla: function (t, gr, k) { var ry = k[3], n = [Math.sin(ry), Math.cos(ry)]; t.suave(.44, 1.8, .07, k[1], 1.0, k[2], "#e8541e", ry, .03); t.suave(.5, .3, .2, k[1] + n[0] * .12, 1.25, k[2] + n[1] * .12, "#a3172e", ry, .06); [.6, 1.5].forEach(function (y) { t.caja(.46, .05, .09, k[1], y, k[2], "#1d2128", ry); }); },
      extintor: function (t, gr, k) { t.cil(.085, .085, .46, k[1], .27, k[2], "#eceef0", 14); t.cil(.03, .05, .1, k[1], .55, k[2], "#20242b", 10); },
      ecologico: function (t, gr, k) { var ry = k[3], c = Math.cos(ry), z = Math.sin(ry), n = [z, c]; [["#f0f1f2", -.42], ["#1f8a45", 0], ["#2b2e33", .42]].forEach(function (b) { t.suave(.36, .5, .34, k[1] + c * b[1] + n[0] * .06, .34, k[2] - z * b[1] + n[1] * .06, b[0], ry, .05); }); t.caja(1.3, .24, .04, k[1] - n[0] * .1, .9, k[2] - n[1] * .1, "#2c9a4b", ry); [-.62, .62].forEach(function (u) { t.caja(.04, .98, .04, k[1] + c * u - n[0] * .1, .5, k[2] - z * u - n[1] * .1, "#20242b", ry); }); },
      ventilador: function (t, gr, k) { var m = new R.Mesh(new R.TorusGeometry(.26, .022, 8, 26), MV); var g = m.geometry, a = new Float32Array(g.attributes.position.count * 3).fill(.55); g.setAttribute("color", new R.BufferAttribute(a, 3)); m.position.set(k[1], .33, k[2]); m.rotation.y = k[3]; gr.add(m); t.cil(.06, .06, .12, k[1], .33, k[2], "#8d97a4", 12, PI / 2); t.caja(.4, .04, .3, k[1], .03, k[2], "#6b7480", k[3]); },
      puertaInt: function (t, gr, k) { t.caja(.95, 2.15, .07, k[1], 1.08, k[2], k[4], k[3]); },
      mata: function (t, gr, k) { mata(t, k[1], k[2], k[3] || 1); },
      senal: function (t, gr, k) { t.caja(.4, .16, .03, k[1], k[3], k[2], "#0f7a4a", k[4]); }
    };
    function ladrillo(w, h) { var c = lienzo(512, 256), g = c.getContext("2d"), r = window.MotorSim.rng(5); g.fillStyle = "#3b2416"; g.fillRect(0, 0, 512, 256); for (var i = 0; i < 8; i++) for (var j = -1; j < 9; j++) { g.fillStyle = ["#a8683c", "#8f5230", "#b87845", "#7d4527", "#9c5f38"][Math.floor(r() * 5)]; g.fillRect(j * 64 + (i % 2 ? 32 : 0) + 2, i * 32 + 2, 60, 28); } var x = textura(c); x.wrapS = x.wrapT = 1000; x.repeat.set(w / 2, h / 1.05); return x; }
    /* muros, fachada y vecinos de la sede */
    function murosReales(r, hoja, W, D, H) {
      var mu = r.muros, f = r.fachada, px = r.puerta.x, pw = r.puerta.w, pasa = r.pasillo || 0;
      hoja(0, -1, function (q, gr) { q.caja(W + .32, H, .16, 0, H / 2, -D / 2 - .08, mu.fondo); if (mu.zocalo) { q.caja(W + .1, 1.02, .02, 0, .51, -D / 2 + .012, "#23478c"); q.caja(W + .1, .07, .03, 0, 1.05, -D / 2 + .016, TUR); } if (mu.cenefa) q.caja(W * .7, .62, .02, 0, 2.3, -D / 2 + .012, "#2f7fd6");
        var pan = !Q.hub && !/^PAA/.test(Q.o.tipo || ""), lw = Q.hub ? 1.7 : pan ? 1.9 : 2.4, lx = pan ? -W / 2 + Math.max(1.5, W * .16) : r.logo ? 1.2 : 0; if (r.logoEn) lx = r.logoEn; gr.add(letrero(lw, lw * .36, "", lx, 2.32, -D / 2 + .03, 0, mu.oscuro ? "b" : "c")); });
      [[-1, mu.izq], [1, mu.der]].forEach(function (x) { hoja(x[0], 0, function (q, gr) { var la = x[1] === "ladrillo"; if (/^vent/.test(x[1])) return pared(q, x[0] * (W / 2 + .08), x[0] * -D / 2, x[0] * (W / 2 + .08), x[0] * D / 2, H, x[1].split(" ")[1], true); q.caja(D + .3, H, .16, x[0] * (W / 2 + .08), H / 2, 0, la ? "#efece4" : x[1], PI / 2); if (la) { var lh = D - pasa, m = new R.Mesh(new R.PlaneGeometry(lh, H), Mat({ map: ladrillo(lh, H), roughness: .9 })); m.position.set(x[0] * W / 2 - x[0] * .005, H / 2, -pasa / 2); m.rotation.y = -x[0] * PI / 2; gr.add(m); } }); });
      hoja(0, 1, function (q, gr) {
        var A = f.alto, z = D / 2 + .08, hu = [[px, pw, 0, 2.35, "puerta"]].concat(f.huecos || []).sort(function (a, b) { return a[0] - b[0]; }), x0 = -W / 2 - .15, NEG = "#1b1e24";
        hu.forEach(function (h) { var a = h[0] - h[1] / 2, b = h[0] + h[1] / 2; if (a > x0) q.caja(a - x0, A, .16, (a + x0) / 2, A / 2, z, f.color); if (h[2] > 0) q.caja(h[1], h[2], .16, h[0], h[2] / 2, z, f.color); q.caja(h[1], A - h[3], .16, h[0], (A + h[3]) / 2, z, f.color); x0 = b;
          var rejas = function (c, paso, n) { for (var u = a + paso / 2; u < b; u += paso) q.caja(.025, h[3] - h[2], .03, u, (h[2] + h[3]) / 2, z + .1, c); for (var i = 0; i <= n; i++) q.caja(h[1], .025, .03, h[0], h[2] + (h[3] - h[2]) * i / n, z + .1, c); };
          if (h[4] === "cortina") { q.caja(h[1], h[3], .05, h[0], h[3] / 2, z, "#9aa3ad"); for (var y9 = .15; y9 < h[3]; y9 += .2) q.caja(h[1], .03, .07, h[0], y9, z + .01, "#7f8892"); } if (h[4] === "madera") { q.caja(h[1], h[3] - h[2], .06, h[0], (h[2] + h[3]) / 2, z, "#7a4a2a"); [-.25, .25].forEach(function (u) { q.caja(h[1] * .36, (h[3] - h[2]) * .8, .08, h[0] + h[1] * u, (h[2] + h[3]) / 2, z + .01, "#8d5a35"); }); }
          if (/vidrio|^reja/.test(h[4])) { var v = new R.Mesh(new R.PlaneGeometry(h[1], h[3] - h[2]), Mat({ color: "#b9cdd6", transparent: true, opacity: .32, roughness: .1, depthWrite: false, side: R.DoubleSide })); v.position.set(h[0], (h[2] + h[3]) / 2, z); gr.add(v); }
          if (h[4] === "vidrio") { q.caja(.05, h[3] - h[2], .1, a, (h[2] + h[3]) / 2, z, "#4a5563"); q.caja(.05, h[3] - h[2], .1, b, (h[2] + h[3]) / 2, z, "#4a5563"); q.caja(h[1], .05, .1, h[0], h[3], z, "#4a5563"); q.caja(h[1], .3, .02, h[0], 1.15, z + .03, "#7fb2e6"); } if (h[4] === "vidrio-reja") { rejas("#f7f7f4", .55, 8); q.caja(h[1] + .2, .06, .3, h[0], h[2] - .02, z + .05, "#ffffff"); } if (h[4] === "reja") rejas(NEG, .2, 5); if (h[4] === "porton") { q.caja(h[1], h[3], .06, h[0], h[3] / 2, z, "#262a31"); rejas(NEG, .22, 4); }
          if (h[4] === "puerta" && r.puerta.tipo === "reja") [-1, 1].forEach(function (s) { for (var i = 0; i <= 6; i++) q.caja(.03, 2.3, .03, h[0] + s * (h[1] / 2 - .03), 1.16, z - .12 - i * h[1] / 13, NEG); [.05, 1.15, 2.28].forEach(function (y) { q.caja(.03, .04, h[1] / 2, h[0] + s * (h[1] / 2 - .03), y, z - .12 - h[1] / 4, NEG); }); });
          if (h[4] === "puerta" && r.puerta.tipo === "madera") [-1, 1].forEach(function (s) { q.caja(.06, 2.3, h[1] * .46, h[0] + s * (h[1] / 2 - .03), 1.16, z - .1 - h[1] * .23, "#7a4a2a"); });
          if (h[4] === "puerta" && r.puerta.tipo === "blanca") q.caja(.05, 2.3, h[1] * .9, b - .04, 1.16, z - .1 - h[1] * .45, "#f7f7f4"); });
        if (x0 < W / 2 + .15) q.caja(W / 2 + .15 - x0, A, .16, (W / 2 + .15 + x0) / 2, A / 2, z, f.color); if (f.zoc) [-1, 1].forEach(function (s) { q.caja(.3, A, .2, s * (W / 2), A / 2, z + .03, f.zoc); }); if (f.zocV) { q.caja(.32, A, .2, W / 2, A / 2, z + .03, f.zocV); q.caja(W + .3, .16, .22, 0, 2.52, z + .02, f.zocV); q.caja(.28, A, .2, px - pw / 2 - .16, A / 2, z + .03, f.zocV); }
        for (var i = 0; i < (f.calados || 0); i++) { var cx = -W / 2 + .5 + i * (W - 2.6) / (f.calados - 1); if (Math.abs(cx - f.letrero[0]) < f.letrero[2] / 2 + .2) continue; q.caja(.34, .3, .18, cx, A - .42, z, "#8f948f"); q.caja(.34, .05, .19, cx, A - .42, z, f.color); q.caja(.05, .3, .19, cx, A - .42, z, f.color); }
        var L = f.letrero; q.caja(L[2] + .06, L[3] + .06, .14, L[0], L[1], z + .14, "#122a66"); var le9 = letrero(L[2], L[3], L[4], L[0], L[1], z + .22, 0); gr.add(le9); Q.letra = le9;
      });
      /* solo se ven desde la calle: techo, segundo piso y vecinos */
      var e = Q.ext = new R.Group(), t = Taller(), A = f.alto; t.caja(W + .3, .14, D + .2, 0, A + .07, 0, "#b9a48c"); if (f.piso2) t.caja(W + .3, 3, .3, 0, A + 1.6, D / 2 - .1, f.piso2); [-3.1, 0, 3.1].forEach(function (x) { if (f.piso2) { t.caja(1.2, 1.9, .1, x, A + 1.7, D / 2 + .08, "#5c4a3c"); t.caja(1.5, .06, .4, x, A + .72, D / 2 + .22, "#1b1e24"); } });
      if (f.teja) { t.caja(W + .9, .1, 1.5, 0, A + .42, D / 2 + .35, "#a5492f", 0, .5); for (var x9 = -W / 2; x9 <= W / 2 + .3; x9 += .45) t.caja(.1, .07, 1.5, x9, A + .48, D / 2 + .35, "#8c3a24", 0, .5); }
      if (f.baranda) [-1, 1].forEach(function (s) { var l = W / 2 - 1.5; if (l > .8) { [.45, .85].forEach(function (y) { t.caja(l, .05, .05, s * (1.6 + l / 2), y, D / 2 + 1.5, "#cfd6de"); }); for (var u = 0; u <= l; u += 1.1) t.caja(.05, .85, .05, s * (1.6 + u), .43, D / 2 + 1.5, "#cfd6de"); } });
      (f.vecinos || []).forEach(function (v, i) { var s = i ? 1 : -1, w = 7; t.caja(w, v[2], 6, s * (W / 2 + w / 2 + .16), v[2] / 2, D / 2 - 2.92, v[0]); t.caja(w, 1.1, .06, s * (W / 2 + w / 2 + .16), .55, D / 2 + .1, v[1]); t.caja(1.05, 2.1, .07, s * (W / 2 + 2.2), 1.05, D / 2 + .12, "#4b3a2e"); t.caja(1.3, 1.1, .07, s * (W / 2 + 4.8), 1.65, D / 2 + .1, "#7f8b93"); });
      if (f.portal) { t.caja(W + 10, .1, 2.6, 0, A + .1, D / 2 + 1.3, "#c9c2b4"); [-W / 2 - .3, W / 2 + .3].forEach(function (x) { t.cil(.13, .13, A, x, A / 2, D / 2 + 2.3, f.portal, 14); t.caja(.5, .18, .5, x, A - .05, D / 2 + 2.3, f.portal); t.caja(.42, .3, .42, x, .15, D / 2 + 2.3, f.portal); }); }
      e.add(t.malla(MVB)); e.visible = false; sala.add(e);
      var p = Taller(); if (f.rampa) p.caja(f.rampa[1], .02, 1.5, f.rampa[0], .02, D / 2 + .95, "#1c6fd0"); if (f.anden) p.caja(W + 2, .012, 2.4, 0, .006, D / 2 + 1.3, f.anden); sala.add(p.malla(MVB, false)); if (f.rampa) sala.add(lamina(.8, .8, f.rampa[0], .036, D / 2 + .95, 0, function (g, w, h) { g.fillStyle = "#1c6fd0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 16; g.lineCap = "round"; g.beginPath(); g.arc(118, 158, 52, .1, 4.4); g.moveTo(112, 80); g.lineTo(120, 140); g.lineTo(172, 140); g.lineTo(196, 200); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(108, 50, 17, 0, 7); g.fill(); }));
      if (f.rampa) sala.children[sala.children.length - 1].rotation.set(-PI / 2, 0, 0);
    }
    function oficina(o) {
      var guarda = Q; if (sala) { esc.remove(sala); sala.traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); }
      G.vacia(); Q = plano(o); Q.o = o; sala = new R.Group(); esc.add(sala); PAREDES = [];
      if (!guarda || guarda.D !== Q.D) calle(Q.D);
      var W = Q.W, D = Q.D, H = 2.95, t = Taller(), i;
      /* piso */
      var rl = Q.real, PI0 = rl.piso, est = rl.modulo, SI = rl.silla || "a", chico = !!Q.hub, conTurno = !/^PAA/.test(o.tipo || "");
      var c = lienzo(256, 256), g = c.getContext("2d"); g.fillStyle = PI0.j; g.fillRect(0, 0, 256, 256); [[0, 0], [128, 0], [0, 128], [128, 128]].forEach(function (p, j) { g.fillStyle = j === 0 || j === 3 ? PI0.a : PI0.b; var q = 3; g.fillRect(p[0] + q, p[1] + q, 128 - q * 2, 128 - q * 2); });
      if (PI0.rombo) { g.fillStyle = PI0.j; [[64, 64], [192, 192]].forEach(function (p) { g.save(); g.translate(p[0], p[1]); g.rotate(PI / 4); g.fillRect(-20, -20, 40, 40); g.fillStyle = PI0.a; g.fillRect(-13, -13, 26, 26); g.restore(); g.fillStyle = PI0.j; }); }
      var tx = textura(c); tx.wrapS = tx.wrapT = 1000; tx.repeat.set(W / PI0.s, D / PI0.s);
      piso = new R.Mesh(new R.PlaneGeometry(W, D), Mat({ map: tx, roughness: .42, metalness: 0 })); piso.rotation.x = -PI / 2; piso.position.y = .002; piso.receiveShadow = true; sala.add(piso);
      t.caja(W + .3, .14, D + .3, 0, -.075, 0, "#a59f92");
      /* franja guía del pasillo y tapete */
      if (rl.gen && !chico) t.caja(2.2, .014, 1, 0, .008, D / 2 - .85, "#39414d");
      /* puestos */
      Q.puestos.forEach(function (p, k) {
        var L = p.lado || 0, m = function (dx, dz) { return L ? [p.x + L * -dz, p.z + dx] : [p.x + dx, p.z + dz]; }, ry = L ? PI / 2 : 0, a;
        var az9 = (p.modulo || est) === "azul", hy = az9 ? .27 : 0;
        if (az9) {      /* mostrador azul de los puntos de atención */
          a = m(0, .12); t.suave(1.36, .05, .74, a[0], 1.02, a[1], "#2f5fd0", ry, .02); a = m(0, .2); t.suave(1.2, .94, .44, a[0], .52, a[1], "#17357f", ry, .1); t.suave(1.34, .07, .62, a[0], .05, a[1], "#2f5fd0", ry, .03); a = m(-.42, .16); t.suave(.3, .26, .26, a[0], 1.17, a[1], "#1f8fd0", ry, .07);
        } else {        /* módulo de oficina: cubierta azul, frente gris y división con marco blanco */
          var FR = { gris: "#b9b6ae", rojo: "#b9b6ae", madera: "#b67a42", blanco: "#eef0f1", negro: "#3a3f47", ventanilla: "#cfd3d6" }[p.modulo || est] || "#b9b6ae", TA = est === "blanco" ? "#f4f5f6" : est === "negro" ? "#22262c" : "#3b84d8";
          a = m(0, 0); t.suave(1.72, .05, .8, a[0], .745, a[1], TA, ry, .02); a = m(0, .3); t.caja(1.7, .62, .05, a[0], .4, a[1], FR, ry); t.caja(1.74, .1, .07, a[0], .05, a[1], "#e3e6e8", ry); a = m(0, .37); t.caja(1.72, .06, .22, a[0], 1.0, a[1], TA, ry); a = m(0, .3); t.caja(1.7, .24, .04, a[0], .87, a[1], FR, ry);
          [-.88, .88].forEach(function (u) { a = m(u, -.02); t.caja(.05, .78, 1.0, a[0], .39, a[1], "#d9dcde", ry); t.caja(.03, .42, .84, a[0], 1.0, a[1], "#dbe7ea", ry); t.caja(.06, .05, 1.0, a[0], 1.235, a[1], "#eceef0", ry); a = m(u, .47); t.caja(.06, 1.24, .05, a[0], .62, a[1], "#eceef0", ry); a = m(u, -.5); t.caja(.06, 1.24, .05, a[0], .62, a[1], "#eceef0", ry); });
          if (est === "rojo" && k % 2 === 0) { a = m(.98, .4); t.caja(.26, .72, .06, a[0], .4, a[1], "#d8232a", ry); }
          if (est === "ventanilla") { a = m(0, .32); t.caja(1.68, .7, .02, a[0], 1.4, a[1], "#cfe2ea", ry); }
        }
        a = m(.38, -.08); t.caja(.05, .22, .05, a[0], .88 + hy, a[1], "#39424f", ry); t.suave(.58, .36, .035, a[0], 1.1 + hy, a[1], "#262e3a", ry, .012); a = m(.34, .0 - .3); t.caja(.42, .02, .15, a[0], .796 + hy * .3, a[1], "#dfe3e8", ry); if (!az9) { a = m(-.5, .02); t.suave(.3, .1, .26, a[0], .83, a[1], "#eceff2", ry, .03); }
        /* sillas */
        a = m(0, -.72); t.cil(.05, .05, .4, a[0], .24, a[1], "#4a5563", 8); t.suave(.5, .09, .48, a[0], .47, a[1], "#2f3b4b", ry, .04); a = m(0, -.98); t.suave(.46, .55, .07, a[0], .85, a[1], "#2f3b4b", ry, .035);
        a = m(0, .85); [-.17, .17].forEach(function (u) { var b = m(u, .85); t.caja(.04, .43, .36, b[0], .215, b[1], "#8b95a2", ry); }); t.suave(.48, .07, .46, a[0], .46, a[1], "#2a45bf", ry, .03); a = m(0, 1.1); t.suave(.46, .42, .05, a[0], .76, a[1], "#2a45bf", ry, .025);
      });
      /* tándems de tres sillas */
      Q.tand.forEach(function (p) { var a = p.length > 2 ? p[2] : PI, fx = Math.sin(a), fz = Math.cos(a), ry = a - PI, w = function (u, v) { return [p[0] - fz * u - fx * v, p[1] + fx * u - fz * v]; }, b = w(0, 0);
        t.caja(1.75, .05, .07, b[0], .36, b[1], "#8d97a4", ry); [-.62, .62].forEach(function (u) { b = w(u, 0); t.caja(.05, .36, .06, b[0], .18, b[1], "#20242b", ry); t.caja(.06, .03, .5, b[0], .018, b[1], "#20242b", ry); }); [-.9, .9].forEach(function (u) { b = w(u, .02); t.caja(.04, .04, .4, b[0], .63, b[1], "#20242b", ry); b = w(u, -.16); t.caja(.04, .27, .04, b[0], .5, b[1], "#20242b", ry); });
        var sc = SI === "x" ? (Q.tand.indexOf(p) % 2 ? "a" : "g") : SI, C2 = { a: ["#2a45bf", "#2440b4"], g: ["#a3abb4", "#949da7"], n: ["#2c3037", "#24282e"], w: ["#f1f1ee", "#e6e6e2"], c: ["#2f8fe0", "#2a80cc"] }[sc] || ["#2a45bf", "#2440b4"];
        [-.6, 0, .6].forEach(function (u) { b = w(u, 0); t.suave(.53, sc === "g" ? .035 : .06, .47, b[0], .425, b[1], C2[0], ry, .015); b = w(u, .25); t.suave(.53, .46, sc === "g" ? .03 : .05, b[0], .72, b[1], C2[1], ry, .014, .16); }); });
      /* entrada: dispensador de turnos, matas, afiches */
      Q.atril = null; if (conTurno && chico) { var sd = Q.puestos[0].x > 0 && Q.puestos.length < 2 ? -1 : 1, dx9 = rl.gen ? Q.px + sd * (rl.puerta.w / 2 + .45) : -2.45; t.suave(.4, 1.0, .3, dx9, .5, rl.gen ? D / 2 - .34 : Q.zH - .75, "#eef0f2", 0, .04); t.suave(.46, .34, .06, dx9, 1.2, (rl.gen ? D / 2 - .34 : Q.zH - .75) - .03, "#1b2431", PI, .02, -.22); Q.atril = [dx9, (rl.gen ? D / 2 - .34 : Q.zH - .75) - .62, 0]; }
      else if (conTurno) { var tz = Q.zH - (rl.gen ? 1.7 : .75); t.suave(.5, 1.0, .36, -2.45, .5, tz, "#eef0f2", .5, .04); t.suave(.62, .42, .07, -2.42, 1.22, tz + .03, "#1b2431", .5, .02, -.22); Q.atril = [-2.13, tz + .62, PI + .5]; }
      if (Q.atril) Q.pie = Q.pie.filter(function (s) { return Math.hypot(s.x - Q.atril[0], s.z - Q.atril[1]) > .75; }); Q.atL = -1;
      (rl.cosas || []).forEach(function (k) { COSAS[k[0]](t, sala, k); });
      if (rl && rl.pasillo) { var bw9 = W / 2 - 1.5, lz = rl.pasillo; [-1, 1].forEach(function (u) { t.caja(bw9, 1.05, lz - .1, u * (1.5 + bw9 / 2), .52, D / 2 - lz / 2, "#e9e5db"); }); }
      sala.add(t.malla(MV));
      /* paredes: la que estorba a la cámara se baja sola */
      var hoja = function (nx, nz, f) { var gr = new R.Group(), q = Taller(); f(q, gr); gr.add(q.malla(MVB)); gr.userData = { nx: nx, nz: nz, e: 1 }; sala.add(gr); PAREDES.push(gr); return gr; };
      Q.ext = null; Q.hojas = []; Q.puerta = 0;
      murosReales(rl, hoja, W, D, H);
      if (rl.gen && !chico) {      /* puerta corrediza */
        var pw9 = rl.puerta.w / 2; Q.hojas = [-1, 1].map(function (s) { var gq = new R.Group(), v = new R.Mesh(new R.BoxGeometry(pw9, 2.3, .03), Mat({ color: "#bfe0ea", transparent: true, opacity: .38, depthWrite: false })), q = Taller(); q.caja(pw9, .07, .06, 0, 1.13, 0, "#5b6675"); q.caja(pw9, .07, .06, 0, -1.13, 0, "#5b6675"); q.caja(.05, 2.3, .06, -s * (pw9 / 2 - .03), 0, 0, "#5b6675"); gq.add(v, q.malla(MVB, false)); gq.position.set(s * pw9 / 2, 1.17, D / 2 + .02); gq.userData = { s: s, w: pw9 }; sala.add(gq); return gq; });
      }
      /* puerta cerrada con su aviso */
      Q.cierre = new R.Group(); var cw = rl.puerta.w; if (!Q.hojas.length) { var cp = Taller(); cp.caja(cw, 2.3, .05, Q.px, 1.16, D / 2 + .02, "#dfe5ea"); [-1, 1].forEach(function (s) { cp.caja(.05, 2.3, .08, Q.px + s * cw / 2, 1.16, D / 2 + .02, "#5b6675"); }); Q.cierre.add(cp.malla(MVB)); }
      Q.cc = lienzo(384, 192); Q.ct = textura(Q.cc); Q.ctx = ""; var ca9 = new R.Mesh(new R.PlaneGeometry(.92, .46), new R.MeshBasicMaterial({ map: Q.ct, toneMapped: false, side: R.DoubleSide })); ca9.position.set(Q.px, 1.62, D / 2 + .12); Q.cierre.add(ca9); Q.cierre.visible = false; sala.add(Q.cierre);
      var fondo = PAREDES[0];
      /* pantallas de los puestos y números */
      var np = Q.puestos.length; Q.pant = new R.InstancedMesh(new R.PlaneGeometry(.53, .31), new R.MeshBasicMaterial({ toneMapped: false }), np); var MM = new R.Matrix4(), QQ = new R.Quaternion(), EE = new R.Euler(), VV = new R.Vector3(), UU = new R.Vector3(1, 1, 1);
      var lc = lienzo(1024, Math.ceil(np / 8) * 64); Q.lc = lc; Q.lt = textura(lc); Q.lv = []; Q.pant.setColorAt(0, new R.Color("#000"));
      Q.puestos.forEach(function (p, k) {
        var L = p.lado || 0, m = function (dx, dz) { return L ? [p.x + L * -dz, p.z + dx] : [p.x + dx, p.z + dz]; }, a = m(.38, -.101); EE.set(0, L ? (L > 0 ? PI / 2 : -PI / 2) : PI, 0); QQ.setFromEuler(EE); VV.set(a[0], 1.1 + ((p.modulo || est) === "azul" ? .27 : 0), a[1]); MM.compose(VV, QQ, UU); Q.pant.setMatrixAt(k, MM);
        var ge = new R.PlaneGeometry(.98, .36), uv = ge.attributes.uv, f = Math.ceil(np / 8), u0 = (k % 8) / 8, v0 = 1 - (Math.floor(k / 8) + 1) / f; for (var j = 0; j < 4; j++) uv.setXY(j, u0 + uv.getX(j) / 8, v0 + uv.getY(j) / f);
        var le = new R.Mesh(ge, new R.MeshBasicMaterial({ map: Q.lt, side: R.DoubleSide, toneMapped: false })); a = m(0, .1); le.position.set(a[0], 1.92, a[1]); le.rotation.y = L ? -L * PI / 2 : 0; sala.add(le); Q.lv.push("");
      });
      sala.add(Q.pant); var po = Taller(); Q.puestos.forEach(function (p) { var L = p.lado || 0, m = function (dx, dz) { return L ? [p.x + L * -dz, p.z + dx] : [p.x + dx, p.z + dz]; }, a = m(-.44, .08); po.caja(.03, 1.16, .03, a[0], 1.35, a[1], "#8d97a4"); a = m(.44, .08); po.caja(.03, 1.16, .03, a[0], 1.35, a[1], "#8d97a4"); }); sala.add(po.malla(MV));
      /* tablero de turnos */
      var bw = chico ? 1.75 : lim(W * .26, 2.6, 5), bh = bw * .4; Q.bc = lienzo(1000, 400); Q.bt = textura(Q.bc); var bo = new R.Mesh(new R.PlaneGeometry(bw, bh), new R.MeshBasicMaterial({ map: Q.bt, toneMapped: false })), ma = new R.Mesh(new R.BoxGeometry(bw + .1, bh + .1, .07), Mat({ color: "#111927", roughness: .4 })); var yb = Math.max(2.35 + bh / 2, H + .12 + bh / 2 - .5); var xb = 0; if (chico) { xb = Q.puestos.length > 1 ? -W / 2 + 1.05 : -Math.sign(Q.puestos[0].x || 1) * (W / 2 - 1.75); yb = 2.42; if (Q.puestos.length > 1) yb = 2.5; } ma.position.set(xb, yb, -D / 2 + .1); bo.position.set(xb, yb, -D / 2 + .14); if (conTurno) fondo.add(ma, bo);
      /* asesores y anfitrión */
      Q.ases = Q.puestos.map(function () { return null; }); if (o.anfitrion && !chico) { var an = G.nueva({ x: -3.15, z: Q.zH - (rl.gen ? 1.5 : .6), yaw: -.5, ropa: TUR, pant: MAR, fijo: true, rol: "anfitrion", r: window.MotorSim.rng(77) }); an.meta = .25; }
      Q.per = {}; Q.llam = []; Q.suel = []; PREV = {}; MAN = []; tablero(true); SUCIO = 10; if (ren) ren.shadowMap.needsUpdate = true;
      encuadra(); if (CAM.n !== "seguir") vista(CAM.n, true); luz(HORA, true); return Q;
    }

    /* ==================== TABLERO Y NÚMEROS ==================== */
    var OSC = false, tTab = 0, INFO = { hora: "", espera: "", estado: "", puerta: "" };
    function num(n) { return (n < 100 ? n < 10 ? "00" : "0" : "") + n; }
    function turno(p) { return (p.prio ? "P" : "") + num(p.turno); }
    function tablero(ya) {
      if (!Q || (!ya && T0 - tTab < .3)) return; tTab = T0; var g = Q.bc.getContext("2d"); g.fillStyle = "#071A45"; g.fillRect(0, 0, 1000, 400); g.fillStyle = TUR; g.fillRect(0, 0, 12, 400); g.textBaseline = "middle"; var F = "Outfit, sans-serif", L = Q.llam;
      if (INFO.alerta) { g.fillStyle = OSC ? "#05070b" : INFO.rojo ? CAR : MAR; g.fillRect(0, 0, 1000, 400); if (OSC) return void (Q.bt.needsUpdate = true); g.fillStyle = "#fff"; g.font = "700 78px " + F; g.textAlign = "center"; g.fillText(INFO.alerta, 500, 165); g.font = "500 46px " + F; g.fillText(INFO.detalle || "", 500, 265); }
      else {
        g.textAlign = "left"; g.fillStyle = "#8fb4e6"; g.font = "600 32px " + F; g.fillText("Turno", 48, 44); g.fillText("Puesto", 345, 44); g.fillStyle = "#fff"; g.font = "800 132px " + F; g.fillText(L[0] ? L[0][0] : "—", 44, 150); g.fillStyle = "#4fe3d6"; g.fillText(L[0] ? L[0][1] + 1 : "—", 341, 150);
        g.font = "600 46px " + F; for (var i = 1; i < 4; i++) { if (!L[i]) continue; g.fillStyle = "rgba(255,255,255," + (.85 - i * .17) + ")"; g.fillText(L[i][0], 48, 216 + i * 48 - 6); g.fillText(L[i][1] + 1, 345, 216 + i * 48 - 6); }
        g.fillStyle = "#0f2a63"; g.fillRect(500, 0, 500, 400); g.fillStyle = "#8fb4e6"; g.font = "600 32px " + F; g.fillText("Hora", 545, 44); g.fillText("Espera promedio", 545, 226); g.fillStyle = "#fff"; g.font = "700 84px " + F; g.fillText(INFO.hora || "—", 541, 124); g.fillStyle = INFO.color || "#fff"; g.fillText(INFO.espera || "—", 541, 312);
      }
      Q.bt.needsUpdate = true;
    }
    function rotulos(est) {
      var g = Q.lc.getContext("2d"), ca = false, C = new R.Color(), n = Q.puestos.length;
      for (var k = 0; k < n; k++) {
        var q = est.srv[k], sin = !q || (q.retiro && !q.p), aus = q && !q.p && TV < q.fuera, ap = q && k >= est.P.c, dif = q && q.p && q.p.dm, len = est.lento > 0, fa = est.falla > 0, pe9 = q && q.p && Q.per[q.p.id], qp = q && q.p && !(pe9 && pe9.avisa) ? q.p : null, va = pe9 && pe9.mov, bl = va && Math.floor(T0 * 3) % 2, v = sin || Q.cerr ? "x" : fa && !qp ? "f" : qp ? "" + num(qp.turno) : est.pausa ? "m" : aus ? "p" : "l", key = v + (fa ? "f" : "") + (OSC ? "o" : "") + (ap ? "a" : "") + (dif ? "d" : "") + (len ? "t" : "") + (bl ? "b" : "") + (sin && k < (INFO.c0 || 0) ? "v" : "");
        if (Q.lv[k] === key) continue; Q.lv[k] = key; ca = true; var x = (k % 8) * 128, y = Math.floor(k / 8) * 64; g.fillStyle = v === "x" ? "#aeb7c3" : fa ? CAR : v === "p" ? NAR : v === "m" ? "#8892a0" : dif ? MOR : len ? "#b36a00" : qp ? (bl ? "#1f63d6" : MAR) : TUR; g.fillRect(x, y, 128, 64); g.fillStyle = ap && v !== "x" ? TUR : "rgba(255,255,255,.22)"; g.fillRect(x, y, 34, 64); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 30px Outfit, sans-serif"; g.fillText(k + 1, x + 17, y + 34);
        var tx = v === "x" ? (sin && k < (INFO.c0 || 0) ? "Vacante" : "Cerrado") : v === "f" ? (OSC ? "Sin luz" : "Falla") : v === "p" ? "Ausente" : v === "m" ? "Almuerzo" : v === "l" ? (ap ? "Apoyo" : len ? "Lento" : "Libre") : turno(q.p); g.font = (/^P?\d/.test(tx) ? "700 38px" : "600 " + (tx.length > 7 ? 19 : 21) + "px") + " Outfit, sans-serif"; g.fillText(tx, x + 81, y + 34); var ido = aus || v === "m"; if (Q.cerr) sin = true;
        Q.pant.setColorAt(k, C.set(OSC ? "#05070b" : sin || ido ? "#141b26" : fa ? "#c0264b" : len ? "#e8a53a" : qp ? "#7fd8e6" : "#3b6fb8"));
      }
      if (ca) { Q.lt.needsUpdate = true; Q.pant.instanceColor.needsUpdate = true; }
    }

    /* ==================== LÓGICA DE LA GENTE ====================
       TV es el reloj de la escena, en minutos: el mismo del cálculo. Todo
       recorrido tiene hora de salida y de llegada en ese reloj, así que lo que
       se ve ocurre cuando el simulador dice que ocurre:
       · quien llega a las 8:05 cruza la puerta a las 8:05 (viene caminando desde antes)
       · quien es llamado camina al puesto y ahí se sienta
       · quien termina se levanta y sale por la puerta */
    var az = Math.random, TV = 0, XT = 0, VEL = 1, PREV = {}, MAN = [], tP = -1, CLARO = false;
    function rap(v) { return 1.5 + 1.1 * Math.sqrt(v); }                                /* metros por segundo de pantalla */
    function tarda(L) { return L / rap(VEL) * VEL; }                                     /* minutos del reloj que toma caminar L metros */
    function ir(a, pts, cb, tope) { var d = tarda(G.largo(a, pts)) * (.9 + az() * .2); if (tope !== undefined && d > tope) d = Math.max(0, tope); G.guia(a, pts, TV, TV + d, cb); a.mov.tope = tope === undefined ? Infinity : TV + tope; return d; }
    function umbral() { return [Q.px - Q.dx, Q.D / 2 + .5]; }
    function acera() { var la = az() < .5 ? -1 : 1; return { x: la * (Q.W / 2 + 6 + az() * 7), z: Q.D / 2 + 3.2 + az() * 1.5 }; }
    function lado(x) { return x < 0 ? -.45 : .45; }
    /* donde hay atril, lo primero es tomar el turno. Quien entra camina hasta el atril (en orden: cada uno
       espera a que el anterior termine), toma el papel y solo entonces sigue a su silla o al puesto. Si lo
       llaman antes, el llamado se anuncia cuando ya tiene el turno en la mano. */
    function turna(a, luego) {
      a.luego = luego; if (a.tkEn) return; a.tkEn = true; a.tkH = a.donde === "puesto" ? a.tkH : Infinity; var pa = VEL * 1.7 / rap(VEL), r = adentro(), T = Q.atril, d = tarda(G.largo(a, r.concat([T]))), lle = Math.min(Math.max(TV + d, Q.atL), TV + d + pa * 24), esp = lle - TV - d, s = esp > pa * .5 && a.z > Q.D / 2 ? Q.fila[Math.min(Q.fila.length - 1, Math.ceil(esp / pa) - 1)] : null; Q.atL = Math.max(Q.atL, lle) + pa;
      var paso = function (pts, t1, f) { G.guia(a, pts, TV, Math.max(TV, Math.min(t1, a.tkH)), f); a.mov.tope = Infinity; }, atril = function () { a.br = ""; paso(r.concat([[T[0], T[1], T[2]]]), Math.min(lle, a.tkH === Infinity ? lle : TV + (a.tkH - TV) * .7), function () { a.br = "toma"; a.sucia = 2; a.vx = Math.sin(T[2]); a.vz = Math.cos(T[2]); paso([[T[0], T[1], T[2]]], TV + pa, function () { conTurnoYa(a); }); }); };
      if (!s) return atril(); d = tarda(G.largo({ x: s.x, z: s.z }, r.concat([T])));      /* hay gente antes: espera en fila junto a la puerta */
      paso([[s.x, s.z, PI / 2]], Math.min(TV + tarda(Math.hypot(a.x - s.x, a.z - s.z)), lle - d), function () { a.vx = 1; a.vz = 0; paso([[s.x, s.z, PI / 2]], lle - d, atril); });
    }
    function conTurnoYa(a) { a.tk = true; a.tkEn = false; a.br = ""; if (a.avisa) { anuncia(a.avisa[0], a.avisa[1]); a.avisa = null; } var f = a.luego; a.luego = null; if (f) f(); }
    function falta(a) { return Q.atril && !a.tk; }
    function anuncia(p, k) { Q.llam.unshift([turno(p), k]); Q.llam.length = Math.min(4, Q.llam.length); oyente("llama", { p: p, k: k, x: Q.puestos[k] ? Q.puestos[k].x : 0 }); }
    /* los que vienen en camino, según el mismo sorteo de llegadas del cálculo */
    function camino(prev) {
      var u = umbral(), H = tarda(Q.W / 2 + 18) * 1.1, l = prev(H, 70), v = {}, d0 = Q.D / 2 + 1.7; l.forEach(function (q) {
        v[q[0]] = 1; var a = PREV[q[0]]; if (a) { if (Math.abs(a.ta - q[1]) > 1e-6) { a.ta = q[1]; G.guia(a, [[u[0] + (az() - .5) * .5, d0], u], TV, q[1], null); } return; } if (G.libres() < 40) return;
        var o = acera(), b = { x: o.x, z: o.z }, pts = [[u[0] + Math.sign(o.x - u[0]) * .8, d0], u], d = tarda(G.largo(b, pts)) * (.92 + az() * .16); if (q[1] - d > TV) return; a = G.nueva({ x: o.x, z: o.z, rol: "paso" }); if (!a) return; a.donde = "calle"; a.ta = q[1]; a.n = q[0]; if (q[2]) G.viste(a, q[0]); G.guia(a, pts, q[1] - d, q[1], null); PREV[q[0]] = a;
      });
      Object.keys(PREV).forEach(function (n) { if (v[n] || PREV[n].ta <= TV + 1e-6) return; pasaDeLargo(PREV[n]); delete PREV[n]; });
    }
    function pasaDeLargo(a) { var la = a.x < 0 ? -1 : 1; a.donde = "sale"; ir(a, [[la * (Q.W / 2 + 15), Q.D / 2 + 3.8 + az()]], function () { a.fin = true; }); }
    /* un grupo que llega junto: baja de un bus, o viene por la acera, y está en la puerta al cumplirse «m» minutos */
    var BUS = null;
    function grupo(n, m, bus, np) {
      if (!Q) return; var k = Math.min(n, 60, G.libres() - 60), i, u = umbral(), xb = Q.px - 3.4;
      if (bus) { if (!BUS) { var t = Taller(); t.suave(9, 2.7, 2.2, 0, 1.75, 0, "#f4f5f7", 0, .25); t.caja(8.7, .95, 2.24, 0, 2.15, 0, "#24344a"); t.caja(9.02, .3, 2.22, 0, 1.0, 0, TUR); [-2.9, 2.9].forEach(function (x) { [-.95, .95].forEach(function (z) { t.cil(.48, .48, .26, x, .48, z, "#1c2027", 14, PI / 2); }); }); BUS = t.malla(MV); esc.add(BUS); } BUS.visible = true; BUS.userData = { a: TV, b: TV + m, x: xb }; }
      for (i = 0; i < k; i++) { var o = bus ? { x: xb + (i % 2 ? 1.6 : -1.6) + az() * .5, z: Q.D / 2 + 5.6 } : acera(), a = G.nueva({ x: o.x, z: o.z, rol: "paso" }); if (!a) break; a.donde = "calle"; a.grupo = true; if (i < (np || 0)) { a.vn = 1000 + i * 13 + Math.floor(az() * 9); G.viste(a, a.vn); } var s0 = bus ? TV + m * (.34 + .3 * i / k) : TV; if (bus) a.oculta = 1; G.guia(a, [[u[0] + (az() - .5) * 2.6, Q.D / 2 + 1.5 + az() * 1.3], [u[0] + (az() - .5) * .9, u[1] + az() * .5]], s0, TV + m - az() * m * .05, null); MAN.push(a); }
    }
    function muevebus() { if (!BUS || !BUS.visible) return; var b = BUS.userData, u = (TV - b.a) / Math.max(.01, b.b - b.a), x = u < .3 ? b.x - Math.pow(1 - u / .3, 2) * 46 : u < 1.05 ? b.x : b.x + Math.pow(u - 1.05, 2) * 120; BUS.position.set(x, -.09, Q.D / 2 + 7); if (u > 1.9 || u < 0) BUS.visible = false; }
    function entra(p, est) {
      var a = p.man ? MAN.shift() : PREV[p.n], u = umbral(); if (!p.man) delete PREV[p.n];
      if (!a || !a.activa) { a = G.nueva({ x: u[0], z: u[1], rol: "afiliado" }); if (!a) return null; } else if (!p.man) { a.mov = null; a.x = u[0]; a.z = u[1]; } else { a.mov = null; a.oculta = 0; }
      a.rol = "afiliado"; a.p = p; a.donde = "puerta"; a.br = ""; a.marca = p.dm ? MOR : p.prio ? "#2f8fe0" : null; a.tk = false; a.tkEn = false; a.tkH = Infinity; a.luego = a.avisa = null; if (p.prio && !a.pr) G.viste(a, p.n || p.id); Q.per[p.id] = a; if (est.pausa || Q.cerr || hayFuera()) aFila(a); else ubica(a); return a;
    }
    /* de la calle a la sala y al revés, por la puerta */
    function adentro() { var x = Q.px - Q.dx, D2 = Q.D / 2, r = [[x, D2 + .5], [x, D2 - .7]]; if (Q.zH < D2 - 1) r.push([x, Q.zH - .4]); if (Q.hub) r.push(Q.hub.slice()); return r; }
    function afuera(a) { var x = Q.px + Q.dx, D2 = Q.D / 2, r = []; if (Q.hub) r.push(Q.hub.slice()); if (Q.zH < D2 - 1 && a.z < Q.zH) r.push([x, Q.zH - .3]); r.push([x, D2 - .6], [x, D2 + 1.1]); return r; }
    function lejos() { var la = az() < .5 ? -1 : 1; return [la * (Q.W / 2 + 9 + az() * 6), Q.D / 2 + 3.4 + az() * 1.2]; }
    function pasoSilla(s) { return Q.hub ? [[s.gx, s.gz], Q.hub.slice()] : [[s.gx, s.gz], [lado(s.x), s.gz]]; }
    function hayFuera() { return Q.fila[0].a; }
    function libera(a) { if (a.sit) { if (a.sit.a === a) a.sit.a = null; a.sit = null; } }
    function ubica(a) {
      if (!a.activa || a.donde === "puesto" || a.donde === "sale") return; var l = [], i;
      for (i = 0; i < Q.sillas.length && l.length < 9; i++) if (!Q.sillas[i].a) l.push(Q.sillas[i]);
      if (l.length) return aSilla(a, l[Math.floor(az() * l.length)]);
      for (i = 0; i < Q.pie.length; i++) if (!Q.pie[i].a) return aPie(a, Q.pie[i]); aFila(a);
    }
    function aSilla(a, s) { libera(a); a.sit = s; s.a = a; a.donde = "silla"; a.sm = 0; if (falta(a)) return turna(a, function () { aSilla(a, s); }); var r = [], al = lado(s.x); if (a.z > Q.D / 2) r = adentro(); if (!Q.hub) { if (a.z > Q.zE) r.push([al, Q.zE + .1]); r.push([al, s.gz]); } r.push([s.gx, s.gz], [s.x, s.z, s.yaw]); a.sm = 0; ir(a, r, function () { a.sm = 1; a.meta = s.yaw; a.br = az() < .42 ? "celular" : ""; }); }
    function aPie(a, s) { libera(a); a.sit = s; s.a = a; a.donde = "pie"; if (falta(a)) return turna(a, function () { aPie(a, s); }); var r = a.z > Q.D / 2 ? adentro() : []; r.push([s.x, s.z, PI + (az() - .5) * .7]); ir(a, r, function () { a.br = az() < .5 ? "celular" : ""; }); }
    function aFila(a) { for (var i = 0; i < Q.fila.length; i++) if (!Q.fila[i].a) { libera(a); var s = Q.fila[i]; a.sit = s; s.a = a; a.donde = "fuera"; var r = a.z < Q.D / 2 ? afuera(a) : []; r.push([s.x, s.z, PI / 2]); ir(a, r, function () { a.br = az() < .4 ? "celular" : ""; }); return; } a.donde = "fuera"; }
    /* camina al puesto en menos de un tercio de lo que dura su atención: siempre se le ve llegar, sentarse y ser atendido */
    function aPuesto(a, k, hasta) {
      var p = Q.puestos[k], r = []; if (!p) return; var en = a.donde, si = a.sit; libera(a); a.donde = "puesto"; a.br = ""; a.sm = 0; a.pk = k;
      if (falta(a)) { var li = TV + Math.max(0, hasta - TV) * .22, va = a.tkEn && a.mov; a.tkH = li; if (va) { if (a.mov.t1 > li) { var u9 = lim((TV - a.mov.t0) / (a.mov.t1 - a.mov.t0), 0, .999), d9 = Math.max(1e-6, li - TV) / (1 - u9); a.mov.t0 = TV - u9 * d9; a.mov.t1 = a.mov.t0 + d9; } a.luego = function () { aPuesto(a, k, hasta); }; } else turna(a, function () { aPuesto(a, k, hasta); }); return; }
      if (a.z > Q.D / 2) r = adentro(); if (Q.hub) { if (en === "silla" && si) r = r.concat(pasoSilla(si)); else if (a.z < Q.D / 2 && en !== "pie") r.push(Q.hub.slice()); }
      else { if (en === "silla" && si && a.s > .5) r = r.concat(pasoSilla(si)); else r.push([lado(p.x), Q.zE]); r.push([lado(p.x), Q.zD + .1]); if (p.lado) r.push([p.lado * (Q.W / 2 - 3.3), Q.zD + .1], [p.lado * (Q.W / 2 - 3.3), p.cz]); else r.push([p.cx, Q.zD - .1]); }
      r.push([p.cx, p.cz, p.lado ? p.lado * PI / 2 : PI]); ir(a, r, function () { a.sm = 1; a.meta = p.lado ? p.lado * PI / 2 : PI; }, Math.max(0, (hasta - TV) * .35));
    }
    function sale(a) {
      var r = [], p = Q.puestos[a.pk]; if (a.mov && a.donde === "puesto" && p) { a.mov = null; a.x = p.cx; a.z = p.cz; } var en = a.donde, si = a.sit; libera(a); a.donde = "sale"; a.br = ""; a.sm = 0; a.marca = null; a.luego = null; a.tkEn = false; a.tk = true;
      if (a.z < Q.D / 2) { if (Q.hub) { if (en === "silla" && si) r.push([si.gx, si.gz]); } else if (en === "puesto" && p) { if (p.lado) r.push([p.lado * (Q.W / 2 - 3.6), a.z], [p.lado * (Q.W / 2 - 3.6), Q.zD + .5]); else r.push([a.x, Q.zD]); r.push([.75, Q.zD + .5], [.75, Q.zE]); } else if (en === "silla" && si) r = pasoSilla(si); r = r.concat(afuera(a)); }
      r.push(lejos()); ir(a, r, function () { a.fin = true; });
    }
    /* completa sillas y puestos de pie con quien lleva más tiempo */
    var tR = 0;
    function releva(est) {
      if (T0 - tR < .2) return; tR = T0; var TO = VEL >= 10 ? 60 : 3, i, a, n = 0, li = Q.sillas.filter(function (s) { return !s.a; });
      if (li.length) for (i = 0; i < est.cola.length && li.length && n < TO; i++) { a = Q.per[est.cola[i].id]; if (a && a.donde === "pie" && !a.mov) { aSilla(a, li.shift()); n++; } }
      if (est.pausa || Q.cerr) return; n = 0;
      for (i = 0; i < est.cola.length && n < TO; i++) { a = Q.per[est.cola[i].id]; if (!a || a.donde !== "fuera") continue; if (li.length || Q.pie.some(function (s) { return !s.a; })) { libera(a); a.donde = "puerta"; ubica(a); li = Q.sillas.filter(function (s) { return !s.a; }); n++; } else break; }
      if (n) { var fu = est.cola.map(function (p) { return Q.per[p.id]; }).filter(function (x) { return x && x.donde === "fuera"; }); Q.fila.forEach(function (s) { s.a = null; }); fu.forEach(function (x, j) { var s = Q.fila[j]; if (!s) return; s.a = x; if (x.sit !== s) { x.sit = s; ir(x, [[s.x, s.z, PI / 2]]); } }); }
    }
    /* ---------- asesores: también entran y salen caminando ---------- */
    function rutaInt(p) { var sx = p.lado || (p.x < 0 ? -1 : 1), x = sx * (Q.W / 2 - .32); return p.lado ? [[x, Q.z0 + .34], [x, p.az]] : [[x, Q.z0 + .34], [p.ax, Q.z0 + .34]]; }       /* por detrás de los puestos */
    function rutaCalle(p) { var r = adentro(), sx = p.x < 0 ? -1 : 1; if (Q.hub) { r.push([p.x - sx * .98, p.z + .9], [p.x - sx * .98, p.z - .6]); return r; } var x = sx * (Q.W / 2 - .4); r.push([lado(p.x), Q.zE], [lado(p.x), Q.zD + .2], [x, Q.zD], [x, Q.z0 + .34], [p.ax, Q.z0 + .34]); return r; }
    function nuevoAses(p, k, x, z, ap) { var a = G.nueva({ x: x, z: z, rol: "asesor", ropa: ap ? TUR : "#f3f6fa", pant: MAR, fijo: true, r: window.MotorSim.rng(k * 13 + 3) }); if (a) { a.pk = k; a.ap = ap; } return a; }
    function sentado(a, p) { a.x = p.ax; a.z = p.az; a.mov = null; a.sm = 1; a.meta = p.lado ? -p.lado * PI / 2 : 0; a.donde = "puesto"; }
    function asesores(est, ya) {
      for (var k = 0; k < Q.puestos.length; k++) {
        var q = est.srv[k], a = Q.ases[k], p = Q.puestos[k], ap = k >= est.P.c, esta = q && !(q.retiro && !q.p), aus = esta && !q.p && TV < q.fuera, alm = esta && !q.p && est.pausa, hay = esta && !aus && !alm, vuelve = aus ? q.fuera : est.reabre;
        if (a && a.fin) { G.quita(a); a = Q.ases[k] = null; }
        if (ya) { if (a) G.quita(a); a = Q.ases[k] = null; if (hay) { a = Q.ases[k] = nuevoAses(p, k, p.ax, p.az, ap); if (a) { sentado(a, p); a.s = 1; a.yaw = a.meta; } } continue; }
        if (hay && !a) { var r0 = rutaInt(p); a = Q.ases[k] = ap ? nuevoAses(p, k, umbral()[0], umbral()[1], true) : nuevoAses(p, k, r0[0][0], r0[0][1], false); if (a) { a.donde = "va"; (function (b, pp) { ir(b, (ap ? rutaCalle(pp) : rutaInt(pp)).concat([[pp.ax, pp.az]]), function () { sentado(b, pp); }, ap ? 2 : 1); })(a, p); } }
        else if (!hay && a && a.donde !== "sale") { a.donde = "sale"; a.sm = 0; a.br = ""; (function (b, pp, calle) { ir(b, calle ? rutaCalle(pp).reverse().concat([lejos()]) : rutaInt(pp).reverse(), function () { b.fin = true; }); })(a, p, !esta); }
        else if (!hay && !a && (aus || alm) && VEL > 0) { var d = tarda(G.largo({ x: rutaInt(p)[0][0], z: rutaInt(p)[0][1] }, rutaInt(p).concat([[p.ax, p.az]]))); if (vuelve - TV <= d && vuelve > TV) { a = Q.ases[k] = nuevoAses(p, k, rutaInt(p)[0][0], rutaInt(p)[0][1], false); if (a) { a.donde = "vuelve"; (function (b, pp) { G.guia(b, rutaInt(pp).concat([[pp.ax, pp.az]]), TV, vuelve, function () { sentado(b, pp); }); })(a, p); } } }
        else if (hay && a && a.donde === "sale") { (function (b, pp) { b.donde = "va"; ir(b, [[pp.ax, pp.az]], function () { sentado(b, pp); }, 1); })(a, p); }
        if (a && a.donde === "puesto") a.br = q && q.p && !(est.falla > 0) && Q.per[q.p.id] && !Q.per[q.p.id].mov ? "tecla" : est.falla > 0 || (q && q.p) ? "" : "celular";
      }
    }
    /* apoyo que viene en camino: entra por la puerta y se sienta justo cuando empieza a atender */
    function apoyo(ks, m) { ks.forEach(function (k, i) { var p = Q.puestos[k]; if (!p || Q.ases[k]) return; var o = acera(), a = Q.ases[k] = nuevoAses(p, k, o.x, o.z, true); if (!a) return; a.donde = "va"; G.guia(a, rutaCalle(p).concat([[p.ax, p.az]]), TV, TV + m * (1 - i * .02), function () { sentado(a, p); }); }); }
    /* quien renuncia: se le ve salir a la calle cuando empieza el día */
    function renuncia(n) { var c = Q.puestos.length; for (var k = 0, h = 0; k < c && h < n; k++) if (!Q.ases[k]) { var p = Q.puestos[k], a = nuevoAses(p, k, p.ax, p.az, false); if (!a) return; h++; a.donde = "sale"; a.renuncia = true; Q.suel.push([a, p]); } }
    /* deja a todos en su sitio sin animación: al reiniciar o saltar de hora */
    function coloca(est) {
      G.lista.slice().forEach(function (a) { if (a.rol !== "anfitrion" && a.rol !== "asesor") G.quita(a); }); [Q.sillas, Q.pie, Q.fila].forEach(function (l) { l.forEach(function (s) { s.a = null; }); }); (Q.suel || []).forEach(function (x) { G.quita(x[0]); }); Q.suel = []; Q.per = {}; PREV = {}; MAN = []; if (BUS) BUS.visible = false; TV = est.t; XT = 0; tP = -1; SUCIO = 8; Q.cerr = est.t === 0 && !!est.P.dia; asesores(est, true);
      var pone = function (p, l, d) { var a = G.nueva({ x: l.x, z: l.z, p: p, rol: "afiliado" }); if (!a) return; a.sit = l; l.a = a; a.donde = d; a.s = a.sm = d === "silla" ? 1 : 0; a.yaw = a.meta = d === "fuera" ? PI / 2 : l.yaw !== undefined ? l.yaw : PI; a.br = az() < .4 ? "celular" : ""; a.marca = p.dm ? MOR : p.prio ? "#2f8fe0" : null; a.tk = d !== "fuera"; if (p.prio) G.viste(a, p.n || p.id); Q.per[p.id] = a; }, j = 0; Q.atL = -1;
      est.srv.forEach(function (q, k) { var p = Q.puestos[k]; if (!q.p || !p) return; if (Q.cerr) { if (Q.fila[j]) pone(q.p, Q.fila[j++], "fuera"); return; } var a = G.nueva({ x: p.cx, z: p.cz, p: q.p, rol: "afiliado" }); if (!a) return; a.donde = "puesto"; a.pk = k; a.s = a.sm = 1; a.yaw = a.meta = p.lado ? p.lado * PI / 2 : PI; a.marca = q.p.dm ? MOR : q.p.prio ? "#2f8fe0" : null; a.tk = true; if (q.p.prio) G.viste(a, q.p.n || q.p.id); Q.per[q.p.id] = a; });
      est.cola.forEach(function (p) { var n = Q.sillas.length, m = n + Q.pie.length, l = Q.cerr ? Q.fila[j] : j < n ? Q.sillas[j] : j < m ? Q.pie[j - n] : Q.fila[j - m], d = Q.cerr ? "fuera" : j < n ? "silla" : j < m ? "pie" : "fuera"; j++; if (l) pone(p, l, d); });
      Q.llam = []; if (!Q.cerr) est.srv.forEach(function (q, k) { if (q.p) Q.llam.push([turno(q.p), k, q.p.ini]); }); Q.llam.sort(function (a, b) { return b[2] - a[2]; }); Q.llam.length = Math.min(4, Q.llam.length); puertas(est); rotulos(est); tablero(true); if (CAM.n === "sala") vista("sala");
    }
    function colorEsp(w, pr) { return w > pr * 2 ? "#E0344F" : w > pr ? "#F0A021" : "#1FAE7A"; }
    /* puerta: cerrada antes de abrir, al mediodía y al final; se abre para el que pasa */
    function puertas(est, dt) {
      var cer = Q.cerr || est.pausa || est.cerrado, D2 = Q.D / 2, pasa = G.lista.some(function (a) { return a.mov && Math.abs(a.x - Q.px) < 1.5 && Math.abs(a.z - D2) < 1.7 && !(cer && a.donde === "calle"); }) ? 1 : 0; Q.puerta += (pasa - Q.puerta) * Math.min(1, (dt || 1) * 9);
      Q.hojas.forEach(function (h) { var w = h.userData.w; h.position.x = Q.px + h.userData.s * (w / 2 + Q.puerta * w * .92); }); Q.cierre.visible = cer && (Q.hojas.length > 0 || Q.puerta < .5);
      if (cer) { var tx = INFO.puerta || "Cerrado"; if (tx !== Q.ctx) { Q.ctx = tx; var g = Q.cc.getContext("2d"), l = tx.split("|"); g.fillStyle = CAR; g.fillRect(0, 0, 384, 192); g.strokeStyle = "#fff"; g.lineWidth = 6; g.strokeRect(10, 10, 364, 172); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 60px Outfit, sans-serif"; g.fillText(l[0], 192, l[1] ? 72 : 98); if (l[1]) { g.font = "500 34px Outfit, sans-serif"; g.fillText(l[1], 192, 134); } Q.ct.needsUpdate = true; } }
    }
    /* est: estado del cálculo; ev: lo que pasó en este cuadro; vel: minutos por segundo (0 en pausa); prev: quiénes vienen; fin: la jornada terminó y los últimos van saliendo */
    function sync(est, ev, dt, vel, prom, prev, fin) {
      if (!Q) return; var abre = false; if (vel > 0 && vel !== VEL) { var f0 = VEL / rap(VEL), f1 = vel / rap(vel); G.lista.forEach(function (a) { var m = a.mov; if (!m || a.donde === "calle") return; var u = lim((TV - m.t0) / (m.t1 - m.t0), 0, .999), d = Math.min((m.t1 - m.t0) * f1 / f0, m.tope ? Math.max(1e-6, (m.tope - TV) / (1 - u)) : Infinity); m.t0 = TV - u * d; m.t1 = m.t0 + d; }); VEL = vel; tP = -1; }
      if (fin) XT += dt * VEL; TV = est.t + XT; if (vel > 0 || ev.length) SUCIO = 3;
      if (vel > 0 && Q.cerr && est.t > 0) { Q.cerr = false; abre = true; (Q.suel || []).forEach(function (x) { ir(x[0], rutaCalle(x[1]).reverse().concat([lejos()]), function () { x[0].fin = true; }); }); Q.suel = []; oyente("abre"); }
      ev.forEach(function (e) {
        var a = e.p && Q.per[e.p.id];
        if (e.t === "llega") { if (!a) entra(e.p, est); }
        else if (e.t === "llama") { if (!a) a = entra(e.p, est); if (a) { if (falta(a)) a.avisa = [e.p, e.k]; aPuesto(a, e.k, e.h); if (!a.avisa) anuncia(e.p, e.k); } else anuncia(e.p, e.k); }
        else if (e.t === "ido" && a) { delete Q.per[e.p.id]; oyente("ido", a); sale(a); }
        else if (e.t === "fin" && a) { delete Q.per[e.p.id]; a.pk = e.k; if (a.avisa) { anuncia(a.avisa[0], a.avisa[1]); a.avisa = null; } if (a.donde !== "puesto") { a.donde = "puesto"; a.mov = a.mov || true; } sale(a); }
      });
      if (abre) est.srv.forEach(function (q, k) { var a = q.p && Q.per[q.p.id]; if (a && a.donde === "fuera") aPuesto(a, k, q.hasta); });
      if (vel > 0 || fin) { asesores(est); releva(est); if (prev && vel > 0 && !fin && (tP < 0 || T0 - tP > .12)) { tP = T0; camino(prev); } G.avanza(TV, dt); muevebus(); } else G.avanza(TV, 0);
      MAN.forEach(function (a) { if (a.oculta && a.mov && TV > a.mov.t0) a.oculta = 0; }); rotulos(est); tablero();
      for (var i = G.lista.length - 1; i >= 0; i--) { var a = G.lista[i]; if (a.fin && a.rol !== "asesor" || (a.fin && Q.ases[a.pk] !== a)) { if (CAM.a === a) deja(); G.quita(a); } }
      puertas(est, dt);
      G.pinta(dt, T0, function (a) { if (a.marcada) return "#ffffff"; return a.rol === "afiliado" && a.p && a.donde !== "sale" && a.donde !== "puesto" ? colorEsp(TV - a.p.a, prom) : null; });
    }
    /* ==================== CÁMARA ==================== */
    var CAM = { n: "sala", yaw: .62, pit: .7, r: 26, x: 0, y: .6, z: 0, Y: .62, P: .7, R: 26, X: 0, Z: 0, H: .6, a: null, ojos: false }, MAR4 = { l: 0, r: 0, t: 0, b: 0 }, VW = 1, VH = 1;
    function encuadra() {
      VW = cv.clientWidth || innerWidth; VH = cv.clientHeight || innerHeight; SUCIO = 5; if (ren) { ren.setPixelRatio(DPR); ren.setSize(VW, VH, false); } if (PLA) { var dp = Math.min(devicePixelRatio || 1, 1.5); PLA.width = Math.round(VW * dp); PLA.height = Math.round(VH * dp); } cam.aspect = VW / VH;
      var fr = CAM.ojos ? { l: 0, r: 0, t: 0, b: 0 } : MAR4; cam.setViewOffset(VW, VH, (fr.r - fr.l) / 2, (fr.b - fr.t) / 2, VW, VH); cam.updateProjectionMatrix();
    }
    function cabe(w, d, h, yaw, pit) { /* distancia para que la caja w·d·h quepa en el espacio libre */
      var lw = Math.max(260, VW - MAR4.l - MAR4.r), lh = Math.max(200, VH - MAR4.t - MAR4.b), tv = Math.tan(cam.fov * PI / 360), ty = tv * lh / VH, tx = tv * lw / VH, r = 4, c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
      [-1, 1].forEach(function (i) { [-1, 1].forEach(function (j) { [0, h].forEach(function (y) { var x = i * w / 2, z = j * d / 2, u = x * c - z * s, v0 = x * s + z * c, v = (y - .6) * cp - v0 * sp, de = v0 * cp + (y - .6) * sp; r = Math.max(r, Math.abs(u) / tx + de, Math.abs(v) / ty + de); }); }); }); return r * .99;
    }
    var VISTAS = { sala: { y: .62, p: .74 }, puestos: { y: PI, p: .5 }, entrada: { y: .3, p: .16 }, planta: { y: 0, p: 1.5 } };
    function vista(n, ya) {
      if (CAM.a) { CAM.a.marcada = false; CAM.a.oculta = 0; CAM.a = null; } var oj = CAM.ojos; CAM.ojos = false; cam.fov = 32; if (oj) encuadra(); CAM.n = n; if (n === "ruta") { var ru = window.RUTA_MARCO || { w: 60, d: 44 }; CAM.Y = .35; CAM.P = .8; CAM.X = CAM.Z = 0; CAM.H = .6; CAM.R = cabe(ru.w, ru.d, 3, CAM.Y, CAM.P); if (ya) { CAM.yaw = CAM.Y; CAM.pit = CAM.P; CAM.r = CAM.R; CAM.x = CAM.z = 0; } return; } if (!Q) return; var v = VISTAS[n] || VISTAS.sala, W = Q.W, D = Q.D; CAM.Y = v.y; CAM.P = v.p; CAM.X = 0; CAM.Z = 0; CAM.H = .6;
      if (n === "puestos") { CAM.Z = Q.z0 + 2.2; CAM.H = .9; CAM.Y = 0; CAM.P = .42; CAM.R = cabe(Math.min(W, 13), 4, 2.4, 0, .42); }
      else if (n === "entrada") { CAM.Z = D / 2; CAM.H = 1.5; CAM.X = Q.hub ? 0 : 0; CAM.R = cabe(Math.min(W + 1.5, 15), 2.4, 3.1, v.y, v.p); } else CAM.R = cabe(W + .4, D + (n === "planta" ? 3 : 1.6), n === "planta" ? 0 : 1.7, v.y, v.p); if (n === "sala" || n === "planta") CAM.Z = .5; if (n === "sala" && Q.cerr && Q.fila[0].a) { CAM.R = cabe(W + .4, D + 5, 1.7, v.y, v.p); CAM.Z = 1.9; }
      if (ya) { CAM.yaw = CAM.Y; CAM.pit = CAM.P; CAM.r = CAM.R; CAM.x = CAM.X; CAM.y = CAM.H; CAM.z = CAM.Z; }
    }
    function sigue(a, ojos) { if (CAM.a) { CAM.a.marcada = false; CAM.a.oculta = 0; } CAM.a = a; CAM.n = "seguir"; CAM.ojos = !!ojos; if (a) { a.marcada = !ojos; if (!ojos) { CAM.R = 7.5; CAM.P = .5; cam.fov = 32; } else { cam.fov = 62; CAM.vy = 0; CAM.vp = 0; } } encuadra(); }
    function deja() { vista("sala"); oyente("deja"); }
    var LK = new R.Vector3();
    function camara(dt) {
      var k = 1 - Math.exp(-dt * 4.2), a = CAM.a;
      if (a && CAM.ojos) { var alto = (a.s > .5 ? 1.18 : 1.58) * a.k, y = a.yaw + (CAM.vy || 0); if (cam.position.distanceTo(LK.set(a.x, alto, a.z)) > 3) cam.position.copy(LK); cam.position.lerp(LK, 1 - Math.exp(-dt * 12)); CAM.oy = CAM.oy === undefined ? y : CAM.oy + (((y - CAM.oy + PI) % (PI * 2) + PI * 2) % (PI * 2) - PI) * Math.min(1, dt * 5); cam.rotation.set(-.04 + (CAM.vp || 0), CAM.oy + PI, 0, "YXZ"); if (!a.oculta) a.oculta = 1; return; }
      CAM.oy = undefined; if (a) { CAM.X = a.x; CAM.Z = a.z; CAM.H = .95; }
      CAM.yaw += (CAM.Y - CAM.yaw) * k; CAM.pit += (CAM.P - CAM.pit) * k; CAM.r += (CAM.R - CAM.r) * k; CAM.x += (CAM.X - CAM.x) * k; CAM.y += (CAM.H - CAM.y) * k; CAM.z += (CAM.Z - CAM.z) * k; var cp = Math.cos(CAM.pit);
      cam.position.set(CAM.x + Math.sin(CAM.yaw) * cp * CAM.r, Math.max(.4, CAM.y + Math.sin(CAM.pit) * CAM.r), CAM.z + Math.cos(CAM.yaw) * cp * CAM.r); cam.lookAt(LK.set(CAM.x, CAM.y, CAM.z));
      if (Q.ext) Q.ext.visible = CAM.n === "entrada" && cam.position.z > Q.D / 2 && cam.position.y < 7; PAREDES.forEach(function (p) { var d = p.userData, v = (cam.position.x - (d.nx ? d.nx * Q.W / 2 : cam.position.x)) * d.nx + (cam.position.z - (d.nz ? d.nz * Q.D / 2 : cam.position.z)) * d.nz, m = v > .1 && CAM.n !== "entrada" ? (d.nz === 1 ? .34 : .3) : 1; d.e += (m - d.e) * Math.min(1, dt * 6); if (Math.abs(p.scale.y - d.e) > .002) SUCIO = 3; p.scale.y = d.e; if (d.nz === 1 && Q.letra) Q.letra.visible = d.e > .8; });
    }
    /* gestos */
    var ptr = {}, np = 0, ini = null, mov = 0;
    cv.addEventListener("pointerdown", function (e) { ptr[e.pointerId] = [e.clientX, e.clientY]; np = Object.keys(ptr).length; mov = 0; ini = np === 2 ? sep() : null; try { cv.setPointerCapture(e.pointerId); } catch (x) {} cv.classList.add("mano"); });
    function sep() { var k = Object.keys(ptr), a = ptr[k[0]], b = ptr[k[1]]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), r: CAM.R, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; }
    function pasea(dx, dy) { var k = CAM.r * .0011, c = Math.cos(CAM.yaw), s = Math.sin(CAM.yaw), ru = CAM.n === "ruta", lx = ru ? 45 : Q.W / 2 + 3, lz = ru ? 35 : Q.D / 2 + 4; CAM.X = lim(CAM.X - (dx * c + dy * s) * k, -lx, lx); CAM.Z = lim(CAM.Z + (dx * s - dy * c) * k, -lz, lz); }
    cv.addEventListener("pointermove", function (e) {
      var p = ptr[e.pointerId]; if (!p) return oyente("pasa", e); var dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr[e.pointerId] = [e.clientX, e.clientY]; mov += Math.abs(dx) + Math.abs(dy); if (!Q) return;
      if (np === 2 && ini) { var s = sep(); CAM.R = lim(ini.r * ini.d / Math.max(20, s.d), 3, 90); pasea(s.x - ini.x, s.y - ini.y); ini.x = s.x; ini.y = s.y; return; }
      if (CAM.ojos) { CAM.vy = lim((CAM.vy || 0) + dx * .005, -2.6, 2.6); CAM.vp = lim((CAM.vp || 0) + dy * .003, -.7, .6); return; }
      if (e.buttons === 2 || e.shiftKey) pasea(dx, dy); else { CAM.Y -= dx * .0055; CAM.P = lim(CAM.P + dy * .0042, .08, 1.52); }
    });
    function suelta(e) { if (!ptr[e.pointerId]) return; delete ptr[e.pointerId]; np = Object.keys(ptr).length; cv.classList.remove("mano"); if (mov < 6 && e.type === "pointerup") oyente("toca", e); }
    cv.addEventListener("pointerup", suelta); cv.addEventListener("pointercancel", suelta); cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    cv.addEventListener("wheel", function (e) { e.preventDefault(); if (!CAM.ojos) CAM.R = lim(CAM.R * Math.exp(e.deltaY * .0011), 3, 170); }, { passive: false });
    var V2 = new R.Vector3();
    /* de la sala a la pantalla, en la escena o en el plano */
    function proy(x, y, z) { if (!NIVEL) { var m = marco(); return { x: m.x + x * m.k, y: m.y + z * m.k - (y || 0) * 6, ve: true }; } V2.set(x, y, z).project(cam); return { x: (V2.x + 1) / 2 * VW, y: (1 - V2.y) / 2 * VH, ve: V2.z < 1 }; }
    function persona(e) { /* la persona más cercana al cursor, en píxeles */
      var b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, m = null, md = 30; G.lista.forEach(function (a) { var q = proy(a.x, a.s > .5 ? .95 : 1.1, a.z); if (!q.ve) return; var d = Math.hypot(q.x - x, (q.y - y) * .8); if (d < md) { md = d; m = a; } }); return m;
    }

    /* ==================== LUZ DEL DÍA ==================== */
    var C1 = new R.Color(), C2 = new R.Color(), uL = -1, uS = -9;
    function luz(h, ya) {
      HORA = h; if (!ya && Math.abs(h - uL) < .04) return; uL = h; if (ren && (ya || Math.abs(h - uS) > .35)) { uS = h; ren.shadowMap.needsUpdate = true; } var a = lim((h - 6) / 12, 0, 1), el = Math.sin(a * PI), az2 = -PI * .82 + a * PI * 1.02, W = Q ? Math.max(Q.W, Q.D) : 20;
      var y = Math.max(.24, el * 1.05), n = Math.hypot(Math.cos(az2), y, Math.sin(az2) * .5 + .42); UC.d.value.set(Math.cos(az2) / n, y / n, (Math.sin(az2) * -.5 + .42) / n).normalize(); sol.position.copy(UC.d.value).multiplyScalar(60); var c = 1 - Math.pow(el, .6);
      var su = NIVEL > 2 ? 1 : 1.06, he = NIVEL > 2 ? 1 : 2.3; sol.color.copy(C1.set("#fffaf0")).lerp(C2.set("#ffb46b"), c * .85); sol.intensity = (1.5 + el * 1.55) * su * (OSC ? .5 : 1); hem.intensity = (.42 + el * .3) * he * (OSC ? .5 : 1); SUCIO = 3; esc.environmentIntensity = OSC ? .1 : .3; UC.a.value.set("#4f93e2").lerp(C2.set("#5b6fae"), c * .8); UC.h.value.set("#e4eef7").lerp(C2.set("#ffcf9f"), c * .75); esc.fog.color.copy(UC.h.value); UC.s.value.copy(sol.color);
      var s = sol.shadow.camera, L = W * .5 + 9; if (s.right !== L) { s.left = s.bottom = -L; s.right = s.top = L; s.near = 5; s.far = 130; s.updateProjectionMatrix(); if (ren) ren.shadowMap.needsUpdate = true; }
    }

    /* ==================== CALIDAD ==================== */
    var tm = [], AUTO = true, NIT = { 3: [1.5, 1.2, 1], 2: [1.15, .95, .8], 1: [.9, .75, .6] }, NI = 0, PLA = null, TOT = 0;
    function supone() { if (!ren) return 0; var x = ren.getContext().getExtension("WEBGL_debug_renderer_info"), n = x ? String(ren.getContext().getParameter(x.UNMASKED_RENDERER_WEBGL)) : ""; if (/swiftshader|basic render|llvmpipe|software/i.test(n)) return 0; return /nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|arc\(tm\) [ab]\d|apple m\d/i.test(n) ? 3 : 2; }
    function nivel(n, auto) {
      if (!ren) n = 0; AUTO = !!auto; NIVEL = n; NI = 0; tm = []; TOT = 0; if (n) { DPR = Math.min(window.devicePixelRatio || 1, NIT[n][0]); MV = Mat({ vertexColors: true, roughness: .62 }); MVB = Mat({ vertexColors: true, roughness: .9 }); if (BUS) { esc.remove(BUS); BUS = null; } G.materiales(Mat, n === 3); sol.castShadow = n > 1; var ms = n === 3 ? 2048 : 1536; if (sol.shadow.mapSize.x !== ms) { sol.shadow.mapSize.set(ms, ms); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } } ren.shadowMap.autoUpdate = n === 3; }
      if (!n && !PLA) { PLA = lienzo(2, 2); PLA.id = "plano"; cv.parentNode.insertBefore(PLA, cv); } if (PLA) PLA.style.display = n ? "none" : "block"; cv.style.opacity = n ? "" : "0"; if (fuera) { esc.remove(fuera); fuera = null; } if (Q) { var o = Q.o; Q = Object.assign({}, Q, { D: -1 }); oficina(o); } luz(HORA, true); encuadra();
    }
    /* si el equipo no alcanza, primero baja la nitidez y luego el nivel; nunca cambia el cálculo */
    function mide(dt) {
      if (dt <= 0 || T0 < 2 || document.hidden) return; tm.push(dt); if (tm.length < 80) return; var m = tm.sort(function (a, b) { return a - b; })[40]; tm = []; TOT++;
      if (m > .0265) { if (NI < 2) { NI++; DPR = Math.min(window.devicePixelRatio || 1, NIT[NIVEL][NI]); encuadra(); } else if (AUTO && NIVEL > 0 && (NIVEL > 1 || m > .055)) { nivel(NIVEL - 1, true); oyente("nivel", NIVEL); } }
      else if (m < .0172 && NI > 0 && TOT < 4) { NI--; DPR = Math.min(window.devicePixelRatio || 1, NIT[NIVEL][NI]); encuadra(); }
    }
    /* ---------- plano: la misma sala vista desde arriba, para equipos sin gráficos ---------- */
    function marco() { var W = Q.W + 5, D = Q.D + 6.4, lw = Math.max(200, VW - MAR4.l - MAR4.r), lh = Math.max(160, VH - MAR4.t - MAR4.b), k = Math.min(lw / W, lh / D); return { k: k, x: MAR4.l + lw / 2, y: MAR4.t + lh / 2 - 2.1 * k }; }
    function planta() {
      var g = PLA.getContext("2d"), dp = PLA.width / VW; g.setTransform(dp, 0, 0, dp, 0, 0); g.fillStyle = OSC ? "#7d8794" : "#dfe6ee"; g.fillRect(0, 0, VW, VH); if (CAM.n === "ruta") return oyente("plano", { g: g, w: VW, h: VH, m: MAR4 }); if (!Q) return; var m = marco(), k = m.k, X = function (x) { return m.x + x * k; }, Z = function (z) { return m.y + z * k; }, caja = function (x, z, w, d, c, r, ry) { g.save(); g.translate(X(x), Z(z)); g.rotate(-(ry || 0)); g.fillStyle = c; g.beginPath(); g.roundRect(-w * k / 2, -d * k / 2, w * k, d * k, (r || 0) * k); g.fill(); g.restore(); }, W = Q.W, D = Q.D;
      g.fillStyle = "#c9c4b8"; g.fillRect(0, Z(D / 2), VW, 4.6 * k); g.fillStyle = "#5a626e"; g.fillRect(0, Z(D / 2 + 4.6), VW, VH); caja(0, 0, W + .36, D + .36, "#8794a6", .1); caja(0, 0, W, D, Q.real.piso.a, 0); caja(0, -D / 2 + .12, W, .24, Q.real.muros.fondo, 0); var ce = Q.cierre.visible; caja(Q.px, D / 2 + .09, Q.real.puerta.w, .24, ce ? CAR : Q.real.piso.a, 0);
      Q.tand.forEach(function (p) { caja(p[0], p[1], 1.75, .5, "#5f78d6", .1, p.length > 2 ? p[2] : 0); }); Q.puestos.forEach(function (p, i) { var q = Q.lv[i] || ""; caja(p.x, p.z, 1.75, .8, q.charAt(0) === "x" ? "#aeb7c3" : /^.*f/.test(q) ? CAR : q.charAt(0) === "p" ? NAR : q.charAt(0) === "l" ? TUR : MAR, .1, p.lado ? PI / 2 : 0); });
      g.textAlign = "center"; g.textBaseline = "middle"; G.lista.forEach(function (a) { if (a.oculta === 1 || a.oculta === 2) return; var c = a.rol === "asesor" ? (a.ap ? TUR : "#fff") : a.rol === "anfitrion" ? TUR : a.tono && a.p && a.donde !== "puesto" && a.donde !== "sale" ? a.tono : a.ropa; g.fillStyle = "rgba(13,33,71,.22)"; g.beginPath(); g.arc(X(a.x) + 1.5, Z(a.z) + 2, .27 * k, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(X(a.x), Z(a.z), .26 * k, 0, 7); g.fill(); g.lineWidth = a.marcada ? 3 : 1.4; g.strokeStyle = a.marcada ? "#fff" : a.marca || "#0D2147"; g.stroke(); });
      g.font = "700 " + Math.max(11, Math.min(17, .5 * k)) + "px Outfit, sans-serif"; g.fillStyle = "#fff"; Q.puestos.forEach(function (p, i) { var t = (Q.lv[i] || "").match(/^\d+/); g.fillText(t ? t[0] : i + 1, X(p.x), Z(p.z)); });
    }
    /* ==================== CUADRO ==================== */
    function cuadro(dt, anda) {
      T0 += dt; if (Q) { var c0 = cam.position.x + cam.position.y * 3 + cam.position.z * 7 + cam.rotation.y * 50; camara(dt); if (Math.abs(cam.position.x + cam.position.y * 3 + cam.position.z * 7 + cam.rotation.y * 50 - c0) > .003) SUCIO = 3; }
      if (!NIVEL) { if (anda || SUCIO > 0) { SUCIO--; planta(); } return; }
      CARROS.forEach(function (c) { if (NIVEL < 2) { c.visible = false; return; } if (anda) c.position.x += c.userData.v * dt; if (Math.abs(c.position.x) > 90) c.position.x = -90 * Math.sign(c.userData.v); c.visible = !(BUS && BUS.visible && Math.abs(c.position.x - BUS.position.x) < 12) && (CAM.ojos || (cam.position.distanceTo(c.position) > 17 && Math.abs(cam.position.z - c.position.z) > 5)); });
      if (!anda && SUCIO <= 0) return; SUCIO--; esc.fog.near = Math.max(70, CAM.r * 1.35); esc.fog.far = esc.fog.near * 3.6; if (alla) alla.visible = NIVEL > 1 && cam.position.z < Q.D / 2 + 17; cielo.position.copy(cam.position); ren.render(esc, cam); if (anda) mide(dt);
    }
    return {
      esc: esc, cam: cam, ren: ren, G: G, oficina: oficina, coloca: coloca, sync: sync, cuadro: cuadro, vista: vista, sigue: sigue, deja: deja, persona: persona, luz: luz, CAM: CAM,
      margenes: function (m) { MAR4 = m; encuadra(); if (CAM.n !== "seguir") vista(CAM.n); }, medir: function () { encuadra(); if (CAM.n !== "seguir") vista(CAM.n); },
      sinLuz: function (v) { if (v === OSC) return; OSC = v; luz(HORA, true); tablero(true); }, punto: function (a, alto) { return proy(a.x, (a.s > .5 ? 1.55 : 2.05) + (alto || 0), a.z); }, proy: proy, info: function (o) { var c = o.alerta !== INFO.alerta; INFO = o; if (c) tablero(true); }, plano: function () { return Q; }, oye: function (f) { oyente = f; },
      mostrar: function (v) { if (sala) sala.visible = v; if (fuera) fuera.visible = v; G.visible(v); }, colorEsp: colorEsp, Taller: Taller, sol: sol, UC: UC, encuadra: encuadra, zoom: function (k) { CAM.R = lim(CAM.R * k, 3, 95); }, grupo: grupo, apoyo: apoyo, renuncia: renuncia, nivel: nivel, supone: supone, enNivel: function () { return NIVEL; }, mueve: function () { SUCIO = 6; }, camina: function () { var L = Q ? Q.W / 2 + 14 : 14; return tarda(L); }, enCamino: function () { return G.lista.some(function (a) { return a.donde === "sale" && a.mov; }); }, reloj: function () { return TV; }, Mat: Mat, get mv() { return MV; }, get mvb() { return MVB; }
    };
  }
  return { crear: crear };
})();
