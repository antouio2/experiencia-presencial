/* ============================================================
   GENTE · las personas de la oficina
   Cada persona son 11 piezas instanciadas, así caben cientos sin
   frenar el equipo. En la oficina cada recorrido tiene hora de
   salida y hora de llegada en el reloj del cálculo (guia): así lo
   que se ve pasa cuando el simulador dice que pasa, a cualquier
   velocidad. Quien tiene atención prioritaria se reconoce al verlo:
   persona mayor con bastón, embarazada, con bebé en brazos o con
   muletas (viste). En la ruta caminan con fuerzas sociales (va).
   ============================================================ */
window.GENTE = (function () {
  "use strict";
  var R = window.TRES, PI = Math.PI;
  var PIEL = ["#F2C9A5", "#E3B08A", "#C98F67", "#A66E48", "#7B4C30"], PELO = ["#1D1713", "#2E211A", "#4B3222", "#6E4A2C", "#8C8A88", "#C9C7C4"],
      ROPA = ["#E8B14A", "#D9694B", "#7E9FD0", "#8BB39A", "#C9849B", "#F1EADC", "#6C7FA8", "#B7553F", "#9BB8C9", "#A98CC0", "#D8C08A", "#5F8F8B"], PANT = ["#2B3A55", "#46506A", "#3A3230", "#6B5B4A", "#1F2A3E", "#7A8296"];
  var P = ["torso", "cab", "pelo", "largo", "brI", "brD", "muI", "muD", "piI", "piD", "panza", "baston", "bebe", "muletas"], PRIO = ["mayor", "embarazo", "bebe", "mayor", "muletas"];
  function geo() {
    var b = function (g, y) { g.translate(0, y || 0, 0); return g; }, G = {};
    var t = new R.CylinderGeometry(.155, .185, .56, 8, 1); t.scale(1.12, 1, .72); var h = new R.SphereGeometry(.175, 8, 4, 0, PI * 2, 0, PI / 2); h.scale(1.1, .55, .72); h.translate(0, .27, 0);
    G.torso = R.mergeGeometries([t, h]); var oj = function (x) { var e = new R.SphereGeometry(.019, 6, 5); e.translate(x, .012, .14); return e; }, tin = function (g, v) { var n = g.attributes.position.count, a = new Float32Array(n * 3).fill(v); g.setAttribute("color", new R.BufferAttribute(a, 3)); return g; };
    G.cab = R.mergeGeometries([tin(new R.SphereGeometry(.15, 10, 7), 1), tin(b(new R.CylinderGeometry(.055, .06, .14, 7), -.17), .92), tin(oj(-.052), .06), tin(oj(.052), .06)]);
    var p = new R.SphereGeometry(.162, 10, 5, 0, PI * 2, 0, PI * .52); p.rotateX(-.42); G.pelo = b(p, .012);
    var l = new R.SphereGeometry(.168, 12, 8, 0, PI * 2, 0, PI * .62); l.rotateX(-1.18); l.scale(1.04, 1.16, .95); l.translate(0, -.015, -.022); G.largo = l;
    var br = new R.CylinderGeometry(.045, .038, .5, 5); br.translate(0, -.24, 0); G.brI = G.brD = br;
    var mu = new R.CylinderGeometry(.078, .062, .43, 6); mu.translate(0, -.205, 0); G.muI = G.muD = mu;
    var pi = new R.CylinderGeometry(.058, .046, .42, 6); pi.translate(0, -.2, 0); var z = new R.BoxGeometry(.095, .07, .23); z.translate(0, -.405, .055); G.piI = G.piD = R.mergeGeometries([pi, z]);
    var une = function (l) { return R.mergeGeometries(l.map(function (q) { q = q.index ? q.toNonIndexed() : q; q.deleteAttribute("uv"); return q; })); }, en = function (q, x, y, z, rx, rz) { if (rx) q.rotateX(rx); if (rz) q.rotateZ(rz); q.translate(x, y, z); return q; }, col = function (q, c) { var k = new R.Color(c), n = q.attributes.position.count, a = new Float32Array(n * 3); for (var i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } q.setAttribute("color", new R.BufferAttribute(a, 3)); return q; };
    var pz = new R.SphereGeometry(.19, 12, 9); pz.scale(.98, 1, 1); G.panza = pz;
    G.baston = une([en(new R.CylinderGeometry(.017, .015, .8, 7), 0, .4, 0), en(new R.CylinderGeometry(.021, .021, .17, 7), 0, .81, -.03, PI / 2)]);
    var mt = []; [-.31, .31].forEach(function (x) { mt.push(en(new R.CylinderGeometry(.017, .017, 1.24, 6), x, .62, 0, 0, x > 0 ? -.05 : .05), en(new R.CylinderGeometry(.03, .03, .17, 7), x * .92, 1.24, 0, PI / 2), en(new R.CylinderGeometry(.019, .019, .13, 6), x, .78, .05, PI / 2)); }); G.muletas = une(mt);
    var ma = new R.SphereGeometry(.105, 10, 7); ma.scale(1.75, .95, .95); var cb = new R.SphereGeometry(.075, 9, 7); G.bebe = une([col(ma, "#ffffff"), col(en(cb, .17, .055, .015), "#e3b08a"), col(en(new R.SphereGeometry(.079, 9, 5, 0, PI * 2, 0, PI * .5), .178, .062, .01, 0, -1.1), "#3b2a20")]); return G;
  }
  function Gente(esc, N) {
    var G = geo(), M = {}, C = new R.Color(), lista = [], libres = [], mat = new R.MeshStandardMaterial({ roughness: .8 }), matC = new R.MeshStandardMaterial({ roughness: .7, vertexColors: true }), PI2 = PI * 2;
    P.forEach(function (k) { var m = new R.InstancedMesh(G[k], k === "cab" || k === "bebe" ? matC : mat, N); m.instanceMatrix.setUsage(R.DynamicDrawUsage); m.setColorAt(0, C.set("#fff")); m.castShadow = k === "torso" || k === "cab" || k === "muI" || k === "muD" || k === "piI" || k === "piD"; m.receiveShadow = false; m.frustumCulled = false; m.count = 0; esc.add(m); M[k] = m; });
    var an = new R.RingGeometry(.2, .29, 24); an.rotateX(-PI / 2); var AN = new R.InstancedMesh(an, new R.MeshBasicMaterial({ transparent: true, opacity: .92, depthWrite: false }), N); AN.instanceMatrix.setUsage(R.DynamicDrawUsage); AN.setColorAt(0, C); AN.frustumCulled = false; AN.count = 0; AN.renderOrder = 2; esc.add(AN);
    var so = new R.CircleGeometry(.3, 14); so.rotateX(-PI / 2); var SO = new R.InstancedMesh(so, new R.MeshBasicMaterial({ color: "#1c2430", transparent: true, opacity: .2, depthWrite: false }), N); SO.instanceMatrix.setUsage(R.DynamicDrawUsage); SO.frustumCulled = false; SO.count = 0; SO.renderOrder = 1; esc.add(SO);
    var CERO = new Float32Array(16); for (var i = N - 1; i >= 0; i--) { libres.push(i); P.forEach(function (k) { M[k].instanceMatrix.array.set(CERO, i * 16); }); AN.instanceMatrix.array.set(CERO, i * 16); SO.instanceMatrix.array.set(CERO, i * 16); }
    /* punta de color sobre la cabeza: atención prioritaria o caso difícil */
    var mk = new R.ConeGeometry(.1, .2, 4); mk.rotateX(PI); var MK = new R.InstancedMesh(mk, new R.MeshBasicMaterial({ toneMapped: false }), N); MK.instanceMatrix.setUsage(R.DynamicDrawUsage); MK.setColorAt(0, C); MK.frustumCulled = false; MK.count = 0; esc.add(MK); for (i = 0; i < N; i++) MK.instanceMatrix.array.set(CERO, i * 16);
    function cuenta() { var u = 0; lista.forEach(function (a) { if (a.i >= u) u = a.i + 1; }); P.forEach(function (k) { M[k].count = u; }); AN.count = SO.count = MK.count = u; }
    function pon(k, a, px, py, pz, rx, e) {        /* matriz = raíz · T(p) · Rx */
      var m = M[k].instanceMatrix.array, o = a.i * 16, c = a.cy, s = a.sy, ca = Math.cos(rx), sa = Math.sin(rx), q = a.k * (e || 1), f = a.k;
      m[o] = q * c; m[o + 1] = 0; m[o + 2] = -q * s; m[o + 3] = 0; m[o + 4] = q * sa * s; m[o + 5] = q * ca; m[o + 6] = q * sa * c; m[o + 7] = 0;
      m[o + 8] = q * ca * s; m[o + 9] = -q * sa; m[o + 10] = q * ca * c; m[o + 11] = 0; m[o + 12] = a.x + f * (px * c + pz * s); m[o + 13] = a.y + f * py; m[o + 14] = a.z + f * (-px * s + pz * c); m[o + 15] = 1;
    }
    function borra(i) { P.forEach(function (k) { M[k].instanceMatrix.array.set(CERO, i * 16); }); AN.instanceMatrix.array.set(CERO, i * 16); SO.instanceMatrix.array.set(CERO, i * 16); MK.instanceMatrix.array.set(CERO, i * 16); }
    /* postura: s = 0 de pie, 1 sentado; v = ritmo del paso; brazos: "tecla", "celular" o nada */
    function dibuja(a, t) {
      a.cy = Math.cos(a.yaw); a.sy = Math.sin(a.yaw); var s = a.s, w = Math.min(1, a.vel / .9) * (1 - s), f = a.fase, sw = Math.sin(f) * .62 * w, cade = .86 - s * .36 + Math.abs(Math.cos(f)) * .025 * w, pr = a.pr, inc = .07 * w + (a.br === "celular" ? .1 : 0) * (1 - w) + (pr === "mayor" ? .17 * (1 - s * .5) : pr === "embarazo" ? -.05 : 0);
      var res = Math.sin(t * 1.7 + a.i) * .006, ty = cade + .29 + res; pon("torso", a, 0, ty, 0, inc);
      var cabY = cade + .73 + res, cabZ = Math.sin(inc) * .4, cabR = a.br === "celular" && w < .3 ? .5 : a.br === "tecla" ? .16 : inc * .5; pon("cab", a, 0, cabY, cabZ, cabR); pon(a.lar ? "largo" : "pelo", a, 0, cabY, cabZ, cabR);
      var bz = a.br === "tecla" ? -1.12 + Math.sin(t * 13 + a.i) * .07 : a.br === "celular" && w < .3 ? -1.0 : a.br === "saluda" ? -2.7 + Math.sin(t * 6) * .25 : a.br === "furia" ? -2.55 + Math.sin(t * 11 + a.i) * .5 : a.br === "toma" ? -1.3 + Math.sin(t * 5) * .06 : s > .5 ? -.62 : 0, by = cade + .5, bi = a.br === "saluda" || a.br === "toma" ? 0 : a.br === "furia" ? -2.55 + Math.sin(t * 11 + a.i + 2) * .5 : bz, sb = sw * .8 * (1 - s);
      if (pr === "bebe") { bz = bi = -1.2; sb = 0; } else if (pr === "muletas") { bz = bi = s > .5 ? -.62 : -.3; sb *= .25; } else if (pr === "mayor" && a.br !== "furia" && a.br !== "saluda" && a.br !== "toma") bz = -.5 + sb * .3;
      pon("brI", a, -.215, by, cabZ * .6, bi - sb); pon("brD", a, .215, by, cabZ * .6, bz + (pr === "mayor" ? 0 : sb));
      var mu = -s * PI / 2, r1 = mu + sw, r2 = mu - sw, k1 = Math.max(0, -Math.cos(f)) * .7 * w, k2 = Math.max(0, Math.cos(f)) * .7 * w;
      pon("muI", a, -.095, cade, 0, r1); pon("muD", a, .095, cade, 0, r2);
      pon("piI", a, -.095, cade - Math.cos(r1) * .41, -Math.sin(r1) * .41, s > .5 ? .04 : r1 + k1); pon("piD", a, .095, cade - Math.cos(r2) * .41, -Math.sin(r2) * .41, s > .5 ? .04 : r2 + k2);
      /* lo que hace reconocible a quien tiene atención prioritaria */
      if (pr === "embarazo") pon("panza", a, 0, cade + .2 + res, .125, 0);
      else if (pr === "bebe") pon("bebe", a, -.02, cade + .33 + res, .27 + cabZ * .5, 0);
      else if (pr === "mayor") pon("baston", a, .235, 0, .3 + sw * .16, sw * .1);
      else if (pr === "muletas") pon("muletas", a, 0, 0, s > .5 ? .5 : .1 + Math.sin(f) * .12 * w, s > .5 ? -.12 : .06 - Math.sin(f) * .1 * w);
    }
    function pinta1(k, i, c) { M[k].setColorAt(i, C.set(c)); M[k].instanceColor.needsUpdate = true; }
    var api = {
      lista: lista, malla: M.torso, anillos: AN, llena: function () { return !libres.length; }, libres: function () { return libres.length; },
      nueva: function (o) {
        if (!libres.length) return null; var i = libres.pop(), r = o.r || Math.random, a = Object.assign({ i: i, x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, s: 0, sm: 0, vel: 0, fase: r() * 6, k: .92 + r() * .16, ruta: [], v0: 1.15 + r() * .4, tr: 0, br: "", activa: true, tono: null, espera: 0 }, o);
        a.lar = o.lar !== undefined ? o.lar : r() < .48; var piel = PIEL[Math.floor(r() * PIEL.length)], pelo = PELO[Math.min(PELO.length - 1, Math.floor(r() * r() * 7.4))], ro = o.ropa || ROPA[Math.floor(r() * ROPA.length)], pa = o.pant || PANT[Math.floor(r() * PANT.length)];
        var pi = function (k, c) { M[k].setColorAt(i, C.set(c)); M[k].instanceColor.needsUpdate = true; }; pi("torso", ro); pi("cab", piel); pi("pelo", pelo); pi("largo", pelo); pi("brI", ro); pi("brD", ro); pi("muI", pa); pi("muD", pa); pi("piI", pa); pi("piD", pa); borra(i);
        a.ropa = ro; lista.push(a); a.sucia = 2; cuenta(); return a;
      },
      /* n decide cuál: persona mayor, embarazada, con bebé o con muletas */
      viste: function (a, n) {
        var q = PRIO[((n * 7919) >>> 3) % PRIO.length], i = a.i; if (a.pr === q) return; borra(i); a.pr = q; a.sucia = 2; pinta1("panza", i, a.ropa); pinta1("baston", i, "#5b3a22"); pinta1("muletas", i, "#aab4c0"); pinta1("bebe", i, n % 2 ? "#fff3c4" : "#cfe6fb");
        if (q === "mayor") { a.lar = n % 3 === 0; ["pelo", "largo"].forEach(function (k) { pinta1(k, i, n % 2 ? "#e6e4e0" : "#cfccc7"); }); } if (q === "embarazo" || q === "bebe") { a.lar = true; if (q === "embarazo") { var v = ["#d9698f", "#4aa3a0", "#8a6bc4", "#e08a4a"][n % 4]; a.ropa = v; ["torso", "brI", "brD", "panza"].forEach(function (k) { pinta1(k, i, v); }); } }
      },
      quita: function (a) { var j = lista.indexOf(a); if (j < 0) return; lista.splice(j, 1); a.activa = false; borra(a.i); libres.push(a.i); libres.sort(function (x, y) { return y - x; }); cuenta(); api.sube(); },
      vacia: function () { while (lista.length) { var a = lista.pop(); a.activa = false; borra(a.i); libres.push(a.i); } libres.sort(function (x, y) { return y - x; }); cuenta(); api.sube(); },
      sube: function () { P.forEach(function (k) { M[k].instanceMatrix.needsUpdate = true; }); AN.instanceMatrix.needsUpdate = SO.instanceMatrix.needsUpdate = MK.instanceMatrix.needsUpdate = true; },
      /* f: cuántas veces más rápido que la vida real camina la gente */
      mueve: function (dt, f, limite) {
        var n = Math.min(6, Math.max(1, Math.ceil(dt * f / .034))), h = Math.min(.045, dt * f / n), q, a, b, i, j;
        var m = lista.filter(function (x) { return x.ruta.length && x.espera <= 0; }), quietos = lista.filter(function (x) { return !x.ruta.length && x.s < .5 && !x.fijo; });
        for (i = 0; i < lista.length; i++) { a = lista[i]; if (a.espera > 0) a.espera -= dt * f; else if (a.espera === undefined) a.espera = 0; }
        for (q = 0; q < n; q++) {
          for (i = 0; i < m.length; i++) {
            a = m[i]; if (!a.ruta.length) continue; var d = a.ruta[0], dx = d[0] - a.x, dz = d[1] - a.z, L = Math.hypot(dx, dz) || 1e-6, ult = a.ruta.length === 1, v0 = a.v0 * (ult ? Math.min(1, .35 + L * .9) : 1);
            var fx = (dx / L * v0 - a.vx) / .32, fz = (dz / L * v0 - a.vz) / .32; a.tr += h;
            if (a.tr < a.tope) {
              for (j = 0; j < m.length + quietos.length; j++) {
                b = j < m.length ? m[j] : quietos[j - m.length]; if (b === a) continue; var ex = a.x - b.x; if (ex > 1.1 || ex < -1.1) continue; var ez = a.z - b.z; if (ez > 1.1 || ez < -1.1) continue;
                var r = Math.hypot(ex, ez) || .01; if (r > 1.1) continue; var fr = 5.2 * Math.exp((.44 - r) / .17), an = (-(ex * a.vx + ez * a.vz) / (r * (Math.hypot(a.vx, a.vz) + .01)) + 1) / 2; fr *= .25 + .75 * an; if (fr > 16) fr = 16;
                fx += ex / r * fr - ez / r * fr * .28; fz += ez / r * fr + ex / r * fr * .28;       /* el giro evita que dos personas de frente se bloqueen */
              }
            }
            a.vx += fx * h; a.vz += fz * h; var V = Math.hypot(a.vx, a.vz), vm = a.v0 * 1.35; if (V > vm) { a.vx *= vm / V; a.vz *= vm / V; V = vm; }
            if (a.tr > a.tope * 1.7) { a.x = d[0]; a.z = d[1]; a.tr = a.tope * .9; L = 0; }      /* nadie se queda atascado: si se demora demasiado, pasa al siguiente punto */
            a.x += a.vx * h; a.z += a.vz * h; if (limite) limite(a); a.fase += V * h * 4.6; a.vel = V;
            if (L < (ult ? .13 : .55) || (ult && a.tr > a.tope && L < .5)) { a.ruta.shift(); if (!a.ruta.length) { a.x = d[0]; a.z = d[1]; a.vx = a.vz = 0; a.vel = 0; a.tr = 0; if (d.length > 2) a.meta = d[2]; if (a.alLlegar) { var g = a.alLlegar; a.alLlegar = null; g(a); } } }
          }
        }
      },
      va: function (a, ruta, alLlegar) { a.ruta = ruta; a.alLlegar = alLlegar || null; a.sm = 0; a.tr = 0; var L = 0, x = a.x, z = a.z; ruta.forEach(function (p) { L += Math.hypot(p[0] - x, p[1] - z); x = p[0]; z = p[1]; }); a.tope = 2.5 + L / a.v0 * 1.6; a.meta = undefined; },
      /* recorrido con horario: sale en t0 y llega en t1 (minutos del reloj). pts: [x, z, hacia dónde mira] */
      guia: function (a, pts, t0, t1, alLlegar) {
        var p = [[a.x, a.z]], c = [0], i, L = 0, q = pts.slice(), f = q[q.length - 1];
        for (i = 0; i < q.length; i++) { var u = p[p.length - 1], b = q[i], n = q[i + 1], d = Math.hypot(b[0] - u[0], b[1] - u[1]); if (n && d > .5) { var e = Math.hypot(n[0] - b[0], n[1] - b[1]), r = Math.min(.5, d * .4, e * .4); p.push([b[0] - (b[0] - u[0]) / d * r, b[1] - (b[1] - u[1]) / d * r]); if (e > .1) p.push([b[0] + (n[0] - b[0]) / e * r, b[1] + (n[1] - b[1]) / e * r]); } else p.push([b[0], b[1]]); }
        for (i = 1; i < p.length; i++) { L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); c.push(L); }
        a.mov = { p: p, c: c, L: L, t0: t0, t1: Math.max(t1, t0 + 1e-6), f: f, cb: alLlegar || null, i: 1 }; a.sm = 0; a.meta = undefined; a.ruta = []; if (a.ox === undefined) a.ox = a.oz = 0;
      },
      largo: function (a, pts) { var L = 0, x = a.x, z = a.z; pts.forEach(function (p) { L += Math.hypot(p[0] - x, p[1] - z); x = p[0]; z = p[1]; }); return L; },
      avanza: function (tv, dt) {
        var mu = lista.filter(function (a) { return a.mov; }), poca = mu.length < 60, i, j, a, m;
        for (i = 0; i < mu.length; i++) {
          a = mu[i]; m = a.mov; var u = (tv - m.t0) / (m.t1 - m.t0); if (u < 0) u = 0; if (u > 1) u = 1; var s = (u - Math.sin(u * PI2) / PI2 * .3) * m.L; while (m.i < m.c.length - 1 && m.c[m.i] < s) m.i++; while (m.i > 1 && m.c[m.i - 1] > s) m.i--;
          var A = m.p[m.i - 1], B = m.p[m.i], T = m.c[m.i] - m.c[m.i - 1], g = T > 0 ? (s - m.c[m.i - 1]) / T : 1, bx = A[0] + (B[0] - A[0]) * g, bz = A[1] + (B[1] - A[1]) * g, X = 0, Z = 0;
          if (poca && u < 1) for (j = 0; j < lista.length; j++) { var b = lista[j]; if (b === a || b.s > .5 || b.fijo) continue; var ex = bx - b.x; if (ex > .55 || ex < -.55) continue; var ez = bz - b.z; if (ez > .55 || ez < -.55) continue; var h = Math.hypot(ex, ez); if (h > .55) continue; if (h < .02) { ex = (a.i % 2 - .5) * .1; h = .05; } X += ex / h * (.55 - h); Z += ez / h * (.55 - h); }
          var fr = 1 - Math.pow(u, 5), k = Math.min(1, dt * 8), me = Math.hypot(X, Z); if (me > .34) { X *= .34 / me; Z *= .34 / me; } a.ox += (X * fr - a.ox) * k; a.oz += (Z * fr - a.oz) * k;
          var nx = bx + a.ox * fr, nz = bz + a.oz * fr, ds = Math.hypot(nx - a.x, nz - a.z); if (T > 1e-4) { a.vx = B[0] - A[0]; a.vz = B[1] - A[1]; } a.x = nx; a.z = nz; a.vel = dt > 0 ? ds / dt : 0; a.fase += Math.min(ds * 4.6, .75);
          if (u >= 1) { a.mov = null; a.x = m.f[0]; a.z = m.f[1]; a.ox = a.oz = 0; a.vel = 0; if (m.f.length > 2) a.meta = m.f[2]; if (m.cb) m.cb(a); }
        }
      },
      materiales: function (M2, som) { mat = M2(({ roughness: .8 })); matC = M2({ roughness: .7, vertexColors: true }); P.forEach(function (k) { M[k].material = k === "cab" || k === "bebe" ? matC : mat; M[k].castShadow = som && (k === "torso" || k === "cab" || k === "muI" || k === "muD" || k === "piI" || k === "piD"); }); SO.visible = !som; api.som = som; },
      /* visto: color del anillo por persona, o null */
      pinta: function (dt, t, color) {
        var ar = AN.instanceMatrix.array, cu = 1 - Math.exp(-dt * 9), hay = false;
        for (var i = 0; i < lista.length; i++) {
          var a = lista[i], an9 = a.mov || a.ruta.length, meta = an9 && (a.mov || a.vel > .08) ? Math.atan2(a.vx, a.vz) : a.meta;
          if (meta !== undefined) { var d = meta - a.yaw; d = ((d + PI) % PI2 + PI2) % PI2 - PI; a.yaw += d * cu; if (Math.abs(d) > .01) a.sucia = 2; }
          var ds = a.sm - a.s; if (Math.abs(ds) > .002) { a.s += ds * Math.min(1, dt * 6); a.sucia = 2; } else a.s = a.sm;
          if (!an9 && a.vel) { a.vel *= .8; if (a.vel < .02) a.vel = 0; a.sucia = 2; }
          if (an9 || a.br === "tecla" || a.br === "saluda" || a.br === "furia" || a.br === "toma") a.sucia = 2;
          if (a.oculta) { if (a.oculta === 1) { P.forEach(function (k) { M[k].instanceMatrix.array.set(CERO, a.i * 16); }); a.oculta = 2; hay = true; } a.sucia = 2; }
          else if (a.sucia > 0 || (i + Math.floor(t * 20)) % 14 === 0) { dibuja(a, t); a.sucia--; hay = true; }
          var c = color ? color(a) : null, o = a.i * 16, sa = SO.instanceMatrix.array; sa[o] = sa[o + 5] = sa[o + 10] = a.oculta ? 0 : 1; sa[o + 15] = 1; sa[o + 12] = a.x; sa[o + 13] = a.y + .012; sa[o + 14] = a.z; var ma = MK.instanceMatrix.array; if (a.marca && !a.oculta) { ma[o] = ma[o + 5] = ma[o + 10] = ma[o + 15] = 1; ma[o + 12] = a.x; ma[o + 13] = (a.s > .5 ? 1.62 : 2.02) * a.k + Math.sin(t * 3 + a.i) * .03; ma[o + 14] = a.z; if (a.mk !== a.marca) { a.mk = a.marca; MK.setColorAt(a.i, C.set(a.marca)); MK.instanceColor.needsUpdate = true; } } else if (ma[o + 15]) ma.set(CERO, o); if (c) { var e = a.marcada ? 1.7 + Math.sin(t * 5) * .15 : a.s > .5 ? 1.05 : 1; ar[o] = e; ar[o + 5] = 1; ar[o + 10] = e; ar[o + 15] = 1; ar[o + 12] = a.x; ar[o + 13] = a.y + .018; ar[o + 14] = a.z; if (a.tono !== c) { a.tono = c; AN.setColorAt(a.i, C.set(c)); AN.instanceColor.needsUpdate = true; } } else if (ar[o + 15]) ar.set(CERO, o);
        }
        if (hay) P.forEach(function (k) { M[k].instanceMatrix.needsUpdate = true; }); AN.instanceMatrix.needsUpdate = SO.instanceMatrix.needsUpdate = MK.instanceMatrix.needsUpdate = true;
      },
      visible: function (v) { SO.visible = v && !api.som; P.forEach(function (k) { M[k].visible = v; }); AN.visible = MK.visible = v; },
      piel: PIEL
    };
    return api;
  }
  return { Gente: Gente };
})();
