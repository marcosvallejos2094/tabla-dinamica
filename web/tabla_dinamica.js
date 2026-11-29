/**
 * tabla-dinamica — tabla dinámica (pivot) sin dependencias.
 *
 * El cálculo lo hace un núcleo en Rust compilado a WebAssembly, que viaja
 * embebido en `nucleo_wasm.js`. Este módulo junta las dos piezas:
 * - `MotorTabla`: la tabla sin interfaz (sirve también en Node).
 * - `<tabla-dinamica>`: el componente web que la dibuja.
 *
 * @module tabla-dinamica
 */

import { ElementoTablaDinamica } from "./componente/elemento.js";

export { MEDIDA_RECUENTO, MODOS, PERIODOS, PERIODOS_CON_HORA } from "./motor/constantes.js";
export { MotorTabla } from "./motor/motor.js";
export { ICONOS, personalizarIconos } from "./componente/utilidades.js";
export { agregarIdioma, idiomasDisponibles, textosPara } from "./idiomas.js";
export { ElementoTablaDinamica };

if (globalThis.customElements && !customElements.get("tabla-dinamica")) {
    customElements.define("tabla-dinamica", ElementoTablaDinamica);
}
