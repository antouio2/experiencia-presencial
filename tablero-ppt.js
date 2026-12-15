/* ============================================================
   PRESENTACIONES EN POWERPOINT
   Dirección de Experiencia Presencial · Nueva EPS

   Arma presentaciones con la plantilla corporativa 2026 (fondos,
   colores y tipografía) directamente en el navegador, con
   pptxgen.bundle.js. Todo queda editable: textos, tablas,
   gráficas nativas de PowerPoint (con sus datos adentro) y el
   mapa, que se dibuja con formas libres.

   Cada tablero describe sus diapositivas como una lista de
   "especificaciones" (qué KPIs, qué gráfica, qué lectura) y este
   archivo se encarga de dibujarlas siempre igual.
   ============================================================ */
window.PptDEP = (function () {
  "use strict";

  /* ---------- identidad de la plantilla ---------- */
  var F = "Trebuchet MS";
  var C = {
    rojo: "C00000", azul: "429AC9", celeste: "42B1E2", vino: "96002E", gris: "585858", gris2: "8A94A6",
    navy: "1B3A5C", tinta: "16324F", caja: "EEF6FB", caja2: "F4F6F9", linea: "D9E2EC", blanco: "FFFFFF",
    verde: "2E8B57", ambar: "E0A030", naranja: "E07A3F", rojo2: "C0392B"
  };
  var SERIES = ["429AC9", "1B3A5C", "96002E", "42B1E2", "2E8B8B", "E0A030", "8E5BA6", "6B8E23", "B04A6E", "7E8CA0"];
  var W = 13.333, H = 7.5;

  /* ---------- imágenes de la plantilla ---------- */
  var IMG = {};
  async function cargarImagen(nombre) {
    if (IMG[nombre]) return IMG[nombre];
    var r = await fetch((window.PPT_BASE || "ppt/") + nombre);
    if (!r.ok) throw new Error("Falta la imagen de la plantilla: " + nombre);
    var b = await r.blob();
    IMG[nombre] = await new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.readAsDataURL(b); });
    return IMG[nombre];
  }
  async function precargar() {
    await Promise.all(["portada.jpg", "gracias.jpg", "pestana.png", "esquina.png", "separador-1.jpg", "separador-2.jpg",
      "separador-3.jpg", "separador-4.jpg", "separador-5.jpg", "separador-6.jpg"].map(cargarImagen));
  }

  /* ---------- utilidades ---------- */
  function mil(n) { return Math.round(n || 0).toLocaleString("es-CO"); }
  function hex(c) { return String(c || "").replace("#", "").toUpperCase(); }
  function txt(s) { return String(s == null ? "" : s).replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim(); }
  function corto(s, n) { s = txt(s); return s.length > n ? s.slice(0, n - 1) + "…" : s; }

  function nuevaPres() {
    var p = new window.PptxGenJS();
    p.layout = "LAYOUT_WIDE";
    p.author = "Dirección de Experiencia Presencial";
    p.company = "Nueva EPS";
    p.theme = { headFontFace: F, bodyFontFace: F };
    return p;
  }

  /* ========================= FONDOS ========================= */
  function portada(p, o) {
    var s = p.addSlide();
    s.addImage({ data: IMG["portada.jpg"], x: 0, y: 0, w: W, h: H });
    s.addShape(p.ShapeType.roundRect, { x: 0.35, y: 4.55, w: 7.3, h: 2.15, fill: { color: C.navy, transparency: 18 }, line: { type: "none" }, rectRadius: 0.12 });
    s.addText(txt(o.titulo).toUpperCase(), { x: 0.6, y: 4.68, w: 6.9, h: 0.95, fontFace: F, fontSize: 28, bold: true, color: C.blanco, valign: "bottom", fit: "shrink" });
    s.addShape(p.ShapeType.line, { x: 0.62, y: 5.72, w: 4.6, h: 0, line: { color: C.blanco, width: 1 } });
    if (o.subtitulo) s.addText(txt(o.subtitulo), { x: 0.6, y: 5.8, w: 6.9, h: 0.45, fontFace: F, fontSize: 15, color: C.blanco, bold: true });
    if (o.linea3) s.addText(txt(o.linea3), { x: 0.6, y: o.subtitulo ? 6.22 : 5.85, w: 6.9, h: 0.38, fontFace: F, fontSize: 11, color: "DDE8F3" });
    return s;
  }
  function separador(p, n, titulo, sub) {
    var s = p.addSlide();
    s.addImage({ data: IMG["separador-" + (((n - 1) % 6) + 1) + ".jpg"], x: 0, y: 0, w: W, h: H });
    s.addText(txt(titulo).toUpperCase(), { x: 0.75, y: 5.05, w: 9.6, h: 0.8, fontFace: F, fontSize: 30, bold: true, color: C.blanco, valign: "bottom", fit: "shrink",
      shadow: { type: "outer", color: "000000", opacity: 0.35, blur: 4, offset: 1.5, angle: 45 } });
    if (sub) s.addText(txt(sub), { x: 0.77, y: 5.88, w: 9.6, h: 0.5, fontFace: F, fontSize: 16, color: C.blanco,
      shadow: { type: "outer", color: "000000", opacity: 0.3, blur: 3, offset: 1, angle: 45 } });
    return s;
  }
  function gracias(p, linea) {
    var s = p.addSlide();
    s.addImage({ data: IMG["gracias.jpg"], x: 0, y: 0, w: W, h: H });
    s.addText(txt(linea || "Dirección de Experiencia Presencial"), { x: 1.15, y: 5.25, w: 8, h: 0.5, fontFace: F, fontSize: 18, color: C.azul, bold: true });
    s.addText("Nueva EPS", { x: 1.15, y: 5.72, w: 8, h: 0.4, fontFace: F, fontSize: 13, color: C.gris });
    return s;
  }
  /* diapositiva de contenido: pestaña con la V, título rojo, subtítulo gris y esquina */
  function contenido(p, titulo, sub, pie) {
    var s = p.addSlide();
    s.background = { color: C.blanco };
    s.addImage({ data: IMG["pestana.png"], x: 0, y: 0.21, w: 1.05, h: 0.85 });
    s.addText(txt(titulo).toUpperCase(), { x: 1.3, y: 0.2, w: 11.4, h: 0.55, fontFace: F, fontSize: 24, bold: true, color: C.rojo, valign: "middle", fit: "shrink", margin: 0 });
    if (sub) s.addText(txt(sub), { x: 1.3, y: 0.74, w: 11.4, h: 0.38, fontFace: F, fontSize: 14, color: C.gris, valign: "top", margin: 0 });
    s.addImage({ data: IMG["esquina.png"], x: 12.31, y: 6.83, w: 1.03, h: 0.67 });
    if (pie) s.addText(txt(pie), { x: 0.35, y: 7.08, w: 11.6, h: 0.3, fontFace: F, fontSize: 9, color: C.gris2, margin: 0 });
    return s;
  }

  /* ========================= PIEZAS ========================= */
  var TONO_KPI = { c: C.azul, b: C.naranja, d: "8E5BA6", m: C.rojo2, ok: C.verde, "": C.navy };
  function tonoKpi(c) { c = String(c || "").split(" ")[0]; return TONO_KPI[c] || C.navy; }

  function kpis(p, s, items, x, y, w, h) {
    items = items.slice(0, 6);
    var n = items.length || 1, gap = 0.16, cw = (w - gap * (n - 1)) / n;
    items.forEach(function (k, i) {
      var cx = x + i * (cw + gap), tono = tonoKpi(k.c);
      s.addShape(p.ShapeType.roundRect, { x: cx, y: y, w: cw, h: h, fill: { color: C.caja2 }, line: { color: C.linea, width: 0.75 }, rectRadius: 0.08 });
      s.addShape(p.ShapeType.rect, { x: cx, y: y + 0.12, w: 0.06, h: h - 0.24, fill: { color: tono }, line: { type: "none" } });
      var valor = txt(k.n);
      var largo = valor.length > 9;
      s.addText(valor, { x: cx + 0.18, y: y + 0.06, w: cw - 0.26, h: h * 0.46, fontFace: F, fontSize: largo ? 15 : (n > 4 ? 22 : 26), bold: true, color: tono === C.navy ? C.navy : tono, valign: "bottom", fit: "shrink", margin: 0 });
      s.addText(txt(k.t).toUpperCase(), { x: cx + 0.18, y: y + h * 0.52, w: cw - 0.26, h: 0.26, fontFace: F, fontSize: 9, bold: true, color: C.gris, margin: 0, fit: "shrink" });
      if (k.d) s.addText(txt(k.d), { x: cx + 0.18, y: y + h * 0.52 + 0.25, w: cw - 0.26, h: h * 0.48 - 0.3, fontFace: F, fontSize: 9, color: C.gris2, valign: "top", margin: 0, fit: "shrink" });
    });
  }

  function lectura(p, s, titulo, puntos, x, y, w, h) {
    s.addShape(p.ShapeType.roundRect, { x: x, y: y, w: w, h: h, fill: { color: C.caja }, line: { color: "CFE3F1", width: 0.75 }, rectRadius: 0.1 });
    s.addText(txt(titulo || "Lectura ejecutiva").toUpperCase(), { x: x + 0.22, y: y + 0.16, w: w - 0.44, h: 0.32, fontFace: F, fontSize: 12, bold: true, color: C.navy, margin: 0 });
    var runs = [];
    (puntos || []).filter(Boolean).forEach(function (t, i) {
      runs.push({ text: txt(t), options: { bullet: { code: "25A0" }, color: C.tinta, fontSize: 11, breakLine: true, paraSpaceAfter: 8 } });
    });
    if (runs.length) s.addText(runs, { x: x + 0.22, y: y + 0.56, w: w - 0.44, h: h - 0.72, fontFace: F, valign: "top", margin: 0, fit: "shrink" });
  }

  function banner(p, s, etiqueta, texto, y) {
    s.addShape(p.ShapeType.roundRect, { x: 0.45, y: y, w: 11.75, h: 0.46, fill: { color: C.navy }, line: { type: "none" }, rectRadius: 0.06 });
    s.addText([{ text: txt(etiqueta || "CLAVE").toUpperCase() + "  |  ", options: { bold: true } }, { text: txt(texto) }],
      { x: 0.65, y: y, w: 11.4, h: 0.46, fontFace: F, fontSize: 11, color: C.blanco, valign: "middle", margin: 0, fit: "shrink" });
  }

  function tituloBloque(s, t, x, y, w) {
    if (!t) return 0;
    s.addText(txt(t).toUpperCase(), { x: x, y: y, w: w, h: 0.32, fontFace: F, fontSize: 12, bold: true, color: "1F6FA8", margin: 0, fit: "shrink" });
    return 0.36;
  }

  /* ---------- gráficas nativas ---------- */
  function grafica(p, s, g, x, y, w, h) {
    var dy = tituloBloque(s, g.titulo, x, y, w); y += dy; h -= dy;
    var cats = (g.cats || []).map(function (c) { return corto(c, g.corte || 30); });
    var series = (g.series || []).map(function (se) { return { name: txt(se.n), labels: cats, values: se.v.map(function (v) { return v == null ? null : +(+v).toFixed(g.dec != null ? g.dec : 2); }) }; });
    if (!cats.length || !series.length) {
      s.addText("Sin datos para esta selección", { x: x, y: y + h / 2 - 0.2, w: w, h: 0.4, fontFace: F, fontSize: 12, color: C.gris2, align: "center" });
      return;
    }
    var fmt = g.pct ? '0"%"' : (g.formato || "#,##0");
    var base = {
      x: x, y: y, w: w, h: h, fontFace: F,
      catAxisLabelFontFace: F, valAxisLabelFontFace: F, dataLabelFontFace: F, legendFontFace: F,
      catAxisLabelFontSize: 10, valAxisLabelFontSize: 9, dataLabelFontSize: 9, legendFontSize: 10,
      catAxisLabelColor: "44546A", valAxisLabelColor: "8A94A6", dataLabelColor: "1B3A5C",
      valGridLine: { color: "E6ECF2", size: 0.5 }, catGridLine: { style: "none" },
      showLegend: series.length > 1 || g.leyenda, legendPos: "b",
      chartColors: (g.colores || SERIES).map(hex),
      showValue: g.valores !== false, dataLabelFormatCode: fmt, valAxisLabelFormatCode: fmt
    };
    if (g.tipo === "dona") {
      /* leyenda a la derecha si hay espacio; abajo si la gráfica es angosta */
      var abajo = w < 4.6 || w / h < 1.25;
      var lg = abajo ? "b" : "r";
      s.addChart(p.charts.DOUGHNUT, series, Object.assign(base, {
        holeSize: 58, showPercent: true, showValue: false, showLegend: true, legendPos: lg, dataLabelColor: "FFFFFF",
        dataLabelFontSize: 9, dataLabelFormatCode: "0%", showTitle: false,
        layout: abajo ? { x: 0.08, y: 0.03, w: 0.84, h: 0.68 } : { x: 0.03, y: 0.06, w: 0.55, h: 0.88 }
      }));
      if (g.centro) {
        var cx = abajo ? x + w * 0.08 : x + w * 0.03, cw = abajo ? w * 0.84 : w * 0.55;
        var cy = abajo ? y + h * 0.03 : y + h * 0.06, chh = abajo ? h * 0.68 : h * 0.88;
        s.addText([{ text: txt(g.centro.n), options: { fontSize: 18, bold: true, color: C.navy, breakLine: true } },
          { text: txt(g.centro.t), options: { fontSize: 8.5, color: C.gris } }],
          { x: cx + cw / 2 - 0.75, y: cy + chh / 2 - 0.36, w: 1.5, h: 0.72, fontFace: F, align: "center", valign: "middle", fit: "shrink" });
      }
      return;
    }
    if (g.tipo === "linea") {
      s.addChart(p.charts.LINE, series, Object.assign(base, { lineSize: 2.5, lineDataSymbol: "circle", lineDataSymbolSize: 7, dataLabelPosition: "t" }));
      return;
    }
    var horizontal = g.tipo === "barra" || g.tipo === "apilada";
    var opt = Object.assign(base, {
      barDir: horizontal ? "bar" : "col", barGapWidthPct: g.tipo === "apilada" ? 45 : 60,
      catAxisOrientation: horizontal ? "maxMin" : "minMax",
      valAxisHidden: horizontal, valGridLine: horizontal ? { style: "none" } : base.valGridLine,
      dataLabelPosition: g.tipo === "apilada" ? "ctr" : "outEnd",
      dataLabelColor: g.tipo === "apilada" ? "FFFFFF" : "1B3A5C"
    });
    if (g.tipo === "apilada") opt.barGrouping = g.porcentaje ? "percentStacked" : "stacked";
    if (g.max != null) opt.valAxisMaxVal = g.max;
    if (!horizontal || g.tipo === "barra") opt.valAxisMinVal = 0;
    if (g.meta != null && !horizontal) {
      /* columnas con la meta como línea: gráfica combinada */
      var metaSerie = [{ name: txt(g.metaTxt || "Meta"), labels: cats, values: cats.map(function () { return g.meta; }) }];
      s.addChart([
        { type: p.charts.BAR, data: series, options: { barDir: "col", chartColors: (g.colores || SERIES).map(hex), barGapWidthPct: 60 } },
        { type: p.charts.LINE, data: metaSerie, options: { chartColors: [C.rojo2], lineSize: 2, lineDash: "dash", lineDataSymbol: "none", showValue: false, dataLabelPosition: "t" } }
      ], Object.assign(opt, { showLegend: true, valAxisMinVal: 0, valAxisMaxVal: g.max != null ? g.max : undefined }));
      return;
    }
    s.addChart(p.charts.BAR, series, opt);
  }

  /* ---------- mapa con formas libres (cada departamento se puede editar) ---------- */
  function mapa(p, s, m, x, y, w, h) {
    var dy = tituloBloque(s, m.titulo, x, y, w); y += dy; h -= dy;
    var M = window.MAPA_CO; if (!M) return;
    var vb = M.vb || [0, 0, M.w, M.h];
    var esc = Math.min(w / vb[2], (h - 0.45) / vb[3]);
    var ox = x + (w - vb[2] * esc) / 2 - vb[0] * esc, oy = y - vb[1] * esc;
    var vals = Object.keys(m.valores).map(function (k) { return m.valores[k]; }).filter(function (v) { return v > 0; });
    var max = m.max100 ? 100 : (vals.length ? Math.max.apply(null, vals) : 1);
    var escala = (m.escala || ["E8EDF9", "C3CEEE", "94A5DE", "5F75C4", "3B4C9E", "22306E"]).map(hex);
    function tono(v) {
      if (!v) return "F1F4F8";
      var r = v / max;
      return escala[Math.min(escala.length - 1, Math.floor((m.max100 ? r : Math.pow(r, 0.55)) * escala.length))];
    }
    var nIsla = M.isla ? M.isla.n : null;
    Object.keys(M.dep).forEach(function (d) {
      if (d === nIsla) return;
      var nums = M.dep[d].match(/[MZ]|-?\d+(\.\d+)?/g) || [];
      var pts = [], minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9, i = 0, mover = false;
      var raw = [];
      while (i < nums.length) {
        var t = nums[i];
        if (t === "M") { mover = true; i++; continue; }
        if (t === "Z") { raw.push({ close: true }); i++; continue; }
        var px = +nums[i], py = +nums[i + 1]; i += 2;
        raw.push({ x: px, y: py, moveTo: mover }); mover = false;
        if (px < minx) minx = px; if (py < miny) miny = py; if (px > maxx) maxx = px; if (py > maxy) maxy = py;
      }
      if (minx > maxx) return;
      raw.forEach(function (q) {
        if (q.close) pts.push({ close: true });
        else pts.push({ x: (q.x - minx) * esc, y: (q.y - miny) * esc, moveTo: q.moveTo });
      });
      s.addShape(p.ShapeType.custGeom, {
        x: ox + minx * esc, y: oy + miny * esc, w: Math.max(0.01, (maxx - minx) * esc), h: Math.max(0.01, (maxy - miny) * esc),
        points: pts, fill: { color: tono(m.valores[d] || 0) }, line: { color: "FFFFFF", width: 0.5 }, name: d
      });
    });
    /* leyenda (solo si hay espacio) */
    if (w < 3.6) return;
    var ly = y + h - 0.32, lw = Math.min(w, 5.6), lx = x + (w - lw) / 2, paso = lw / (escala.length + 1);
    s.addShape(p.ShapeType.rect, { x: lx, y: ly + 0.05, w: 0.16, h: 0.16, fill: { color: "F1F4F8" }, line: { color: "D0D8E2", width: 0.5 } });
    s.addText("sin dato", { x: lx + 0.2, y: ly, w: paso - 0.2, h: 0.26, fontFace: F, fontSize: 8, color: C.gris, margin: 0 });
    escala.forEach(function (c, k) {
      var lo = m.max100 ? Math.round(k / escala.length * 100) : Math.round(Math.pow(k / escala.length, 1 / 0.55) * max);
      var bx = lx + paso * (k + 1);
      s.addShape(p.ShapeType.rect, { x: bx, y: ly + 0.05, w: 0.16, h: 0.16, fill: { color: c }, line: { type: "none" } });
      s.addText((m.fmt ? m.fmt(lo) : mil(lo)) + "+", { x: bx + 0.2, y: ly, w: paso - 0.2, h: 0.26, fontFace: F, fontSize: 8, color: C.gris, margin: 0 });
    });
  }

  /* ---------- tabla ---------- */
  function tabla(p, s, t, x, y, w, h) {
    var dy = tituloBloque(s, t.titulo, x, y, w); y += dy; h -= dy;
    var filas = (t.filas || []).slice(0, t.max || 12);
    var rows = [t.cols.map(function (c, i) {
      return { text: txt(c), options: { bold: true, color: C.blanco, fill: { color: C.navy }, fontSize: 9.5, align: i ? "center" : "left" } };
    })].concat(filas.map(function (f, r) {
      return f.map(function (v, i) {
        var o = { fontSize: 9, color: C.tinta, fill: { color: r % 2 ? "F6F9FC" : C.blanco }, align: i ? "center" : "left" };
        if (v && typeof v === "object") { if (v.color) o.color = hex(v.color); if (v.bold) o.bold = true; v = v.t; }
        return { text: corto(v, 46), options: o };
      });
    }));
    var rh = Math.min(0.34, (h - 0.1) / rows.length);
    s.addTable(rows, { x: x, y: y, w: w, colW: t.anchos ? t.anchos.map(function (a) { return a * w; }) : undefined,
      fontFace: F, rowH: rh, border: { type: "solid", color: "E1E8F0", pt: 0.5 }, valign: "middle", margin: 0.05, autoPage: false });
  }

  /* ---------- tarjetas (casos puntuales) ---------- */
  function tarjetas(p, s, t, x, y, w, h) {
    var dy = tituloBloque(s, t.titulo, x, y, w); y += dy; h -= dy;
    var items = (t.items || []).slice(0, t.max || 8);
    if (!items.length) { s.addText(txt(t.vacio || "Sin casos para mostrar."), { x: x, y: y, w: w, h: 0.4, fontFace: F, fontSize: 11, color: C.gris2 }); return; }
    var cols = t.cols || 4, filas = Math.ceil(items.length / cols), gap = 0.14;
    var cw = (w - gap * (cols - 1)) / cols, ch = Math.min(1.75, (h - gap * (filas - 1)) / filas);
    items.forEach(function (it, i) {
      var cx = x + (i % cols) * (cw + gap), cy = y + Math.floor(i / cols) * (ch + gap), tono = hex(it.color || C.naranja);
      s.addShape(p.ShapeType.roundRect, { x: cx, y: cy, w: cw, h: ch, fill: { color: C.blanco }, line: { color: C.linea, width: 0.75 }, rectRadius: 0.06 });
      s.addShape(p.ShapeType.rect, { x: cx, y: cy + 0.08, w: 0.06, h: ch - 0.16, fill: { color: tono }, line: { type: "none" } });
      s.addText([
        { text: corto(it.tag, 40), options: { fontSize: 9, bold: true, color: C.gris2, breakLine: true, paraSpaceAfter: 3 } },
        { text: corto(it.t1, 48), options: { fontSize: 13, bold: true, color: C.tinta, breakLine: true, paraSpaceAfter: 3 } },
        { text: corto(it.t2, 70), options: { fontSize: 10, color: C.gris, breakLine: true, paraSpaceAfter: 5 } },
        { text: corto(it.t3, 60), options: { fontSize: 10.5, bold: true, color: tono } }
      ], { x: cx + 0.16, y: cy + 0.06, w: cw - 0.24, h: ch - 0.12, fontFace: F, valign: "top", margin: 0, fit: "shrink" });
    });
  }

  function bloque(p, s, b, x, y, w, h) {
    if (!b) return;
    if (b.tipo === "mapa") return mapa(p, s, b, x, y, w, h);
    if (b.tipo === "tabla") return tabla(p, s, b, x, y, w, h);
    if (b.tipo === "tarjetas") return tarjetas(p, s, b, x, y, w, h);
    if (b.tipo === "kpis") { var dy = tituloBloque(s, b.titulo, x, y, w); return kpis(p, s, b.items, x, y + dy, w, Math.min(1.15, h - dy)); }
    if (b.tipo === "lectura") return lectura(p, s, b.titulo, b.puntos, x, y, w, h);
    return grafica(p, s, b, x, y, w, h);
  }

  /*
    Diapositiva genérica:
    { titulo, sub, kpis:[...], izq: bloque, der: bloque, lectura:[...], tituloLectura, banner, etiquetaBanner, ancho: 0.66 }
    - con "der" dibuja dos bloques; si no, el bloque izquierdo y la lectura a la derecha.
  */
  function diapositiva(p, d, pie) {
    var s = contenido(p, d.titulo, d.sub, pie);
    var y = 1.3, fin = d.banner ? 6.45 : 6.95;
    if (d.kpis && d.kpis.length) { kpis(p, s, d.kpis, 0.45, y, 12.4, 1.08); y += 1.28; }
    var alto = fin - y;
    if (d.izq && d.der) {
      var a = d.ancho || 0.5, wi = 12.4 * a - 0.12, wd = 12.4 - wi - 0.24;
      bloque(p, s, d.izq, 0.45, y, wi, alto);
      bloque(p, s, d.der, 0.45 + wi + 0.24, y, wd, alto);
    } else if (d.izq) {
      var conL = d.lectura && d.lectura.length;
      var wl = conL ? 3.7 : 0;
      bloque(p, s, d.izq, 0.45, y, 12.4 - wl - (conL ? 0.25 : 0), alto);
      if (conL) lectura(p, s, d.tituloLectura, d.lectura, 0.45 + 12.4 - wl, y, wl, alto);
    } else if (d.lectura) {
      lectura(p, s, d.tituloLectura, d.lectura, 0.45, y, 12.4, alto);
    }
    if (d.banner) banner(p, s, d.etiquetaBanner, d.banner, 6.5);
    return s;
  }

  async function guardar(p, nombre) {
    await p.writeFile({ fileName: nombre + ".pptx" });
  }

  /*
    Presentación de un tablero (vista o completo):
    o = { tablero, filtros, corte, alcance, secciones:[{n, nombre, titulo, sub, diapositivas:[4 specs]}], todo, archivo }
  */
  async function tablero(o) {
    await precargar();
    var p = nuevaPres();
    p.title = o.tablero;
    var fecha = new Date().toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" });
    portada(p, { titulo: o.tablero, subtitulo: o.todo ? "" : (o.secciones[0] ? o.secciones[0].nombre : ""),
      linea3: (o.corte ? "Datos al " + o.corte + " · " : "") + o.filtros });
    var pie = (o.corte ? "Corte: " + o.corte + "  ·  " : "") + o.filtros;
    o.secciones.forEach(function (sec) {
      separador(p, sec.n, sec.titulo, sec.sub || o.alcance);
      (sec.diapositivas || []).slice(0, 4).forEach(function (d) { diapositiva(p, d, pie); });
    });
    gracias(p);
    await guardar(p, o.archivo + "-" + fecha.replace(/\s+/g, "-"));
  }

  return {
    C: C, F: F, W: W, H: H, SERIES: SERIES, IMG: IMG,
    precargar: precargar, nuevaPres: nuevaPres, portada: portada, separador: separador, gracias: gracias,
    contenido: contenido, diapositiva: diapositiva, kpis: kpis, lectura: lectura, banner: banner,
    grafica: grafica, mapa: mapa, tabla: tabla, tarjetas: tarjetas, bloque: bloque, guardar: guardar,
    tablero: tablero, txt: txt, mil: mil, hex: hex
  };
})();
