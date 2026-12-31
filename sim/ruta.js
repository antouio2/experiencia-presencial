/* ============================================================
   RUTA · el asesor itinerante en 3D
   Los municipios quedan ubicados entre sí como en el mapa. La
   camioneta recorre la vía y la gente se junta en cada plaza
   mientras el asesor no llega.
   ============================================================ */
window.RUTA = (function () {
  "use strict";
  var R = window.TRES, PI = Math.PI;
  function crear(E) {
    var gr = null, M = [], VIA = [], CAR = null, G = E.G, ASE = null, PER = {}, N = 0;
    function ubica(l) {
      var con = l.every(function (m) { return m.lat != null && m.lon != null; }), n = l.length, p = l.map(function (m, i) { return con ? [m.lon, -m.lat] : [Math.cos(i / n * PI * 2), Math.sin(i / n * PI * 2)]; });
      var x = p.map(function (q) { return q[0]; }), z = p.map(function (q) { return q[1]; }), ax = Math.min.apply(0, x), bx = Math.max.apply(0, x), az = Math.min.apply(0, z), bz = Math.max.apply(0, z), k = Math.min(52 / Math.max(.001, bx - ax), 34 / Math.max(.001, bz - az));
      p = p.map(function (q) { return n === 1 ? [0, 0] : [(q[0] - (ax + bx) / 2) * k, (q[1] - (az + bz) / 2) * k]; });
      for (var it = 0; it < 240; it++) for (var i = 0; i < n; i++) for (var j = 0; j < i; j++) { var dx = p[i][0] - p[j][0], dz = p[i][1] - p[j][1], d = Math.hypot(dx, dz) || .01; if (d < 15.5) { var e = (15.5 - d) / 2 / d * .5; p[i][0] += dx * e; p[i][1] += dz * e; p[j][0] -= dx * e; p[j][1] -= dz * e; } }
      return p;
    }
    function curva(a, b, r) { var mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, f = (r() < .5 ? -1 : 1) * L * (.12 + r() * .12), c = [mx - dz / L * f, mz + dx / L * f], o = [], n = Math.max(12, Math.round(L * 1.4)); for (var i = 0; i <= n; i++) { var t = i / n, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } return o; }
    function construir(munis) {
      if (gr) E.esc.remove(gr); G.vacia(); PER = {}; gr = new R.Group(); E.esc.add(gr); var r = window.MotorSim.rng(17 + munis.length * 7), t = E.Taller(), P = ubica(munis); N = munis.length;
      M = munis.map(function (m, i) { return { m: m, x: P[i][0], z: P[i][1] }; }); VIA = []; for (var i = 0; i < N; i++) VIA.push(N > 1 ? curva(P[i], P[(i + 1) % N], r) : [[0, 0], [9, 4], [0, 0]]);
      var ex = 15, ez = 11; M.forEach(function (m) { ex = Math.max(ex, Math.abs(m.x) + 9); ez = Math.max(ez, Math.abs(m.z) + 8); }); window.RUTA_MARCO = { w: ex * 2 - 3, d: ez * 2 - 2 };
      var su = new R.Mesh(new R.PlaneGeometry(700, 700), E.Mat({ color: "#a9c193", roughness: 1 })); su.rotation.x = -PI / 2; su.position.y = -.02; su.receiveShadow = true; gr.add(su);
      VIA.forEach(function (v) { for (var j = 0; j < v.length - 1; j++) { var a = v[j], b = v[j + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = -Math.atan2(b[1] - a[1], b[0] - a[0]); t.caja(L + .5, .05, 2.6, (a[0] + b[0]) / 2, .02, (a[1] + b[1]) / 2, "#8b8577", an); if (j % 2) t.caja(L * .7, .052, .12, (a[0] + b[0]) / 2, .025, (a[1] + b[1]) / 2, "#e8e2cf", an); } });
      var libre = function (x, z, d) { return !VIA.some(function (v) { return v.some(function (p) { return Math.hypot(p[0] - x, p[1] - z) < d; }); }) && !M.some(function (m) { return Math.hypot(m.x - x, m.z - z) < d + 5.5; }); };
      var TE = ["#b5573a", "#c46a45", "#a94e35"], PA = ["#f4efe4", "#efe3cd", "#f1e6da", "#dfe8ea"];
      M.forEach(function (m) {
        t.cil(4.6, 4.6, .06, m.x, .03, m.z, "#cfc6b3", 28); var k = 6 + Math.min(6, Math.round(Math.sqrt(m.m.afi || 0) / 18)), j, a, d, x, z, w, h;
        for (j = 0; j < k * 3 && k > 0; j++) { a = r() * PI * 2; d = 6.1 + r() * 2.6; x = m.x + Math.cos(a) * d; z = m.z + Math.sin(a) * d; if (VIA.some(function (v) { return v.some(function (p) { return Math.hypot(p[0] - x, p[1] - z) < 2.7; }); })) continue; if (m.c && m.c.some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < 2.5; })) continue; (m.c || (m.c = [])).push([x, z]); w = 1.7 + r() * .6; h = 1.3 + r() * .7; t.caja(w, h, w, x, h / 2, z, PA[Math.floor(r() * 4)], a); t.cil(0, w * .86, .8, x, h + .4, z, TE[Math.floor(r() * 3)], 4, 0, 0); k -= .5; }
        t.caja(1.4, 3, 1.4, m.x - 1.2, 1.5, m.z - 5.3, "#f6f1e7"); t.cil(0, 1.05, 1.5, m.x - 1.2, 3.7, m.z - 5.3, TE[0], 4); t.caja(2, 1.9, 2.6, m.x + .5, .95, m.z - 5.5, "#f6f1e7");
        m.g = new R.Group(); var q = E.Taller(); [-1.5, 1.5].forEach(function (u) { [-1, 1].forEach(function (v) { q.cil(.04, .04, 2.1, u, 1.05, v, "#e8ecef", 6); }); }); q.cil(.25, 2.35, .9, 0, 2.5, 0, "#00A6A5", 4, 0, 0); q.suave(1.9, .07, .7, 0, .76, -.1, "#d9b98f", 0, .03); q.caja(1.8, .7, .05, 0, .38, .2, "#0B2E6F"); m.g.add(q.malla(E.mv)); m.g.position.set(m.x, 0, m.z - 1.6); m.g.visible = false; gr.add(m.g); m.l = [];
      });
      for (i = 0; i < 170; i++) { var x = (r() - .5) * 150, z = (r() - .5) * 110; if (!libre(x, z, 3)) continue; var k = .7 + r() * .7; t.cil(.1 * k, .14 * k, 1.1 * k, x, .5 * k, z, "#7a5b43", 6); t.bola(.85 * k, x, 1.75 * k, z, ["#6b9a5d", "#5b8a55", "#7dab66"][i % 3], 1.2); }
      for (i = 0; i < 46; i++) { var a = r() * PI * 2, d = 1.06 + r() * .9; x = Math.cos(a) * ex * d * 1.15; z = Math.sin(a) * ez * d * 1.15; if (!libre(x, z, 9) || z > ez * .8) continue; k = 5 + r() * 9; t.bola(k, x, -k * .42, z, ["#8fae7a", "#7f9f6e", "#9db98a"][i % 3], .85); }
      gr.add(t.malla(E.mvb));
      var q = E.Taller(); q.suave(3.3, .8, 1.6, 0, .85, 0, "#ffffff", 0, .16); q.suave(1.9, .75, 1.45, -.3, 1.5, 0, "#22344f", 0, .16); q.caja(3.32, .16, 1.62, 0, .82, 0, "#00A6A5"); [-1.05, 1.05].forEach(function (u) { [-.75, .75].forEach(function (v) { q.cil(.36, .36, .24, u, .36, v, "#1c2027", 14, PI / 2); }); }); CAR = q.malla(E.mv); CAR.luz = new R.Mesh(new R.SphereGeometry(.34, 10, 8), new R.MeshBasicMaterial({ color: "#ff9d2e", toneMapped: false })); CAR.luz.position.set(.2, 2.05, 0); CAR.luz.visible = false; CAR.add(CAR.luz); gr.add(CAR); ASE = [];
      E.vista("ruta", true);
    }
    function sync(est, P, dt, vel, corre) {
      if (!gr) return; var eq = est.eq, v = VIA[N > 1 ? eq.desde % N : 0], i, k;
      if (eq.estado === "viaja" && v) { var u = Math.max(0, Math.min(1, 1 - eq.resta / Math.max(1, eq.total))), q = u * (v.length - 1), j = Math.min(v.length - 2, Math.floor(q)), f = q - j, a = v[j], b = v[j + 1]; CAR.position.set(a[0] + (b[0] - a[0]) * f, 0, a[1] + (b[1] - a[1]) * f); CAR.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); }
      else if (M[eq.i]) { CAR.position.set(M[eq.i].x + 3.1, 0, M[eq.i].z - 1.2); CAR.rotation.y = PI / 2; }
      CAR.luz.visible = (est.varado || est.incap > 0) && Math.floor(performance.now() / 420) % 2 === 0;
      M.forEach(function (m, n) {
        m.g.visible = eq.estado === "atiende" && eq.i === n && !eq.duerme && !(est.incap > 0); var c = est.colas[n], tope = Math.min(c.length, 60), vistos = {};
        for (k = 0; k < tope; k++) { var p = c[k], a = PER[p.id], an = k * 2.399, d = .55 + Math.sqrt(k) * .5, tx = m.x + Math.cos(an) * d * .95, tz = m.z + 1.9 + Math.sin(an) * d * .62; vistos[p.id] = 1;
          if (!a) { if (G.libres() < 12) break; var w = corre ? an * 3 : an; a = PER[p.id] = G.nueva({ x: corre ? m.x + Math.cos(w) * 7 : tx, z: corre ? m.z + Math.sin(w) * 7 : tz, p: p, rol: "afiliado", yaw: PI }); if (!a) break; a.mm = n; a.meta = PI; if (corre) G.va(a, [[tx, tz, PI]]); }
          else if (!a.ruta.length && Math.hypot(a.x - tx, a.z - tz) > .7 && a.k0 !== k) { a.k0 = k; G.va(a, [[tx, tz, PI]]); } }
        m.vis = vistos; m.n = c.length;
      });
      var at = {}; est.srv.forEach(function (q) { if (q.p) at[q.p.id] = 1; });
      Object.keys(PER).forEach(function (id) { var a = PER[id], m = M[a.mm]; if (!m || m.vis[id]) return; if (at[id]) { if (!a.at) { a.at = 1; G.va(a, [[m.x + (id % 2 ? .5 : -.5), m.z - .8, PI]]); } return; } delete PER[id]; var w = Math.random() * 6; a.p = null; G.va(a, [[m.x + Math.cos(w) * 7, m.z + Math.abs(Math.sin(w)) * 7]], function () { a.fin = true; }); });
      var hay = eq.estado === "atiende" && !eq.duerme && !(est.incap > 0) ? P.c : 0, m = M[eq.i]; while (ASE.length > hay) G.quita(ASE.pop()); while (ASE.length < hay) { var s = G.nueva({ x: 0, z: 0, ropa: "#f3f6fa", pant: "#0B2E6F", fijo: true, rol: "asesor", br: "tecla", r: window.MotorSim.rng(ASE.length * 9 + 4) }); if (!s) break; ASE.push(s); }
      ASE.forEach(function (s, n) { s.x = m.x + (n - (hay - 1) / 2) * .62; s.z = m.z - 2.5; s.meta = 0; s.sucia = 2; s.br = est.sinRed > 0 ? "celular" : "tecla"; });
      for (i = G.lista.length - 1; i >= 0; i--) if (G.lista[i].fin) G.quita(G.lista[i]);
      G.mueve(dt, Math.min(7, 1 + vel * .06)); G.pinta(dt, performance.now() / 1000, function (a) { if (a.marcada) return "#ffffff"; return a.rol === "afiliado" && a.p && !a.at ? (est.t - a.p.a > 4320 ? "#E0344F" : est.t - a.p.a > 1440 ? "#F0A021" : "#1FAE7A") : null; });
    }
    var V = new R.Vector3(), PM = null;
    /* de la ruta a la pantalla: en 3D, o en el plano cuando el equipo no puede con el 3D */
    function pro(x, y, z) { if (!E.enNivel() && PM) return { x: PM.x + x * PM.k, y: PM.y + z * PM.k, ve: true }; return E.proy(x, y, z); }
    function plano(o) {
      var g = o.g, f = window.RUTA_MARCO, m = o.m, lw = Math.max(200, o.w - m.l - m.r), lh = Math.max(160, o.h - m.t - m.b - 60); if (!gr || !f) return; PM = { k: Math.min(lw / f.w, lh / f.d), x: m.l + lw / 2, y: m.t + 60 + lh / 2 }; g.fillStyle = "#dfe8d4"; g.fillRect(0, 0, o.w, o.h);
      g.lineJoin = g.lineCap = "round"; VIA.forEach(function (v) { g.beginPath(); v.forEach(function (p, i) { var q = pro(p[0], 0, p[1]); g[i ? "lineTo" : "moveTo"](q.x, q.y); }); g.lineWidth = 2.4 * PM.k; g.strokeStyle = "#9a9486"; g.stroke(); });
      M.forEach(function (a) { var q = pro(a.x, 0, a.z); g.fillStyle = "#cfc6b3"; g.beginPath(); g.arc(q.x, q.y, 4.6 * PM.k, 0, 7); g.fill(); if (a.g.visible) { g.fillStyle = "#00A6A5"; g.beginPath(); g.arc(q.x, q.y - 2.2 * PM.k, 1.5 * PM.k, 0, 7); g.fill(); } });
      G.lista.forEach(function (a) { var q = pro(a.x, 0, a.z); g.fillStyle = a.rol === "asesor" ? "#fff" : a.tono && a.p ? a.tono : a.ropa; g.strokeStyle = "#0D2147"; g.lineWidth = 1; g.beginPath(); g.arc(q.x, q.y, Math.max(3, .32 * PM.k), 0, 7); g.fill(); g.stroke(); });
      var c = pro(CAR.position.x, 0, CAR.position.z); g.save(); g.translate(c.x, c.y); g.rotate(-CAR.rotation.y); g.fillStyle = "#fff"; g.strokeStyle = "#0B2E6F"; g.lineWidth = 2.5; g.beginPath(); g.roundRect(-1.9 * PM.k, -.95 * PM.k, 3.8 * PM.k, 1.9 * PM.k, .4 * PM.k); g.fill(); g.stroke(); g.restore();
    }
    return { construir: construir, sync: sync, plano: plano, carro: function () { var q = CAR ? pro(CAR.position.x, 3.2, CAR.position.z) : null; return q; }, mostrar: function (v) { if (gr) gr.visible = v; }, limpia: function () { G.vacia(); PER = {}; ASE = []; },
      municipio: function (e) { /* el municipio que está bajo el cursor */ var b = E.ren.domElement.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, r = -1, md = 90; M.forEach(function (m, i) { var q = pro(m.x, .5, m.z), d = Math.hypot(q.x - x, q.y - y); if (d < md) { md = d; r = i; } }); return r; },
      letreros: function () { return M.map(function (m) { var q = pro(m.x, 5.4, m.z - 3); return { m: m.m, n: m.n || 0, x: q.x / innerWidth, y: q.y / innerHeight - (E.enNivel() ? 0 : .05), ve: q.ve }; }); } };
  }
  return { crear: crear };
})();
