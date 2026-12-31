/* ============================================================
   CÓMO SE CALCULA CADA INDICADOR
   Al pasar el cursor por una tarjeta (o tocarla en el celular)
   sale qué mide, con qué cuenta y de qué columna viene.

   Título de la tarjeta: [ qué es, cuenta, columnas ].
   Si se cambia un título en el tablero, se cambia también aquí.
   Un título que termina en * sirve para todos los que empiezan igual.
   ============================================================ */
(function () {
  "use strict";
  var F = {
    portafolio: "Tabla Portafolio", capacidad: "Tabla capacidad operativa", requerimientos: "Tabla requerimientos 2026 y 2024-2025", proyectos: "Tabla proyectos, bitácora e hitos",
    pac: "Base de visitas PAC 2026 (enero a noviembre)", quejas: "Tabla quejas", mejora: "Tabla planes de mejora"
  };
  var C = {
    portafolio: {
      "Municipios con punto": ["Municipios donde el canal presencial tiene atención propia.", "Filas con PRESENCIA CANAL = SÍ", "PRESENCIA CANAL. Un municipio con varios puntos ocupa una fila por punto."],
      "Municipios sin punto": ["Municipios sin atención propia.", "Filas con PRESENCIA CANAL distinta de SÍ", "PRESENCIA CANAL"],
      "Afiliados sin punto propio": ["Afiliados que viven en municipios sin punto.", "Suma de afiliados de las filas sin presencia", "TOTAL POBLACION ACTIVA y PRESENCIA CANAL"],
      "Del territorio cubierto": ["Qué parte de los municipios de la selección tiene punto.", "Municipios con punto ÷ total de municipios × 100", "PRESENCIA CANAL"],
      "Afiliados activos": ["Todos los afiliados de la selección.", "Suma de la población activa", "TOTAL POBLACION ACTIVA. El portafolio reparte los afiliados de un municipio entre sus puntos; por eso se suman todas las filas."],
      "De cada 100 habitantes": ["Cuántos habitantes son afiliados a Nueva EPS.", "Afiliados ÷ población DANE × 100", "TOTAL POBLACION ACTIVA y POBLACION DANE"],
      "Régimen contributivo": ["Afiliados del régimen contributivo.", "Suma de POBLACION RC; el porcentaje es sobre el total de afiliados", "POBLACION RC"],
      "Régimen subsidiado": ["Afiliados del régimen subsidiado.", "Suma de POBLACION RS; el porcentaje es sobre el total de afiliados", "POBLACION RS"],
      "Población indígena": ["Afiliados indígenas activos.", "Suma de la población indígena; el porcentaje es sobre el total de afiliados", "TOTAL POBLACION INDIGENA ACTIVA"],
      "Puntos de atención": ["Puntos que hoy prestan servicio en la selección.", "Filas con PRESENCIA CANAL = SÍ", "PRESENCIA CANAL"],
      "Resuelven en el sitio": ["Puntos que solucionan el trámite sin remitir a otro lado.", "Puntos con ¿CANAL RESOLUTIVO? = SÍ; el porcentaje es sobre los puntos", "¿CANAL RESOLUTIVO?"],
      "Regionales": ["Regionales con al menos un punto.", "Regionales distintas entre los puntos", "REGIONAL_NEPS"],
      "Departamentos": ["Departamentos con al menos un punto.", "Departamentos distintos entre los puntos", "DEPARTAMENTO_NEPS"],
      "Analistas con zona": ["Personas que tienen municipios a cargo.", "Nombres distintos, sin contar los vacíos", "ANALISTA_REFERENTE"],
      "Municipios asignados": ["Municipios de la selección, con y sin analista.", "Total de filas de la selección", "Tabla completa"],
      "Municipios sin analista": ["Municipios sin responsable en la tabla.", "Filas con el analista vacío", "ANALISTA_REFERENTE"],
      "Puntos por analista": ["Promedio de puntos que le tocan a cada grupo de analista.", "Puntos con presencia ÷ analistas de la selección (incluye «Sin analista asignado» si lo hay)", "PRESENCIA CANAL y ANALISTA_REFERENTE"],
      "Personas en los puntos": ["Personas asignadas a la atención.", "Asesores + comunitarios + supernumerarios + anfitriones + promotores + asesores indígenas", "Las seis columnas de cargos del portafolio"],
      "Afiliados por persona": ["Cuántos afiliados hay por cada persona del equipo.", "Afiliados ÷ personas en los puntos", "TOTAL POBLACION ACTIVA y columnas de cargos"],
      "Personas por punto": ["Tamaño promedio del equipo.", "Personas ÷ puntos con presencia", "Columnas de cargos y PRESENCIA CANAL"],
      "Puntos sin equipo registrado": ["Puntos con presencia pero sin personas en la tabla.", "Puntos cuya suma de cargos es 0", "Columnas de cargos"],
      "Municipios dispersos": ["Municipios clasificados como dispersos.", "Filas con CLASIFICACION_MIAS = DISPERSOS", "CLASIFICACION_MIAS"],
      "Afiliados en municipios dispersos": ["Afiliados que viven en territorio disperso.", "Suma de afiliados de los municipios dispersos; el porcentaje es sobre el total", "TOTAL POBLACION ACTIVA y CLASIFICACION_MIAS"],
      "Dispersos con presencia": ["Qué parte de los dispersos tiene punto o asesor itinerante.", "Dispersos con PRESENCIA CANAL = SÍ ÷ total de dispersos × 100", "CLASIFICACION_MIAS y PRESENCIA CANAL"],
      "Dispersos sin punto propio": ["Municipios dispersos sin atención.", "Dispersos con PRESENCIA CANAL distinta de SÍ", "CLASIFICACION_MIAS y PRESENCIA CANAL"],
      "Afiliados indígenas": ["Afiliados indígenas de la selección.", "Suma de la población indígena; el porcentaje es sobre el total de afiliados", "TOTAL POBLACION INDIGENA ACTIVA"],
      "Municipios con población indígena": ["Dónde hay al menos un afiliado indígena.", "Filas con población indígena mayor que 0", "TOTAL POBLACION INDIGENA ACTIVA"],
      "Asesores indígenas": ["Personas contratadas como asesor indígena.", "Suma de la columna", "ASESOR INDIGENA"],
      "Indígenas con asesor propio": ["Qué parte de los afiliados indígenas vive donde hay asesor indígena.", "Afiliados indígenas en municipios con asesor indígena ÷ total de afiliados indígenas × 100", "TOTAL POBLACION INDIGENA ACTIVA y ASESOR INDIGENA"]
    },
    capacidad: {
      "Visitas de *": ["Atenciones efectivas del período.", "Suma de las visitas de todas las oficinas", "Total Visitas Efectivas"],
      "Promedio mensual de visitas": ["Visitas de un mes normal.", "Visitas del período ÷ número de meses", "Total Visitas Efectivas"],
      "Visitas acumuladas del año": ["Lo que va del año hasta el mes elegido.", "Suma de las visitas de enero al mes elegido", "Total Visitas Efectivas"],
      "Visitas por día*": ["Visitas diarias de toda la red.", "Suma del promedio diario de cada oficina (con varios meses, promedio de los meses)", "Promedio Dia"],
      "Oficinas operando": ["Oficinas abiertas en el mes, o en el último mes si hay varios.", "Filas cuyo estado dice OPERANDO", "Estado Portafolio"],
      "Asesores en planta*": ["Asesores contratados.", "Suma de los asesores de cada oficina (con varios meses, promedio de los meses)", "Asesores_Planta"],
      "Oficinas evaluadas*": ["Oficinas resolutivas a las que se les mide la capacidad.", "Oficinas con medición óptima, crítica o muy crítica (con varios meses, promedio mensual)", "Medicion"],
      "Oficinas con sobrecarga": ["Oficinas que atienden más de lo que pueden.", "Oficinas en capacidad crítica + muy crítica. Porcentaje: sobre las evaluadas", "Medicion"],
      "En capacidad muy crítica": ["Las más exigidas: más de 110 % de uso.", "Oficinas con medición «Capacidad muy crítica»", "Medicion"],
      "Uso promedio de la capacidad": ["Promedio simple: cada oficina pesa igual.", "Suma del % de uso de cada oficina ÷ número de oficinas", "%Capacidad_Uso, que es visitas ÷ capacidad del mes"],
      "Visitas frente a la capacidad total": ["El uso de la red como un todo: las oficinas grandes pesan más.", "Total de visitas ÷ total de capacidad × 100, solo oficinas con capacidad", "Total Visitas Efectivas y Capacidad_Mes"],
      "Visitas en oficinas OAA": ["Parte de la atención que se hace en las OAA.", "Visitas en OAA ÷ total de visitas × 100", "Tipo y Total Visitas Efectivas"],
      "Oficinas con registro": ["Oficinas que aparecen en la tabla.", "Oficinas distintas en la selección", "Id_Digiturno"],
      "Regional con más visitas": ["La regional que más atiende.", "La de mayor suma de visitas; el porcentaje es sobre el total", "Regional y Total Visitas Efectivas"],
      "Espera promedio": ["Lo que espera un afiliado en sala.", "Suma de (espera de la oficina × sus visitas) ÷ total de visitas", "Promedio de Espera en Sala. Las oficinas con más visitas pesan más."],
      "Nivel de servicio": ["Afiliados que esperaron 15 minutos o menos.", "Suma de (% en 15 minutos × visitas de la oficina) ÷ total de visitas", "Promedio de 15 Minutos. Ficha técnica: mínimo 70 %, satisfactorio 80 %, sobresaliente 90 %."],
      "Oficinas que cumplen la meta": ["Oficinas con nivel de servicio de 70 % o más.", "Oficinas con «Promedio de 15 Minutos» ≥ 70 % ÷ oficinas medidas", "Promedio de 15 Minutos"],
      "Oficinas con espera*": ["Oficinas donde se espera una hora o más en promedio.", "Oficinas con espera ≥ 60 minutos ÷ oficinas medidas", "Promedio de Espera en Sala"],
      "Novedades registradas": ["Eventos que afectaron la atención.", "Filas de la tabla de novedades en la selección", "Tabla novedades"],
      "Oficinas con novedades": ["Oficinas con al menos una novedad.", "Oficinas distintas con novedad ÷ oficinas con registro", "Tabla novedades: NombreOficina"],
      "Ya cerradas": ["Novedades solucionadas.", "Novedades con estado Cerrado ÷ total × 100", "Tabla novedades: Estado"],
      "Días de afectación": ["Cuánto dura una novedad.", "Suma de días ÷ novedades con el dato", "Tabla novedades: Dias"],
      "Pendientes": ["Novedades que siguen abiertas.", "Total de novedades − cerradas", "Tabla novedades: Estado"],
      "~Nivel de servicio": ["Afiliados que esperaron 15 minutos o menos.", "Promedio de «Promedio de 15 Minutos», ponderado por visitas", "La marca punteada es el mínimo de la ficha técnica: 70 %."],
      "~Tiempo promedio de espera": ["Lo que se espera en sala.", "Promedio de «Promedio de Espera en Sala», ponderado por visitas", ""],
      "~Disponibilidad operativa": ["Parte del mes en que la oficina pudo operar.", "Promedio simple de las oficinas", "Disponibilidad Operativa"],
      "~Tasa de visitas": ["Qué tanto visitan los afiliados las oficinas.", "Visitas mensuales ÷ afiliados de la regional × 10.000", "Total Visitas Efectivas y TOTAL POBLACION ACTIVA del portafolio"]
    },
    requerimientos: {
      "Pendientes": ["Requerimientos sin cerrar.", "Registros cuyo estado no es CERRADO", "CERRADO/PENDIENTE"],
      "Vencidos": ["Pendientes que la Dirección tiene fuera de plazo.", "Sin cerrar y con INDICADOR DEP = INOPORTUNO", "CERRADO/PENDIENTE e INDICADOR DEP"],
      "Vencen en 5 días o menos": ["Pendientes a los que les queda poco plazo.", "Sin cerrar, a tiempo, con promesa de respuesta en los próximos 5 días", "FECHA PROMESA RESPUESTA DEP"],
      "Días hábiles del más atrasado": ["Cuánto lleva vencido el caso con más atraso.", "El mayor valor entre los vencidos", "DIAS VENC DEP"],
      "Días del más antiguo": ["Cuánto lleva abierto el caso más viejo.", "Hoy − fecha de ingreso, en días calendario", "FECHA INGRESO DEP"],
      "Recibidos": ["Requerimientos que ingresaron.", "Filas de la selección", "Una fila por requerimiento"],
      "Promedio por mes": ["Lo que llega en un mes normal.", "Requerimientos ÷ meses del año que se muestra", "Mes"],
      "El mes con más": ["El mes de mayor ingreso del año.", "El mes con más filas", "Mes"],
      "Frente al año anterior": ["Si llega más o menos que el año pasado.", "(Este año − año anterior) ÷ año anterior × 100, con los mismos meses", "Mes y AÑO de las dos tablas"],
      "Departamentos": ["Departamentos de donde llegó al menos uno.", "Departamentos distintos", "DEPARTAMENTO"],
      "Municipios": ["Municipios con requerimientos.", "Municipios distintos", "MUNICIPIO"],
      "Regional con más": ["De dónde llega más.", "La regional con más filas; el porcentaje es sobre el total", "REGIONAL"],
      "Entidades distintas": ["Cuántas entidades nos escribieron.", "Entes distintos", "ENTE"],
      "La que más escribe": ["La entidad con más requerimientos.", "El ente con más filas; el porcentaje es sobre el total", "ENTE"],
      "De entes de control": ["Los que vienen de un ente de control.", "Filas con tipo de solicitud «Ente de control» ÷ total", "TIPO DE SOLICITUD"],
      "Donde más cuesta cumplir": ["El ente con menor oportunidad.", "Menor % a tiempo entre los entes con 5 o más requerimientos", "ENTE e INDICADOR DEP"],
      "Criterio principal": ["El gran tema que más se repite.", "El criterio con más filas ÷ total", "CRITERIO"],
      "Tipificación más frecuente": ["El tipo de asunto que más llega.", "La tipificación con más filas", "TIPIFICACIÓN"],
      "El detalle que más se repite": ["El motivo puntual más común.", "La subtipificación con más filas", "SUBTIPIFICACIÓN"],
      "Por barreras de acceso": ["Requerimientos por barreras de acceso.", "Filas cuyo tema habla de barreras de acceso ÷ total", "SUBTIPIFICACIÓN"],
      "Analistas": ["Personas con requerimientos asignados.", "Analistas distintos", "ANALISTA ENCARGADO"],
      "Requerimientos por analista": ["Carga promedio.", "Requerimientos ÷ analistas", "ANALISTA ENCARGADO"],
      "Mejor oportunidad": ["Quien más responde a tiempo.", "Mayor % de INDICADOR DEP = OPORTUNO", "ANALISTA ENCARGADO e INDICADOR DEP"],
      "Abiertos del equipo": ["Lo que falta por cerrar.", "Registros sin cerrar", "CERRADO/PENDIENTE"],
      "Oportunidad de respuesta DEP": ["Respuestas de la Dirección dentro del plazo.", "INDICADOR DEP = OPORTUNO ÷ registros con el indicador × 100", "Meta: 95 %. Rojo por debajo de 95 %, amarillo hasta 97 %, verde por encima."],
      "Oportunidad de respuesta Nueva EPS": ["Respuestas finales al ente dentro del plazo.", "INDICADOR NEPS = OPORTUNO ÷ registros con el indicador × 100", "Meta: 95 %. Rojo por debajo de 95 %, amarillo hasta 97 %, verde por encima."],
      "Calidad de la respuesta": ["Respuestas que quedaron bien.", "Cerrados con calidad Satisfactorio ÷ cerrados × 100", "Calidad en la Resp. Meta: 98 %."],
      "Reiteración*": ["Asuntos que vuelven a llegar del mismo municipio con el mismo tema.", "REITERADO = SÍ ÷ registros con el dato × 100", "REITERADO. Menos es mejor: tope de 10 %."],
      "Asignados": ["Requerimientos del analista.", "Filas a su nombre", "ANALISTA ENCARGADO"],
      "Cerrados": ["Requerimientos con respuesta final.", "Estado CERRADO ÷ recibidos", "CERRADO/PENDIENTE"],
      "Oportunidad Nueva EPS": ["Respuestas finales al ente dentro del plazo.", "INDICADOR NEPS = OPORTUNO ÷ evaluados × 100", "INDICADOR NEPS"],
      "Oportunidad de la Dirección": ["Respuestas de la Dirección dentro del plazo.", "INDICADOR DEP = OPORTUNO ÷ evaluados × 100", "INDICADOR DEP"],
      "Calidad": ["Respuestas que quedaron bien.", "Cerrados satisfactorios ÷ cerrados × 100", "Calidad en la Resp."],
      "Reiteraciones": ["Asuntos repetidos del mismo municipio y tema.", "Registros con REITERADO = SÍ", "REITERADO"]
    },
    proyectos: {
      "Proyectos": ["Proyectos de la selección.", "Una fila por código de proyecto", "COD."],
      "Afiliados impactados": ["Afiliados de los municipios con proyecto.", "Suma de la población activa de los proyectos", "TOTAL POBLACION ACTIVA"],
      "Avance general": ["Qué tan cerca están de terminar.", "Promedio del avance total de cada proyecto", "Avance total = suma de (% de la fase × peso de la fase). El % de un hito es su último «Avance acumulado» en la bitácora."],
      "Oficinas que ya operan": ["Proyectos cuya oficina ya atiende.", "Proyectos con un hito de la fase 6 al 100 % ÷ total", "Bitácora: Avance acumulado"],
      "Con requerimiento de ente*": ["Proyectos que alguien exigió.", "Proyectos con REQUERIMIENTO DE ENTES? = SÍ ÷ total", "REQUERIMIENTO DE ENTES?"],
      "Analista con más proyectos": ["Quien lleva más proyectos.", "El analista con más filas", "ANALISTA RESPONSABLE"],
      "Arquitecto con más proyectos": ["Quien lleva más proyectos.", "El arquitecto con más filas", "ARQUITECTO RESPONSABLE"],
      "Mayor avance promedio*": ["Quien tiene los proyectos más adelantados.", "Mayor promedio del avance total de sus proyectos", "Responsable y avance de la bitácora"],
      "Con personal contratado": ["Proyectos que ya tienen su equipo.", "Talento humano contratado = SÍ ÷ total", "TENEMOS EL TALENTO HUMANO CONTRATADO?"],
      "Con computador corporativo": ["De los que tienen personal, cuántos usan equipo de la empresa.", "Tipo de computador corporativo, entre los que tienen personal", "TIPO DE COMPUTADOR EN EL PUNTO"],
      "Con internet corporativo": ["De los que tienen personal, cuántos usan internet de la empresa.", "Tipo de internet corporativo, entre los que tienen personal", "TIPO DE INTERNET EN EL PUNTO"],
      "Sin atención": ["Municipios sin nadie atendiendo.", "Proyectos con plaza sin contratar o sin dato del lugar", "CAPACIDADES ACTUALES DISPONIBLES EN TERRITORIO"],
      "Regional con más proyectos": ["Dónde se concentra el trabajo.", "La regional con más filas", "REGIONAL_NEPS"],
      "Departamentos": ["Departamentos con al menos un proyecto.", "Departamentos distintos", "DEPARTAMENTO POBLACION"],
      "Población activa": ["Afiliados de los municipios con proyecto.", "Suma de la población activa", "TOTAL POBLACION ACTIVA"],
      "Área con más proyectos esperando": ["Quién debe dar el siguiente paso.", "El área responsable del próximo hito de más proyectos", "Próximo hito: el primero, en orden, que no está al 100 %"],
      "Hito donde más se detienen": ["Dónde se acumulan los proyectos.", "El próximo hito que más se repite", "Tabla hitos y bitácora"],
      "Fuera de ANS": ["Proyectos cuyo hito actual pasó el tiempo acordado.", "Días en el hito actual > Tiempo (días) del hito", "Tabla hitos: Tiempo (días)"],
      "Días promedio en el hito actual": ["Cuánto llevan en el mismo paso.", "Promedio de los días desde el primer registro del hito (o desde el último hito cerrado)", "Bitácora: Fecha"],
      "Origen más frecuente": ["Qué motivó más proyectos.", "El origen con más filas", "ORIGEN DEL PROYECTO"],
      "Quien más solicita": ["La entidad que más ha pedido proyectos.", "La entidad con más requerimientos", "ENTIDAD QUE REALIZA EL REQUERIMIENTO?"],
      "Asociados a un plan de mejora": ["Proyectos que responden a un plan de mejora.", "Lo que se solicita contiene «plan de mejora»", "QUÉ SOLICITA EL REQUERIMIENTO?"],
      "Registros en la bitácora": ["Novedades escritas.", "Filas de la bitácora de los proyectos de la selección", "Tabla bitácora proyectos"],
      "Último registro": ["La novedad más reciente.", "La mayor fecha de la bitácora", "Fecha"],
      "Sin seguimiento en 30 días": ["Proyectos sin novedades recientes.", "Proyectos cuyo último registro tiene más de 30 días", "Fecha"],
      "Hitos cerrados": ["Hitos que se llevaron al 100 %.", "Registros que dejaron un hito en 100 %", "Avance acumulado"]
    },
    filas: {
      "Valor del contrato": ["Lo pactado para todo el contrato.", "Suma del valor pactado de los rubros", "Tabla presupuesto: Valor pactado"],
      "Valor del rubro": ["Lo pactado para el rubro elegido.", "Valor pactado del rubro", "Tabla presupuesto: Valor pactado"],
      "Consumido": ["Lo que ya se ejecutó, menos los descuentos.", "Ejecutado del período − descuentos. Porcentaje: sobre el valor del contrato", "Tabla presupuesto: Ejecutado. Tabla descuentos: Valor del descuento"],
      "Disponible": ["Lo que queda en la bolsa.", "Valor pactado − ejecutado hasta el cierre (sin restar descuentos)", "Tabla presupuesto"],
      "Facturado vigente": ["Lo facturado que sigue en pie.", "Suma de los conceptos de facturas no anuladas", "Tabla facturación: Valor validado (o el presentado si falta)"],
      "Pagado": ["Lo que ya salió de Tesorería.", "Suma de las facturas en estado Pagada", "Tabla facturación: Estado de la factura"],
      "Avisos activos": ["Asuntos del contrato por revisar.", "Reglas: facturas devueltas, sin facturar, anuladas sin reemplazo, fuera de plazo (60 días), sin fecha, rubros adelantados y datos incompletos", "Se miran sobre todo el contrato, sin filtros"],
      "Oficinas migradas": ["Oficinas que se cobran por la nube.", "Cantidad del mes elegido o de la última cobrada", "Tabla presupuesto: Cantidad"],
      "Visitas": ["Visitas de mantenimiento cobradas.", "Suma de la cantidad del rubro de visitas", "Tabla presupuesto: Cantidad"],
      "Elementos": ["Repuestos cobrados.", "Suma de la cantidad del rubro de elementos", "Tabla presupuesto: Cantidad"],
      "Descuentos": ["Lo descontado por incumplimientos.", "Suma del valor de los descuentos", "Tabla descuentos: Valor del descuento"],
      "Facturas": ["Facturas distintas.", "Números de factura distintos; una factura puede traer varios conceptos", "Tabla facturación: N.º factura"],
      "Valor vigente": ["Lo facturado que sigue en pie.", "Suma de lo facturado sin las anuladas", "Tabla facturación"],
      "Por pagar": ["Lo que falta por girar.", "Facturado vigente − pagado", "Tabla facturación"],
      "Días de la más demorada": ["La factura que más lleva en trámite.", "Hoy − fecha de recepción, entre las que no están pagadas ni anuladas", "Fecha de recepción / radicación. Plazo: 60 días"],
      "Oficinas con tarifa": ["Oficinas con precio de visita pactado.", "Filas de tipo Oficina", "Tabla tarifas"],
      "Visita correctiva": ["Precio promedio de una visita correctiva.", "Promedio simple de las oficinas", "Tabla tarifas: Visita correctiva"],
      "Visita preventiva": ["Precio promedio de una visita preventiva.", "Promedio simple de las oficinas", "Tabla tarifas: Visita preventiva"],
      "La correctiva más costosa": ["La oficina con la visita más cara.", "El mayor valor", "Tabla tarifas: Visita correctiva"],
      "Elementos con precio": ["Repuestos con precio pactado.", "Filas de elementos", "Tabla tarifas"],
      "Casos registrados": ["Todo lo reportado a la mesa de ayuda.", "Filas con número de caso", "Tabla incidentes"],
      "Incidentes": ["Casos por fallas.", "Casos de tipo Incidente ÷ total", "Tabla incidentes: Tipo de caso"],
      "Requerimientos de servicio": ["Solicitudes que no son fallas.", "Casos que no son de tipo Incidente", "Tabla incidentes: Tipo de caso"],
      "Cumplen el ANS": ["Casos atendidos dentro del plazo.", "Casos en «cumple» ÷ casos no justificados × 100", "Tabla incidentes: C o N"],
      "Tiempo promedio de atención": ["Lo que se demora un caso.", "Promedio de los minutos de soporte", "Tabla incidentes: tiempo de soporte"],
      "Siguen abiertos": ["Casos sin cerrar.", "Estado Pendiente o Reactivado", "Tabla incidentes: Estado"],
      "Lo que más se repite": ["El motivo más común.", "La categoría con más casos ÷ total", "Tabla incidentes: Categoria solución"],
      "En tres motivos": ["Qué tan concentradas están las fallas.", "Casos de los tres motivos más frecuentes ÷ total × 100", "Tabla incidentes: Categoria solución"],
      "Motivos distintos": ["Variedad de motivos.", "Categorías distintas", "Tabla incidentes: Categoria solución"],
      "Sin elemento registrado": ["Casos sin decir qué se dañó.", "Casos con el elemento vacío o en 0", "Tabla incidentes: Elemento"],
      "Oficinas con casos": ["Oficinas que han reportado.", "Oficinas distintas con caso", "Tabla incidentes: Oficina"],
      "La que más reporta": ["La oficina con más casos.", "La de más filas", "Tabla incidentes: Oficina"],
      "Con cinco casos o más": ["Oficinas que reportan seguido.", "Oficinas con 5 casos o más", "Tabla incidentes: Oficina"],
      "Fallas masivas": ["Caídas de alcance nacional.", "Casos cuya oficina dice «Nacional masivo»", "Tabla incidentes: Oficina"],
      "Sin oficina registrada": ["Casos sin oficina.", "Casos con la oficina vacía o en 0", "Tabla incidentes: Oficina"],
      "Oficinas escaladas a visita": ["Oficinas que necesitaron una visita en sitio.", "Oficinas distintas (por ID), no solicitudes", "Tabla mantenimientos: ID_DIGITURNO"],
      "Escalamiento a sitio": ["Qué tanto termina en visita.", "Oficinas escaladas ÷ incidentes no justificados de todo el período × 100", "Tabla mantenimientos y Tabla incidentes"],
      "Días hábiles del proveedor": ["Lo que se demora la visita del proveedor.", "Promedio de los días de visita del proveedor", "Tabla mantenimientos: días de visita"],
      "Días hábiles de Nueva EPS": ["Lo que se demora la visita de Nueva EPS.", "Promedio de los días de visita de Nueva EPS", "Tabla mantenimientos: Dias Visita NEPS"],
      "Oficinas solucionadas": ["Oficinas que ya quedaron bien.", "Oficinas con Solucionado = SÍ ÷ escaladas", "Tabla mantenimientos: Solucionado"],
      "Con segunda visita": ["Casos que necesitaron volver.", "Con fecha de segunda visita", "Tabla mantenimientos"],
      "Lo que más se daña": ["El elemento con más fallas.", "El elemento con más oficinas distintas", "Tabla mantenimientos: Parte o Elemento con falla"],
      "Parte del sistema": ["Dónde está la falla.", "La parte con más oficinas distintas", "Tabla mantenimientos: Parte del sistema que presenta la falla"],
      "Valor de las visitas": ["Costo de las visitas solicitadas.", "Suma de VALOR VISITA", "Tabla mantenimientos"],
      "Valor de los elementos": ["Costo de los repuestos solicitados.", "Suma de VALOR ELEMENTO", "Tabla mantenimientos"],
      "Oficinas": ["Oficinas con solicitud de visita.", "Oficinas distintas (por ID)", "Tabla mantenimientos"],
      "Regional con más": ["Dónde se concentran.", "La regional con más oficinas distintas", "Tabla mantenimientos: Regional"],
      "Departamento con más": ["Dónde se concentran.", "El departamento con más oficinas distintas", "Tabla mantenimientos: Departamento"],
      "Con más de una solicitud": ["Oficinas que repiten.", "Oficinas con dos solicitudes o más", "Tabla mantenimientos: ID_DIGITURNO"]
    },
    pac: {
      "Visitas atendidas": ["Turnos PAC del período.", "Una visita es un turno atendido", ""],
      "Afiliados distintos": ["Personas que vinieron.", "Cada afiliado se cuenta una sola vez", ""],
      "Visitas por afiliado": ["Cuántas veces viene cada uno.", "Visitas ÷ afiliados distintos", ""],
      "Volvieron": ["Afiliados que vinieron más de una vez.", "Afiliados con 2 visitas o más ÷ afiliados distintos × 100", ""],
      "Oficinas con atención PAC": ["Dónde se atendió.", "Oficinas distintas con al menos una visita", ""],
      "Adultos mayores": ["Parte de los afiliados marcados como adulto mayor.", "Afiliados con la marca ÷ afiliados distintos × 100", ""],
      "Edad mediana": ["La mitad tiene menos de esa edad y la otra mitad, más.", "Mediana de la edad en la primera visita del período", ""],
      "Generación que más viene": ["El grupo etario con más afiliados.", "El grupo con más afiliados ÷ afiliados distintos", "Grupo etario, tal como viene en la base"],
      "Sin edad en la base": ["Afiliados sin el dato de edad.", "Afiliados sin edad ÷ afiliados distintos", ""],
      "Oficina con más visitas": ["La oficina que más atiende PAC.", "La de más visitas ÷ total", ""],
      "Regional con más visitas": ["La regional que más atiende PAC.", "La de más visitas ÷ total", ""],
      "Vienen de otro municipio": ["Visitas de personas que viven fuera del municipio de la oficina.", "Visitas de otro municipio ÷ visitas con residencia conocida × 100", ""],
      "En las 5 oficinas más visitadas": ["Qué tan concentrada está la demanda.", "Visitas de las 5 primeras oficinas ÷ total × 100", ""],
      "Servicio más pedido": ["El servicio con más turnos.", "Visitas del servicio ÷ total × 100", ""],
      "Trámite más frecuente": ["El subservicio con más turnos.", "El subservicio con más visitas", ""],
      "Trámites distintos": ["Variedad de trámites.", "Subservicios distintos", ""],
      "Turnos suspendidos": ["Turnos que no terminaron.", "Visitas marcadas como suspendidas ÷ total", ""],
      "Espera promedio": ["Desde que pide el turno hasta que lo llaman.", "Suma de las esperas ÷ visitas con el dato", ""],
      "Esperaron 15 min o menos": ["Parte de las visitas que esperó poco.", "Visitas marcadas en 15 minutos ÷ visitas con espera × 100", ""],
      "Atención promedio": ["Lo que dura el turno con el asesor.", "Suma de las atenciones ÷ visitas con el dato", ""],
      "Espera de adultos mayores": ["Si los adultos mayores esperan más o menos que los demás.", "Promedio de espera de las visitas de adultos mayores", ""]
    },
    quejas: {
      "Registros": ["Todo lo que trae la tabla.", "Filas de la selección: quejas y felicitaciones", "Una fila por registro"],
      "Quejas": ["Registros que no son felicitaciones.", "Registros − felicitaciones", "Tipo Proceso"],
      "Felicitaciones": ["Mensajes positivos.", "Filas con Tipo Proceso = FELICITACIONES", "Tipo Proceso"],
      "En gestión": ["Lo que falta por responder.", "Registros cuyo estado no es cerrado ni resuelto", "Nombre Estado Queja"],
      "Mes con más quejas": ["El mes de mayor llegada.", "El mes con más quejas, sin contar felicitaciones", "Mes (Número)"],
      "Regional con más quejas": ["Dónde se concentran.", "La regional con más quejas ÷ total de quejas", "Regional"],
      "Zonal con más quejas": ["Dónde se concentran.", "La zonal con más quejas", "Zonal"],
      "Municipio con más quejas": ["Dónde se concentran.", "El municipio con más quejas", "Municipio"],
      "Municipios": ["Municipios con al menos una queja.", "Municipios distintos", "Municipio"],
      "Motivo principal": ["De qué se quejan más.", "El tipo de proceso con más quejas ÷ total de quejas", "Tipo Proceso"],
      "Motivos distintos": ["Variedad de motivos.", "Tipos de proceso distintos", "Tipo Proceso"],
      "Canal por donde más llegan": ["Por dónde entran.", "El canal con más registros ÷ total", "Canal Recepción Queja"],
      "Áreas": ["Áreas con registros asignados.", "Áreas distintas", "Nombre Área"],
      "Áreas con quejas en gestión": ["Áreas que deben responder.", "Áreas con al menos un registro sin cerrar", "Nombre Área y Nombre Estado Queja"],
      "Área con más en gestión": ["El área con más por responder.", "La de más registros sin cerrar ni resolver", "Nombre Área y Nombre Estado Queja"]
    },
    mejora: {
      "Planes de mejora": ["Planes con al menos un hallazgo en la selección.", "Combinaciones distintas de año, oficina y fecha del informe", "Año del plan, Nombre de Oficina y Fecha que llegó el informe"],
      "Hallazgos": ["Lo que encontraron las auditorías.", "Filas de la selección", "Una fila por hallazgo"],
      "Hallazgos cerrados": ["Hallazgos dados por cerrados.", "Estado cerrado ÷ total de hallazgos", "Estado de Hallazgo"],
      "Hallazgos pendientes": ["Los que siguen abiertos.", "Total − cerrados. Vencido: abierto y con fecha de terminación anterior a hoy", "Estado de Hallazgo y Fecha de Terminación"],
      "Cumplimiento": ["Avance de todo el conjunto.", "Hallazgos cerrados ÷ total × 100", "Estado de Hallazgo"],
      "Planes vencidos sin cerrar": ["Planes que pasaron su fecha y aún tienen hallazgos abiertos.", "Hoy > última fecha de terminación del plan, con hallazgos abiertos", "Fecha de Terminación"],
      "Próximos a vencer": ["Planes a los que les quedan 30 días o menos.", "Última fecha de terminación − hoy ≤ 30 días", "Fecha de Terminación"],
      "En plazo": ["Planes abiertos con tiempo.", "Les quedan más de 30 días", "Fecha de Terminación"],
      "Sin fechas o por revisar": ["Planes sin fecha o con la terminación antes del inicio.", "Planes sin fecha de terminación + planes con fechas que no cuadran", "Fecha de Inicio y Fecha de Terminación"],
      "Cerrados": ["Planes terminados.", "Planes con todos sus hallazgos cerrados", "Estado de Hallazgo"],
      "Riesgo alto de traslado": ["Planes que podrían pasar a investigación.", "Planes con riesgo ALTO", "Riesgo de traslado a investigación"],
      "Riesgo medio": ["Planes con riesgo intermedio.", "Planes con riesgo MEDIO", "Riesgo de traslado a investigación"],
      "Riesgo bajo": ["Planes con poco riesgo.", "Planes con riesgo BAJO", "Riesgo de traslado a investigación"],
      "Sin registro de riesgo": ["Planes a los que les falta el dato.", "Planes con el riesgo vacío", "Riesgo de traslado a investigación"],
      "Abiertos con nota de seguimiento": ["Planes abiertos que tienen una nota escrita.", "Planes abiertos con nota ÷ planes abiertos", "Seguimiento del plan"],
      "Oficinas auditadas": ["Oficinas con al menos un hallazgo.", "Oficinas distintas", "Nombre de Oficina"],
      "Departamentos": ["Departamentos con oficinas auditadas.", "Departamentos distintos", "Departamento"],
      "Oficina con más pendientes": ["Dónde falta más.", "La oficina con más hallazgos abiertos", "Nombre de Oficina y Estado de Hallazgo"],
      "Criterio principal": ["El gran tema de los hallazgos.", "El criterio con más hallazgos ÷ total", "Criterio"],
      "Tipificación más frecuente": ["El tipo de hallazgo más común.", "La tipificación con más hallazgos", "Tipificación"],
      "El detalle que más se repite": ["El motivo puntual más común.", "La subtipificación con más hallazgos", "Subtipificación"],
      "Sin criterio asignado": ["Hallazgos por clasificar.", "Hallazgos con el criterio vacío", "Criterio"],
      "Áreas con pendientes": ["Áreas que deben actuar.", "Áreas con al menos un hallazgo abierto", "Responsable y Estado de Hallazgo"],
      "Área con más abiertos": ["El área con más por hacer.", "La de más hallazgos abiertos", "Responsable y Estado de Hallazgo"],
      "Vencidos": ["Hallazgos abiertos fuera de fecha.", "Abiertos con fecha de terminación anterior a hoy", "Fecha de Terminación"],
      "Sin área asignada": ["Hallazgos sin responsable.", "Hallazgos con el responsable vacío", "Responsable"],
      "Analistas": ["Personas que acompañan los planes.", "Analistas distintos", "Responsable Dirección de Experiencia"],
      "Hallazgos por analista": ["Carga promedio.", "Hallazgos ÷ analistas", "Responsable Dirección de Experiencia"],
      "Mayor cierre": ["Quien ha cerrado más de lo suyo.", "Mayor % de hallazgos cerrados", "Responsable Dirección de Experiencia y Estado de Hallazgo"],
      "Vencidos por gestionar": ["Hallazgos abiertos fuera de fecha.", "Abiertos con fecha de terminación anterior a hoy", "Fecha de Terminación"]
    }
  };
  window.CALCULOS = C;

  function n(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim(); }
  var clave = (location.pathname.match(/tablero-(\w+)\.html/) || [])[1], M = C[clave]; if (!M) return;
  var IX = {}, PRE = []; Object.keys(M).forEach(function (k) { var q = n(k); if (/\*$/.test(q)) PRE.push([q.slice(0, -1).trim(), M[k]]); else IX[q] = M[k]; });
  function busca(t) { t = n(t); return IX[t] || (PRE.filter(function (p) { return t.indexOf(p[0]) === 0; })[0] || [])[1] || null; }
  window.CALCULO_DE = busca;

  /* tarjetas con número, semáforos, resúmenes y los paneles que son un solo indicador */
  var SEL = ".kpi, .sem, .rs-c, .panel, .card, .pn";
  function titulo(e) { var x = e.querySelector(e.classList.contains("kpi") ? ".t" : e.classList.contains("sem") ? ".sem-t" : e.classList.contains("rs-c") ? "small" : "h3"); return x ? x.textContent : ""; }
  var css = document.createElement("style");
  css.textContent = ".kpi,.sem,.rs-c{cursor:help}#calc-tip{position:fixed;z-index:9999;max-width:320px;background:#0D2147;color:#DCE6F5;border-radius:13px;padding:12px 15px;font:400 13px/1.45 Outfit,'Century Gothic','Segoe UI',sans-serif;pointer-events:none;opacity:0;transition:opacity .14s;box-shadow:0 16px 40px -10px rgba(0,0,0,.45);text-align:left}#calc-tip.on{opacity:1}#calc-tip b{display:block;color:#fff;font-size:14px;font-weight:650;margin-bottom:2px}#calc-tip .fx{display:block;margin-top:7px;color:#8FE3DC}#calc-tip .src{display:block;margin-top:6px;color:#9DB3D3;font-size:12.5px}@media print{#calc-tip{display:none}}";
  document.head.appendChild(css); var tip = document.createElement("div"); tip.id = "calc-tip"; tip.setAttribute("role", "tooltip"); document.body.appendChild(tip);
  function e_(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  var act = null;
  function ver(e) {
    var k = e.target.closest && e.target.closest(".kpi, .sem, .rs-c"), t = k && titulo(k), d = k && busca(t);
    if (!k && e.target.closest) { var h = e.target.closest("h3"); if (h) { t = h.textContent; d = IX["~" + n(t)]; if (d) k = h; } }
    if (!d) k = null; if (k === act) return; act = k; if (!k) return tip.classList.remove("on");
    tip.innerHTML = "<b>" + e_(t) + "</b>" + e_(d[0]) + '<span class="fx">' + e_(d[1]) + "</span>" + '<span class="src">' + e_(d[2] || "") + (F[clave] && !/Tabla|Base/.test(d[2] || "") ? (d[2] ? (/[.]$/.test(d[2]) ? " " : ". ") : "") + e_(F[clave]) + "." : "") + "</span>";
    tip.classList.add("on"); var r = k.getBoundingClientRect(), w = tip.offsetWidth, a = tip.offsetHeight; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px"; tip.style.top = (r.bottom + a + 14 < innerHeight ? r.bottom + 8 : Math.max(8, r.top - a - 8)) + "px";
  }
  document.addEventListener("pointerover", function (e) { if (e.pointerType !== "touch") ver(e); });
  document.addEventListener("focusin", function (e) { if (e.target.matches && e.target.matches(".kpi:focus-visible, .sem:focus-visible")) ver(e); });
  document.addEventListener("click", function (e) { act = null; ver(e); }); document.addEventListener("scroll", function () { act = null; tip.classList.remove("on"); }, true);
  new MutationObserver(function () { Array.prototype.forEach.call(document.querySelectorAll(".kpi:not([tabindex]), .sem:not([tabindex])"), function (k) { k.tabIndex = 0; }); }).observe(document.body, { childList: true, subtree: true });
})();
