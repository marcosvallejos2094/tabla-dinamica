<div align="center">

**Español** · [English](README.en.md)

<img src="imagenes/logo.svg" height="96" alt="">

# tabla-dinamica

[![pruebas](https://github.com/marcosvallejos2094/tabla-dinamica/actions/workflows/pruebas.yml/badge.svg)](https://github.com/marcosvallejos2094/tabla-dinamica/actions/workflows/pruebas.yml) [![npm](https://img.shields.io/npm/v/tabla-dinamica?color=0b6e8f&label=npm)](https://www.npmjs.com/package/tabla-dinamica) [![descargas](https://img.shields.io/npm/dm/tabla-dinamica?color=0b6e8f&label=descargas)](https://www.npmjs.com/package/tabla-dinamica) [![licencia](https://img.shields.io/badge/licencia-Apache%202.0-0b6e8f)](LICENSE) [![dependencias](https://img.shields.io/badge/dependencias-0-0b6e8f)](package.json) [![documentación](https://img.shields.io/badge/documentación-6%20idiomas-0b6e8f)](https://marcosvallejos2094.github.io/tabla-dinamica/)

**Tabla dinámica (pivot) para la web, sin dependencias.**

Agrupá, compará, filtrá y exportá a Excel cientos de miles de registros, en el navegador.<br>
El cálculo lo hace un núcleo en WebAssembly; vos ponés un elemento HTML.

[**Documentación y ejemplos en vivo**](https://marcosvallejos2094.github.io/tabla-dinamica/) &nbsp;·&nbsp;
[Probá con tus datos](https://marcosvallejos2094.github.io/tabla-dinamica/#probar) &nbsp;·&nbsp;
[Probala en línea](#probala-en-línea) &nbsp;·&nbsp;
[Comparación](https://marcosvallejos2094.github.io/tabla-dinamica/#comparacion)

<a href="https://marcosvallejos2094.github.io/tabla-dinamica/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="imagenes/portada_oscuro.webp">
    <img src="imagenes/portada_claro.webp" alt="La tabla dinámica en la página de documentación: ventas por sucursal y año, con montos abreviados y variación contra el año anterior." width="900">
  </picture>
</a>

### Funciona con

<table><tr><td align="center" width="86"><img src="imagenes/frameworks/javascript.svg" width="36" height="36" alt=""><br><sub><b>JavaScript</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/react.svg" width="36" height="36" alt=""><br><sub><b>React</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/nextjs.svg" width="36" height="36" alt=""><br><sub><b>Next.js</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/vue.svg" width="36" height="36" alt=""><br><sub><b>Vue</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/angular.svg" width="36" height="36" alt=""><br><sub><b>Angular</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/svelte.svg" width="36" height="36" alt=""><br><sub><b>Svelte</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/astro.svg" width="36" height="36" alt=""><br><sub><b>Astro</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/reactrouter.svg" width="36" height="36" alt=""><br><sub><b>React Router</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/nuxt.svg" width="36" height="36" alt=""><br><sub><b>Nuxt</b></sub></td></tr><tr><td align="center" width="86"><img src="imagenes/frameworks/preact.svg" width="36" height="36" alt=""><br><sub><b>Preact</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/solid.svg" width="36" height="36" alt=""><br><sub><b>Solid</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/jquery.svg" width="36" height="36" alt=""><br><sub><b>jQuery</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/lit.svg" width="36" height="36" alt=""><br><sub><b>Lit</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/htmx.svg" width="36" height="36" alt=""><br><sub><b>htmx</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/alpinejs.svg" width="36" height="36" alt=""><br><sub><b>Alpine.js</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/electron.svg" width="36" height="36" alt=""><br><sub><b>Electron</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/tauri.svg" width="36" height="36" alt=""><br><sub><b>Tauri</b></sub></td></tr></table>

Documentación en [Español](https://marcosvallejos2094.github.io/tabla-dinamica/) · [Avañeʼẽ](https://marcosvallejos2094.github.io/tabla-dinamica/gn/) · [Jopara](https://marcosvallejos2094.github.io/tabla-dinamica/jopara/) · [English](https://marcosvallejos2094.github.io/tabla-dinamica/en/) · [Português](https://marcosvallejos2094.github.io/tabla-dinamica/pt/) · [中文](https://marcosvallejos2094.github.io/tabla-dinamica/zh/)

</div>

## Por qué

- **Gratis y abierta de verdad.** Apache 2.0 con todo incluido: sin versión paga y sin límite de datos.
- **Cero dependencias.** Un solo paquete de ≈ 136 KB comprimido, con el núcleo adentro. No hay que configurar el empaquetador ni servir un `.wasm`.
- **Rápida y privada.** Todos los niveles se calculan en una sola pasada: 100 000 registros en dos ejes, calculados y dibujados, en menos de 70 ms en una notebook común (Core i5), sin que los datos salgan del navegador.
- **Pensada para datos de un sistema de gestión.** Relaciones por id que no mezclan homónimos, selección con su orden, etiquetas de varios valores y monedas con su tasa.
- **Fechas como las piensa un analista.** Línea de tiempo (año, trimestre, mes, semana, día) y partes para comparar entre años: mes, día de la semana y hora del día.
- **Mostrar valores como.** Porcentajes, acumulado, ranking, diferencia y variación con el período anterior, lado a lado en la misma tabla.
- **Se integra con tu diseño.** Hereda tu fuente, sigue tu modo oscuro, toma las variables de Bootstrap y abrevia montos como Power BI (`4,2 K`, `776 mil M`).
- **En tu idioma.** Español, guaraní, jopara, inglés, portugués y chino; `agregarIdioma()` suma otros.

## Rendimiento: medido, no prometido

La misma tabla (sucursal y categoría por año, con la suma de ventas) armada con cada
librería de código abierto y medida en Chrome real. Tiempo desde los datos en memoria
hasta la tabla dibujada; mediana de 7 corridas.

| Librería | Peso (gzip) | 10.000 registros | 100.000 | 500.000 |
|---|---:|---:|---:|---:|
| **tabla-dinamica** (núcleo incluido) | 111 KB | 32 ms | 66 ms | 129 ms |
| **tabla-dinamica/ligera** (núcleo aparte) | 85,0 KB | 34 ms | 58 ms | 139 ms |
| PivotTable.js (solo dibuja la tabla) | 40,3 KB | 25 ms | 72 ms | 218 ms |
| PivotTable.js (con su interfaz) | 108 KB | 80 ms | 140 ms | 484 ms |
| Perspective | 4.738 KB | 396 ms | 793 ms | 2.809 ms |

Medido el 29 de noviembre de 2026 en una notebook Intel Core i5-1335U con Chrome 158.
Los resultados cambian según el equipo. PivotTable.js sin interfaz es más liviano y
rápido, pero dibuja una tabla fija y necesita jQuery. Solo se comparan librerías de
código abierto; las marcas son de sus dueños.
[Cómo se midió y cómo repetirlo](rendimiento/README.md) · [gráficos en el sitio](https://marcosvallejos2094.github.io/tabla-dinamica/#rendimiento)

## Empezar en un minuto

```sh
npm install tabla-dinamica
```

```html
<tabla-dinamica filas="sucursal" columnas="fecha:anio" medidas="total" abreviar></tabla-dinamica>

<script type="module">
  import "tabla-dinamica";
  import "tabla-dinamica/estilos.css";

  await document.querySelector("tabla-dinamica").cargar({
    datos: [
      { sucursal: "Centro", fecha: "2026-01-05", total: 70000 },
      { sucursal: "Norte", fecha: "2025-11-20", total: 35000 },
    ],
    campos: {
      sucursal: { etiqueta: "Sucursal" },
      fecha: { tipo: "fecha", etiqueta: "Fecha" },
      total: { tipo: "numero", formato: "moneda", etiqueta: "Venta" },
    },
  });
</script>
```

Cómo usarla en React, Next.js, Vue, Angular, Solid o Node: [Cómo implementar](https://marcosvallejos2094.github.io/tabla-dinamica/#implementacion).

## Probala en línea

Sin instalar nada: cada botón abre un proyecto completo en el navegador, que instala
`tabla-dinamica` desde npm y muestra la tabla funcionando. Se puede editar, correr y
guardar una copia propia. El código está en [`ejemplos/editores/`](ejemplos/editores).

| Framework | StackBlitz | CodeSandbox | Código |
|---|:---:|:---:|---|
| **JavaScript** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/javascript?file=src/main.js) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/javascript?file=/src/main.js) | [`javascript/`](ejemplos/editores/javascript) |
| **React** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/react?file=src/App.jsx) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/react?file=/src/App.jsx) | [`react/`](ejemplos/editores/react) |
| **Vue** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/vue?file=src/App.vue) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/vue?file=/src/App.vue) | [`vue/`](ejemplos/editores/vue) |
| **Angular** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/angular?file=src/ventas.component.ts) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/angular?file=/src/ventas.component.ts) | [`angular/`](ejemplos/editores/angular) |
| **Svelte** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/svelte?file=src/App.svelte) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/svelte?file=/src/App.svelte) | [`svelte/`](ejemplos/editores/svelte) |
| **Solid** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/solid?file=src/App.jsx) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/solid?file=/src/App.jsx) | [`solid/`](ejemplos/editores/solid) |

## Funcionalidades

- Agrupa filas y columnas por niveles; abrir y cerrar cada grupo con un clic.
- Relaciones por id (homónimos numerados «(2)»), booleanos, selección y campos de varios valores.
- Fechas por año, trimestre, mes, semana ISO o día; fecha y hora también por hora, en la zona horaria que se pida.
- Medidas: suma, promedio, mínimo, máximo, recuento y recuento de distintos.
- Formatos de moneda (con conversión por tasa), porcentaje y horas; montos abreviados opcionales.
- Filtros por valores y por rangos, con chips; conservan lo abierto.
- Estado para guardar y restaurar (niveles, abiertos, medidas, orden, filtros), y recarga de datos sin perder la vista.
- Ordenar filas tocando la medida; invertir ejes; expandir todo.
- Exporta a `.xlsx` con título y encabezados combinados.
- Tema claro y oscuro; todo se ajusta con variables CSS `--tdin-*`.

## Instalación

| Gestor | Comando |
|---|---|
| npm | `npm install tabla-dinamica` |
| pnpm | `pnpm add tabla-dinamica` |
| Yarn | `yarn add tabla-dinamica` |
| Bun | `bun add tabla-dinamica` |
| Deno | `deno add npm:tabla-dinamica` |

Todos instalan el mismo paquete, publicado en
[npmjs.com/package/tabla-dinamica](https://www.npmjs.com/package/tabla-dinamica). No hace falta configurar el
empaquetador ni servir un `.wasm`: el núcleo WebAssembly viaja dentro del JS.

**Sin instalar nada**, desde un CDN, en cualquier página HTML:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tabla-dinamica/dist/tabla_dinamica.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/tabla-dinamica/dist/tabla_dinamica.js"></script>
```

**Qué se importa**

| Importación | Para qué |
|---|---|
| `import "tabla-dinamica"` | registra el elemento `<tabla-dinamica>` |
| `import { MotorTabla } from "tabla-dinamica"` | el motor sin interfaz (Node, workers) |
| `import "tabla-dinamica/ligera"` | lo mismo, con el núcleo como archivo `.wasm` aparte: unos 28 KB menos comprimido (ver abajo) |
| `tabla-dinamica/estilos.css` | los estilos |
| `tabla-dinamica/capa.css` | los mismos estilos dentro de `@layer tabla-dinamica` |

**Versión ligera.** `tabla-dinamica` trae el núcleo WebAssembly dentro del JavaScript
para funcionar en cualquier empaquetador sin configurar nada. `tabla-dinamica/ligera`
tiene la misma API pero descarga el núcleo como archivo `.wasm` aparte y lo compila
mientras llega. Funciona directo desde un CDN y con Vite, webpack 5, Rollup, Parcel y
Next.js; con esbuild hay que copiar `node_modules/tabla-dinamica/dist/tabla_dinamica.wasm`
junto al archivo resultante. En Node, usar `tabla-dinamica`.

## Uso

```html
<link rel="stylesheet" href="node_modules/tabla-dinamica/dist/tabla_dinamica.css">
<script type="module">
  import "tabla-dinamica";

  await document.querySelector("tabla-dinamica").cargar({
    datos: [
      { sucursal: "Centro", fecha: "2026-11-02", total: 125000 },
      { sucursal: "Norte",  fecha: "2026-11-03", total: 98000 },
    ],
    campos: {
      sucursal: { etiqueta: "Sucursal" },
      fecha:    { tipo: "fecha", etiqueta: "Fecha" },
      total:    { tipo: "numero", etiqueta: "Venta (Gs)", decimales: 0 },
    },
  });
</script>

<tabla-dinamica filas="sucursal" columnas="fecha:mes" medidas="total"></tabla-dinamica>
```

### Campos

| `tipo` | Para qué | Opciones |
|---|---|---|
| `texto` (por defecto) | agrupar | `etiqueta`, `medida` |
| `relacion` | agrupar por id; valor `[id, nombre]` o `{ id, etiqueta }` | `etiqueta`, `medida` (por defecto sí) |
| `booleano` | agrupar en Sí / No | `etiqueta` |
| `seleccion` | agrupar con etiqueta y orden de cada opción | `opciones: [[valor, etiqueta], …]` |
| `etiquetas` | varios valores por registro (many2many) | `etiqueta`, `medida` |
| `fecha` | agrupar por período (ver abajo) | `etiqueta` |
| `fechahora` | además `:hora` y `:dia_hora`; texto sin zona = UTC | `utc` |
| `numero` | medir | `agregador` (`suma`, `promedio`, `minimo`, `maximo`), `decimales`, `formato` (`moneda`, `porcentaje`, `horas`), `moneda`, `campoMoneda` + `tasas` |

Períodos de fecha (`campo:periodo`):

| Línea de tiempo (con año) | Partes de la fecha (sin año, para comparar entre años) |
|---|---|
| `anio` Año | `numero_trimestre` Trimestre (T1…T4) |
| `trimestre` Trimestre y año (T4 2026) | `numero_mes` Mes (enero…diciembre) |
| `mes` Mes y año (noviembre 2026) — el de por defecto | `numero_semana` Semana (S1…S53) |
| `semana` Semana y año (S48 2026) | `dia_mes` Día del mes (1…31) |
| `dia` Día (28 nov 2026) | `dia_semana` Día de la semana (lunes…domingo) |
| `dia_hora` Día y hora (solo `fechahora`) | `hora` Hora del día, 00:00…23:00 (solo `fechahora`) |

`__recuento` cuenta registros. Un campo de categoría con `medida: true` (o una
`relacion`) aparece en Medidas como recuento de distintos. `false` cuenta como
vacío, salvo en `booleano`.

### Estilos: que parezca parte del proyecto

La tabla no impone su aspecto:

- **Hereda la fuente** de la página y su tamaño es relativo (`0.875em`).
- **Con Bootstrap** en la página, toma solas sus
  variables: `--bs-primary`, `--bs-body-bg`, `--bs-border-color`, `--bs-border-radius`…
- **Modo oscuro del proyecto**: en automático sigue a `.dark`, `[data-theme="dark"]`,
  `[data-bs-theme="dark"]` o `[data-color-scheme="dark"]` (y sus versiones claras);
  sin marca, al sistema.
- **`tema="heredar"`**: se mimetiza con el contenedor (color de texto, fondo y
  fuente); bordes y fondos salen de ese color. Darle a `--tdin-fondo-pagina` el
  fondo real del contenedor, para lo que queda fijo al hacer scroll y para los menús.
- **`densidad="compacta" | "normal" | "amplia"`**.
- Sin `!important`: cualquier estilo del proyecto la puede pisar. Las clases
  `tdin-*` son estables y se pueden usar para retoques.
- **Capas CSS**: `tabla-dinamica/capa.css` es la misma hoja dentro de
  `@layer tabla-dinamica`, para proyectos que ordenan sus estilos con `@layer`.
- Los menús se dibujan con `position: fixed`: no los corta un contenedor con
  `overflow: hidden`. Su capa es `--tdin-capa-menu` (1000).
- **Íconos propios**: `personalizarIconos({ filtro: "<svg …>" })` antes de crear las tablas.

Variables (en `tabla-dinamica` o en cualquier contenedor):

| Grupo | Variables |
|---|---|
| Tipografía | `--tdin-fuente`, `--tdin-tamanio`, `--tdin-interlineado`, `--tdin-peso-total`, `--tdin-peso-principal` |
| Espacio | `--tdin-espacio` (unidad base), `--tdin-alto-control`, `--tdin-celda-y`, `--tdin-celda-x`, `--tdin-sangria-base`, `--tdin-sangria` |
| Forma | `--tdin-radio`, `--tdin-radio-menu`, `--tdin-radio-chip`, `--tdin-grosor-borde` |
| Color | `--tdin-fondo`, `--tdin-fondo-valor`, `--tdin-fondo-encabezado`, `--tdin-fondo-menu`, `--tdin-fondo-hover`, `--tdin-fondo-pagina`, `--tdin-resaltado`, `--tdin-borde`, `--tdin-texto`, `--tdin-texto-suave`, `--tdin-acento`, `--tdin-acento-texto`, `--tdin-acento-hover`, `--tdin-enlace`, `--tdin-foco`, `--tdin-error`, `--tdin-sombra-menu` |
| Otros | `--tdin-capa-menu`, `--tdin-transicion`, `--tdin-ancho`, `--tdin-borde-tabla` |

```css
/* Ejemplo: la marca del proyecto. */
.mi-app tabla-dinamica {
  --tdin-acento: #0f766e;
  --tdin-radio: 2px;
}
```

### Atributos

`tema` (`auto` | `claro` | `oscuro` | `heredar`), `densidad`, `filas`, `columnas`, `medidas` (listas separadas por coma), `orden`
(`total desc`), `recuento`, `titulo`, `zona-horaria` (`America/Asuncion`),
`idioma` (formato de números, por defecto `es-PY`), `fuente` (URL de un JSON
con `{ campos, datos }`), `sin-enlace`, `nombre-archivo` y `abreviar`.

### Montos abreviados

Como en Power BI: `abreviar` muestra `4,2 K`, `1,2 M` o `776 mil M` (en inglés
`776B`, en portugués `776 bi`, en chino `7760亿`). El valor exacto aparece al
pasar el mouse y el xlsx lo guarda completo. Porcentajes, ranking y horas no
se abrevian.

```html
<tabla-dinamica abreviar></tabla-dinamica>      <!-- toda la tabla -->
```

```js
campos: { total: { tipo: "numero", formato: "moneda", abreviar: true } }   // un solo campo
```

### Mostrar valores como

Cada medida puede verse como su valor o relativa a otra celda, y puede ir
varias veces con modos distintos (columnas lado a lado). En la interfaz:
Medidas → Mostrar como → la medida.

```js
motor.medidas(["total", "total:pct_total", "total:var_columna"]);
```

| Modo | Qué muestra |
|---|---|
| `pct_total`, `pct_fila`, `pct_columna`, `pct_padre` | % del total, de la fila, de la columna o del grupo que la contiene |
| `acumulado`, `pct_acumulado` | suma de los grupos anteriores (en el orden natural: en el tiempo, para fechas) |
| `ranking` | puesto entre sus hermanos (1 = el mayor; empates comparten puesto) |
| `dif_fila`, `var_fila` | diferencia y variación % con la fila anterior (mes contra mes anterior) |
| `dif_columna`, `var_columna` | diferencia y variación % con la columna anterior (año contra año anterior) |

### Filtros, estado y recarga

```js
tabla.filtrar([
  { campo: "sucursal", valores: ["Centro", "Norte"] },
  { campo: "cliente", valores: [7], incluirVacio: true },   // ids de la relación
  { campo: "fecha", desde: "2026-01-01", hasta: "2026-03-31" },
]);

// Guardar y restaurar (en la URL, en una base…).
tabla.addEventListener("cambio", () => localStorage.vista = JSON.stringify(tabla.estado));
tabla.restaurar(JSON.parse(localStorage.vista));

// Datos nuevos sin perder niveles, abiertos, medidas, orden ni filtros.
await tabla.actualizar(datosNuevos);
```

### Evento `celda`

Al tocar un valor se emite `celda` con los filtros que definen esa celda, para
que la aplicación abra el detalle:

```js
tabla.addEventListener("celda", (e) => console.log(e.detail));
// { filtros: [{ campo: "sucursal", etiqueta: "Centro", valor: "Centro" },
//             { campo: "fecha", granularidad: "mes", desde: "2026-11-01", hasta: "2026-11-30", … }],
//   medida: "total", valor: 125000, nuevaVentana: false }
// nuevaVentana es true con el clic del medio o Ctrl/Cmd + clic.
```

### Sin interfaz

`MotorTabla` hace lo mismo sin DOM (sirve en Node):

```js
import { MotorTabla } from "tabla-dinamica";
const motor = await MotorTabla.crear({ datos, campos });
motor.filas(["sucursal"]);
const vista = motor.medidas(["total"]);
const xlsx = motor.xlsx(); // Uint8Array
```

## Desarrollo

Requiere Rust con el destino `wasm32-unknown-unknown` y Node 18 o más nuevo.

```sh
npm run construir   # compila el núcleo y arma dist/
npm run probar      # pruebas de Node contra dist/
cd nucleo && cargo test
```

Para ver el ejemplo (los módulos no cargan desde `file://`):

```sh
npm run ejemplo     # construye y sirve sin caché en http://127.0.0.1:8000/ejemplos/
```

## Seguridad

- **Los datos nunca se interpretan como HTML.** Valores, nombres y etiquetas de campos
  se escapan siempre; hay pruebas con ataques reales (`pruebas/seguridad.test.mjs`).
- **Sin `eval` ni código armado desde texto.** El núcleo WebAssembly no importa nada
  del entorno: no puede tocar la red, el disco ni la página.
- **Políticas de seguridad (CSP) estrictas.** La tabla no escribe estilos en el HTML.
  Solo necesita permiso para compilar WebAssembly:

  ```
  Content-Security-Policy: script-src 'self' 'wasm-unsafe-eval'
  ```

  Con la versión ligera, el `.wasm` se descarga del mismo origen que el módulo.
- **Tus datos no salen del navegador**: no hay servidor, telemetría ni llamadas de red.

Para reportar una vulnerabilidad, ver [SECURITY.md](SECURITY.md).

## Frameworks

Es un elemento personalizado (`<tabla-dinamica>`), así que funciona en cualquier proyecto:

- **React / Next.js**: se le pasan los datos con `ref.current.cargar({ datos, campos })`; en Next, dentro de un componente `"use client"`.
- **Vue 3**: `compilerOptions.isCustomElement: (tag) => tag === "tabla-dinamica"` y después se usa normal.
- **Angular**: `schemas: [CUSTOM_ELEMENTS_SCHEMA]` en el componente.
- **Solid**: directo; los eventos con `on:celda`.
- **Svelte / SvelteKit, Preact, Lit, jQuery, Alpine.js, htmx, Electron y Tauri**: directo,
  como cualquier elemento HTML.
- **Astro**: en un `<script>` de la página. **Nuxt**: `isCustomElement` y un plugin `.client`.
  **React Router (Remix)**: con SSR, `import("tabla-dinamica")` dentro de `useEffect`.

Cada uno se probó en un proyecto real compilado para producción.

Los ejemplos completos de cada uno están en la documentación. En renderizado del
lado del servidor el paquete se puede importar sin errores: el elemento se
registra solo en el navegador.

## Idiomas

```html
<tabla-dinamica idioma="en-US"></tabla-dinamica>   <!-- es-PY (por defecto), gn, jopara, en, pt, zh -->
```

```js
import { agregarIdioma } from "tabla-dinamica";
agregarIdioma("fr", { medidas: "Mesures", si: "Oui", nucleo: { total: "Total", ninguno: "Aucun" } });
```

Lo que falte de un idioma nuevo se toma del español. Con la opción `textos` de
`cargar()` se pisan textos sueltos.

## Autor y donaciones

Creada por **Marcos Vallejos**, desde Paraguay. Si te ahorró tiempo y querés
apoyar que siga creciendo, podés hacer una donación por transferencia al alias
de Paraguay (SIPAP) **vallejosmarcos.py@gmail.com**.

## Licencia

[Apache 2.0](LICENSE). Podés usarla, modificarla y distribuirla, también en
proyectos comerciales. Al redistribuirla, o una obra derivada, hay que
conservar el aviso de autoría del archivo [NOTICE](NOTICE): creada por Marcos
Vallejos, de Paraguay.
