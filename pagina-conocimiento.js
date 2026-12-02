/* ============================================================
   MOTOR DE LA PAGINA DE CONOCIMIENTO
   Direccion de Experiencia Presencial - Nueva EPS

   Una sola pagina con dos universos:
     - subprocesos (4)  ->  #arquitectura #control #operativa #informacion
     - modelos     (6)  ->  #oaa #paf #paa #pod #ait #abt

   Dentro de cada universo solo se navega entre sus hermanos.
   Los textos NO se tocan aqui: siguen en contenido.js y en
   contenido-modelos.js, igual que antes.
   ============================================================ */
(function(){
"use strict";

var $ = function(id){ return document.getElementById(id); };

/* ---------- los dos universos ---------- */
var UNIVERSOS = {
  sub: {
    id:'sub',
    fuente: window.U_SUB,
    img: function(k){ return 'img-' + k + '.jpg'; },
    verbo: 'Ver subproceso',
    tagline: 'Subproceso de la Direccion',
    crumb: 'Mapa de procesos',
    volver: window.U_SUB.VOLVER,
    volverTxt: 'Volver al sitio',
    subnav: ['Que hacemos','En detalle','Paso a paso','Subprocesos'],
    eyeDetalle: 'En detalle',
    eyePasos: 'Paso a paso',
    relTitulo: 'Los cuatro subprocesos',
    relIntro: 'Todos trabajan sobre el mismo modelo de atencion del canal presencial.'
  },
  mod: {
    id:'mod',
    fuente: window.U_MOD,
    img: function(k){ return 'hero-' + k + '.svg'; },
    verbo: 'Ver modelo',
    tagline: 'Modelo de atencion presencial',
    crumb: 'Modelos de atencion',
    volver: window.U_MOD.VOLVER,
    volverTxt: 'Volver a Modelos',
    subnav: ['Que hacemos','Como fluye','Caracteristicas','Otros modelos'],
    eyeDetalle: 'Como fluye',
    eyePasos: 'Caracteristicas',
    relTitulo: 'Los modelos de atencion',
    relIntro: 'Todos operan bajo el mismo modelo de atencion del canal presencial, cada uno ajustado a un tipo de territorio.'
  }
};
/* acentos correctos (se escriben aparte para no depender de la codificacion del bloque anterior) */
UNIVERSOS.sub.tagline  = 'Subproceso de la Direcci\u00f3n';
UNIVERSOS.sub.crumb    = 'Mapa de procesos';
UNIVERSOS.sub.subnav   = ['Qu\u00e9 hacemos','En detalle','Paso a paso','Subprocesos'];
UNIVERSOS.sub.relIntro = 'Todos trabajan sobre el mismo modelo de atenci\u00f3n del canal presencial.';
UNIVERSOS.mod.tagline  = 'Modelo de atenci\u00f3n presencial';
UNIVERSOS.mod.crumb    = 'Modelos de atenci\u00f3n';
UNIVERSOS.mod.subnav   = ['Qu\u00e9 hacemos','C\u00f3mo fluye','Caracter\u00edsticas','Otros modelos'];
UNIVERSOS.mod.relTitulo= 'Los modelos de atenci\u00f3n';
UNIVERSOS.mod.relIntro = 'Todos operan bajo el mismo modelo de atenci\u00f3n del canal presencial, cada uno ajustado a un tipo de territorio.';

/* nombre corto para la pestana: la sigla entre parentesis si la hay */
function corto(n){
  var m = /\(([^)]+)\)\s*$/.exec(n||'');
  return m ? m[1] : n;
}

/* clave -> universo */
var DE = {};
['sub','mod'].forEach(function(u){
  UNIVERSOS[u].fuente.ORDEN.forEach(function(k){ DE[k] = UNIVERSOS[u]; });
});
var INICIAL = UNIVERSOS.sub.fuente.ORDEN[0];

var VSVG = '<svg viewBox="0 0 24 28" fill="#fff"><path d="M12 3a2.9 2.9 0 1 0 0 5.8A2.9 2.9 0 0 0 12 3Z"/>'+
           '<path d="M4.6 11.2h5.1l2.3 7.2 2.3-7.2h5.1L13.4 25c-.5 1.3-2.3 1.3-2.8 0L4.6 11.2Z"/></svg>';
var ICONOS = {
  plano:'<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M3 9h18M9 21V9"/>',
  pin:'<path d="M21 10c0 6-9 12-9 12s-9-6-9-12a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/>',
  ciclo:'<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
  escudo:'<path d="M12 3 20 7v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7Z"/><path d="m9 12 2 2 4-4"/>',
  edificio:'<path d="M3 9 12 3l9 6v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M9 21v-7h6v7"/>',
  pantalla:'<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  personas:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/>',
  chip:'<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3"/>',
  grafica:'<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>'
};


/* ============================================================
   SONIDO  (se construye una sola vez y sobrevive al cambio de pestana)
   ============================================================ */
var CLAVE_SND = INICIAL;
/* ---------- sonido: activo por defecto ---------- */
var SND = (function(){
  var ctx=null, want=true, master=null, started=false;
  var acordes = { arquitectura:[110,165,220], control:[98,147,196], operativa:[123,185,247], informacion:[131,196,262] };
  function build(){
    if(ctx) return;
    ctx = new (window.AudioContext||window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    var pad = ctx.createGain(); pad.gain.value = .045; pad.connect(master);
    (acordes[CLAVE_SND]||[110,165,220]).forEach(function(f,i){
      var o=ctx.createOscillator(), g=ctx.createGain(), l=ctx.createOscillator(), lg=ctx.createGain();
      o.type='sine'; o.frequency.value=f; g.gain.value=.22/(i+1);
      l.type='sine'; l.frequency.value=.05+i*.03; lg.gain.value=.08;
      l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(pad); o.start(); l.start();
    });
  }
  function apply(){
    if(!ctx) return;
    if(ctx.state==='suspended') ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(want?.45:0, ctx.currentTime+.8);
  }
  return {
    unlock:function(){ if(started) return; try{ build(); started=true; apply(); }catch(e){} },
    toggle:function(){ want=!want; try{ build(); started=true; apply(); }catch(e){} return want; },
    blip:function(f,d){
      if(!want||!started||!ctx) return;
      var o=ctx.createOscillator(), g=ctx.createGain();
      o.type='triangle'; o.frequency.value=f; g.gain.value=0; o.connect(g); g.connect(master);
      var t=ctx.currentTime;
      g.gain.linearRampToValueAtTime(.12,t+.012);
      g.gain.exponentialRampToValueAtTime(.0001,t+(d||.2));
      o.start(t); o.stop(t+(d||.2)+.05);
    }
  };
})();
['pointerdown','keydown','wheel','touchstart','scroll'].forEach(function(ev){
  addEventListener(ev, function(){ SND.unlock(); }, {once:true, passive:true});
});
$('snd').addEventListener('click', function(){
  var on = SND.toggle();
  this.setAttribute('aria-pressed', on?'true':'false');
  $('sndtxt').textContent = on?'Sonido':'Silencio';
  if(on) SND.blip(680,.26);
});

/* ============================================================
   RENDER
   ============================================================ */
var ACTUAL = null;

function render(CLAVE){
  var U = DE[CLAVE];
  if(!U) return;
  var F = U.fuente;
  var D = F.CONTENIDO[CLAVE];
  var C = F.COLORES[CLAVE];
  var ORDEN = F.ORDEN;
  if(!D || !C) return;
  ACTUAL = CLAVE; CLAVE_SND = CLAVE;

  /* colores */
  var rs = document.documentElement.style;
  rs.setProperty('--p', C.p); rs.setProperty('--s', C.s);
  rs.setProperty('--a', C.a); rs.setProperty('--deep', C.deep); rs.setProperty('--tint', C.tint);


  /* ---------- cabecera y portada ---------- */
  $('vb').innerHTML = VSVG;
  $('crumb-n').textContent = D.nombre;
  $('h1').textContent = D.nombre;
  $('entrada').textContent = D.entrada;
  document.title = D.nombre + ' · Experiencia Presencial';
  $('volver').href = U.volver;
  $('volver2').href = U.volver;
  $('crumb-sp').href = U.volver;
  $('crumb-sp2').href = U.volver;
  $('hero-pic').style.backgroundImage = 'url("' + U.img(CLAVE) + '")';
  $('ficha').innerHTML = '';
  (D.ficha||[]).forEach(function(f){ var s=document.createElement('span'); s.textContent=f; $('ficha').appendChild(s); });

  $('volver').textContent = U.volverTxt;
  $('crumb-sp2').textContent = U.crumb;
  $('tagline').textContent = U.tagline;

  /* etiquetas que cambian entre universos */
  var sn = document.querySelectorAll('.subnav a:not(#sn-enfoque)');
  U.subnav.forEach(function(t,i){ if(sn[i]) sn[i].textContent = t; });
  $('eye-detalle').textContent = U.eyeDetalle;
  $('eye-pasos').textContent   = U.eyePasos;
  $('rel-t').textContent       = U.relTitulo;
  $('rel-i').textContent       = U.relIntro;

  /* ---------- frentes ---------- */
  (function(){
    var box = $('frentes'); box.innerHTML='';
    D.frentes.forEach(function(f){
      var d = document.createElement('article'); d.className='fr';
      d.innerHTML = '<div class="fr-top"><span class="fr-ico"><svg viewBox="0 0 24 24">'+(ICONOS[f.icono]||ICONOS.plano)+
        '</svg></span><h3></h3><span class="fr-mas">+</span></div><div class="fr-body"><p></p></div>';
      d.querySelector('h3').textContent = f.t;
      d.querySelector('p').textContent = f.d;
      var b = d.querySelector('.fr-body');
      d.addEventListener('click', function(){
        var open = d.classList.contains('open');
        [].slice.call(box.children).forEach(function(c){ c.classList.remove('open'); c.querySelector('.fr-body').style.maxHeight=0; });
        if(!open){ d.classList.add('open'); b.style.maxHeight = b.scrollHeight+'px'; SND.blip(520,.15); }
        else SND.blip(330,.13);
      });
      box.appendChild(d);
    });
  })();

  /* ---------- pasos ---------- */
  (function(){
    $('pasos-t').textContent = D.pasosTitulo;
    $('pasos-i').textContent = D.pasosIntro;
    var g = $('pasos'); g.innerHTML='';
    D.pasos.forEach(function(s,i){
      var d = document.createElement('div'); d.className='paso';
      d.innerHTML = '<span class="pnum">'+(i+1)+'</span><h4></h4><p></p>';
      d.querySelector('h4').textContent = s.t;
      d.querySelector('p').textContent = s.d;
      g.appendChild(d);
    });
  })();

  /* ---------- graficos ---------- */
  var GRIS='#ccdceb', TXT='#44607b';
  function punto(x,y,r,col,act,disc){
    var s='<g>';
    if(act) s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+col+'" stroke-width="2">'+
      '<animate attributeName="r" values="'+r+';'+(r*2.4)+';'+r+'" dur="2.4s" repeatCount="indefinite"/>'+
      '<animate attributeName="opacity" values=".8;0;.8" dur="2.4s" repeatCount="indefinite"/></circle>';
    s+='<circle cx="'+x+'" cy="'+y+'" r="'+(act?r:r*.74)+'" fill="'+(act?col:'#fff')+'" stroke="'+(act?col:GRIS)+'" stroke-width="2"'+(disc?' stroke-dasharray="3 3"':'')+'/>';
    s+='<circle cx="'+x+'" cy="'+y+'" r="'+(act?r*.36:r*.24)+'" fill="'+(act?'#fff':col)+'"/></g>';
    return s;
  }
  function edificio(k){
    var W='#fff', M={
     'OAA':'<rect x="16" y="26" width="118" height="66" rx="8" fill="'+C.p+'"/><rect x="16" y="26" width="118" height="16" rx="8" fill="'+C.s+'"/>'+
       '<rect x="28" y="52" width="24" height="18" rx="3" fill="'+W+'"/><rect x="60" y="52" width="24" height="18" rx="3" fill="'+W+'"/><rect x="92" y="52" width="24" height="18" rx="3" fill="'+W+'"/>'+
       '<rect x="62" y="74" width="26" height="18" rx="2" fill="'+C.a+'"/>',
     'PAF':'<rect x="30" y="38" width="90" height="54" rx="8" fill="'+C.p+'"/><path d="M22 40 L75 18 L128 40 Z" fill="'+C.s+'"/>'+
       '<rect x="44" y="56" width="26" height="18" rx="3" fill="'+W+'"/><rect x="82" y="56" width="22" height="36" rx="3" fill="'+C.a+'"/>',
     'PAA':'<rect x="30" y="46" width="90" height="46" rx="8" fill="'+C.p+'"/><rect x="30" y="46" width="90" height="12" rx="6" fill="'+C.s+'"/>'+
       '<rect x="42" y="64" width="26" height="16" rx="3" fill="'+W+'"/><rect x="80" y="64" width="26" height="28" rx="3" fill="'+C.a+'"/>',
     'PAA-R':'<rect x="26" y="42" width="98" height="50" rx="8" fill="'+C.p+'"/><rect x="26" y="42" width="98" height="12" rx="6" fill="'+C.s+'"/>'+
       '<rect x="38" y="62" width="26" height="18" rx="3" fill="'+W+'"/><rect x="72" y="62" width="26" height="18" rx="3" fill="'+W+'"/>'+
       '<circle cx="112" cy="36" r="13" fill="'+C.a+'"/><path d="M106 36 l4 4 8-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
     'POD':'<rect x="18" y="46" width="54" height="46" rx="7" fill="'+GRIS+'"/><rect x="78" y="34" width="54" height="58" rx="7" fill="'+C.p+'"/>'+
       '<rect x="90" y="50" width="30" height="20" rx="3" fill="'+W+'"/><rect x="96" y="74" width="18" height="18" rx="2" fill="'+C.a+'"/>'+
       '<path d="M32 62 h26" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M32 74 h18" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
     'A-IT':'<circle cx="58" cy="38" r="13" fill="'+C.s+'"/><path d="M44 92 Q58 58 72 92 Z" fill="'+C.p+'"/>'+
       '<rect x="80" y="52" width="28" height="30" rx="6" fill="'+C.a+'"/><path d="M80 61 h28" stroke="#fff" stroke-width="2.4"/>'+
       '<path d="M18 92 q20 -10 40 0" stroke="'+GRIS+'" stroke-width="3" fill="none" stroke-dasharray="5 5"/>',
     'AB-T':'<path d="M20 86 q24 -26 50 -8 q26 18 52 -10" stroke="'+GRIS+'" stroke-width="3" fill="none" stroke-dasharray="5 5"/>'+
       '<rect x="52" y="32" width="44" height="32" rx="6" fill="'+C.p+'"/><rect x="60" y="40" width="28" height="16" rx="2" fill="'+W+'"/>'+
       '<circle cx="30" cy="70" r="9" fill="'+C.s+'"/><circle cx="118" cy="66" r="9" fill="'+C.a+'"/>'
    };
    return M[k]||'';
  }
  function GRAFICO(i){
    var it=D.items[i], n=D.items.length, s;
    if(D.grafico==='mapa'){
      var pos=[[74,30],[36,56],[104,54],[60,86],[112,90],[26,96],[88,118]];
      s='<svg viewBox="0 0 290 176">';
      s+='<defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+C.s+'" stop-opacity=".34"/><stop offset="1" stop-color="'+C.p+'" stop-opacity=".12"/></linearGradient></defs>';
      s+='<g transform="translate(0,6) scale(0.86)">';
      s+='<path d="M60 10 Q116 2 138 26 Q156 50 142 82 Q126 122 88 128 Q46 132 26 100 Q10 70 28 40 Q40 20 60 10 Z" fill="url(#lg)" stroke="'+C.p+'" stroke-width="1.6" stroke-dasharray="7 7" stroke-opacity=".45"/>';
      pos.forEach(function(p,k){ if(k>=n) return;
        s+='<line x1="'+pos[0][0]+'" y1="'+pos[0][1]+'" x2="'+p[0]+'" y2="'+p[1]+'" stroke="'+(k===i?C.a:GRIS)+'" stroke-width="'+(k===i?2:1.2)+'" stroke-dasharray="3 4"/>'; });
      pos.forEach(function(p,k){ if(k>=n) return; s+=punto(p[0],p[1],8,k===i?C.a:C.p,k===i,D.items[k].tipo==='No tradicional'); });
      s+='</g>';
      s+='<g transform="translate(136,16)"><rect x="-4" y="-6" width="156" height="126" rx="12" fill="#fff" stroke="'+GRIS+'"/>'+edificio(it.t)+
         '<text x="74" y="108" font-size="12.5" font-weight="700" text-anchor="middle" fill="'+C.deep+'">'+it.t+'</text></g>';
      s+='<g transform="translate(2,168)"><circle cx="6" cy="-3" r="5" fill="'+C.p+'"/><text x="16" y="1" font-size="9" fill="'+TXT+'">Tradicional</text>'+
         '<circle cx="86" cy="-3" r="5" fill="#fff" stroke="'+C.p+'" stroke-width="2" stroke-dasharray="3 3"/><text x="96" y="1" font-size="9" fill="'+TXT+'">No tradicional</text></g>';
      return s+'</svg>';
    }
    if(D.grafico==='ciclo'){
      var R=56,cx=96,cy=86; s='<svg viewBox="0 0 290 180">';
      s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="none" stroke="'+GRIS+'" stroke-width="1.6" stroke-dasharray="4 7"/>';
      s+='<circle cx="'+cx+'" cy="'+(cy-R)+'" r="5" fill="'+C.a+'"><animateTransform attributeName="transform" type="rotate" from="0 '+cx+' '+cy+'" to="360 '+cx+' '+cy+'" dur="7s" repeatCount="indefinite"/></circle>';
      for(var k=0;k<n;k++){
        var ang=(-90+k*360/n)*Math.PI/180, X=cx+R*Math.cos(ang), Y=cy+R*Math.sin(ang), act=(k===i);
        s+='<circle cx="'+X+'" cy="'+Y+'" r="'+(act?16:10)+'" fill="'+(act?C.p:'#fff')+'" stroke="'+(act?C.p:GRIS)+'" stroke-width="2"/>';
        s+='<text x="'+X+'" y="'+(Y+4)+'" font-size="10.5" font-weight="700" text-anchor="middle" fill="'+(act?'#fff':TXT)+'">'+(k+1)+'</text>';
        if(act) s+='<circle cx="'+X+'" cy="'+Y+'" r="16" fill="none" stroke="'+C.a+'" stroke-width="2"><animate attributeName="r" values="16;29;16" dur="2.2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0;.8" dur="2.2s" repeatCount="indefinite"/></circle>';
      }
      for(var L=0;L<3;L++){ var on=(i>=L*2);
        s+='<rect x="'+(cx-28)+'" y="'+(cy-18+L*14)+'" width="56" height="10" rx="4" fill="'+(on?(L%2?C.a:C.p):GRIS)+'"/>'; }
      s+='<g transform="translate(196,26)"><rect x="0" y="0" width="92" height="122" rx="12" fill="#fff" stroke="'+GRIS+'"/>';
      s+='<text x="46" y="22" font-size="9" letter-spacing="1.6" text-anchor="middle" font-weight="700" fill="'+TXT+'">MODELO</text>';
      for(var m=0;m<4;m++){ var on2=((i+1)>=m);
        s+='<rect x="13" y="'+(33+m*20)+'" width="66" height="12" rx="4" fill="'+(on2?(m%2?C.s:C.p):GRIS)+'"/>'; }
      s+='<circle cx="46" cy="112" r="4.5" fill="'+C.a+'"><animate attributeName="opacity" values="1;.2;1" dur="1.6s" repeatCount="indefinite"/></circle></g>';
      return s+'</svg>';
    }
    if(D.grafico==='jornada'){
      s='<svg viewBox="0 0 290 180">';
      s+='<rect x="8" y="30" width="198" height="116" rx="12" fill="#fff" stroke="'+GRIS+'"/>';
      s+='<rect x="8" y="30" width="198" height="18" rx="12" fill="'+C.p+'"/>';
      s+='<rect x="20" y="58" width="50" height="78" rx="7" fill="'+(i===0?C.a:GRIS)+'"/>';
      s+='<text x="45" y="100" font-size="9.5" text-anchor="middle" fill="#fff" font-weight="700">puerta</text>';
      s+='<rect x="136" y="80" width="62" height="34" rx="7" fill="'+C.p+'"/><text x="167" y="101" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">ventanilla</text>';
      s+='<rect x="136" y="54" width="62" height="19" rx="5" fill="'+(i>=1?C.a:GRIS)+'"/>';
      s+='<text x="167" y="68" font-size="10.5" font-weight="700" text-anchor="middle" fill="#fff">'+(i>=1?('A-0'+(i+2)):'--')+'</text>';
      for(var q=0;q<4;q++){ var dl=(q*0.6).toFixed(2);
        s+='<circle r="5.5" opacity="0" fill="'+(i===1?C.a:C.s)+'">'+
           '<animateMotion dur="3.4s" begin="'+dl+'s" repeatCount="indefinite" path="M84 122 L110 122 L110 98 L132 98"/>'+
           '<animate attributeName="opacity" values="0;1;1;0" dur="3.4s" begin="'+dl+'s" repeatCount="indefinite"/></circle>'; }
      if(i===2) s+='<g><circle cx="190" cy="42" r="10" fill="#e0443f"><animate attributeName="r" values="10;14;10" dur="1s" repeatCount="indefinite"/></circle><text x="190" y="46" font-size="13" font-weight="700" text-anchor="middle" fill="#fff">!</text></g>';
      if(i===3) s+='<g transform="translate(216,54)"><rect x="0" y="0" width="64" height="82" rx="8" fill="#fff" stroke="'+GRIS+'"/>'+
        '<rect x="10" y="14" width="44" height="5" rx="2" fill="'+C.p+'"/><rect x="10" y="27" width="34" height="5" rx="2" fill="'+GRIS+'"/><rect x="10" y="40" width="40" height="5" rx="2" fill="'+GRIS+'"/>'+
        '<rect x="10" y="56" width="28" height="14" rx="4" fill="'+C.a+'"/></g>';
      s+='<circle cx="232" cy="22" r="15" fill="#fff" stroke="'+C.p+'" stroke-width="2"/>';
      s+='<line x1="232" y1="22" x2="232" y2="13" stroke="'+C.deep+'" stroke-width="2" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0 232 22" to="360 232 22" dur="'+(6+i*2)+'s" repeatCount="indefinite"/></line>';
      s+='<line x1="232" y1="22" x2="240" y2="22" stroke="'+C.a+'" stroke-width="2" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0 232 22" to="360 232 22" dur="2s" repeatCount="indefinite"/></line>';
      return s+'</svg>';
    }
    s='<svg viewBox="0 0 290 172">';
    var et=[[34,'capturar'],[106,'ordenar'],[178,'analizar'],[250,'decidir']];
    s+='<line x1="34" y1="48" x2="250" y2="48" stroke="'+GRIS+'" stroke-width="2.4"/>';
    s+='<line x1="34" y1="48" x2="'+et[i][0]+'" y2="48" stroke="'+C.p+'" stroke-width="3.4"/>';
    et.forEach(function(x,k){ var act=(k===i), done=(k<i);
      s+='<circle cx="'+x[0]+'" cy="48" r="'+(act?14:8)+'" fill="'+(act?C.a:(done?C.p:'#fff'))+'" stroke="'+(act?C.a:(done?C.p:GRIS))+'" stroke-width="2"/>';
      if(act) s+='<circle cx="'+x[0]+'" cy="48" r="14" fill="none" stroke="'+C.a+'" stroke-width="2"><animate attributeName="r" values="14;25;14" dur="2.2s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0;.8" dur="2.2s" repeatCount="indefinite"/></circle>';
      s+='<text x="'+x[0]+'" y="'+(act?78:75)+'" font-size="9.5" text-anchor="middle" fill="'+(act?C.deep:TXT)+'" font-weight="'+(act?700:500)+'">'+x[1]+'</text>'; });
    for(var z=0;z<5;z++)
      s+='<circle r="4" opacity="0" fill="'+C.s+'"><animateMotion dur="2.8s" begin="'+(z*0.5).toFixed(2)+'s" repeatCount="indefinite" path="M34 48 L250 48"/><animate attributeName="opacity" values="0;1;1;0" dur="2.8s" begin="'+(z*0.5).toFixed(2)+'s" repeatCount="indefinite"/></circle>';
    s+='<rect x="26" y="96" width="238" height="66" rx="11" fill="#fff" stroke="'+GRIS+'"/>';
    var hs=[[13,23,17,28,20],[18,27,24,32,23],[24,34,30,40,35],[29,41,36,46,42]][i];
    hs.forEach(function(v,k){ var X=48+k*40;
      s+='<rect x="'+X+'" y="'+(150-v)+'" width="19" height="'+v+'" rx="5" fill="'+(k%2?C.s:C.p)+'">'+
         '<animate attributeName="height" from="0" to="'+v+'" dur=".9s" fill="freeze"/><animate attributeName="y" from="150" to="'+(150-v)+'" dur=".9s" fill="freeze"/></rect>'; });
    s+='<polyline points="'+hs.map(function(v,k){ return (57.5+k*40)+','+(150-v-7); }).join(' ')+
       '" fill="none" stroke="'+C.a+'" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="300" stroke-dashoffset="300"><animate attributeName="stroke-dashoffset" to="0" dur="1.1s" fill="freeze"/></polyline>';
    return s+'</svg>';
  }

  /* ---------- panel de detalle ---------- */
  (function(){
    $('det-t').textContent = D.detalleTitulo;
    $('det-i').textContent = D.detalleIntro;
    var lista=$('plist'), cuerpo=$('pbody'); lista.innerHTML=''; cuerpo.innerHTML='';
    function pinta(i){
      var it = D.items[i];
      cuerpo.innerHTML =
        '<div><h3></h3><div class="psub"></div><div class="pkind"></div><p class="pd"></p><div class="ptags"></div></div>'+
        '<div class="pviz"></div>';
      cuerpo.querySelector('h3').textContent = it.t;
      var sub = cuerpo.querySelector('.psub');
      if(it.sub){ sub.textContent = it.sub; } else { sub.remove(); }
      var kind = cuerpo.querySelector('.pkind');
      if(it.tipo){ kind.textContent = it.tipo; } else { kind.remove(); }
      cuerpo.querySelector('.pd').textContent = it.d;
      var tg = cuerpo.querySelector('.ptags');
      (it.etiquetas||[]).forEach(function(t){ var e=document.createElement('span'); e.textContent=t; tg.appendChild(e); });
      cuerpo.querySelector('.pviz').innerHTML = GRAFICO(i);
      cuerpo.classList.remove('fade'); void cuerpo.offsetWidth; cuerpo.classList.add('fade');
      [].slice.call(lista.children).forEach(function(b,k){ b.classList.toggle('on', k===i); });
    }
    D.items.forEach(function(it,i){
      var b=document.createElement('button');
      b.innerHTML='<span class="pn"></span><span class="ps"></span>';
      b.querySelector('.pn').textContent = it.t;
      b.querySelector('.ps').textContent = it.sub || it.tipo || ('Etapa '+(i+1));
      b.addEventListener('click', function(){ pinta(i); SND.blip(600+i*45,.16); });
      b.addEventListener('pointerenter', function(){ SND.blip(900,.04); });
      lista.appendChild(b);
    });
    pinta(0);
  })();

  /* ---------- relacionados ---------- */
  (function(){
    var g=$('rel'); g.innerHTML='';
    ORDEN.forEach(function(k){
      var o = F.CONTENIDO[k], col = F.COLORES[k].p, yo = (k===CLAVE);
      var a = document.createElement(yo?'div':'a');
      a.className = 'rl' + (yo?' me':'');
      a.style.setProperty('--c', col);
      if(!yo) a.href = '#' + k;
      a.innerHTML = '<div class="rt"></div><div class="rd"></div><span class="rm"></span>';
      a.querySelector('.rt').textContent = o.nombre;
      a.querySelector('.rd').textContent = o.resumen;
      a.querySelector('.rm').textContent = yo ? 'Estás aquí' : U.verbo;
      if(!yo){
        a.addEventListener('pointerenter', function(){ SND.blip(760,.05); });
        a.addEventListener('click', function(){ SND.blip(520,.18); });
      }
      g.appendChild(a);
    });
  })();

  /* ---------- pestanas: solo los hermanos del universo actual ---------- */
  (function(){
    var t = $('tabs'); t.innerHTML = '';
    ORDEN.forEach(function(k){
      var o = F.CONTENIDO[k], col = F.COLORES[k], yo = (k===CLAVE);
      var a = document.createElement('a');
      a.className = 'tb' + (yo?' on':'');
      a.href = '#' + k;
      a.style.setProperty('--tc', col.p);
      a.style.setProperty('--tt', col.tint);
      a.style.setProperty('--td', col.deep);
      a.innerHTML = '<i></i><span></span>';
      a.querySelector('span').textContent = corto(o.nombre);
      a.title = o.nombre;
      if(yo) a.setAttribute('aria-current','page');
      t.appendChild(a);
    });
    /* acceso discreto al otro universo, por si solo se conserva un enlace */
    var otro = (U.id==='sub') ? UNIVERSOS.mod : UNIVERSOS.sub;
    var salto = document.createElement('a');
    salto.className = 'tb-salto';
    salto.href = '#' + otro.fuente.ORDEN[0];
    salto.textContent = (U.id==='sub') ? 'Ir a modelos de atenci\u00f3n \u2192' : 'Ir a subprocesos \u2192';
    t.appendChild(salto);
    var on = t.querySelector('.tb.on');
    if(on && on.scrollIntoView) on.scrollIntoView({block:'nearest', inline:'nearest'});
  })();

  /* ---------- enfoque diferencial: solo en los modelos ---------- */
  (function(){
    var E = (U.id==='mod') ? F.ENFOQUE : null;
    $('enfoque').hidden = !E;
    $('sn-enfoque').hidden = !E;
    if(!E) return;
    $('enf-t').textContent = E.titulo;
    $('enf-i').textContent = E.intro;
    var g = $('enf-grid'); g.innerHTML = '';
    (E.puntos||[]).forEach(function(p){
      var d = document.createElement('article'); d.className = 'enf';
      d.innerHTML = '<span class="enf-ico"><svg viewBox="0 0 24 24">'+(ICONOS[p.icono]||ICONOS.personas)+'</svg></span>'+
                    '<h3></h3><p></p>'+(p.norma?'<small></small>':'');
      d.querySelector('h3').textContent = p.t;
      d.querySelector('p').textContent = p.d;
      if(p.norma) d.querySelector('small').textContent = p.norma;
      g.appendChild(d);
    });
    var pr = $('enf-prin'); pr.innerHTML = '';
    (E.principios||[]).forEach(function(t){ var s=document.createElement('i'); s.textContent=t; pr.appendChild(s); });
    pr.parentNode.hidden = !(E.principios||[]).length;
    $('enf-cierre').textContent = E.cierre || '';
    $('enf-fuente').textContent = E.fuente ? 'Fuente: ' + E.fuente : '';
  })();

  document.body.setAttribute('data-uni', U.id);
}

/* ============================================================
   RUTA POR #ancla
   ============================================================ */
function clave(){
  var h = (location.hash||'').replace('#','');
  return DE[h] ? h : null;
}
function ir(){
  var k = clave();
  if(k && k !== ACTUAL){
    render(k);
    window.scrollTo(0,0);
  } else if(!ACTUAL){
    render(INICIAL);
  }
}
addEventListener('hashchange', ir);
render(clave() || INICIAL);

/* ---------- barra de progreso y subnav ---------- */
(function(){
  var bar=$('bar'), links=[].slice.call(document.querySelectorAll('.subnav a'));
  var secs = links.map(function(a){ return document.querySelector(a.getAttribute('href')); });
  addEventListener('scroll', function(){
    var s=scrollY, m=document.body.scrollHeight-innerHeight;
    bar.style.width = (m>0 ? (s/m*100) : 0) + '%';
    var cur=0;
    secs.forEach(function(el,i){ if(el && !el.hidden && el.getBoundingClientRect().top <= 140) cur=i; });
    links.forEach(function(a,i){ a.classList.toggle('on', i===cur); });
  }, {passive:true});
})();

/* ---------- revelado ---------- */
var io = new IntersectionObserver(function(es){
  es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
}, {threshold:.1});
[].slice.call(document.querySelectorAll('.rv')).forEach(function(e){ io.observe(e); });
})();
