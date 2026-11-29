# Cambios

Todas las versiones de `tabla-dinamica`. El formato sigue
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y las versiones,
[SemVer](https://semver.org/lang/es/).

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
