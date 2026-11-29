// Genera el sitio de documentación en docs/: una página por idioma (español en
// la raíz; inglés, portugués y chino en su carpeta), los recursos y la librería
// construida. Correr después de construir.mjs. Solo usa módulos de Node.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

import { IDIOMAS, pagina } from "../sitio/plantilla.mjs";

const raiz = new URL("../", import.meta.url);
const ruta = (relativa) => new URL(relativa, raiz);

if (!existsSync(ruta("dist/tabla_dinamica.js"))) {
    throw new Error("Falta dist/: correr antes node herramientas/construir.mjs");
}

rmSync(ruta("docs/"), { recursive: true, force: true });
mkdirSync(ruta("docs/"), { recursive: true });
cpSync(ruta("dist/"), ruta("docs/lib/"), { recursive: true });
cpSync(ruta("sitio/recursos/"), ruta("docs/recursos/"), { recursive: true });

// La versión del paquete se muestra en la cabecera del sitio.
const { version } = JSON.parse(readFileSync(ruta("package.json"), "utf8"));
// Resultados medidos (rendimiento/medir.mjs): si no están, la sección no se muestra.
const resultados = existsSync(ruta("rendimiento/resultados.json"))
    ? JSON.parse(readFileSync(ruta("rendimiento/resultados.json"), "utf8"))
    : null;

for (const idioma of IDIOMAS) {
    const { default: contenido } = await import(new URL(`../sitio/contenido/${idioma.codigo}.mjs`, import.meta.url));
    mkdirSync(ruta(`docs/${idioma.carpeta}`), { recursive: true });
    writeFileSync(ruta(`docs/${idioma.carpeta}index.html`), pagina(contenido, idioma, version, resultados));
}

// GitHub Pages: sin procesar con Jekyll (carpetas y archivos tal cual).
writeFileSync(ruta("docs/.nojekyll"), "");
console.log(`Sitio listo en docs/: ${IDIOMAS.map((i) => `/${i.carpeta}`).join(" ")}`);
