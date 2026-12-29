/* ============================================================
   MUNDO · escenas
   Cada parada es una isla. Todas entregan lo mismo:
     g      grupo de three.js          cam   cómo se mira
     entra  al llegar                  sale  al irse
     tic    en cada cuadro             toca  qué hay bajo el cursor
   ============================================================ */
(function () {
  "use strict";
  var R = window.TRES, T = window.TableroDEP, S = window.SONIDO, mil = T.mil, esc = T.esc, CALMA = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var COL = { marino: "#0B2E6F", azul: "#1C62DB", agua: "#00A6A5", cielo: "#35C4E8", rojo: "#C4163F", morado: "#7E3C80", naranja: "#F06A1A", oro: "#FFB52E", verde: "#1F9A62", hueso: "#F3F6FB", gris: "#C9D3E3" };
  var O = new R.Object3D(), V = new R.Vector3(), K = new R.Color(), UNOCHE = { value: 0 };
  function lam(c, o) { return new R.MeshLambertMaterial(Object.assign({ color: c }, o || {})); }
  function malla(geo, mat, sin) { var m = new R.Mesh(geo, mat); m.castShadow = !sin; m.receiveShadow = true; return m; }
  function pon(m, x, y, z) { m.position.set(x, y, z); return m; }
  function inst(geo, mat, n, sin) { var m = new R.InstancedMesh(geo, mat, n); m.castShadow = !sin; m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(R.DynamicDrawUsage); return m; }
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sale(t) { t = lim(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function rebote(t) { t = lim(t, 0, 1); var c = 1.55; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function azar(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function pct(v, d) { return (v * 100).toLocaleString("es-CO", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }) + "%"; }

  /* ---------- la figura de la marca, en volumen ---------- */
  var FIG = (function () {
    var s = new R.Shape(), k = .072, p = [[4.6, 11.2], [9.7, 11.2], [12, 18.4], [14.3, 11.2], [19.4, 11.2], [13.2, 25.6], [10.8, 25.6]];
    p.forEach(function (q, i) { var x = (q[0] - 12) * k, y = (25.6 - q[1]) * k; i ? s.lineTo(x, y) : s.moveTo(x, y); });
    var c = new R.ExtrudeGeometry(s, { depth: .34, bevelEnabled: false }); c.translate(0, 0, -.17); c.deleteAttribute("uv");
    var h = new R.SphereGeometry(.235, 9, 7); h.deleteAttribute("uv"); h.translate(0, 1.42, 0);
    return R.mergeGeometries([c, h.toNonIndexed()]);
  })();
  /* suelo de cada isla: una mesa blanca con canto */
  function mesa(r, c, alto) {
    var g = new R.Group(), a = alto || 2.2;
    g.add(pon(malla(new R.CylinderGeometry(r, r, a, 72), lam(c || COL.hueso)), 0, -a / 2, 0));
    g.add(pon(malla(new R.CylinderGeometry(r + 1.1, r + 2.2, 1.1, 72), lam("#D7DFEC")), 0, -a + .1, 0));
    return g;
  }
  /* ventanas dibujadas por el material: de día apenas se notan, de noche se encienden */
  function vidrio(mat) {
    mat.onBeforeCompile = function (s) {
      s.uniforms.uN = UNOCHE;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLo; varying vec3 vNo; varying float vId;").replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\nvLo=(instanceMatrix*vec4(position,0.)).xyz; vId=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71);\n#else\nvLo=position; vId=.3;\n#endif\nvNo=normal;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uN; varying vec3 vLo; varying vec3 vNo; varying float vId;").replace("#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\nif(abs(vNo.y)<.5){ float lado=abs(vNo.x)>.5?vLo.z:vLo.x; vec2 q=vec2(lado/.36,vLo.y/.42); vec2 c=floor(q); vec2 f=fract(q); float w=step(.24,f.x)*step(f.x,.78)*step(.28,f.y)*step(f.y,.76); float r=fract(sin(dot(c+vId*91.,vec2(12.9898,78.233)))*43758.5453); diffuseColor.rgb*=1.-w*.24; totalEmissiveRadiance+=w*uN*step(.42,r)*vec3(1.,.78,.42)*1.05; }");
    };
    return mat;
  }
  function norm(s) { return T.norm(s); }

  /* ==================== 1 · EL PAÍS ==================== */
  function pais(D, api) {
    var g = new R.Group(), Mo = window.MAPA_CO, E = 9, DEP = {}, MOD = "todos";
    function mx(x) { return (x - 438) / E; } function mz(y) { return (y - 521) / E; }
    Object.keys(Mo.dep).forEach(function (k, i) {
      if (/SAN ANDRES/.test(k)) return;
      var sh = Mo.dep[k].split("M").slice(1).map(function (s) { var n = s.match(/-?\d+(\.\d+)?/g).map(Number), p = new R.Shape(); for (var j = 0; j < n.length; j += 2) j ? p.lineTo(mx(n[j]), -mz(n[j + 1])) : p.moveTo(mx(n[j]), -mz(n[j + 1])); return p; });
      var geo = new R.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
      var m = malla(geo, [lam(i % 3 === 0 ? "#FFFFFF" : i % 3 === 1 ? "#F1F5FB" : "#E7EDF7"), lam("#8FB6E8")]); m.position.y = -3; m.userData.k = k; DEP[k] = m; g.add(m);
    });
    /* de latitud y longitud a este mapa: mismo ajuste que el inicio de los tableros */
    function sitio(la, lo) { var u = (lo + 73) / 6, v = (la - 4.5) / 8; return [448.679 + 298.993 * u + 47.034 * v - 3.429 * u * u + 12.842 * u * v - .051 * v * v, 488.244 + 46.872 * u - 403.955 * v + 5.927 * u * u + 6.541 * u * v + 7.798 * v * v]; }
    /* una figura por cada 10.000 afiliados; el residuo pasa al municipio siguiente para que la suma cuadre */
    var P = [], OCU = {}, PASO = .74;
    function libre(x, z) {
      for (var n = 0; n < 900; n++) { var a = n * 2.39996, r = PASO * .62 * Math.sqrt(n), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, cx = Math.round(px / PASO), cz = Math.round(pz / PASO), c = cx + "," + cz; if (!OCU[c]) { OCU[c] = 1; return [cx * PASO + (azar(n + cx * 7) - .5) * .16, cz * PASO + (azar(n + cz * 3) - .5) * .16]; } }
      return [x, z];
    }
    [true, false].forEach(function (hay) {
      var l = D.muni.filter(function (d) { return d.hay === hay && d.p; }).sort(function (a, b) { return a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : b.a - a.a; }), re = 0, obj = Math.round(D.muni.filter(function (d) { return d.hay === hay; }).reduce(function (s, d) { return s + d.a; }, 0) / 1e4), q = [];
      l.forEach(function (d) { re += d.a / 1e4; while (re >= .5) { re--; q.push(d); } });
      while (q.length > obj) q.pop(); while (q.length < obj) q.push(l[0]);
      q.forEach(function (d) { P.push({ d: d, hay: hay }); });
    });
    P.sort(function (a, b) { return b.d.a - a.d.a; });
    P.forEach(function (p) { var s = /SAN ANDRES/.test(norm(p.d.d)) ? [180, 200] : sitio(p.d.p[0], p.d.p[1]), q = libre(mx(s[0]), mz(s[1])); p.x = q[0]; p.z = q[1]; p.y = 0; });
    P.forEach(function (p, i) { p.i = i; p.t = azar(i) * 1.4 + (p.x + 40) / 90; p.r = (azar(i + 9) - .5) * .9; });
    var F = inst(FIG, lam("#fff"), P.length), T0 = -99, AT = 0, TONO = ["#0B2E6F", "#1C62DB", "#00A6A5", "#7E3C80", "#F06A1A", "#C4163F"].map(function (c) { return new R.Color(c); });
    var claro = new R.Color("#B9C8DE"), nar = new R.Color("#FF5A1F");
    function pinta() { P.forEach(function (p, i) { K.copy(TONO[i % 6 === 5 ? (i % 4) : i % 3]); if (MOD === "sin") K.copy(p.hay ? claro : nar); F.setColorAt(i, K); }); F.instanceColor.needsUpdate = true; }
    pinta(); g.add(F); F.visible = false;
    /* la isla de San Andrés, fuera de escala */
    if (P.some(function (p) { return /SAN ANDRES/.test(norm(p.d.d)); })) g.add(pon(malla(new R.CylinderGeometry(1.6, 1.8, 3, 24), lam("#fff")), mx(180), -1.5, mz(200)));
    var SOB = null, por = {};
    D.muni.forEach(function (d) { var x = por[d.dm] = por[d.dm] || { n: d.dt, k: d.d, a: 0, m: 0, c: 0, s: 0 }; x.a += d.a; x.m++; if (d.hay) x.c++; else x.s += d.a; });
    return {
      g: g, cam: { r: 126, yaw: .32, pitch: .82, y: -2 }, radio: 62, figuras: P.length,
      entra: function () { if (T0 < 0) T0 = AT; },
      modo: function (k) { MOD = k; pinta(); S.toque(k === "sin" ? 60 : 72, .2); },
      tic: function (dt, t) {
        AT = t; if (T0 < 0) return; F.visible = true;
        var e = t - T0, ola = (t * 26) % 190 - 95;
        for (var i = 0; i < P.length; i++) {
          var p = P[i], a = CALMA ? 1 : sale((e - p.t) / .7), y = (1 - a) * 34, s = CALMA ? 1 : lim((e - p.t) * 5, 0, 1);
          if (!CALMA && a >= 1) { var q = p.x + p.z * .3 - ola; if (q > 0 && q < 9 && MOD === "todos") y = Math.sin(q / 9 * Math.PI) * 1.25; if (MOD === "sin" && !p.hay) y = Math.abs(Math.sin(t * 3.2 + i)) * .8; }
          O.position.set(p.x, y, p.z); O.rotation.set(0, p.r, 0); O.scale.setScalar(s * (MOD === "sin" && !p.hay ? 1.5 : 1)); O.updateMatrix(); F.setMatrixAt(i, O.matrix);
          if (!CALMA && a > .96 && !p.s) { p.s = 1; if (i % 9 === 0) S.toque([62, 64, 67, 69, 72, 74, 76][i % 7], .06); }
        }
        F.instanceMatrix.needsUpdate = true;
        Object.keys(DEP).forEach(function (k) { var m = DEP[k], o = -3 + (SOB === k ? 1.4 : 0); m.position.y += (o - m.position.y) * Math.min(1, dt * 9); });
      },
      toca: function (rc) {
        var h = rc.intersectObjects(Object.keys(DEP).map(function (k) { return DEP[k]; }), false)[0]; SOB = h ? h.object.userData.k : null; if (!SOB || !por[SOB]) return null; var x = por[SOB];
        return { h: "<b>" + esc(x.n) + "</b>" + mil(x.a) + " afiliados en " + mil(x.m) + " municipios<br>" + mil(x.c) + " con punto propio · " + mil(x.s) + " afiliados sin punto", f: function () { api.ir("tablero-portafolio.html?depto=" + encodeURIComponent(x.k)); } };
      }
    };
  }

  /* ==================== 2 · LA CIUDAD ==================== */
  var MED = { "": ["Sin medición", "#DCE4F0"], opt: ["Óptima", "#19B5A5"], cri: ["Crítica", "#FFB52E"], muy: ["Muy crítica", "#E0263F"] };
  function clase(m) { return MED[m] ? m : /muy/i.test(m) ? "muy" : /cri/i.test(m) ? "cri" : m ? "opt" : ""; }
  function ciudad(D, api) {
    var g = new R.Group(), n = D.of.length, regs = D.regs, LOT = 1.72, R0 = 31, B = [];
    g.add(mesa(56));
    var suma = {}; regs.forEach(function (r) { suma[r] = D.of.filter(function (o) { return o.reg === r; }).length; });
    var ord = regs.slice().sort(function (a, b) { return suma[b] - suma[a]; }), CEN = {};
    ord.forEach(function (r, i) { var a = (i - 1) / 6 * Math.PI * 2 + .3; CEN[r] = i ? [Math.cos(a) * R0, Math.sin(a) * R0] : [0, 0]; });
    /* plano del barrio: manzanas en espiral, las oficinas con más visitas al centro */
    function celdas(k) { var l = [], m = Math.ceil(Math.sqrt(k) / 2) + 3; for (var x = -m; x <= m; x++) for (var z = -m; z <= m; z++) l.push([x, z, Math.hypot(x, z) + azar(x * 31 + z) * .25]); l.sort(function (a, b) { return a[2] - b[2]; }); return l; }
    var mxv = 0; D.of.forEach(function (o) { D.meses.forEach(function (m) { if (o.v[m] && o.v[m].vis > mxv) mxv = o.v[m].vis; }); });
    var ALT = 25 / mxv, tapas = [];
    regs.forEach(function (r) {
      var l = D.of.filter(function (o) { return o.reg === r; }).sort(function (a, b) { return b.tot - a.tot; }), c = celdas(l.length), ext = 0;
      l.forEach(function (o, i) { var q = c[i], x = (q[0] + Math.sign(q[0]) * Math.floor(Math.abs(q[0]) / 3) * .28) * LOT * .8, z = (q[1] + Math.sign(q[1]) * Math.floor(Math.abs(q[1]) / 3) * .28) * LOT * .8; ext = Math.max(ext, Math.hypot(x, z)); B.push({ o: o, x: CEN[r][0] + x, z: CEN[r][1] + z, w: o.tipo === "OAA" ? 1.14 : o.tipo === "PAF" ? .96 : .74, h: 0, h0: 0, h1: 0, c: new R.Color("#DCE4F0"), c1: new R.Color("#DCE4F0") }); });
      var t = pon(malla(new R.CylinderGeometry(ext + 1.4, ext + 1.4, .16, 48), lam("#E3EAF5"), true), CEN[r][0], .06, CEN[r][1]); g.add(t); tapas.push([r, ext]);
    });
    var geo = new R.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0);
    var M = inst(geo, vidrio(lam("#fff")), n), TR = 0, MES = D.meses[0], AND = false, RELOJ = 0; g.add(M);
    B.forEach(function (b, i) { M.setColorAt(i, b.c); });
    var EST = tapas.map(function (t) { return api.etiqueta(g, "<b>" + esc(t[0]) + "</b><span></span>", new R.Vector3(CEN[t[0]][0], 1, CEN[t[0]][1] + t[1] + 2.4), "barrio"); });
    /* carritos que recorren las avenidas entre barrios */
    var CAR = inst(new R.RoundedBoxGeometry(.9, .42, .46, 2, .12), lam("#fff"), 46); for (var i = 0; i < 46; i++) CAR.setColorAt(i, K.set(["#0B2E6F", "#F06A1A", "#00A6A5", "#C4163F", "#fff"][i % 5])); g.add(CAR);
    var SEN = malla(new R.ConeGeometry(.75, 1.7, 5), new R.MeshLambertMaterial({ color: "#FFFFFF", emissive: "#FF6A1A", emissiveIntensity: .9 })), SENB = null; SEN.rotation.x = Math.PI; SEN.visible = false; g.add(SEN); var SENL = api.etiqueta(SEN, "", new R.Vector3(0, -1.9, 0), "arco");
    function mes(m, ya) {
      MES = m; TR = ya ? 1 : 0;
      B.forEach(function (b) { var v = b.o.v[m]; b.h0 = b.h; b.h1 = v ? Math.max(.12, v.vis * ALT) : .04; b.c0 = b.c.clone(); b.c1.set(MED[clase(v ? v.med : "")][1]); });
      regs.forEach(function (r) { var s = 0; D.of.forEach(function (o) { if (o.reg === r && o.v[m]) s += o.v[m].vis; }); EST[tapas.findIndex(function (t) { return t[0] === r; })].el.lastChild.textContent = mil(s) + " visitas"; });
    }
    mes(MES);
    var api2 = {
      g: g, cam: { r: 112, yaw: -.5, pitch: .6, y: 4 }, radio: 58, B: B, alcance: R0,
      marca: function (b) { SENB = b; SEN.visible = !!b; if (b) { SEN.position.set(b.x, b.h + 3, b.z); SENL.el.textContent = b.o.n; } }, mes: mes, actual: function () { return MES; }, anda: function (v) { AND = v; RELOJ = 0; if (v && MES === D.meses[D.meses.length - 1]) mes(D.meses[0]); },
      entra: function () { if (!api2.ya) { api2.ya = 1; B.forEach(function (b) { b.h = 0; }); mes(MES); TR = -.4; } },
      sale: function () { AND = false; api.aviso("ciudad-para"); },
      tic: function (dt, t) {
        if (TR < 1.4) {
          TR += dt * (CALMA ? 99 : 1.25);
          for (var i = 0; i < n; i++) { var b = B[i], q = sale(TR - azar(i) * .35), cen = Math.hypot(b.x, b.z); q = sale((TR - cen / 160) / 1); b.h = b.h0 + (b.h1 - b.h0) * q; b.c.copy(b.c0).lerp(b.c1, q); O.position.set(b.x, .12, b.z); O.rotation.set(0, 0, 0); O.scale.set(b.w, Math.max(.02, b.h), b.w); O.updateMatrix(); M.setMatrixAt(i, O.matrix); M.setColorAt(i, b.c); }
          M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; M.boundingSphere = null;
        }
        if (SENB) { SEN.position.y = SENB.h + 2 + (CALMA ? 0 : Math.abs(Math.sin(t * 3)) * .9); SEN.rotation.y = t; }
        if (AND) { RELOJ += dt; if (RELOJ > 1.7) { RELOJ = 0; var j = D.meses.indexOf(MES) + 1; if (j >= D.meses.length) { AND = false; api.aviso("ciudad-para"); } else { mes(D.meses[j]); S.marimba(60 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][j], .2); api.aviso("ciudad-mes"); } } }
        for (var c = 0; c < 46; c++) { var a = (c / 46) * 6.283 + t * (.05 + (c % 3) * .012) * (c % 2 ? 1 : -1), rr = c % 2 ? 50.5 : 52.2; O.position.set(Math.cos(a) * rr, .3, Math.sin(a) * rr); O.rotation.set(0, -a + Math.PI / 2, 0); O.scale.setScalar(1); O.updateMatrix(); CAR.setMatrixAt(c, O.matrix); } CAR.instanceMatrix.needsUpdate = true;
      },
      busca: function (q) { q = norm(q); if (!q) return null; return B.filter(function (b) { return norm(b.o.n) === q; })[0] || B.filter(function (b) { return norm(b.o.n).indexOf(q) >= 0; })[0] || null; },
      ficha: function (b) { var v = b.o.v[MES]; return "<b>" + esc(b.o.n) + "</b>" + esc(b.o.muni) + ", " + esc(b.o.dt || "") + (v ? "<br>" + mil(v.vis) + " visitas en " + T.MESES_L[MES - 1].toLowerCase() + (v.uso != null && v.med ? "<br>Usa el " + pct(v.uso) + " de su capacidad · " + MED[clase(v.med)][0].toLowerCase() : "<br>Sin medición de capacidad") : "<br>Sin datos este mes"); },
      toca: function (rc) { var h = rc.intersectObject(M, false)[0]; if (!h) return null; var b = B[h.instanceId]; return { h: api2.ficha(b), f: function () { api.oficina(b); } }; }
    };
    return api2;
  }

  /* ==================== 3 · LA CARRERA ==================== */
  function carrera(D, api) {
    var g = new R.Group(), regs = D.regs, N = regs.length, L = 96, X0 = -L / 2, SEP = 4.2, M = D.meses.length, MET = "nivel", TT = -1, CORRE = false, CUE = 0, FAV = null, FIN = false;
    var CC = ["#1C62DB", "#F06A1A", "#00A6A5", "#C4163F", "#7E3C80", "#FFB52E", "#1F9A62"], anc = N * SEP + 3;
    g.add(pon(malla(new R.RoundedBoxGeometry(L + 30, 2.4, anc + 26, 3, 1), lam(COL.hueso)), 0, -1.2, 0));
    g.add(pon(malla(new R.BoxGeometry(L + 8, .12, anc), lam("#34425C"), true), 0, .06, 0));
    var ray = []; for (var i = 1; i < N; i++) for (var x = 0; x < L; x += 4) { var b = new R.BoxGeometry(2, .02, .12); b.translate(X0 + x + 1, .14, (i - N / 2) * SEP); ray.push(b); }
    for (var d = 0; d <= 10; d++) { var c = new R.BoxGeometry(.16, .02, anc); c.translate(X0 + d * L / 10, .135, 0); ray.push(c); }
    g.add(malla(R.mergeGeometries(ray), lam("#8EA0BF"), true));
    function arco(x, c, t) { var a = new R.Group(), m = lam(c); [-1, 1].forEach(function (s) { a.add(pon(malla(new R.BoxGeometry(.7, 8.5, .7), m), x, 4.25, s * (anc / 2 + .8))); }); a.add(pon(malla(new R.BoxGeometry(.8, 1.5, anc + 2.4), m), x, 8.7, 0)); g.add(a); return api.etiqueta(g, t, new R.Vector3(x, 10.8, 0), "arco"); }
    arco(X0 + L, "#0B2E6F", "100%"); var META = arco(X0 + L * .7, "#00A6A5", "Meta 70%"); var gMeta = g.children[g.children.length - 1];
    for (d = 0; d < 10; d += 2) if (d) api.etiqueta(g, d * 10 + "%", new R.Vector3(X0 + d * L / 10, .2, anc / 2 + 2), "marca");
    /* tribuna */
    var pub = inst(FIG, lam("#fff"), 260); for (i = 0; i < 260; i++) pub.setColorAt(i, K.set(CC[i % 7])); g.add(pub);
    for (i = 0; i < 4; i++) g.add(pon(malla(new R.BoxGeometry(L * .92, .9 * (i + 1), 1.7), lam(i % 2 ? "#DDE5F1" : "#EEF2F9")), 0, .45 * (i + 1), -(anc / 2 + 4 + i * 1.7)));
    var AUT = regs.map(function (r, k) {
      var a = new R.Group(), m = lam(CC[k % 7]), os = lam("#1B2438"); a.position.set(X0, .15, (k - (N - 1) / 2) * SEP);
      a.add(pon(malla(new R.RoundedBoxGeometry(3.3, .72, 1.5, 3, .3), m), 0, .72, 0)); a.add(pon(malla(new R.RoundedBoxGeometry(1.2, .5, 1.1, 3, .22), m), 1.55, .58, 0)); a.add(pon(malla(new R.BoxGeometry(.5, .12, 1.9), os), -1.55, 1.62, 0)); a.add(pon(malla(new R.BoxGeometry(.14, .8, .14), os), -1.5, 1.25, 0));
      [[1.15, 1], [1.15, -1], [-1.1, 1], [-1.1, -1]].forEach(function (q) { var w = malla(new R.CylinderGeometry(.46, .46, .36, 16), os); w.rotation.x = Math.PI / 2; a.add(pon(w, q[0], .46, q[1] * .86)); });
      var f = malla(FIG, lam("#fff")); f.scale.setScalar(.95); f.rotation.y = Math.PI / 2; a.add(pon(f, -.25, .85, 0)); g.add(a);
      return { r: r, a: a, x: 0, e: api.etiqueta(g, "<b>" + esc(r) + "</b><span></span>", new R.Vector3(), "auto", CC[k % 7]), c: CC[k % 7] };
    });
    var CF = inst(new R.PlaneGeometry(.42, .26), new R.MeshBasicMaterial({ side: R.DoubleSide }), 240, true), CFT = -1; CF.visible = false; for (i = 0; i < 240; i++) CF.setColorAt(i, K.set(CC[i % 7])); g.add(CF);
    function val(r, t) { var s = D.carrera[MET][r], i = Math.floor(t), a = i >= M ? s[M] : s[i] * i / M + (s[i + 1] * (i + 1) / M - s[i] * i / M) * (t - i); return a; }
    function orden() { return AUT.slice().sort(function (a, b) { return D.carrera[MET][b.r][M] - D.carrera[MET][a.r][M]; }); }
    function reinicia() { TT = -1; CORRE = false; FIN = false; CFT = -1; CF.visible = false; api.aviso("carrera-lista"); }
    var yo = {
      g: g, cam: { r: 104, yaw: -1.1, pitch: .42, y: -7 }, radio: 66, regs: regs, col: CC,
      metrica: function (k) { MET = k; var es = k === "nivel"; META.el.style.display = es ? "" : "none"; gMeta.visible = es; reinicia(); }, met: function () { return MET; },
      favorito: function (r) { FAV = r; AUT.forEach(function (a) { a.e.el.classList.toggle("fav", a.r === r); }); }, fav: function () { return FAV; },
      arranca: function () { reinicia(); CUE = 3.2; TT = 0; yo.cue = 4; }, orden: orden, valor: function (r) { return D.carrera[MET][r][M]; },
      entra: function () {}, sale: function () { if (CORRE || CUE > 0) { CUE = 0; reinicia(); } }, corre: function () { return CORRE || CUE > 0; }, fin: function () { return FIN; },
      tic: function (dt, t) {
        if (CUE > 0) { CUE -= dt; var q = Math.ceil(CUE); if (q !== yo.cue) { yo.cue = q; api.aviso("cuenta", q); S.bip(q <= 0); } if (CUE <= 0) CORRE = true; }
        if (CORRE) { TT += dt * M / 15; if (TT >= M) { TT = M; CORRE = false; FIN = true; CFT = 0; CF.visible = true; S.aplauso(3); [72, 76, 79, 84].forEach(function (n, i) { S.tono(n, .16, .7, "triangle", S.ahora() + i * .13); }); api.aviso("carrera-fin"); } else { var mm = Math.floor(TT); if (mm !== yo.mm) { yo.mm = mm; api.aviso("carrera-mes", D.meses[mm]); S.tono(45 + mm, .06, .5, "sawtooth"); } } }
        var lid = 0, tt = Math.max(0, TT);
        AUT.forEach(function (a, k) { var v = TT < 0 ? 0 : val(a.r, tt); a.x = v; lid = Math.max(lid, v); a.a.position.x = X0 + v * L; a.a.position.y = .15 + (CORRE && !CALMA ? Math.abs(Math.sin(t * 17 + k * 2)) * .09 : 0); a.a.rotation.z = CORRE && !CALMA ? Math.sin(t * 13 + k) * .018 : 0; a.e.p.set(a.a.position.x, k % 2 ? 5.4 : 3.6, a.a.position.z); var s = FIN ? pct(D.carrera[MET][a.r][M], 1) : ""; if (a.s !== s) { a.s = s; a.e.el.lastChild.textContent = s; } });
        yo.mira = CORRE || CUE > 0 ? X0 + lid * L * .82 + 6 : FIN ? X0 + lid * L * .8 : 0;
        for (var i = 0; i < 260; i++) { var fl = i % 4, x = (Math.floor(i / 4) - 32) * 1.32 + fl * .3; O.position.set(x, .9 * (fl + 1) + (CORRE || CFT >= 0 ? Math.max(0, Math.sin(t * 7 + i * 1.7)) * .55 : 0), -(anc / 2 + 4 + fl * 1.7)); O.rotation.set(0, (azar(i) - .5) * .5, 0); O.scale.setScalar(.92); O.updateMatrix(); pub.setMatrixAt(i, O.matrix); } pub.instanceMatrix.needsUpdate = true;
        if (CFT >= 0) { CFT += dt; var w = orden()[0]; for (i = 0; i < 240; i++) { var u = (CFT * .32 + azar(i)) % 1; O.position.set(w.a.position.x + (azar(i + 40) - .5) * 22, 17 * (1 - u) + .2, w.a.position.z + (azar(i + 80) - .5) * 18); O.rotation.set(CFT * 4 * azar(i), CFT * 3, i); O.scale.setScalar(CFT < 9 ? 1 : .001); O.updateMatrix(); CF.setMatrixAt(i, O.matrix); } CF.instanceMatrix.needsUpdate = true; }
      },
      toca: function () { return null; }
    };
    return yo;
  }

  /* ==================== 4 · LAS ESFERAS ==================== */
  /* física propia: gravedad, choques entre esferas, clavijas y paredes */
  function esferas(D, api) {
    var g = new R.Group(), MODO = "embudo", NM = Math.max(D.req.length, 420), RB = .55, n = 0;
    var px = new Float32Array(NM), py = new Float32Array(NM), pz = new Float32Array(NM), vx = new Float32Array(NM), vy = new Float32Array(NM), vz = new Float32Array(NM), des = new Int8Array(NM), act = new Uint8Array(NM), dor = new Float32Array(NM);
    g.add(mesa(34));
    var cris = new R.MeshStandardMaterial({ color: "#BFE3FF", transparent: true, opacity: .2, roughness: .1, metalness: 0, side: R.DoubleSide, depthWrite: false }), arista = new R.LineBasicMaterial({ color: "#5E86C4", transparent: true, opacity: .75 });
    function caja(gr, w, h, d, x, y, z) { var q = new R.BoxGeometry(w, h, d), m = new R.Mesh(q, cris); pon(m, x, y, z); gr.add(m); var l = new R.LineSegments(new R.EdgesGeometry(q), arista); pon(l, x, y, z); gr.add(l); return m; }
    /* aparato 1: tolva, clavijas y tres depósitos de la misma base */
    var A = new R.Group(), B = new R.Group(); g.add(A); g.add(B);
    var FZ = 2.6, AN = 12, HD = 11, CUB = [["A tiempo", "#00A6A5"], ["Fuera de plazo", "#C4163F"], ["Siguen abiertos", "#FFB52E"]], sinD = D.req.some(function (d) { return d.q === 3; }); if (sinD) CUB.push(["Sin dato", "#8FA0BC"]);
    var NC = CUB.length, CX = CUB.map(function (c, i) { return (i - (NC - 1) / 2) * AN; });
    CUB.forEach(function (c, i) { caja(A, AN - .3, HD, FZ * 2 + .4, CX[i], HD / 2, 0); A.add(pon(malla(new R.BoxGeometry(AN - .3, .3, FZ * 2 + .6), lam(c[1])), CX[i], .15, 0)); });
    var TOL = [48, 35, 17, 2.3];   /* alto arriba, alto abajo, medio ancho arriba y abajo */
    (function () {
      [-1, 1].forEach(function (s) { var dx = TOL[2] - TOL[3], dy = TOL[0] - TOL[1], l = Math.hypot(dx, dy), m = new R.Mesh(new R.BoxGeometry(l, .25, FZ * 2 + .4), cris), e = new R.LineSegments(new R.EdgesGeometry(m.geometry), arista); [m, e].forEach(function (o) { pon(o, s * (TOL[2] + TOL[3]) / 2, (TOL[0] + TOL[1]) / 2, 0); o.rotation.z = s * Math.atan2(dy, dx); A.add(o); }); });
      [-1, 1].forEach(function (s) { A.add(pon(malla(new R.BoxGeometry(.7, 48, .7), lam("#fff")), s * 18.6, 24, -FZ - .8)); }); A.add(pon(malla(new R.BoxGeometry(38, .7, .7), lam("#fff")), 0, 48.3, -FZ - .8));
    })();
    var CLA = []; for (var f = 0; f < 5; f++) for (var c = -4; c <= 4; c++) { var x = c * 4 + (f % 2 ? 2 : 0); if (Math.abs(x) < 17) CLA.push([x, 29.5 - f * 3.1]); }
    var cl = inst(new R.CylinderGeometry(.42, .42, FZ * 2 + .3, 14), lam("#0B2E6F"), CLA.length); CLA.forEach(function (q, i) { O.position.set(q[0], q[1], 0); O.rotation.set(Math.PI / 2, 0, 0); O.scale.setScalar(1); O.updateMatrix(); cl.setMatrixAt(i, O.matrix); }); A.add(cl);
    var ES = CUB.map(function (c, i) { return api.etiqueta(A, "<b></b><span>" + c[0] + "</span>", new R.Vector3(CX[i], -.2, FZ + 3.4), "cubo", c[1]); });
    /* aparato 2: un vaso donde caben 100 esferas; cada una es el 1% de la capacidad del mes */
    var LA = 5.2, HV = 5.2, PV = .35; caja(B, LA, HV, LA, 0, HV / 2, 0); B.add(pon(malla(new R.BoxGeometry(LA + .5, .3, LA + .5), lam("#0B2E6F")), 0, .15, 0));
    [[LA, .3, .3, 0, LA / 2], [LA, .3, .3, 0, -LA / 2], [.3, .3, LA, LA / 2, 0], [.3, .3, LA, -LA / 2, 0]].forEach(function (q) { B.add(pon(malla(new R.BoxGeometry(q[0] + .3, q[1], q[2] + .3), lam("#0B2E6F"), true), q[3], HV, q[4])); });
    var EV = api.etiqueta(B, "<b></b><span></span>", new R.Vector3(-LA / 2 - 5, HV * .7, 0), "vaso"); B.visible = false;
    var M = inst(new R.SphereGeometry(RB, 14, 10), new R.MeshStandardMaterial({ roughness: .32, metalness: .05 }), NM); g.add(M);
    var CT = new R.Color("#1C62DB"), CV = new R.Color("#FF7A1F"), RE = 0, SAL = 0, PAS = 0, CUANTAS = 0, OF = null, ABRE = false, cuenta = [0, 0, 0, 0];
    function esconde(i) { px[i] = 0; py[i] = -60; pz[i] = 0; vx[i] = vy[i] = vz[i] = 0; act[i] = 0; }
    function embudo() {
      MODO = "embudo"; A.visible = true; B.visible = false; n = D.req.length; ABRE = false; RE = 0; cuenta = [0, 0, 0, 0];
      var orden = D.req.map(function (d, i) { return [azar(i + 3), d]; }).sort(function (a, b) { return a[0] - b[0]; });
      for (var i = 0; i < NM; i++) esconde(i);
      for (i = 0; i < n; i++) { var d = orden[i][1], fila = Math.floor(i / 60), k = i % 60; px[i] = ((k % 20) - 9.5) * 1.2 + (azar(i) - .5) * .2; pz[i] = (Math.floor(k / 20) - 1) * 1.3; py[i] = 50 + fila * 1.25; des[i] = d.q; act[i] = 1; dor[i] = 0; M.setColorAt(i, d.tarde ? CV : CT); }
      M.instanceColor && (M.instanceColor.needsUpdate = true); ES.forEach(function (e) { e.el.firstChild.textContent = "0"; });
    }
    function vaso(o, m) {
      MODO = "vaso"; A.visible = false; B.visible = true; OF = o; for (var i = 0; i < NM; i++) esconde(i); var v = o.v[m]; CUANTAS = Math.min(NM, Math.round((v && v.uso || 0) * 100)); n = 0; SAL = 0;
      for (i = 0; i < NM; i++) M.setColorAt(i, i < 100 ? CT : i < 110 ? K.set("#FFB52E") : K.set("#E0263F")); M.instanceColor.needsUpdate = true; EV.el.lastChild.textContent = "de la capacidad de " + T.MESES_L[m - 1].toLowerCase();
    }
    /* rejilla para no comparar todas contra todas */
    var CE = 1.16, NX = 64, NY = 70, NZ = 64, cab = new Int32Array(NX * NY * NZ), sig = new Int32Array(NM), usadas = [];
    function paso(dt) {
      var i, j, vaso_ = MODO === "vaso", w;
      for (i = 0; i < n; i++) if (act[i]) {
        vy[i] -= 26 * dt;
        if (!vaso_ && py[i] < TOL[1] - .5 && py[i] > HD) { var ob = CX[des[i]]; vx[i] += (ob + (azar(i + 5) - .5) * 7 - px[i]) * 2.6 * dt; vx[i] *= 1 - 1.5 * dt; if (vy[i] < -15) vy[i] = -15; }
        vx[i] *= 1 - .35 * dt; vz[i] *= 1 - .8 * dt; px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt;
      }
      for (i = 0; i < usadas.length; i++) cab[usadas[i]] = -1; usadas.length = 0;
      for (i = 0; i < n; i++) if (act[i]) { var a = lim(Math.floor(px[i] / CE) + 32, 1, NX - 2), b = lim(Math.floor(py[i] / CE) + 1, 1, NY - 2), c = lim(Math.floor(pz[i] / CE) + 32, 1, NZ - 2), k = a + NX * (b + NY * c); if (cab[k] === -1) usadas.push(k); sig[i] = cab[k]; cab[k] = i; }
      var D2 = 4 * RB * RB;
      for (i = 0; i < n; i++) if (act[i]) {
        a = lim(Math.floor(px[i] / CE) + 32, 1, NX - 2); b = lim(Math.floor(py[i] / CE) + 1, 1, NY - 2); c = lim(Math.floor(pz[i] / CE) + 32, 1, NZ - 2);
        for (var da = -1; da <= 1; da++) for (var db = -1; db <= 1; db++) for (var dc = -1; dc <= 1; dc++) for (j = cab[a + da + NX * (b + db + NY * (c + dc))]; j !== -1; j = sig[j]) if (j > i) {
          var dx = px[j] - px[i], dy = py[j] - py[i], dz = pz[j] - pz[i], q = dx * dx + dy * dy + dz * dz; if (q >= D2 || q < 1e-6) continue;
          var l = Math.sqrt(q), pe = (2 * RB - l) * .42, nx = dx / l, ny = dy / l, nz = dz / l; px[i] -= nx * pe; py[i] -= ny * pe; pz[i] -= nz * pe; px[j] += nx * pe; py[j] += ny * pe; pz[j] += nz * pe;
          var r = (vx[j] - vx[i]) * nx + (vy[j] - vy[i]) * ny + (vz[j] - vz[i]) * nz; if (r < 0) { var im = -r * (r < -2.5 ? .62 : .5); vx[i] -= im * nx; vy[i] -= im * ny; vz[i] -= im * nz; vx[j] += im * nx; vy[j] += im * ny; vz[j] += im * nz; }
        }
      }
      for (i = 0; i < n; i++) if (act[i]) {
        if (!vaso_) {
          if (pz[i] > FZ - RB) { pz[i] = FZ - RB; if (vz[i] > 0) vz[i] *= -.3; } if (pz[i] < -FZ + RB) { pz[i] = -FZ + RB; if (vz[i] < 0) vz[i] *= -.3; }
          if (py[i] > TOL[1] - 1) {
            if (py[i] > TOL[0]) w = TOL[2]; else w = TOL[3] + (TOL[2] - TOL[3]) * Math.max(0, (py[i] - TOL[1]) / (TOL[0] - TOL[1]));
            var su = py[i] <= TOL[0], ex = Math.abs(px[i]) + (su ? RB * 1.6 : RB) - w; if (ex > 0) { var s = px[i] < 0 ? -1 : 1, sx = su ? -s * .662 : -s, sy = su ? .749 : 0; px[i] += sx * ex * (su ? .62 : 1); py[i] += sy * ex * .62; var vn = vx[i] * sx + vy[i] * sy; if (vn < 0) { vx[i] -= 1.15 * vn * sx; vy[i] -= 1.15 * vn * sy; } }
            if (!ABRE && py[i] < TOL[1] + RB) { py[i] = TOL[1] + RB; if (vy[i] < 0) vy[i] *= -.1; }
          } else if (py[i] > HD) {
            for (j = 0; j < CLA.length; j++) { var ex2 = px[i] - CLA[j][0], ey = py[i] - CLA[j][1], e2 = ex2 * ex2 + ey * ey; if (e2 < .94 && e2 > 1e-5) { var el = Math.sqrt(e2), p2 = .97 - el; ex2 /= el; ey /= el; px[i] += ex2 * p2; py[i] += ey * p2; vn = vx[i] * ex2 + vy[i] * ey; if (vn < 0) { vx[i] -= 1.42 * vn * ex2; vy[i] -= 1.42 * vn * ey; if (vn < -5) S.toque(60 + [0, 2, 4, 7, 9, 12, 14, 16, 19][Math.round(px[i] / 4 + 4)] || 60, .045); } } }
            var lm = NC * AN / 2 - RB; if (px[i] > lm) { px[i] = lm; vx[i] *= -.3; } if (px[i] < -lm) { px[i] = -lm; vx[i] *= -.3; }
          } else {
            var a1 = CX[des[i]] - AN / 2 + .2 + RB, a2 = CX[des[i]] + AN / 2 - .2 - RB; if (px[i] < a1) { px[i] += Math.min(a1 - px[i], .25); if (vx[i] < 0) vx[i] *= -.25; } if (px[i] > a2) { px[i] -= Math.min(px[i] - a2, .25); if (vx[i] > 0) vx[i] *= -.25; }
            if (act[i] === 1) { act[i] = 2; cuenta[des[i]]++; ES[des[i]].el.firstChild.textContent = mil(cuenta[des[i]]); if (cuenta[0] + cuenta[1] + cuenta[2] + cuenta[3] === n) api.aviso("esferas-fin"); }
          }
        } else {
          var h = LA / 2, ax = Math.abs(px[i]), az = Math.abs(pz[i]);
          if (py[i] < HV + RB) {
            if (ax < h && az < h) { if (py[i] < HV) { if (ax > h - RB) { px[i] = Math.sign(px[i]) * (h - RB); vx[i] *= -.25; } if (az > h - RB) { pz[i] = Math.sign(pz[i]) * (h - RB); vz[i] *= -.25; } } }
            else if (ax < h + RB && az < h + RB && py[i] < HV) { if (ax >= h && ax - h >= az - h) { px[i] = Math.sign(px[i]) * (h + RB); vx[i] *= -.3; } else { pz[i] = Math.sign(pz[i]) * (h + RB); vz[i] *= -.3; } }
            else if (py[i] < HV + RB && (Math.abs(ax - h) < PV || Math.abs(az - h) < PV) && ax < h + .4 && az < h + .4) { py[i] = HV + RB; if (vy[i] < 0) vy[i] *= -.3; vx[i] += Math.sign(px[i]) * .4; }
          }
          var ra = Math.hypot(px[i], pz[i]); if (ra > 31 && py[i] < 2) { px[i] *= 31 / ra; pz[i] *= 31 / ra; vx[i] *= .3; vz[i] *= .3; }
        }
        var pi = .3 + RB; if (py[i] < pi) { py[i] = pi; if (vy[i] < -4 && vaso_) S.toque(48 + (i % 5) * 2, .04); if (vy[i] < 0) vy[i] *= -.28; vx[i] *= 1 - 5 * dt; vz[i] *= 1 - 5 * dt; }
      }
    }
    cab.fill(-1);
    var yo = {
      g: g, cam: { r: 94, yaw: .22, pitch: .2, y: 22.500 }, camVaso: { r: 36, yaw: .42, pitch: .34, y: 5 }, radio: 40, vacio: true, NC: NC,
      embudo: function () { embudo(); yo.vacio = false; }, vaso: function (o, m) { vaso(o, m); yo.vacio = false; }, suelta: function () { if (MODO !== "embudo") embudo(); ABRE = true; }, abierto: function () { return ABRE; }, modo: function () { return MODO; },
      dentro: function () { var c = 0; for (var i = 0; i < n; i++) if (Math.abs(px[i]) < LA / 2 && Math.abs(pz[i]) < LA / 2 && py[i] < HV + .6) c++; return c; }, estado: function () { return { n: n, cuenta: cuenta.slice(), py: py, px: px }; }, cuantas: function () { return CUANTAS; },
      entra: function () { if (yo.vacio) { yo.vacio = false; embudo(); for (var i = 0; i < n; i++) py[i] -= 2; } }, sale: function () {},
      salta: function (s) { for (var k = 0; k < s * 180; k++) { if (MODO === "vaso" && n < CUANTAS) { SAL += 1 / 180; if (SAL > .035) { SAL = 0; nace(); } } paso(1 / 180); } pinta(); },
      tic: function (dt) {
        if (MODO === "vaso" && n < CUANTAS) { SAL += dt; while (SAL > .035 && n < CUANTAS) { SAL -= .035; nace(); } }
        PAS += Math.min(dt, .034); var k = 0; while (PAS > 1 / 180 && k < 7) { paso(1 / 180); PAS -= 1 / 180; k++; } if (PAS > .02) PAS = 0; pinta();
      },
      toca: function () { return null; }
    };
    function nace() { px[n] = (azar(n) - .5) * 2.4; pz[n] = (azar(n + 77) - .5) * 2.4; py[n] = HV + 13; vx[n] = vz[n] = 0; vy[n] = -4; act[n] = 1; n++; EV.el.firstChild.textContent = n + "%"; if (n % 3 === 0) S.toque(55 + n / 6, .05); if (n === CUANTAS) api.aviso("vaso-fin"); }
    function pinta() { for (var i = 0; i < NM; i++) { O.position.set(px[i], py[i], pz[i]); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); M.setMatrixAt(i, O.matrix); } M.instanceMatrix.needsUpdate = true; }
    pinta(); M.setColorAt(0, CT);
    return yo;
  }

  /* ==================== 5 · LA MONTAÑA ==================== */
  var EPL = { "Vencido": "#E0263F", "Próximo a vencer": "#FFB52E", "En plazo": "#1C62DB", "Cerrado": "#1F9A62" };
  function montana(D, api) {
    var g = new R.Group(), H = 34, RM = 31, PL = D.planes; g.add(mesa(42, "#EAF1F6"));
    function rui(x, z) { return Math.sin(x * .42 + 1.3) * Math.cos(z * .37) * .5 + Math.sin(x * .9 + z * .7) * .28 + Math.sin(z * 1.31 - x * .6) * .22; }
    function alt(r, a) { var u = lim((r - 4.2) / (RM - 4.2), 0, 1), b = H * Math.pow(1 - u, 1.35), x = Math.cos(a) * r, z = Math.sin(a) * r; return Math.max(0, b + rui(x, z) * 2.6 * Math.sin(u * Math.PI)); }
    function radio(h, a) { if (h >= H * .999) return 3; for (var r = RM; r > 4.2; r -= .1) if (alt(r, a) >= h) return r; return 4.2; }
    var pos = [], col = [], NA = 88, NR = 34, ca = ["#7CC7A6", "#A6D3B4", "#C7CFDB", "#E8EDF5", "#FFFFFF"].map(function (c) { return new R.Color(c); });
    function v(i, j) { var a = i / NA * 6.28318, r = j / NR * RM; return [Math.cos(a) * r, alt(r, a), Math.sin(a) * r]; }
    function cara(a, b, c) { var y = (a[1] + b[1] + c[1]) / 3 / H; K.copy(ca[y > .86 ? 4 : y > .62 ? 3 : y > .36 ? 2 : y > .12 ? 1 : 0]).multiplyScalar(.95 + azar(a[0] * 7 + b[2] * 3 + c[1]) * .05); [a, b, c].forEach(function (p) { pos.push(p[0], p[1], p[2]); col.push(K.r, K.g, K.b); }); }
    for (var i = 0; i < NA; i++) for (var j = 0; j < NR; j++) { var a = v(i, j), b = v(i, j + 1), c = v(i + 1, j + 1), d = v(i + 1, j); cara(a, c, b); if (j) cara(a, d, c); }
    var geo = new R.BufferGeometry(); geo.setAttribute("position", new R.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new R.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); g.add(malla(geo, lam("#fff", { vertexColors: true })));
    [.25, .5, .75].forEach(function (q) { var p = []; for (var i = 0; i <= 180; i++) { var a = i / 180 * 6.28318, r = radio(q * H, a) + .1; p.push(new R.Vector3(Math.cos(a) * r, q * H + .18, Math.sin(a) * r)); } g.add(new R.Line(new R.BufferGeometry().setFromPoints(p), new R.LineBasicMaterial({ color: "#5E7AA8", transparent: true, opacity: .6 }))); var an = 1.02, rr = radio(q * H, an); api.etiqueta(g, q * 100 + "%", new R.Vector3(Math.cos(an) * (rr + 1), q * H + 1, Math.sin(an) * (rr + 1)), "marca"); });
    /* bandera en la cima */
    g.add(pon(malla(new R.CylinderGeometry(.13, .13, 8, 10), lam("#fff")), 0, H + 4, 0)); var ban = malla(new R.PlaneGeometry(4.4, 2.5, 12, 1), lam("#00A6A5", { side: R.DoubleSide })); pon(ban, 2.25, H + 6.6, 0); g.add(ban); var bp = ban.geometry.attributes.position, bx = bp.array.slice();
    api.etiqueta(g, "Todo cerrado", new R.Vector3(0, H + 10, 0), "arco");
    var pc = PL.filter(function (p) { return p.cer / p.tot >= 1; }).length, k0 = 0, k1 = 0, res = PL.length - pc;
    var ESC = PL.slice().sort(function (a, b) { return a.reg < b.reg ? -1 : a.reg > b.reg ? 1 : a.cer / a.tot - b.cer / b.tot; }).map(function (p) {
      var q = p.tot ? p.cer / p.tot : 0, e = { p: p, q: q };
      if (q >= 1) { e.a = k0 / pc * 6.283; e.r = 2.7; k0++; e.cima = 1; } else { e.a = (k1 / res) * 6.283 + .1; k1++; }
      e.s = .1 + azar(k0 + k1 * 3) * .9; return e;
    });
    var F = inst(FIG, lam("#fff"), ESC.length), M2 = inst(new R.RoundedBoxGeometry(.62, .8, .4, 2, .12), lam("#3A4A68"), ESC.length); ESC.forEach(function (e, i) { F.setColorAt(i, K.set(EPL[e.p.e] || "#8FA0BC")); }); g.add(F); g.add(M2);
    var car = []; for (i = 0; i < 7; i++) { var an = i / 7 * 6.28 + .3, t = malla(new R.ConeGeometry(1.7, 2.1, 4), lam(["#F06A1A", "#1C62DB", "#FFB52E"][i % 3])); t.rotation.y = azar(i) * 3; pon(t, Math.cos(an) * 36.5, 1.05, Math.sin(an) * 36.5); g.add(t); }
    var pin = inst(new R.ConeGeometry(.8, 2.6, 6), lam("#3F9E7C"), 70); for (i = 0; i < 70; i++) { an = azar(i) * 6.28; var rr = 32.5 + azar(i + 99) * 8; O.position.set(Math.cos(an) * rr, 1.3, Math.sin(an) * rr); O.rotation.set(0, 0, 0); O.scale.setScalar(.6 + azar(i + 5) * .7); O.updateMatrix(); pin.setMatrixAt(i, O.matrix); } g.add(pin);
    var T0 = -1, AT = 0, NUBE = []; for (i = 0; i < 6; i++) { var nb = new R.Group(), mn = lam("#fff", { transparent: true, opacity: .92 }); for (j = 0; j < 4; j++) { var es = new R.Mesh(new R.IcosahedronGeometry(1.5 + azar(i * 4 + j) * 1.2, 2), mn); pon(es, j * 1.9 - 3, azar(i + j) * .8, azar(j) * 1.4); nb.add(es); } nb.userData.a = i / 6 * 6.28; g.add(nb); NUBE.push(nb); }
    var yo = {
      g: g, cam: { r: 98, yaw: .9, pitch: .3, y: 19 }, radio: 48, ESC: ESC,
      entra: function () { if (T0 < 0) T0 = AT; }, sale: function () {}, repite: function () { T0 = AT; ESC.forEach(function (e) { e.son = 0; }); },
      tic: function (dt, t) {
        AT = t; var e = T0 < 0 ? 0 : t - T0;
        ESC.forEach(function (x, i) {
          var u = CALMA ? 1 : lim((e - x.s) / (1.2 + x.q * 4.5), 0, 1), h = x.q * u * H, a = x.a + (1 - u) * .5 * x.q, r = x.cima && u >= .93 ? 4.2 - (u - .93) / .07 * (4.2 - x.r) : Math.min(RM + 1.2, radio(h, a) + .25), y = x.cima && r < 4.3 ? H : alt(r, a);
          if (r >= RM) y = 0; if (u >= 1 && !x.son && T0 >= 0) { x.son = 1; if (x.cima) S.toque(72 + (i % 5) * 2, .2); }
          if (!CALMA) y += u < 1 && x.q ? Math.abs(Math.sin(t * 9 + i)) * .22 : x.cima ? Math.max(0, Math.sin(t * 4.5 + i * 1.3)) * .9 : 0;
          O.position.set(Math.cos(a) * r, y, Math.sin(a) * r); O.rotation.set(0, Math.PI / 2 - a, 0); O.scale.setScalar(1.55); O.updateMatrix(); F.setMatrixAt(i, O.matrix);
          O.position.y += 1.15; O.position.x -= Math.cos(a) * .42; O.position.z -= Math.sin(a) * .42; O.scale.setScalar(1); O.updateMatrix(); M2.setMatrixAt(i, O.matrix); x.X = O.position.x; x.Y = y; x.Z = O.position.z;
        });
        F.instanceMatrix.needsUpdate = M2.instanceMatrix.needsUpdate = true; F.boundingSphere = null;
        for (var i = 0; i < bp.count; i++) { var bxx = bx[i * 3] + 2.2; bp.array[i * 3 + 2] = Math.sin(t * 5 - bxx * 1.5) * .28 * bxx / 3; } bp.needsUpdate = true;
        NUBE.forEach(function (n, i) { var a = n.userData.a + t * .02; n.position.set(Math.cos(a) * (30 + i * 2), 22 + i % 3 * 4, Math.sin(a) * (30 + i * 2)); });
      },
      toca: function (rc) { var h = rc.intersectObject(F, false)[0]; if (!h) return null; var p = ESC[h.instanceId].p; return { h: "<b>" + esc(p.n) + " " + esc(String(p.an)) + "</b>" + esc(p.dt || "") + "<br>" + p.cer + " de " + p.tot + " hallazgos cerrados<br>" + esc(p.e) + (p.e === "Vencido" && p.venc ? " hace " + mil(p.venc) + " días" : ""), f: function () { api.ir("tablero-mejora.html?tab=7"); } }; }
    };
    return yo;
  }

  /* ==================== 6 · LA OBRA ==================== */
  function obra(D, api) {
    var g = new R.Group(), P = D.pry.slice().sort(function (a, b) { return b.av - a.av; }), NF = P[0].f.length, CO = 8, FI = Math.ceil(P.length / CO), SX = 8.6, SZ = 9.4, AP = 2.15, LA = 4.7;
    g.add(pon(malla(new R.RoundedBoxGeometry(CO * SX + 10, 2.4, FI * SZ + 10, 3, 1), lam(COL.hueso)), 0, -1.2, 0));
    var CF = ["#0B2E6F", "#1450B4", "#1C7FD6", "#12A3C4", "#0DB59B", "#3CC97A"], ed = [], lot = [], T0 = -1, AT = 0;
    P.forEach(function (p, i) { p.x = (i % CO - (CO - 1) / 2) * SX; p.z = (Math.floor(i / CO) - (FI - 1) / 2) * SZ; var b = new R.BoxGeometry(LA + 1.8, .14, LA + 1.8); b.translate(p.x, .08, p.z); lot.push(b); for (var f = 0; f < NF; f++) { var e = new R.EdgesGeometry(new R.BoxGeometry(LA, AP, LA)); e.translate(p.x, .15 + f * AP + AP / 2, p.z); ed.push(e); } });
    g.add(malla(R.mergeGeometries(lot), lam("#DCE4F1"), true)); g.add(new R.LineSegments(R.mergeGeometries(ed), new R.LineBasicMaterial({ color: "#C9D8F5", transparent: true, opacity: .55 })));
    var geo = new R.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0); var M = inst(geo, vidrio(lam("#fff")), P.length * NF); P.forEach(function (p, i) { for (var f = 0; f < NF; f++) M.setColorAt(i * NF + f, K.set(CF[f % 6])); }); g.add(M);
    var op = P.filter(function (p) { return p.op; }), F = inst(FIG, lam("#fff"), Math.max(1, op.length)); op.forEach(function (p, i) { F.setColorAt(i, K.set("#F06A1A")); }); g.add(F);
    var GR = [[-1.5, -1.5], [1.5, -.5], [-.5, 1.5]].map(function (q, k) { var a = new R.Group(), m = lam("#FFB52E"), h = 21 + k * 2.5, br = new R.Group(); a.add(pon(malla(new R.BoxGeometry(.6, h, .6), m), 0, h / 2, 0)); br.add(pon(malla(new R.BoxGeometry(15, .5, .5), m), 4.5, 0, 0)); br.add(pon(malla(new R.BoxGeometry(1.6, 1.3, 1.1), lam("#34425C")), -2.6, -.5, 0)); var ca = malla(new R.BoxGeometry(.06, 6, .06), lam("#34425C")); pon(ca, 9, -3, 0); br.add(ca); var bl = malla(new R.BoxGeometry(1.4, 1, 1.4), lam("#0DB59B")); pon(bl, 9, -6.4, 0); br.add(bl); pon(br, 0, h, 0); a.add(br); pon(a, q[0] * SX * 2 + SX / 2, 0, q[1] * SZ + SZ / 2); g.add(a); return br; });
    var yo = {
      g: g, cam: { r: 86, yaw: .62, pitch: .56, y: 3 }, radio: 52, col: CF, entra: function () { if (T0 < 0) T0 = AT; }, sale: function () {}, repite: function () { T0 = AT; },
      tic: function (dt, t) {
        AT = t; var e = T0 < 0 ? 0 : t - T0, k = 0;
        P.forEach(function (p, i) { for (var f = 0; f < NF; f++) { var u = CALMA ? 1 : sale((e - .25 - f * .5 - i * .035) / .9); O.position.set(p.x, .15 + f * AP, p.z); O.rotation.set(0, 0, 0); O.scale.set(LA - .12, Math.max(.001, p.f[f] * u * (AP - .08)), LA - .12); if (!p.f[f]) O.scale.setScalar(0); O.updateMatrix(); M.setMatrixAt(i * NF + f, O.matrix); } });
        M.instanceMatrix.needsUpdate = true; M.boundingSphere = null;
        op.forEach(function (p, i) { O.position.set(p.x, .15 + NF * AP + (CALMA ? 0 : Math.abs(Math.sin(t * 3 + i)) * .8), p.z); O.rotation.set(0, t * .6 + i, 0); O.scale.setScalar(e > 3 || CALMA ? 1.5 : .001); O.updateMatrix(); F.setMatrixAt(i, O.matrix); }); F.instanceMatrix.needsUpdate = true;
        if (!CALMA) GR.forEach(function (b, i) { b.rotation.y = Math.sin(t * .22 + i * 2) * 1.5 + i; });
      },
      toca: function (rc) { var h = rc.intersectObject(M, false)[0]; if (!h) return null; var p = P[Math.floor(h.instanceId / NF)]; return { h: "<b>" + esc(p.n) + "</b>" + esc(p.dt || "") + "<br>Avance " + pct(p.av) + "<br>" + p.f.map(function (v, i) { return "F" + (i + 1) + " " + pct(v); }).join(" · ") + (p.op ? "<br>Ya opera" : ""), f: function () { api.ir("tablero-proyectos.html"); } }; }
    };
    return yo;
  }

  /* ==================== 7 · LA MÚSICA DEL AÑO ==================== */
  function musica(D, api) {
    var g = new R.Group(), ms = D.meses.filter(function (m) { return (D.quejaMes || {})[m] && (D.reqMes || {})[m]; }), N = ms.length;
    var PI = [["Visitas", "bajo", "#35C4E8", ms.map(function (m) { return D.capMes[m].vis; })], ["Quejas", "melodía", "#FF5D73", ms.map(function (m) { return D.quejaMes[m]; })], ["Requerimientos", "ritmo", "#FFC24A", ms.map(function (m) { return D.reqMes[m]; })], ["Nivel de servicio", "acorde", "#7BE495", ms.map(function (m) { return D.capMes[m].nivel; })]];
    PI.forEach(function (p) { p.mx = Math.max.apply(null, p[3]); p.mn = Math.min.apply(null, p[3]); });
    var prom = PI[3][3].reduce(function (s, v) { return s + v; }, 0) / N;
    g.add(mesa(34, "#13224A")); var AB = 6.283 * .9, SUB = 4, tot = N * 4 * SUB, geo = new R.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0);
    var M = inst(geo, lam("#fff"), tot), BA = [];
    PI.forEach(function (p, k) { ms.forEach(function (m, j) { for (var s = 0; s < SUB; s++) { var a = -Math.PI / 2 + (j + (s + .5) / SUB) / N * AB, r = 28 - k * 5.6; BA.push({ k: k, j: j, s: s, a: a, r: r, h: .4 + p[3][j] / p.mx * (k === 0 ? 9 : 7.5), b: 0, c: new R.Color(p[2]) }); } }); });
    BA.forEach(function (b, i) { M.setColorAt(i, b.c); }); g.add(M);
    ms.forEach(function (m, j) { var a = -Math.PI / 2 + (j + .5) / N * AB; api.etiqueta(g, T.MESES[m - 1], new R.Vector3(Math.cos(a) * 32.4, .6, Math.sin(a) * 32.4), "noche"); });
    var FI = inst(FIG, new R.MeshLambertMaterial({ color: "#fff", emissive: "#24407C" }), 60); for (var i = 0; i < 60; i++) FI.setColorAt(i, K.set(PI[i % 4][2])); g.add(FI);
    var agu = new R.Mesh(new R.BoxGeometry(28, .1, .22), new R.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: .85 })); agu.geometry.translate(16, .4, 0); g.add(agu);
    var SUE = false, T0 = 0, SG = 0, COM = 2.1, MA = [0, 2, 4, 7, 9, 12, 14, 16, 19];
    function grado(p, j, n) { return p.mx === p.mn ? 0 : Math.round((p[3][j] - p.mn) / (p.mx - p.mn) * (n - 1)); }
    function compas(j, t0) {
      var bas = 38 + [0, 2, 4, 5, 7, 9, 11, 12][grado(PI[0], j, 8)], may = PI[3][3][j] >= prom, ac = may ? [0, 4, 7, 11] : [0, 3, 7, 10], q = COM / 4, i;
      [0, 2].forEach(function (k) { S.bombo(t0 + k * q); S.tono(bas, .2, q * 1.6, "triangle", t0 + k * q); });
      ac.forEach(function (n) { S.tono(bas + 12 + n, .045, COM * .95, "sine", t0); S.tono(bas + 24 + n, .02, COM * .9, "triangle", t0); });
      var gr = grado(PI[1], j, 5); [0, 1, 2, 3].forEach(function (k) { S.marimba(62 + MA[Math.min(8, gr + [0, 2, 1, 3][k])], .16, t0 + k * q + (k % 2 ? q * .5 : 0)); });
      var nh = 2 + Math.round(PI[2][3][j] / PI[2].mx * 14); for (i = 0; i < nh; i++) S.plato(t0 + i * COM / nh, .035);
    }
    var yo = {
      g: g, cam: { r: 78, yaw: .15, pitch: .58, y: 2 }, radio: 40, pistas: PI, meses: ms, prom: prom, noche: true,
      entra: function () {}, sale: function () { yo.para(); }, toca2: function () { SUE = true; T0 = -1; SG = 0; yo.j = -1; }, suena: function () { return SUE; }, para: function () { if (SUE) { SUE = false; yo.j = -1; api.aviso("musica-para"); } },
      tic: function (dt, t) {
        var pos = -1;
        if (SUE) {
          if (T0 < 0) { T0 = t + .15; yo.ta = S.ahora() + .15; } var e = t - T0;
          while (SG < N && SG * COM < e + .35) { if (S.si()) compas(SG, yo.ta + SG * COM); SG++; }
          pos = e / COM; var j = Math.floor(pos); if (j !== yo.j && j >= 0 && j < N) { yo.j = j; api.aviso("musica-mes", j); } if (pos >= N) { yo.para(); S.aplauso(1.6); }
        } else pos = -1;
        agu.visible = SUE; agu.rotation.y = -(-Math.PI / 2 + Math.max(0, pos) / N * AB);
        BA.forEach(function (b, i) { var v = pos >= 0 ? pos - (b.j + b.s / SUB) : -1, on = v >= 0 && v < .5 ? 1 - v * 2 : 0; b.b += (on - b.b) * Math.min(1, dt * 14); var res = CALMA ? 0 : .06 * Math.sin(t * 1.4 + b.a * 3 + b.k); O.position.set(Math.cos(b.a) * b.r, 0, Math.sin(b.a) * b.r); O.rotation.set(0, -b.a, 0); O.scale.set(1.9, b.h * (1 + res + b.b * .28), b.r * AB / N / SUB * .56); O.updateMatrix(); M.setMatrixAt(i, O.matrix); K.copy(b.c).multiplyScalar(SUE ? .45 + (v >= .5 ? .3 : 0) + b.b * 2.4 : .95); M.setColorAt(i, K); });
        M.instanceMatrix.needsUpdate = M.instanceColor.needsUpdate = true;
        for (var i = 0; i < 60; i++) { var a = i / 60 * 6.283 + t * .05, r = 6.6 + (i % 2) * 1.2 - (i % 3) * 1.6; O.position.set(Math.cos(a) * r, SUE && !CALMA ? Math.abs(Math.sin((t - T0) / COM * Math.PI * 4 / 2 + i % 2 * 1.57)) * 1.1 : 0, Math.sin(a) * r); O.rotation.set(0, -a + Math.PI / 2, SUE ? Math.sin(t * 6 + i) * .15 : 0); O.scale.setScalar(1.1); O.updateMatrix(); FI.setMatrixAt(i, O.matrix); } FI.instanceMatrix.needsUpdate = true;
      },
      toca: function (rc) { var h = rc.intersectObject(M, false)[0]; if (!h) return null; var b = BA[h.instanceId], p = PI[b.k]; return { h: "<b>" + p[0] + "</b>" + T.MESES_L[ms[b.j] - 1] + ": " + (b.k === 3 ? pct(p[3][b.j], 1) : mil(p[3][b.j])) }; }
    };
    return yo;
  }

  window.ESCENAS = { pais: pais, ciudad: ciudad, carrera: carrera, esferas: esferas, montana: montana, obra: obra, musica: musica, FIG: FIG, UNOCHE: UNOCHE, COL: COL, MED: MED, EPL: EPL, clase: clase, pct: pct, lim: lim, sale: sale, azar: azar, CALMA: CALMA };
})();
