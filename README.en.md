<div align="center">

[Español](README.md) · **English**

<img src="imagenes/logo.svg" height="96" alt="">

# tabla-dinamica

[![tests](https://github.com/marcosvallejos2094/tabla-dinamica/actions/workflows/pruebas.yml/badge.svg)](https://github.com/marcosvallejos2094/tabla-dinamica/actions/workflows/pruebas.yml) [![npm](https://img.shields.io/npm/v/tabla-dinamica?color=0b6e8f&label=npm)](https://www.npmjs.com/package/tabla-dinamica) [![downloads](https://img.shields.io/npm/dm/tabla-dinamica?color=0b6e8f&label=downloads)](https://www.npmjs.com/package/tabla-dinamica) [![license](https://img.shields.io/badge/license-Apache%202.0-0b6e8f)](LICENSE) [![dependencies](https://img.shields.io/badge/dependencies-0-0b6e8f)](package.json) [![docs](https://img.shields.io/badge/docs-6%20languages-0b6e8f)](https://marcosvallejos2094.github.io/tabla-dinamica/en/)

**A pivot table for the web, with zero dependencies.**

Group, compare, filter and export to Excel hundreds of thousands of records, right in the browser.<br>
A WebAssembly core does the math; you drop in an HTML element.

[**Docs and live examples**](https://marcosvallejos2094.github.io/tabla-dinamica/en/) &nbsp;·&nbsp;
[Try your data](https://marcosvallejos2094.github.io/tabla-dinamica/en/#probar) &nbsp;·&nbsp;
[Try it online](#try-it-online) &nbsp;·&nbsp;
[Comparison](https://marcosvallejos2094.github.io/tabla-dinamica/en/#comparacion)

<a href="https://marcosvallejos2094.github.io/tabla-dinamica/en/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="imagenes/portada_en_oscuro.webp">
    <img src="imagenes/portada_en_claro.webp" alt="The pivot table on the documentation site: sales by branch and year, with compact amounts and change versus the previous year." width="900">
  </picture>
</a>

### Works with

<table><tr><td align="center" width="86"><img src="imagenes/frameworks/javascript.svg" width="36" height="36" alt=""><br><sub><b>JavaScript</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/react.svg" width="36" height="36" alt=""><br><sub><b>React</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/nextjs.svg" width="36" height="36" alt=""><br><sub><b>Next.js</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/vue.svg" width="36" height="36" alt=""><br><sub><b>Vue</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/angular.svg" width="36" height="36" alt=""><br><sub><b>Angular</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/svelte.svg" width="36" height="36" alt=""><br><sub><b>Svelte</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/astro.svg" width="36" height="36" alt=""><br><sub><b>Astro</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/reactrouter.svg" width="36" height="36" alt=""><br><sub><b>React Router</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/nuxt.svg" width="36" height="36" alt=""><br><sub><b>Nuxt</b></sub></td></tr><tr><td align="center" width="86"><img src="imagenes/frameworks/preact.svg" width="36" height="36" alt=""><br><sub><b>Preact</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/solid.svg" width="36" height="36" alt=""><br><sub><b>Solid</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/jquery.svg" width="36" height="36" alt=""><br><sub><b>jQuery</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/lit.svg" width="36" height="36" alt=""><br><sub><b>Lit</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/htmx.svg" width="36" height="36" alt=""><br><sub><b>htmx</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/alpinejs.svg" width="36" height="36" alt=""><br><sub><b>Alpine.js</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/electron.svg" width="36" height="36" alt=""><br><sub><b>Electron</b></sub></td><td align="center" width="86"><img src="imagenes/frameworks/tauri.svg" width="36" height="36" alt=""><br><sub><b>Tauri</b></sub></td></tr></table>

Docs in [English](https://marcosvallejos2094.github.io/tabla-dinamica/en/) · [Español](https://marcosvallejos2094.github.io/tabla-dinamica/) · [Português](https://marcosvallejos2094.github.io/tabla-dinamica/pt/) · [中文](https://marcosvallejos2094.github.io/tabla-dinamica/zh/) · [Avañeʼẽ](https://marcosvallejos2094.github.io/tabla-dinamica/gn/) · [Jopara](https://marcosvallejos2094.github.io/tabla-dinamica/jopara/)

</div>

> **About the names.** The library was made in Paraguay and its API is in Spanish:
> `cargar()` = load, `filas` = rows, `columnas` = columns, `medidas` = measures,
> `campos` = fields, `datos` = data. The interface itself (buttons, menus, dates
> and numbers) is fully translated: set `idioma="en-US"`.

## Why

- **Truly free and open.** Apache 2.0 with everything included: no paid tier and no data limit.
- **Zero dependencies.** A single ≈ 136 KB compressed package with the core inside. No bundler setup, no `.wasm` file to serve.
- **Fast and private.** Every level is computed in a single pass: 100,000 records on two axes, computed and rendered, in under 70 ms on an ordinary laptop (Core i5), and the data never leaves the browser.
- **Built for business-system data.** Relations by id that keep namesakes apart, selections with their order, multi-value tags and currencies with their rate.
- **Dates the way analysts think.** Timeline (year, quarter, month, week, day) and parts to compare across years: month, weekday and hour of day.
- **Show values as.** Percentages, running total, ranking, difference and change vs the previous period, side by side in the same table.
- **Blends into your design.** Inherits your font, follows your dark mode, picks up Bootstrap variables and abbreviates amounts like Power BI (`4.2K`, `776B`).
- **In your language.** Spanish, Guarani, Jopara, English, Portuguese and Chinese; `agregarIdioma()` adds more.

## Performance: measured, not promised

The same table (branch and category by year, summing sales) built with each
open-source library and measured in real Chrome. Time from data in memory to the
table drawn; median of 7 runs.

| Library | Size (gzip) | 10,000 records | 100,000 | 500,000 |
|---|---:|---:|---:|---:|
| **tabla-dinamica** (core included) | 111 KB | 32 ms | 66 ms | 129 ms |
| **tabla-dinamica/ligera** (separate core) | 85.0 KB | 34 ms | 58 ms | 139 ms |
| PivotTable.js (draws the table only) | 40.3 KB | 25 ms | 72 ms | 218 ms |
| PivotTable.js (with its UI) | 108 KB | 80 ms | 140 ms | 484 ms |
| Perspective | 4,738 KB | 396 ms | 793 ms | 2,809 ms |

Measured on November 29, 2026 on an Intel Core i5-1335U laptop with Chrome 158.
Results vary by machine. PivotTable.js without its UI is lighter and faster, but it
draws a fixed table and needs jQuery. Only open-source libraries are compared;
trademarks belong to their owners.
[How it was measured and how to repeat it](rendimiento/README.md) · [charts on the site](https://marcosvallejos2094.github.io/tabla-dinamica/en/#rendimiento)

## Get started in a minute

```sh
npm install tabla-dinamica
```

```html
<tabla-dinamica filas="branch" columnas="date:anio" medidas="total" idioma="en-US" abreviar></tabla-dinamica>

<script type="module">
  import "tabla-dinamica";
  import "tabla-dinamica/estilos.css";

  await document.querySelector("tabla-dinamica").cargar({
    datos: [
      { branch: "Downtown", date: "2026-01-05", total: 70000 },
      { branch: "North", date: "2025-11-20", total: 35000 },
    ],
    campos: {
      branch: { etiqueta: "Branch" },
      date: { tipo: "fecha", etiqueta: "Date" },
      total: { tipo: "numero", formato: "moneda", moneda: "USD", etiqueta: "Sales" },
    },
  });
</script>
```

How to use it in React, Next.js, Vue, Angular, Solid or Node: [How to use it](https://marcosvallejos2094.github.io/tabla-dinamica/en/#implementacion).

## Try it online

Nothing to install: each button opens a full project in the browser that installs
`tabla-dinamica` from npm and shows the table working. You can edit it, run it and
save your own copy. The code lives in [`ejemplos/editores/`](ejemplos/editores).

| Framework | StackBlitz | CodeSandbox | Code |
|---|:---:|:---:|---|
| **JavaScript** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/javascript?file=src/main.js) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/javascript?file=/src/main.js) | [`javascript/`](ejemplos/editores/javascript) |
| **React** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/react?file=src/App.jsx) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/react?file=/src/App.jsx) | [`react/`](ejemplos/editores/react) |
| **Vue** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/vue?file=src/App.vue) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/vue?file=/src/App.vue) | [`vue/`](ejemplos/editores/vue) |
| **Angular** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/angular?file=src/ventas.component.ts) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/angular?file=/src/ventas.component.ts) | [`angular/`](ejemplos/editores/angular) |
| **Svelte** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/svelte?file=src/App.svelte) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/svelte?file=/src/App.svelte) | [`svelte/`](ejemplos/editores/svelte) |
| **Solid** | [![StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/solid?file=src/App.jsx) | [![CodeSandbox](https://codesandbox.io/static/img/play-codesandbox.svg)](https://codesandbox.io/s/github/marcosvallejos2094/tabla-dinamica/tree/main/ejemplos/editores/solid?file=/src/App.jsx) | [`solid/`](ejemplos/editores/solid) |

## Installation

| Manager | Command |
|---|---|
| npm | `npm install tabla-dinamica` |
| pnpm | `pnpm add tabla-dinamica` |
| Yarn | `yarn add tabla-dinamica` |
| Bun | `bun add tabla-dinamica` |
| Deno | `deno add npm:tabla-dinamica` |

They all install the same package, published at
[npmjs.com/package/tabla-dinamica](https://www.npmjs.com/package/tabla-dinamica). No bundler setup and no
`.wasm` to serve: the WebAssembly core ships inside the JS.

**Without installing anything**, from a CDN, in any HTML page:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tabla-dinamica/dist/tabla_dinamica.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/tabla-dinamica/dist/tabla_dinamica.js"></script>
```

**What to import**

| Import | What for |
|---|---|
| `import "tabla-dinamica"` | registers the `<tabla-dinamica>` element |
| `import { MotorTabla } from "tabla-dinamica"` | the headless engine (Node, workers) |
| `import "tabla-dinamica/ligera"` | the same, with the core as a separate `.wasm` file: about 28 KB less compressed (see below) |
| `tabla-dinamica/estilos.css` | the styles |
| `tabla-dinamica/capa.css` | the same styles inside `@layer tabla-dinamica` |

**Light version.** `tabla-dinamica` ships the WebAssembly core inside the JavaScript so
it works with any bundler and no setup. `tabla-dinamica/ligera` has the same API but
downloads the core as a separate `.wasm` file and compiles it while it arrives. It works
straight from a CDN and with Vite, webpack 5, Rollup, Parcel and Next.js; with esbuild,
copy `node_modules/tabla-dinamica/dist/tabla_dinamica.wasm` next to the output. In Node,
use `tabla-dinamica`.

## Features

- Group rows and columns by levels; open and close each group with a click.
- Relations by id (namesakes numbered «(2)»), booleans, selections and multi-value fields.
- Dates by year, quarter, month, ISO week or day; date-times also by hour, in any time zone.
- Measures: sum, average, minimum, maximum, count and distinct count.
- Currency (with rate conversion), percent and hours formats; optional compact amounts.
- Filters by values and by ranges, shown as chips; they keep open groups open.
- State to save and restore (levels, open groups, measures, order, filters), and data reload without losing the view.
- Sort rows by clicking a measure; swap axes; expand all.
- Exports `.xlsx` with a title and merged headers.
- Light and dark themes; everything is adjustable with `--tdin-*` CSS variables.

### Fields

| `tipo` (type) | What for | Options |
|---|---|---|
| `texto` (default) | grouping | `etiqueta` (label), `medida` |
| `relacion` | grouping by id; value `[id, name]` or `{ id, etiqueta }` | `etiqueta`, `medida` (yes by default) |
| `booleano` | grouping into Yes / No | `etiqueta` |
| `seleccion` | grouping with a label and order for each option | `opciones: [[value, label], …]` |
| `etiquetas` | several values per record (many-to-many) | `etiqueta`, `medida` |
| `fecha` | grouping by period (see below) | `etiqueta` |
| `fechahora` | also `:hora` and `:dia_hora`; text without zone = UTC | `utc` |
| `numero` | measuring | `agregador` (`suma`, `promedio`, `minimo`, `maximo`), `decimales`, `formato` (`moneda`, `porcentaje`, `horas`), `moneda`, `campoMoneda` + `tasas` |

Date periods (`field:period`):

| Timeline (with year) | Date parts (no year, to compare across years) |
|---|---|
| `anio` Year | `numero_trimestre` Quarter (Q1…Q4) |
| `trimestre` Quarter and year (Q4 2026) | `numero_mes` Month (January…December) |
| `mes` Month and year (November 2026), the default | `numero_semana` Week (W1…W53) |
| `semana` Week and year (W48 2026) | `dia_mes` Day of month (1…31) |
| `dia` Day (Nov 28, 2026) | `dia_semana` Weekday (Monday…Sunday) |
| `dia_hora` Day and hour (`fechahora` only) | `hora` Hour of day, 00:00…23:00 (`fechahora` only) |

`__recuento` counts records. A category field with `medida: true` (or a
`relacion`) shows up under Measures as a distinct count. `false` counts as
empty, except in `booleano`.

### Styles: make it look like part of your project

The table doesn't impose its look:

- **Inherits the page font**, with a relative size (`0.875em`).
- **With Bootstrap** on the page, it picks up its variables on its own:
  `--bs-primary`, `--bs-body-bg`, `--bs-border-color`, `--bs-border-radius`…
- **Your project's dark mode**: in automatic mode it follows `.dark`,
  `[data-theme="dark"]`, `[data-bs-theme="dark"]` or `[data-color-scheme="dark"]`
  (and their light versions); without a marker, the system setting.
- **`tema="heredar"`** (inherit): blends into its container (text color,
  background and font). Set `--tdin-fondo-pagina` to the container's real background.
- **`densidad="compacta" | "normal" | "amplia"`** (compact, normal, comfortable).
- No `!important`: any project style can override it. The `tdin-*` classes are stable.
- **CSS layers**: `tabla-dinamica/capa.css` is the same sheet inside `@layer tabla-dinamica`.
- Menus use `position: fixed`, so an `overflow: hidden` container doesn't clip them,
  and they still work inside transformed containers (3D cards, animated modals).
- **Custom icons**: `personalizarIconos({ filtro: "<svg …>" })` before creating tables.

```css
/* Example: your brand. */
.my-app tabla-dinamica {
  --tdin-acento: #0f766e;
  --tdin-radio: 2px;
}
```

### Attributes

`tema` (`auto` | `claro` light | `oscuro` dark | `heredar` inherit), `densidad`,
`filas`, `columnas`, `medidas` (comma-separated lists), `orden` (`total desc`),
`recuento`, `titulo`, `zona-horaria` (`America/New_York`), `idioma` (language and
number format, default `es-PY`), `fuente` (URL of a JSON with `{ campos, datos }`),
`sin-enlace`, `nombre-archivo` and `abreviar`.

### Compact amounts

Like Power BI: `abreviar` shows `4.2K`, `1.2M` or `776B` (in Spanish `776 mil M`,
in Portuguese `776 bi`, in Chinese `7760亿`). The exact value appears on hover and
the xlsx keeps it in full. Percentages, ranking and hours are not abbreviated.

```html
<tabla-dinamica abreviar></tabla-dinamica>      <!-- the whole table -->
```

```js
campos: { total: { tipo: "numero", formato: "moneda", abreviar: true } }   // a single field
```

### Show values as

Each measure can be shown as its value or relative to another cell, and it can
appear several times with different modes (side-by-side columns). In the UI:
Measures → Show values as → the measure.

```js
motor.medidas(["total", "total:pct_total", "total:var_columna"]);
```

| Mode | Shows |
|---|---|
| `pct_total`, `pct_fila`, `pct_columna`, `pct_padre` | % of the total, of the row, of the column or of the parent group |
| `acumulado`, `pct_acumulado` | running total (in natural order: chronological for dates) |
| `ranking` | rank among its siblings (1 = largest; ties share a rank) |
| `dif_fila`, `var_fila` | difference and % change vs the previous row (month over month) |
| `dif_columna`, `var_columna` | difference and % change vs the previous column (year over year) |

### Filters, state and reload

```js
tabla.filtrar([
  { campo: "branch", valores: ["Downtown", "North"] },
  { campo: "customer", valores: [7], incluirVacio: true },   // relation ids
  { campo: "date", desde: "2026-01-01", hasta: "2026-03-31" },
]);

// Save and restore (in the URL, a database…).
tabla.addEventListener("cambio", () => localStorage.view = JSON.stringify(tabla.estado));
tabla.restaurar(JSON.parse(localStorage.view));

// New data without losing levels, open groups, measures, order or filters.
await tabla.actualizar(newData);
```

### The `celda` (cell) event

Clicking a value emits `celda` with the filters that define that cell, so your
app can open the detail:

```js
tabla.addEventListener("celda", (e) => console.log(e.detail));
// { filtros: [{ campo: "branch", etiqueta: "Downtown", valor: "Downtown" }, …],
//   medida: "total", valor: 125000, nuevaVentana: false }
// nuevaVentana is true with a middle click or Ctrl/Cmd + click.
```

### Headless

`MotorTabla` does the same without a DOM (works in Node):

```js
import { MotorTabla } from "tabla-dinamica";
const motor = await MotorTabla.crear({ datos, campos });
motor.filas(["branch"]);
const vista = motor.medidas(["total"]);
const xlsx = motor.xlsx(); // Uint8Array
```

## Security

- **Data is never interpreted as HTML.** Values, field names and labels are always
  escaped; there are tests with real attacks (`pruebas/seguridad.test.mjs`).
- **No `eval` or code built from strings.** The WebAssembly core imports nothing from
  its environment: it cannot touch the network, the disk or the page.
- **Strict Content Security Policy.** The table writes no inline styles. It only needs
  permission to compile WebAssembly:

  ```
  Content-Security-Policy: script-src 'self' 'wasm-unsafe-eval'
  ```

  With the light version, the `.wasm` is fetched from the same origin as the module.
- **Your data never leaves the browser**: no server, no telemetry, no network calls.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Frameworks

It's a custom element (`<tabla-dinamica>`), so it works in any project:

- **React / Next.js**: pass the data with `ref.current.cargar({ datos, campos })`; in Next, inside a `"use client"` component.
- **Vue 3**: `compilerOptions.isCustomElement: (tag) => tag === "tabla-dinamica"`, then use it as usual.
- **Angular**: `schemas: [CUSTOM_ELEMENTS_SCHEMA]` in the component.
- **Solid**: directly; events with `on:celda`.
- **Svelte / SvelteKit, Preact, Lit, jQuery, Alpine.js, htmx, Electron and Tauri**: directly,
  like any HTML element.
- **Astro**: in a page `<script>`. **Nuxt**: `isCustomElement` and a `.client` plugin.
  **React Router (Remix)**: with SSR, `import("tabla-dinamica")` inside `useEffect`.

Each one was tested in a real project built for production.

Full examples for each one are in the [documentation](https://marcosvallejos2094.github.io/tabla-dinamica/en/#implementacion).
With server-side rendering the package can be imported safely: the element only
registers in the browser.

## Development

Requires Rust with the `wasm32-unknown-unknown` target and Node 18 or newer.

```sh
npm run construir   # builds the core and dist/
npm run probar      # Node tests against dist/
cd nucleo && cargo test
```

## Author and donations

Made by **Marcos Vallejos**, in Paraguay. If it saved you time and you want to
support it, you can donate with a bank transfer to the Paraguayan alias (SIPAP)
**vallejosmarcos.py@gmail.com**.

## License

[Apache 2.0](LICENSE). You can use, modify and distribute it, including in
commercial projects. When redistributing it, or a derivative work, keep the
attribution notice in [NOTICE](NOTICE): made by Marcos Vallejos, from Paraguay.
