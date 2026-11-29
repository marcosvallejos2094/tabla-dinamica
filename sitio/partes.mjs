// Partes de la página que no son documentación de la API: frameworks de la portada,
// comparación, pie con créditos y el café flotante.

import { BANDERA_PARAGUAY, FRAMEWORKS_ICONOS, GITHUB, ICONO_CAFE, ICONO_GITHUB, LOGO, REPO } from "./iconos.mjs";

export function escapar(texto) {
    return String(texto).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

/** Comando de instalación de cada gestor de paquetes. */
export const GESTORES = [
    ["npm", "npm install tabla-dinamica"],
    ["pnpm", "pnpm add tabla-dinamica"],
    ["yarn", "yarn add tabla-dinamica"],
    ["bun", "bun add tabla-dinamica"],
    ["deno", "deno add npm:tabla-dinamica"],
];

/** Instalador de la portada: se elige el gestor y se copia su comando (lo maneja sitio.js). */
export function instalador(t) {
    const botones = GESTORES.map(([nombre, comando], i) =>
        `<button type="button" data-gestor="${nombre}" data-comando="${escapar(comando)}" aria-pressed="${i === 0}">${nombre}</button>`).join("");
    return `<div class="instalador" data-instalador>
                <div class="instalador-gestores" role="group" aria-label="${escapar(t.gestor)}">${botones}</div>
                <button type="button" class="instalar" data-copiar-texto="${escapar(GESTORES[0][1])}" title="${escapar(t.copiar)}"><span aria-hidden="true">$</span> <code>${escapar(GESTORES[0][1])}</code></button>
            </div>`;
}

/** «Funciona con» y los íconos de cada framework, debajo del título. */
export function funcionaCon(etiqueta) {
    // Solo los íconos, en un renglón; el nombre queda para el lector de pantalla y el mouse.
    const iconos = FRAMEWORKS_ICONOS.map(([nombre, svg]) => `<li title="${escapar(nombre)}">${svg}<span class="oculto">${escapar(nombre)}</span></li>`).join("");
    return `<div class="funciona-con"><p>${escapar(etiqueta)}</p><ul>${iconos}</ul></div>`;
}

/** Tabla comparativa; la columna propia va resaltada. */
export function comparacion(k) {
    const encabezado = k.columnas.map((titulo, i) => `<th scope="col"${i === 1 ? ' class="propia"' : ""}>${escapar(titulo)}</th>`).join("");
    const filas = k.filas.map(([criterio, ...valores]) =>
        `<tr><th scope="row">${escapar(criterio)}</th>${valores.map((v, i) => `<td${i === 0 ? ' class="propia"' : ""}>${escapar(v)}</td>`).join("")}</tr>`).join("");
    return `
            <section id="comparacion">
                <h2>${escapar(k.titulo)}</h2>
                <p class="bajada">${escapar(k.bajada)}</p>
                <h3>${escapar(k.virtudes_titulo)}</h3>
                <ul class="virtudes">
                    ${k.virtudes.map(([titulo, texto]) => `<li><strong>${escapar(titulo)}</strong><span>${escapar(texto)}</span></li>`).join("\n                    ")}
                </ul>
                <div class="comparacion-marco"><table class="comparacion"><thead><tr>${encabezado}</tr></thead><tbody>${filas}</tbody></table></div>
                <p class="texto-suave nota-chica">${escapar(k.nota)}</p>
            </section>`;
}

/**
 * Pie completo (se ve al llegar al final) y barra fija mínima (se ve mientras tanto).
 * `idiomas` es la lista de la plantilla, con la carpeta de cada página.
 */
export function pie(c, idiomas, raiz) {
    const k = c.pie;
    const nav = c.nav;
    const enlace = (href, texto, externo = false) =>
        `<li><a href="${href}"${externo ? ' target="_blank" rel="noopener"' : ""}>${escapar(texto)}</a></li>`;
    const bandera = BANDERA_PARAGUAY.replace('aria-hidden="true"', `role="img" aria-label="${escapar(k.bandera)}"`);
    return `
    <footer class="pie" id="creditos" aria-label="${escapar(nav.creditos)}">
        <div class="pie-columnas">
            <div class="pie-marca">
                <a class="marca" href="#introduccion">${LOGO}<span>tabla-dinamica</span></a>
                <p>${escapar(c.introduccion.titulo)}</p>
                <p class="pie-autor">${k.autor}</p>
                <a class="autor-github" href="${GITHUB}" target="_blank" rel="noopener">${ICONO_GITHUB}<span>marcosvallejos2094</span></a>
            </div>
            <nav aria-label="${escapar(k.documentacion)}">
                <h2>${escapar(k.documentacion)}</h2>
                <ul>
                    ${enlace("#funcionalidades", nav.funcionalidades)}
                    ${enlace("#implementacion", nav.implementacion)}
                    ${enlace("#referencia", nav.referencia)}
                    ${enlace("#comparacion", nav.comparacion)}
                    ${enlace("#probar", nav.probar)}
                </ul>
            </nav>
            <nav aria-label="${escapar(k.proyecto)}">
                <h2>${escapar(k.proyecto)}</h2>
                <ul>
                    ${enlace(REPO, k.codigo_fuente, true)}
                    ${enlace(`${REPO}/blob/main/LICENSE`, `${k.licencia_corta} Apache 2.0`, true)}
                    ${enlace(`${REPO}/blob/main/NOTICE`, k.aviso, true)}
                    ${enlace(`${REPO}/issues`, "Issues", true)}
                </ul>
            </nav>
            <nav aria-label="${escapar(k.idiomas)}">
                <h2>${escapar(k.idiomas)}</h2>
                <ul>
                    ${idiomas.map((i) => enlace(`${raiz}${i.carpeta}index.html`, i.nombre)).join("\n                    ")}
                </ul>
            </nav>
        </div>
        <p class="pie-licencia">${k.licencia}</p>
        <div class="pie-base">
            <p>© 2026 Marcos Vallejos · Apache 2.0</p>
            <p class="hecho-en">${bandera}<span>${escapar(k.hecho)}</span></p>
        </div>
    </footer>
    <div class="pie-fijo" aria-hidden="true">
        <span class="hecho-en">${BANDERA_PARAGUAY}<span>tabla-dinamica · Marcos Vallejos</span></span>
        <a class="pie-fijo-github" href="${GITHUB}" target="_blank" rel="noopener" tabindex="-1">${ICONO_GITHUB}</a>
    </div>`;
}

/** Botón flotante con la taza; abre el alias con la API nativa de popover (Esc y clic afuera cierran). */
export function cafeFlotante(k, t) {
    return `
    <button type="button" class="cafe-flotante" popovertarget="cafe" aria-label="${escapar(k.cafe_boton)}" title="${escapar(k.cafe_boton)}">${ICONO_CAFE}</button>
    <div class="cafe-panel" id="cafe" popover aria-labelledby="cafe-titulo">
        <h2 id="cafe-titulo">${escapar(k.cafe_titulo)}</h2>
        <p>${k.cafe_texto}</p>
        <div class="alias">
            <span>${escapar(k.alias_etiqueta)}</span>
            <code id="alias">vallejosmarcos.py@gmail.com</code>
            <button type="button" data-copiar="#alias">${escapar(t.copiar)}</button>
        </div>
        <p class="texto-suave">${k.alias_nota}</p>
        <button type="button" class="cafe-cerrar" popovertarget="cafe" popovertargetaction="hide">${escapar(k.cerrar)}</button>
    </div>`;
}
