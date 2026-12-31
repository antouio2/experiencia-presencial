/* ============================================================
   CONTENIDO DE LAS PAGINAS DE SUBPROCESOS
   Direccion de Experiencia Presencial - Nueva EPS

   Este es el UNICO archivo que hay que tocar para cambiar textos.
   No se necesita saber programar: solo reemplaza lo que esta
   entre comillas. Respeta las comillas, las comas y las llaves.

   Si un texto lleva comillas por dentro, usa comillas simples:
   d: "el llamado 'modelo' del canal"
   ============================================================ */

window.CONTENIDO = {

/* ---------------------------------------------------------- */
"arquitectura": {
  nombre: "Arquitectura y Territorio",
  resumen: "Cómo es el modelo y cómo llega a cada territorio.",
  /* Frase de entrada, debajo del titulo */
  entrada: "La línea estratégica del proceso: define cómo es el modelo de atención presencial y cómo llega a cada territorio, con un enfoque diferencial.",
  /* Datos sueltos que aparecen como etiquetas en la portada */
  ficha: ["Línea estratégica", "2 frentes de trabajo", "6 modelos de atención"],

  /* Frentes de trabajo: se pueden agregar o quitar bloques completos */
  frentes: [
    { t: "Arquitectura del modelo",
      icono: "plano",
      d: "Definimos de qué está hecho el canal presencial: los seis modelos de atención, qué se atiende en cada uno, cómo se articulan entre sí y qué capacidades necesita cada punto para operar. Es el plano sobre el que trabajan los demás subprocesos: cuando alguien pregunta por qué un punto hace lo que hace, la respuesta sale de aquí." },
    { t: "Estrategia territorial y diferencial",
      icono: "pin",
      d: "Llevamos ese modelo al territorio: dónde debe haber presencia, con qué modelo y bajo qué condiciones. Atendemos las particularidades de cada región y de las poblaciones con enfoque diferencial, porque no se atiende igual en una ciudad principal que en una zona dispersa o en una comunidad con lengua y autoridades propias." }
  ],

  /* Bloque interactivo */
  detalleTitulo: "Seis modelos de atención",
  pestana: "Los modelos",
  detalleIntro: "Tres tradicionales, en oficinas y puntos fijos, y tres no tradicionales, que llevan el servicio hasta donde está el afiliado.",
  grafico: "mapa",
  items: [
    { t: "OAA", sub: "Oficina de Atención al Afiliado", tipo: "Tradicional",
      etiquetas: ["Capacidad resolutiva", "Apoya a otros puntos"],
      d: "Espacio físico destinado a brindar orientación, atención y apoyo presencial, con capacidad para gestionar necesidades administrativas y para apoyar la atención de otros puntos del territorio, incluidos los PAA sin capacidad resolutiva." },
    { t: "PAF", sub: "Punto de Atención Funcional", tipo: "Tradicional",
      etiquetas: ["Ciudad intermedia", "Centro de referencia"],
      d: "Brinda orientación, atención y apoyo presencial con capacidad de gestionar requerimientos administrativos. Se ubica principalmente en ciudades intermedias o municipios estratégicos que funcionan como centro de referencia para otros municipios de la zona, y generalmente cuenta con un asesor." },
    { t: "PAA y PAA-R", sub: "Punto de Atención al Afiliado", tipo: "Tradicional",
      etiquetas: ["Territorio disperso", "Cercanía"],
      d: "Acerca los servicios de Nueva EPS a territorios dispersos o de difícil acceso, con un punto ajustado a las necesidades y capacidades del territorio donde opera. El PAA-R, o resolutivo, es su evolución: amplía la capacidad de respuesta para que el afiliado cierre más trámites sin tener que desplazarse." },
    { t: "POD", sub: "Punto de Operación Descentralizado", tipo: "No tradicional",
      etiquetas: ["Espacio de terceros", "Sin sede propia"],
      d: "Lleva la atención a espacios facilitados por terceros (prestadores de salud, alcaldías, secretarías de salud u otras entidades del territorio), ampliando la cobertura y la presencia institucional sin necesidad de una sede propia." },
    { t: "A-IT", sub: "Asesor Itinerante", tipo: "No tradicional",
      etiquetas: ["Desplazamiento", "Periodicidad"],
      d: "Acerca los servicios a territorios donde no existe presencia física institucional, mediante el desplazamiento periódico de un asesor hacia los puntos de atención definidos." },
    { t: "AB-T", sub: "Abordaje Territorial", tipo: "No tradicional",
      etiquetas: ["Zona dispersa", "Digital y presencial"],
      d: "Da cobertura a territorios con baja concentración de población, dispersos o de difícil acceso, donde no es viable otro modelo, combinando herramientas digitales con acompañamiento presencial básico." }
  ],

  pasosTitulo: "Del plano al territorio",
  pasosIntro: "Así pasa una decisión de modelo a estar operando en un punto real.",
  pasos: [
    { t: "Leer la necesidad", d: "Qué población hay, qué requiere y qué tan lejos está hoy de un punto de atención." },
    { t: "Elegir el modelo", d: "Cuál de los seis modelos corresponde, con qué alcance y bajo qué condiciones." },
    { t: "Ubicar en el territorio", d: "Dónde se abre, se ajusta o se reubica, con criterios de cobertura y enfoque diferencial." },
    { t: "Entregar a la operación", d: "El modelo queda documentado y pasa a Gestión Operativa para ponerlo a funcionar." }
  ]
},

/* ---------------------------------------------------------- */
"control": {
  nombre: "Control y Estabilidad",
  resumen: "Que el modelo evolucione y se mantenga coherente.",
  entrada: "Desarrolla y adapta el modelo para que siga siendo coherente, transparente y sostenible en el tiempo.",
  ficha: ["Evolución y gobierno", "2 frentes de trabajo", "Ciclo de 5 etapas"],

  frentes: [
    { t: "Evolución del modelo",
      icono: "ciclo",
      d: "Aprendemos de lo que pasa en la operación, identificamos lo que no está funcionando y proponemos los ajustes. El modelo cambia a propósito y con evidencia, no por inercia ni por decisiones sueltas de cada punto." },
    { t: "Gobierno del modelo",
      icono: "escudo",
      d: "Aseguramos coherencia, transparencia y sostenibilidad: que lo documentado sea lo que realmente se hace, que cada cambio quede registrado con su responsable y su fecha, y que cualquiera pueda entender por qué el canal opera como opera." }
  ],

  detalleTitulo: "Cómo evoluciona el modelo",
  pestana: "El ciclo",
  detalleIntro: "La estabilidad no es quedarse quieto: es un ciclo que se repite y que deja rastro en cada vuelta.",
  grafico: "ciclo",
  items: [
    { t: "Observar", etiquetas: ["Operación", "Datos", "Afiliado"],
      d: "Miramos cómo se está comportando el canal en la realidad: lo que reportan los puntos, lo que muestran los datos y lo que dice el afiliado cuando algo no le funcionó." },
    { t: "Analizar", etiquetas: ["Patrón", "Causa"],
      d: "Separamos el ruido de la señal. Entendemos si lo que vemos es un caso aislado o un patrón que exige cambiar algo del modelo, y buscamos la causa y no solo el síntoma." },
    { t: "Ajustar", etiquetas: ["Responsable", "Alcance", "Fecha"],
      d: "Proponemos y acordamos el cambio: en el lineamiento, en el procedimiento o en la herramienta. Con responsable, alcance y fecha, para que el ajuste sea verificable." },
    { t: "Documentar", etiquetas: ["Versión única"],
      d: "Dejamos el cambio escrito y publicado donde todos lo consultan, para que el modelo siga siendo uno solo y no una colección de versiones distintas por región." },
    { t: "Verificar", etiquetas: ["Evidencia", "Cierre"],
      d: "Comprobamos que el ajuste se aplicó y que produjo el efecto esperado. Si no lo produjo, el ciclo vuelve a empezar con lo aprendido." }
  ],

  pasosTitulo: "El cambio, de principio a fin",
  pasosIntro: "Cómo pasa una observación suelta a ser parte formal del modelo.",
  pasos: [
    { t: "Se detecta", d: "Alguien ve algo que no cuadra: un reporte, un indicador raro, un reclamo repetido." },
    { t: "Se decide", d: "Se analiza, se dimensiona y se acuerda si el modelo cambia y en qué medida." },
    { t: "Se publica", d: "El ajuste queda documentado, con versión y responsable, y se comunica a la red." },
    { t: "Se comprueba", d: "Se verifica en terreno que el cambio se aplicó y que sirvió para lo que se esperaba." }
  ]
},

/* ---------------------------------------------------------- */
"operativa": {
  nombre: "Gestión Operativa",
  resumen: "La operación diaria del canal y sus modelos de atención.",
  entrada: "Gestiona la operación del canal presencial y mantiene en funcionamiento los modelos de atención en la red de puntos.",
  ficha: ["Operación diaria", "4 frentes de trabajo", "Red nacional de puntos"],

  frentes: [
    { t: "Gestión operativa del canal",
      icono: "edificio",
      d: "El día a día de la red: novedades, incidentes, continuidad del servicio y las decisiones que no pueden esperar a mañana. Cuando un punto no puede abrir o se cae un sistema, la respuesta se coordina desde aquí." },
    { t: "Modelos de atención",
      icono: "pantalla",
      d: "Mantener operando lo que la arquitectura diseñó: que cada uno de los seis modelos funcione como debe, con sus servicios, su personal y sus condiciones, y que las diferencias entre puntos sean las previstas y no improvisaciones." },
    { t: "Prestadores y entes",
      icono: "personas",
      d: "Relación con prestadores, aliados y entes con los que el canal opera o ante los que responde: acuerdos, requerimientos y seguimiento a los compromisos que afectan la atención presencial. Buena parte de los POD existen gracias a estos acuerdos." },
    { t: "Procesos y tecnología",
      icono: "chip",
      d: "Los procedimientos y las herramientas que sostienen la operación, incluido el sistema de gestión de filas del canal, del que dependen tanto la experiencia del afiliado como buena parte de lo que después se mide." }
  ],

  detalleTitulo: "Un día en la red",
  pestana: "Un día",
  detalleIntro: "Así se ve la operación de un punto de atención en un día cualquiera, de la apertura al cierre.",
  grafico: "jornada",
  items: [
    { t: "Apertura", etiquetas: ["Personal", "Turnos", "Sitio"],
      d: "El punto abre: personal disponible, sistema de turnos operando y condiciones del sitio verificadas. Si algo falla, se reporta antes de que llegue el primer afiliado, no después." },
    { t: "Atención", etiquetas: ["Turnos", "Modelo de servicio"],
      d: "El afiliado toma su turno y es atendido según el modelo del punto. Cada interacción deja rastro, y ese rastro es el que después permite medir y mejorar." },
    { t: "Novedades", etiquetas: ["Incidente", "Escalamiento"],
      d: "Lo que se sale del guion: caídas de sistema, picos de demanda, ausencias de personal o fallas del sitio. Se registran, se escalan y se resuelven sin detener la atención." },
    { t: "Cierre y reporte", etiquetas: ["Registro", "Insumo"],
      d: "El punto cierra y la jornada queda registrada. Lo que pasó hoy alimenta las decisiones de mañana y los indicadores del canal." }
  ],

  pasosTitulo: "La jornada, hora a hora",
  pasosIntro: "El recorrido completo de un punto de atención en un día de operación.",
  pasos: [
    { t: "Alistamiento", d: "Antes de abrir: personal, sistema de turnos, conectividad y condiciones del sitio." },
    { t: "Operación", d: "Atención al afiliado según el modelo del punto, con los turnos corriendo." },
    { t: "Contingencia", d: "Lo inesperado se registra y se escala para que la atención no se detenga." },
    { t: "Cierre", d: "Se consolida la jornada y queda el insumo para medir y decidir." }
  ]
},

/* ---------------------------------------------------------- */
"informacion": {
  nombre: "Información y Analítica",
  resumen: "Información y herramientas al servicio del modelo.",
  entrada: "La línea de apoyo transversal: pone la información, la analítica y las herramientas al servicio del modelo y da soporte técnico al sistema de gestión de filas.",
  ficha: ["Línea de apoyo transversal", "2 frentes de trabajo", "Indicadores y tableros"],

  frentes: [
    { t: "Gestión de información, analítica y herramientas",
      icono: "grafica",
      d: "Convertimos lo que ocurre en la red en información utilizable: indicadores, tableros y herramientas con las que los demás subprocesos deciden. No se trata de producir reportes, sino de que alguien pueda tomar una decisión mejor que ayer." },
    { t: "Soporte técnico del sistema de gestión de filas",
      icono: "pantalla",
      d: "Acompañamos la operación y la evolución del sistema de gestión de filas del canal presencial, del que dependen la atención en ventanilla y buena parte de la medición del servicio." }
  ],

  detalleTitulo: "Cómo se vuelve útil un dato",
  pestana: "El dato",
  detalleIntro: "El dato por sí solo no sirve de nada. Este es el recorrido que lo convierte en una decisión.",
  grafico: "datos",
  items: [
    { t: "Capturar", etiquetas: ["Turnos", "Novedades", "Capacidad"],
      d: "La operación genera registros: turnos, tiempos, novedades y capacidad instalada. La calidad de todo lo que sigue depende de cómo se capture aquí." },
    { t: "Ordenar", etiquetas: ["Limpieza", "Comparabilidad"],
      d: "Los datos se limpian, se cruzan y se vuelven comparables entre puntos, regiones y periodos. Sin esto, dos puntos parecen distintos solo porque registran distinto." },
    { t: "Analizar", etiquetas: ["Patrón", "Tendencia"],
      d: "Buscamos el patrón detrás del número: qué está pasando, dónde y desde cuándo. Es el paso que convierte una cifra en una explicación." },
    { t: "Decidir", etiquetas: ["Tablero", "Alerta"],
      d: "La información llega a quien decide, en el formato en que puede usarla: un tablero, un indicador o una alerta que obliga a actuar." }
  ],

  pasosTitulo: "El recorrido del dato",
  pasosIntro: "Desde que algo ocurre en una ventanilla hasta que cambia una decisión.",
  pasos: [
    { t: "Ocurre", d: "Un turno se atiende, una novedad se reporta, un punto registra su jornada." },
    { t: "Se consolida", d: "El registro se integra con el resto de la red y se vuelve comparable." },
    { t: "Se interpreta", d: "Se analiza para entender qué significa y a quién le sirve saberlo." },
    { t: "Se usa", d: "Llega al tablero o al indicador con el que alguien decide y ajusta el modelo." }
  ]
}

};

/* ============================================================
   ORDEN EN QUE APARECEN LOS SUBPROCESOS
   Cambia el orden de esta lista y cambia en todas las paginas.
   ============================================================ */
window.ORDEN = ["arquitectura", "operativa", "informacion", "control"];

/* ============================================================
   COLORES POR SUBPROCESO: principal y acento
   ============================================================ */
window.COLORES = {
  arquitectura: ["#0B2E6F", "#E65404"],
  operativa:    ["#00807F", "#E65404"],
  informacion:  ["#683065", "#E65404"],
  control:      ["#AB1036", "#0B2E6F"]
};

/* ============================================================
   COMO SE CONECTAN: lo que cada subproceso le entrega al
   siguiente, en el orden de la vuelta
   ============================================================ */
window.CONEXION = {
  nombre: "Cómo se conectan",
  resumen: "Lo que hace uno es lo que necesita el siguiente.",
  entrada: "Los cuatro subprocesos trabajan sobre el mismo modelo de atención. Así pasa el trabajo de uno a otro, y vuelve a empezar.",
  pasos: [
    { de: "arquitectura", a: "operativa",    t: "El modelo, listo para operar", d: "Arquitectura y Territorio entrega el modelo documentado y Gestión Operativa lo pone a funcionar en los puntos." },
    { de: "operativa",    a: "informacion",  t: "Lo que pasó en la jornada", d: "Turnos, tiempos, novedades y capacidad: cada día de operación deja el registro con el que Información y Analítica mide." },
    { de: "informacion",  a: "control",      t: "Indicadores y tableros", d: "Los datos se vuelven información utilizable, y con ella Control y Estabilidad separa un caso aislado de un patrón." },
    { de: "control",      a: "arquitectura", t: "Los ajustes al modelo", d: "Lo que no está funcionando vuelve como propuesta de cambio, con evidencia y responsable. El modelo se ajusta y la vuelta empieza otra vez." }
  ]
};

/* ============================================================
   A QUE SUBPROCESO CORRESPONDE: situaciones y el porque
   ============================================================ */
window.SITUACIONES = [
  { t: "Se cayó un sistema o un punto no puede abrir", k: "operativa", d: "Coordina las novedades, los incidentes y la continuidad del servicio." },
  { t: "Hay que abrir, ajustar o reubicar un punto", k: "arquitectura", d: "Define dónde debe haber presencia, con qué modelo y bajo qué condiciones." },
  { t: "Se necesita un indicador o un tablero", k: "informacion", d: "Convierte lo que ocurre en la red en indicadores, tableros y herramientas." },
  { t: "Lo documentado no es lo que se hace en los puntos", k: "control", d: "Asegura que lo documentado sea lo que realmente se hace y que cada cambio quede registrado." },
  { t: "El sistema de gestión de filas necesita soporte técnico", k: "informacion", d: "Da el soporte técnico y acompaña la evolución del sistema de gestión de filas." },
  { t: "Una comunidad necesita una atención diferencial", k: "arquitectura", d: "Adapta el modelo a las particularidades de cada región y población." },
  { t: "Hay un acuerdo o un requerimiento de un prestador o un ente", k: "operativa", d: "Lleva la relación con prestadores, aliados y entes, y el seguimiento a los compromisos." },
  { t: "Un mismo reclamo se repite", k: "control", d: "Busca la causa y propone el ajuste al modelo." }
];

/* Enlace de regreso al sitio de SharePoint */
window.VOLVER = "https://nuevaeps.sharepoint.com/sites/EXPERIENCIAPRESENCIAL-GESTIN/SitePages/Mapa-de-procesos.aspx";
