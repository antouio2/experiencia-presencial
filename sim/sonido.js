/* ============================================================
   SONIDO · la oficina también se oye
   Todo se genera en el navegador, sin archivos de audio. Solo
   suena lo que se ve en pantalla:
     · llamado: donde hay atril solo suena el timbre, del lado del
       puesto, porque el turno sale en la pantalla. En los puntos sin
       atril el asesor llama de viva voz
     · reclamos: la misma frase del globo. Quien pregunta habla
       normal; quien está furioso grita, más agudo y más rápido
     · palmas, cuando la mayoría de la sala está furiosa
     · sucesos: abrir y cerrar la puerta, el bus que llega, el
       asesor que sale o que entra, el sistema o la luz que se van
   ============================================================ */
window.SONIDO = (function () {
  "use strict";
  var AC = null, M, REV, SI = false, uC = 0, uQ = 0, uI = 0, uA = 0, RU = null, VOZ = [];
  function f(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function abrir() {
    if (AC) return; AC = new (window.AudioContext || window.webkitAudioContext)(); M = AC.createGain(); M.gain.value = 0; var c = AC.createDynamicsCompressor(); M.connect(c); c.connect(AC.destination);
    REV = AC.createConvolver(); var L = AC.sampleRate * 1.5, b = AC.createBuffer(2, L, AC.sampleRate), k, i, d; for (k = 0; k < 2; k++) { d = b.getChannelData(k); for (i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3); } REV.buffer = b; var g = AC.createGain(); g.gain.value = .22; REV.connect(g); g.connect(M);
    /* ruido suave: base de papeles, puertas y palmas */
    var n = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate); d = n.getChannelData(0); var u = 0; for (i = 0; i < d.length; i++) { u = u * .97 + (Math.random() * 2 - 1) * .03; d[i] = u * 9; }
    RU = n;
  }
  function tono(n, v, dur, tipo, t, pan) { t = t || AC.currentTime; var o = AC.createOscillator(), g = AC.createGain(), p = AC.createStereoPanner(); o.type = tipo || "sine"; o.frequency.value = f(n); p.pan.value = pan || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(p); p.connect(M); p.connect(REV); o.start(t); o.stop(t + dur + .05); }
  /* golpe de ruido filtrado: base de aplausos, teclas, tos y papel */
  function ruido(fr, q, v, dur, t, pan, tipo, sube) { var s = AC.createBufferSource(), h = AC.createBiquadFilter(), g = AC.createGain(), p = AC.createStereoPanner(); s.buffer = RU; s.playbackRate.value = 6; h.type = tipo || "bandpass"; h.frequency.setValueAtTime(fr, t); if (sube) h.frequency.linearRampToValueAtTime(fr * sube, t + dur); h.Q.value = q; p.pan.value = pan || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.012, dur * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(h); h.connect(g); g.connect(p); p.connect(M); p.connect(REV); s.start(t, Math.random() * 2, dur + .1); }
  function barrido(a, b, v, dur, t, tipo, pan) { var o = AC.createOscillator(), g = AC.createGain(), h = AC.createBiquadFilter(), p = AC.createStereoPanner(); o.type = tipo || "sawtooth"; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur); h.type = "lowpass"; h.frequency.value = 900; p.pan.value = pan || 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * .12); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(h); h.connect(g); g.connect(p); p.connect(M); p.connect(REV); o.start(t); o.stop(t + dur + .05); }
  function notas(l, v, paso, dur, tipo) { var t = AC.currentTime; l.forEach(function (n, i) { tono(n, v, dur, tipo || "sine", t + i * paso); }); }
  /* un sonido por suceso; todos tienen algo que se ve al mismo tiempo */
  var SUC = {
    abre: function (t) { for (var i = 0; i < 9; i++) ruido(900 + i * 120, 1.4, .1, .06, t + i * .055, 0); tono(67, .1, .7, "sine", t + .55); tono(74, .1, 1.1, "sine", t + .72); },
    cierra: function (t) { tono(74, .1, .7, "sine", t); tono(67, .1, 1.1, "sine", t + .2); for (var i = 0; i < 9; i++) ruido(1900 - i * 120, 1.4, .1, .06, t + .5 + i * .055, 0); },
    juntos: function (t) { barrido(92, 46, .2, 1.9, t, "sawtooth", -.5); ruido(2600, .7, .2, .55, t + 1.75, -.2, "highpass", .6); },
    dificil: function (t) { notas([64, 60, 57], .1, .2, .5); for (var i = 0; i < 4; i++) ruido(2200 + i * 260, .9, .1, .12, t + .55 + i * .13, .2); },
    ausente: function (t) { notas([72, 67], .1, .2, .5); ruido(700, 1.2, .16, .12, t + .55, .4); },
    renuncia: function (t) { notas([72, 69, 64], .1, .22, .7); ruido(420, 1, .28, .16, t + .8, .4); },
    apoyo: function (t) { ruido(700, 1.2, .16, .12, t, -.3); notas([67, 72, 76], .1, .16, .6); },
    falla: function (t) { [0, .24, .48].forEach(function (d) { tono(57, .15, .2, "square", t + d); }); barrido(420, 60, .14, .8, t + .75); },
    luz: function (t) { ruido(300, .8, .4, .14, t, 0); barrido(300, 30, .22, 1.5, t + .05); },
    lento: function (t) { for (var i = 0; i < 5; i++) tono(i % 2 ? 76 : 79, .07, .1, "triangle", t + i * (.2 + i * .09)); },
    ido: function (t) { if (t - uI < .8) return; uI = t; ruido(420, 1, .2, .14, t, 0); }
  };
  /* ---------- voces del equipo. Las de mejor calidad son las «Natural» de Edge; luego las de Google ---------- */
  var MUJ = /salome|sabina|helena|laura|paulina|m[oó]nica|elvira|dalia|google|female|catalina|sof[ií]a|elena|ximena|paloma|camila|valentina|andrea|marisol|karla|tania|ramona|belkys|lorena|yolanda|isabela/i, HOM = /gonzalo|ra[uú]l|pablo|jorge|[aá]lvaro|diego|juan|carlos|enrique|tom[aá]s|alonso|emilio|mateo|rodrigo|\bmale/i, VT = null, VM = [], VH = [], PEN = null, DICE = false;
  function voces() {
    if (VOZ.length || !window.speechSynthesis) return VOZ; VOZ = speechSynthesis.getVoices().filter(function (v) { return /^es/i.test(v.lang); }); if (!VOZ.length) return VOZ;
    var nota = function (v) { return (/natural/i.test(v.name) ? 60 : /google/i.test(v.name) ? 30 : 0) + (/co$/i.test(v.lang) ? 35 : /(mx|us|419|pe|ve|ec)$/i.test(v.lang) ? 18 : 0) + (HOM.test(v.name) ? -200 : MUJ.test(v.name) ? 40 : 0); }, or = function (a, b) { return nota(b) - nota(a); };
    VT = VOZ.slice().sort(or)[0]; VH = VOZ.filter(function (v) { return HOM.test(v.name); }); VM = VOZ.filter(function (v) { return !HOM.test(v.name); }).sort(or); var na = function (l) { var n = l.filter(function (v) { return /natural/i.test(v.name); }); return n.length > 1 ? n : l; }; VM = na(VM); VH = na(VH); return VOZ;
  }
  if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", function () { VOZ = []; });
  /* el navegador a veces deja una voz «pegada» (no termina ni avisa) y desde ahí no vuelve a hablar. Por eso
     cada frase tiene un plazo: si se pasa, se corta y se sigue. Si una voz falla dos veces, se cambia por otra */
  var MALAS = {};
  function sana(l) { var s = l.filter(function (v) { return (MALAS[v.name] || 0) < 2; }); return s.length ? s : l; }
  function falla(v) { if (v) MALAS[v.name] = (MALAS[v.name] || 0) + 1; }
  function di(tx, voz, tono, ritmo, vol) {
    voces(); if (voz && (MALAS[voz.name] || 0) > 1) voz = sana(VOZ)[0];
    var u = new SpeechSynthesisUtterance(tx), ya = false, emp = false, r1, r2, fin = function () {
      if (ya) return; ya = true; clearTimeout(r1); clearTimeout(r2); if (DICE === u) DICE = false; if (PEN && SI) { var p = PEN; PEN = null; if (performance.now() - p.h < 3500) p.f(); } },
      corta = function () { if (ya) return; if (!emp) falla(voz); speechSynthesis.cancel(); fin(); };
    u.lang = voz ? voz.lang : "es-CO"; if (voz) u.voice = voz; u.pitch = tono; u.rate = ritmo; u.volume = vol; u.onstart = function () { emp = true; if (voz) MALAS[voz.name] = 0; }; u.onend = fin; u.onerror = function (e) { if (!emp && !ya && !/interrupted|canceled/.test(e && e.error)) falla(voz); fin(); };
    DICE = u; if (speechSynthesis.paused) speechSynthesis.resume(); speechSynthesis.speak(u); r1 = setTimeout(function () { if (!emp) corta(); }, 3000); r2 = setTimeout(corta, 3500 + tx.length * 130);
  }
  function hablando() { return !!DICE; }
  /* el sistema puede suspender el audio (cambio de audífonos, equipo en reposo, otra aplicación): se despierta solo */
  function despierta() { if (SI && AC && AC.state !== "running" && AC.state !== "closed") AC.resume().catch(function () {}); }
  ["pointerdown", "keydown", "focus"].forEach(function (e) { addEventListener(e, despierta, true); }); document.addEventListener("visibilitychange", function () { if (!document.hidden) { if (SI && DICE && window.speechSynthesis) { speechSynthesis.cancel(); DICE = false; } despierta(); } }); setInterval(despierta, 4000);
  return {
    /* reclamo en voz alta. nivel: 1 pregunta, 2 molesto, 3 furioso. Cada persona conserva su voz */
    queja: function (texto, nivel, mujer, quien) {
      if (!SI || !window.speechSynthesis) return; var t = AC.currentTime; if (hablando() || PEN || t - uQ < (nivel > 2 ? 1.4 : 2.8)) return; uQ = t; voces();
      var l = sana(mujer ? VM : VH.length ? VH : VM), v = l.length ? l[quien % l.length] : null, na = v && /natural/i.test(v.name), b = (mujer ? 1.02 : VH.length ? .92 : .62) + (quien * 7 % 5 - 2) * (na ? .02 : .05);
      di(texto, v, Math.min(2, b + [0, 0, .1, .28][nivel]), [1, 1.02, 1.12, 1.24][nivel] + (quien % 3) * .03, [1, .72, .9, 1][nivel]);
    },
    /* la mayoría está furiosa: palmas */
    palmas: function (n) { var t = performance.now() / 1000; if (t - uA < 9) return false; uA = t; if (!SI) return true; t = AC.currentTime; for (var k = 0; k < 7; k++) for (var i = 0; i < Math.min(6, 2 + n / 6); i++) ruido(1300 + Math.random() * 600, .9, .15, .05, t + .2 + k * .42 + Math.random() * .05, Math.random() * 1.6 - .8); return true; },
    suceso: function (k) { if (SI && SUC[k]) SUC[k](AC.currentTime + .02); },
    si: function () { return SI; },
    poner: function (v) { if (v) { abrir(); AC.resume(); } SI = v; if (AC) M.gain.setTargetAtTime(v ? .85 : 0, AC.currentTime, .12); if (!v && window.speechSynthesis) { PEN = null; speechSynthesis.cancel(); DICE = false; MALAS = {}; } },
    /* viva: el punto no tiene atril ni pantalla de turnos, así que llama el asesor */
    llama: function (pan, puesto, varios, vel, prio, viva) {
      if (!SI) return; var t = AC.currentTime; if (t - uC < .11) return; uC = t;
      if (!viva) { tono(76, .13, .9, "sine", t, pan); tono(100, .02, .2, "sine", t, pan); tono(72, .12, 1.1, "sine", t + .17, pan); return; }
      if (vel > 1.2 || !window.speechSynthesis) return;
      /* si alguien está hablando, espera a que termine; si se tarda, no llama tarde */
      var l = prio ? ["¡Atención prioritaria, siga por favor!"] : ["¡Siguiente, por favor!", "¡El que sigue, por favor!", "¡Siga, por favor!"], tx = l[Math.floor(Math.random() * l.length)] + (varios ? " Puesto " + puesto + "." : ""), f = function () { voces(); di(tx, VT, 1.08, 1, 1); };
      if (hablando()) PEN = { f: f, h: performance.now() }; else f();
    },
    toque: function (n) { if (SI) tono(n || 79, .06, .16, "triangle"); },
    fin: function () { if (SI) [62, 66, 69, 74].forEach(function (n, i) { tono(n, .12, 1.5, "sine", AC.currentTime + i * .13); }); }
  };
})();
