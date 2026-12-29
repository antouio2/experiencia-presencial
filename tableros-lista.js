/* ============================================================
   LOS TABLEROS DE LA DIRECCION
   Este es el unico archivo que hay que tocar para cambiar el
   nombre, el orden o el destino de un tablero.

   clave   -> va en el enlace, despues del #   (tableros.html#requerimientos)
   corto   -> lo que se lee en la pestana
   nombre  -> el titulo completo
   url     -> solo si el tablero ya existe; si se deja vacio,
              la vista muestra "en construccion"
   c / t   -> color y tono de la pestana
   ============================================================ */
window.TABLEROS = [
  { clave:'portafolio',     corto:'Portafolio',       nombre:'Tablero de portafolio',                                        url:'tablero-portafolio.html', c:'#8E5BA6', t:'#F7F1FA' },
  { clave:'capacidad',      corto:'Capacidad operativa', nombre:'Tablero de capacidad operativa',                           url:'tablero-capacidad.html', c:'#B04A6E', t:'#FBF0F4' },
  { clave:'requerimientos', corto:'Requerimientos',   nombre:'Tablero de requerimientos',                                    url:'tablero-requerimientos.html', c:'#2E8B8B', t:'#EDF7F7' },
  { clave:'proyectos',      corto:'Proyectos',        nombre:'Tablero de proyectos',                                         url:'tablero-proyectos.html', c:'#C77D2E', t:'#FCF4EA' },
  { clave:'filas',          corto:'Gestión de filas', nombre:'Tablero de control integral del sistema de gestión de filas',  url:'tablero-filas.html', c:'#2F6FA8', t:'#EFF5FB' },
  { clave:'pac',            corto:'PAC',              nombre:'Tablero de PAC: visitas y caracterización de afiliados',     url:'tablero-pac.html', c:'#2A9D8F', t:'#EAF6F4' },
  { clave:'quejas',         corto:'Quejas DEP',          nombre:'Quejas DEP: quejas asociadas al proceso',                              url:'tablero-quejas.html', c:'#C0504D', t:'#FBEFEE' },
  { clave:'mejora',         corto:'Planes de mejora', nombre:'Tablero de planes de mejora',                                  url:'tablero-mejora.html', c:'#6B8E23', t:'#F4F7EC' }
];

window.TABLEROS_VOLVER = 'https://nuevaeps.sharepoint.com/sites/EXPERIENCIAPRESENCIAL-GESTIN/SitePages/Tableros-de-control.aspx';
window.TABLEROS_INICIO = 'https://nuevaeps.sharepoint.com/sites/EXPERIENCIAPRESENCIAL-GESTIN/SitePages/Home.aspx';

/* Pinta la barra de pestanas en cualquier pagina que tenga un
   contenedor con id="tabs". La usan tableros.html y el tablero
   de portafolio, para que la navegacion se vea igual en ambos. */
window.PINTAR_PESTANAS_TABLEROS = function (activa) {
  var t = document.getElementById('tabs');
  if (!t) return;
  t.innerHTML = '';
  window.TABLEROS.forEach(function (b) {
    var yo = (b.clave === activa);
    var a = document.createElement('a');
    a.className = 'tb' + (yo ? ' on' : '');
    a.title = b.nombre;
    /* el que ya existe se abre en su propia pagina; los demas
       se ven dentro de tableros.html */
    a.href = yo ? '#' + b.clave
                : (b.url ? b.url : 'tableros.html#' + b.clave);
    a.style.setProperty('--tc', b.c);
    a.style.setProperty('--tt', b.t);
    a.style.setProperty('--td', b.c);
    a.innerHTML = '<i></i><span></span>';
    a.querySelector('span').textContent = b.corto;
    if (yo) a.setAttribute('aria-current', 'page');
    t.appendChild(a);
  });
  var on = t.querySelector('.tb.on');
  if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
};
