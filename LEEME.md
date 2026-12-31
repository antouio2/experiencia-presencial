# Experiencia Presencial · Páginas de conocimiento

Sitio estático de la Dirección de Experiencia Presencial de Nueva EPS: subprocesos,
modelos de atención, simuladores y tableros de control, en tres páginas.

No usa frameworks, ni compilación, ni dependencias externas: son archivos HTML, CSS
y JavaScript planos. Cualquier persona con un editor de texto puede modificarlos y
volverlos a subir.

> **Guía completa de edición:** abrir `guia-edicion.html` en el navegador.
> Explica paso a paso cómo cambiar textos, colores, ilustraciones y simulaciones,
> cómo publicar los cambios y qué se necesita para alojar el sitio en SharePoint.

---

## Inventario de archivos

### Páginas

| Archivo | Qué es | Enlaces directos |
|---|---|---|
| `conocimiento.html` | Los 4 subprocesos en un solo lugar, unidos por la vuelta que da el trabajo entre ellos. Los textos salen de `contenido.js`; la escena está en `sub/escena.js`, la interfaz en `sub/app.js` y el diseño en `mod/mod.css` (común con los modelos) y `sub/sub.css`. Si el equipo no puede con la escena, usa las fotos `img-*.jpg`. Un enlace viejo a un modelo (`#oaa` … `#abt`) lleva a `modelos.html` | `#arquitectura` `#operativa` `#informacion` `#control` `#ciclo` |
| `modelos.html` | Los 6 modelos de atención, recorriendo el territorio. Los textos salen de `contenido-modelos.js`; el paisaje y las sedes están en `mod/escena.js`, la interfaz en `mod/app.js` y el diseño en `mod/mod.css`. Si el equipo no puede con la escena, usa las ilustraciones `hero-*.svg` | `#oaa` `#paf` `#paa` `#pod` `#ait` `#abt` |
| `simulador-nuevo.html` | Simulador de oficinas. Se activa con el archivo de datos centralizado, igual que los tableros. Su código está en la carpeta `sim/`: `datos.js` (lee las tablas), `motor.js` (cálculo), `oficinas.js` (cómo se ve cada sede), `escena.js` y `gente.js` (la sala y las personas), `sonido.js` (voces y sonidos), `app.js` (interfaz), `sim.css` y los dos `logo`. La calidad de la imagen se ajusta sola al equipo y se puede cambiar en el menú de los tres puntos | `#oficina=ID` |
| `tableros.html` | Solo redirige: con `#clave` lleva a ese tablero; sin ella, a la página de SharePoint donde se eligen | `#portafolio` `#capacidad` `#requerimientos` `#proyectos` `#filas` `#pac` `#quejas` `#mejora` |
| `tablero-portafolio.html` | Tablero de portafolio | |
| `tablero-requerimientos.html` | Tablero de requerimientos | |
| `tablero-mejora.html` | Tablero de planes de mejora | |
| `tablero-capacidad.html` | Tablero de capacidad operativa y novedades | |
| `tablero-proyectos.html`, `tablero-filas.html`, `tablero-pac.html`, `tablero-quejas.html` | Tableros de proyectos, gestión de filas, PAC y quejas | |
| `app-presentaciones.html` | Entrada del generador de presentaciones | |
| `guia-edicion.html` | Guía de mantenimiento | |
| `index.html`, `404.html` | Redirigen la raíz y los enlaces antiguos a su página actual (`simulador.html` lleva a `simulador-nuevo.html`) | |

### Contenido (aquí se edita el texto)

| Archivo | Qué contiene |
|---|---|
| `contenido.js` | Textos y colores de los 4 subprocesos, cómo se conectan (`CONEXION`) y a cuál corresponde cada situación (`SITUACIONES`) |
| `contenido-modelos.js` | Textos y colores de los 6 modelos, y el bloque `ENFOQUE_DIFERENCIAL` que se muestra en todos |
| `tableros-lista.js` | Nombre, orden, color y destino de los 8 tableros |

### Motor (normalmente no se toca)

| Archivo | Qué hace |
|---|---|
| `estilos.css`, `unificado.css` | Diseño general y barra de pestañas |
| `tablero-escena.js`, `tablero-escena.css`, `tablero-medidas.js`, `tres.min.js` | Vista «Explorar» de cada tablero, la pantalla mitad y mitad y el botón Descargar. Qué muestra cada pestaña está en `tablero-medidas.js` |
| `tablero-variables.js` | Variables de «Cruzar» y del color en la vista «Explorar» |
| `tablero-calculos.js` | Lo que sale al pasar el cursor por cada indicador: qué es, cómo se calcula y de qué columna viene |
| `diseno.css`, `diseno.js`, `outfit.woff2` | Diseño de los tableros: menú lateral, color, movimiento, filtrar desde la gráfica, ampliar, buscador (Ctrl K: preguntas, gráficos, filtros, datos y los demás tableros) y modo presentación |
| `tablero-portafolio.js`, `tablero.css`, `mapa-colombia.js`, `lector-xlsx.js`, `datos-dep.js` | Tablero de portafolio |
| `tablero-motor.js`, `tablero-graficos.css` | Piezas comunes de los tableros de requerimientos y planes de mejora |
| `tablero-requerimientos.js`, `tablero-mejora.js`, `tablero-capacidad.js` | Lectura del Excel, indicadores y gráficos de cada tablero (bloque CONFIG al inicio) |
| `datos-dep.js`, `lector-xlsx.js` | Carga del archivo completo o de uno solo para el tablero; rechaza hojas y archivos con contraseña |
| `tablero-ppt.js`, `pptxgen.bundle.js`, carpeta `ppt/` | Presentaciones en PowerPoint con la plantilla corporativa 2026 |
| `tablero-*-ppt.js` | Diapositivas de cada tablero (los 8 tienen) |

### Imágenes

| Archivo | Uso |
|---|---|
| `img-*.jpg` | Banners de los subprocesos |
| `hero-*.svg` | Banners de los modelos (vectoriales) |

---

## Cómo editar un texto

Todo el contenido visible de los modelos está en **`contenido-modelos.js`**, en un
bloque por modelo. Para cambiar una frase basta con editarla entre comillas y guardar.

```js
"oaa": {
  nombre:  "Oficina de Atención al Afiliado (OAA)",
  resumen: "Oficina física con capacidad resolutiva en ciudades grandes.",
  entrada: "Espacio físico destinado a ...",      // párrafo del banner
  ficha:   ["Tradicional", "Ciudades grandes", "Más de 10.000 afiliados"],

  frentes: [ { t: "Título", icono: "edificio", d: "Descripción" } ],

  pasosTitulo: "Características particulares",
  pasos:       [ { t: "Título corto", d: "Descripción" } ],

  detalleTitulo: "Cómo fluye la atención",
  items:         [ { t: "Etapa", d: "Qué pasa en esa etapa" } ]
}
```

Iconos disponibles para `frentes`: `plano`, `pin`, `ciclo`, `escudo`, `edificio`,
`pantalla`, `personas`, `chip`, `grafica`.

---

## Cómo publicar un cambio

1. Editar el archivo en el computador.
2. En el repositorio: **Add file → Upload files**.
3. Arrastrar el archivo modificado (reemplaza al anterior).
4. Escribir una descripción corta y **Commit changes**.
5. El sitio se actualiza solo en uno o dos minutos.

---

## Alojamiento

Hoy el sitio se sirve como páginas estáticas desde el repositorio.
Las opciones para moverlo a infraestructura propia, y lo que hay que solicitar
a TI en cada caso, están explicadas en `guia-edicion.html`, sección
**"Alojar el sitio en SharePoint"**.
