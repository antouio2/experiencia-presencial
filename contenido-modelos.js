/* ============================================================
   CONTENIDO DE LAS PAGINAS DE MODELOS DE ATENCION
   Direccion de Experiencia Presencial - Nueva EPS

   Mismo motor que las paginas de subproceso (pagina.js, estilos.css).
   Este archivo reemplaza a contenido.js solo en las paginas de modelos.
   ============================================================ */

window.CONTENIDO = {

/* ---------------------------------------------------------- */
"oaa": {
  nombre: "Oficina de Atención al Afiliado (OAA)",
  resumen: "Oficina física con capacidad resolutiva en ciudades grandes.",
  entrada: "Espacio físico destinado a brindar orientación, atención y apoyo presencial a los afiliados, con capacidad para gestionar necesidades administrativas y apoyar la atención de otros puntos del territorio.",
  ficha: ["Tradicional", "Ciudades grandes", "Más de 10.000 afiliados"],

  frentes: [
    { t: "Orientación y gestión directa", icono: "edificio",
      d: "Orienta a los afiliados en sus trámites y requerimientos, atiende sus necesidades administrativas de manera presencial y gestiona solicitudes dentro del alcance de la oficina." },
    { t: "Apoyo a la red de puntos", icono: "personas",
      d: "Apoya a los PAA sin capacidad resolutiva presencial y articula la atención con ellos, canalizando hacia la OAA las necesidades que requieren una gestión adicional." },
    { t: "Autogestión y canales digitales", icono: "pantalla",
      d: "Facilita la autogestión mediante canales digitales, realiza consultas a través de herramientas digitales y acompaña al afiliado en el uso de los servicios disponibles." }
  ],

  pasosTitulo: "Características particulares",
  pasosIntro: "Así está dispuesta la oficina para sostener la atención presencial todos los días.",
  pasos: [
    { t: "Atención presencial", d: "Atención presencial al afiliado." },
    { t: "Puestos según demanda", d: "Puestos de atención según la demanda." },
    { t: "Equipamiento tecnológico", d: "Equipamiento tecnológico para la gestión." },
    { t: "Capacidad adecuada", d: "Capacidad de atención adecuada." },
    { t: "Sala de espera", d: "Sala de espera disponible." },
    { t: "Accesibilidad", d: "Accesibilidad para personas con discapacidad." },
    { t: "Apoyo operativo", d: "Espacios de apoyo operativo." },
    { t: "Archivo documental", d: "Archivo y almacenamiento documental." },
    { t: "Confort ambiental", d: "Condiciones de confort ambiental." },
    { t: "Jornada completa", d: "Atención en jornada completa." },
    { t: "Infraestructura adaptada", d: "Infraestructura adaptada al territorio." },
    { t: "Ciudades grandes", d: "Ubicadas en ciudades grandes (epicentro de atención)." },
    { t: "Dimensionamiento", d: "Población superior a 10.000 afiliados." }
  ],

  detalleTitulo: "Cómo fluye la atención",
  detalleIntro: "De la llegada del afiliado a la resolución o canalización de su necesidad.",
  grafico: "ciclo",
  items: [
    { t: "Recepción y orientación", d: "El afiliado llega a la oficina y recibe orientación sobre sus trámites y requerimientos." },
    { t: "Gestión presencial", d: "Se atienden sus necesidades administrativas y se gestionan las solicitudes dentro del alcance de la OAA." },
    { t: "Resolución o articulación", d: "Lo que está al alcance de la oficina se resuelve allí mismo; lo demás se articula con los PAA o se canaliza para una gestión adicional." },
    { t: "Acompañamiento digital", d: "Se acompaña al afiliado en el uso de canales y servicios digitales para su autogestión futura." }
  ]
},

/* ---------------------------------------------------------- */
"paf": {
  nombre: "Punto de Atención Funcional (PAF)",
  resumen: "Punto de referencia zonal en ciudades intermedias.",
  entrada: "Espacio físico destinado a brindar orientación, atención y apoyo presencial a los afiliados, con capacidad para gestionar requerimientos administrativos y apoyar la atención de otros puntos del territorio. Se ubica principalmente en ciudades intermedias o municipios estratégicos que funcionan como centro de referencia para otros municipios de la zona.",
  ficha: ["Tradicional", "Ciudades intermedias", "5.000 a 10.000 afiliados"],

  frentes: [
    { t: "Atención y orientación", icono: "edificio",
      d: "Atiende las consultas de los afiliados y los orienta sobre trámites y servicios, informando sobre la oferta disponible en el punto." },
    { t: "Gestión de requerimientos", icono: "chip",
      d: "Gestiona requerimientos administrativos y facilita el acceso a servicios de salud y administrativos, resolviendo lo que está dentro de su capacidad operativa." },
    { t: "Referente de su zona", icono: "pin",
      d: "Articula la gestión con otros procesos cuando es necesario, garantizando la atención integral de las necesidades del afiliado como centro de referencia de su zona." }
  ],

  pasosTitulo: "Características particulares",
  pasosIntro: "La dotación y el alcance con los que opera un PAF en una ciudad intermedia.",
  pasos: [
    { t: "Ciudades medianas", d: "Atención presencial en ciudades medianas." },
    { t: "Capacidad 5.000–10.000", d: "Capacidad para 5.000 a 10.000 afiliados." },
    { t: "Dotación completa", d: "Puesto de atención con dotación completa." },
    { t: "Equipamiento tecnológico", d: "Equipamiento tecnológico disponible." },
    { t: "Internet permanente", d: "Conexión permanente a internet." },
    { t: "Sala de espera", d: "Sala de espera para usuarios." },
    { t: "Acceso inclusivo", d: "Acceso inclusivo y seguro." },
    { t: "Gestión documental", d: "Espacio para gestión documental." },
    { t: "Soporte operativo", d: "Áreas básicas de soporte operativo." },
    { t: "Confort ambiental", d: "Confort ambiental según el clima." },
    { t: "Atención continua", d: "Disponibilidad de atención continua." },
    { t: "Capacidad ajustada", d: "Capacidad ajustada a la demanda local." }
  ],

  detalleTitulo: "Cómo fluye la atención",
  detalleIntro: "El recorrido del afiliado en un punto que actúa como referente de su zona.",
  grafico: "ciclo",
  items: [
    { t: "Llegada y consulta", d: "El afiliado llega al PAF y plantea su consulta o necesidad." },
    { t: "Orientación sobre la oferta", d: "El asesor lo orienta sobre los trámites, servicios y la oferta disponible en el punto." },
    { t: "Gestión y resolución", d: "Se gestiona el requerimiento y se resuelve dentro de la capacidad operativa del punto." },
    { t: "Articulación zonal", d: "Cuando el caso lo requiere, se articula con otros procesos o puntos de la zona para completar la atención." }
  ]
},

/* ---------------------------------------------------------- */
"paa": {
  nombre: "Puntos de Atención al Afiliado (PAA y PAA-R)",
  resumen: "Atención en territorio disperso; evoluciona a PAA-R.",
  entrada: "Modelo de atención presencial orientado a acercar los servicios de Nueva EPS a territorios dispersos o de difícil acceso, facilitando la atención, orientación y acompañamiento a los afiliados. Dependiendo de las características de operación, estos puntos pueden evolucionar a PAA-R, ampliando su capacidad resolutiva y de respuesta.",
  ficha: ["Tradicional", "Territorio disperso", "PAA evoluciona a PAA-R"],

  frentes: [
    { t: "Orientación y acceso", icono: "pin",
      d: "Orienta a los afiliados en trámites y requerimientos, brinda información sobre servicios y cobertura, y facilita el acceso a los servicios de Nueva EPS en el territorio." },
    { t: "Gestión y trazabilidad", icono: "chip",
      d: "Gestiona solicitudes administrativas y operativas, registra y canaliza los requerimientos de los afiliados y mantiene la trazabilidad de cada solicitud atendida." },
    { t: "Evolución hacia PAA-R", icono: "ciclo",
      d: "Según su operación, un punto puede ampliar su capacidad resolutiva y convertirse en PAA-R, resolviendo un mayor número de solicitudes y fortaleciendo el acompañamiento al afiliado." }
  ],

  pasosTitulo: "Características particulares",
  pasosIntro: "Qué distingue a estos puntos y qué cambia cuando un PAA evoluciona a PAA-R.",
  pasos: [
    { t: "Gestión de requerimientos", d: "Atención presencial orientada a la gestión de requerimientos." },
    { t: "Municipios priorizados", d: "Operación en municipios con necesidades específicas." },
    { t: "Cobertura territorial", d: "Cobertura ajustada a las condiciones del territorio." },
    { t: "Articulación con la red", d: "Articulación con otros puntos y canales de atención." },
    { t: "Acceso oportuno", d: "Apoyo al acceso oportuno de los afiliados a los servicios." },
    { t: "Seguimiento de solicitudes", d: "Seguimiento y registro de solicitudes atendidas." },
    { t: "Modelo adaptable", d: "Modelo adaptable según la capacidad instalada." },
    { t: "Mayor resolución (PAA-R)", d: "Los PAA-R cuentan con mayor capacidad resolutiva." },
    { t: "Más solicitudes resueltas", d: "Permiten resolver un mayor número de solicitudes." },
    { t: "Primer contacto efectivo", d: "Favorecen la atención efectiva durante el primer contacto." }
  ],

  detalleTitulo: "Cómo fluye la atención",
  detalleIntro: "El recorrido típico de un afiliado en un PAA, y lo que cambia cuando el punto opera como PAA-R.",
  grafico: "ciclo",
  items: [
    { t: "Llegada y orientación", d: "El afiliado llega al punto y recibe orientación sobre trámites, servicios y cobertura disponible." },
    { t: "Registro y gestión", d: "Se registra y gestiona la solicitud, manteniendo su trazabilidad dentro del proceso." },
    { t: "Resolución según capacidad", d: "La solicitud se resuelve de acuerdo con la capacidad instalada del punto en ese momento." },
    { t: "Evolución a PAA-R", d: "Cuando el punto amplía su capacidad resolutiva, pasa a operar como PAA-R y resuelve un mayor número de casos en el primer contacto." }
  ]
},

/* ---------------------------------------------------------- */
"pod": {
  nombre: "Punto de Operación Descentralizado (POD)",
  resumen: "Atención en espacios facilitados por terceros.",
  entrada: "Modalidad de atención presencial que permite a Nueva EPS acercar sus servicios a los afiliados mediante espacios facilitados por terceros, como prestadores de servicios de salud, alcaldías, secretarías de salud u otras entidades del territorio, ampliando la cobertura y la presencia institucional sin requerir una sede propia.",
  ficha: ["No tradicional", "Espacio de terceros", "Sin sede propia"],

  frentes: [
    { t: "Presencia en el territorio", icono: "edificio",
      d: "Acerca la atención a municipios sin presencia física de Nueva EPS y acerca los servicios a poblaciones priorizadas, reduciendo los desplazamientos de los afiliados." },
    { t: "Orientación y gestión", icono: "personas",
      d: "Brinda orientación y acompañamiento a los afiliados, gestiona solicitudes relacionadas con la atención en salud y facilita trámites administrativos y de servicio." },
    { t: "Complemento a la red existente", icono: "escudo",
      d: "Complementa la capacidad de atención de los puntos existentes y fortalece la presencia institucional facilitando la atención cerca de prestadores estratégicos." }
  ],

  pasosTitulo: "Características particulares",
  pasosIntro: "Cómo opera un POD al apoyarse en infraestructura que no es propia de Nueva EPS.",
  pasos: [
    { t: "Infraestructura de terceros", d: "Utiliza infraestructura facilitada por terceros." },
    { t: "Implementación flexible", d: "Permite una implementación flexible según el territorio." },
    { t: "Operación permanente o periódica", d: "Puede operar de manera permanente o periódica." },
    { t: "Aprovechamiento de espacios", d: "Aprovecha espacios físicos ya disponibles en el territorio." },
    { t: "Sin oficina propia", d: "No requiere una oficina propia de Nueva EPS." },
    { t: "Zonas con necesidades específicas", d: "Acerca la atención a zonas con necesidades específicas." },
    { t: "Municipios sin oficina", d: "Puede implementarse en municipios sin oficina." },
    { t: "Adaptable a la infraestructura", d: "Permite adaptarse a la infraestructura disponible." },
    { t: "Cobertura territorial", d: "Fortalece la cobertura territorial de la atención presencial." },
    { t: "Respuesta flexible", d: "Responde de manera flexible a las necesidades de los afiliados." }
  ],

  detalleTitulo: "Cómo fluye la atención",
  detalleIntro: "De la identificación del espacio aliado a la atención efectiva del afiliado.",
  grafico: "ciclo",
  items: [
    { t: "Identificación del espacio", d: "Se identifica un espacio facilitado por un tercero (prestador, alcaldía o secretaría de salud) en un municipio sin sede propia." },
    { t: "Programación de la atención", d: "Se programa la operación, permanente o periódica, según la necesidad del territorio." },
    { t: "Atención en el territorio", d: "El afiliado recibe orientación, acompañamiento y gestión de sus solicitudes en el espacio habilitado." },
    { t: "Cobertura ampliada", d: "Se amplía la cobertura y la presencia institucional sin necesidad de abrir una sede propia." }
  ]
},

/* ---------------------------------------------------------- */
"ait": {
  nombre: "Asesor Itinerante (A-IT)",
  resumen: "Un asesor se desplaza periódicamente al territorio.",
  entrada: "Modalidad de atención no tradicional orientada a acercar los servicios de Nueva EPS a territorios donde no existe presencia física institucional, mediante el desplazamiento periódico de un asesor hacia los puntos de atención definidos, facilitando una atención directa, oportuna, resolutiva y con enfoque diferencial.",
  ficha: ["No tradicional", "Visitas periódicas", "Enfoque diferencial"],

  frentes: [
    { t: "Atención directa en el territorio", icono: "pin",
      d: "Acerca los servicios de Nueva EPS a territorios sin presencia física institucional y brinda atención presencial directamente en el sitio, reduciendo las barreras geográficas de acceso." },
    { t: "Gestión con enfoque diferencial", icono: "escudo",
      d: "Orienta a los afiliados sobre trámites y servicios, gestiona requerimientos administrativos y aplica el enfoque diferencial durante la atención, fortaleciendo la atención de comunidades étnicas y poblaciones priorizadas." },
    { t: "Herramientas móviles", icono: "chip",
      d: "Utiliza herramientas tecnológicas móviles para la gestión de solicitudes y facilita el acceso a los canales institucionales durante cada visita." }
  ],

  pasosTitulo: "Características particulares",
  pasosIntro: "Lo que distingue el desplazamiento del asesor hacia el territorio.",
  pasos: [
    { t: "Atención en el territorio", d: "Atención presencial directamente en el territorio." },
    { t: "Visitas programadas", d: "Visitas periódicas previamente programadas." },
    { t: "Desplazamiento del asesor", d: "Desplazamiento del asesor hacia los puntos de atención." },
    { t: "Gestión integral", d: "Orientación y gestión integral de necesidades del afiliado." },
    { t: "Herramientas móviles", d: "Uso de herramientas tecnológicas móviles." },
    { t: "Enfoque diferencial", d: "Aplicación de enfoque diferencial e incluyente." },
    { t: "Características culturales", d: "Consideración de las características culturales del territorio." },
    { t: "Oportunidad y resolución", d: "Atención orientada a la oportunidad y resolución de necesidades." },
    { t: "Municipios sin presencia", d: "Implementación en municipios sin presencia física institucional." },
    { t: "Menos barreras", d: "Disminución de barreras geográficas, culturales y administrativas." }
  ],

  detalleTitulo: "Cómo fluye la atención",
  detalleIntro: "El ciclo de una visita del asesor itinerante a un territorio sin presencia institucional.",
  grafico: "ciclo",
  items: [
    { t: "Programación de la visita", d: "Se programa periódicamente la visita del asesor al territorio definido." },
    { t: "Llegada y atención directa", d: "El asesor se desplaza y atiende directamente al afiliado en el sitio, con enfoque diferencial." },
    { t: "Gestión con herramientas móviles", d: "Se orientan y gestionan los requerimientos usando herramientas tecnológicas móviles." },
    { t: "Reducción de barreras", d: "Se disminuyen las barreras geográficas, culturales y administrativas de acceso a la atención." }
  ]
},

/* ---------------------------------------------------------- */
"abt": {
  nombre: "Abordaje Territorial (AB-T)",
  resumen: "Cobertura digital con acompañamiento presencial básico.",
  entrada: "Modalidad de atención no tradicional orientada a brindar cobertura a afiliados ubicados en territorios con baja concentración de población, zonas dispersas, de difícil acceso o con condiciones que dificultan la implementación de otros modelos, utilizando herramientas digitales y acompañamiento presencial básico.",
  ficha: ["No tradicional", "Zona dispersa", "Digital y presencial"],

  frentes: [
    { t: "Cobertura de zonas dispersas", icono: "pin",
      d: "Brinda cobertura a territorios con baja concentración de afiliados, reduciendo las barreras geográficas y operativas de acceso a la atención." },
    { t: "Canales digitales", icono: "pantalla",
      d: "Facilita la atención mediante herramientas digitales, con acompañamiento a través de canales como WhatsApp y Call Center, gestionando solicitudes sin que el afiliado deba desplazarse." },
    { t: "Atención diferencial", icono: "escudo",
      d: "Identifica y gestiona las necesidades particulares de la población, aplicando mecanismos de atención diferencial y promoviendo una atención ágil, pertinente y culturalmente sensible." }
  ],

  pasosTitulo: "Características particulares",
  pasosIntro: "Cómo se combina lo digital con el acompañamiento presencial básico en este modelo.",
  pasos: [
    { t: "Herramientas digitales", d: "Utiliza herramientas digitales para la atención." },
    { t: "Acompañamiento presencial básico", d: "Incorpora acompañamiento presencial básico." },
    { t: "Baja concentración de afiliados", d: "Atiende municipios con baja concentración de afiliados." },
    { t: "Zonas dispersas", d: "Cubre zonas dispersas y de difícil acceso." },
    { t: "Territorios sin PAA-R", d: "Atiende territorios que no califican para un PAA-R." },
    { t: "Complemento al Asesor Itinerante", d: "Complementa territorios no cubiertos por Asesor Itinerante." },
    { t: "WhatsApp y Call Center", d: "Utiliza canales como WhatsApp y Call Center." },
    { t: "Acuerdos de servicio diferenciados", d: "Aplica acuerdos de nivel de servicio diferenciados." },
    { t: "Adaptación al territorio", d: "Se adapta a las condiciones particulares del territorio." },
    { t: "Atención culturalmente sensible", d: "Favorece una atención culturalmente sensible." }
  ],

  detalleTitulo: "Cómo fluye la atención",
  detalleIntro: "Cómo se atiende a un afiliado en una zona dispersa, sin que tenga que desplazarse.",
  grafico: "ciclo",
  items: [
    { t: "Identificación del territorio", d: "Se identifica un territorio de baja concentración de afiliados que no califica para otros modelos presenciales." },
    { t: "Contacto por canales digitales", d: "Se establece contacto con el afiliado a través de WhatsApp, Call Center u otras herramientas digitales." },
    { t: "Gestión sin desplazamiento", d: "Se gestionan sus solicitudes de forma remota, con acuerdos de servicio diferenciados según el territorio." },
    { t: "Acompañamiento presencial básico", d: "Cuando se requiere, se complementa con acompañamiento presencial básico y enfoque culturalmente sensible." }
  ]
}

};

/* ============================================================
   ORDEN EN QUE APARECEN LOS MODELOS
   ============================================================ */
window.ORDEN = ["oaa", "paf", "paa", "pod", "ait", "abt"];

/* ============================================================
   COLORES POR MODELO
   principal / claro / acento / oscuro / fondo suave
   ============================================================ */
window.COLORES = {
  oaa: { p:"#1D6FA6", s:"#6FB4DD", a:"#E8792B", deep:"#0E3F60", tint:"#EEF6FC" },
  paf: { p:"#1E8F8A", s:"#72CFC6", a:"#F2A51A", deep:"#0D4F4C", tint:"#EAF8F6" },
  paa: { p:"#3C7A3E", s:"#8FC98F", a:"#D7A72D", deep:"#1F4A20", tint:"#EEF7EC" },
  pod: { p:"#6B5CA5", s:"#B0A3DC", a:"#E0592E", deep:"#3A3160", tint:"#F2EFF9" },
  ait: { p:"#1565A6", s:"#6AA8D9", a:"#C23B6B", deep:"#0B3A5C", tint:"#EBF3FA" },
  abt: { p:"#2E6E73", s:"#7DB9BC", a:"#C9742F", deep:"#163E41", tint:"#EEF5F5" }
};

/* Enlace de regreso al sitio de SharePoint */
window.VOLVER = "https://nuevaeps.sharepoint.com/sites/EXPERIENCIAPRESENCIAL-GESTIN/SitePages/Modelos.aspx";

/* ============================================================
   ENFOQUE DIFERENCIAL ETNICO
   Bloque que aparece en la ficha de CADA modelo, antes de
   "Como se conecta". Es el mismo para los seis: se edita una
   sola vez aqui. Fuente: Guia para la Atencion con Enfoque
   Diferencial Etnico en el Modelo de Atencion Presencial (DEP).
   icono: pin, plano, personas, ciclo, pantalla, escudo
   ============================================================ */
window.ENFOQUE_DIFERENCIAL = {
  titulo: "Atención pertinente para los pueblos y comunidades indígenas",
  intro: "Adaptamos la atención a las características de los pueblos y comunidades indígenas: su cultura, su lengua, su territorio y sus formas de organización. No se trata de cambiar los procesos de la entidad, sino la forma de orientar, acompañar, comunicar y relacionarnos con cada afiliado según su territorio y su comunidad.",
  puntos: [
    { icono: "pin", t: "Dónde aplica",
      d: "En los puntos tradicionales y no tradicionales que atienden municipios con comunidades, pueblos o resguardos indígenas, o donde existen barreras culturales, lingüísticas, geográficas o sociales para acceder a la atención." },
    { icono: "plano", t: "Atención diferencial",
      d: "Orientación personalizada, acompañamiento en trámites y solicitudes, explicación clara de los procedimientos y orientación sobre los canales presenciales y no presenciales." },
    { icono: "personas", t: "Asesor con pertenencia indígena",
      d: "Los puntos priorizados procuran contar con al menos un colaborador perteneciente a una comunidad indígena, que además de sus funciones facilita la mediación cultural con los afiliados." },
    { icono: "ciclo", t: "Puente Cultural",
      d: "Rol que conecta a Nueva EPS con las comunidades: acompaña trámites, hace mediación cultural y lingüística, identifica barreras y genera alertas tempranas sobre la experiencia del afiliado." },
    { icono: "pantalla", t: "Lengua y comunicación",
      d: "Uso de la lengua propia cuando se requiere y hay capacidad para ello, con piezas y videos adaptados. La lengua propia facilita la atención; no reemplaza los procesos institucionales." },
    { icono: "escudo", t: "Relacionamiento con autoridades propias",
      d: "Diálogo respetuoso con consejos de gobierno propio, asambleas comunitarias, mesas de articulación territorial y demás espacios concertados con las comunidades." }
  ],
  principios: ["Respeto por la diversidad", "Pertinencia cultural", "Accesibilidad", "Oportunidad",
               "Comunicación efectiva", "Participación", "No discriminación", "Enfoque territorial"],
  cierre: "El enfoque diferencial es responsabilidad de todos los colaboradores que prestan el servicio, no solo de un cargo o de un asesor con pertenencia indígena.",
  fuente: "Guía para la Atención con Enfoque Diferencial Étnico en el Modelo de Atención Presencial · Dirección de Experiencia Presencial"
};
