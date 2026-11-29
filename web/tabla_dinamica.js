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
import { precalentarNumeros } from "./componente/formatos.js";
import { coladorPara } from "./motor/codificacion.js";

export { MEDIDA_RECUENTO, MODOS, PERIODOS, PERIODOS_CON_HORA } from "./motor/constantes.js";
export { MotorTabla } from "./motor/motor.js";
export { ICONOS, personalizarIconos } from "./componente/utilidades.js";
export { agregarIdioma, idiomasDisponibles, textosPara } from "./idiomas.js";
export { ElementoTablaDinamica };

if (globalThis.customElements && !customElements.get("tabla-dinamica")) {
    customElements.define("tabla-dinamica", ElementoTablaDinamica);
}

// La primera vez que una página usa un idioma, el navegador carga sus datos
// (orden alfabético y formato de números): unos 20 ms. Se hace en segundo plano,
// cuando el navegador está libre, para que la primera tabla no lo espere.
// Se prepara el idioma por defecto de la tabla y el de la página.
if (typeof window !== "undefined" && typeof document !== "undefined") {
    const cuandoEsteLibre = window.requestIdleCallback ?? ((tarea) => setTimeout(tarea, 1));
    cuandoEsteLibre(() => {
        const idiomas = new Set(["es-PY", document.documentElement.lang].filter(Boolean));
        for (const idioma of idiomas) {
            try {
                coladorPara(idioma);
                precalentarNumeros(idioma);
            } catch {
                // Un idioma inválido en la página no debe romper nada.
            }
        }
    });
}
