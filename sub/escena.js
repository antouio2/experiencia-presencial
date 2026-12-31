/* ============================================================
   SUBPROCESOS · la escena
   Un solo lugar con cuatro sitios alrededor de una plaza, unidos
   por una vía que da la vuelta: Arquitectura diseña, Operativa
   pone a funcionar, Información mide y Control ajusta. En la
   plaza, los afiliados. No contiene textos de contenido: esos
   salen de contenido.js.
   ============================================================ */
window.CICLO = (function () {
  "use strict";
  var R = window.TRES, PI = Math.PI, lim = function (x, a, b) { return Math.max(a, Math.min(b, x)); }, MAR = "#0B2E6F", TUR = "#00A6A5", CAR = "#AB1036", NAR = "#E65404", MOR = "#683065";
  var NIVEL = 2; function Mat(o) { if (NIVEL > 2) return new R.MeshStandardMaterial(o); o = Object.assign({}, o); delete o.roughness; delete o.metalness; return new R.MeshLambertMaterial(o); }
  function Taller() {
    var g = [], C = new R.Color(); function mete(q, c, x, y, z, ry, rx, rz) { if (rx) q.rotateX(rx); if (rz) q.rotateZ(rz); if (ry) q.rotateY(ry); q.translate(x, y, z); q = q.index ? q.toNonIndexed() : q; q.deleteAttribute("uv"); C.set(c); var n = q.attributes.position.count, a = new Float32Array(n * 3); for (var i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } q.setAttribute("color", new R.BufferAttribute(a, 3)); g.push(q); }
    return { caja: function (w, h, d, x, y, z, c, ry, rx, rz) { mete(new R.BoxGeometry(w, h, d), c, x, y, z, ry, rx, rz); }, suave: function (w, h, d, x, y, z, c, ry, r, rx) { mete(new R.RoundedBoxGeometry(w, h, d, 2, r || Math.min(w, h, d) * .3), c, x, y, z, ry, rx); }, cil: function (a, b, h, x, y, z, c, n, rx, rz, ry) { mete(new R.CylinderGeometry(a, b, h, n || 14), c, x, y, z, ry || 0, rx, rz); }, bola: function (r, x, y, z, c, sy) { var s = new R.IcosahedronGeometry(r, 1); if (sy) s.scale(1, sy, 1); mete(s, c, x, y, z); }, malla: function (mat, som) { if (!g.length) return new R.Group(); var m = new R.Mesh(R.mergeGeometries(g), mat); m.castShadow = som !== false; m.receiveShadow = true; return m; } };
  }
  function lienzo(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function textura(c) { var t = new R.CanvasTexture(c); t.colorSpace = R.SRGBColorSpace; t.anisotropy = 4; return t; }
  var LOGO = {}, ESP = []; [["b", "sim/logo-blanco.png"], ["c", "sim/logo.png"]].forEach(function (x) { var i = new Image(); i.onload = function () { LOGO[x[0]] = i; if (LOGO.b && LOGO.c) { ESP.forEach(function (f) { f(); }); ESP = []; } }; i.src = x[1]; });
  function conLogo(f) { LOGO.b && LOGO.c ? f() : ESP.push(f); }
  /* dónde queda cada sitio; la vía es una elipse de A por B */
  var EST = { arquitectura: [-32, 0], operativa: [0, 21], informacion: [32, 0], control: [0, -22] }, A = 19, B = 10.5, VUELTA = ["arquitectura", "operativa", "informacion", "control"];
  function az(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  function crear(cv) {
    var ren = null; try { ren = new R.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" }); } catch (e) { return null; }
    ren.toneMapping = R.NeutralToneMapping; ren.shadowMap.enabled = true; ren.shadowMap.type = R.PCFShadowMap; ren.shadowMap.autoUpdate = false;
    var esc = new R.Scene(), cam = new R.PerspectiveCamera(32, 1, .3, 700), DPR = 1, T = 0, S = {}, MV, MVB, G, LETR = [], sucio = 6; esc.fog = new R.Fog("#dbe8f3", 90, 330);
    var pm = new R.PMREMGenerator(ren); esc.environment = pm.fromScene(new R.RoomEnvironment(), .04).texture; esc.environmentIntensity = .3; pm.dispose();
    var sol = new R.DirectionalLight("#fff3df", 2.7), hem = new R.HemisphereLight("#dfeafb", "#a99f8e", 1.35); sol.castShadow = true; sol.shadow.mapSize.set(1536, 1536); sol.shadow.bias = -.0006; sol.shadow.normalBias = .04; sol.shadow.radius = 3; esc.add(sol, sol.target, hem);
    var cie = new R.Mesh(new R.SphereGeometry(420, 20, 12), new R.ShaderMaterial({ side: R.BackSide, depthWrite: false, fog: false, vertexShader: "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec3 v; void main(){ float y=clamp(normalize(v).y*1.7,0.,1.); gl_FragColor=vec4(mix(vec3(.86,.92,.97),vec3(.27,.53,.86),pow(y,.75)),1.);\n#include <colorspace_fragment>\n}" })); esc.add(cie);
    G = window.GENTE.Gente(esc, 200);
    var MOV = [], mundo = null, rz = az(31);
    function rotulo(w, h, cual, txt) { var c = lienzo(1024, Math.round(1024 * h / w)), g = c.getContext("2d"), tx = textura(c), H = c.height; conLogo(function () { g.clearRect(0, 0, 1024, H); if (cual === "b") { g.fillStyle = "#17357f"; g.fillRect(0, 0, 1024, H); } var im = LOGO[cual], lw = Math.min(txt ? 520 : 960, H * .78 * im.width / im.height), lh = lw * im.height / im.width; g.drawImage(im, txt ? 990 - lw : 512 - lw / 2, H * .53 - lh / 2, lw, lh); if (txt) { g.fillStyle = "#fff"; g.textBaseline = "middle"; txt.split("|").forEach(function (q, i, A) { g.font = "600 " + Math.round(H * .25) + "px Outfit, sans-serif"; g.fillText(q, 44, H / 2 + (i - (A.length - 1) / 2) * H * .3); }); } tx.needsUpdate = true; sucio = 4; }); return new R.Mesh(new R.PlaneGeometry(w, h), Mat({ map: tx, transparent: cual !== "b", side: R.DoubleSide })); }
    function puesto(t, x, z, azul) { if (azul) { t.suave(1.36, .05, .74, x, 1.02, z + .12, "#2f5fd0", 0, .02); t.suave(1.2, .94, .44, x, .52, z + .2, "#17357f", 0, .1); t.suave(1.34, .07, .62, x, .05, z + .2, "#2f5fd0", 0, .03); } else { t.suave(1.72, .05, .8, x, .745, z, "#3b84d8", 0, .02); t.caja(1.7, .62, .05, x, .4, z + .3, "#b9b6ae"); [-.88, .88].forEach(function (u) { t.caja(.05, 1.24, 1, x + u, .62, z, "#dbe7ea"); }); } var y = azul ? .27 : 0; t.suave(.58, .36, .035, x + .38, 1.1 + y, z - .08, "#262e3a", 0, .012); t.caja(.5, .3, .01, x + .38, 1.1 + y, z - .105, "#7fd8e6"); t.suave(.5, .09, .48, x, .47, z - .72, "#2f3b4b", 0, .04); t.suave(.46, .55, .07, x, .85, z - .98, "#2f3b4b", 0, .035); t.suave(.48, .07, .46, x, .46, z + .95, "#2a45bf", 0, .03); t.suave(.46, .42, .05, x, .76, z + 1.2, "#2a45bf", 0, .025); [-.17, .17].forEach(function (u) { t.caja(.04, .43, .36, x + u, .215, z + .95, "#8b95a2"); }); }
    function tandem(t, x, z, c) { t.caja(1.75, .05, .07, x, .36, z, "#8d97a4"); [-.62, .62].forEach(function (u) { t.caja(.05, .36, .06, x + u, .18, z, "#20242b"); }); [-.6, 0, .6].forEach(function (u) { t.suave(.53, .06, .47, x + u, .425, z, c, 0, .015); t.suave(.53, .46, .05, x + u, .72, z + .25, c, 0, .014, .16); }); }
    LOGO.b2 = null; conLogo(function () { LOGO.b2 = LOGO.b; });
    var FX = new R.Group(), fx = []; esc.add(FX);
    function limpiaFx() { fx = []; while (FX.children.length) { var m = FX.children[0]; FX.remove(m); if (m.geometry) m.geometry.dispose(); } }
    function arco(a, b, c, h) { var m = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + (h || 7), (a[2] + b[2]) / 2], q = function (t) { var u = 1 - t; return [0, 1, 2].map(function (i) { return u * u * a[i] + 2 * u * t * m[i] + t * t * b[i]; }); }, L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(18, Math.round(L * (L > 26 ? .8 : 1.15))), hi = new R.InstancedMesh(new R.SphereGeometry(L > 26 ? .36 : .13, 6, 5), new R.MeshBasicMaterial({ color: c, toneMapped: false }), n + 1), M4 = new R.Matrix4(); hi.frustumCulled = false; for (var i = 0; i <= n; i++) { var p = q(i / n); M4.makeTranslation(p[0], p[1], p[2]); hi.setMatrixAt(i, M4); } hi.count = 0; FX.add(hi); var bo = [0, 1, 2].map(function () { var x = new R.Mesh(new R.SphereGeometry(L > 26 ? .85 : .36, 10, 8), new R.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })); FX.add(x); return x; }); fx.push(function (t) { hi.count = Math.floor((n + 1) * lim(t / 1.1, 0, 1)); bo.forEach(function (x, j) { var u = (t * .34 + j / 3) % 1, p = q(u); x.visible = t > 1.1; x.position.set(p[0], p[1], p[2]); }); }); }
    function anillo(p, r, c) { [0, 1, 2].forEach(function (j) { var g = new R.RingGeometry(.93, 1, 48); g.rotateX(-PI / 2); var m = new R.Mesh(g, new R.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, toneMapped: false })); m.position.set(p[0], (p[1] || 0) + .16, p[2]); FX.add(m); fx.push(function (t) { var u = (t * .4 + j / 3) % 1; m.scale.setScalar(.4 + u * r); m.material.opacity = (1 - u) * .9; }); }); }
    function baliza(p, c) { var g = new R.ConeGeometry(.34, .62, 4); g.rotateX(PI); var m = new R.Mesh(g, new R.MeshBasicMaterial({ color: c, toneMapped: false })); FX.add(m); fx.push(function (t) { m.position.set(p[0], p[1] + 1.5 + Math.sin(t * 3) * .14, p[2]); m.rotation.y = t * 1.6; }); anillo([p[0], .02 + (p[1] > 4 ? p[1] - 1.4 : 0), p[2]], 2.4, c); }
    var tE = 0, CLA = "", ACT = null;

    /* ==================== EL LUGAR ==================== */
    function arbol(t, x, z, k, c) { t.cil(.1 * k, .15 * k, 1.1 * k, x, .5 * k, z, "#7a5b43", 6); t.bola(.9 * k, x, 1.8 * k, z, c, 1.15); }
    function lejosDe(x, z, m) { return Math.pow(x / (A + 4), 2) + Math.pow(z / (B + 4), 2) > 1 && !VUELTA.some(function (k) { return Math.hypot(x - EST[k][0], (z - EST[k][1])) < 11 + m; }); }
    var FLU = null;
    function lugar() {
      if (mundo) esc.remove(mundo); mundo = new R.Group(); esc.add(mundo); MOV = []; var r = az(77), t = Taller(), i, x, z, a;
      var su = new R.Mesh(new R.CircleGeometry(260, 48), Mat({ color: "#a3bf83", roughness: 1 })); su.rotation.x = -PI / 2; su.position.y = -.1; su.receiveShadow = true; mundo.add(su);
      /* plaza y vía */
      var el = function (ra, rb, y, c) { var g = new R.CircleGeometry(1, 72); g.scale(ra, rb, 1); g.rotateX(-PI / 2); var m = new R.Mesh(g, Mat({ color: c, roughness: 1 })); m.position.y = y; m.receiveShadow = true; mundo.add(m); };
      el(A + 2.9, B + 2.9, -.06, "#e9e4d8"); el(A + 1.9, B + 1.9, -.03, "#5d6673"); el(A - 1.7, B - 1.7, 0, "#efe9dc"); el(A - 2.6, B - 2.6, .015, "#e4dccb"); el(7, 4.6, .03, "#efe9dc");
      for (i = 0; i < 64; i += 2) { a = i / 64 * PI * 2; t.caja(1.1, .02, .14, Math.cos(a) * A, .0, Math.sin(a) * B, "#f4f1e8", -Math.atan2(B * Math.cos(a), -A * Math.sin(a))); }
      VUELTA.forEach(function (k) { var e = EST[k], h = e[0] ? 1 : 0, s = h ? Math.sign(e[0]) : Math.sign(e[1]); if (h) t.caja(7.5, .05, 3.2, s * (A + 4.4), -.03, 0, "#e9e4d8"); else t.caja(3.2, .05, 5.5, 0, -.03, s * (B + 3.6), "#e9e4d8"); });
      /* fuente con el afiliado en el centro */
      t.cil(2.3, 2.5, .5, 0, .25, 0, "#d9d2c2", 28); t.cil(2, 2, .06, 0, .5, 0, "#6fb4dd", 28); t.cil(.55, .7, .9, 0, .75, 0, "#d9d2c2", 18);
      for (i = 0; i < 14; i++) { a = i / 14 * PI * 2 + .2; if (Math.abs(Math.sin(a)) < .3 || Math.abs(Math.cos(a)) < .25) continue; arbol(t, Math.cos(a) * (A - 4.2), Math.sin(a) * (B - 3.7), .8, i % 2 ? "#6b9a5d" : "#7dab63"); t.suave(1.7, .1, .45, Math.cos(a) * (A - 6.6), .5, Math.sin(a) * (B - 5.2), "#8d5a35", 0, .04); t.caja(1.3, .45, .3, Math.cos(a) * (A - 6.6), .22, Math.sin(a) * (B - 5.2), "#cfc7b6"); }
      /* alrededor: árboles, casas y la ciudad al fondo */
      for (i = 0; i < 420; i++) { x = -120 + r() * 240; z = -95 + r() * 150; if (!lejosDe(x, z, 2)) continue; if (z > 6 && Math.abs(x) < 34 && z > 33) continue; arbol(t, x, z, .8 + r() * .9, ["#6b9a5d", "#5b8a55", "#7dab63", "#8ab56c"][Math.floor(r() * 4)]); }
      for (i = 0; i < 46; i++) { x = -110 + r() * 220; z = -46 - r() * 46; var w = 5 + r() * 4, h9 = 5 + r() * 15, c9 = ["#e8dfcf", "#d7dfe6", "#e3cdb6", "#cfd8dd", "#ecd9c4"][Math.floor(r() * 5)]; t.caja(w, h9, w * .8, x, h9 / 2, z, c9); for (var f = 1; f < h9 / 1.6; f++) t.caja(w - .6, .7, w * .8 + .06, x, f * 1.6 - .3, z, "#8ea6bf"); }
      for (i = 0; i < 26; i++) { x = -100 + r() * 200; z = -34 + r() * 70; if (!lejosDe(x, z, 5) || Math.abs(x) < 52) continue; t.caja(3.2, 2.1, 3, x, 1, z, "#f4efe4"); t.cil(0, 2.7, 1.3, x, 2.7, z, i % 2 ? "#c46a45" : "#b5573a", 4, 0, 0, PI / 4); }
      mundo.add(t.malla(MVB));
      /* los que dan la vuelta por la vía */
      FLU = new R.InstancedMesh(new R.SphereGeometry(.2, 8, 6), new R.MeshBasicMaterial({ color: "#ffd27a", toneMapped: false }), 44); FLU.frustumCulled = false; mundo.add(FLU);
      ["#f2f0ea", NAR, "#8fa6bd"].forEach(function (c, j) { var q = Taller(); q.suave(3, .6, 1.4, 0, .58, 0, c, 0, .16); q.suave(1.6, .52, 1.2, -.1, 1.08, 0, "#2c3a4c", 0, .16); [-.9, .9].forEach(function (u) { [-.62, .62].forEach(function (v) { q.cil(.3, .3, .2, u, .3, v, "#1c2027", 12, PI / 2); }); }); var m = q.malla(MV); m.userData = { a: j * 2.1, v: .11 + j * .012 }; mundo.add(m); MOV.push(m); });
      arqui(); opera(); info(); control();
    }
    function base(t, k, w, d, c) { var e = EST[k]; t.suave(w + .8, .3, d + .8, e[0], -.05, e[1], "#d9d2c2", 0, .1); t.suave(w, .3, d, e[0], .02, e[1], c, 0, .08); }

    /* ---------- Arquitectura: el plano del canal, con los seis modelos ---------- */
    var MIN = [], PIN = null, LUG = [[-3.9, -2.1], [.6, -2.5], [4.4, -1.6], [-4.3, 2], [-.2, 1.5], [4.3, 2.1]];
    function arqui() {
      var e = EST.arquitectura, t = Taller(); base(t, "arquitectura", 15.4, 10.6, "#f4f6fa");
      var c = lienzo(1400, 940), g = c.getContext("2d"), tx = textura(c), i; g.fillStyle = "#1c56b8"; g.fillRect(0, 0, 1400, 940); g.strokeStyle = "rgba(255,255,255,.16)"; g.lineWidth = 2; for (i = 0; i <= 1400; i += 50) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 940); g.stroke(); } for (i = 0; i <= 940; i += 50) { g.beginPath(); g.moveTo(0, i); g.lineTo(1400, i); g.stroke(); }
      g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 3; for (i = 0; i < 4; i++) { g.beginPath(); g.ellipse(1130, 330, 70 + i * 50, 42 + i * 32, .3, 0, 7); g.stroke(); } g.strokeStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 520); g.bezierCurveTo(380, 420, 700, 640, 1400, 470); g.stroke(); g.setLineDash([22, 16]); g.lineWidth = 5; LUG.forEach(function (p) { g.strokeRect(700 + p[0] * 95 - 118, 470 + p[1] * 95 - 92, 236, 184); }); g.setLineDash([]); g.lineWidth = 6; g.strokeRect(18, 18, 1364, 904); tx.needsUpdate = true;
      var p = new R.Mesh(new R.PlaneGeometry(14.7, 9.9), Mat({ map: tx, roughness: .8 })); p.rotation.x = -PI / 2; p.position.set(e[0], .185, e[1]); p.receiveShadow = true; mundo.add(p);
      /* lápiz y escuadra gigantes */
      var q = new R.Group(), l = Taller(); l.cil(.32, .32, 6, 0, 3.7, 0, "#F2A51A", 6); l.cil(.32, 0, .8, 0, .3, 0, "#f3d9b0", 6); l.cil(.12, 0, .3, 0, .06, 0, "#2b2e33", 6); l.cil(.34, .34, .35, 0, 6.8, 0, "#c3c9d0", 12); l.cil(.33, .33, .5, 0, 7.2, 0, "#e58a98", 12); q.add(l.malla(MV)); q.position.set(e[0] - 6.6, .2, e[1] - 4.2); q.rotation.z = -.16; q.rotation.x = .1; mundo.add(q);
      t.caja(4.6, .1, .5, e[0] + 4.7, .24, e[1] + 4.35, "#ffd27a"); for (i = 0; i < 12; i++) t.caja(.03, .02, i % 3 ? .16 : .28, e[0] + 2.6 + i * .37, .3, e[1] + 4.22, "#6b4a10");
      mundo.add(t.malla(MV));
      /* las seis maquetas */
      MIN = LUG.map(function (u, i) {
        var m = Taller(), gr = new R.Group();
        if (i === 0) { m.caja(2.2, 1.7, 1.5, 0, .85, 0, "#eceff3"); m.caja(2.24, .32, 1.54, 0, 1.35, 0, "#1f4fc4"); [-.7, 0, .7].forEach(function (x) { m.caja(.5, .6, .04, x, .55, .77, "#8fb8d8"); }); m.caja(2.3, .08, 1.6, 0, 1.74, 0, "#c3c9d0"); }
        else if (i === 1) { m.caja(1.6, 1.15, 1.2, 0, .57, 0, "#f3e3c8"); m.caja(1.64, .26, 1.24, 0, .98, 0, "#1f4fc4"); m.caja(.5, .7, .04, 0, .35, .62, "#8fb8d8"); }
        else if (i === 2) { m.caja(1.15, .8, 1, 0, .4, 0, "#fbfaf5"); m.caja(1.19, .2, 1.04, 0, .1, 0, "#2f8a4c"); m.cil(0, .98, .55, 0, 1.06, 0, "#b5573a", 4, 0, 0, PI / 4); m.caja(.32, .52, .04, 0, .3, .52, "#1f4fc4"); }
        else if (i === 3) { m.caja(1.9, 1.35, 1.3, 0, .67, 0, "#aebac5"); m.caja(.75, .8, .06, .5, .42, .66, "#1f4fc4"); m.caja(.5, .5, .05, -.5, .3, .66, "#dfe6ec"); m.caja(.5, .14, .06, -.5, 1.05, .67, "#fff"); m.caja(.14, .5, .06, -.5, 1.05, .67, "#fff"); }
        else if (i === 4) { m.suave(1.9, .5, .95, 0, .5, 0, "#fff", 0, .1); m.suave(1.1, .45, .85, -.2, .9, 0, "#22344f", 0, .1); m.caja(1.92, .12, .97, 0, .46, 0, TUR); [-.6, .6].forEach(function (x) { [-.42, .42].forEach(function (z) { m.cil(.2, .2, .14, x, .22, z, "#1c2027", 12, PI / 2); }); }); }
        else { m.caja(.9, .65, .8, -.5, .32, .2, "#f4efe4"); m.cil(0, .8, .45, -.5, .87, .2, "#c46a45", 4, 0, 0, PI / 4); m.cil(.03, .07, 2, .6, 1, -.1, "#8d97a4", 8); m.bola(.12, .6, 2.05, -.1, "#ff6a4d"); [.3, .5].forEach(function (rd) { m.cil(rd, rd, .03, .6, 2.05, -.1, TUR, 20, PI / 2); m.cil(rd - .06, rd - .06, .04, .6, 2.05, -.1, "#cfeeee", 20, PI / 2); }); }
        gr.add(m.malla(MV)); gr.position.set(e[0] + u[0], .2, e[1] + u[1]); gr.userData = { k: 1.25, q: 1.25 }; mundo.add(gr); return gr;
      });
      var pi9 = Taller(); pi9.bola(.6, 0, 2.1, 0, CAR); pi9.bola(.24, 0, 2.1, .46, "#fff"); pi9.cil(.5, 0, 1.6, 0, 1, 0, CAR, 14); PIN = pi9.malla(MV); PIN.position.set(e[0] + 1.9, -9, e[1] + .1); PIN.visible = false; mundo.add(PIN);
    }

    /* ---------- Operativa: una oficina en marcha ---------- */
    var OF = { x: 0, zf: 25.6, W: 12, D: 9 }, AVI = null;
    function opera() {
      var t = Taller(), z0 = OF.zf - OF.D, zc = OF.zf - OF.D / 2, W = OF.W, D = OF.D, H = 2.9, i, j; OF.z0 = z0; t.caja(W + .4, .2, D + .4, 0, 0, zc, "#b8b2a5"); for (i = 0; i < 10; i++) for (j = 0; j < 7; j++) t.caja(1.17, .02, 1.25, -W / 2 + .6 + i * 1.2, .11, z0 + .65 + j * 1.285, (i + j) % 2 ? "#ebe8e0" : "#dedad0");
      t.caja(W + .3, H, .16, 0, H / 2, z0 - .08, "#1f4fc4"); t.caja(.16, H, D * .7, -W / 2 - .08, H / 2, z0 + D * .35, "#f3f1ea"); t.caja(.16, .95, D * .3, -W / 2 - .08, .47, OF.zf - D * .15, "#f3f1ea"); t.caja(.16, .95, D, W / 2 + .08, .47, zc, "#f3f1ea"); [-1, 1].forEach(function (s) { t.caja(4.6, .8, .16, s * 3.7, .4, OF.zf + .08, "#d7d9dc"); t.caja(4.6, .08, .22, s * 3.7, .82, OF.zf + .08, "#fff"); }); t.caja(2.7, .02, 1.7, 0, .06, OF.zf + 1, "#1c6fd0");
      [-3.7, 0, 3.7].forEach(function (x) { puesto(t, x, z0 + 1.8); }); [[-2.6, 4.9], [2.6, 4.9], [2.6, 6.4]].forEach(function (p) { tandem(t, p[0], z0 + p[1], "#2a45bf"); });
      t.suave(.5, 1, .36, -2.4, .55, OF.zf - 1.5, "#eef0f2", 0, .04); t.suave(.62, .42, .07, -2.4, 1.25, OF.zf - 1.5, "#1b2431", 0, .02, -.22); [[-5.2, 3.4], [5.2, 8]].forEach(function (p) { t.cil(.26, .2, .5, p[0], .35, z0 + p[1], "#efeae0", 10); t.bola(.45, p[0], 1, z0 + p[1], "#6b9a5d", 1.2); }); mundo.add(t.malla(MV));
      var l = rotulo(3, 1.08, "b2"); l.position.set(-3.6, 2.1, z0 + .02); mundo.add(l);
      var c = lienzo(1024, 200), tx = textura(c), m = new R.Mesh(new R.PlaneGeometry(6, 1.17), new R.MeshBasicMaterial({ map: tx, side: R.DoubleSide, toneMapped: false })); m.position.set(1.8, 3.65, z0 + .05); mundo.add(m); AVI = { m: m, t: "", pon: function (s, co) { if (AVI.t === s) return; AVI.t = s; var g = c.getContext("2d"); g.fillStyle = co; g.fillRect(0, 0, 1024, 200); g.fillStyle = "#fff"; g.font = "700 104px Outfit, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, 512, 108, 960); tx.needsUpdate = true; } };
    }

    /* ---------- Información: del registro suelto al tablero ---------- */
    var DAT = null, NX = 9, NZ = 5, ALT = [], PAN = null;
    function info() {
      var e = EST.informacion, t = Taller(), r = az(9), i; base(t, "informacion", 15, 11, "#eef1f8"); t.caja(12.4, .16, 6.4, e[0], .17, e[1] + 1.5, "#dfe5f1"); t.suave(9.6, 5.5, .3, e[0], 3.5, e[1] - 4.6, "#131f3a", 0, .12); [-3, 3].forEach(function (x) { t.caja(.3, 1, .3, e[0] + x, .6, e[1] - 4.6, "#8d97a4"); }); mundo.add(t.malla(MV));
      DAT = new R.InstancedMesh(new R.BoxGeometry(.82, 1, .82), Mat({ color: "#ffffff", roughness: .5 }), NX * NZ); DAT.frustumCulled = false; DAT.castShadow = true; mundo.add(DAT); ALT = []; for (i = 0; i < NX * NZ; i++) { var x = i % NX, z = Math.floor(i / NX), h = .7 + (NZ - z) * .16 + (x < 6 ? x * .3 : (9 - x) * .5) * (.75 + r() * .4) + r() * .25; ALT.push({ h: h, x: e[0] - 5 + x * 1.25, z: e[1] - .9 + z * 1.2, rx: (r() - .5) * 13, ry: 1 + r() * 4.6, rz: (r() - .5) * 7, g: r() * 6, p: [e[0], 1, e[1], .5, 0], n: x }); DAT.setColorAt(i, new R.Color("#7f9fdc")); }
      var c = lienzo(1400, 790), tx = textura(c), m = new R.Mesh(new R.PlaneGeometry(9.2, 5.1), new R.MeshBasicMaterial({ map: tx, toneMapped: false })); m.position.set(e[0], 3.5, e[1] - 4.43); mundo.add(m); PAN = { c: c, tx: tx, k: -1 };
    }
    /* el tablero: formas sin cifras */
    function pantalla(p, alerta) {
      var k = Math.round(p * 40) + (alerta ? 100 : 0); if (k === PAN.k) return; PAN.k = k; var g = PAN.c.getContext("2d"), i, v = [.35, .5, .45, .62, .58, .8, .7, .9]; g.fillStyle = "#0b1f4b"; g.fillRect(0, 0, 1400, 790);
      [["#1550B8", 0], ["#00807F", 1], [alerta ? "#C21F3F" : "#683065", 2]].forEach(function (q) { g.fillStyle = q[0]; g.beginPath(); g.roundRect(50 + q[1] * 440, 46, 420, 170, 26); g.fill(); g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.roundRect(84 + q[1] * 440, 84, 150 * Math.min(1, p * 2), 40, 10); g.fill(); g.fillStyle = "rgba(255,255,255,.45)"; g.beginPath(); g.roundRect(84 + q[1] * 440, 146, 260 * Math.min(1, p * 2), 22, 8); g.fill(); });
      g.fillStyle = "#132c63"; g.beginPath(); g.roundRect(50, 250, 860, 490, 26); g.fill(); v.forEach(function (h, i) { var a = h * 360 * lim(p * 2.4 - i * .16, 0, 1); g.fillStyle = i > 5 ? "#ffb25e" : "#5f8df0"; g.beginPath(); g.roundRect(92 + i * 100, 706 - a, 66, a, [12, 12, 0, 0]); g.fill(); }); g.strokeStyle = "#4fe3d6"; g.lineWidth = 9; g.lineJoin = g.lineCap = "round"; g.beginPath(); v.forEach(function (h, i) { if (i / 7 > p * 1.3) return; g[i ? "lineTo" : "moveTo"](125 + i * 100, 640 - h * 330); }); g.stroke();
      g.fillStyle = "#132c63"; g.beginPath(); g.roundRect(940, 250, 410, 490, 26); g.fill(); g.lineWidth = 58; g.lineCap = "butt"; g.strokeStyle = "rgba(255,255,255,.14)"; g.beginPath(); g.arc(1145, 495, 125, 0, 7); g.stroke(); g.strokeStyle = "#4fe3d6"; g.beginPath(); g.arc(1145, 495, 125, -PI / 2, -PI / 2 + PI * 2 * .72 * p); g.stroke();
      if (alerta) { g.fillStyle = "#fff"; g.font = "800 120px Outfit, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!", 1300, 135); } PAN.tx.needsUpdate = true;
    }
    var FASE = 2, M4 = new R.Matrix4(), QT = new R.Quaternion(), EU = new R.Euler(), VP = new R.Vector3(), VS = new R.Vector3(), CO = new R.Color(), pCol = -1;
    function datos(dt) {
      var k = 1 - Math.exp(-dt * 3.4), e = EST.informacion; ALT.forEach(function (d, i) {
        var q = FASE === 0 ? [e[0] + d.rx, d.ry + Math.sin(T * 1.1 + d.g) * .3, e[1] + 1 + d.rz, .42, d.g + T * .5] : FASE === 1 ? [d.x, .62, d.z, .72, 0] : [d.x, .25 + d.h / 2, d.z, d.h, 0]; for (var j = 0; j < 5; j++) d.p[j] += (q[j] - d.p[j]) * k; EU.set(FASE ? d.p[4] * .3 : d.p[4] * .7, d.p[4], 0); QT.setFromEuler(EU); var s = FASE === 0 ? .55 : 1; d.s = (d.s || 1) + (s - (d.s || 1)) * k; M4.compose(VP.set(d.p[0], d.p[1], d.p[2]), QT, VS.set(d.s, d.p[3], d.s)); DAT.setMatrixAt(i, M4);
      }); DAT.instanceMatrix.needsUpdate = true; if (pCol !== FASE) { pCol = FASE; ALT.forEach(function (d, i) { DAT.setColorAt(i, CO.set(FASE === 0 ? ["#5f8df0", "#00A6A5", "#ffb25e", "#a37bd0"][i % 4] : FASE === 1 ? "#7f9fdc" : d.n === 5 ? NAR : d.n === 6 ? "#ffb25e" : "#6f93dc")); }); DAT.instanceColor.needsUpdate = true; }
    }

    /* ---------- Control: el ciclo de cinco etapas ---------- */
    var PED = [], TRA = [], RC = 5.6;
    function ang(i) { return PI / 2 + .62 - i * PI * 2 / 5; }
    function control() {
      var e = EST.control, t = Taller(), i; t.cil(8.3, 8.5, .3, e[0], 0, e[1], "#d9d2c2", 48); t.cil(8, 8, .3, e[0], .05, e[1], "#faf3f4", 48); mundo.add(t.malla(MV)); TRA = []; PED = [];
      for (i = 0; i < 5; i++) { var a0 = ang(i) - .2, g = new R.RingGeometry(RC - .3, RC + .3, 24, 1, -a0, PI * 2 / 5 - .4); g.rotateX(-PI / 2); var m = new R.Mesh(g, new R.MeshBasicMaterial({ color: "#e3c4cc", toneMapped: false })); m.position.set(e[0], .22, e[1]); mundo.add(m); TRA.push(m); }
      /* en el centro, la oficina que se cuida */
      var o = Taller(); o.cil(1.9, 2, .4, 0, .2, 0, "#fff", 30); o.caja(1.9, 1.2, 1.3, 0, 1, 0, "#eceff3"); o.caja(1.94, .28, 1.34, 0, 1.4, 0, "#1f4fc4"); [-.55, .1].forEach(function (x) { o.caja(.45, .5, .04, x, .8, .67, "#8fb8d8"); }); o.caja(.36, .7, .05, .65, .75, .67, CAR); var og = o.malla(MV); og.position.set(e[0], .2, e[1]); mundo.add(og);
      for (i = 0; i < 5; i++) {
        var a = ang(i), x = e[0] + Math.cos(a) * RC, z = e[1] + Math.sin(a) * RC, p = Taller(), q = Taller(), gr = new R.Group(); p.cil(.95, 1.05, .7, x, .5, z, "#fff", 24); p.cil(.98, .98, .08, x, .86, z, CAR, 24); mundo.add(p.malla(MV));
        if (i === 0) { q.cil(.62, .62, .12, 0, .75, 0, CAR, 28, PI / 2); q.cil(.48, .48, .14, 0, .75, 0, "#cfe8f5", 28, PI / 2); q.caja(.17, .8, .14, .56, .02, 0, "#3a2a2e", 0, 0, .7); }
        else if (i === 1) { [[-.55, .25], [0, .7], [.55, .4], [.15, 1.25]].forEach(function (b, j) { q.bola(j === 1 ? .24 : .17, b[0], b[1], 0, j === 1 ? CAR : "#6f93dc"); }); q.caja(.72, .06, .06, -.27, .48, 0, "#8d97a4", 0, 0, .68); q.caja(.62, .06, .06, .28, .55, 0, "#8d97a4", 0, 0, -.5); q.caja(.06, .55, .06, .08, .98, 0, "#8d97a4", 0, 0, -.26); }
        else if (i === 2) { q.cil(.5, .5, .24, 0, .75, 0, CAR, 24, PI / 2); for (var d = 0; d < 8; d++) q.caja(.2, .24, .24, Math.cos(d * PI / 4) * .6, .75 + Math.sin(d * PI / 4) * .6, 0, CAR, 0, 0, d * PI / 4); q.cil(.2, .2, .28, 0, .75, 0, "#fff", 18, PI / 2); }
        else if (i === 3) { q.suave(1, 1.3, .1, 0, .75, 0, "#fff", 0, .04); q.caja(1.02, .24, .11, 0, 1.28, 0, CAR); [0, 1, 2].forEach(function (j) { q.caja(j === 2 ? .45 : .7, .08, .12, j === 2 ? -.125 : 0, 1 - j * .24, 0, "#9fb2cf"); }); q.cil(.15, .15, .13, .28, .34, 0, NAR, 16, PI / 2); }
        else { q.cil(.7, .7, .16, 0, .75, 0, "#12805A", 30, PI / 2); q.caja(.17, .42, .2, -.2, .66, .02, "#fff", 0, 0, .8); q.caja(.17, .78, .2, .14, .78, .02, "#fff", 0, 0, -.65); }
        gr.add(q.malla(MV)); gr.position.set(x, 1, z); gr.userData = { k: 1.1, q: 1.1, y: 1 }; mundo.add(gr); PED.push(gr);
      }
    }

    /* ==================== GENTE ==================== */
    var ASE = [], CLI = [], EQ = {}, PAS = [];
    function anda(a, pts, v, cb) { var d = G.largo(a, pts) / (v || 1.6); a.sm = 0; a.br = ""; G.guia(a, pts, T, T + Math.max(.05, d), cb || null); return d; }
    function ve1(a, v) { if (v) { if (a.oculta) { a.oculta = 0; a.sucia = 2; } } else if (!a.oculta) a.oculta = 1; }
    function pon(a, x, z, y, s) { a.mov = null; a.x = x; a.z = z; a.meta = a.yaw = y; a.sm = a.s = s || 0; a.br = ""; a.sucia = 2; }
    function paseo(a) { var an = rz() * PI * 2, k = .35 + rz() * .5, p = []; for (var i = 0; i < 3; i++) { an += .5 + rz() * .9; p.push([Math.cos(an) * (A - 4) * k, Math.sin(an) * (B - 3) * k]); } if (p.some(function (q) { return Math.hypot(q[0], q[1]) < 3.4; })) p = p.map(function (q) { var h = Math.hypot(q[0], q[1]); return h < 3.4 ? [q[0] / h * 3.6, q[1] / h * 3.6] : q; }); anda(a, p, 1.1 + rz() * .4, function () { a.br = rz() < .4 ? "celular" : ""; var t9 = T + 1 + rz() * 5; PAS.push([t9, a]); }); }
    function gente() {
      G.vacia(); PAS = []; var ca = function (x, z, y, o) { var a = G.nueva(Object.assign({ x: x, z: z, fijo: true, rol: "x" }, o)); a.meta = a.yaw = y; return a; }, eq = { ropa: "#f3f6fa", pant: MAR };
      for (var i = 0; i < 15; i++) { var a = G.nueva({ x: (rz() - .5) * 20, z: (rz() < .5 ? -1 : 1) * (3.5 + rz() * 2), rol: "paso" }); if (i % 5 === 1) G.viste(a, i * 3); paseo(a); }
      ASE = [-3.7, 0, 3.7].map(function (x) { return ca(x, OF.z0 + 1.08, 0, eq); }); CLI = [[-3.2, 4.9], [-2.6, 4.9], [2, 4.9], [3.2, 4.9], [2.6, 6.4], [-3.7, 2.75], [3.7, 2.75]].map(function (p, i) { var b = ca(p[0], OF.z0 + p[1], PI, {}); b.sit = p; if (i === 3) G.viste(b, 3); return b; });
      var q = EST.arquitectura; EQ.arq = [ca(q[0] - 7.1, q[1] + 1.2, PI / 2, eq), ca(q[0] + 7.1, q[1] - .4, -PI / 2, eq), ca(q[0] - 1.6, q[1] + 4.9, PI, eq)]; q = EST.informacion; EQ.inf = [ca(q[0] - 6.7, q[1] + 1, PI / 2, eq), ca(q[0] + 6.7, q[1] + 2, -PI / 2, eq)]; q = EST.control; EQ.con = [ca(q[0] - 2.8, q[1] + 1.2, PI / 2 + .3, eq), ca(q[0] + 2.9, q[1] - .4, -PI / 2, eq)]; EQ.arq[0].br = EQ.inf[1].br = "celular";
      ACT = G.nueva({ x: 0, z: 6, ropa: NAR, pant: "#1F2A3E", rol: "act", k: 1.05, lar: false }); oficina(-1);
    }
    /* la oficina según el momento del día: -1 normal, 0 apertura, 1 atención, 2 novedad, 3 cierre */
    var MOM = -1;
    function oficina(i) {
      MOM = i; ASE.forEach(function (a, j) { if (i === 0) { pon(a, -5.3, OF.z0 + 3.2 + j * .8, PI); ve1(a, true); var x = [-3.7, 0, 3.7][j]; anda(a, [[-5.2, OF.z0 + .35], [x, OF.z0 + .35], [x, OF.z0 + 1.08, 0]], 2, function () { a.sm = 1; a.meta = 0; a.br = "tecla"; }); } else { pon(a, [-3.7, 0, 3.7][j], OF.z0 + 1.08, 0, 1); a.br = i === 2 ? "" : "tecla"; } });
      CLI.forEach(function (c, j) { pon(c, c.sit[0], OF.z0 + c.sit[1], PI, 1); ve1(c, i !== 0); if (i === 2 && j < 5) c.br = j % 2 ? "saluda" : ""; if (i === 3) anda(c, [[c.sit[0] < 0 ? -.8 : .8, OF.z0 + c.sit[1] - .7], [(j % 3 - 1) * .5, OF.zf - .6], [(j % 3 - 1) * .5, OF.zf + 1.4], [j % 2 ? 9 : -9, OF.zf + 2.4 + j * .15]], 1.7 + j * .1, function () { ve1(c, false); }); });
      AVI.pon(i === 0 ? "Abrimos" : i === 2 ? "Sistema caído" : i === 3 ? "Cerrado" : "En servicio", i === 2 ? CAR : i === 3 ? "#5F7190" : i === 0 ? TUR : "#122a66");
    }

    /* ==================== LO QUE PASA EN CADA ETAPA ==================== */
    /* modo «d»: el detalle; modo «p»: el paso a paso. Se llevan a la misma escena */
    var PASO = { control: [0, 1, 3, 4], operativa: [0, 1, 2, 3], informacion: [0, 1, 2, 3] }, ALE = false, PT = 1, tFoco = 0;
    function pt(k, h) { return [EST[k][0], h === undefined ? 2 : h, EST[k][1]]; }
    function neutro() { limpiaFx(); tE = 0; MIN.forEach(function (m) { m.userData.q = 1.25; m.userData.b = 0; }); PED.forEach(function (m) { m.userData.q = 1.1; }); TRA.forEach(function (m) { m.material.color.set("#e3c4cc"); }); PIN.visible = false; FASE = 2; ALE = false; PT = 1; if (MOM !== -1) oficina(-1); }
    function quieto(k) { neutro(); CLA = k; if (EST[k]) { var e = EST[k], q = { arquitectura: [e[0] + 2.4, e[1] + 6, PI], operativa: [5.2, OF.zf + 1.6, -.6], informacion: [e[0] + 1, e[1] + 6.2, PI], control: [e[0] + 1.6, e[1] + 9, PI] }[k]; pon(ACT, q[0], q[1], q[2]); } else pon(ACT, 2.6, 4.2, .4); }
    function etapa(k, modo, i, C) {
      var ig = CLA === k; neutro(); CLA = k; var e = EST[k], a = C.a, j = modo === "p" && PASO[k] ? PASO[k][i] : i;
      if (k === "arquitectura") {
        if (modo === "d") { MIN.forEach(function (m, n) { m.userData.q = n === i ? 1.75 : 1; }); var p = LUG[i]; baliza([e[0] + p[0], 2.6, e[1] + p[1]], a); llega([e[0] + p[0] + 1.9, e[1] + p[1] + 1.1, -PI / 2 - .5], ig); }
        else if (i === 0) { [[-2.4, .3], [2.6, .6], [2.2, 3.4]].forEach(function (p, n) { anillo([e[0] + p[0], .1, e[1] + p[1]], 2.2 + n * .5, n === 1 ? a : "#ffffff"); }); llega([e[0] + .6, e[1] + 3.6, PI], ig); }
        else if (i === 1) { MIN.forEach(function (m, n) { m.userData.b = 1; m.userData.f = n; }); llega([e[0] + 1.8, e[1] + 4.3, PI], ig); }
        else if (i === 2) { PIN.visible = true; PIN.userData.t = T; anillo([PIN.position.x, .1, PIN.position.z], 3, a); llega([e[0] + 3.4, e[1] + .8, -PI / 2], ig); }
        else { arco(pt(k, 1.4), [0, 2.6, OF.zf - 4], a, 9); llega([e[0] + 6.6, e[1] + 2.6, PI / 2], ig); }
      }
      if (k === "operativa") {
        oficina(j); if (j === 0) { baliza([-2.4, 1.4, OF.zf - 1.5], a); llega([-2.4, OF.zf - .7, PI], ig, [[0, OF.zf + .8], [-.6, OF.zf - .7]]); }
        if (j === 1) { pon(ACT, 5, OF.zf + 2, -PI / 2); anda(ACT, [[.2, OF.zf + 1], [0, OF.zf - .5], [-1.9, OF.zf - .75, -2.6]], 2.2, function () { ACT.br = "toma"; var u = [[-2.4, OF.zf - .75, PI]]; setTimeout(function () { if (CLA !== k || MOM !== 1) return; anda(ACT, [[-.4, OF.zf - 1.6], [-.3, OF.z0 + 3.6], [0, OF.z0 + 2.75, PI]], 2, function () { ACT.sm = 1; ACT.meta = PI; }); }, 1500); }); }
        if (j === 2) { tFoco = T; anillo([0, .1, OF.z0 + 1.8], 4, a); pon(ACT, 5, OF.zf + 1.5, -PI / 2); anda(ACT, [[.2, OF.zf + 1], [.3, OF.z0 + 3.4], [1.2, OF.z0 + 2.7, PI]], 2.6, function () { ACT.br = "tecla"; }); }
        if (j === 3) { arco([2, 3.4, OF.z0 + 1], pt("informacion", 2.4), a, 9); pon(ACT, .8, OF.z0 + 3, PI); }
      }
      if (k === "informacion") {
        FASE = j === 0 ? 0 : j === 1 ? 1 : 2; if (j === 0) arco([0, 3, OF.z0 + 1], pt(k, 3.4), a, 8); PT = j === 3 ? 0 : j === 2 ? .001 : .001; if (j < 3) pantalla(0, false); ALE = j === 3;
        if (j === 2) baliza([e[0] - 5 + 5 * 1.25, 3.4, e[1] + 1.5], a); llega(j === 3 ? [e[0] + 2.6, e[1] - 2.3, PI] : [e[0] - 5.6 + j * 2.2, e[1] + 5.3, PI], ig);
      }
      if (k === "control") {
        TRA.forEach(function (m, n) { m.material.color.set(n < j ? CAR : "#e3c4cc"); }); PED.forEach(function (m, n) { m.userData.q = n === j ? 1.75 : 1; }); var g = PED[j].position; anillo([g.x, .15, g.z], 2.6, a); var an = ang(j), q = [e[0] + Math.cos(an) * (RC - 1.9), e[1] + Math.sin(an) * (RC - 1.9), Math.atan2(Math.cos(an), Math.sin(an))], r = [];
        if (ig && ACT.tag > j - 2 && ACT.tag < j) { for (var u = 1; u < 6; u++) { var b = ang(j - 1) + (ang(j) - ang(j - 1)) * u / 6; r.push([e[0] + Math.cos(b) * (RC - 1.9), e[1] + Math.sin(b) * (RC - 1.9)]); } anda(ACT, r.concat([q]), 2.6); } else pon(ACT, q[0], q[1], q[2]); ACT.tag = j;
        if (j === 4) arco([g.x, 2.6, g.z], pt("arquitectura", 1.6), a, 8);
      }
    }
    function llega(p, ig, ant) { if (ig && Math.hypot(ACT.x - p[0], ACT.z - p[1]) < 16) anda(ACT, (ant || []).concat([p]), 3); else pon(ACT, p[0], p[1], p[2]); }
    /* lo que un subproceso le entrega al siguiente */
    function enlace(i, C) { neutro(); CLA = "ciclo"; var a = VUELTA[i], b = VUELTA[(i + 1) % 4], q = function (k) { return k === "operativa" ? [0, 3, OF.z0 + 2] : pt(k, k === "control" ? 2.6 : 2); }; arco(q(a), q(b), C.a, 9); anillo([EST[a][0], .1, EST[a][1]], 8, "#ffffff"); anillo([EST[b][0], .1, EST[b][1]], 8, C.a); pon(ACT, 2.6, 4.2, .4); }

    /* ==================== CÁMARA ==================== */
    var K = { x: 0, y: 0, z: 0, yaw: .3, pit: .5, r: 150 }, D = { x: 0, y: 0, z: 0, yaw: .3, pit: .5, r: 150 }, MG = { l: 0, r: 0, t: 0, b: 0 }, VW = 1, VH = 1, VUE = null, mano = 0;
    function medir() { VW = cv.clientWidth || innerWidth; VH = cv.clientHeight || innerHeight; ren.setPixelRatio(DPR); ren.setSize(VW, VH, false); cam.aspect = VW / VH; cam.setViewOffset(VW, VH, (MG.r - MG.l) / 2, (MG.b - MG.t) / 2, VW, VH); cam.updateProjectionMatrix(); }
    function radio(w) { var tx = Math.tan(cam.fov * PI / 360) * Math.max(260, VW - MG.l - MG.r) / VH, ty = Math.tan(cam.fov * PI / 360) * Math.max(200, VH - MG.t - MG.b) / VH; return Math.max(w / 2 / tx, w * .32 / ty); }
    function ve(o, ya) { D = Object.assign({}, D, o); mano = 0; if (ya) { K = Object.assign({}, D); VUE = null; } else { var L = Math.hypot(D.x - K.x, D.z - K.z); VUE = { a: Object.assign({}, K), t: 0, d: lim(.9 + L / 42, 1, 2.6), h: L > 16 ? lim(L * .42, 6, 60) : 0 }; } sombra(); }
    function sombra() { var L = lim(D.r * .42, 16, 74); sol.target.position.set(D.x, 0, D.z); sol.position.set(D.x - 42, 58, D.z + 30); var c = sol.shadow.camera; c.left = c.bottom = -L; c.right = c.top = L; c.near = 5; c.far = 170; c.updateProjectionMatrix(); sucio = 3; }
    function camara(dt) {
      if (VUE) { VUE.t += dt / VUE.d; var u = lim(VUE.t, 0, 1), e = u * u * u * (u * (u * 6 - 15) + 10); ["x", "y", "z", "yaw", "pit", "r"].forEach(function (q) { K[q] = VUE.a[q] + (D[q] - VUE.a[q]) * e; }); K.r += Math.sin(u * PI) * VUE.h; K.pit += Math.sin(u * PI) * VUE.h * .004; if (u >= 1) VUE = null; } else { var k = 1 - Math.exp(-dt * 6); ["x", "y", "z", "yaw", "pit", "r"].forEach(function (q) { K[q] += (D[q] - K[q]) * k; }); if (T - mano > 6 || !mano) D.yaw += Math.sin(T * .16) * dt * .012; }
      var cp = Math.cos(K.pit); cam.position.set(K.x + Math.sin(K.yaw) * cp * K.r, Math.max(.8, K.y + Math.sin(K.pit) * K.r), K.z + Math.cos(K.yaw) * cp * K.r); cam.lookAt(K.x, K.y, K.z); esc.fog.near = Math.max(90, K.r * 1.5); esc.fog.far = esc.fog.near + 240;
    }
    var ptr = {}, mov = 0, toca = function () {}; function gira(dx, dy) { VUE = null; D.yaw -= dx * .0052; D.pit = lim(D.pit + dy * .004, .1, 1.35); mano = T; }
    cv.addEventListener("pointerdown", function (e) { ptr[e.pointerId] = [e.clientX, e.clientY]; mov = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} }); cv.addEventListener("pointermove", function (e) { var p = ptr[e.pointerId]; if (!p) return; var ids = Object.keys(ptr); if (ids.length === 2) { var o = ptr[ids[0] === String(e.pointerId) ? ids[1] : ids[0]], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); VUE = null; D.r = lim(D.r * d0 / Math.max(20, d1), 6, 260); mano = T; } else { mov += Math.abs(e.clientX - p[0]) + Math.abs(e.clientY - p[1]); gira(e.clientX - p[0], e.clientY - p[1]); } ptr[e.pointerId] = [e.clientX, e.clientY]; });
    function suelta(e) { if (ptr[e.pointerId] && mov < 6 && e.type === "pointerup") toca(e); delete ptr[e.pointerId]; } cv.addEventListener("pointerup", suelta); cv.addEventListener("pointercancel", suelta); cv.addEventListener("wheel", function (e) { e.preventDefault(); VUE = null; D.r = lim(D.r * Math.exp(e.deltaY * .001), 6, 260); mano = T; }, { passive: false });
    var VI = { arquitectura: { yaw: .2, pit: .74, w: 17.5, y: .6 }, operativa: { yaw: .42, pit: .6, w: 16, y: 1 }, informacion: { yaw: -.28, pit: .4, w: 17.5, y: 2.2 }, control: { yaw: .1, pit: .62, w: 17.5, y: .8 } };
    function sitio(k, ya) { var e = EST[k], v = VI[k]; ve({ x: e[0], y: v.y, z: e[1], yaw: v.yaw, pit: v.pit, r: radio(v.w) }, ya); }
    /* los cuatro sitios a la vez, sin importar la forma de la ventana */
    function todo(ya) { var tv = Math.tan(cam.fov * PI / 360), ch = innerWidth <= 820; ve({ x: 0, y: 0, z: -1, yaw: 0, pit: ch ? .8 : .47, r: Math.max(44 / (tv * VW / VH), (ch ? 22 : 14) / (tv * Math.max(.35, (VH - MG.t - MG.b) / VH))) }, ya); }
    function mirar(k, modo, i) {
      var e = EST[k], v = VI[k], j = modo === "p" && PASO[k] ? PASO[k][i] : i, o = function (x, y, z, w, pi, ya) { ve({ x: x, y: y, z: z, yaw: ya === undefined ? v.yaw : ya, pit: pi || v.pit, r: radio(w) }); };
      if (k === "arquitectura") return modo === "d" ? o(e[0] + LUG[i][0] * .8, 1, e[1] + LUG[i][1] * .7, 12, .52) : i === 3 ? o(-15, 3, 9, 50, .5, .1) : i === 2 ? o(e[0] + 1.4, 1, e[1], 13, .5) : sitio(k);
      if (k === "operativa") return j === 3 ? o(14, 3, 13, 48, .5, .1) : j === 0 ? o(-1.4, 1, OF.zf - 3.6, 12.5, .55) : j === 2 ? o(.4, 1.6, OF.z0 + 2.4, 12, .42, .2) : o(-.4, 1, OF.zf - 4, 12.5, .56);
      if (k === "informacion") return j === 0 ? o(20, 3, 9, 38, .4, .15) : j === 3 ? o(e[0], 3.2, e[1] - 3, 12, .16, -.1) : o(e[0], 1.6, e[1] + 1, 15, j === 1 ? .7 : .46);
      if (k === "control") return j === 4 && modo === "d" ? o(-12, 3, -13, 42, .5, .15) : o(e[0] + (PED[j].position.x - e[0]) * .5, 1.2, e[1] + (PED[j].position.z - e[1]) * .5, 12, .48);
    }
    function mirarEnlace(i) { var a = EST[VUELTA[i]], b = EST[VUELTA[(i + 1) % 4]]; ve({ x: (a[0] + b[0]) / 2, y: 2, z: (a[1] + b[1]) / 2, yaw: [.12, -.12, -.16, .16][i], pit: .5, r: radio(58) }); }

    /* ==================== CUADRO Y CALIDAD ==================== */
    var tm = [], NIT = { 3: [1.5, 1.2, 1], 2: [1.15, .95, .8], 1: [.9, .75, .6] }, NI = 0, V = new R.Vector3();
    function supone() { var g = ren.getContext(), x = g.getExtension("WEBGL_debug_renderer_info"), n = x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : ""; return /swiftshader|basic render|llvmpipe|software/i.test(n) ? 0 : /nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|arc\(tm\) [ab]\d|apple m\d/i.test(n) ? 3 : 2; }
    function nivel(n) { NIVEL = n; NI = 0; tm = []; pCol = -1; DPR = Math.min(window.devicePixelRatio || 1, NIT[n][0]); MV = Mat({ vertexColors: true, roughness: .62 }); MVB = Mat({ vertexColors: true, roughness: .9 }); hem.intensity = n > 2 ? .75 : 1.3; sol.castShadow = n > 1; G.materiales(Mat, false); lugar(); gente(); medir(); sombra(); }
    function cuadro(dt, oy) {
      T += dt; tE += dt; camara(dt); var i, a;
      MOV.forEach(function (m) { var u = m.userData; u.a -= u.v * dt; m.position.set(Math.cos(u.a) * (A + .85), 0, Math.sin(u.a) * (B + .85)); m.rotation.y = -Math.atan2(-(B + .85) * Math.cos(u.a), (A + .85) * Math.sin(u.a)); });
      /* la vuelta: del diseño a la operación, a la medición, al ajuste */
      for (i = 0; i < 44; i++) { a = PI - (i / 44 * PI * 2 + T * .1); var s = .7 + .5 * Math.sin(i * .57 + T * 2); M4.makeScale(s, s, s); M4.setPosition(Math.cos(a) * (A - .9), .5 + Math.sin(i * .57 + T * 2) * .12, Math.sin(a) * (B - .9)); FLU.setMatrixAt(i, M4); } FLU.instanceMatrix.needsUpdate = true;
      var kk = Math.min(1, dt * 5); MIN.forEach(function (m) { var u = m.userData; u.k += (u.q - u.k) * kk; m.scale.setScalar(u.k); m.position.y = .2 + (u.b ? Math.max(0, Math.sin(T * 2.6 - u.f * .7)) * .8 : 0); }); PED.forEach(function (m, n) { var u = m.userData; u.k += (u.q - u.k) * kk; m.scale.setScalar(u.k); m.position.y = 1 + Math.sin(T * 1.3 + n) * .06; m.rotation.y = Math.sin(T * .5 + n) * .35; if (n === 2) m.rotation.z = 0; });
      if (PIN.visible) { var h = lim(1 - (T - PIN.userData.t) / .8, 0, 1); PIN.position.y = .2 + h * h * 12 + (h ? 0 : Math.abs(Math.sin(T * 2)) * .12); }
      datos(dt); if (ALE) { PT = Math.min(1, PT + dt * .55); pantalla(PT, PT >= 1); } else if (PT === 1) pantalla(1, false);
      if (MOM === 2 && T - tFoco > 6) { AVI.pon("Resuelto", "#12805A"); ASE.forEach(function (x) { x.br = "tecla"; }); CLI.forEach(function (x) { if (x.br === "saluda") x.br = ""; }); }
      for (i = PAS.length - 1; i >= 0; i--) if (PAS[i][0] < T) { a = PAS[i][1]; PAS.splice(i, 1); paseo(a); }
      fx.forEach(function (f) { f(tE); }); G.avanza(T, dt); G.pinta(dt, T, function (x) { return x === ACT ? "#ffffff" : null; }); cie.position.copy(cam.position); if (sucio > 0 || CLA === "operativa" || CLA === "arquitectura") { sucio--; ren.shadowMap.needsUpdate = true; } ren.render(esc, cam);
      tm.push(dt); if (tm.length > 80) { var me = tm.sort(function (x, y) { return x - y; })[40]; tm = []; if (T > 3 && me > .027) { if (NI < 2) { NI++; DPR = Math.min(window.devicePixelRatio || 1, NIT[NIVEL][NI]); medir(); } else if (oy) oy(me); } }
    }
    var ALTO = { arquitectura: 5.4, operativa: 5, informacion: 7.2, control: .4 };
    return { VUELTA: VUELTA, nivel: nivel, enNivel: function () { return NIVEL; }, supone: supone, cuadro: cuadro, sitio: sitio, todo: todo, etapa: etapa, mirar: mirar, quieto: quieto, enlace: enlace, mirarEnlace: mirarEnlace, margenes: function (m) { MG = m; medir(); }, alTocar: function (f) { toca = f; },
      punto: function (k) { var e = EST[k]; V.set(e[0] + (k === "control" ? 9 : 0), ALTO[k], e[1]).project(cam); return { x: (V.x + 1) / 2 * VW, y: (1 - V.y) / 2 * VH, ve: V.z < 1 }; } };
  }
  return { crear: crear };
})();
