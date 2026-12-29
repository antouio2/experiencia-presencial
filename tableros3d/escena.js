/* ============================================================
   TABLEROS 3D · la escena
   Un mapa en relieve y un cubo de comparación que se mueven con
   los mismos filtros del tablero. Solo dibuja cuando algo cambia.
   ============================================================ */
(function () {
  "use strict";
  var R = window.TRES, T = window.TableroDEP, D = document, W = window, $ = function (i) { return D.getElementById(i); };
  var mil = T.mil, esc = T.esc, norm = T.norm, CALMA = matchMedia("(prefers-reduced-motion: reduce)").matches, INI = D.body.getAttribute("data-tablero") === "inicio";
  var CTX = null, CFG = null, M = null, CLAVE = "", GEO = null;
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function suave(t) { t = lim(t, 0, 1); return 1 - Math.pow(1 - t, 4); }
  function pct(v) { return v == null ? "—" : (Math.round(v * 1000) / 10).toLocaleString("es-CO", { maximumFractionDigits: 1 }) + "%"; }
  function lindo(s) { s = String(s); if (s !== s.toUpperCase() || s.length < 4 || /\d/.test(s) || s === "PAA-R") return s; s = s.toLowerCase(); return s.length > 26 ? s.charAt(0).toUpperCase() + s.slice(1) : s.replace(/(^|[\s.\-/])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }).replace(/ (De|Del|La|Las|Los|Y|En|Por|El|Con) /g, function (m) { return m.toLowerCase(); }); }

  if (W.MEDIDAS_UTIL) W.MEDIDAS_UTIL.lindo = lindo;
  /* ==================== ENLACE CON EL TABLERO ==================== */
  /* la ubicación de cada municipio sale de la tabla de portafolio del mismo archivo */
  function leerGeo(t) {
    if (!t || !t[0]) return; var kk = {}; Object.keys(t[0]).forEach(function (k) { kk[norm(k)] = k; }); GEO = { por: {}, dep: {} };
    t.forEach(function (r) { var la = T.num(r[kk["LATITUD"]]), lo = T.num(r[kk["LONGITUD"]]), m = norm(r[kk["MUNICIPIO"]]), d = T.depMapa(r[kk["DEPARTAMENTO NEPS"]]); if (!m || !d || !(la || lo)) return; GEO.por[m + "|" + d] = { n: r[kk["MUNICIPIO"]], p: sitio(la, lo, d) }; (GEO.dep[d] = GEO.dep[d] || []).push(m); });
  }
  function ubica(muni, dep) {
    if (!GEO) return null; var m = norm(muni), g = GEO.por[m + "|" + dep]; if (g) return g; if (/^BOGOTA/.test(m)) return GEO.por["BOGOTA|SANTAFE DE BOGOTA D.C"] || GEO.por["BOGOTA D C|SANTAFE DE BOGOTA D.C"] || GEO.por["BOGOTA D.C|SANTAFE DE BOGOTA D.C"] || null;
    var l = (GEO.dep[dep] || []).filter(function (x) { return x.length > 3 && (m.indexOf(x) === 0 || x.indexOf(m) >= 0 && m.length > 3 || x.replace(/ /g, "") === m.replace(/ /g, "")); }); return l.length === 1 ? GEO.por[l[0] + "|" + dep] : null;
  }
  function sitio(la, lo, dep) { if (/SAN ANDRES/.test(dep)) return la > 13 ? [190, 154] : [159, 210]; var u = (lo + 73) / 6, v = (la - 4.5) / 8; return [448.679 + 298.993 * u + 47.034 * v - 3.429 * u * u + 12.842 * u * v - .051 * v * v, 488.244 + 46.872 * u - 403.955 * v + 5.927 * u * u + 6.541 * u * v + 7.798 * v * v]; }
  var HGEO = { id: "geo3d", etiqueta: "Ubicación de los municipios", requerida: false, nombres: ["Tabla Portafolio", "Base Portafolio Actual"], columnas: ["LATITUD", "LONGITUD", "MUNICIPIO"] };
  var montar0 = T.montar;
  T.montar = function (cfg) {
    if (INI && cfg.clave !== "portafolio") return montar0(cfg);
    var map0 = cfg.mapear; cfg.hojas = cfg.hojas.concat([HGEO]); cfg.mapear = function (t) { leerGeo(t.geo3d || t.portafolio); return map0(t); };
    if (INI) return montar0(cfg);
    CLAVE = cfg.clave; M = W.MEDIDAS[CLAVE]; CFG = cfg;
    if (M && M.filtroDep) { var x = M.filtroDep, fi = D.querySelector(".tb-filtros"), li = $("f-limpiar"); cfg.filtros.push({ campo: x.campo, todos: x.todos }); var d = D.createElement("div"); d.className = "tb-f"; d.innerHTML = "<label>" + x.t + '</label><select id="f-' + x.campo + '"></select>'; fi.insertBefore(d, li); }
    CTX = montar0(cfg); return CTX;
  };
  /* los enlaces quedan dentro de esta propuesta */
  (W.TABLEROS || []).forEach(function (t) { if (t.url) t.url = "tableros3d/" + t.url.replace(/^tablero-/, ""); });
  function enlaces() { Array.prototype.forEach.call(D.querySelectorAll('a[href="tableros.html"]'), function (a) { a.href = "tableros3d/index.html"; }); Array.prototype.forEach.call(D.querySelectorAll('a[href^="tablero-"]'), function (a) { a.setAttribute("href", "tableros3d/" + a.getAttribute("href").replace(/^tablero-/, "")); }); }

  /* ==================== ESCENARIO ==================== */
  var CAJA, cv, ren, sc, cam, sol, capa, MAPA, MUNI, CUBO, ANCHO = 1, ALTO = 1, VIVO = 0, ULT = 0, RAF = 0;
  var S = { modo: "mapa", med: "", dim: "", dep: "", play: 0 }, MANUAL = {};
  var CAM = { x: 0, y: 0, z: 0, r: 150, w: .42, p: .86 }, CAMF = Object.assign({}, CAM), CAM0 = Object.assign({}, CAM), CT0 = 0, CDUR = 1300, GIRO = { w: 0, p: 0, z: 1 };
  var C0 = new R.Color(), C1 = new R.Color(), GRIS = new R.Color("#E4EAF3"), V = new R.Vector3(), O = new R.Object3D();
  var RAMPA = ["#C2183C", "#F0A63A", "#0A9996"].map(function (c) { return new R.Color(c); }), SEC = ["#BFD5F5", "#3E7FE0", "#0B2E6F"].map(function (c) { return new R.Color(c); });
  function rampa(l, t, o) { t = lim(t, 0, 1); return t < .5 ? o.copy(l[0]).lerp(l[1], t * 2) : o.copy(l[1]).lerp(l[2], (t - .5) * 2); }
  function tono(md, v, c, mx, o) { if (!md.c && md.de == null) return rampa(SEC, Math.pow(mx ? v / mx : 0, .6), o); if (c == null) return o.copy(GRIS); var t = (c - md.de) / (md.a - md.de); return rampa(RAMPA, md.inv ? 1 - t : t, o); }
  var E9 = 9; function mx3(x) { return (x - 438) / E9; } function mz3(y) { return (y - 521) / E9; }

  function crear() {
    ren = new R.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); ren.toneMapping = R.NeutralToneMapping; ren.toneMappingExposure = 1.04; ren.shadowMap.enabled = true; ren.shadowMap.type = R.PCFShadowMap; ren.setClearColor(0, 0);
    sc = new R.Scene(); cam = new R.PerspectiveCamera(27, 1, 1, 900); var pm = new R.PMREMGenerator(ren); sc.environment = pm.fromScene(new R.RoomEnvironment(), .04).texture; sc.environmentIntensity = .46;
    sol = new R.DirectionalLight("#FFFFFF", 1.75); sol.position.set(-58, 92, 34); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); var s = sol.shadow.camera; s.left = s.bottom = -78; s.right = s.top = 78; s.near = 10; s.far = 260; sol.shadow.bias = -.0005; sol.shadow.normalBias = .05; sol.shadow.radius = 5; sc.add(sol, sol.target, new R.HemisphereLight("#FFFFFF", "#C9D6EA", .5));
    var pi = new R.Mesh(new R.PlaneGeometry(700, 700), new R.ShadowMaterial({ color: "#0B2E6F", opacity: .17 })); pi.rotation.x = -Math.PI / 2; pi.position.y = -.02; pi.receiveShadow = true; sc.add(pi);
    mapa(); cubo();
  }

  /* ---------- relieve por departamento ---------- */
  function mapa() {
    MAPA = { g: new R.Group(), d: {}, on: 1, on0: 1 }; sc.add(MAPA.g); var P = W.MAPA_CO.dep;
    Object.keys(P).forEach(function (k) {
      var isla = /SAN ANDRES/.test(k), f = isla ? function (x, y) { return [mx3(x * 1.6 + 158), mz3(y * 1.6 + 150)]; } : function (x, y) { return [mx3(x), mz3(y)]; }, bx = [1e9, 1e9, -1e9, -1e9], lin = [];
      var sh = P[k].split("M").slice(1).map(function (s) { var n = s.match(/-?\d+(\.\d+)?/g).map(Number), p = new R.Shape(), a = []; for (var j = 0; j < n.length; j += 2) { var q = f(n[j], n[j + 1]); a.push(q); j ? p.lineTo(q[0], -q[1]) : p.moveTo(q[0], -q[1]); bx = [Math.min(bx[0], q[0]), Math.min(bx[1], q[1]), Math.max(bx[2], q[0]), Math.max(bx[3], q[1])]; } a.forEach(function (q, i) { var r = a[(i + 1) % a.length]; lin.push(q[0], 1, q[1], r[0], 1, r[1]); }); return p; });
      var ge = new R.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); ge.rotateX(-Math.PI / 2);
      var tapa = new R.MeshStandardMaterial({ color: "#E4EAF3", roughness: .5 }), lado = new R.MeshStandardMaterial({ color: "#C9D4E6", roughness: .62 }), m = new R.Mesh(ge, [tapa, lado]); m.castShadow = m.receiveShadow = true;
      var lg = new R.BufferGeometry(); lg.setAttribute("position", new R.Float32BufferAttribute(lin, 3)); var li = new R.LineSegments(lg, new R.LineBasicMaterial({ color: "#FFFFFF", transparent: true, opacity: .9 })); li.position.y = .004; m.add(li);
      m.userData.k = k; m.scale.y = .01; MAPA.g.add(m); MAPA.d[k] = { k: k, m: m, tapa: tapa, lado: lado, bx: bx, c: [(bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2], h: .01, h0: .01, h1: .6, col: new R.Color("#E4EAF3"), c0: new R.Color("#E4EAF3"), c1: new R.Color("#E4EAF3"), v: 0, p: null, f: [] };
    });
    var hx = new R.CylinderGeometry(1, 1, 1, 6, 1); hx.translate(0, .5, 0); MUNI = { m: new R.InstancedMesh(hx, new R.MeshStandardMaterial({ roughness: .42 }), 220), l: [], n: 0 }; MUNI.m.castShadow = MUNI.m.receiveShadow = true; MUNI.m.frustumCulled = false; MUNI.m.count = 0; for (var i = 0; i < 220; i++) MUNI.m.setColorAt(i, C0.set("#fff")); MAPA.g.add(MUNI.m);
  }
  /* ---------- cubo de comparación ---------- */
  function cubo() {
    var g = new R.Group(), b = new R.RoundedBoxGeometry(1, 1, 1, 3, .09); b.translate(0, .5, 0);
    CUBO = { g: g, m: new R.InstancedMesh(b, new R.MeshStandardMaterial({ roughness: .4 }), 320), l: [], on: 0, on0: 0, nf: 0, nc: 0 }; CUBO.m.castShadow = CUBO.m.receiveShadow = true; CUBO.m.frustumCulled = false; CUBO.m.count = 0; for (var i = 0; i < 320; i++) CUBO.m.setColorAt(i, C0.set("#fff"));
    CUBO.base = new R.Mesh(new R.BoxGeometry(1, 1, 1), new R.MeshStandardMaterial({ color: "#F4F7FC", roughness: .8 })); CUBO.base.receiveShadow = true; CUBO.rej = new R.LineSegments(new R.BufferGeometry(), new R.LineBasicMaterial({ color: "#C6D2E5" })); g.add(CUBO.base, CUBO.rej, CUBO.m); g.visible = false; sc.add(g);
  }

  /* ==================== DATOS A ESCENA ==================== */
  function filas(sin) { return CTX.base(sin || []); }
  function campoMes() { var md = M.medidas[S.med]; return md && md.mes || M.mes || ""; }
  function txtDim(dim, k) { return M.txt && M.txt[dim] ? M.txt[dim](k) : lindo(k); }
  function filtroDe(campo) { return (CFG && CFG.filtros || []).filter(function (x) { return x.campo === campo; })[0]; }
  function extra(f) { var s = {}, n = 0, k = M.col && M.col.mes ? M.col.k : null; if (k) f.forEach(function (d) { if (!s[d[k]]) { s[d[k]] = 1; n++; } }); return { meses: n }; }
  function fmt(md, v) { return md.fmt ? md.fmt(v) : v >= 100 || v === Math.round(v) ? mil(Math.round(v)) : v.toLocaleString("es-CO", { maximumFractionDigits: 1 }); }
  function medidas() { var v = CTX.vista ? CTX.vista() : ""; return Object.keys(M.medidas).filter(function (k) { return !M.medidas[k].vista || M.medidas[k].vista === v; }); }
  function dims() { return M.dimsDe ? M.dimsDe[S.med] : M.dims; }

  function pintarMapa(ya) {
    var md = M.medidas[S.med], f = filas(), g = {}, mx = 0, xt = extra(f), sinDep = 0; if (!md.v) return;
    f.forEach(function (d) { var k = d.depMapa; if (!k || !MAPA.d[k]) { sinDep++; return; } (g[k] = g[k] || []).push(d); });
    var ks = Object.keys(g); S.dep = S.depL && MAPA.d[S.depL] ? S.depL : ""; if (CFG && filtroDe(M.dep) && CTX.filtro[M.dep] && ks.length) S.dep = ks[0];
    Object.keys(MAPA.d).forEach(function (k) { var d = MAPA.d[k]; d.f = g[k] || []; d.v = d.f.length ? md.v(d.f, xt) : 0; d.p = d.f.length && md.c ? md.c(d.f, xt) : null; if (d.v > mx) mx = d.v; });
    Object.keys(MAPA.d).forEach(function (k) {
      var d = MAPA.d[k]; d.h0 = d.h; d.c0.copy(d.col); d.h1 = S.dep ? (k === S.dep ? 1.1 : .35) : d.f.length && d.v ? .7 + d.v / mx * 21 : .45;
      if (S.dep ? k !== S.dep : !d.f.length || !d.v) d.c1.set("#E4EAF3"); else if (S.dep) d.c1.set("#F7FAFE"); else tono(md, d.v, d.p, mx, d.c1);
    });
    MAPA.mx = mx; Object.keys(MAPA.d).forEach(function (k) { if (/SAN ANDRES/.test(k)) MAPA.d[k].m.visible = !S.dep || S.dep === k; }); pintarMuni(md, xt); if (ya) Object.keys(MAPA.d).forEach(function (k) { var d = MAPA.d[k]; d.h0 = d.h1; d.c0.copy(d.c1); });
    /* rótulos: los mayores, más el que esté bajo el cursor */
    ROT = []; if (S.dep) { MUNI.l.slice(0, 9).forEach(function (m) { ROT.push({ t: m.n, v: fmt(md, m.v), p: function () { return [m.x, MAPA.d[S.dep].h + m.h + .5, m.z]; }, o: m.v }); }); }
    else Object.keys(MAPA.d).map(function (k) { return MAPA.d[k]; }).filter(function (d) { return d.v; }).sort(function (a, b) { return b.v - a.v; }).slice(0, ANCHO < 560 ? 5 : 9).forEach(function (d) { ROT.push({ t: T.depBonito(d.k) || lindo(d.k), v: fmt(md, d.v), p: function () { return [centro(d)[0], d.h + .4, centro(d)[1]]; }, o: d.v }); });
    /* encuadre */
    if (S.dep) { var b = MAPA.d[S.dep].bx, an = Math.max(b[2] - b[0], b[3] - b[1]); mira({ x: MAPA.d[S.dep].c[0], y: an * .1, z: MAPA.d[S.dep].c[1], r: Math.max(16, an * 2.9), w: .42, p: .72 }); }
    else mira({ x: 0, y: 3, z: 0, r: 192, w: .04, p: .93 });
    if (S.dep) f = MAPA.d[S.dep].f; var tot = md.v(f, xt), pc = md.c ? md.c(f, xt) : null;
    titulo(S.dep ? (T.depBonito(S.dep) || lindo(S.dep)) : md.t + " por departamento", S.dep ? "Cada columna es un municipio." : "", fmt(md, tot), (md.ru || md.u) + (md.prom && xt.meses > 1 ? ", " + md.prom : ""), pc, md, sinDep && !S.dep ? mil(sinDep) + " sin departamento en la base" : S.dep && MUNI.sin ? mil(MUNI.sin) + (MUNI.sin === 1 ? " registro" : " registros") + " con un municipio que no está en el portafolio" : "");
  }
  function frase(md) { return "La altura es " + (md.ru ? "el tiempo de espera" : "la cantidad") + (md.c ? " y el color, qué tan bien va." : "."); }
  function centro(d) { if (d.ce) return d.ce; var s = /SANTAFE/.test(d.k) ? d.c : d.c; if (d.k === "CUNDINAMARCA") s = [d.c[0] - 2.2, d.c[1] - 1.5]; return d.ce = s; }
  function pintarMuni(md, xt) {
    MUNI.l = []; MUNI.sin = 0; if (S.dep) {
      var g = {}; MAPA.d[S.dep].f.forEach(function (d) { var u = ubica(d.muni || d.oficina || "", S.dep); if (!u) { MUNI.sin++; return; } var k = u.n; (g[k] = g[k] || { n: lindo(k), u: u, f: [] }).f.push(d); });
      var b = MAPA.d[S.dep].bx, an = Math.max(b[2] - b[0], b[3] - b[1]), l = Object.keys(g).map(function (k) { var x = g[k]; x.v = md.v(x.f, xt); x.c = md.c ? md.c(x.f, xt) : null; x.x = mx3(x.u.p[0]); x.z = mz3(x.u.p[1]); return x; }).filter(function (x) { return x.v; }).sort(function (a, c) { return c.v - a.v; }), mx = l.length ? l[0].v : 1, r = lim(an * .021, .1, .5);
      l.slice(0, 220).forEach(function (x) { x.r = r; x.h = .12 + x.v / mx * an * .42; x.col = tono(md, x.v, x.c, mx, new R.Color()); }); MUNI.l = l.slice(0, 220);
    }
    MUNI.m.count = MUNI.l.length; MUNI.t0 = performance.now() + (CALMA ? -9999 : 350); MUNI.l.forEach(function (x, i) { MUNI.m.setColorAt(i, x.col); }); MUNI.m.instanceColor.needsUpdate = true; MUNI.m.boundingSphere = null;
  }

  function cuantas(f, k) { return f.filter(function (r) { return !(+r[k] >= 0); }).length; }
  function pintarCubo() {
    var md = M.medidas[S.med], d = S.dim, x = null, cm = campoMes(); if (M.cubo) x = M.cubo(filas(cm && filtroDe(cm) ? [cm] : []), d, S.med, CTX);
    if (!x) {
      var co = M.colDim && M.colDim[d] || M.colDe && M.colDe[S.med] || M.col, f = filas(cm && co.k !== "hora" ? [cm] : []), sinC = co.sin ? cuantas(f, co.k) : 0, g = W.MEDIDAS_UTIL.agrupa(sinC ? f.filter(function (r) { return +r[co.k] >= 0; }) : f, d), cs = {}, xt = { meses: 1 };
      f.forEach(function (r) { var v = r[co.k]; if (v !== "" && v != null && !(co.sin && v < 0)) cs[v] = (cs[v] || 0) + 1; }); cs = Object.keys(cs).sort(co.ord ? function (a, b) { return co.ord.indexOf(a) - co.ord.indexOf(b); } : co.mes || co.num ? function (a, b) { return a - b; } : cm ? undefined : (function (q) { return function (a, b) { return q[b] - q[a]; }; })(cs)); if (co.ult) cs = cs.slice(-co.ult); if (cs.length > 14) cs = cs.slice(0, 14);
      var ks = Object.keys(g).map(function (k) { return [k, md.v(g[k], { meses: extra(g[k]).meses })]; }).sort(M.ord && M.ord[d] ? function (a, b) { return M.ord[d](a[0], b[0]); } : function (a, b) { return b[1] - a[1]; }).map(function (a) { return a[0]; }), n = ks.length; ks = ks.slice(0, 8);
      var cel = ks.map(function (k) { var h = {}; g[k].forEach(function (r) { (h[r[co.k]] = h[r[co.k]] || []).push(r); }); return cs.map(function (c) { return h[c] || []; }); });
      x = { fi: ks.map(function (k) { return { k: k, t: txtDim(d, k), campo: filtroDe(d) ? d : "" }; }), co: cs.map(function (c) { return { k: c, t: co.mes ? T.MESES[c - 1] : co.txt ? co.txt(c) : co.corto && co.corto[c] || lindo(c), l: co.mes ? T.MESES_L[c - 1] : co.largo ? co.largo(c) : lindo(c), campo: co.mes || cm === co.k ? (filtroDe(cm) ? cm : "") : (filtroDe(co.k) ? co.k : ""), val: co.mes ? (M.mesVal ? M.mesVal(c) : String(c)) : c }; }), v: cel.map(function (r) { return r.map(function (q) { return q.length ? md.v(q, xt) : 0; }); }), c: md.c ? cel.map(function (r) { return r.map(function (q) { return q.length ? md.c(q, xt) : null; }); }) : null, t: md.t + " por " + dims().filter(function (q) { return q[0] === d; })[0][1].toLowerCase() + (co.t && co.k !== "hora" ? " y " + co.t : ""), s: frase(md), fmt: function (v) { return fmt(md, v); }, total: n, md: md, nota: sinC ? mil(sinC) + " " + md.u + " " + co.sin : "" };
    }
    var nf = x.fi.length, nc = x.co.length, mx = x.tope || Math.max.apply(null, [1e-9].concat(x.v.map(function (r) { return Math.max.apply(null, r); }))), ant = CUBO.l; CUBO.x = x; CUBO.l = []; CUBO.nf = nf; CUBO.nc = nc; CUBO.mx = mx;
    var PX = Math.min(5.4, 60 / Math.max(nc, 1)), PZ = Math.min(6, 44 / Math.max(nf, 1)), LX = PX * .68, LZ = PZ * .68, m2 = x.md || { de: x.de, a: x.a, c: x.c }; CUBO.px = PX; CUBO.pz = PZ;
    for (var i = 0; i < nf; i++) for (var j = 0; j < nc; j++) { var a = ant[CUBO.l.length], v = x.v[i][j], c = x.c ? x.c[i][j] : null, sel = x.co[j].campo && CTX.filtro[x.co[j].campo], ap = sel && CTX.filtro[x.co[j].campo] !== String(x.co[j].val != null ? x.co[j].val : x.co[j].k), col = v ? tono(m2, v, c, mx, new R.Color()) : new R.Color("#E4EAF3"); if (ap) col.lerp(GRIS, .78); CUBO.l.push({ i: i, j: j, x: (j - (nc - 1) / 2) * PX, z: (i - (nf - 1) / 2) * PZ, lx: LX, lz: LZ, h: a ? a.h : .02, h0: a ? a.h : .02, h1: v ? .25 + v / mx * 19 : .06, col: a ? a.col.clone() : new R.Color("#E4EAF3"), c0: a ? a.col.clone() : new R.Color("#E4EAF3"), c1: col, v: v, c: c, ap: ap }); }
    CUBO.m.count = CUBO.l.length; var AX = nc * PX + 1.4, AZ = nf * PZ + 1.4; CUBO.base.scale.set(AX, .6, AZ); CUBO.base.position.y = -.3; var ln = []; for (i = 0; i <= nf; i++) ln.push(-AX / 2 + .7, .02, (i - nf / 2) * PZ, AX / 2 - .7, .02, (i - nf / 2) * PZ); for (j = 0; j <= nc; j++) ln.push((j - nc / 2) * PX, .02, -AZ / 2 + .7, (j - nc / 2) * PX, .02, AZ / 2 - .7); CUBO.rej.geometry.dispose(); CUBO.rej.geometry = new R.BufferGeometry(); CUBO.rej.geometry.setAttribute("position", new R.Float32BufferAttribute(ln, 3));
    ROT = []; x.fi.forEach(function (q, i) { ROT.push({ eje: "f", t: q.t, p: function () { return [-AX / 2 - .6, 0, (i - (nf - 1) / 2) * PZ]; }, o: 1e12 - i }); }); x.co.forEach(function (q, j) { ROT.push({ eje: "c", t: q.t, p: function () { return [(j - (nc - 1) / 2) * PX, 0, AZ / 2 + 1.5]; }, o: 1e12 - j }); });
    CUBO.l.filter(function (q) { return q.v && !q.ap; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 7).forEach(function (q) { ROT.push({ cel: 1, t: "", v: x.fmt(q.v), p: function () { return [q.x, q.h + .5, q.z]; }, o: q.v }); });
    mira({ x: -AX * .07, y: 5, z: 1, r: Math.max(AX * 2.75, AZ * 3, 96), w: -.5, p: .56 });
    var fT = filas(), md3 = md, tot = md3.v ? md3.v(fT, extra(fT)) : null; titulo(x.t, (x.md ? "" : x.s) + (x.total > nf ? " Se ven los " + nf + " mayores de " + x.total + "." : ""), tot == null ? "" : fmt(md3, tot), tot == null ? "" : md3.ru || md3.u, md3.c && tot != null ? md3.c(fT, extra(fT)) : null, m2 === md3 || !md3.ct ? m2 : md3, x.nota || "");
  }

  /* ==================== TEXTOS Y CONTROLES ==================== */
  function titulo(t, s, n, u, c, md, nota) {
    $("e3-t").textContent = t; $("e3-s").textContent = s; $("e3-n").innerHTML = n ? "<b>" + n + "</b> " + esc(u) + (c != null ? "<br><b>" + pct(c) + "</b> " + esc(md.ct) : "") : ""; $("e3-o").textContent = nota || "";
    var l = $("e3-l"); $("e3-f").innerHTML = S.modo === "cubo" && !CUBO.x.md ? "" : "La altura es " + (md.ru ? "el tiempo de espera" : "la cantidad") + (md.c ? "; el color, el porcentaje." : "."); if (md && md.de != null) { l.innerHTML = '<span>' + pct(md.inv ? md.a : md.de) + (md.inv ? (md.a < 1 ? " o más" : "") : md.de > 0 ? " o menos" : "") + '</span><i class="r"></i><span>' + pct(md.inv ? md.de : md.a) + "</span><em>" + esc(md.ct) + "</em>"; } else l.innerHTML = '<span>Menos</span><i class="s"></i><span>Más</span>';
    $("e3-v").hidden = !(S.modo === "mapa" && S.dep);
  }
  function op(l, v) { return l.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === v ? " selected" : "") + ">" + esc(x[1]) + "</option>"; }).join(""); }
  function controles() {
    var ms = medidas(), md = M.medidas[S.med]; $("e3-med").innerHTML = op(ms.map(function (k) { return [k, M.medidas[k].t]; }), S.med); $("e3-med").parentNode.hidden = ms.length < 2;
    var ds = dims(); $("e3-dim").innerHTML = op(ds, S.dim); $("e3-dim").parentNode.hidden = S.modo !== "cubo";
    Array.prototype.forEach.call($("e3-m").children, function (b) { var k = b.getAttribute("data-k"); b.classList.toggle("on", k === S.modo); b.disabled = k === "mapa" && !!md.sinMapa; });
    $("e3-m").hidden = !!md.sinMapa;
  }
  /* la línea de meses usa el mismo filtro del tablero */
  function meses() {
    var cm = campoMes(), c = $("e3-h"), md = M.medidas[S.med]; if (INI || !cm || !filtroDe(cm)) { c.hidden = true; return; } var f = filas([cm]), g = {}, sel = CTX.filtro[cm] || "", ks;
    f.forEach(function (d) { var v = d[cm]; if (v !== "" && v != null) (g[v] = g[v] || []).push(d); }); ks = Object.keys(g).sort(filtroDe(cm).orden || undefined); if (cm === "mesI") ks = ks.slice(-12); if (S.med === "cont") { var B = FIL_DEP.base(); ks = B.meses.filter(function (m) { return m <= B.ultimo; }); g = {}; ks.forEach(function (m) { g[m] = [{ x: B.neto(m) }]; }); }
    if (ks.length < 2) { c.hidden = true; return; } c.hidden = false; S.ks = ks; var vs = ks.map(function (k) { return S.med === "cont" ? g[k][0].x : (md.ru ? md.v(g[k], { meses: 1 }) : md.v(g[k], { meses: 1 })); }), mx = Math.max.apply(null, vs) || 1;
    $("e3-b").innerHTML = ks.map(function (k, i) { var t = cm === "mesNom" ? k : /^\d{4}-/.test(k) ? FIL_DEP.mesTxt(k) : T.MESES_L[+k - 1]; return '<button data-k="' + esc(k) + '" class="' + (k === sel ? "on" : sel ? "ap" : "") + '" title="' + esc(t + ": " + (S.med === "cont" ? "$ " + (vs[i] / 1e6).toLocaleString("es-CO", { maximumFractionDigits: 1 }) + " M" : fmt(md, vs[i]) + " " + (md.ru || md.u))) + '"><i style="height:' + Math.max(3, vs[i] / mx * 30).toFixed(1) + 'px"></i><span>' + esc(/^\d+$/.test(k) ? T.MESES[+k - 1] : t.slice(0, 3)) + "</span></button>"; }).join("");
  }
  function pon(campo, v) { if (String(CTX.filtro[campo] || "") !== String(v)) CTX.ponerFiltro(campo, v || CTX.filtro[campo]); }
  function andar(v) { clearInterval(S.play); S.play = 0; $("e3-p").classList.toggle("on", v); if (!v) return; var cm = campoMes(), i = -1; function sig() { i++; if (i >= S.ks.length) { andar(false); pon(cm, ""); return; } pon(cm, S.ks[i]); } sig(); S.play = setInterval(sig, 1900); }

  /* ==================== PINTAR ==================== */
  var OX = 0, OY = 0, FIRMA = "", TAB = 0, T0 = 0, ROT = [], PEND = 0, REP = "mitad", FIJA = false;
  function actualizar() {
    if (!M || !ren || !CTX || !filasHay()) return; var tb = INI ? S.ini : CTX.tab() + (CTX.vista ? CTX.vista() : "");
    if (tb !== TAB) { TAB = tb; var q = M.tabs[INI ? Object.keys(M.tabs)[0] : CTX.tab()]; if (INI) q = Object.keys(M.tabs).map(function (k) { return M.tabs[k]; }).filter(function (x) { return x[0] === "mapa"; })[0] || M.tabs[1]; S.modo = q[0]; S.med = q[1]; S.dim = q[2] || dims()[0][0]; if (S.play) andar(false); if (!INI) ancho(); }
    if (medidas().indexOf(S.med) < 0) S.med = medidas()[0]; if (M.medidas[S.med].sinMapa) S.modo = "cubo"; if (!dims().some(function (d) { return d[0] === S.dim; })) S.dim = dims()[0][0];
    var fi = [CLAVE, S.modo, S.med, S.dim, S.depL, JSON.stringify(CTX.filtro), CTX.vista ? CTX.vista() : "", CTX.datos().length, TAB].join("|"); if (fi === FIRMA) return; FIRMA = fi; medir();
    controles(); T0 = performance.now(); MAPA.on0 = MAPA.on; CUBO.on0 = CUBO.on; MAPA.onf = S.modo === "mapa" ? 1 : 0; CUBO.onf = 1 - MAPA.onf; GIRO = { w: 0, p: 0, z: 1 }; quita();
    if (S.modo === "mapa") pintarMapa(); else pintarCubo(); meses(); rotulos(); vivo(1700);
  }
  function filasHay() { return CTX.datos().length; }
  function mira(o) { if (JSON.stringify(o) === JSON.stringify(CAMF)) return; CAM0 = Object.assign({}, CAM); var g = CAM0; g.w += GIRO.w; g.p += GIRO.p; g.r *= GIRO.z; CAMF = o; CT0 = performance.now(); }
  function rotulos() { capa.innerHTML = ROT.map(function (r) { return '<div class="ro' + (r.eje ? " e" + r.eje : r.cel ? " ce" : "") + '">' + (r.v != null ? "<b>" + esc(r.v) + "</b>" : "") + (r.t ? "<span>" + esc(r.t) + "</span>" : "") + (r.s ? "<small>" + esc(r.s) + "</small>" : "") + "</div>"; }).join(""); ROT.forEach(function (r, i) { r.el = capa.children[i]; r.w = r.el.offsetWidth; r.hh = r.el.offsetHeight; }); tapas(); }

  function vivo(ms) { VIVO = Math.max(VIVO, performance.now() + (ms || 60)); if (!RAF) RAF = requestAnimationFrame(cuadro); }
  function cuadro(t) {
    t = performance.now(); RAF = 0; if (!ren || !ANCHO) return; var e = CALMA ? 1 : (t - T0) / 1000, u, i;
    MAPA.on = MAPA.on0 + ((MAPA.onf == null ? 1 : MAPA.onf) - MAPA.on0) * suave(e / .7); CUBO.on = CUBO.on0 + ((CUBO.onf || 0) - CUBO.on0) * suave((e - (CUBO.onf ? .15 : 0)) / .8); MAPA.g.visible = MAPA.on > .01; CUBO.g.visible = CUBO.on > .01; MAPA.g.position.y = (MAPA.on - 1) * 3; 
    if (MAPA.g.visible) {
      Object.keys(MAPA.d).forEach(function (k) { var d = MAPA.d[k], ret = (d.c[0] + d.c[1] + 90) / 520; u = suave((e - ret) / 1); d.h = d.h0 + (d.h1 - d.h0) * u; d.col.copy(d.c0).lerp(d.c1, u); d.m.scale.y = Math.max(.02, d.h * MAPA.on); C0.copy(d.col); if (SOBRE === d) C0.lerp(C1.set("#FFFFFF"), .28); d.tapa.color.copy(C0); d.lado.color.copy(C0).multiplyScalar(.8); });
      if (MUNI.m.count) { var b = MAPA.d[S.dep] ? MAPA.d[S.dep].h : 1; MUNI.l.forEach(function (x, i) { u = CALMA ? 1 : suave((t - MUNI.t0 - i * 9) / 800); O.position.set(x.x, b, x.z); O.scale.set(x.r, Math.max(.01, x.h * u * MAPA.on), x.r); O.rotation.set(0, 0, 0); O.updateMatrix(); MUNI.m.setMatrixAt(i, O.matrix); C0.copy(x.col); if (SOBRE === x) C0.lerp(C1.set("#FFFFFF"), .35); MUNI.m.setColorAt(i, C0); }); MUNI.m.instanceMatrix.needsUpdate = MUNI.m.instanceColor.needsUpdate = true; }
    }
    if (CUBO.g.visible) { CUBO.l.forEach(function (q, i) { u = suave((e - .1 - (q.i + q.j) * .022) / .9); q.h = q.h0 + (q.h1 - q.h0) * u; q.col.copy(q.c0).lerp(q.c1, u); O.position.set(q.x, 0, q.z); O.scale.set(q.lx, Math.max(.02, q.h * CUBO.on), q.lz); O.rotation.set(0, 0, 0); O.updateMatrix(); CUBO.m.setMatrixAt(i, O.matrix); C0.copy(q.col); if (SOBRE === q) C0.lerp(C1.set("#FFFFFF"), .35); else if (SOBRE && SOBRE.lx && SOBRE.i !== q.i && SOBRE.j !== q.j) C0.lerp(GRIS, .62); CUBO.m.setColorAt(i, C0); }); CUBO.m.instanceMatrix.needsUpdate = true; if (CUBO.m.instanceColor) CUBO.m.instanceColor.needsUpdate = true; CUBO.g.position.y = (CUBO.on - 1) * 5; }
    u = CALMA ? 1 : lim((t - CT0) / CDUR, 0, 1); u = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; ["x", "y", "z", "r", "w", "p"].forEach(function (k) { CAM[k] = CAM0[k] + (CAMF[k] - CAM0[k]) * u; });
    var rz = Math.max(1, 1.18 / (ANCHO / ALTO)) * (S.modo !== "cubo" ? 1 : ANCHO < 560 ? 1.2 : ALTO < 500 ? 1.1 : 1), r = CAM.r * GIRO.z * rz, w = CAM.w + GIRO.w, p = lim(CAM.p + GIRO.p, .12, 1.5); cam.position.set(CAM.x + Math.sin(w) * Math.cos(p) * r, CAM.y + Math.sin(p) * r, CAM.z + Math.cos(w) * Math.cos(p) * r); cam.lookAt(CAM.x, CAM.y, CAM.z); cam.near = Math.max(.5, r * .1); cam.far = r * 4 + 200; cam.updateProjectionMatrix();
    var ox = S.modo === "mapa" && !S.dep && ANCHO > 520 ? -ANCHO * .055 : S.modo === "cubo" ? -ANCHO * (ANCHO < 560 ? .1 : ALTO < 500 ? .07 : .03) : 0, oy = $("e3-h").hidden ? 6 : ANCHO > 520 ? (S.modo === "cubo" && ALTO < 500 ? 44 : 26) : S.modo === "cubo" ? (ALTO < 500 ? 46 : 60) : 50; OX += (ox - OX) * (CALMA ? 1 : .14); OY += (oy - OY) * (CALMA ? 1 : .14); if (Math.abs(ox - OX) > .5) VIVO = Math.max(VIVO, t + 60); cam.setViewOffset(ANCHO, ALTO, OX, OY, ANCHO, ALTO);
    var ra = S.modo === "mapa" && S.dep ? CAMF.r * .45 : 78, sh = sol.shadow.camera; if (Math.abs(sh.right - ra) > .5) { sh.left = sh.bottom = -ra; sh.right = sh.top = ra; sh.updateProjectionMatrix(); } sol.target.position.set(CAMF.x, 0, CAMF.z); sol.position.set(CAMF.x - 58, 92, CAMF.z + 34);
    ren.render(sc, cam); colocar(e); if (t < VIVO) RAF = requestAnimationFrame(cuadro);
  }
  var TAPA = []; function tapas() { var b = CAJA.getBoundingClientRect(); TAPA = [".e3-cab", ".e3-der", ".e3-iz", "#e3-h", "#e3-0"].map(function (q) { var r = CAJA.querySelector(q).getBoundingClientRect(); return r.width ? [r.left - b.left - 4, r.top - b.top - 4, r.right - b.left + 4, r.bottom - b.top + 4] : null; }).filter(Boolean); }
  function colocar(e) {
    var listo = CALMA || performance.now() - CT0 > CDUR * .72, oc = TAPA.slice(); ROT.map(function (r) { return r; }).sort(function (a, b) { return b.o - a.o; }).forEach(function (r) {
      var q = r.p(); V.set(q[0], q[1], q[2]).project(cam); var x = (V.x + 1) / 2 * ANCHO, y = (1 - V.y) / 2 * ALTO, w = r.w, h = r.hh, a = r.eje === "f" ? [x - w - 4, y - h / 2] : r.eje === "c" ? [x - w / 2, y - 2] : [x - w / 2, y - h - 8], si;
      function cabe(X, Y) { if (V.z > 1 || X < 3 || X + w > ANCHO - 3 || Y < 5 || Y + h > ALTO - 5) return false; for (var i = 0; i < oc.length; i++) { var o = oc[i]; if (X < o[2] && X + w > o[0] && Y < o[3] && Y + h > o[1]) return false; } return true; }
      /* si arriba no hay campo, el rótulo se corre un poco antes de esconderse */
      if (r.eje === "f") { a[0] = Math.max(4, a[0]); si = V.z < 1 && a[1] > 60; } else if (r.eje) si = cabe(a[0], a[1]);
      else { var pr = [[0, 0], [0, h + 16], [w * .62, 6], [-w * .62, 6], [w * .62, h * .9], [-w * .62, h * .9], [-w * .92, h * 1.3], [w * .92, h * 1.3]], P0 = r.cel ? 2 : 8; for (var n = -1; n < P0 && !si; n++) { var j = n < 0 ? r.j || 0 : n; if (cabe(a[0] + pr[j][0], a[1] + pr[j][1])) { si = true; r.j = j; a[0] += pr[j][0]; a[1] += pr[j][1]; } } }
      if (si) oc.push(r.eje ? [a[0], a[1] + 2, a[0] + w, a[1] + h - 3] : [a[0] - 3, a[1] - 2, a[0] + w + 3, a[1] + h + 2]); r.el.style.transform = "translate(" + a[0].toFixed(1) + "px," + a[1].toFixed(1) + "px)"; r.el.classList.toggle("on", !!(si && listo && e > (r.eje ? .3 : .95)));
    });
  }

  /* ==================== CURSOR ==================== */
  var SOBRE = null, rc = new R.Raycaster(), PT = new R.Vector2(), AR = null;
  function quita() { SOBRE = null; $("e3-i").classList.remove("on"); }
  function apunta(e) {
    var b = cv.getBoundingClientRect(); PT.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); rc.setFromCamera(PT, cam); var h, md = M.medidas[S.med];
    if (S.modo === "cubo") { h = rc.intersectObject(CUBO.m, false)[0]; if (!h) return null; var q = CUBO.l[h.instanceId], x = CUBO.x, c = x.co[q.j], f = x.fi[q.i]; return { o: q, h: "<b>" + esc(f.l || f.t) + "</b>" + esc(c.l || c.t) + '<strong>' + x.fmt(q.v) + (x.md && !md.fmt ? " " + esc(md.u) : "") + "</strong>" + (x.c && q.c != null && x.md ? pct(q.c) + " " + esc(md.ct) : ""), f: f.campo || c.campo ? function () { if (f.campo && CTX.filtro[f.campo] !== f.k) pon(f.campo, f.k); else if (f.campo && !c.campo) pon(f.campo, ""); if (c.campo) { var v = String(c.val != null ? c.val : c.k); pon(c.campo, CTX.filtro[c.campo] === v ? "" : v); } } : null }; }
    if (MUNI.m.count) { h = rc.intersectObject(MUNI.m, false)[0]; if (h) { var m = MUNI.l[h.instanceId]; return { o: m, h: tarj(m.n, md, m.v, m.c), f: null }; } }
    h = rc.intersectObjects(MAPA.g.children.filter(function (o) { return o.userData.k; }), false)[0]; if (!h) return null; var d = MAPA.d[h.object.userData.k]; return { o: d, h: d.f.length ? tarj(T.depBonito(d.k) || lindo(d.k), md, d.v, d.p) : "<b>" + esc(T.depBonito(d.k) || lindo(d.k)) + "</b>" + (S.dep ? "" : "Sin datos con estos filtros"), f: S.dep || d.f.length ? function () { elige(d); } : null };
  }
  function tarj(n, md, v, c) { return "<b>" + esc(n) + "</b><strong>" + fmt(md, v) + " " + esc(md.ru || (md.fmt ? "" : md.u)) + "</strong>" + (c != null ? pct(c) + " " + esc(md.ct) : ""); }
  function elige(d) {
    var ca = filtroDe(M.dep) && !INI, ya = S.dep === d.k; if (!ca) { S.depL = ya ? "" : d.k; actualizar(); return; }
    if (ya) { pon(M.dep, ""); return; } var f = d.f[0] || CTX.datos().filter(function (r) { return r.depMapa === d.k; })[0]; if (f) pon(M.dep, String(f[M.dep]));
  }
  function eventos() {
    cv.addEventListener("pointerdown", function (e) { AR = { x: e.clientX, y: e.clientY, w: GIRO.w, p: GIRO.p, n: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
    cv.addEventListener("pointermove", function (e) {
      if (AR) { var dx = e.clientX - AR.x, dy = e.clientY - AR.y; AR.n = Math.max(AR.n, Math.abs(dx) + Math.abs(dy)); if (AR.n > 4) { GIRO.w = AR.w - dx * .0058; GIRO.p = lim(AR.p + dy * .0045, .14 - CAM.p, 1.48 - CAM.p); quita(); cv.style.cursor = "grabbing"; vivo(); } return; }
      var q = apunta(e), t = $("e3-i"); if (!q) { if (SOBRE) { quita(); vivo(); } cv.style.cursor = "grab"; return; } if (SOBRE !== q.o) { SOBRE = q.o; t.innerHTML = q.h; t.classList.add("on"); vivo(); } cv.style.cursor = q.f ? "pointer" : "default"; var b = CAJA.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight; t.style.left = lim(e.clientX - b.left + 16, 6, b.width - w - 6) + "px"; t.style.top = lim(e.clientY - b.top - h - 12, 6, b.height - h - 6) + "px";
    });
    function fin(e) { var a = AR; AR = null; cv.style.cursor = "grab"; if (a && a.n < 5 && e.type === "pointerup") { var q = apunta(e); if (q && q.f) q.f(); } } cv.addEventListener("pointerup", fin); cv.addEventListener("pointercancel", fin); cv.addEventListener("pointerleave", function () { if (!AR) { quita(); vivo(); } });
    cv.addEventListener("wheel", function (e) { if (e.deltaMode === 0 && !e.ctrlKey && innerWidth < 1100) return; e.preventDefault(); GIRO.z = lim(GIRO.z * Math.exp(e.deltaY * .001), .35, 1.8); vivo(); }, { passive: false });
    cv.addEventListener("dblclick", function () { GIRO = { w: 0, p: 0, z: 1 }; vivo(); });
    $("e3-m").onclick = function (e) { var b = e.target.closest("button"); if (!b || b.disabled) return; S.modo = b.getAttribute("data-k"); actualizar(); };
    $("e3-med").onchange = function () { S.med = this.value; actualizar(); }; $("e3-dim").onchange = function () { S.dim = this.value; actualizar(); };
    $("e3-v").onclick = function () { elige(MAPA.d[S.dep]); }; $("e3-p").onclick = function () { andar(!S.play); };
    $("e3-b").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; andar(false); var k = b.getAttribute("data-k"), cm = campoMes(); pon(cm, CTX.filtro[cm] === k ? "" : k); };
    if ($("e3-a")) $("e3-a").onclick = function (e) { var b = e.target.closest("button"); if (b) reparte(b.getAttribute("data-k"), true); };
    $("e3-0").onclick = function () { GIRO = { w: 0, p: 0, z: 1 }; vivo(); };
  }
  function reparte(k, mano) { if (mano) FIJA = k !== "mitad"; if (k === REP) return; REP = k; ["mitad", "solo", "no", "ancho"].forEach(function (x) { D.body.classList.toggle("e3-" + x, x === k); }); Array.prototype.forEach.call($("e3-a").children, function (b) { b.classList.toggle("on", b.getAttribute("data-k") === (k === "ancho" ? "mitad" : k)); }); if (CTX && filasHay()) CTX.render(); }
  /* las pestañas de detalle necesitan más espacio para su tabla */
  function ancho() { if (FIJA) return; var h = D.querySelector(".hoja:not(.oculto)"), t = h && h.querySelector("table.dt"); reparte(t && !h.querySelector(".tb-grid") && t.rows[0] && t.rows[0].cells.length > 6 ? "ancho" : "mitad"); }
  /* PDF, PPTX y Ctrl+P salen con el ancho completo, igual que el tablero oficial */
  var ANTES = "";
  function papel() { if (ANTES || REP === "no" || !CTX) return; ANTES = REP; clearTimeout(PEND); reparte("no"); PEND = setTimeout(pantalla, 12000); }
  function pantalla() { if (!ANTES) return; clearTimeout(PEND); var a = ANTES; ANTES = ""; reparte(a); FIRMA = ""; actualizar(); }
  if (!INI) { D.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[id^=btn-pdf],[id^=btn-ppt]")) papel(); }, true); W.addEventListener("beforeprint", papel, true); W.addEventListener("afterprint", function () { setTimeout(pantalla, 60); }); }
  function medir() { var b = CAJA.getBoundingClientRect(); if (!b.width || !b.height) return; ANCHO = b.width; ALTO = b.height; ren.setPixelRatio(Math.min(2, W.devicePixelRatio || 1)); ren.setSize(ANCHO, ALTO, false); CAJA.classList.toggle("bajo", ALTO < 500); cam.aspect = ANCHO / ALTO; tapas(); vivo(80); }

  var HTML = '<canvas id="e3-c" aria-label="Escena en 3D con los datos del tablero"></canvas><div id="e3-r" aria-hidden="true"></div>' +
    '<div class="e3-cab"><button id="e3-v" hidden>Todo el país</button><h2 id="e3-t"></h2><p id="e3-s"></p></div><div class="e3-der"><div class="e3-m" id="e3-m" role="group" aria-label="Escena"><button data-k="mapa">Mapa</button><button data-k="cubo">Comparar</button></div><label class="e3-sel">Ver<select id="e3-med"></select></label><label class="e3-sel">Por<select id="e3-dim"></select></label></div>' +
    '<div class="e3-pie"><div class="e3-iz"><p id="e3-n"></p><p id="e3-f"></p><div id="e3-l"></div><p id="e3-o"></p></div><div id="e3-h" hidden><button id="e3-p" title="Recorrer los meses" aria-label="Recorrer los meses"></button><div id="e3-b"></div></div></div><button id="e3-0" title="Volver a la vista inicial" aria-label="Volver a la vista inicial"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><div id="e3-i"></div>';

  D.addEventListener("DOMContentLoaded", function () {
    enlaces(); var B = D.body; B.classList.add("tri", "e3-mitad"); CAJA = D.createElement("section"); CAJA.id = "e3"; CAJA.innerHTML = HTML;
    if (INI) { $("e3-sitio").appendChild(CAJA); }
    else {
      if (!CTX || !M) return; var cu = $("cuerpo"), nav = D.createElement("div"), la = D.createElement("div"); nav.id = "nav3"; la.id = "lado"; cu.insertBefore(nav, cu.firstChild); Array.prototype.slice.call(cu.children).forEach(function (n) { if (n.matches(".vistas,.tb-tabs")) nav.appendChild(n); else if (n.matches(".hoja") || n.querySelector && n.querySelector(".hoja")) la.appendChild(n); }); cu.appendChild(la); cu.parentNode.insertBefore(CAJA, cu.nextSibling);
      var h1 = D.querySelector(".tb-top h1"), a = D.createElement("div"); a.className = "e3-a"; a.id = "e3-a"; a.setAttribute("role", "group"); a.setAttribute("aria-label", "Distribución"); a.innerHTML = '<button data-k="solo" title="Solo la escena 3D">3D</button><button data-k="mitad" class="on" title="Escena y tablero">Ambos</button><button data-k="no" title="Solo el tablero">Tablero</button>'; D.querySelector(".tb-top .tb-sp").insertAdjacentElement("afterend", a);
      h1.insertAdjacentHTML("afterend", '<span class="px-prop">Propuesta 3D</span>');
    }
    cv = $("e3-c"); capa = $("e3-r"); try { crear(); } catch (e) { CAJA.innerHTML = '<p class="e3-err">Este navegador no puede mostrar gráficos 3D. El tablero funciona igual.</p>'; ren = null; if (!INI) { REP = ""; reparte("no", true); } return; }
    eventos(); new ResizeObserver(medir).observe(CAJA); medir();
    if (!INI) { var ya = false; new MutationObserver(function () { if (ya) return; ya = true; queueMicrotask(function () { ya = false; actualizar(); }); }).observe($("cuerpo"), { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] }); }
    else inicio();
  });

  /* ==================== INICIO ==================== */
  function inicio() {
    var L = (W.TABLEROS || []).filter(function (t) { return W.MEDIDAS[t.clave]; }), c = $("e3-tab");
    c.innerHTML = L.map(function (t) { return '<button data-k="' + t.clave + '" style="--c:' + PX.COLOR[t.clave] + '">' + PX.trazo(t.clave) + "<span>" + esc(t.corto.replace(" DEP", "").replace(" operativa", "")) + "</span></button>"; }).join("");
    function pon(k) {
      var b = W.PX_TABLEROS[k]; if (!b || !b.rows) return; if (S.play) andar(false); S.ini = k; CLAVE = k; M = W.MEDIDAS[k]; S.depL = ""; CFG = null; var vi = k === "filas" ? "mantenimientos" : ""; CTX = { datos: function () { return b.rows; }, filtro: b.ctx.filtro, vista: function () { return vi; }, base: function () { var a = b.ctx.filtro.anio; return b.rows.filter(function (d) { return (!vi || d.v === vi) && (!a || String(d.anio) === a); }); } };
      Array.prototype.forEach.call(c.children, function (x) { x.classList.toggle("on", x.getAttribute("data-k") === k); }); var t = L.filter(function (x) { return x.clave === k; })[0]; $("e3-ir").href = t.url; $("e3-ir").textContent = "Abrir " + t.corto.replace(" DEP", "").toLowerCase().replace("pac", "PAC"); actualizar();
    }
    c.onclick = function (e) { var b = e.target.closest("button"); if (b) pon(b.getAttribute("data-k")); };
    var ya = false; function ve() { enlaces(); if (!ya && D.body.classList.contains("con-datos") && W.PX_TABLEROS.portafolio.rows) { ya = true; medir(); pon("portafolio"); } } var ob = new MutationObserver(ve); ob.observe($("bento"), { childList: true }); ob.observe(D.body, { attributes: true, attributeFilter: ["class"] }); ve();
  }
  W.E3 = { S: S, mapa: function () { return MAPA; }, cubo: function () { return CUBO; }, muni: function () { return MUNI; }, elige: function (k) { elige(MAPA.d[k]); }, reparte: reparte, geo: function () { return GEO; }, act: actualizar, rot: function () { return ROT.map(function (r) { return [r.t, r.w, r.hh, r.j, r.o]; }).concat([TAPA]); }, quieto: function () { return !RAF; }, info: function () { return ren.info.render; } };
})();
