// Partes de la página que no son documentación de la API: frameworks de la portada,
// comparación, pie con créditos y el café flotante.

import { BANDERA_PARAGUAY, FRAMEWORKS_ICONOS, GITHUB, ICONO_CAFE, ICONO_GITHUB, LOGO, NPM, REPO } from "./iconos.mjs";

export function escapar(texto) {
    return String(texto).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

/**
 * Título de la portada, palabra por palabra para la entrada animada. Lo que va
 * después de la última coma (la promesa: «sin dependencias») queda destacado.
 * El texto sigue siendo el mismo para el lector de pantalla y los buscadores.
 */
export function tituloAnimado(texto) {
    const corte = Math.max(texto.lastIndexOf(","), texto.lastIndexOf("，"));
    const principio = corte >= 0 ? texto.slice(0, corte + 1) : texto;
    const final = corte >= 0 ? texto.slice(corte + 1).trim() : "";
    let indice = 0;
    const palabras = (parte) => parte.split(/\s+/).filter(Boolean)
        .map((palabra) => `<span class="palabra" style="--i:${indice++}"><span>${escapar(palabra)}</span></span>`).join(" ");
    // En orden de lectura: primero el principio, después la promesa.
    const inicio = palabras(principio);
    const destacado = final ? ` <span class="destacado">${palabras(final)}</span>` : "";
    return `<h1 class="titulo-animado">${inicio}${destacado}</h1>`;
}

/** Año en que se publicó la librería; el actual lo calcula el navegador (sitio.js). */
export const ANIO_PUBLICACION = 2026;

/**
 * Versiones publicadas, de la más nueva a la más vieja, leídas de los títulos
 * del CHANGELOG («## [0.2.0] - 2026-12-01»). «Sin publicar» no cuenta.
 * @returns {{ version: string, fecha: string }[]}
 */
export function versionesDelChangelog(texto) {
    return [...texto.matchAll(/^## \[(\d+\.\d+\.\d+[^\]]*)\](?: - (\d{4}-\d{2}-\d{2}))?/gm)]
        .map(([, version, fecha = ""]) => ({ version, fecha }));
}

/**
 * Versión junto a la marca: una lista desplegable con cada versión publicada
 * (lleva a sus notas en GitHub) y el historial completo de cambios.
 */
export function selectorVersion(version, versiones, t, locale) {
    if (!version) return "";
    const lista = versiones.length ? versiones : [{ version, fecha: "" }];
    const fecha = (iso) => (iso
        ? new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
        : "");
    const filas = lista.map((v) => `
                <li><a href="${REPO}/releases/tag/v${escapar(v.version)}" target="_blank" rel="noopener"${v.version === version ? ' aria-current="true"' : ""}>
                    <span class="version-numero">v${escapar(v.version)}</span>
                    <span class="version-fecha">${escapar(fecha(v.fecha))}</span>
                    ${v.version === version ? `<span class="version-actual">${escapar(t.version_actual)}</span>` : ""}
                </a></li>`).join("");
    return `<details class="version" data-menu>
            <summary title="${escapar(t.versiones)}">v${escapar(version)}</summary>
            <div class="version-lista">
                <p class="version-titulo">${escapar(t.versiones)}</p>
                <ul>${filas}
                </ul>
                <a class="version-todos" href="${REPO}/blob/main/CHANGELOG.md" target="_blank" rel="noopener">${escapar(t.todos_los_cambios)}</a>
            </div>
        </details>`;
}

/** Comando de instalación de cada gestor de paquetes. */
export const GESTORES = [
    ["npm", "npm install tabla-dinamica"],
    ["pnpm", "pnpm add tabla-dinamica"],
    ["yarn", "yarn add tabla-dinamica"],
    ["bun", "bun add tabla-dinamica"],
    ["deno", "deno add npm:tabla-dinamica"],
];

const ICONO_COPIAR = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

/** Instalador de la portada: se elige el gestor y se copia su comando (lo maneja sitio.js). */
export function instalador(t) {
    const botones = GESTORES.map(([nombre, comando], i) =>
        `<button type="button" data-gestor="${nombre}" data-comando="${escapar(comando)}" aria-pressed="${i === 0}">${nombre}</button>`).join("");
    return `<div class="instalador" data-instalador>
                <div class="instalador-gestores" role="group" aria-label="${escapar(t.gestor)}">${botones}</div>
                <div class="instalar-linea">
                    <span class="instalar-prompt" aria-hidden="true">$</span>
                    <code>${escapar(GESTORES[0][1])}</code>
                    <button type="button" class="instalar" data-copiar-texto="${escapar(GESTORES[0][1])}" aria-label="${escapar(t.copiar_comando)}" title="${escapar(t.copiar_comando)}">${ICONO_COPIAR}<span class="instalar-etiqueta">${escapar(t.copiar)}</span></button>
                </div>
            </div>`;
}

/**
 * Cifras en vivo debajo del instalador: estrellas del repo, descargas de npm y
 * visitas. Empiezan ocultas; sitio.js las muestra solo si el servicio responde.
 */
export function senales(t) {
    const icono = {
        estrellas: '<path d="M8 1.5l1.9 4 4.3.5-3.2 3 .9 4.3L8 11.1l-3.9 2.2.9-4.3-3.2-3 4.3-.5z" fill="currentColor"/>',
        descargas: '<path d="M8 2v8m0 0L4.8 6.8M8 10l3.2-3.2M2.5 13.5h11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
        visitas: '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="8" r="2" fill="currentColor"/>',
    };
    const item = (clave, href) => `<a class="senal" data-senal="${clave}" href="${href}" target="_blank" rel="noopener" hidden><svg viewBox="0 0 16 16" aria-hidden="true">${icono[clave]}</svg><b>—</b><span>${escapar(t[clave])}</span></a>`;
    return `<div class="senales">${item("estrellas", REPO)}${item("descargas", NPM)}${item("visitas", "https://tabla-dinamica.goatcounter.com/")}</div>`;
}

/** «Funciona con» y los íconos de cada framework, debajo del título. */
export function funcionaCon(etiqueta) {
    // Solo los íconos, en un renglón; el nombre queda para el lector de pantalla y el mouse.
    const iconos = FRAMEWORKS_ICONOS.map(([nombre, svg]) => `<li title="${escapar(nombre)}">${svg}<span class="oculto">${escapar(nombre)}</span></li>`).join("");
    return `<div class="funciona-con"><p>${escapar(etiqueta)}</p><ul>${iconos}</ul></div>`;
}

/** Tabla comparativa; la columna propia va resaltada. */
/**
 * Cómo queda tabla-dinamica en cada fila de la comparación, en el mismo orden
 * que `comparacion.filas` de cada idioma: «gana» si solo ella lo tiene (o lo
 * tiene mejor), «empata» si está a la par de la mejor y null si otra está
 * mejor. Se marca con criterio conservador: ante la duda, empate.
 */
const RESULTADOS_COMPARACION = [
    "empata", // Licencia
    "empata", // Límite de datos gratis
    "empata", // Dependencias
    "empata", // Motor de cálculo
    "empata", // Elemento HTML estándar
    "empata", // Exporta a Excel
    "empata", // % del total
    "empata", // Acumulado
    "gana", // Ranking
    "empata", // Diferencia y variación
    "empata", // Fechas por año, trimestre, mes y día
    "gana", // Día de la semana y hora sin preparar los datos
    "empata", // Tema oscuro
    "gana", // Variables de Bootstrap
    null, // Idiomas incluidos
    null, // Gráficos integrados
    null, // Datos en un servidor
];

export function comparacion(k) {
    if (k.filas.length !== RESULTADOS_COMPARACION.length) {
        throw new Error("comparacion.filas y RESULTADOS_COMPARACION no tienen las mismas filas.");
    }
    const encabezado = k.columnas.map((titulo, i) => `<th scope="col"${i === 1 ? ' class="propia"' : ""}>${escapar(titulo)}</th>`).join("");
    // El punto se ve; el texto oculto lo dice para el lector de pantalla.
    // Sin resultado queda un hueco del mismo ancho: el texto de la columna sigue alineado.
    const marca = (resultado) => resultado
        ? `<span class="resultado resultado-${resultado}"><span class="oculto">${escapar(k[resultado])}: </span></span>`
        : `<span class="resultado"></span>`;
    const filas = k.filas.map(([criterio, ...valores], fila) =>
        `<tr><th scope="row">${escapar(criterio)}</th>${valores.map((v, i) => i === 0
            ? `<td class="propia"><span class="con-resultado">${marca(RESULTADOS_COMPARACION[fila])}<span>${escapar(v)}</span></span></td>`
            : `<td>${escapar(v)}</td>`).join("")}</tr>`).join("");
    const leyenda = `<p class="leyenda-resultados" aria-hidden="true"><span><span class="resultado resultado-gana"></span>${escapar(k.gana)}</span><span><span class="resultado resultado-empata"></span>${escapar(k.empata)}</span></p>`;
    return `
            <section id="comparacion">
                <h2>${escapar(k.titulo)}</h2>
                <p class="bajada">${escapar(k.bajada)}</p>
                <h3>${escapar(k.virtudes_titulo)}</h3>
                <ul class="virtudes">
                    ${k.virtudes.map(([titulo, texto]) => `<li><strong>${escapar(titulo)}</strong><span>${escapar(texto)}</span></li>`).join("\n                    ")}
                </ul>
                ${leyenda}
                <div class="comparacion-marco"><table class="comparacion"><thead><tr>${encabezado}</tr></thead><tbody>${filas}</tbody></table></div>
                <p class="texto-suave nota-chica">${escapar(k.nota)}</p>
            </section>`;
}

/**
 * Pie completo (se ve al llegar al final) y barra fija mínima (se ve mientras tanto).
 * `idiomas` es la lista de la plantilla, con la carpeta de cada página.
 */
/**
 * `inicio` es la página principal del idioma vista desde la página actual
 * ("" en la propia principal): los enlaces a sus secciones lo llevan delante.
 * `base` es la carpeta del idioma vista desde la página actual ("" o "../").
 */
export function pie(c, idiomas, raiz, inicio = "", base = "") {
    const k = c.pie;
    const nav = c.nav;
    const enlace = (href, texto, externo = false) =>
        `<li><a href="${href}"${externo ? ' target="_blank" rel="noopener"' : ""}>${escapar(texto)}</a></li>`;
    const bandera = BANDERA_PARAGUAY.replace('aria-hidden="true"', `role="img" aria-label="${escapar(k.bandera)}"`);
    return `
    <footer class="pie" id="creditos" aria-label="${escapar(nav.creditos)}">
        <div class="pie-columnas">
            <div class="pie-marca">
                <a class="marca" href="${inicio}#introduccion">${LOGO}<span>tabla-dinamica</span></a>
                <p>${escapar(c.introduccion.titulo)}</p>
                <p class="pie-autor">${k.autor}</p>
                <a class="autor-github" href="${GITHUB}" target="_blank" rel="noopener">${ICONO_GITHUB}<span>marcosvallejos2094</span></a>
            </div>
            <nav aria-label="${escapar(k.documentacion)}">
                <h2>${escapar(k.documentacion)}</h2>
                <ul>
                    ${enlace(`${inicio}#funcionalidades`, nav.funcionalidades)}
                    ${enlace(`${inicio}#implementacion`, nav.implementacion)}
                    ${enlace(`${inicio}#en-linea`, c.ui.en_linea_titulo)}
                    ${enlace(`${inicio}#referencia`, nav.referencia)}
                    ${enlace(`${inicio}#comparacion`, nav.comparacion)}
                    ${enlace(`${inicio}#probar`, nav.probar)}
                    ${enlace(`${base}ejemplos/ventas.html`, nav.ejemplos)}
                    ${enlace(`${base}editor/index.html`, nav.editor)}
                </ul>
            </nav>
            <nav aria-label="${escapar(k.proyecto)}">
                <h2>${escapar(k.proyecto)}</h2>
                <ul>
                    ${enlace(REPO, k.codigo_fuente, true)}
                    ${enlace(NPM, "npm", true)}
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
            <p>${escapar(k.publicada.replace("{anio}", ANIO_PUBLICACION))} · © <span data-anio-actual>${ANIO_PUBLICACION}</span> Marcos Vallejos · Apache 2.0</p>
            <p class="hecho-en">${bandera}<span>${escapar(k.hecho)}</span></p>
        </div>
    </footer>
    <div class="pie-fijo" aria-hidden="true">
        <span class="hecho-en">${BANDERA_PARAGUAY}<span>tabla-dinamica · Marcos Vallejos</span></span>
        <a class="pie-fijo-github" href="${REPO}" target="_blank" rel="noopener" tabindex="-1">${ICONO_GITHUB}</a>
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
