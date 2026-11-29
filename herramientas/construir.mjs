// Compila el núcleo Rust a WebAssembly y arma dist/: copia los módulos de web/
// tal cual, embebe el WASM en base64 en nucleo_embebido.js (versión por defecto)
// y deja el .wasm al lado para la versión ligera.
// Solo usa módulos que trae Node: no agrega dependencias al paquete.

import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const raiz = new URL("../", import.meta.url);
const ruta = (relativa) => new URL(relativa, raiz);

execFileSync("cargo", ["build", "--release", "--target", "wasm32-unknown-unknown"], {
    cwd: ruta("nucleo/"),
    stdio: "inherit",
});

const archivoWasm = ruta("nucleo/target/wasm32-unknown-unknown/release/tabla_dinamica.wasm");
const wasm = readFileSync(archivoWasm);
const importaciones = WebAssembly.Module.imports(new WebAssembly.Module(wasm));
if (importaciones.length > 0) {
    // Una importación significa que algo del núcleo pide al entorno: rompe el «cero dependencias».
    throw new Error(`El WASM no debe importar nada y pide: ${JSON.stringify(importaciones)}`);
}

rmSync(ruta("dist/"), { recursive: true, force: true });
cpSync(ruta("web/"), ruta("dist/"), { recursive: true });
cpSync(archivoWasm, ruta("dist/tabla_dinamica.wasm"));

// Misma hoja dentro de una capa, para proyectos que ordenan sus estilos con @layer.
const hoja = readFileSync(ruta("web/tabla_dinamica.css"), "utf8");
writeFileSync(
    ruta("dist/tabla_dinamica.capa.css"),
    `/* tabla-dinamica dentro de @layer tabla-dinamica: declarar el orden con\n   @layer reset, tabla-dinamica, proyecto; */\n@layer tabla-dinamica {\n${hoja}\n}\n`,
);

const destino = ruta("dist/nucleo_embebido.js");
const fuente = readFileSync(destino, "utf8");
const marca = '"__WASM_BASE64__"';
if (!fuente.includes(marca)) {
    throw new Error("No se encontró la marca del WASM en web/nucleo_embebido.js");
}
writeFileSync(destino, fuente.replace(marca, JSON.stringify(wasm.toString("base64"))));

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
console.log(`WASM: ${kb(wasm.length)} · nucleo_embebido.js con el WASM embebido: ${kb(readFileSync(destino).length)}`);
