# Experiencia Presencial · Páginas de conocimiento

Sitio estático con las páginas de los **subprocesos** y los **modelos de atención**
de la Dirección de Experiencia Presencial de Nueva EPS.

No usa frameworks, ni compilación, ni dependencias externas: son archivos HTML, CSS
y JavaScript planos. Cualquier persona con un editor de texto puede modificarlos y
volverlos a subir.

> **Guía completa de edición:** abrir `guia-edicion.html` en el navegador.
> Explica paso a paso cómo cambiar textos, colores, ilustraciones y simulaciones,
> cómo publicar los cambios y qué se necesita para alojar el sitio en SharePoint.

---

## Inventario de archivos

### Motor compartido

| Archivo | Qué hace | ¿Se edita? |
|---|---|---|
| `estilos.css` | Estilos de todas las páginas | Solo para cambios de diseño global |
| `pagina.js` | Motor de las páginas de **subproceso** | No |
| `pagina-modelos.js` | Motor de las páginas de **modelo** | No |
| `simulacion.js` | Simulaciones animadas de los modelos | Solo el bloque `ESCENARIOS` del inicio |
| `simulacion.css` | Estilos de las simulaciones | Solo para cambios de diseño |

### Contenido (aquí se edita el texto)

| Archivo | Qué contiene |
|---|---|
| `contenido.js` | Textos y colores de los 4 subprocesos |
| `contenido-modelos.js` | Textos y colores de los 6 modelos de atención |

### Páginas

| Archivo | Página |
|---|---|
| `index.html`, `control.html`, `arquitectura.html`, `operativa.html`, `informacion.html` | Subprocesos |
| `oaa.html`, `paf.html`, `paa.html`, `pod.html`, `ait.html`, `abt.html` | Modelos de atención |
| `guia-edicion.html` | Guía de mantenimiento |

### Imágenes

| Archivo | Uso |
|---|---|
| `img-*.jpg` | Banners de las páginas de subproceso |
| `hero-*.svg` | Banners de las páginas de modelo (vectoriales, editables con cualquier editor SVG o de texto) |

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
