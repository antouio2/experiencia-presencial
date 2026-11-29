/* ============================================================
   COBERTURA TERRITORIAL - CONTENIDO EDITABLE
   Direccion de Experiencia Presencial - Nueva EPS

   Este es el UNICO archivo que hay que tocar para cambiar los
   textos, los datos y los enlaces del modulo de Cobertura.
   Cada vez que lo modifiquen, suban el archivo y cambien el
   numero de version (?v=) en cobertura.html.
   ============================================================ */

window.COB = {

  /* ---------- Encabezado ---------- */
  tagline: "Módulo 3",
  nombre: "Cobertura territorial",
  entrada: "Dónde está el canal presencial, por qué está ahí y cómo se documenta. La consulta de direcciones y horarios para el afiliado vive en la página pública; aquí vive la lectura interna de la red.",

  /* Datos cortos del encabezado. Texto libre. */
  ficha: [
    "8 regionales",
    "28 departamentos",
    "684 catálogos de punto",
    "4 modelos documentados"
  ],

  /* ---------- Enlace a la página pública ---------- */
  publico: {
    titulo: "Oficinas y puntos de atención",
    texto: "El buscador público muestra cada punto en el mapa, su dirección, su horario y cuál es el más cercano a una ubicación. Es la fuente única para esos datos: aquí no se replican, para que nunca existan dos listas que se contradigan.",
    enlace: "https://nuevaeps.com.co/oficinas_y_puntos_de_atencion",
    boton: "Abrir el buscador público"
  },

  /* ---------- Registro visual ---------- */
  registro: {
    titulo: "Registro visual de los puntos",
    intro: "Cada punto de atención tiene un catálogo en PDF con el mismo formato: identificación de la sede y registro fotográfico de fachada, cartelera, sala de espera, módulos de atención y dotación. Los catálogos no se copian aquí; esta página es el índice y cada tarjeta abre la carpeta real en SharePoint.",
    nota: "Las cifras cuentan catálogos documentados, no puntos activos de la red. Un punto sin catálogo no aparece, y un catálogo antiguo sigue contando: sirven para saber qué tan documentada está la red, no como inventario.",

    /* Carpeta raíz del repositorio. Si el repositorio se mueve,
       se cambia AQUÍ y todos los enlaces se recalculan solos. */
    sitio: "https://nuevaeps.sharepoint.com/sites/COORDINACINCANALPRESENCIAL",
    biblioteca: "/sites/COORDINACINCANALPRESENCIAL/Documentos compartidos",
    carpeta: "/sites/COORDINACINCANALPRESENCIAL/Documentos compartidos/General/03. Atención Presencial/REGISTRO FOTOGRÁFICO CANAL PRESENCIAL",

    buscar: "Escriba un municipio y abra la búsqueda",
    buscarAyuda: "La búsqueda se hace sobre el repositorio real, no sobre una copia, así que siempre devuelve lo que hay hoy."
  },

  /* Modelos documentados en el repositorio.
     Si mañana aparece otro modelo, se agrega una línea aquí. */
  modelos: [
    { id:"OAA",   l:"OAA",   d:"Oficina de Atención al Afiliado" },
    { id:"PAA",   l:"PAA",   d:"Punto de Atención al Afiliado" },
    { id:"PAA-R", l:"PAA-R", d:"Punto de Atención Remoto" },
    { id:"PAF",   l:"PAF",   d:"Punto de Atención Funcional" }
  ],

  /* Regionales. "c" son los catálogos por modelo y "dep" los
     departamentos que cubre. Actualizar cuando cambie la red. */
  regionales: [
    { id:"BOGOTA", l:"Bogotá",
      c:{ "OAA":18, "PAA":28, "PAA-R":3, "PAF":18 },
      dep:["Cundinamarca","Bogotá D.C."] },

    { id:"CENTRO ORIENTE", l:"Centro Oriente",
      c:{ "OAA":26, "PAA":105, "PAA-R":0, "PAF":54 },
      dep:["Boyacá","Tolima","Huila","Meta","Caquetá","Putumayo"] },

    { id:"EJE CAFETERO", l:"Eje Cafetero",
      c:{ "OAA":14, "PAA":12, "PAA-R":0, "PAF":26 },
      dep:["Caldas","Quindío","Risaralda","Valle del Cauca"] },

    { id:"NOR OCCIDENTE", l:"Nor Occidente",
      c:{ "OAA":39, "PAA":6, "PAA-R":0, "PAF":22 },
      dep:["Antioquia","Córdoba","Subregión de Urabá"] },

    { id:"NOR ORIENTE", l:"Nor Oriente",
      c:{ "OAA":17, "PAA":33, "PAA-R":0, "PAF":19 },
      dep:["Santander","Norte de Santander","Cesar"] },

    { id:"NORTE", l:"Norte",
      c:{ "OAA":34, "PAA":32, "PAA-R":0, "PAF":48 },
      dep:["Magdalena","Bolívar","Atlántico","Cesar","Sucre"] },

    { id:"SUR OCCIDENTE", l:"Sur Occidente",
      c:{ "OAA":17, "PAA":21, "PAA-R":0, "PAF":27 },
      dep:["Valle del Cauca","Cauca","Nariño"] },

    { id:"ZONAS ESPECIALES", l:"Zonas Especiales",
      c:{ "OAA":21, "PAA":17, "PAA-R":3, "PAF":24 },
      dep:["Chocó","Casanare","La Guajira","Arauca","Guaviare","Putumayo","Vichada","Vaupés"] }
  ],

  /* ---------- Criterios de presencia ---------- */
  criterios: {
    titulo: "Criterios de presencia",
    intro: "Qué se mira para decidir dónde hay un punto y de qué tipo. Este marco está en borrador: recoge la práctica del canal y debe validarse antes de darlo por oficial.",
    borrador: "Borrador para validación. No reemplaza ninguna decisión ya tomada ni ningún lineamiento vigente.",

    variables: [
      { t:"Población afiliada", d:"Cuántos afiliados hay en el municipio y hacia dónde va la cifra: crece, se mantiene o cae." },
      { t:"Dispersión", d:"Si la población está concentrada en la cabecera o repartida en zona rural. Esto cambia el modelo, no solo el tamaño del punto." },
      { t:"Tiempo real de desplazamiento", d:"Cuánto tarda un afiliado en llegar al punto más cercano, medido en horas y en el transporte que existe, no en kilómetros." },
      { t:"Demanda observada", d:"Cuántas atenciones genera hoy ese municipio, así se estén resolviendo en otro punto." },
      { t:"Capacidad del punto vecino", d:"Si el punto cercano ya está saturado, abrir deja de ser opcional." },
      { t:"Condiciones del territorio", d:"Vías, orden público, presencia de comunidades con enfoque diferencial y concertaciones vigentes." },
      { t:"Viabilidad operativa", d:"Si hay inmueble arrendable, conectividad y talento humano disponible en la zona." },
      { t:"Costo por atención", d:"Cuánto cuesta atender con el modelo candidato frente a seguir atendiendo desde otro punto." }
    ],

    decisiones: [
      { t:"Abrir", d:"Hay volumen sostenido suficiente para ocupar al menos un puesto de forma estable y el punto vecino está saturado o queda lejos." },
      { t:"Usar un modelo no permanente", d:"El volumen no sostiene un punto fijo, pero la barrera de acceso es real. Entra una ruta, una jornada o un apoyo en tercero." },
      { t:"Convertir", d:"La demanda dejó de corresponder al modelo: sube y el punto pasa a fijo, baja y pasa a itinerante o remoto." },
      { t:"Trasladar", d:"El inmueble ya no sirve por capacidad, accesibilidad o costo, pero la necesidad territorial sigue vigente." },
      { t:"Cerrar", d:"La demanda desapareció o quedó absorbida por un punto cercano sin aumentar la barrera de acceso para nadie." }
    ],

    excepcionT: "Lo que no se decide por demanda",
    excepcion: "Hay puntos que se mantienen por compromiso contractual, por una orden judicial o por concertación con una comunidad, aunque los números no los sostengan. Reconocerlos de entrada evita que cada análisis de red vuelva a tropezar con ellos.",

    quienT: "Quién decide",
    quien: "Por definir. Dejar escrito de dónde sale la aprobación de cada una de las cinco decisiones es la mitad del valor de este capítulo."
  },

  /* ---------- Continuidad ---------- */
  continuidad: {
    titulo: "Continuidad de la cobertura",
    intro: "Qué pasa con la cobertura cuando un punto sale de operación por una contingencia.",
    items: [
      { t:"Punto de respaldo", d:"Cuál punto asume la atención de otro mientras está fuera de servicio, y a qué distancia queda para el afiliado." },
      { t:"Umbral de activación", d:"A partir de qué momento deja de ser una novedad del día y se activa el respaldo." },
      { t:"Aviso al afiliado", d:"Cómo se le informa al afiliado a dónde debe ir mientras dura la contingencia, y quién actualiza esa información en los canales." },
      { t:"Regreso a la normalidad", d:"Qué tiene que cumplirse para reabrir y quién lo verifica." }
    ],
    nota: "La experiencia de las contingencias ya vividas es el mejor insumo para llenar esta sección: lo que se resolvió sobre la marcha es justo lo que conviene dejar escrito."
  },

  /* Los colores del módulo NO están aquí: se cambian en cobertura.css,
     en el bloque :root del inicio del archivo. */

  /* ---------- Enlace de regreso ---------- */
  volver: "https://nuevaeps.sharepoint.com/sites/EXPERIENCIAPRESENCIAL-GESTIN/SitePages/Home.aspx",
  volverTxt: "Volver al inicio"
};
