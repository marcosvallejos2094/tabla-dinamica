# Banco de pruebas de rendimiento

Compara `tabla-dinamica` con otras tablas dinámicas web en dos cosas:

- **Peso**: bytes que el navegador descarga para la librería (JS + CSS + WASM).
- **Tiempo**: lo que tarda en dibujar la misma tabla dinámica, medido en un Chrome real.

Todo se mide en la máquina que lo corre. No hay números estimados ni copiados de otro lado.

## Cómo repetirlo

Requisitos: Node 22 o más nuevo (trae `WebSocket`) y Google Chrome (`google-chrome` en el PATH, o la ruta en la variable `CHROME`).

```sh
cd rendimiento
npm install
cd ..
node rendimiento/medir.mjs
```

El script empaqueta lo necesario (`construir.mjs`), levanta un servidor local, abre Chrome sin pantalla y escribe `rendimiento/resultados.json`. Tarda unos minutos.

Para una prueba rápida se pueden elegir librerías, tamaños y corridas. Ese caso escribe `resultados_parcial.json`:

```sh
node rendimiento/medir.mjs --librerias=tabla_dinamica,perspective --tamanos=10000 --corridas=2
```

Para ver una página a mano: `node rendimiento/servidor.mjs` y abrir, por ejemplo, `http://127.0.0.1:8010/rendimiento/paginas/tabla_dinamica.html` (antes correr `node rendimiento/construir.mjs`). En la consola: `banco.preparar(10000)` y después `await banco.correr()`.

## Qué se mide

**Datos.** `generador.mjs` arma los registros con una semilla fija (mulberry32, semilla `20261128`). La misma semilla da los mismos datos en cualquier navegador.

Cada registro es `{ sucursal (7 valores), categoria (5), pago (4), fecha "AAAA-MM-DD" entre 2025-01-01 y 2026-11-28, total entero }`. Se mide con 10.000, 100.000 y 500.000 registros.

**Tabla.** Es la misma en todas las librerías:

- Filas: sucursal y categoría, en dos niveles y abiertos.
- Columnas: el año de la fecha.
- Medida: la suma de `total`.

Cada librería deriva el año por su cuenta y dentro del tiempo medido:

| Librería | Cómo saca el año |
|---|---|
| tabla-dinamica | `fecha:anio` |
| PivotTable.js | `derivedAttributes` |
| Perspective | expresión `bucket("fecha", 'Y')` |

Ninguna necesitó recibir el año ya calculado.

**Tiempo.** Cada página (`paginas/*.html`) registra un adaptador en `paginas/comun.js`. El reloj (`performance.now()`) arranca con el arreglo de objetos ya en memoria. Los datos se generan antes, fuera del tiempo.

El reloj para cuando se cumplen dos cosas:

1. Aparece en el DOM la celda con la suma de control. Es la primera sucursal y la primera categoría en orden alfabético, año 2025, y se calcula en Node a partir de los mismos datos.
2. Pasan dos `requestAnimationFrame`.

Después se comprueba también la celda de 2026. Una corrida que no tenga las dos celdas correctas no cuenta.

Todo lo que la librería hace al llamarla entra en el tiempo: compilar su WebAssembly, arrancar un worker, procesar los datos y dibujar. La descarga y la evaluación de los scripts quedan afuera, porque ocurren al cargar la página.

**Corridas.** Son 7 por librería y tamaño. Cada una usa una pestaña nueva en un contexto de navegación nuevo, sin caché ni código compilado de antes. Antes de medir se fuerza una recolección de basura.

Las rondas van intercaladas, una vez por cada librería, para que el calor del equipo no castigue siempre a la misma. Se informa la mediana, el mínimo y el máximo.

**Navegador.** Es Chrome con `--headless=new` y la ventana de 1440x900, manejado por el protocolo de depuración (`cdp.mjs`). El reloj es real. Con `--virtual-time-budget` el tiempo es simulado y no sirve.

**Peso.** Cuentan los archivos que la página pidió al servidor durante la primera corrida, sin contar las páginas del banco ni el generador. Cada uno se comprime con gzip -9 y brotli calidad 11, sobre el archivo tal como está en disco. Siempre se usan los bundles de producción minificados:

- **tabla-dinamica**: `dist/` trae módulos sueltos sin minificar. Se empaquetan y minifican con esbuild en un JS (con el núcleo WASM embebido en base64) y un CSS.
- **Perspective**: los bundles `dist/cdn` oficiales, sus WASM y el tema `pro.css`.
- **PivotTable.js**: `pivot.min.js`, `pivot.min.css` y `jquery.min.js`. La variante con interfaz suma `jquery-ui.min.js`.

## Salvedades

- **Grilla virtualizada.** Perspective solo dibuja las filas visibles. tabla-dinamica y PivotTable.js dibujan todas, pero con esta tabla son 43 filas y la diferencia es chica.
- **PivotTable.js** no funciona con jQuery 4: falla con `t.isFunction is not a function`. Se usa la última 3.x, la 3.8.0.
- **`$.pivot` y `pivotUI`.** `$.pivot` dibuja solo la tabla. `pivotUI` suma la interfaz de arrastrar campos y se mide aparte.
- **Una sola máquina.** Los tiempos dependen de ella. En `resultados.json` quedan la CPU, la versión de Chrome y la de Node.

## Licencias y publicación

Solo se comparan librerías de **código abierto**, cuyas licencias permiten usarlas,
medirlas y publicar el resultado sin restricciones:

- **PivotTable.js y jQuery**: MIT.
- **Perspective y tabla-dinamica**: Apache-2.0.

Las tablas dinámicas comerciales o gratuitas de código cerrado no se incluyen: sus
licencias de prueba limitan el uso a la evaluación interna. Sus características
públicas están en la tabla de comparación del sitio, con sus fuentes.

Los resultados dependen de la máquina, del navegador y de la versión de cada
librería. Si ves un error o querés que se mida otra configuración, abrí un issue.
Las marcas pertenecen a sus dueños.

## Archivos

- `medir.mjs`: corre todo y escribe `resultados.json`.
- `construir.mjs`, `entradas/`: bundle minificado de tabla-dinamica, en `construido/`.
- `generador.mjs`: datos deterministas y sumas de control.
- `paginas/`: una página por librería y `comun.js`, con la medición dentro de la página.
- `cdp.mjs`: cliente mínimo del protocolo de depuración de Chrome.
- `servidor.mjs`: servidor estático sin caché y sin compresión.
