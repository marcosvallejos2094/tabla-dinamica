/**
 * Núcleo en Rust compilado a WebAssembly. En `dist/` la marca se reemplaza
 * por el binario en base64, así el paquete no necesita servir un `.wasm`.
 */

const WASM_BASE64 = "__WASM_BASE64__";

let moduloPromesa = null;

function decodificarBase64(texto) {
    if (typeof Uint8Array.fromBase64 === "function") {
        return Uint8Array.fromBase64(texto);
    }
    const binario = atob(texto);
    const bytes = new Uint8Array(binario.length);
    for (let i = 0; i < binario.length; i++) {
        bytes[i] = binario.charCodeAt(i);
    }
    return bytes;
}

/** El módulo se compila una sola vez; cada tabla instancia el suyo. */
export function obtenerModulo() {
    moduloPromesa ??= WebAssembly.compile(decodificarBase64(WASM_BASE64));
    return moduloPromesa;
}
