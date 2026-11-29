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

// En el navegador, el núcleo empieza a compilarse apenas se importa la librería
// (en segundo plano): cuando la aplicación llama a cargar() ya está listo y el
// usuario no espera la compilación. En Node o al renderizar en el servidor no
// se adelanta, para no gastar memoria si nunca se usa.
if (typeof window !== "undefined" && typeof document !== "undefined") {
    queueMicrotask(() => obtenerModulo().catch(() => {
        // Si falla, el error aparece igual cuando se intente cargar una tabla.
        moduloPromesa = null;
    }));
}
