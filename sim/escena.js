/* ============================================================
   ESCENA · la oficina en 3D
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

  function crear(cv) {
    var ren = new R.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
    ren.toneMapping = R.NeutralToneMapping; ren.toneMappingExposure = 1.0; ren.shadowMap.enabled = true; ren.shadowMap.type = R.PCFShadowMap;
    var esc = new R.Scene(), cam = new R.PerspectiveCamera(32, 1, .1, 900), DPR = Math.min(window.devicePixelRatio || 1, 1.75);
    var pm = new R.PMREMGenerator(ren); esc.environment = pm.fromScene(new R.RoomEnvironment(), .04).texture; esc.environmentIntensity = .3; pm.dispose();
    esc.fog = new R.Fog("#dfe9f2", 70, 260);
    var sol = new R.DirectionalLight("#fff", 2.6), hem = new R.HemisphereLight("#dfeafb", "#a99f8e", .8); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0005; sol.shadow.normalBias = .03; sol.shadow.radius = 4; esc.add(sol, sol.target, hem);
    var UC = { a: { value: new R.Color("#5d9be0") }, h: { value: new R.Color("#e6eff7") }, s: { value: new R.Color("#fff2d8") }, d: { value: new R.Vector3(0, 1, 0) } };
    var cielo = new R.Mesh(new R.SphereGeometry(600, 24, 16), new R.ShaderMaterial({ side: R.BackSide, depthWrite: false, fog: false, uniforms: UC, vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "uniform vec3 a,h,s,d; varying vec3 v; void main(){ vec3 q=normalize(v); float y=clamp(q.y*1.6,0.,1.); vec3 c=mix(h,a,pow(y,.7)); float k=max(dot(q,d),0.); c+=s*(pow(k,600.)*1.2+pow(k,18.)*.18); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}" })); esc.add(cielo);
    var G = window.GENTE.Gente(esc, 460), MV = new R.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), MVB = new R.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
    var fuera = null, sala = null, Q = null, T0 = 0, HORA = 9, oyente = function () {};

    /* ==================== CALLE ==================== */
    var CARROS = [], piso = null;
    function calle(D) {
      if (fuera) esc.remove(fuera); fuera = new R.Group(); var t = Taller(), zc = D / 2, r = window.MotorSim.rng(41);
      var suelo = new R.Mesh(new R.PlaneGeometry(700, 700), new R.MeshStandardMaterial({ color: "#b4c4a8", roughness: 1 })); suelo.rotation.x = -PI / 2; suelo.position.y = -.16; suelo.receiveShadow = true; fuera.add(suelo);
      t.caja(150, .14, 5.2, 0, -.07, zc + 2.6, "#c9c4b8"); for (var i = -36; i <= 36; i++) t.caja(.03, .005, 5.2, i * 2, .001, zc + 2.6, "#b3ad9f");
      t.caja(150, .02, .18, 0, .004, zc + 5.12, "#b5b0a4"); t.caja(240, .06, 8, 0, -.12, zc + 9.2, "#5a626e"); for (i = -20; i <= 20; i++) t.caja(2.2, .01, .14, i * 5, -.083, zc + 9.2, "#e9e6da");
      for (i = 0; i < 9; i++) t.caja(.55, .012, 6.6, -4 + i, -.082, zc + 9.2, "#eceae2"); t.caja(150, .14, 4, 0, -.07, zc + 15.2, "#c9c4b8");
      var arb = function (x, z, k) { t.cil(.09 * k, .13 * k, 1.7 * k, x, .85 * k, z, "#7a5b43", 7); t.bola(.95 * k, x, 2.4 * k, z, "#6fa06c", 1.05); t.bola(.7 * k, x + .55 * k, 2.05 * k, z + .2, "#7fb07a"); t.bola(.62 * k, x - .5 * k, 2.15 * k, z - .25, "#5f9260"); };
      [-26, -17, 17, 26, 35, -35].forEach(function (x) { arb(x + r() * 2, zc + 4.3, .95 + r() * .3); }); for (i = 0; i < 10; i++) arb(-46 + i * 10 + r() * 4, zc + 16.4, .9 + r() * .5);
      /* manzanas vecinas, sin detalle: solo dan escala */
      var tono = ["#d8c7ad", "#b9c6d1", "#d9cfc0", "#c98f74", "#cfc2a8"];
      for (i = 0; i < 14; i++) { var h = 3.2 + r() * 6, w = 7 + r() * 5, x = -72 + i * 11; t.caja(w, h, 9, x, h / 2 - .1, zc + 24, tono[i % 5]); for (var p = 0; p < Math.floor(h / 2.2); p++) for (var k = 0; k < 3; k++) t.caja(1.1, 1, .06, x - w / 3.2 + k * w / 3.2, 1.3 + p * 2.1, zc + 19.48, "#9fb2c4"); }
      for (i = 0; i < 12; i++) { h = 3 + r() * 5; x = -78 + i * 14; if (Math.abs(x) < 34) continue; t.caja(11, h, 12, x, h / 2 - .1, -2 + r() * 4, tono[(i + 2) % 5]); }
      for (i = 0; i < 12; i++) { h = 3 + r() * 7; t.caja(10, h, 9, -70 + i * 13, h / 2 - .1, -D / 2 - 24 - r() * 6, tono[(i + 1) % 5]); }
      fuera.add(t.malla(MVB)); CARROS = [];
      [["#f2f0ea", 1], [NAR, -1], ["#8fa6bd", 1], [TUR, -1]].forEach(function (c, j) {
        var q = Taller(), bus = j === 3, L = bus ? 7 : 3.9, H = bus ? 2.3 : .62; q.suave(L, H, 1.75, 0, H / 2 + .3, 0, c[0], 0, .16); if (!bus) q.suave(2, .55, 1.5, -.15, 1.15, 0, "#2c3a4c", 0, .2); else q.caja(L * .9, .75, 1.79, 0, 1.75, 0, "#2c3a4c"); [-L * .31, L * .31].forEach(function (x) { [-.8, .8].forEach(function (z) { q.cil(.31, .31, .2, x, .3, z, "#1c2027", 14, PI / 2); }); });
        var m = q.malla(MV); m.position.set(-60 + j * 34, -.09, zc + 9.2 + c[1] * 1.95); m.userData = { v: c[1] * (bus ? 6 : 8 + j) }; fuera.add(m); CARROS.push(m);
      });
      esc.add(fuera);
    }

    /* ==================== SALA ==================== */
    function plano(o) {
      var n = Math.max(1, o.puestos), T = o.tandems, paso = 2.15, mej = null;
      for (var b = n <= 9 ? n : Math.ceil(n * .34); b <= Math.min(n, 13); b++) for (var m = 1; m <= 6; m++) {   /* busca la sala más compacta y proporcionada */
        var la = n - b, f = T ? Math.ceil(T / (2 * m)) : 0, w = Math.max(b * paso + 1.6 + (la ? 4.6 : 0), 2 * (m * 2.02 + 1.0 + (la ? 3.4 : .8)), 8.6), d = Math.max(8.9, 4.75 + f * 1.36 + 4.3, la ? 4.2 + Math.ceil(la / 2) * 2.25 + 2.4 : 0), c = w * d * (1 + Math.pow(Math.max(0, Math.abs(w / d - 1.42) - .18), 2) * 1.6);
        if (!mej || c < mej.c - .01) mej = { c: c, m: m, f: f, W: w, D: d, nb: b, la: la };
      }
      var nb = mej.nb, lados = mej.la;
      var W = mej.W, D = mej.D, z0 = -D / 2, S = { W: W, D: D, z0: z0, zD: z0 + 3.55, zE: D / 2 - 3.7, puestos: [], sillas: [], tand: [], pie: [], fila: [] };
      for (var i = 0; i < nb; i++) { var x = (i - (nb - 1) / 2) * paso; S.puestos.push({ x: x, z: z0 + 1.7, ry: 0, ax: x, az: z0 + .92, cx: x, cz: z0 + 2.55 }); }
      for (i = 0; i < lados; i++) { var iz = i % 2 === 0 ? -1 : 1, z = z0 + 4.5 + Math.floor(i / 2) * 2.25; S.puestos.push({ x: iz * (W / 2 - 1.7), z: z, ry: -iz * PI / 2 + (iz > 0 ? PI : PI), lado: iz, ax: iz * (W / 2 - .92), az: z, cx: iz * (W / 2 - 2.55), cz: z }); }
      for (var q = 0, k = 0; q < T; q++) { var fi = Math.floor(q / (2 * mej.m)), co = q % (2 * mej.m), sg = co % 2 ? 1 : -1, cc = Math.floor(co / 2), xx = sg * (1.05 + .98 + cc * 2.02), zz = z0 + 4.85 + fi * 1.36; S.tand.push([xx, zz]); for (var j = -1; j <= 1; j++, k++) S.sillas.push({ x: xx + j * .6, z: zz + .02, zg: zz - .62, f: fi, i: k, a: null }); }
      for (var zz2 = D / 2 - .75; zz2 > D / 2 - 3.5; zz2 -= .72) { for (x = 3.1; x < W / 2 - .45; x += .72) S.pie.push({ x: x, z: zz2, a: null }); for (x = -3.7; x > -W / 2 + .45; x -= .72) S.pie.push({ x: x, z: zz2, a: null }); }
      S.pie = S.pie.filter(function (a) { return !(Math.abs(a.x) > W / 2 - 1 && a.z > D / 2 - 1.1); }); S.pie.sort(function (a, b) { return Math.abs(a.x) + (D / 2 - a.z) * .4 - Math.abs(b.x) - (D / 2 - b.z) * .4; });
      var LF = Math.floor((W / 2 + 7) / .62); for (var r = 0; r < 5; r++) for (i = 0; i < LF; i++) S.fila.push({ x: -1.5 - (r % 2 ? LF - 1 - i : i) * .62, z: D / 2 + .85 + r * .78, a: null }); return S;
    }
    function pared(t, x0, z0, x1, z1, h, c, vent) { /* pared recta con ventanas opcionales */
      var L = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ux = (x1 - x0) / L, uz = (z1 - z0) / L;
      if (!vent) { t.caja(L, h, .16, cx, h / 2, cz, c, ry); return; }
      t.caja(L, .85, .16, cx, .425, cz, c, ry); t.caja(L, .45, .16, cx, h - .225, cz, c, ry); var n = Math.max(2, Math.round(L / 2.6)); for (var i = 0; i <= n; i++) { var p = (i / n - .5) * L, w = i === 0 || i === n ? .5 : .3; p = lim(p, -L / 2 + w / 2, L / 2 - w / 2); t.caja(w, h, .16, cx + ux * p, h / 2, cz + uz * p, c, ry); }
      t.caja(L, .06, .3, cx, .88, cz, "#ffffff", ry);
    }
    var PAREDES = [];
    function oficina(o) {
      var guarda = Q; if (sala) { esc.remove(sala); sala.traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); }
      G.vacia(); Q = plano(o); Q.o = o; sala = new R.Group(); esc.add(sala); PAREDES = [];
      if (!guarda || guarda.D !== Q.D) calle(Q.D);
      var W = Q.W, D = Q.D, H = 2.95, t = Taller(), i;
      /* piso */
      var c = lienzo(256, 256), g = c.getContext("2d"); g.fillStyle = "#bfb9ad"; g.fillRect(0, 0, 256, 256); [[0, 0], [128, 0], [0, 128], [128, 128]].forEach(function (p, j) { g.fillStyle = ["#dcd7cd", "#d5d0c5", "#d8d3c9", "#dbd6cb"][j]; g.fillRect(p[0] + 1, p[1] + 1, 126, 126); }); var tx = textura(c); tx.wrapS = tx.wrapT = 1000; tx.repeat.set(W / 2.4, D / 2.4);
      piso = new R.Mesh(new R.PlaneGeometry(W, D), new R.MeshStandardMaterial({ map: tx, roughness: .42, metalness: 0 })); piso.rotation.x = -PI / 2; piso.position.y = .002; piso.receiveShadow = true; sala.add(piso);
      t.caja(W + .3, .14, D + .3, 0, -.075, 0, "#a59f92");
      /* franja guía del pasillo y tapete */
      t.caja(.1, .006, D - 7.6, -1.02 + .12, .006, .2 - .3, "#b9b2a4"); t.caja(.1, .006, D - 7.6, .9, .006, -.1, "#b9b2a4"); t.caja(2.6, .014, 1.1, 0, .008, D / 2 - .8, "#5b6675");
      /* puestos */
      Q.puestos.forEach(function (p, k) {
        var L = p.lado || 0, m = function (dx, dz) { return L ? [p.x + L * -dz, p.z + dx] : [p.x + dx, p.z + dz]; }, ry = L ? PI / 2 : 0, a;
        a = m(0, 0); t.suave(1.72, .07, .78, a[0], .75, a[1], "#d9b98f", ry, .03); a = m(0, .33); t.caja(1.66, .7, .05, a[0], .37, a[1], k % 2 ? "#123a82" : MAR, ry); a = m(0, .36); t.caja(1.66, .09, .03, a[0], .62, a[1], TUR, ry);
        a = m(-.8, -.02); t.caja(.05, .72, .7, a[0], .36, a[1], "#c9a87c", ry); a = m(.8, -.02); t.caja(.05, .72, .7, a[0], .36, a[1], "#c9a87c", ry);
        a = m(.38, -.08); t.caja(.05, .22, .05, a[0], .88, a[1], "#39424f", ry); t.suave(.58, .36, .035, a[0], 1.1, a[1], "#262e3a", ry, .012); a = m(.34, .0 - .3); t.caja(.42, .02, .15, a[0], .796, a[1], "#dfe3e8", ry); a = m(-.5, .02); t.suave(.3, .1, .26, a[0], .83, a[1], "#eceff2", ry, .03);
        /* sillas */
        a = m(0, -.72); t.cil(.05, .05, .4, a[0], .24, a[1], "#4a5563", 8); t.suave(.5, .09, .48, a[0], .47, a[1], "#2f3b4b", ry, .04); a = m(0, -.98); t.suave(.46, .55, .07, a[0], .85, a[1], "#2f3b4b", ry, .035);
        a = m(0, .85); [-.17, .17].forEach(function (u) { var b = m(u, .85); t.caja(.04, .43, .36, b[0], .215, b[1], "#8b95a2", ry); }); t.suave(.48, .07, .46, a[0], .46, a[1], "#dfe7ee", ry, .03); a = m(0, 1.1); t.suave(.46, .42, .05, a[0], .76, a[1], "#dfe7ee", ry, .025);
        /* separador */
        if (!L && k < Q.puestos.length - 1) { a = m(1.075, -.05); t.caja(.04, 1.25, 1.1, a[0], .625, a[1], "#d5e4ea"); }
      });
      /* tándems de tres sillas */
      Q.tand.forEach(function (p) { var x = p[0], z = p[1]; t.caja(1.75, .05, .07, x, .36, z, "#8d97a4"); [-.62, .62].forEach(function (u) { t.caja(.05, .36, .06, x + u, .18, z, "#8d97a4"); t.caja(.06, .03, .5, x + u, .018, z, "#7b8694"); });
        [-.6, 0, .6].forEach(function (u) { t.suave(.53, .06, .47, x + u, .425, z, TUR, 0, .028); t.suave(.53, .46, .05, x + u, .72, z + .25, "#0b9695", 0, .024, .16); }); });
      /* entrada: dispensador de turnos, matas, afiches */
      t.suave(.5, 1.15, .4, -2.45, .575, D / 2 - 2.3, MAR, .5, .06); t.suave(.54, .5, .1, -2.4, 1.3, D / 2 - 2.27, "#1b2431", .5, .03, -.3);
      var mata = function (x, z, k) { t.cil(.2 * k, .15 * k, .42 * k, x, .21 * k, z, "#efeae0", 12); for (var j = 0; j < 7; j++) { var a = j * .9, q = .2 * k; t.suave(.11 * k, .72 * k, .03, x + Math.cos(a) * q, .72 * k, z + Math.sin(a) * q, j % 2 ? "#4f8f5d" : "#69a874", -a, .014, .28); } };
      mata(W / 2 - .5, D / 2 - .5, 1.15); mata(-W / 2 + .5, D / 2 - .5, 1.1); mata(-W / 2 + .45, Q.z0 + .5, 1); mata(W / 2 - .45, Q.z0 + .5, 1);
      sala.add(t.malla(MV));
      /* paredes: la que estorba a la cámara se baja sola */
      var hoja = function (nx, nz, f) { var gr = new R.Group(), q = Taller(); f(q, gr); gr.add(q.malla(MVB)); gr.userData = { nx: nx, nz: nz, e: 1 }; sala.add(gr); PAREDES.push(gr); return gr; };
      var fondo = hoja(0, -1, function (q) { q.caja(W + .32, H, .16, 0, H / 2, -D / 2 - .08, "#f7f5f0"); q.caja(W + .1, 1.02, .02, 0, .51, -D / 2 + .012, "#23478c"); q.caja(W + .1, .07, .03, 0, 1.05, -D / 2 + .016, TUR); });
      hoja(-1, 0, function (q) { pared(q, -W / 2 - .08, D / 2 + .08, -W / 2 - .08, -D / 2, H, "#f4f1ea", true); });
      hoja(1, 0, function (q) { pared(q, W / 2 + .08, -D / 2, W / 2 + .08, D / 2 + .08, H, "#f4f1ea", true); });
      var VID = new R.MeshStandardMaterial({ color: "#cfe6ee", transparent: true, opacity: .2, roughness: .08, metalness: .1, depthWrite: false, side: R.DoubleSide });
      hoja(0, 1, function (q, gr) { var n = Math.max(3, Math.round(W / 2.4)); q.caja(W + .3, .3, .22, 0, H - .1, D / 2 + .08, MAR); q.caja(W + .3, .08, .12, 0, .04, D / 2 + .08, "#8d97a4"); for (var j = 0; j <= n; j++) { var x = -W / 2 + j * W / n; if (Math.abs(x) < 1.35) continue; q.caja(.08, H, .1, x, H / 2, D / 2 + .08, "#8d97a4"); } [-1.4, 1.4].forEach(function (x) { q.caja(.1, H, .14, x, H / 2, D / 2 + .08, MAR); });
        [-1, 1].forEach(function (s) { var w = W / 2 - 1.4, v = new R.Mesh(new R.PlaneGeometry(w, H - .25), VID); v.position.set(s * (1.4 + w / 2), H / 2 - .05, D / 2 + .08); gr.add(v); }); });
      /* puerta corrediza */
      Q.hojas = [-1, 1].map(function (s) { var gq = new R.Group(), v = new R.Mesh(new R.BoxGeometry(1.32, 2.4, .03), new R.MeshStandardMaterial({ color: "#bfe0ea", transparent: true, opacity: .38, roughness: .1, depthWrite: false })), q = Taller(); q.caja(1.34, .07, .06, 0, 1.17, 0, "#5b6675"); q.caja(1.34, .07, .06, 0, -1.17, 0, "#5b6675"); q.caja(.05, 2.4, .06, -s * .64, 0, 0, "#5b6675"); q.caja(.04, .5, .1, -s * .55, 0, 0, TUR); gq.add(v, q.malla(MVB, false)); gq.position.set(s * .67, 1.24, D / 2 + .02); gq.userData.s = s; sala.add(gq); return gq; }); Q.puerta = 0;
      /* pantallas de los puestos y números */
      var np = Q.puestos.length; Q.pant = new R.InstancedMesh(new R.PlaneGeometry(.53, .31), new R.MeshBasicMaterial({ toneMapped: false }), np); var MM = new R.Matrix4(), QQ = new R.Quaternion(), EE = new R.Euler(), VV = new R.Vector3(), UU = new R.Vector3(1, 1, 1);
      var lc = lienzo(1024, Math.ceil(np / 8) * 64); Q.lc = lc; Q.lt = textura(lc); Q.lv = []; Q.pant.setColorAt(0, new R.Color("#000"));
      Q.puestos.forEach(function (p, k) {
        var L = p.lado || 0, m = function (dx, dz) { return L ? [p.x + L * -dz, p.z + dx] : [p.x + dx, p.z + dz]; }, a = m(.38, -.101); EE.set(0, L ? (L > 0 ? PI / 2 : -PI / 2) : PI, 0); QQ.setFromEuler(EE); VV.set(a[0], 1.1, a[1]); MM.compose(VV, QQ, UU); Q.pant.setMatrixAt(k, MM);
        var ge = new R.PlaneGeometry(.98, .36), uv = ge.attributes.uv, f = Math.ceil(np / 8), u0 = (k % 8) / 8, v0 = 1 - (Math.floor(k / 8) + 1) / f; for (var j = 0; j < 4; j++) uv.setXY(j, u0 + uv.getX(j) / 8, v0 + uv.getY(j) / f);
        var le = new R.Mesh(ge, new R.MeshBasicMaterial({ map: Q.lt, side: R.DoubleSide, toneMapped: false })); a = m(0, .1); le.position.set(a[0], 1.92, a[1]); le.rotation.y = L ? -L * PI / 2 : 0; sala.add(le); Q.lv.push("");
      });
      sala.add(Q.pant); var po = Taller(); Q.puestos.forEach(function (p) { var L = p.lado || 0, m = function (dx, dz) { return L ? [p.x + L * -dz, p.z + dx] : [p.x + dx, p.z + dz]; }, a = m(-.44, .08); po.caja(.03, 1.16, .03, a[0], 1.35, a[1], "#8d97a4"); a = m(.44, .08); po.caja(.03, 1.16, .03, a[0], 1.35, a[1], "#8d97a4"); }); sala.add(po.malla(MV));
      /* tablero de turnos */
      var bw = lim(W * .3, 3, 5.4), bh = bw * .4; Q.bc = lienzo(1000, 400); Q.bt = textura(Q.bc); var bo = new R.Mesh(new R.PlaneGeometry(bw, bh), new R.MeshBasicMaterial({ map: Q.bt, toneMapped: false })), ma = new R.Mesh(new R.BoxGeometry(bw + .1, bh + .1, .07), new R.MeshStandardMaterial({ color: "#111927", roughness: .4 })); var yb = Math.max(2.35 + bh / 2, H + .12 + bh / 2 - .5); ma.position.set(0, yb, -D / 2 + .1); bo.position.set(0, yb, -D / 2 + .14); fondo.add(ma, bo);
      /* mapa de calor */
      Q.hn = 72; Q.hm = Math.max(24, Math.round(72 * (D + 5) / (W + 4))); Q.calor = new Float32Array(Q.hn * Q.hm); Q.hc = lienzo(Q.hn, Q.hm); Q.ht = textura(Q.hc); Q.hp = new R.Mesh(new R.PlaneGeometry(W + 4, D + 5), new R.MeshBasicMaterial({ map: Q.ht, transparent: true, depthWrite: false, toneMapped: false })); Q.hp.rotation.x = -PI / 2; Q.hp.position.set(0, .03, 2.5); Q.hp.visible = VER === "calor"; Q.hp.renderOrder = 1; sala.add(Q.hp);
      /* asesores y anfitrión */
      Q.ases = Q.puestos.map(function () { return null; }); if (o.anfitrion) { var an = G.nueva({ x: 2.2, z: D / 2 - 2.5, yaw: -.5, ropa: TUR, pant: MAR, fijo: true, rol: "anfitrion", r: window.MotorSim.rng(77) }); an.meta = -.35; }
      Q.per = {}; Q.llam = []; tablero(true);
      encuadra(); if (CAM.n !== "seguir") vista(CAM.n, true); luz(HORA, true); return Q;
    }

    /* ==================== TABLERO Y NÚMEROS ==================== */
    var tTab = 0, INFO = { hora: "", espera: "", estado: "" };
    function num(n) { return (n < 100 ? n < 10 ? "00" : "0" : "") + n; }
    function tablero(ya) {
      if (!Q || (!ya && T0 - tTab < .3)) return; tTab = T0; var g = Q.bc.getContext("2d"); g.fillStyle = "#071A45"; g.fillRect(0, 0, 1000, 400); g.fillStyle = TUR; g.fillRect(0, 0, 12, 400); g.textBaseline = "middle"; var F = "Outfit, sans-serif", L = Q.llam;
      if (INFO.alerta) { g.fillStyle = INFO.rojo ? CAR : MAR; g.fillRect(0, 0, 1000, 400); g.fillStyle = "#fff"; g.font = "700 78px " + F; g.textAlign = "center"; g.fillText(INFO.alerta, 500, 165); g.font = "500 46px " + F; g.fillText(INFO.detalle || "", 500, 265); }
      else {
        g.textAlign = "left"; g.fillStyle = "#8fb4e6"; g.font = "600 32px " + F; g.fillText("Turno", 48, 44); g.fillText("Puesto", 345, 44); g.fillStyle = "#fff"; g.font = "800 132px " + F; g.fillText(L[0] ? num(L[0][0]) : "—", 44, 150); g.fillStyle = "#4fe3d6"; g.fillText(L[0] ? L[0][1] + 1 : "—", 341, 150);
        g.font = "600 46px " + F; for (var i = 1; i < 4; i++) { if (!L[i]) continue; g.fillStyle = "rgba(255,255,255," + (.85 - i * .17) + ")"; g.fillText(num(L[i][0]), 48, 216 + i * 48 - 6); g.fillText(L[i][1] + 1, 345, 216 + i * 48 - 6); }
        g.fillStyle = "#0f2a63"; g.fillRect(500, 0, 500, 400); g.fillStyle = "#8fb4e6"; g.font = "600 32px " + F; g.fillText("Hora", 545, 44); g.fillText("Espera promedio", 545, 226); g.fillStyle = "#fff"; g.font = "700 84px " + F; g.fillText(INFO.hora || "—", 541, 124); g.fillStyle = INFO.color || "#fff"; g.fillText(INFO.espera || "—", 541, 312);
      }
      Q.bt.needsUpdate = true;
    }
    function rotulos(est) {
      var g = Q.lc.getContext("2d"), ca = false, C = new R.Color(), n = Q.puestos.length;
      for (var k = 0; k < n; k++) {
        var q = est.srv[k], sin = !q || (q.retiro && !q.p), ido = q && !q.p && est.t < q.fuera, v = sin ? "x" : q.p ? "" + num(q.p.turno) : ido ? "p" : "l", key = v + (est.falla > 0 ? "f" : "");
        if (Q.lv[k] === key) continue; Q.lv[k] = key; ca = true; var x = (k % 8) * 128, y = Math.floor(k / 8) * 64; g.fillStyle = sin ? "#aeb7c3" : est.falla > 0 ? CAR : ido ? "#8892a0" : q.p ? MAR : TUR; g.fillRect(x, y, 128, 64); g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(x, y, 34, 64); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 30px Outfit, sans-serif"; g.fillText(k + 1, x + 17, y + 34);
        g.font = (q && q.p && !sin ? "700 38px" : "600 20px") + " Outfit, sans-serif"; g.fillText(sin ? "Cerrado" : est.falla > 0 && !q.p ? "Falla" : ido ? "Pausa" : q.p ? num(q.p.turno) : "Libre", x + 81, y + 34); Q.pant.setColorAt(k, C.set(sin || ido ? "#141b26" : est.falla > 0 ? "#c0264b" : q.p ? "#7fd8e6" : "#3b6fb8"));
      }
      if (ca) { Q.lt.needsUpdate = true; Q.pant.instanceColor.needsUpdate = true; }
    }

    /* ==================== LÓGICA DE LA GENTE ==================== */
    var az = Math.random;
    function entra(p, est) { /* llega por la acera */
      var lado = az() < .5 ? -1 : 1, a = G.nueva({ x: lado * (Q.W / 2 + 7 + az() * 6), z: Q.D / 2 + 3.4 + az() * 1.4, p: p, rol: "afiliado" }); if (!a) return null; Q.per[p.id] = a; a.donde = "camino"; a.br = "";
      if (est.pausa || hayFuera()) aFila(a, true); else G.va(a, [[-.5 + az() * .5, Q.D / 2 + 1.1], [-.45, Q.D / 2 - .7], [-1.75 + az() * .3, Q.D / 2 - 1.75]], function () { a.espera = .8; a.meta = -2.2; ubica(a); }); return a;
    }
    function hayFuera() { return Q.fila[0].a; }
    function libera(a) { if (a.sit) { a.sit.a = null; a.sit = null; } }
    function ubica(a) {
      if (!a.activa || a.donde === "puesto" || a.donde === "sale") return; var l = [], i;
      for (i = 0; i < Q.sillas.length && l.length < 9; i++) if (!Q.sillas[i].a) l.push(Q.sillas[i]);
      if (l.length) return aSilla(a, l[Math.floor(az() * l.length)]);
      for (i = 0; i < Q.pie.length; i++) if (!Q.pie[i].a) return aPie(a, Q.pie[i]); aFila(a);
    }
    function lado(x) { return x < 0 ? -.45 : .45; }
    function aSilla(a, s) { libera(a); a.sit = s; s.a = a; a.donde = "silla"; var r = [], al = lado(s.x); if (a.z > Q.zE) r.push([al, Q.zE + .1]); r.push([al, s.zg], [s.x, s.zg], [s.x, s.z, PI]); G.va(a, r, function () { a.sm = 1; a.meta = PI; a.br = az() < .42 ? "celular" : ""; }); }
    function aPie(a, s) { libera(a); a.sit = s; s.a = a; a.donde = "pie"; var r = a.z > Q.D / 2 ? [[-.4, Q.D / 2 + .9], [-.4, Q.D / 2 - .8]] : []; r.push([s.x, s.z, PI + (az() - .5) * .7]); G.va(a, r, function () { a.br = az() < .5 ? "celular" : ""; }); }
    function aFila(a, dir) { for (var i = 0; i < Q.fila.length; i++) if (!Q.fila[i].a) { libera(a); var s = Q.fila[i]; a.sit = s; s.a = a; a.fi = i; a.donde = "fuera"; var r = a.z < Q.D / 2 ? [[.45, Q.D / 2 - .7], [.45, Q.D / 2 + 1.3]] : []; r.push([s.x, s.z, PI / 2]); G.va(a, r, function () { a.br = az() < .4 ? "celular" : ""; }); return; } a.donde = "fuera"; }
    function aPuesto(a, k) {
      var p = Q.puestos[k], r = []; if (!p) return; var en = a.donde; libera(a); a.donde = "puesto"; a.br = "";
      if (a.z > Q.D / 2) r.push([-.4, Q.D / 2 + .9], [-.4, Q.D / 2 - .8]); if (en === "silla" && a.z < Q.zE) { var zg = a.z - .62; r.push([a.x, zg], [lado(a.x), zg]); } else r.push([lado(p.x), Q.zE]);
      r.push([lado(p.x), Q.zD + .1]); if (p.lado) r.push([p.lado * (Q.W / 2 - 3.3), Q.zD + .1], [p.lado * (Q.W / 2 - 3.3), p.cz]); else r.push([p.cx, Q.zD - .1]); r.push([p.cx, p.cz, p.lado ? p.lado * PI / 2 : PI]);
      G.va(a, r, function () { a.sm = 1; a.meta = p.lado ? p.lado * PI / 2 : PI; });
    }
    function sale(a, k) {
      var p = Q.puestos[k] || Q.puestos[0], r = [], la = az() < .5 ? -1 : 1; libera(a); a.donde = "sale"; a.br = "";
      if (a.z < Q.zD + .6 || p.lado) { if (p.lado) r.push([p.lado * (Q.W / 2 - 3.6), a.z], [p.lado * (Q.W / 2 - 3.6), Q.zD + .5]); else r.push([a.x, Q.zD]); r.push([.75, Q.zD + .5]); }
      if (a.z < Q.D / 2) r.push([.75, Q.zE], [.55, Q.D / 2 - .6], [.55, Q.D / 2 + 1.1]); r.push([la * (Q.W / 2 + 9 + az() * 6), Q.D / 2 + 3.6 + az()]); G.va(a, r, function () { a.fin = true; });
    }
    /* completa sillas y puestos de pie con quien lleva más tiempo */
    var tR = 0;
    function releva(est) {
      if (T0 - tR < .22) return; tR = T0; var pie = null, i, a, n = 0, li;
      li = Q.sillas.filter(function (s) { return !s.a; }); if (li.length) { var esp = est.cola; for (i = 0; i < esp.length && li.length && n < 4; i++) { a = Q.per[esp[i].id]; if (a && (a.donde === "pie") && !a.ruta.length) { aSilla(a, li.shift()); n++; } } }
      if (est.pausa) return; n = 0;
      for (i = 0; i < est.cola.length && n < 3; i++) { a = Q.per[est.cola[i].id]; if (!a || a.donde !== "fuera") continue; if (li.length || Q.pie.some(function (s) { return !s.a; })) { libera(a); a.donde = "camino"; G.va(a, [[-.4, Q.D / 2 + .9], [-.45, Q.D / 2 - .7], [-1.6, Q.D / 2 - 1.75]], (function (b) { return function () { b.espera = .4; ubica(b); }; })(a)); n++; } else break; }
      if (n) { var fu = est.cola.map(function (p) { return Q.per[p.id]; }).filter(function (x) { return x && x.donde === "fuera"; }); Q.fila.forEach(function (s) { s.a = null; }); fu.forEach(function (x, j) { var s = Q.fila[j]; if (!s) return; s.a = x; if (x.sit !== s) { x.sit = s; G.va(x, [[s.x, s.z, PI / 2]]); } }); }
    }
    function asesores(est) {
      for (var k = 0; k < Q.puestos.length; k++) {
        var q = est.srv[k], hay = q && !(q.retiro && !q.p) && !(!q.p && est.t < q.fuera), a = Q.ases[k], p = Q.puestos[k];
        if (hay && !a) { a = Q.ases[k] = G.nueva({ x: p.ax, z: p.az, rol: "asesor", ropa: "#f3f6fa", pant: MAR, fijo: true, r: window.MotorSim.rng(k * 13 + 3) }); if (a) { a.s = a.sm = 1; a.yaw = a.meta = p.lado ? -p.lado * PI / 2 : 0; a.pk = k; } }
        else if (!hay && a) { G.quita(a); Q.ases[k] = a = null; } if (a) a.br = q.p && !(est.falla > 0) ? "tecla" : est.falla > 0 ? "" : "celular";
      }
    }
    /* deja a todos en su sitio sin animación: al reiniciar o saltar de hora */
    function coloca(est) {
      G.lista.slice().forEach(function (a) { if (a.rol === "afiliado") G.quita(a); }); [Q.sillas, Q.pie, Q.fila].forEach(function (l) { l.forEach(function (s) { s.a = null; }); }); Q.per = {}; asesores(est);
      est.srv.forEach(function (q, k) { var p = Q.puestos[k]; if (!q.p || !p) return; var a = G.nueva({ x: p.cx, z: p.cz, p: q.p, rol: "afiliado" }); if (!a) return; a.donde = "puesto"; a.s = a.sm = 1; a.yaw = a.meta = p.lado ? p.lado * PI / 2 : PI; Q.per[q.p.id] = a; });
      var j = 0; est.cola.forEach(function (p) { var l = j < Q.sillas.length ? Q.sillas[j] : j < Q.sillas.length + Q.pie.length ? Q.pie[j - Q.sillas.length] : Q.fila[j - Q.sillas.length - Q.pie.length]; if (est.t === 0 && !est.srv.some(function (q) { return q.p; })) l = Q.fila[j]; j++; if (!l) return; var a = G.nueva({ x: l.x, z: l.z, p: p, rol: "afiliado" }); if (!a) return; a.sit = l; l.a = a; a.donde = l.zg ? "silla" : j <= Q.sillas.length + Q.pie.length ? "pie" : "fuera"; a.s = a.sm = l.zg ? 1 : 0; a.yaw = a.meta = a.donde === "fuera" ? PI / 2 : PI; a.br = az() < .4 ? "celular" : ""; Q.per[p.id] = a; });
      Q.llam = []; if (Q.o.vacio) Q.calor.fill(0); rotulos(est); tablero(true);
    }
    var VER = "espera";
    function colorEsp(w, pr) { return w > pr * 2 ? "#E0344F" : w > pr ? "#F0A021" : "#1FAE7A"; }
    function sync(est, ev, dt, vel, prom) {
      if (!Q) return; var f = lim(1 + vel * .55, 1, 7);
      ev.forEach(function (e) {
        var a = e.p && Q.per[e.p.id];
        if (e.t === "llega") entra(e.p, est);
        else if (e.t === "llama") { if (!a) a = entra(e.p, est); if (a) aPuesto(a, e.k); Q.llam.unshift([e.p.turno, e.k]); Q.llam.length = Math.min(4, Q.llam.length); }
        else if (e.t === "fin" && a) { delete Q.per[e.p.id]; sale(a, e.k); }
      });
      asesores(est); releva(est); rotulos(est); tablero();
      for (var i = G.lista.length - 1; i >= 0; i--) if (G.lista[i].donde === "sale" && (G.lista[i].ts = (G.lista[i].ts || 0) + dt * f) > 45) G.lista[i].fin = true;
      for (i = G.lista.length - 1; i >= 0; i--) if (G.lista[i].fin) { if (CAM.a === G.lista[i]) deja(); G.quita(G.lista[i]); }
      G.mueve(dt, f, function (a) { var W2 = Q.W / 2 - .3, D2 = Q.D / 2; if (a.z < D2 - .15) { if (Math.abs(a.x) > W2) a.x = W2 * Math.sign(a.x); if (a.z < Q.z0 + .4) a.z = Q.z0 + .4; } if (Math.abs(a.z - D2) < .3 && Math.abs(a.x) > 1.05 && Math.abs(a.x) < Q.W / 2 + .3) a.z = a.z > D2 ? D2 + .3 : D2 - .3; });
      /* puerta: abre si alguien se acerca */
      var cerca = !est.pausa && G.lista.some(function (a) { return a.rol === "afiliado" && a.ruta.length && Math.abs(a.x) < 1.5 && Math.abs(a.z - Q.D / 2) < 2; }) ? 1 : 0; Q.puerta += (cerca - Q.puerta) * Math.min(1, dt * 7); Q.hojas.forEach(function (h) { h.position.x = h.userData.s * (.67 + Q.puerta * 1.22); });
      G.pinta(dt, T0, VER === "nada" ? null : function (a) { if (a.marcada) return "#ffffff"; return a.rol === "afiliado" && a.p && a.donde !== "sale" && a.donde !== "puesto" && VER === "espera" ? colorEsp(est.t - a.p.a, prom) : null; });
      if (vel > 0) calor(dt * Math.min(vel, 12)); if (Q.hp.visible && T0 - tH > .5) pintaCalor();
    }
    var tH = 0;
    function calor(k) { var n = Q.hn, m = Q.hm, W = Q.W + 4, D = Q.D + 5; G.lista.forEach(function (a) { if (a.rol !== "afiliado") return; var x = (a.x / W + .5) * n | 0, z = ((a.z - 2.5) / D + .5) * m | 0; if (x > 0 && z > 0 && x < n - 1 && z < m - 1) { var i = z * n + x; Q.calor[i] += k; Q.calor[i + 1] += k * .4; Q.calor[i - 1] += k * .4; Q.calor[i + n] += k * .4; Q.calor[i - n] += k * .4; } }); }
    function pintaCalor() { tH = T0; var s = Array.prototype.filter.call(Q.calor, function (v) { return v > 0; }).sort(function (a, b) { return a - b; }), mx = s.length ? s[Math.floor(s.length * .97)] || 1 : 1, g = Q.hc.getContext("2d"), im = g.createImageData(Q.hn, Q.hm), P = [[0, 166, 165], [255, 214, 90], [230, 84, 4], [171, 16, 54]]; for (var i = 0; i < Q.calor.length; i++) { var v = Math.min(1, Q.calor[i] / mx); if (v < .012) continue; v = Math.pow(v, .55); var q = Math.min(2.999, v * 3), k = Math.floor(q), f = q - k; for (var c = 0; c < 3; c++) im.data[i * 4 + c] = P[k][c] + (P[k + 1][c] - P[k][c]) * f; im.data[i * 4 + 3] = 40 + v * 190; } g.putImageData(im, 0, 0); Q.ht.needsUpdate = true; }

    /* ==================== CÁMARA ==================== */
    var CAM = { n: "sala", yaw: .62, pit: .7, r: 26, x: 0, y: .6, z: 0, Y: .62, P: .7, R: 26, X: 0, Z: 0, H: .6, a: null, ojos: false }, MAR4 = { l: 0, r: 0, t: 0, b: 0 }, VW = 1, VH = 1;
    function encuadra() {
      VW = cv.clientWidth || innerWidth; VH = cv.clientHeight || innerHeight; ren.setPixelRatio(DPR); ren.setSize(VW, VH, false); cam.aspect = VW / VH;
      var fr = CAM.ojos ? { l: 0, r: 0, t: 0, b: 0 } : MAR4; cam.setViewOffset(VW, VH, (fr.r - fr.l) / 2, (fr.b - fr.t) / 2, VW, VH); cam.updateProjectionMatrix();
    }
    function cabe(w, d, h, yaw, pit) { /* distancia para que la caja w·d·h quepa en el espacio libre */
      var lw = Math.max(260, VW - MAR4.l - MAR4.r), lh = Math.max(200, VH - MAR4.t - MAR4.b), tv = Math.tan(cam.fov * PI / 360), ty = tv * lh / VH, tx = tv * lw / VH, r = 4, c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
      [-1, 1].forEach(function (i) { [-1, 1].forEach(function (j) { [0, h].forEach(function (y) { var x = i * w / 2, z = j * d / 2, u = x * c - z * s, v0 = x * s + z * c, v = (y - .6) * cp - v0 * sp, de = v0 * cp + (y - .6) * sp; r = Math.max(r, Math.abs(u) / tx + de, Math.abs(v) / ty + de); }); }); }); return r * .99;
    }
    var VISTAS = { sala: { y: .62, p: .74 }, puestos: { y: PI, p: .5 }, entrada: { y: .5, p: .42 }, planta: { y: 0, p: 1.5 } };
    function vista(n, ya) {
      if (CAM.a) { CAM.a.marcada = false; CAM.a.oculta = 0; CAM.a = null; } var oj = CAM.ojos; CAM.ojos = false; cam.fov = 32; if (oj) encuadra(); CAM.n = n; if (n === "ruta") { var ru = window.RUTA_MARCO || { w: 60, d: 44 }; CAM.Y = .35; CAM.P = .8; CAM.X = CAM.Z = 0; CAM.H = .6; CAM.R = cabe(ru.w, ru.d, 3, CAM.Y, CAM.P); if (ya) { CAM.yaw = CAM.Y; CAM.pit = CAM.P; CAM.r = CAM.R; CAM.x = CAM.z = 0; } return; } if (!Q) return; var v = VISTAS[n] || VISTAS.sala, W = Q.W, D = Q.D; CAM.Y = v.y; CAM.P = v.p; CAM.X = 0; CAM.Z = 0; CAM.H = .6;
      if (n === "puestos") { CAM.Z = Q.z0 + 2.2; CAM.H = .9; CAM.Y = 0; CAM.P = .42; CAM.R = cabe(Math.min(W, 13), 4, 2.4, 0, .42); }
      else if (n === "entrada") { CAM.Z = D / 2 - .4; CAM.R = cabe(Math.min(W + 2, 15), 8, 2.4, v.y, v.p); } else CAM.R = cabe(W + .4, D + (n === "planta" ? 3 : 1.6), n === "planta" ? 0 : 1.7, v.y, v.p); if (n === "sala" || n === "planta") CAM.Z = .5;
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
      PAREDES.forEach(function (p) { var d = p.userData, v = (cam.position.x - (d.nx ? d.nx * Q.W / 2 : cam.position.x)) * d.nx + (cam.position.z - (d.nz ? d.nz * Q.D / 2 : cam.position.z)) * d.nz, m = v > .1 ? (d.nz === 1 ? .34 : .3) : 1; d.e += (m - d.e) * Math.min(1, dt * 6); p.scale.y = d.e; });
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
    function persona(e) { /* la persona más cercana al cursor, en píxeles */
      var b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, m = null, md = 30; G.lista.forEach(function (a) { V2.set(a.x, a.s > .5 ? .95 : 1.1, a.z).project(cam); if (V2.z > 1) return; var d = Math.hypot((V2.x + 1) / 2 * VW - x, ((1 - V2.y) / 2 * VH - y) * .8); if (d < md) { md = d; m = a; } }); return m;
    }

    /* ==================== LUZ DEL DÍA ==================== */
    var C1 = new R.Color(), C2 = new R.Color(), uL = -1;
    function luz(h, ya) {
      HORA = h; if (!ya && Math.abs(h - uL) < .02) return; uL = h; var a = lim((h - 6) / 12, 0, 1), el = Math.sin(a * PI), az2 = -PI * .82 + a * PI * 1.02, W = Q ? Math.max(Q.W, Q.D) : 20;
      var y = Math.max(.24, el * 1.05), n = Math.hypot(Math.cos(az2), y, Math.sin(az2) * .5 + .42); UC.d.value.set(Math.cos(az2) / n, y / n, (Math.sin(az2) * -.5 + .42) / n).normalize(); sol.position.copy(UC.d.value).multiplyScalar(60); var c = 1 - Math.pow(el, .6);
      sol.color.copy(C1.set("#fffaf0")).lerp(C2.set("#ffb46b"), c * .85); sol.intensity = 1.5 + el * 1.55; hem.intensity = .42 + el * .3; UC.a.value.set("#4f93e2").lerp(C2.set("#5b6fae"), c * .8); UC.h.value.set("#e4eef7").lerp(C2.set("#ffcf9f"), c * .75); esc.fog.color.copy(UC.h.value); UC.s.value.copy(sol.color);
      var s = sol.shadow.camera, L = W * .5 + 9; if (s.right !== L) { s.left = s.bottom = -L; s.right = s.top = L; s.near = 5; s.far = 130; s.updateProjectionMatrix(); }
    }

    /* ==================== CUADRO ==================== */
    var tm = [], NIT = [DPR, Math.min(DPR, 1.25), Math.min(DPR, 1), .8], NI = 0, FA = [0, 0, 0, 0];
    function cuadro(dt) {
      T0 += dt; if (Q) camara(dt); CARROS.forEach(function (c) { c.position.x += c.userData.v * dt; if (Math.abs(c.position.x) > 90) c.position.x = -90 * Math.sign(c.userData.v); c.visible = CAM.ojos || (cam.position.distanceTo(c.position) > 17 && Math.abs(cam.position.z - c.position.z) > 5); }); esc.fog.near = Math.max(70, CAM.r * 1.35); esc.fog.far = esc.fog.near * 3.6; cielo.position.copy(cam.position); ren.render(esc, cam);
      /* nitidez según el equipo: baja si no alcanza a 30 cuadros por segundo y vuelve a subir si sobra */
      if (dt > 0 && T0 > 3) { tm.push(dt); if (tm.length > 90) { var m = tm.sort(function (a, b) { return a - b; })[45], n = NI; tm = []; if (m > .034 && NI < NIT.length - 1) { FA[NI]++; n++; } else if (m < .0195 && NI > 0 && FA[NI - 1] < 2) n--; if (n !== NI) { NI = n; DPR = NIT[n]; encuadra(); } } }
    }
    return {
      esc: esc, cam: cam, ren: ren, G: G, oficina: oficina, coloca: coloca, sync: sync, cuadro: cuadro, vista: vista, sigue: sigue, deja: deja, persona: persona, luz: luz, CAM: CAM,
      margenes: function (m) { MAR4 = m; encuadra(); if (CAM.n !== "seguir") vista(CAM.n); }, medir: function () { encuadra(); if (CAM.n !== "seguir") vista(CAM.n); },
      ver: function (k) { VER = k; if (Q) { Q.hp.visible = k === "calor"; pintaCalor(); } }, limpiaCalor: function () { if (Q) { Q.calor.fill(0); pintaCalor(); } }, info: function (o) { var c = o.alerta !== INFO.alerta; INFO = o; if (c) tablero(true); }, plano: function () { return Q; }, oye: function (f) { oyente = f; },
      mostrar: function (v) { if (sala) sala.visible = v; if (fuera) fuera.visible = v; G.visible(v); }, colorEsp: colorEsp, Taller: Taller, MV: MV, MVB: MVB, sol: sol, UC: UC, encuadra: encuadra, zoom: function (k) { CAM.R = lim(CAM.R * k, 3, 95); }
    };
  }
  return { crear: crear };
})();
