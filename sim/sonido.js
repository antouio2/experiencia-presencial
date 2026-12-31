/* ============================================================
   SONIDO · la oficina también se oye
   Todo se genera en el navegador, sin archivos de audio. Solo
   suena lo que se ve en pantalla:
     · murmullo de la sala: crece con la gente que espera
     · timbre de llamado: del lado del puesto que llama, y la voz
       que canta el turno a velocidad baja
     · reclamos: cuando a alguien le sale un globo; si la sala
       entera está mal, abuchea
     · sucesos: abrir y cerrar la puerta, el bus que llega, el
       asesor que sale o que entra, el sistema o la luz que se van
   ============================================================ */
window.SONIDO = (function () {
  "use strict";
  var AC = null, M, REV, SI = false, MUR = null, uT = 0, uV = 0, uC = 0, uQ = 0, uI = 0, uA = 0, RU = null, VOZ = [];
  function f(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function abrir() {
    if (AC) return; AC = new (window.AudioContext || window.webkitAudioContext)(); M = AC.createGain(); M.gain.value = 0; var c = AC.createDynamicsCompressor(); M.connect(c); c.connect(AC.destination);
    REV = AC.createConvolver(); var L = AC.sampleRate * 1.5, b = AC.createBuffer(2, L, AC.sampleRate), k, i, d; for (k = 0; k < 2; k++) { d = b.getChannelData(k); for (i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3); } REV.buffer = b; var g = AC.createGain(); g.gain.value = .22; REV.connect(g); g.connect(M);
    /* murmullo: ruido por tres formantes de voz, con sílabas al azar */
    var n = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate); d = n.getChannelData(0); var u = 0; for (i = 0; i < d.length; i++) { u = u * .97 + (Math.random() * 2 - 1) * .03; d[i] = u * 9; }
    MUR = { g: AC.createGain(), v: [] }; MUR.g.gain.value = 0; MUR.g.connect(M); MUR.g.connect(REV);
    [[260, -.6], [420, .5], [680, 0], [1150, -.2], [340, .8]].forEach(function (x, j) { var s = AC.createBufferSource(), h = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createStereoPanner(); s.buffer = n; s.loop = true; s.playbackRate.value = .8 + j * .13; h.type = "bandpass"; h.frequency.value = x[0]; h.Q.value = 3.2; p.pan.value = x[1]; g.gain.value = .2; s.connect(h); h.connect(g); g.connect(p); p.connect(MUR.g); s.start(0, j * .7); MUR.v.push(g); });
    RU = n;
  }
  function tono(n, v, dur, tipo, t, pan) { t = t || AC.currentTime; var o = AC.createOscillator(), g = AC.createGain(), p = AC.createStereoPanner(); o.type = tipo || "sine"; o.frequency.value = f(n); p.pan.value = pan || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(p); p.connect(M); p.connect(REV); o.start(t); o.stop(t + dur + .05); }
  /* golpe de ruido filtrado: base de aplausos, teclas, tos y papel */
  function ruido(fr, q, v, dur, t, pan, tipo, sube) { var s = AC.createBufferSource(), h = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createStereoPanner(); s.buffer = RU; s.playbackRate.value = 6; h.type = tipo || "bandpass"; h.frequency.setValueAtTime(fr, t); if (sube) h.frequency.linearRampToValueAtTime(fr * sube, t + dur); h.Q.value = q; p.pan.value = pan || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.012, dur * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(h); h.connect(g); g.connect(p); p.connect(M); p.connect(REV); s.start(t, Math.random() * 2, dur + .1); }
  /* voz sin palabras: un diente de sierra por dos formantes */
  function vocal(n0, n1, f1, f2, v, dur, t, pan) { var o = AC.createOscillator(), a = AC.createBiquadFilter(), b = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createStereoPanner(); o.type = "sawtooth"; o.frequency.setValueAtTime(f(n0), t); o.frequency.linearRampToValueAtTime(f(n1), t + dur); a.type = b.type = "bandpass"; a.frequency.value = f1; b.frequency.value = f2; a.Q.value = 5; b.Q.value = 6; p.pan.value = pan || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * .18); g.gain.setValueAtTime(v, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(p); p.connect(M); p.connect(REV); o.start(t); o.stop(t + dur + .05); }
  function barrido(a, b, v, dur, t, tipo, pan) { var o = AC.createOscillator(), g = AC.createGain(), h = AC.createBiquadFilter(), p = AC.createStereoPanner(); o.type = tipo || "sawtooth"; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur); h.type = "lowpass"; h.frequency.value = 900; p.pan.value = pan || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * .12); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(h); h.connect(g); g.connect(p); p.connect(M); p.connect(REV); o.start(t); o.stop(t + dur + .05); }
  function notas(l, v, paso, dur, tipo) { var t = AC.currentTime; l.forEach(function (n, i) { tono(n, v, dur, tipo || "sine", t + i * paso); }); }
  /* un sonido por suceso; todos tienen algo que se ve al mismo tiempo */
  var SUC = {
    abre: function (t) { for (var i = 0; i < 9; i++) ruido(900 + i * 120, 1.4, .1, .06, t + i * .055, 0); tono(67, .1, .7, "sine", t + .55); tono(74, .1, 1.1, "sine", t + .72); },
    cierra: function (t) { tono(74, .1, .7, "sine", t); tono(67, .1, 1.1, "sine", t + .2); for (var i = 0; i < 9; i++) ruido(1900 - i * 120, 1.4, .1, .06, t + .5 + i * .055, 0); },
    juntos: function (t) { barrido(92, 46, .2, 1.9, t, "sawtooth", -.5); ruido(2600, .7, .2, .55, t + 1.75, -.2, "highpass", .6); },
    dificil: function (t) { vocal(50, 45, 480, 900, .13, .6, t, -.3); vocal(62, 57, 520, 1000, .1, .7, t + .45, .3); },
    ausente: function (t) { notas([72, 67], .1, .2, .5); ruido(700, 1.2, .16, .12, t + .55, .4); },
    renuncia: function (t) { notas([72, 69, 64], .1, .22, .7); ruido(420, 1, .28, .16, t + .8, .4); },
    apoyo: function (t) { ruido(700, 1.2, .16, .12, t, -.3); notas([67, 72, 76], .1, .16, .6); },
    falla: function (t) { [0, .24, .48].forEach(function (d) { tono(57, .15, .2, "square", t + d); }); barrido(420, 60, .14, .8, t + .75); },
    luz: function (t) { ruido(300, .8, .4, .14, t, 0); barrido(300, 30, .22, 1.5, t + .05); },
    lento: function (t) { for (var i = 0; i < 5; i++) tono(i % 2 ? 76 : 79, .07, .1, "triangle", t + i * (.2 + i * .09)); },
    ido: function (t) { if (t - uI < .8) return; uI = t; ruido(420, 1, .2, .14, t, 0); }
  }; SUC["r-red"] = SUC.falla; SUC["r-inc"] = SUC.ausente; SUC["r-bri"] = SUC.juntos; SUC["r-ase"] = SUC.apoyo;
  SUC["r-dem"] = function (t) { [0, .3].forEach(function (d) { vocal(64, 64, 500, 900, .12, .22, t + d, 0); }); };
  function voces() { if (!VOZ.length && window.speechSynthesis) VOZ = speechSynthesis.getVoices().filter(function (v) { return /^es/i.test(v.lang); }); return VOZ; }
  return {
    /* reclamo en voz alta. fuerza de 0 a 1 */
    queja: function (texto, pan, fuerza, mujer) {
      if (!SI) return; var t = AC.currentTime; vocal(mujer ? 64 : 52, mujer ? 60 : 48, 650, 1300, .05 + fuerza * .07, .35, t, pan); if (!window.speechSynthesis || speechSynthesis.speaking || t - uQ < 3.2) return; uQ = t;
      var u = new SpeechSynthesisUtterance(texto), l = voces(); u.lang = "es-CO"; if (l.length) u.voice = l[Math.floor(Math.random() * l.length)]; u.pitch = mujer ? 1.15 + Math.random() * .4 : .65 + Math.random() * .3; u.rate = 1.1 + fuerza * .2; u.volume = .75 + fuerza * .25; speechSynthesis.speak(u);
    },
    /* toda la sala reclama: abucheo y palmas */
    abucheo: function (n) { var t = performance.now() / 1000; if (t - uA < 9) return false; uA = t; if (!SI) return true; t = AC.currentTime; for (var i = 0; i < Math.min(9, 3 + n / 6); i++) vocal(50 + Math.random() * 10, 46 + Math.random() * 9, 330, 760, .055, 1.5 + Math.random() * .7, t + Math.random() * .4, Math.random() * 1.6 - .8); for (var k = 0; k < 6; k++) for (i = 0; i < 4; i++) ruido(1300 + Math.random() * 600, .9, .16, .05, t + .9 + k * .42 + Math.random() * .05, Math.random() * 1.6 - .8); return true; },
    suceso: function (k) { if (SI && SUC[k]) SUC[k](AC.currentTime + .02); },
    si: function () { return SI; },
    poner: function (v) { if (v) { abrir(); AC.resume(); } SI = v; if (AC) M.gain.setTargetAtTime(v ? .85 : 0, AC.currentTime, .12); if (!v && window.speechSynthesis) speechSynthesis.cancel(); },
    llama: function (pan, turno, puesto, vel, prio) {
      if (!SI) return; var t = AC.currentTime; if (t - uC < .11) return; uC = t; tono(76, .13, .9, "sine", t, pan); tono(100, .02, .2, "sine", t, pan); tono(72, .12, 1.1, "sine", t + .17, pan);
      if (vel <= 1.2 && window.speechSynthesis && !speechSynthesis.speaking && t - uV > 4) { uV = t; var u = new SpeechSynthesisUtterance("Turno " + (prio ? "prioritario " : "") + turno + ", puesto " + puesto); u.lang = "es-CO"; u.rate = 1.05; u.volume = .7; setTimeout(function () { if (SI) speechSynthesis.speak(u); }, 650); }
    },
    toque: function (n) { if (SI) tono(n || 79, .06, .16, "triangle"); },
    fin: function () { if (SI) [62, 66, 69, 74].forEach(function (n, i) { tono(n, .12, 1.5, "sine", AC.currentTime + i * .13); }); },
    /* gente que espera y si está corriendo */
    ambiente: function (gente, corre) {
      if (!SI || !AC) return; var t = AC.currentTime; if (t - uT < .14) return; uT = t;
      MUR.g.gain.setTargetAtTime(corre && gente > 1 ? Math.min(.5, .01 + Math.sqrt(gente) * .03) : 0, t, .6); MUR.v.forEach(function (g) { g.gain.setTargetAtTime(Math.random() < .45 ? .05 : .16 + Math.random() * .3, t, .05); });
    }
  };
})();
