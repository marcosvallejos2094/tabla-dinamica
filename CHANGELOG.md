# Cambios

Todas las versiones de `tabla-dinamica`. El formato sigue
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y las versiones,
[SemVer](https://semver.org/lang/es/).

## [Sin publicar]

### Rendimiento

Medido con el banco público (`rendimiento/`), mediana de 7 corridas en Chrome:
100 000 registros pasan de 133 ms a 66 ms y 500 000, de 503 ms a 224 ms.

- La tabla se calcula una sola vez al cargar (antes, tres o cuatro): nuevo
  método `MotorTabla.configurar({ filas, columnas, medidas, orden })` y comando
  `configurar` del núcleo. `filas`, `columnas`, `medidas` y `ordenar` siguen igual.
- El armado de los datos normaliza cada valor distinto una sola vez y convierte
  cada fecha distinta una sola vez.
- El comparador alfabético y los formatos de números se crean una vez por idioma.
- En el navegador, el núcleo empieza a compilarse al importar la librería y los
  datos del idioma se preparan cuando el navegador está libre.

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

[0.1.0]: https://github.com/marcosvallejos2094/tabla-dinamica/releases/tag/v0.1.0
