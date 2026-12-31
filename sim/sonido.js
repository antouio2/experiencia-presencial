/* ============================================================
   SONIDO · la oficina también se oye
   Todo se genera en el navegador, sin archivos de audio:
     · murmullo de la sala: crece con la gente que espera
     · timbre de llamado: suena del lado del puesto que llama
     · acorde de fondo: limpio si se cumple la promesa de espera,
       tenso a medida que la espera la supera
     · voz que canta el turno (solo a velocidad baja)
     · quejas: cuando alguien lleva mucho esperando reclama en voz
       alta, y si la sala entera está mal, abuchea y aplaude
     · detalles: teclado, impresora de turnos, tos, teléfono,
       bebé, pito de carro
   ============================================================ */
window.SONIDO = (function () {
  "use strict";
  var AC = null, M, REV, SI = false, MUR = null, PAD = null, uT = 0, uV = 0, uC = 0, uD = 0, uQ = 0, uA = 0, RU = null, VOZ = [];
  function f(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function abrir() {
    if (AC) return; AC = new (window.AudioContext || window.webkitAudioContext)(); M = AC.createGain(); M.gain.value = 0; var c = AC.createDynamicsCompressor(); M.connect(c); c.connect(AC.destination);
    REV = AC.createConvolver(); var L = AC.sampleRate * 1.5, b = AC.createBuffer(2, L, AC.sampleRate), k, i, d; for (k = 0; k < 2; k++) { d = b.getChannelData(k); for (i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3); } REV.buffer = b; var g = AC.createGain(); g.gain.value = .22; REV.connect(g); g.connect(M);
    /* murmullo: ruido por tres formantes de voz, con sílabas al azar */
    var n = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate); d = n.getChannelData(0); var u = 0; for (i = 0; i < d.length; i++) { u = u * .97 + (Math.random() * 2 - 1) * .03; d[i] = u * 9; }
    MUR = { g: AC.createGain(), v: [] }; MUR.g.gain.value = 0; MUR.g.connect(M); MUR.g.connect(REV);
    [[260, -.6], [420, .5], [680, 0], [1150, -.2], [340, .8]].forEach(function (x, j) { var s = AC.createBufferSource(), h = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createStereoPanner(); s.buffer = n; s.loop = true; s.playbackRate.value = .8 + j * .13; h.type = "bandpass"; h.frequency.value = x[0]; h.Q.value = 3.2; p.pan.value = x[1]; g.gain.value = .2; s.connect(h); h.connect(g); g.connect(p); p.connect(MUR.g); s.start(0, j * .7); MUR.v.push(g); });
    RU = n;
    /* acorde */
    PAD = { g: AC.createGain(), h: AC.createBiquadFilter(), o: [] }; PAD.g.gain.value = 0; PAD.h.type = "lowpass"; PAD.h.frequency.value = 480; PAD.h.connect(PAD.g); PAD.g.connect(M); PAD.g.connect(REV);
    [50, 57, 62, 66, 69].forEach(function (nn, j) { var o = AC.createOscillator(), g = AC.createGain(); o.type = j ? "triangle" : "sine"; o.frequency.value = f(nn); g.gain.value = .2; o.connect(g); g.connect(PAD.h); o.start(); PAD.o.push(o); });
  }
  function tono(n, v, dur, tipo, t, pan) { t = t || AC.currentTime; var o = AC.createOscillator(), g = AC.createGain(), p = AC.createStereoPanner(); o.type = tipo || "sine"; o.frequency.value = f(n); p.pan.value = pan || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(p); p.connect(M); p.connect(REV); o.start(t); o.stop(t + dur + .05); }
  /* golpe de ruido filtrado: base de aplausos, teclas, tos y papel */
  function ruido(fr, q, v, dur, t, pan, tipo, sube) { var s = AC.createBufferSource(), h = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createStereoPanner(); s.buffer = RU; s.playbackRate.value = 6; h.type = tipo || "bandpass"; h.frequency.setValueAtTime(fr, t); if (sube) h.frequency.linearRampToValueAtTime(fr * sube, t + dur); h.Q.value = q; p.pan.value = pan || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.012, dur * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(h); h.connect(g); g.connect(p); p.connect(M); p.connect(REV); s.start(t, Math.random() * 2, dur + .1); }
  /* voz sin palabras: un diente de sierra por dos formantes */
  function vocal(n0, n1, f1, f2, v, dur, t, pan) { var o = AC.createOscillator(), a = AC.createBiquadFilter(), b = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createStereoPanner(); o.type = "sawtooth"; o.frequency.setValueAtTime(f(n0), t); o.frequency.linearRampToValueAtTime(f(n1), t + dur); a.type = b.type = "bandpass"; a.frequency.value = f1; b.frequency.value = f2; a.Q.value = 5; b.Q.value = 6; p.pan.value = pan || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * .18); g.gain.setValueAtTime(v, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(p); p.connect(M); p.connect(REV); o.start(t); o.stop(t + dur + .05); }
  var DET = {
    teclas: function (t, p) { for (var i = 0; i < 5 + Math.random() * 6; i++) ruido(2600 + Math.random() * 1500, 2, .05, .035, t + i * (.09 + Math.random() * .06), p); },
    impresora: function (t) { ruido(1700, 1.2, .07, .5, t, -.5, "bandpass", 1.25); ruido(3800, 1, .08, .07, t + .52, -.5); },
    tos: function (t, p) { [0, .28].forEach(function (d) { ruido(520, 1.1, .32, .2, t + d, p, "bandpass", .7); }); },
    telefono: function (t, p) { for (var i = 0; i < 2; i++) [0, .07, .14, .21].forEach(function (d, j) { tono(j % 2 ? 88 : 84, .025, .07, "square", t + d + i * .75, p); }); },
    bebe: function (t, p) { for (var i = 0; i < 3; i++) vocal(76, 71, 1100, 2900, .13, .55, t + i * .72, p); },
    pito: function (t) { vocal(66, 66, 500, 900, .1, .28, t, .7); }
  };
  function voces() { if (!VOZ.length && window.speechSynthesis) VOZ = speechSynthesis.getVoices().filter(function (v) { return /^es/i.test(v.lang); }); return VOZ; }
  return {
    /* reclamo en voz alta. fuerza de 0 a 1 */
    queja: function (texto, pan, fuerza, mujer) {
      if (!SI) return; var t = AC.currentTime; vocal(mujer ? 64 : 52, mujer ? 60 : 48, 650, 1300, .05 + fuerza * .07, .35, t, pan); if (!window.speechSynthesis || speechSynthesis.speaking || t - uQ < 3.2) return; uQ = t;
      var u = new SpeechSynthesisUtterance(texto), l = voces(); u.lang = "es-CO"; if (l.length) u.voice = l[Math.floor(Math.random() * l.length)]; u.pitch = mujer ? 1.15 + Math.random() * .4 : .65 + Math.random() * .3; u.rate = 1.1 + fuerza * .2; u.volume = .75 + fuerza * .25; speechSynthesis.speak(u);
    },
    /* toda la sala reclama: abucheo y palmas */
    abucheo: function (n) { if (!SI) return; var t = AC.currentTime; if (t - uA < 9) return; uA = t; for (var i = 0; i < Math.min(9, 3 + n / 6); i++) vocal(50 + Math.random() * 10, 46 + Math.random() * 9, 330, 760, .055, 1.5 + Math.random() * .7, t + Math.random() * .4, Math.random() * 1.6 - .8); for (var k = 0; k < 6; k++) for (i = 0; i < 4; i++) ruido(1300 + Math.random() * 600, .9, .16, .05, t + .9 + k * .42 + Math.random() * .05, Math.random() * 1.6 - .8); },
    turnoTomado: function () { if (SI && AC.currentTime - uD > .5) DET.impresora(AC.currentTime); },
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
      if (!SI || !AC) return; var t = AC.currentTime; if (t - uT < .14) return; uT = t;
      if (corre && t - uD > 2.2 + Math.random() * 5) { uD = t; var l = ["teclas", "teclas", "pito", "impresora"]; if (gente > 3) l.push("tos", "telefono", "tos"); if (gente > 14) l.push("bebe", "telefono", "bebe"); DET[l[Math.floor(Math.random() * l.length)]](t + .02, Math.random() * 1.6 - .8); } MUR.g.gain.setTargetAtTime(corre ? Math.min(.5, (.025 + Math.sqrt(gente) * .024) * (1 + Math.max(0, Math.min(1, tension - 1)) * .55)) : .01, t, .6); MUR.v.forEach(function (g) { g.gain.setTargetAtTime(Math.random() < .45 ? .05 : .16 + Math.random() * .3, t, .05); });
      var x = Math.max(0, Math.min(1, (tension - .8) / 2.2)); PAD.g.gain.setTargetAtTime(corre ? .035 + x * .03 : 0, t, 1.2); PAD.h.frequency.setTargetAtTime(420 + x * 700, t, 1); [50, 57, 62, 66, 69].forEach(function (n, i) { PAD.o[i].frequency.setTargetAtTime(f(n - [0, 1, 0, 1, 1][i] * x), t, 1.4); PAD.o[i].detune.setTargetAtTime([0, 14, -9, 18, -22][i] * x, t, 1); });
    }
  };
})();
