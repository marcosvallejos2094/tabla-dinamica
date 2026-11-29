// Empaqueta y minifica con esbuild las librerías que no traen un bundle de
// producción listo (tabla-dinamica en dist/ son módulos sueltos sin minificar).
// Salida en construido/.
import { build } from "esbuild";
import { copyFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = fileURLToPath(new URL(".", import.meta.url));

const comunes = { bundle: true, minify: true, format: "esm", target: "es2022", logLevel: "warning", absWorkingDir: aqui, legalComments: "none" };

await build({ ...comunes, entryPoints: ["entradas/tabla_dinamica.mjs"], outfile: "construido/tabla_dinamica.min.js" });
await build({ ...comunes, entryPoints: ["../dist/tabla_dinamica.css"], outfile: "construido/tabla_dinamica.min.css", format: undefined });
// Versión ligera: el núcleo va aparte y se busca al lado del archivo empaquetado.
await build({ ...comunes, entryPoints: ["entradas/tabla_dinamica_ligera.mjs"], outfile: "construido/tabla_dinamica_ligera.min.js" });
copyFileSync(join(aqui, "../dist/tabla_dinamica.wasm"), join(aqui, "construido/tabla_dinamica.wasm"));
console.log("Construido en rendimiento/construido/");
