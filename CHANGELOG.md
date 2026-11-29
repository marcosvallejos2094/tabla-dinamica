# Cambios

Todas las versiones de `tabla-dinamica`. El formato sigue
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y las versiones,
[SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Documentación

- Proyectos de ejemplo para abrir en editores en línea (StackBlitz y CodeSandbox) en
  JavaScript, React, Vue, Angular, Svelte y Solid, en `ejemplos/editores/`. Instalan
  la librería desde npm. El ejemplo de JavaScript también se abre en CodePen.
- Sección «Probala en línea» en el sitio (con tarjetas por framework, en el índice y en el
  pie) y en los README; además, botones debajo del código de cada framework.
- Un flujo de GitHub compila los seis proyectos cada semana y cuando cambian.

## [0.2.0] - 2026-11-29

Primera versión publicada en npm:
[npmjs.com/package/tabla-dinamica](https://www.npmjs.com/package/tabla-dinamica).

### Agregado

- Versión ligera `tabla-dinamica/ligera`: la misma API, con el núcleo WebAssembly
  como archivo `.wasm` aparte que se compila mientras se descarga.

### Documentación

- Ejemplos en seis casos reales (ventas, stock, asistencia, gastos, delivery y mesa
  de ayuda), cada uno con la tabla funcionando, qué se gana y el código exacto.
- Editor en el navegador: el código corre aislado del sitio, se ve al instante y se
  comparte con un enlace (el código viaja comprimido en la dirección).
- Publicación automática en npm desde GitHub, con firma de origen (provenance).

### Corregido

- Los menús funcionan cuando la tabla está dentro de un Shadow DOM (Lit, Stencil y
  otros componentes web): el toque se ubica con el recorrido real del evento.
- `sideEffects` del package.json incluye todos los módulos que registran el elemento,
  para que ningún empaquetador los descarte al compilar para producción. Una prueba
  nueva impide que vuelva a faltar alguno.

### Frameworks

Probada en proyectos reales compilados para producción y abiertos en Chrome: Svelte 5,
SvelteKit, Astro, React Router 7 (modo framework), Nuxt 4, Preact, Lit, jQuery, htmx,
Alpine.js, Electron y Tauri, además de los que ya estaban. Cada uno tiene su ejemplo
en la documentación.

### Seguridad

- La sangría de las filas ya no se escribe como estilo en el HTML: la tabla funciona
  con políticas CSP que bloquean estilos en línea (solo pide `'wasm-unsafe-eval'`).
- El aviso de «sin datos» también se escapa.
- Pruebas con ataques reales (`<img onerror>`, `<script>`, atributos de evento) en
  valores, nombres de campos, menús, chips y panel de filtros.

### Rendimiento

Medido con el banco público (`rendimiento/`), mediana de 7 corridas en Chrome:
100 000 registros pasan de 133 ms a 66 ms y 500 000, de 503 ms a 129 ms. El paquete
pasa de 137 KB a 111 KB comprimido, y la versión ligera pesa 85 KB, con la misma
velocidad.

- La tabla se calcula una sola vez al cargar (antes, tres o cuatro): nuevo
  método `MotorTabla.configurar({ filas, columnas, medidas, orden })` y comando
  `configurar` del núcleo. `filas`, `columnas`, `medidas` y `ordenar` siguen igual.
- El armado de los datos normaliza cada valor distinto una sola vez y convierte
  cada fecha distinta una sola vez.
- El comparador alfabético y los formatos de números se crean una vez por idioma.
- En el navegador, el núcleo empieza a compilarse al importar la librería y los
  datos del idioma se preparan cuando el navegador está libre.
- El núcleo pesa un 25 % menos (de 88 KB a 66 KB comprimido): ya no lleva el código
  de Rust que escribe y lee decimales como texto. Los valores de la vista llegan a
  JavaScript como números binarios, sin pasar por texto, y los límites de los
  filtros de rango viajan exactos.
- Hash propio y rápido en los mapas del núcleo, en lugar de SipHash (pensado contra
  ataques de colisiones, que acá no aplican: las claves las arma la librería).
- Al armar la tabla, cada registro guarda a qué grupo llega, y el cálculo ya no
  vuelve a recorrer el árbol de grupos registro por registro.
- Los campos de categoría y fecha que la primera vista no usa se codifican después:
  cuando algo los pide (agrupar, filtrar, listar valores) o cuando el navegador
  queda libre tras pintar la tabla. Con muchos campos y pocos a la vista, la
  primera tabla sale mucho antes.

### Cambiado

- Las líneas de la tabla son más suaves (la mitad del borde de los controles), en
  claro, oscuro y «heredar». Se ajustan con la variable nueva `--tdin-borde-tabla`.
- Al exportar a Excel, los números se escriben con 15 cifras significativas, la
  precisión con la que Excel los guarda y los muestra (antes, hasta 17).
- Los datos que se pasan a `cargar` o `MotorTabla.crear` se siguen leyendo hasta
  que todos los campos están en el núcleo (en el navegador, enseguida después de
  pintar). Para cambiar los datos, se vuelve a llamar a `cargar` con el arreglo nuevo.

## [0.1.0] - 2026-11-29

Primera versión pública.

### Agregado

- Elemento `<tabla-dinamica>` y motor sin interfaz `MotorTabla`, con el cálculo
  en un núcleo WebAssembly incluido en el paquete (sin dependencias).
- Agrupación de filas y columnas por niveles, con grupos que se abren y cierran.
- Tipos de campo: texto, relación por id (homónimos numerados), booleano,
  selección, etiquetas de varios valores, fecha, fecha y hora, número.
- Fechas como línea de tiempo (año, trimestre, mes, semana, día) y por partes
  (trimestre, mes, semana, día del mes, día de la semana, hora del día), con zona horaria.
- Medidas: suma, promedio, mínimo, máximo, recuento y recuento de distintos;
  formatos de moneda (con tasas), porcentaje y horas.
- Mostrar valores como: porcentaje del total, fila, columna o grupo; acumulado;
  ranking; diferencia y variación con la fila o columna anterior.
- Montos abreviados opcionales, como Power BI (`abreviar`).
- Filtros por valores y rangos, estado para guardar y restaurar, y recarga de
  datos sin perder la vista.
- Exportación a `.xlsx` generada en el navegador.
- Temas claro, oscuro, automático y heredar; integración con Bootstrap;
  variables CSS `--tdin-*`; versión dentro de `@layer`.
- Menús que funcionan también dentro de contenedores transformados.
- Seis idiomas: español, guaraní, jopara, inglés, portugués y chino.
- Tipos de TypeScript incluidos.

[Sin publicar]: https://github.com/marcosvallejos2094/tabla-dinamica/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/marcosvallejos2094/tabla-dinamica/releases/tag/v0.2.0
[0.1.0]: https://github.com/marcosvallejos2094/tabla-dinamica/releases/tag/v0.1.0
