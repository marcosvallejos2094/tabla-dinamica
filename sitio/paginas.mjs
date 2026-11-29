// Páginas aparte de la principal: la galería de ejemplos, una página por
// escenario y el editor. Comparten cabecera, pie, idiomas y temas con la
// principal; los textos salen de `casos` y `editor` en sitio/contenido/.

import { CASOS } from "./recursos/casos_datos.js";
import { ICONO_GITHUB, LOGO, REPO, SITIO } from "./iconos.mjs";
import { ICONOS_APP } from "./iconos_app.mjs";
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
    const con = { ...caso.atributos, idioma: idiomaTabla };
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
            ${enlace(`${base}ejemplos/index.html`, nav.ejemplos, "ejemplos")}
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

export function paginaGaleria(c, idioma, idiomas, version, versiones = []) {
    const k = c.casos;
    const filas = CASOS.map((caso) => {
        const t = k.items[caso.id];
        return `
            <li>
                <a href="${caso.id}.html">
                    <span class="caso-sector">${escapar(t.sector)}</span>
                    <span class="caso-titulo">${escapar(t.titulo)}</span>
                    <span class="caso-resumen">${escapar(t.resumen)}</span>
                    <span class="caso-registros">${escapar(k.registros.replace("{n}", formatoCantidad(caso.registros, c.locale)))}</span>
                </a>
            </li>`;
    }).join("");
    const cuerpo = `
        <div class="pagina-angosta">
            <header class="pagina-encabezado">
                <h1>${escapar(k.titulo)}</h1>
                <p class="bajada">${escapar(k.bajada)}</p>
            </header>
            <ul class="lista-casos">${filas}
            </ul>
        </div>`;
    return documento({
        c, idioma, idiomas, version, versiones, ruta: "ejemplos/index.html", actual: "ejemplos",
        titulo: `${k.titulo} — tabla-dinamica`, descripcion: k.bajada, cuerpo,
    });
}

/**
 * Un escenario como aplicación completa de su rubro (menú, barra, indicadores,
 * la tabla y el detalle de la celda), con una barra fina arriba que aclara que
 * es un ejemplo y abre «Qué se gana» y el código.
 */
export function paginaCaso(c, idioma, idiomas, version, caso, versiones = []) {
    const k = c.casos;
    const a = k.app;
    const t = k.items[caso.id];
    const idiomaTabla = idiomaDeTabla(c);
    const { raiz, url } = rutas(idioma, `ejemplos/${caso.id}.html`);
    const menu = t.app.menu.map((texto, i) =>
        `<a href="#"${i === 1 ? ' aria-current="page"' : ""}>${ICONOS_APP[caso.iconos[i]]}<span>${escapar(texto)}</span></a>`).join("");
    const indicadores = t.app.indicadores.map((texto, i) =>
        `<div><dt>${escapar(texto)}</dt><dd data-indicador="${i}">&nbsp;</dd></div>`).join("");
    const textosApp = {
        ui: c.ui,
        locale: c.locale,
        caso: { id: caso.id, campos: t.campos, valores: t.valores },
        app: a,
    };
    return `<!doctype html>
<html lang="${c.html_lang}">
${cabeza({
        titulo: `${t.titulo} — ${k.titulo} — tabla-dinamica`, descripcion: t.resumen, url, raiz, c,
        alternos: alternos(idiomas, `ejemplos/${caso.id}.html`), estilos: ["app"],
    })}
<body class="cuerpo-app">
    <div class="aviso-ejemplo">
        <a class="aviso-marca" href="index.html">${LOGO}<span>tabla-dinamica</span></a>
        <p class="aviso-texto">${escapar(a.aviso)}</p>
        <div class="aviso-acciones">
            <button type="button" class="aviso-principal" data-explicar="ganas">${escapar(a.que_ganas)}</button>
            <button type="button" data-explicar="codigo">${escapar(a.ver_codigo)}</button>
            <a href="../editor/index.html?caso=${caso.id}">${escapar(k.abrir_editor)}</a>
            <a href="index.html">${escapar(a.volver)}</a>
        </div>
    </div>

    <div class="app" data-app="${caso.color}">
        <aside class="app-lateral" id="app-lateral">
            <p class="app-nombre">${escapar(t.app.nombre)}</p>
            <nav class="app-menu" aria-label="${escapar(a.menu)}">${menu}</nav>
            <p class="app-usuario"><span class="app-avatar" aria-hidden="true">${escapar(a.usuario.split(/\s+/).filter((p) => p.length > 2).slice(0, 2).map((p) => p[0].toUpperCase()).join(""))}</span><span>${escapar(a.usuario)}</span></p>
        </aside>
        <div class="app-principal">
            <header class="app-barra">
                <button type="button" class="app-boton app-abrir-menu" aria-controls="app-lateral" aria-expanded="false" aria-label="${escapar(a.menu)}">${ICONOS_APP.menu}</button>
                <label class="app-buscar">${ICONOS_APP.buscar}<span class="oculto">${escapar(a.buscar)}</span><input type="search" placeholder="${escapar(a.buscar)}"></label>
                <span class="app-periodo">${ICONOS_APP.calendario}<span>${escapar(t.app.periodo)}</span></span>
                <button type="button" class="app-boton" data-cambiar-tema aria-label="${escapar(a.tema)}" title="${escapar(a.tema)}">${ICONOS_APP.luna}</button>
            </header>
            <main class="app-contenido" id="contenido">
                <div class="app-titulo">
                    <h1>${escapar(t.titulo)}</h1>
                    <p>${escapar(t.resumen)}</p>
                </div>
                <dl class="app-indicadores">${indicadores}</dl>
                <div class="app-cuerpo">
                    <section class="app-tabla" aria-label="${escapar(t.titulo)}">
                        <tabla-dinamica data-caso="${caso.id}"${atributosHtml(atributosCaso(caso, idiomaTabla))} abreviar></tabla-dinamica>
                    </section>
                    <aside class="app-detalle" aria-live="polite">
                        <h2>${escapar(a.detalle)}</h2>
                        <div data-detalle><p class="app-detalle-vacio">${escapar(a.detalle_vacio)}</p></div>
                    </aside>
                </div>
            </main>
        </div>
    </div>

    <dialog class="explicacion" aria-labelledby="explicacion-titulo">
        <div class="explicacion-cabecera">
            <p class="explicacion-sector">${escapar(t.sector)}</p>
            <h2 id="explicacion-titulo">${escapar(t.titulo)}</h2>
            <button type="button" class="app-boton" data-cerrar aria-label="${escapar(a.cerrar)}">&#x2715;</button>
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
                <a class="boton boton-principal" href="../editor/index.html?caso=${caso.id}">${escapar(k.abrir_editor)}</a>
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
