// Genera el sitio de documentación en docs/: una página por idioma (español en
// la raíz; inglés, portugués y chino en su carpeta), los recursos y la librería
// construida. Correr después de construir.mjs. Solo usa módulos de Node.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

import { IDIOMAS, pagina } from "../sitio/plantilla.mjs";
import { paginaCaso, paginaEditor, paginaGaleria } from "../sitio/paginas.mjs";
import { CASOS } from "../sitio/recursos/casos_datos.js";
import { versionesDelChangelog } from "../sitio/partes.mjs";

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
// Lista de versiones publicadas para el selector de la cabecera.
const versiones = versionesDelChangelog(readFileSync(ruta("CHANGELOG.md"), "utf8"));
// Resultados medidos (rendimiento/medir.mjs): si no están, la sección no se muestra.
const resultados = existsSync(ruta("rendimiento/resultados.json"))
    ? JSON.parse(readFileSync(ruta("rendimiento/resultados.json"), "utf8"))
    : null;

for (const idioma of IDIOMAS) {
    const { default: contenido } = await import(new URL(`../sitio/contenido/${idioma.codigo}.mjs`, import.meta.url));
    mkdirSync(ruta(`docs/${idioma.carpeta}`), { recursive: true });
    writeFileSync(ruta(`docs/${idioma.carpeta}index.html`), pagina(contenido, idioma, version, resultados, versiones));
    // Ejemplos en casos reales y el editor, en la carpeta del idioma.
    mkdirSync(ruta(`docs/${idioma.carpeta}ejemplos/`), { recursive: true });
    mkdirSync(ruta(`docs/${idioma.carpeta}editor/`), { recursive: true });
    writeFileSync(ruta(`docs/${idioma.carpeta}ejemplos/index.html`), paginaGaleria(contenido, idioma, IDIOMAS, version, versiones));
    for (const caso of CASOS) {
        writeFileSync(ruta(`docs/${idioma.carpeta}ejemplos/${caso.id}.html`), paginaCaso(contenido, idioma, IDIOMAS, version, caso, versiones));
    }
    writeFileSync(ruta(`docs/${idioma.carpeta}editor/index.html`), paginaEditor(contenido, idioma, IDIOMAS, version, versiones));
}

// GitHub Pages: sin procesar con Jekyll (carpetas y archivos tal cual).
writeFileSync(ruta("docs/.nojekyll"), "");

// Buscadores: qué pueden recorrer y el mapa del sitio con cada idioma.
const SITIO = "https://marcosvallejos2094.github.io/tabla-dinamica/";
writeFileSync(ruta("docs/robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITIO}sitemap.xml\n`);
const hoy = new Date().toISOString().slice(0, 10);
const paginas = ["", "ejemplos/", ...CASOS.map((c) => `ejemplos/${c.id}.html`), "editor/"];
const urls = IDIOMAS.flatMap((i) => paginas.map((p) => `  <url><loc>${SITIO}${i.carpeta}${p}</loc><lastmod>${hoy}</lastmod></url>`)).join("\n");
writeFileSync(ruta("docs/sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
console.log(`Sitio listo en docs/: ${IDIOMAS.map((i) => `/${i.carpeta}`).join(" ")}`);
