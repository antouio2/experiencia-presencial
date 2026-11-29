/* ============================================================
   PÁGINA DE COBERTURA TERRITORIAL
   Dirección de Experiencia Presencial · Nueva EPS

   Arma la página con lo que está en contenido-cobertura.js.
   Para cambiar textos, cifras o enlaces NO se toca este archivo:
   se edita contenido-cobertura.js.
   ============================================================ */
(function () {
  "use strict";
  var C = window.COB;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };

  /* ---------- colores ----------
     Viven en cobertura.css. Aqui solo se leen para pintar la
     barra de composicion de cada regional. */
  var CSS = getComputedStyle(document.documentElement);
  function tono(id) {
    var v = CSS.getPropertyValue('--m-' + id.toLowerCase().replace(/-/g, '')).trim();
    return v || CSS.getPropertyValue('--s').trim() || '#6FB8C6';
  }

  var VSVG = '<svg viewBox="0 0 24 28" fill="#fff"><path d="M12 3a2.9 2.9 0 1 0 0 5.8A2.9 2.9 0 0 0 12 3Z"/>' +
             '<path d="M4.6 11.2h5.1l2.3 7.2 2.3-7.2h5.1L13.4 25c-.5 1.3-2.3 1.3-2.8 0L4.6 11.2Z"/></svg>';

  /* ---------- cabecera ---------- */
  $('vb').innerHTML = VSVG;
  $('h1').textContent = C.nombre;
  $('tagline').textContent = C.tagline;
  $('entrada').textContent = C.entrada;
  $('crumb-n').textContent = C.nombre;
  $('crumb-sp').href = C.volver;
  $('volver').href = C.volver;
  $('volver').textContent = C.volverTxt;
  $('volver2').href = C.volver;
  document.title = C.nombre + ' · Experiencia Presencial';

  $('ficha').innerHTML = C.ficha.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join('');

  /* ---------- enlace al buscador público ---------- */
  $('pub-t').textContent = C.publico.titulo;
  $('pub-d').textContent = C.publico.texto;
  $('pub-b').href = C.publico.enlace;
  $('pub-b').textContent = C.publico.boton;
  $('pub-b').target = '_blank';
  $('pub-b').rel = 'noopener';

  /* ---------- enlaces al repositorio ---------- */
  var R = C.registro;
  function origen() { return R.sitio.replace(/^(https?:\/\/[^/]+).*$/, '$1'); }
  function vistaBiblioteca() {
    /* .../Documentos compartidos  ->  .../Documentos%20compartidos/Forms/AllItems.aspx */
    return origen() + R.biblioteca.split('/').map(encodeURIComponent).join('/') + '/Forms/AllItems.aspx';
  }
  function urlCarpeta(reg, mod) {
    var padre = R.carpeta + '/REGIONAL ' + reg;
    var ruta = padre + (mod ? '/' + mod : '');
    return vistaBiblioteca() + '?id=' + encodeURIComponent(ruta) + '&parent=' + encodeURIComponent(padre);
  }
  function urlRaiz() {
    return vistaBiblioteca() + '?id=' + encodeURIComponent(R.carpeta);
  }
  function urlBusqueda(q) {
    return R.sitio.replace(/\/$/, '') + '/_layouts/15/search.aspx/?q=' +
           encodeURIComponent(q + ' path:"' + origen() + R.carpeta + '"');
  }
  function abrir(u) { window.open(u, '_blank', 'noopener'); }

  /* ---------- registro visual: textos ---------- */
  $('reg-t').textContent = R.titulo;
  $('reg-i').textContent = R.intro;
  $('reg-nota').innerHTML = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>' +
                            '<span><b>Cómo leer estas cifras.</b> ' + esc(R.nota) + '</span>';
  $('buscar').placeholder = R.buscar;
  $('buscar-ayuda').textContent = R.buscarAyuda;
  $('ver-todo').href = urlRaiz();
  $('ver-todo').target = '_blank';
  $('ver-todo').rel = 'noopener';

  /* ---------- buscador ---------- */
  function lanzar() {
    var q = $('buscar').value.trim();
    abrir(q ? urlBusqueda(q) : urlRaiz());
  }
  $('buscar-ir').addEventListener('click', lanzar);
  $('buscar').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); lanzar(); } });

  /* ---------- totales por modelo ---------- */
  function totalModelo(id) {
    return C.regionales.reduce(function (s, r) { return s + (r.c[id] || 0); }, 0);
  }
  var TOTAL = C.modelos.reduce(function (s, m) { return s + totalModelo(m.id); }, 0);

  /* ---------- filtro de modelos ---------- */
  var filtro = null;   /* null = todos */
  var chips = $('chips');
  function pintarChips() {
    var h = '<button class="cob-chip' + (filtro === null ? ' on' : '') + '" data-m="">Todos<small>' + TOTAL + '</small></button>';
    C.modelos.forEach(function (m) {
      h += '<button class="cob-chip' + (filtro === m.id ? ' on' : '') + '" data-m="' + esc(m.id) + '" title="' + esc(m.d) + '">' +
           esc(m.l) + '<small>' + totalModelo(m.id) + '</small></button>';
    });
    chips.innerHTML = h;
    Array.prototype.forEach.call(chips.querySelectorAll('.cob-chip'), function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-m');
        filtro = (v === '' || v === filtro) ? null : v;
        pintarChips(); pintarGrid();
      });
    });
  }

  /* ---------- tarjetas de regional ---------- */
  var grid = $('grid');
  function pintarGrid() {
    grid.innerHTML = '';
    C.regionales.forEach(function (r) {
      var mods = C.modelos.filter(function (m) { return filtro === null || m.id === filtro; });
      var tot = mods.reduce(function (s, m) { return s + (r.c[m.id] || 0); }, 0);

      var card = document.createElement('div');
      card.className = 'cob-card';

      var barra = mods.map(function (m) {
        var n = r.c[m.id] || 0;
        if (!n) return '';
        return '<i style="width:' + (n / tot * 100) + '%;background:' + tono(m.id) + '" title="' +
               esc(m.l) + ': ' + n + '"></i>';
      }).join('');

      var filas = mods.map(function (m) {
        var n = r.c[m.id] || 0;
        return '<button class="cob-mod' + (n ? '' : ' off') + '" data-r="' + esc(r.id) + '" data-m="' + esc(m.id) + '"' +
               (n ? ' title="Abrir la carpeta ' + esc(m.l) + ' de ' + esc(r.l) + ' en SharePoint"' : ' disabled') + '>' +
               '<span class="pt" style="background:' + (n ? tono(m.id) : '#d6e1ea') + '"></span>' +
               '<span class="ml">' + esc(m.l) + '</span>' +
               '<span class="md">' + esc(m.d) + '</span>' +
               '<span class="mn">' + n + '</span>' +
               '<span class="ab">›</span></button>';
      }).join('');

      card.innerHTML =
        '<div class="cob-card-top"><h3>' + esc(r.l) + '</h3>' +
        '<span class="cob-tot">' + tot + '<small>catálogos</small></span></div>' +
        '<div class="cob-bar">' + barra + '</div>' +
        '<div class="cob-mods">' + filas + '</div>' +
        '<div class="cob-dep">' + r.dep.map(function (d) { return '<span>' + esc(d) + '</span>'; }).join('') + '</div>';

      Array.prototype.forEach.call(card.querySelectorAll('.cob-mod:not(.off)'), function (b) {
        b.addEventListener('click', function () {
          abrir(urlCarpeta(b.getAttribute('data-r'), b.getAttribute('data-m')));
        });
      });
      grid.appendChild(card);
    });
  }

  pintarChips();
  pintarGrid();

  /* ---------- criterios ---------- */
  var K = C.criterios;
  $('cri-t').textContent = K.titulo;
  $('cri-i').textContent = K.intro;
  $('cri-sello').textContent = K.borrador;
  $('vars').innerHTML = K.variables.map(function (v) {
    return '<div class="cob-var"><h4><i></i>' + esc(v.t) + '</h4><p>' + esc(v.d) + '</p></div>';
  }).join('');
  $('dec').innerHTML = K.decisiones.map(function (d) {
    return '<div class="cob-d"><b>' + esc(d.t) + '</b><p>' + esc(d.d) + '</p></div>';
  }).join('');
  $('box1').innerHTML = '<h4>' + esc(K.excepcionT) + '</h4><p>' + esc(K.excepcion) + '</p>';
  $('box2').innerHTML = '<h4>' + esc(K.quienT) + '</h4><p>' + esc(K.quien) + '</p>';

  /* ---------- continuidad ---------- */
  var N = C.continuidad;
  $('con-t').textContent = N.titulo;
  $('con-i').textContent = N.intro;
  $('cont').innerHTML = N.items.map(function (it, i) {
    return '<div class="cob-c"><span class="n">' + (i + 1) + '</span><h4>' + esc(it.t) + '</h4><p>' + esc(it.d) + '</p></div>';
  }).join('');
  $('con-nota').innerHTML = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg><span>' + esc(N.nota) + '</span>';

  /* ---------- barra de progreso ---------- */
  var bar = $('bar');
  if (bar) {
    window.addEventListener('scroll', function () {
      var h = document.documentElement;
      bar.style.width = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100) + '%';
    }, { passive: true });
  }

  /* ---------- subnav activa ---------- */
  var enlaces = Array.prototype.slice.call(document.querySelectorAll('.subnav a'));
  var secciones = enlaces.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  window.addEventListener('scroll', function () {
    var y = window.scrollY + 140, act = 0;
    secciones.forEach(function (s, i) { if (s && s.offsetTop <= y) act = i; });
    enlaces.forEach(function (a, i) { a.classList.toggle('on', i === act); });
  }, { passive: true });

  /* ---------- aparición al desplazar ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    Array.prototype.forEach.call(document.querySelectorAll('.rv'), function (n) { io.observe(n); });
  } else {
    Array.prototype.forEach.call(document.querySelectorAll('.rv'), function (n) { n.classList.add('in'); });
  }
})();
