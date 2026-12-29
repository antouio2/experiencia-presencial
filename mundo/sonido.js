/* ============================================================
   MUNDO · sonido
   Todo se genera en el navegador, sin archivos de audio.
   ============================================================ */
(function () {
  "use strict";
  var AC = null, M = null, REV = null, PAD = null, SI = false, ULT = 0;
  function f(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function ruido(s) { var b = AC.createBuffer(1, AC.sampleRate * s, AC.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  var RUI = null;
  function abrir() {
    if (AC) return; AC = new (window.AudioContext || window.webkitAudioContext)();
    M = AC.createGain(); M.gain.value = 0; var c = AC.createDynamicsCompressor(); M.connect(c); c.connect(AC.destination);
    REV = AC.createConvolver(); var L = AC.sampleRate * 2.4, b = AC.createBuffer(2, L, AC.sampleRate); for (var k = 0; k < 2; k++) { var d = b.getChannelData(k); for (var i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.8); } REV.buffer = b;
    var g = AC.createGain(); g.gain.value = .32; REV.connect(g); g.connect(M); RUI = ruido(2);
  }
  function env(t, a, d, v) { var g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(M); g.connect(REV); return g; }
  function tono(n, v, dur, tipo, cuando) { if (!SI) return; var t = (cuando || AC.currentTime), o = AC.createOscillator(), g = env(t, .006, dur || .5, v || .15); o.type = tipo || "sine"; o.frequency.value = f(n); o.connect(g); o.start(t); o.stop(t + (dur || .5) + .1); }
  function marimba(n, v, t) { tono(n, v, .55, "sine", t); tono(n + 24, v * .22, .12, "sine", t); }
  function soplo(v, dur, fr, cuando, q) { if (!SI) return; var t = cuando || AC.currentTime, s = AC.createBufferSource(), h = AC.createBiquadFilter(), g = env(t, dur * .3, dur * .7, v); s.buffer = RUI; s.loop = true; h.type = "bandpass"; h.frequency.value = fr; h.Q.value = q || .8; s.connect(h); h.connect(g); s.start(t, Math.random()); s.stop(t + dur + .1); }
  /* fondo suave: un acorde que cambia con cada parada */
  var ACORDES = [[50, 57, 62, 66, 69], [48, 55, 60, 64, 71], [53, 60, 65, 69, 72], [55, 59, 62, 67, 74], [50, 57, 60, 65, 69], [48, 55, 60, 64, 67], [45, 52, 60, 64, 67], [], [50, 57, 62, 66, 73]];
  function fondo(i) {
    if (!SI) return; var t = AC.currentTime;
    if (PAD) { PAD.g.gain.cancelScheduledValues(t); PAD.g.gain.setTargetAtTime(0, t, .7); var v = PAD; setTimeout(function () { v.o.forEach(function (x) { x.stop(); }); }, 4000); PAD = null; }
    var A = ACORDES[i]; if (!A || !A.length) return;
    var g = AC.createGain(), h = AC.createBiquadFilter(); h.type = "lowpass"; h.frequency.value = 520; g.gain.value = 0; g.gain.setTargetAtTime(.035, t, 1.6); h.connect(g); g.connect(M); g.connect(REV);
    PAD = { g: g, o: [] }; A.forEach(function (n, k) { [-5, 6].forEach(function (c) { var o = AC.createOscillator(); o.type = "sawtooth"; o.frequency.value = f(n); o.detune.value = c + k; o.connect(h); o.start(); PAD.o.push(o); }); });
  }
  window.SONIDO = {
    si: function () { return SI; }, ahora: function () { return AC ? AC.currentTime : 0; },
    poner: function (v) { if (v) { abrir(); AC.resume(); } SI = v; if (AC) M.gain.setTargetAtTime(v ? .9 : 0, AC.currentTime, .15); if (!v && PAD) { PAD.o.forEach(function (o) { try { o.stop(); } catch (e) {} }); PAD = null; } },
    fondo: fondo, marimba: marimba, tono: tono, soplo: soplo,
    viaje: function () { soplo(.05, 1.4, 420); },
    toque: function (n, v) { if (!SI) return; var t = AC.currentTime; if (t - ULT < .035) return; ULT = t; marimba(n, v); },
    bip: function (alto) { tono(alto ? 81 : 69, .14, alto ? .7 : .2, "triangle"); },
    aplauso: function (s) { if (!SI) return; var t = AC.currentTime, n = Math.round((s || 2.2) * 75); for (var i = 0; i < n; i++) { var x = Math.random(); soplo(.05 * (1 - x * .6) + .01, .045, 900 + Math.random() * 1500, t + x * x * (s || 2.2), 1.4); } },
    bombo: function (t) { if (!SI) return; var o = AC.createOscillator(), g = env(t, .003, .28, .42); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); o.connect(g); o.start(t); o.stop(t + .4); },
    plato: function (t, v) { soplo(v || .03, .05, 7500, t, .6); }
  };
})();
