/**
 * Parte común de todas las páginas del banco de pruebas.
 *
 * Cada página registra un adaptador con `registrarAdaptador({ dibujar, selectorValores, detectarError? })`.
 * El medidor (medir.mjs) llama a `window.banco.preparar(n)` para generar los
 * datos FUERA del tiempo medido y después a `window.banco.correr()`, que mide
 * desde que el arreglo ya está en memoria hasta que la celda de control está
 * pintada en el DOM y pasaron dos requestAnimationFrame.
 */

import { generarDatos, sumasEsperadas } from "../generador.mjs";

const LIMITE_MS = 180000;

let adaptador = null;
let datos = null;
let control = null;

const cuadro = () => new Promise((resolver) => requestAnimationFrame(() => resolver()));

/**
 * Junta los elementos que cumplen `selector` dentro de `raiz`, entrando en
 * los shadow roots abiertos (Perspective dibuja adentro de uno).
 */
function buscarProfundo(raiz, selector, encontrados = []) {
    for (const elemento of raiz.querySelectorAll(selector)) encontrados.push(elemento);
    for (const elemento of raiz.querySelectorAll("*")) {
        if (elemento.shadowRoot) buscarProfundo(elemento.shadowRoot, selector, encontrados);
    }
    return encontrados;
}

/**
 * Una celda «coincide» si sus dígitos son el valor esperado. Se aceptan los
 * formatos con separador de miles de cualquier idioma y los que agregan
 * decimales en cero (`1.234.567,00`).
 */
function coincide(texto, valor) {
    const digitos = texto.replace(/\D/g, "");
    const esperado = String(valor);
    return digitos === esperado || digitos === esperado + "0" || digitos === esperado + "00";
}

function celdasConValor(valor) {
    return buscarProfundo(document, adaptador.selectorValores).filter((celda) => coincide(celda.textContent, valor));
}

/** Registra cómo dibuja esta librería. */
export function registrarAdaptador(nuevo) {
    adaptador = nuevo;
    window.bancoListo = true;
}

window.banco = {
    /** Genera los datos y calcula los valores de control (fuera del tiempo). */
    preparar(n) {
        datos = generarDatos(n);
        const sumas = sumasEsperadas(datos);
        // Primera sucursal y primera categoría en orden alfabético: siempre
        // quedan arriba a la izquierda, también en las grillas virtualizadas.
        const clave = [...sumas.keys()].sort()[0].split("|").slice(0, 2).join("|");
        control = {
            clave,
            v2025: sumas.get(`${clave}|2025`),
            v2026: sumas.get(`${clave}|2026`),
        };
        return { n: datos.length, control, bytesJson: JSON.stringify(datos).length };
    },

    /** Mide una corrida. Devuelve milisegundos y si los números son correctos. */
    async correr() {
        const contenedor = document.getElementById("tabla");
        const inicio = performance.now();
        // No se espera a la promesa de la librería: lo que cuenta es la celda
        // pintada. La promesa solo sirve para enterarse si falló.
        let fallo = null;
        try {
            Promise.resolve(adaptador.dibujar(contenedor, datos)).catch((error) => { fallo = error; });
        } catch (error) {
            return { error: String(error?.message ?? error) };
        }
        // Espera a que aparezca la celda con la suma de control de 2025.
        while (celdasConValor(control.v2025).length === 0) {
            if (fallo) return { error: String(fallo?.message ?? fallo), ms: performance.now() - inicio };
            // Algunas librerías no fallan: muestran un aviso y se quedan ahí.
            const aviso = adaptador.detectarError?.();
            if (aviso) return { error: aviso, ms: performance.now() - inicio };
            if (performance.now() - inicio > LIMITE_MS) {
                return { error: "tiempo agotado esperando la celda de valores", ms: performance.now() - inicio };
            }
            await cuadro();
        }
        await cuadro();
        await cuadro();
        const ms = performance.now() - inicio;
        // Comprobación fuera del tiempo: también tiene que estar la de 2026.
        const valido = celdasConValor(control.v2026).length > 0;
        const celdas = buscarProfundo(document, adaptador.selectorValores).length;
        return { ms, valido, celdas, control };
    },
};
