// Páginas aparte de la principal: una demo por escenario y el editor. Comparten
// idiomas y temas con la principal; los textos salen de `casos` y `editor` en
// sitio/contenido/.

import { CASOS } from "./recursos/casos_datos.js";
import { ICONOS } from "../web/componente/utilidades.js";
import { textosPara } from "../web/idiomas.js";
import { ICONO_GITHUB, LOGO, REPO, SITIO } from "./iconos.mjs";
import { cafeFlotante, escapar, pie, selectorVersion } from "./partes.mjs";

/** Zona horaria de los datos simulados con fecha y hora. */
export const ZONA_EJEMPLOS = "America/Asuncion";

/**
 * Rutas de una página aparte dentro del sitio. `ruta` es relativa a la carpeta
 * del idioma ("ejemplos/ventas.html"); de ahí salen la raíz del sitio y la
 * página principal del idioma vistas desde esa página.
 */
function rutas(idioma, ruta) {
    const profundidad = ruta.split("/").length - 1;
    const base = "../".repeat(profundidad);
    const raiz = base + (idioma.carpeta ? "../" : "");
    return { base, raiz, inicio: `${base}index.html`, url: `${SITIO}${idioma.carpeta}${ruta.replace(/index\.html$/, "")}` };
}

/** Bloque de código con su lenguaje (resaltado y «Copiar» los pone sitio.js). */
function codigo(texto, lenguaje) {
    return `<pre data-lenguaje="${escapar(lenguaje)}"><code>${escapar(texto.trim())}</code></pre>`;
}

/** Objeto JavaScript legible: claves sin comillas cuando se puede, como se escribe a mano. */
export function literal(valor, sangria = "") {
    if (Array.isArray(valor)) {
        const simple = valor.every((v) => typeof v !== "object" || v === null);
        if (simple || valor.every((v) => Array.isArray(v) && v.every((x) => typeof x !== "object"))) {
            return `[${valor.map((v) => literal(v)).join(", ")}]`;
        }
        const dentro = `${sangria}  `;
        return `[\n${valor.map((v) => `${dentro}${literal(v, dentro)}`).join(",\n")},\n${sangria}]`;
    }
    if (valor && typeof valor === "object") {
        const entradas = Object.entries(valor);
        const clave = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));
        const corta = entradas.map(([k, v]) => `${clave(k)}: ${literal(v)}`).join(", ");
        if (corta.length < 70 && entradas.every(([, v]) => typeof v !== "object" || v === null)) return `{ ${corta} }`;
        const dentro = `${sangria}  `;
        return `{\n${entradas.map(([k, v]) => `${dentro}${clave(k)}: ${literal(v, dentro)}`).join(",\n")},\n${sangria}}`;
    }
    return JSON.stringify(valor);
}

/** Atributos HTML del elemento de un escenario, en el idioma de la página. */
export function atributosCaso(caso, idiomaTabla) {
    // «heredar»: la tabla toma los colores y la letra del sistema que la contiene.
    const con = { ...caso.atributos, idioma: idiomaTabla, tema: "heredar" };
    if (Object.values(caso.campos({}, {})).some((d) => d.tipo === "fechahora")) con["zona-horaria"] = ZONA_EJEMPLOS;
    return con;
}

function atributosHtml(mapa) {
    return Object.entries(mapa).map(([k, v]) => ` ${k}="${escapar(v)}"`).join("");
}

/** El código que va en tu proyecto: el elemento, los campos y los datos de tu API. */
function codigoProyecto(caso, textos, idiomaTabla) {
    const campos = caso.campos(textos.campos, textos.valores);
    const elemento = `<tabla-dinamica${atributosHtml(atributosCaso(caso, idiomaTabla))}></tabla-dinamica>`;
    return `${elemento}

<script type="module">
  import "tabla-dinamica";
  import "tabla-dinamica/estilos.css";

  const campos = ${literal(campos, "  ")};

  const datos = await fetch("/api/${caso.id}").then((r) => r.json());
  await document.querySelector("tabla-dinamica").cargar({ datos, campos });
</script>`;
}

function cabeza({ titulo, descripcion, url, raiz, c, alternos, estilos = [] }) {
    const hojas = ["base", "fondo", "codigo", "portada", "cierre", "secciones", "paginas", ...estilos]
        .map((h) => `<link rel="stylesheet" href="${raiz}recursos/${h}.css">`).join("\n    ");
    return `<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapar(titulo)}</title>
    <meta name="description" content="${escapar(descripcion)}">
    <link rel="canonical" href="${url}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="tabla-dinamica">
    <meta property="og:title" content="${escapar(titulo)}">
    <meta property="og:description" content="${escapar(descripcion)}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${SITIO}recursos/vista_social.png">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" href="${raiz}recursos/logo.svg" type="image/svg+xml">
    ${alternos}
    ${hojas}
    <link rel="stylesheet" href="${raiz}lib/tabla_dinamica.css">
</head>`;
}

/** Enlaces hreflang de la misma página en cada idioma (el jopara no tiene código propio). */
function alternos(idiomas, ruta) {
    const HREFLANG = { es: "es", gn: "gn", en: "en", pt: "pt", zh: "zh" };
    const limpia = ruta.replace(/index\.html$/, "");
    return [
        ...idiomas.filter((i) => HREFLANG[i.codigo]).map((i) => `<link rel="alternate" hreflang="${HREFLANG[i.codigo]}" href="${SITIO}${i.carpeta}${limpia}">`),
        `<link rel="alternate" hreflang="x-default" href="${SITIO}${limpia}">`,
    ].join("\n    ");
}

function cabecera(c, idioma, idiomas, version, ruta, actual, versiones) {
    const t = c.ui;
    const nav = c.nav_corto;
    const { base, raiz, inicio } = rutas(idioma, ruta);
    const opciones = idiomas.map((i) =>
        `<option value="${raiz}${i.carpeta}${ruta}"${i.codigo === idioma.codigo ? " selected" : ""}>${i.nombre}</option>`).join("");
    const enlace = (href, texto, propio, prioridad) =>
        `<a href="${href}"${propio && propio === actual ? ' aria-current="page"' : ""}${prioridad ? ` data-prioridad="${prioridad}"` : ""}>${escapar(texto)}</a>`;
    return `
    <header class="cabecera">
        <a class="marca" href="${inicio}">${LOGO}<span>tabla-dinamica</span></a>
        ${selectorVersion(version, versiones, t, c.locale)}
        <nav class="nav-principal" aria-label="${escapar(t.menu)}">
            ${enlace(`${inicio}#funcionalidades`, nav.funcionalidades)}
            ${enlace(`${inicio}#implementacion`, nav.implementacion)}
            ${enlace(`${inicio}#referencia`, nav.referencia, "", 2)}
            ${enlace(`${inicio}#comparacion`, nav.comparacion, "", 2)}
            ${enlace(`${base}ejemplos/ventas.html`, nav.ejemplos, "ejemplos")}
            ${enlace(`${base}editor/index.html`, nav.editor, "editor")}
        </nav>
        <div class="cabecera-derecha">
            <label class="selector-idioma">
                <span class="oculto">${escapar(t.idioma)}</span>
                <select data-selector-idioma>${opciones}</select>
            </label>
            <div class="selector-tema" role="group" aria-label="${escapar(t.tema)}">
                <button type="button" data-tema="auto">${escapar(t.tema_auto)}</button>
                <button type="button" data-tema="light">${escapar(t.tema_claro)}</button>
                <button type="button" data-tema="dark">${escapar(t.tema_oscuro)}</button>
            </div>
            <a class="enlace-github" href="${REPO}" target="_blank" rel="noopener" aria-label="${escapar(t.github)}" title="${escapar(t.github)}">${ICONO_GITHUB}</a>
        </div>
    </header>`;
}

/** Esqueleto común: cabecera, contenido, pie y los scripts del sitio. */
function documento({ c, idioma, idiomas, version, versiones = [], ruta, actual, titulo, descripcion, cuerpo, datos = {}, scripts = [], estilos = [] }) {
    const { base, raiz, inicio, url } = rutas(idioma, ruta);
    const textosSitio = { ui: c.ui, locale: c.locale, ...datos };
    return `<!doctype html>
<html lang="${c.html_lang}">
${cabeza({ titulo, descripcion, url, raiz, c, alternos: alternos(idiomas, ruta), estilos })}
<body>
    <a class="saltar" href="#contenido">${escapar(c.ui.saltar)}</a>
    ${cabecera(c, idioma, idiomas, version, ruta, actual, versiones)}
    <main id="contenido" class="pagina-aparte">
${cuerpo}
    </main>
    ${pie(c, idiomas, raiz, inicio, base)}
    ${cafeFlotante(c.creditos, c.ui)}
    <script type="application/json" id="textos-sitio">${JSON.stringify(textosSitio).replaceAll("<", "\\u003c")}</script>
    <script type="module" src="${raiz}recursos/sitio.js"></script>
    ${scripts.map((s) => `<script type="module" src="${raiz}recursos/${s}"></script>`).join("\n    ")}
</body>
</html>
`;
}

/** Guaraní y jopara no tienen formato propio en Intl: la tabla los resuelve con su paquete. */
function idiomaDeTabla(c) {
    return ["gn", "jopara"].includes(c.codigo) ? c.codigo : c.locale;
}

const formatoCantidad = (n, locale) => n.toLocaleString(locale);

/**
 * Guía lateral de las demos: qué herramientas tiene la tabla y cómo se usan.
 * Los nombres de los botones salen del paquete de idioma de la librería
 * (`tabla`), así dicen exactamente lo mismo que la barra de la tabla.
 */
function guiaHerramientas(g, tabla, a) {
    const icono = (svg) => `<span class="guia-icono" aria-hidden="true">${svg}</span>`;
    const item = (marca, nombre, texto) =>
        `<li>${marca}<div><b>${escapar(nombre)}</b><p>${escapar(texto)}</p></div></li>`;
    const barra = [
        item(`<span class="guia-icono guia-texto" aria-hidden="true">${ICONOS.flecha}</span>`, tabla.medidas, g.medidas),
        item(icono(ICONOS.filtro), tabla.filtros, g.filtros),
        item(icono(ICONOS.invertir), tabla.invertir, g.invertir),
        item(icono(ICONOS.expandir), tabla.expandir, g.expandir),
        item(icono(ICONOS.descargar), tabla.descargar, g.descargar),
    ].join("");
    const enTabla = [
        item(`<span class="guia-icono" aria-hidden="true">${ICONOS.mas}</span>`, ...g.grupos),
        item(icono(ICONOS.submenu), ...g.nivel),
        item(icono(ICONOS.flecha), ...g.ordenar),
        item(`<span class="guia-icono guia-numero" aria-hidden="true">123</span>`, ...g.celda),
        item(`<span class="guia-icono guia-numero" aria-hidden="true">Esc</span>`, ...g.teclado),
    ].join("");
    return `<aside class="app-guia" id="app-guia" aria-labelledby="guia-titulo">
        <div class="guia-cabecera">
            <h2 id="guia-titulo">${escapar(g.titulo)}</h2>
            <button type="button" class="guia-cerrar" data-alternar-guia aria-label="${escapar(g.cerrar)}" title="${escapar(g.cerrar)}">${ICONOS.cerrar}</button>
        </div>
        <h3>${escapar(g.barra)}</h3>
        <ul class="guia-lista">${barra}</ul>
        <h3>${escapar(g.tabla)}</h3>
        <ul class="guia-lista">${enTabla}</ul>
        <div class="guia-pie">
            <button type="button" class="boton" data-explicar="ganas">${escapar(a.que_ganas)}</button>
            <button type="button" class="boton" data-explicar="codigo">${escapar(a.ver_codigo)}</button>
        </div>
    </aside>`;
}

/**
 * Un escenario como lo vería el usuario dentro de su sistema: un encabezado
 * simple y la tabla a todo el ancho y alto de la pantalla. «Qué se gana» y el
 * código se abren en un panel, sin tapar la aplicación.
 */
export function paginaCaso(c, idioma, idiomas, version, caso, versiones = []) {
    const k = c.casos;
    const a = k.app;
    const t = k.items[caso.id];
    const idiomaTabla = idiomaDeTabla(c);
    const { raiz, url } = rutas(idioma, `ejemplos/${caso.id}.html`);
    // Las demás demos, con el nombre de su sección (Ventas, Stock, Asistencia…).
    const ejemplos = CASOS.map((otro) =>
        `<a href="${otro.id}.html"${otro.id === caso.id ? ' aria-current="page"' : ""}>${escapar(k.items[otro.id].app.menu[1])}</a>`).join("");
    const ui = c.ui;
    const opcionesIdioma = idiomas.map((i) =>
        `<option value="${raiz}${i.carpeta}ejemplos/${caso.id}.html"${i.codigo === idioma.codigo ? " selected" : ""}>${i.nombre}</option>`).join("");
    const guia = guiaHerramientas(k.guia, textosPara(c.codigo), a);
    const textosApp = { ui: c.ui, locale: c.locale, caso: { id: caso.id, campos: t.campos, valores: t.valores } };
    return `<!doctype html>
<html lang="${c.html_lang}">
${cabeza({
        titulo: `${t.titulo} — ${k.titulo} — tabla-dinamica`, descripcion: t.resumen, url, raiz, c,
        alternos: alternos(idiomas, `ejemplos/${caso.id}.html`), estilos: ["app"],
    })}
<body class="cuerpo-app">
    <header class="app-cabecera">
        <a class="app-marca" href="../index.html" title="tabla-dinamica">${LOGO}<span class="oculto">tabla-dinamica</span></a>
        <button type="button" class="app-guia-boton" data-alternar-guia aria-controls="app-guia" aria-expanded="true">${escapar(k.guia.boton)}</button>
        <nav class="app-secciones" aria-label="${escapar(k.titulo)}">${ejemplos}</nav>
        <div class="app-ejemplo">
            <button type="button" data-explicar="ganas">${escapar(a.que_ganas)}</button>
            <button type="button" data-explicar="codigo">${escapar(a.ver_codigo)}</button>
            <label class="selector-idioma">
                <span class="oculto">${escapar(ui.idioma)}</span>
                <select data-selector-idioma>${opcionesIdioma}</select>
            </label>
            <div class="selector-tema" role="group" aria-label="${escapar(ui.tema)}">
                <button type="button" data-tema="auto">${escapar(ui.tema_auto)}</button>
                <button type="button" data-tema="light">${escapar(ui.tema_claro)}</button>
                <button type="button" data-tema="dark">${escapar(ui.tema_oscuro)}</button>
            </div>
        </div>
    </header>
    <div class="app-cuerpo">
    ${guia}
    <main class="app-contenido" id="contenido">
        <div class="app-titulo">
            <h1>${escapar(t.titulo)}</h1>
            <p>${escapar(t.resumen)} <span class="app-aviso">${escapar(a.aviso)}</span></p>
        </div>
        <tabla-dinamica data-caso="${caso.id}"${atributosHtml(atributosCaso(caso, idiomaTabla))} abreviar></tabla-dinamica>
    </main>
    </div>

    <dialog class="explicacion" aria-labelledby="explicacion-titulo">
        <div class="explicacion-cabecera">
            <p class="explicacion-sector">${escapar(t.sector)}</p>
            <h2 id="explicacion-titulo">${escapar(t.titulo)}</h2>
            <button type="button" class="explicacion-cerrar" data-cerrar aria-label="${escapar(a.cerrar)}">&#x2715;</button>
        </div>
        <div class="explicacion-cuerpo">
            <section id="explicar-ganas">
                <h3>${escapar(k.situacion)}</h3>
                <p>${escapar(t.situacion)}</p>
                <h3>${escapar(k.sin)}</h3>
                <p>${escapar(t.sin)}</p>
                <h3>${escapar(k.ganas)}</h3>
                <ul class="lista-ganas">${t.ganas.map((g) => `<li>${escapar(g)}</li>`).join("")}</ul>
            </section>
            <section id="explicar-codigo">
                <h3>${escapar(k.codigo)}</h3>
                ${codigo(codigoProyecto(caso, t, idiomaTabla), "HTML")}
                <p class="texto-suave nota-chica">${escapar(k.codigo_nota)}</p>
                <a class="boton" href="../editor/index.html?caso=${caso.id}">${escapar(k.abrir_editor)}</a>
            </section>
        </div>
    </dialog>

    <script type="application/json" id="textos-sitio">${JSON.stringify(textosApp).replaceAll("<", "\\u003c")}</script>
    <script type="module" src="${raiz}recursos/sitio.js"></script>
    <script type="module" src="${raiz}recursos/app.js"></script>
</body>
</html>
`;
}

export function paginaEditor(c, idioma, idiomas, version, versiones = []) {
    const k = c.editor;
    const opciones = [`<option value="minimo">${escapar(k.en_blanco)}</option>`,
        ...CASOS.map((caso) => `<option value="${caso.id}">${escapar(c.casos.items[caso.id].titulo)}</option>`)].join("");
    // Lo que el editor necesita para armar cada plantilla en el idioma de la página.
    const casos = Object.fromEntries(CASOS.map((caso) => [caso.id, {
        campos: c.casos.items[caso.id].campos,
        valores: c.casos.items[caso.id].valores,
    }]));
    const cuerpo = `
        <div class="editor" data-editor>
            <div class="editor-barra">
                <h1>${escapar(k.titulo)}</h1>
                <label class="editor-elegir">
                    <span>${escapar(k.empezar_desde)}</span>
                    <select data-plantilla>${opciones}</select>
                </label>
                <div class="editor-acciones">
                    <button type="button" class="boton" data-restaurar>${escapar(k.restaurar)}</button>
                    <button type="button" class="boton" data-compartir>${escapar(k.compartir)}</button>
                    <button type="button" class="boton boton-principal" data-ejecutar title="${escapar(k.atajo)}">${escapar(k.ejecutar)} <kbd>${escapar(k.atajo)}</kbd></button>
                </div>
            </div>
            <div class="editor-paneles">
                <section class="editor-panel" aria-labelledby="editor-codigo">
                    <h2 id="editor-codigo" class="editor-rotulo">${escapar(k.codigo)}</h2>
                    <textarea data-codigo spellcheck="false" autocapitalize="off" autocomplete="off" aria-labelledby="editor-codigo"></textarea>
                </section>
                <section class="editor-panel" aria-labelledby="editor-resultado">
                    <h2 id="editor-resultado" class="editor-rotulo">${escapar(k.resultado)}</h2>
                    <iframe data-vista title="${escapar(k.resultado)}" sandbox="allow-scripts allow-downloads allow-popups"></iframe>
                    <p class="editor-error" data-error role="alert" hidden></p>
                </section>
            </div>
            <p class="texto-suave nota-chica">${escapar(k.bajada)} ${escapar(k.aviso)}</p>
        </div>`;
    return documento({
        c, idioma, idiomas, version, versiones, ruta: "editor/index.html", actual: "editor",
        titulo: `${k.titulo} — tabla-dinamica`, descripcion: k.bajada, cuerpo,
        datos: { editor: k, casos, idiomaTabla: idiomaDeTabla(c), zona: ZONA_EJEMPLOS },
        scripts: ["editor.js"],
    });
}
