/* ============================================================
   OFICINAS REALES · modelos hechos a partir de las fotos del
   catálogo de oficinas
   Medidas en metros, estimadas por proporción (las fotos no
   traen medidas): sirven para reconocer la sede, no como plano.
   La clave es el nombre de la oficina sin espacios ni signos.

   El fondo de la sala queda en -z y la calle en +z.
   mira: hacia dónde da la silla (0 calle, PI fondo, PI/2 derecha)
   ============================================================ */
window.OFICINAS_3D = (function () {
  "use strict";
  var PI = Math.PI;
  return {
    /* ---------- OAA Chaparral (Tolima): pasillo de entrada, muro de ladrillo a la izquierda y fondo azul ---------- */
    CHAPARRALRS: {
      foto: { puestos: 3, fuente: "Ficha del catálogo de la OAA Chaparral" },
      W: 10.6, D: 14.2, pasillo: 4.4, puerta: { x: 0, w: 2.6, tipo: "reja" }, filas: 4,
      piso: { a: "#8a5236", b: "#7a452c", j: "#d9c6a8", s: 1.05, rombo: true },
      muros: { fondo: "#1f4fc4", izq: "ladrillo", der: "#f4f2ec", frente: "#efece4" }, logo: true, modulo: "gris",
      cosas: [["pendon", 4.1, -6.2, -.35, "#58b4e8"], ["pendon", -4.8, -2.6, .75, "#2536b8"], ["columna", -.98, -.75], ["camilla", 5.22, -4.6, -PI / 2], ["puertaInt", 5.24, -2.8, -PI / 2, "#5a2418"], ["puertaInt", 4.75, -7.02, 0, "#1d1f24"], ["ecologico", -4.95, 1.5, PI / 2], ["cartelera", 5.24, 1.35, .4, -PI / 2, "#17357f"], ["extintor", 5.1, 1.9]],
      fachada: { color: "#c4beb3", zoc: "#b56a4e", alto: 3.1, letrero: [0, 3.25, 5.4, .95, "Atención al Afiliado"], cielo: "#6d3a22", huecos: [[3.6, 2.3, 0, 2.5, "porton"]], rampa: [-.55, 1.1], piso2: "#a85f45", vecinos: [["#ece8dd", "#6b2a22", 3.6], ["#b9694c", "#b9694c", 3.9]] }
    },
    /* ---------- PAA-R Tocaima (Cundinamarca): sala blanca, asesor a la izquierda y sillas mirando hacia él ---------- */
    TOCAIMAPAAR: {
      foto: { puestos: 2, tandems: 5, fuente: "Ficha del catálogo del PAA-R Tocaima" },
      W: 7.4, D: 4.9, puerta: { x: 2.55, w: 1.15, tipo: "blanca" }, centro: [1.15, .75],
      piso: { a: "#eceae4", b: "#e6e4dd", j: "#bdb9ae", s: .9 },
      muros: { fondo: "#f6f5f1", izq: "#f6f5f1", der: "#f3f2ee", frente: "#fbfaf7" }, modulo: "gris",
      puestos: [{ x: -2.25, z: .55, lado: -1 }, { x: -2.25, z: -1.55, lado: -1, modulo: "azul" }],
      sillas: [[.35, -1.25, -PI / 2], [1.75, -1.25, -PI / 2], [3.3, -1.25, -PI / 2], [.35, 1.95, PI], [3.3, .45, -PI / 2]],
      cosas: [["camilla", -3.5, 1.7, PI / 2], ["extintor", -3.3, 2.15], ["pendon", -1.0, -2.25, 0, "#2f8fd6"], ["cartelera", .9, -2.4, 1.5, 0, "#1f4fc4"], ["ecologico", 2.3, -2.2, 0], ["senal", 3.62, 0, 2.05, -PI / 2]],
      fachada: { color: "#fbfaf7", alto: 3.3, letrero: [2.45, 2.85, 1.75, .62, "Punto Atención al Afiliado"], huecos: [[-.35, 2.1, .95, 2.25, "vidrio-reja"]], calados: 6, rampa: [2.4, 1.6], anden: "#a5533d", vecinos: [["#fbfaf7", "#fbfaf7", 3.3], ["#f1e3b4", "#123f2b", 3.3]] }
    },
    /* ---------- PAA Ambalema (Tolima): local de portal verde, reja y ventanal; mostrador azul junto a la ventana ---------- */
    AMBALEMAPAA: {
      foto: { puestos: 1, tandems: 1, fuente: "Ficha del catálogo del PAA Ambalema" },
      W: 5.6, D: 4.2, puerta: { x: -1.75, w: 1.3, tipo: "reja" }, centro: [-.35, .35],
      piso: { a: "#d9cbab", b: "#d2c39f", j: "#b7a884", s: .8 },
      muros: { fondo: "#f3f1ea", izq: "#f5f3ec", der: "#f1efe7", frente: "#fbfaf5" }, modulo: "azul",
      puestos: [{ x: 1.25, z: .55, lado: 1 }],
      sillas: [[-2.2, -.75, PI / 2], [-.6, -1.55, 0]],
      cosas: [["cartelera", -2.74, -.2, 1.55, PI / 2, "#17357f"], ["cartelera", -2.74, -1.25, 1.55, PI / 2, "#dfe6ef"], ["pendon", 1.7, -1.75, -.5, "#7fb0cf"], ["afiche", -.75, -2.07, 1.6, 0, "#2f8fd6"], ["ventilador", -2.35, -1.75, .6], ["cartelera", 2.74, -.5, 1.55, -PI / 2, "#e9edf2"]],
      fachada: { color: "#fbfaf5", alto: 3.2, zocV: "#1f6b34", letrero: [-1.7, 2.85, 1.9, .6, "Punto Atención al Afiliado"], huecos: [[1.05, 3.3, .85, 2.45, "reja"]], calados: 5, portal: "#1f6b34", anden: "#b5774f", vecinos: [["#fbfaf5", "#1f6b34", 3.2], ["#f4f1e6", "#1f6b34", 3.2]] }
    }
  };
})();
