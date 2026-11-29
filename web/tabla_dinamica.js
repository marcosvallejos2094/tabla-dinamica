/**
 * tabla-dinamica — tabla dinámica (pivot) sin dependencias.
 *
 * Versión por defecto: el núcleo WebAssembly viaja embebido en el JavaScript,
 * así funciona en cualquier proyecto y empaquetador sin configurar nada.
 * La versión ligera (`tabla-dinamica/ligera`) lo descarga como archivo aparte.
 * - `MotorTabla`: la tabla sin interfaz (sirve también en Node).
 * - `<tabla-dinamica>`: el componente web que la dibuja.
 *
 * @module tabla-dinamica
 */

import { adelantarCompilacion, definirFuenteDelNucleo } from "./nucleo_wasm.js";
import { compilarEmbebido } from "./nucleo_embebido.js";

export * from "./exportaciones.js";

definirFuenteDelNucleo(compilarEmbebido);
adelantarCompilacion();
