/* ============================================================
   GENTE · personas en 3D
   Cada persona son 11 piezas instanciadas, así caben cientos sin
   frenar el equipo. Caminan con el modelo de fuerzas sociales
   (Helbing): cada quien acelera hacia su destino y se aparta de
   los demás como un cuerpo con masa.
   ============================================================ */
window.GENTE = (function () {
  "use strict";
  var R = window.TRES, PI = Math.PI;
  var PIEL = ["#F2C9A5", "#E3B08A", "#C98F67", "#A66E48", "#7B4C30"], PELO = ["#1D1713", "#2E211A", "#4B3222", "#6E4A2C", "#8C8A88", "#C9C7C4"],
      ROPA = ["#E8B14A", "#D9694B", "#7E9FD0", "#8BB39A", "#C9849B", "#F1EADC", "#6C7FA8", "#B7553F", "#9BB8C9", "#A98CC0", "#D8C08A", "#5F8F8B"], PANT = ["#2B3A55", "#46506A", "#3A3230", "#6B5B4A", "#1F2A3E", "#7A8296"];
  var P = ["torso", "cab", "pelo", "largo", "brI", "brD", "muI", "muD", "piI", "piD"];
  function geo() {
    var b = function (g, y) { g.translate(0, y || 0, 0); return g; }, G = {};
    var t = new R.CylinderGeometry(.155, .185, .56, 10, 1); t.scale(1.12, 1, .72); var h = new R.SphereGeometry(.175, 10, 6, 0, PI * 2, 0, PI / 2); h.scale(1.1, .55, .72); h.translate(0, .27, 0);
    G.torso = R.mergeGeometries([t, h]); var oj = function (x) { var e = new R.SphereGeometry(.019, 6, 5); e.translate(x, .012, .14); return e; }, tin = function (g, v) { var n = g.attributes.position.count, a = new Float32Array(n * 3).fill(v); g.setAttribute("color", new R.BufferAttribute(a, 3)); return g; };
    G.cab = R.mergeGeometries([tin(new R.SphereGeometry(.15, 12, 9), 1), tin(b(new R.CylinderGeometry(.055, .06, .14, 7), -.17), .92), tin(oj(-.052), .06), tin(oj(.052), .06)]);
    var p = new R.SphereGeometry(.162, 14, 8, 0, PI * 2, 0, PI * .52); p.rotateX(-.42); G.pelo = b(p, .012);
    var l = new R.SphereGeometry(.166, 12, 10, 0, PI * 2, 0, PI * .8); l.scale(1, 1.15, .86); l.rotateX(-.62); l.translate(0, -.02, -.035); G.largo = l;
    var br = new R.CylinderGeometry(.045, .038, .5, 7); br.translate(0, -.24, 0); G.brI = G.brD = br;
    var mu = new R.CylinderGeometry(.078, .062, .43, 7); mu.translate(0, -.205, 0); G.muI = G.muD = mu;
    var pi = new R.CylinderGeometry(.058, .046, .42, 7); pi.translate(0, -.2, 0); var z = new R.BoxGeometry(.095, .07, .23); z.translate(0, -.405, .055); G.piI = G.piD = R.mergeGeometries([pi, z]); return G;
  }
  function Gente(esc, N) {
    var G = geo(), M = {}, C = new R.Color(), lista = [], libres = [], mat = new R.MeshStandardMaterial({ roughness: .8 }), matC = new R.MeshStandardMaterial({ roughness: .7, vertexColors: true }), PI2 = PI * 2;
    P.forEach(function (k) { var m = new R.InstancedMesh(G[k], k === "cab" ? matC : mat, N); m.instanceMatrix.setUsage(R.DynamicDrawUsage); m.setColorAt(0, C.set("#fff")); m.castShadow = k === "torso" || k === "cab" || k === "muI" || k === "muD" || k === "piI" || k === "piD"; m.receiveShadow = false; m.frustumCulled = false; m.count = 0; esc.add(m); M[k] = m; });
    var an = new R.RingGeometry(.2, .29, 24); an.rotateX(-PI / 2); var AN = new R.InstancedMesh(an, new R.MeshBasicMaterial({ transparent: true, opacity: .92, depthWrite: false }), N); AN.instanceMatrix.setUsage(R.DynamicDrawUsage); AN.setColorAt(0, C); AN.frustumCulled = false; AN.count = 0; AN.renderOrder = 2; esc.add(AN);
    var CERO = new Float32Array(16); for (var i = N - 1; i >= 0; i--) { libres.push(i); P.forEach(function (k) { M[k].instanceMatrix.array.set(CERO, i * 16); }); AN.instanceMatrix.array.set(CERO, i * 16); }
    function cuenta() { var u = 0; lista.forEach(function (a) { if (a.i >= u) u = a.i + 1; }); P.forEach(function (k) { M[k].count = u; }); AN.count = u; }
    function pon(k, a, px, py, pz, rx, e) {        /* matriz = raíz · T(p) · Rx */
      var m = M[k].instanceMatrix.array, o = a.i * 16, c = a.cy, s = a.sy, ca = Math.cos(rx), sa = Math.sin(rx), q = a.k * (e || 1), f = a.k;
      m[o] = q * c; m[o + 1] = 0; m[o + 2] = -q * s; m[o + 3] = 0; m[o + 4] = q * sa * s; m[o + 5] = q * ca; m[o + 6] = q * sa * c; m[o + 7] = 0;
      m[o + 8] = q * ca * s; m[o + 9] = -q * sa; m[o + 10] = q * ca * c; m[o + 11] = 0; m[o + 12] = a.x + f * (px * c + pz * s); m[o + 13] = a.y + f * py; m[o + 14] = a.z + f * (-px * s + pz * c); m[o + 15] = 1;
    }
    function borra(i) { P.forEach(function (k) { M[k].instanceMatrix.array.set(CERO, i * 16); }); AN.instanceMatrix.array.set(CERO, i * 16); }
    /* postura: s = 0 de pie, 1 sentado; v = ritmo del paso; brazos: "tecla", "celular" o nada */
    function dibuja(a, t) {
      a.cy = Math.cos(a.yaw); a.sy = Math.sin(a.yaw); var s = a.s, w = Math.min(1, a.vel / .9) * (1 - s), f = a.fase, sw = Math.sin(f) * .62 * w, cade = .86 - s * .36 + Math.abs(Math.cos(f)) * .025 * w, inc = .07 * w + (a.br === "celular" ? .1 : 0) * (1 - w);
      var res = Math.sin(t * 1.7 + a.i) * .006, ty = cade + .29 + res; pon("torso", a, 0, ty, 0, inc);
      var cabY = cade + .73 + res, cabZ = Math.sin(inc) * .4, cabR = a.br === "celular" && w < .3 ? .5 : a.br === "tecla" ? .16 : inc * .5; pon("cab", a, 0, cabY, cabZ, cabR); pon(a.lar ? "largo" : "pelo", a, 0, cabY, cabZ, cabR);
      var bz = a.br === "tecla" ? -1.12 + Math.sin(t * 13 + a.i) * .07 : a.br === "celular" && w < .3 ? -1.0 : a.br === "saluda" ? -2.7 + Math.sin(t * 6) * .25 : s > .5 ? -.62 : 0, by = cade + .5, bi = a.br === "saluda" ? 0 : bz;
      pon("brI", a, -.215, by, cabZ * .6, bi - sw * .8 * (1 - s)); pon("brD", a, .215, by, cabZ * .6, bz + sw * .8 * (1 - s));
      var mu = -s * PI / 2, r1 = mu + sw, r2 = mu - sw, k1 = Math.max(0, -Math.cos(f)) * .7 * w, k2 = Math.max(0, Math.cos(f)) * .7 * w;
      pon("muI", a, -.095, cade, 0, r1); pon("muD", a, .095, cade, 0, r2);
      pon("piI", a, -.095, cade - Math.cos(r1) * .41, -Math.sin(r1) * .41, s > .5 ? .04 : r1 + k1); pon("piD", a, .095, cade - Math.cos(r2) * .41, -Math.sin(r2) * .41, s > .5 ? .04 : r2 + k2);
    }
    var api = {
      lista: lista, malla: M.torso, anillos: AN, llena: function () { return !libres.length; }, libres: function () { return libres.length; },
      nueva: function (o) {
        if (!libres.length) return null; var i = libres.pop(), r = o.r || Math.random, a = Object.assign({ i: i, x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, s: 0, sm: 0, vel: 0, fase: r() * 6, k: .92 + r() * .16, ruta: [], v0: 1.15 + r() * .4, tr: 0, br: "", activa: true, tono: null, espera: 0 }, o);
        a.lar = o.lar !== undefined ? o.lar : r() < .48; var piel = PIEL[Math.floor(r() * PIEL.length)], pelo = PELO[Math.min(PELO.length - 1, Math.floor(r() * r() * 7.4))], ro = o.ropa || ROPA[Math.floor(r() * ROPA.length)], pa = o.pant || PANT[Math.floor(r() * PANT.length)];
        var pi = function (k, c) { M[k].setColorAt(i, C.set(c)); M[k].instanceColor.needsUpdate = true; }; pi("torso", ro); pi("cab", piel); pi("pelo", pelo); pi("largo", pelo); pi("brI", ro); pi("brD", ro); pi("muI", pa); pi("muD", pa); pi("piI", pa); pi("piD", pa); borra(i);
        a.ropa = ro; lista.push(a); a.sucia = 2; cuenta(); return a;
      },
      quita: function (a) { var j = lista.indexOf(a); if (j < 0) return; lista.splice(j, 1); a.activa = false; borra(a.i); libres.push(a.i); libres.sort(function (x, y) { return y - x; }); cuenta(); api.sube(); },
      vacia: function () { while (lista.length) { var a = lista.pop(); a.activa = false; borra(a.i); libres.push(a.i); } libres.sort(function (x, y) { return y - x; }); cuenta(); api.sube(); },
      sube: function () { P.forEach(function (k) { M[k].instanceMatrix.needsUpdate = true; }); AN.instanceMatrix.needsUpdate = true; },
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
      /* visto: color del anillo por persona, o null */
      pinta: function (dt, t, color) {
        var ar = AN.instanceMatrix.array, cu = 1 - Math.exp(-dt * 9), hay = false;
        for (var i = 0; i < lista.length; i++) {
          var a = lista[i], meta = a.ruta.length && a.vel > .08 ? Math.atan2(a.vx, a.vz) : a.meta;
          if (meta !== undefined) { var d = meta - a.yaw; d = ((d + PI) % PI2 + PI2) % PI2 - PI; a.yaw += d * cu; if (Math.abs(d) > .01) a.sucia = 2; }
          var ds = a.sm - a.s; if (Math.abs(ds) > .002) { a.s += ds * Math.min(1, dt * 6); a.sucia = 2; } else a.s = a.sm;
          if (!a.ruta.length && a.vel) { a.vel *= .8; if (a.vel < .02) a.vel = 0; a.sucia = 2; }
          if (a.ruta.length || a.br === "tecla" || a.br === "saluda") a.sucia = 2;
          if (a.oculta) { if (a.oculta === 1) { P.forEach(function (k) { M[k].instanceMatrix.array.set(CERO, a.i * 16); }); a.oculta = 2; hay = true; } a.sucia = 2; }
          else if (a.sucia > 0 || (i + Math.floor(t * 20)) % 14 === 0) { dibuja(a, t); a.sucia--; hay = true; }
          var c = color ? color(a) : null, o = a.i * 16; if (c) { var e = a.marcada ? 1.7 + Math.sin(t * 5) * .15 : a.s > .5 ? 1.05 : 1; ar[o] = e; ar[o + 5] = 1; ar[o + 10] = e; ar[o + 15] = 1; ar[o + 12] = a.x; ar[o + 13] = a.y + .018; ar[o + 14] = a.z; if (a.tono !== c) { a.tono = c; AN.setColorAt(a.i, C.set(c)); AN.instanceColor.needsUpdate = true; } } else if (ar[o + 15]) ar.set(CERO, o);
        }
        if (hay) P.forEach(function (k) { M[k].instanceMatrix.needsUpdate = true; }); AN.instanceMatrix.needsUpdate = true;
      },
      visible: function (v) { P.forEach(function (k) { M[k].visible = v; }); AN.visible = v; },
      piel: PIEL
    };
    return api;
  }
  return { Gente: Gente };
})();
