/* ============================================================
   SONIDO · la oficina también se oye
   Todo se genera en el navegador, sin archivos de audio:
     · murmullo de la sala: crece con la gente que espera
     · timbre de llamado: suena del lado del puesto que llama
     · acorde de fondo: limpio si se cumple la promesa de espera,
       tenso a medida que la espera la supera
     · voz que canta el turno (solo a velocidad baja)
   ============================================================ */
window.SONIDO = (function () {
  "use strict";
  var AC = null, M, REV, SI = false, MUR = null, PAD = null, uT = 0, uV = 0, uC = 0;
  function f(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function abrir() {
    if (AC) return; AC = new (window.AudioContext || window.webkitAudioContext)(); M = AC.createGain(); M.gain.value = 0; var c = AC.createDynamicsCompressor(); M.connect(c); c.connect(AC.destination);
    REV = AC.createConvolver(); var L = AC.sampleRate * 1.5, b = AC.createBuffer(2, L, AC.sampleRate), k, i, d; for (k = 0; k < 2; k++) { d = b.getChannelData(k); for (i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3); } REV.buffer = b; var g = AC.createGain(); g.gain.value = .22; REV.connect(g); g.connect(M);
    /* murmullo: ruido por tres formantes de voz, con sílabas al azar */
    var n = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate); d = n.getChannelData(0); var u = 0; for (i = 0; i < d.length; i++) { u = u * .97 + (Math.random() * 2 - 1) * .03; d[i] = u * 9; }
    MUR = { g: AC.createGain(), v: [] }; MUR.g.gain.value = 0; MUR.g.connect(M); MUR.g.connect(REV);
    [[260, -.6], [420, .5], [680, 0], [1150, -.2], [340, .8]].forEach(function (x, j) { var s = AC.createBufferSource(), h = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createStereoPanner(); s.buffer = n; s.loop = true; s.playbackRate.value = .8 + j * .13; h.type = "bandpass"; h.frequency.value = x[0]; h.Q.value = 3.2; p.pan.value = x[1]; g.gain.value = .2; s.connect(h); h.connect(g); g.connect(p); p.connect(MUR.g); s.start(0, j * .7); MUR.v.push(g); });
    /* acorde */
    PAD = { g: AC.createGain(), h: AC.createBiquadFilter(), o: [] }; PAD.g.gain.value = 0; PAD.h.type = "lowpass"; PAD.h.frequency.value = 480; PAD.h.connect(PAD.g); PAD.g.connect(M); PAD.g.connect(REV);
    [50, 57, 62, 66, 69].forEach(function (nn, j) { var o = AC.createOscillator(), g = AC.createGain(); o.type = j ? "triangle" : "sine"; o.frequency.value = f(nn); g.gain.value = .2; o.connect(g); g.connect(PAD.h); o.start(); PAD.o.push(o); });
  }
  function tono(n, v, dur, tipo, t, pan) { t = t || AC.currentTime; var o = AC.createOscillator(), g = AC.createGain(), p = AC.createStereoPanner(); o.type = tipo || "sine"; o.frequency.value = f(n); p.pan.value = pan || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(p); p.connect(M); p.connect(REV); o.start(t); o.stop(t + dur + .05); }
  return {
    si: function () { return SI; },
    poner: function (v) { if (v) { abrir(); AC.resume(); } SI = v; if (AC) M.gain.setTargetAtTime(v ? .85 : 0, AC.currentTime, .12); if (!v && window.speechSynthesis) speechSynthesis.cancel(); },
    llama: function (pan, turno, puesto, vel) {
      if (!SI) return; var t = AC.currentTime; if (t - uC < .11) return; uC = t; tono(76, .13, .9, "sine", t, pan); tono(100, .02, .2, "sine", t, pan); tono(72, .12, 1.1, "sine", t + .17, pan);
      if (vel <= 1.2 && window.speechSynthesis && !speechSynthesis.speaking && t - uV > 4) { uV = t; var u = new SpeechSynthesisUtterance("Turno " + turno + ", puesto " + puesto); u.lang = "es-CO"; u.rate = 1.05; u.volume = .7; setTimeout(function () { if (SI) speechSynthesis.speak(u); }, 650); }
    },
    toque: function (n) { if (SI) tono(n || 79, .06, .16, "triangle"); }, falla: function () { if (SI) [0, .22, .44].forEach(function (d) { tono(57, .16, .3, "square", AC.currentTime + d); }); },
    fin: function () { if (SI) [62, 66, 69, 74].forEach(function (n, i) { tono(n, .12, 1.5, "sine", AC.currentTime + i * .13); }); },
    /* gente que espera, espera promedio frente a la promesa (1 = justo en la promesa) y si está corriendo */
    ambiente: function (gente, tension, corre) {
      if (!SI || !AC) return; var t = AC.currentTime; if (t - uT < .14) return; uT = t; MUR.g.gain.setTargetAtTime(corre ? Math.min(.34, .025 + Math.sqrt(gente) * .024) : .01, t, .6); MUR.v.forEach(function (g) { g.gain.setTargetAtTime(Math.random() < .45 ? .05 : .16 + Math.random() * .3, t, .05); });
      var x = Math.max(0, Math.min(1, (tension - .8) / 2.2)); PAD.g.gain.setTargetAtTime(corre ? .035 + x * .03 : 0, t, 1.2); PAD.h.frequency.setTargetAtTime(420 + x * 700, t, 1); [50, 57, 62, 66, 69].forEach(function (n, i) { PAD.o[i].frequency.setTargetAtTime(f(n - [0, 1, 0, 1, 1][i] * x), t, 1.4); PAD.o[i].detune.setTargetAtTime([0, 14, -9, 18, -22][i] * x, t, 1); });
    }
  };
})();
