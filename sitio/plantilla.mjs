// Estructura de la página de documentación. Una sola plantilla; los textos de
// cada idioma vienen de sitio/contenido/<idioma>.mjs y el código de los
// ejemplos de sitio/codigos.mjs. La usa herramientas/documentacion.mjs.

import { EJEMPLOS, FRAMEWORKS } from "./codigos.mjs";
import { MAS_FRAMEWORKS } from "./codigos_frameworks.mjs";
import { ICONO_GITHUB, ICONO_NPM, LOGO, NPM, REPO, SITIO } from "./iconos.mjs";
import { editoresEnLinea, seccionEnLinea } from "./editores.mjs";
import { seccionRendimiento } from "./rendimiento.mjs";
import { GESTORES, cafeFlotante, comparacion, escapar, funcionaCon, instalador, pie, selectorVersion, senales, tituloAnimado } from "./partes.mjs";

export const IDIOMAS = [
    { codigo: "es", carpeta: "", nombre: "Español" },
    { codigo: "gn", carpeta: "gn/", nombre: "Avañeʼẽ" },
    { codigo: "jopara", carpeta: "jopara/", nombre: "Jopara" },
    { codigo: "en", carpeta: "en/", nombre: "English" },
    { codigo: "pt", carpeta: "pt/", nombre: "Português" },
    { codigo: "zh", carpeta: "zh/", nombre: "中文" },
];

/** Bloque de código con su lenguaje (la barra, el resaltado y «Copiar» los pone sitio.js). */
function codigo(texto, lenguaje) {
    return `<pre data-lenguaje="${escapar(lenguaje)}"><code>${escapar(texto.trim())}</code></pre>`;
}

function atributos(mapa) {
    return Object.entries(mapa).map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${escapar(v)}"`)).join("");
}

/** Pestañas accesibles (las maneja sitio.js): `elementos` es `[[título, html], …]`. */
function pestanas(id, elementos, etiqueta) {
    const lista = elementos.map(([titulo], i) =>
        `<button type="button" role="tab" id="pt-${id}-${i}" aria-controls="pp-${id}-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${escapar(titulo)}</button>`).join("");
    const paneles = elementos.map(([, html], i) =>
        `<div class="pestanas-panel" role="tabpanel" id="pp-${id}-${i}" aria-labelledby="pt-${id}-${i}" tabindex="0"${i === 0 ? "" : " hidden"}>${html}</div>`).join("");
    return `<div class="pestanas" data-pestanas><div class="pestanas-lista" role="tablist" aria-label="${escapar(etiqueta)}">${lista}</div>${paneles}</div>`;
}

function tablaEjemplo(id, locale, extra = {}) {
    return `<tabla-dinamica data-ejemplo="${id}"${atributos({ ...EJEMPLOS[id], idioma: locale, "zona-horaria": "America/Asuncion", ...extra })}></tabla-dinamica>`;
}

function codigoEjemplo(id, cuerpo = "") {
    const html = `<tabla-dinamica${atributos(EJEMPLOS[id])}></tabla-dinamica>`;
    return codigo(`${html}\n\n<script type="module">\n  import "tabla-dinamica";\n\n  const tabla = document.querySelector("tabla-dinamica");\n  await tabla.cargar({ datos, campos });${cuerpo ? `\n${cuerpo}` : ""}\n</script>`, "HTML");
}

/** Selector segmentado (botones con aria-pressed) para los controles de los ejemplos. */
function segmentado(control, opciones, elegido, etiqueta) {
    const botones = opciones
        .map(([valor, texto]) => `<button type="button" data-valor="${escapar(valor)}" aria-pressed="${valor === elegido}">${escapar(texto)}</button>`)
        .join("");
    return `<div class="segmentado" role="group" aria-label="${escapar(etiqueta)}" data-control="${control}">${botones}</div>`;
}

function tabla(filas, encabezados) {
    const cuerpo = filas.map((celdas) => `<tr>${celdas.map((c, i) => `<td>${i === 0 ? `<code>${escapar(c)}</code>` : c}</td>`).join("")}</tr>`).join("");
    return `<table class="tabla-doc"><thead><tr>${encabezados.map((e) => `<th>${escapar(e)}</th>`).join("")}</tr></thead><tbody>${cuerpo}</tbody></table>`;
}

export function pagina(c, idioma, version = "", resultados = null, versiones = []) {
    const raiz = idioma.carpeta ? "../" : "";
    const t = c.ui;
    // Guaraní y jopara no tienen formato propio en Intl: la tabla los resuelve con su paquete.
    const idiomaTabla = ["gn", "jopara"].includes(c.codigo) ? c.codigo : c.locale;
    const f = c.funcionalidades.items;
    const nav = c.nav;
    // Para los buscadores: direcciones absolutas y un código de idioma válido por página
    // (el jopara no tiene código propio: se lista en el mapa del sitio, no acá).
    const HREFLANG = { es: "es", gn: "gn", en: "en", pt: "pt", zh: "zh" };
    const enlacesIdioma = [
        ...IDIOMAS.filter((i) => HREFLANG[i.codigo]).map((i) => `<link rel="alternate" hreflang="${HREFLANG[i.codigo]}" href="${SITIO}${i.carpeta}">`),
        `<link rel="alternate" hreflang="x-default" href="${SITIO}">`,
    ].join("\n    ");
    const LOCALES_OG = { es: "es_PY", gn: "gn_PY", jopara: "es_PY", en: "en_US", pt: "pt_BR", zh: "zh_CN" };
    const datosEstructurados = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "SoftwareSourceCode",
        name: "tabla-dinamica",
        description: c.descripcion,
        url: `${SITIO}${idioma.carpeta}`,
        codeRepository: REPO,
        downloadUrl: NPM,
        programmingLanguage: ["JavaScript", "WebAssembly", "Rust"],
        runtimePlatform: "Web browser",
        license: "https://www.apache.org/licenses/LICENSE-2.0",
        version,
        author: { "@type": "Person", name: "Marcos Vallejos", url: "https://github.com/marcosvallejos2094", address: "Asunción, Paraguay" },
        image: `${SITIO}recursos/vista_social.png`,
        inLanguage: c.html_lang,
    }).replaceAll("<", "\\u003c");
    const opcionesIdioma = IDIOMAS.map((i) => `<option value="${raiz}${i.carpeta}index.html"${i.codigo === idioma.codigo ? " selected" : ""}>${i.nombre}</option>`).join("");

    const cabecera = `
    <header class="cabecera">
        <a class="marca" href="#introduccion">${LOGO}<span>tabla-dinamica</span></a>
        ${selectorVersion(version, versiones, t, c.locale)}
        <nav class="nav-principal" aria-label="${escapar(t.menu)}">
            <a href="#funcionalidades">${escapar(c.nav_corto.funcionalidades)}</a>
            <a href="#implementacion">${escapar(c.nav_corto.implementacion)}</a>
            <a href="#referencia" data-prioridad="2">${escapar(c.nav_corto.referencia)}</a>
            <a href="#comparacion" data-prioridad="2">${escapar(c.nav_corto.comparacion)}</a>
            <a href="ejemplos/ventas.html">${escapar(c.nav_corto.ejemplos)}</a>
            <a href="editor/index.html">${escapar(c.nav_corto.editor)}</a>
        </nav>
        <div class="cabecera-derecha">
            <label class="selector-idioma">
                <span class="oculto">${escapar(t.idioma)}</span>
                <select data-selector-idioma>${opcionesIdioma}</select>
            </label>
            <div class="selector-tema" role="group" aria-label="${escapar(t.tema)}">
                <button type="button" data-tema="auto">${escapar(t.tema_auto)}</button>
                <button type="button" data-tema="light">${escapar(t.tema_claro)}</button>
                <button type="button" data-tema="dark">${escapar(t.tema_oscuro)}</button>
            </div>
            <a class="enlace-github" href="${NPM}" target="_blank" rel="noopener" aria-label="npm" title="npm">${ICONO_NPM}</a>
            <a class="enlace-github" href="${REPO}" target="_blank" rel="noopener" aria-label="${escapar(t.github)}" title="${escapar(t.github)}">${ICONO_GITHUB}</a>
            <button type="button" class="boton-menu" aria-expanded="false" aria-controls="indice">${escapar(t.indice)}</button>
        </div>
    </header>`;

    const i = c.introduccion;
    const heroe = `
    <section class="heroe" id="introduccion">
        <div class="heroe-texto">
            ${tituloAnimado(i.titulo)}
            <p class="bajada">${i.bajada}</p>
            <div class="acciones">
                <a class="boton boton-principal" href="#implementacion">${escapar(i.empezar)}</a>
                <a class="boton" href="#probar">${escapar(i.probar)}</a>
            </div>
            ${instalador(t)}
            ${senales(t)}
            ${funcionaCon(i.funciona_con)}
        </div>
        <div class="escena" data-escena>
            <div class="hoja-fondo" aria-hidden="true"></div>
            <div class="ventana" id="marco-principal">
                <div class="ventana-barra">
                    <span class="ventana-titulo">${escapar(i.demo)}</span>
                    ${segmentado("estilo", [["base", t.estilo_base], ["bootstrap", "Bootstrap"], ["marca", t.estilo_marca], ["heredar", t.estilo_heredar]], "base", t.estilo)}
                    ${segmentado("densidad", [["compacta", t.compacta], ["normal", t.normal], ["amplia", t.amplia]], "normal", t.densidad)}
                </div>
                <div class="ventana-cuerpo">${tablaEjemplo("principal", idiomaTabla)}</div>
            </div>
            <p class="pista" id="pie-principal">${escapar(i.cargando)}</p>
        </div>
        <dl class="cifras">
            <div><dt>${escapar(i.cifras[0])}</dt><dd id="cifra-tiempo">—</dd></div>
            <div><dt>${escapar(i.cifras[1])}</dt><dd>0</dd></div>
            <div><dt>${escapar(i.cifras[2])}</dt><dd>≈ 136 KB</dd></div>
            <div><dt>${escapar(i.cifras[3])}</dt><dd>6</dd></div>
        </dl>
    </section>`;

    const p = c.proposito;
    const proposito = `
            <section id="proposito">
                <h2>${escapar(p.titulo)}</h2>
                ${p.parrafos.map((x) => `<p class="bajada">${x}</p>`).join("\n                ")}
                <div class="puntos">
                    ${p.puntos.map(([titulo, texto]) => `<div><h3>${escapar(titulo)}</h3><p>${texto}</p></div>`).join("\n                    ")}
                </div>
            </section>`;

    // Cada funcionalidad: texto, y pestañas «Ejemplo | Código».
    const funcionalidad = (id, ejemplo, codigoHtml) => `
                <section id="${id}" class="funcionalidad">
                    <h3>${escapar(f[id].titulo)}</h3>
                    <p>${f[id].texto}</p>
                    ${pestanas(id, [[t.ejemplo, ejemplo], [t.codigo, codigoHtml]], f[id].titulo)}
                </section>`;
    const marco = (contenido) => `<div class="ejemplo">${contenido}</div>`;
    const salida = (nombre, texto) => `<pre class="salida" data-salida="${nombre}">${escapar(texto)}</pre>`;
    const pagos = c.demo.valores.pagos.slice(1, 3).map((v) => JSON.stringify(v)).join(", ");

    const funcionalidades = `
            <section id="funcionalidades">
                <h2>${escapar(c.funcionalidades.titulo)}</h2>
                <p class="bajada">${c.funcionalidades.bajada}</p>
                ${funcionalidad("agrupar", marco(tablaEjemplo("agrupar", idiomaTabla)), codigoEjemplo("agrupar"))}
                ${funcionalidad("fechas", marco(tablaEjemplo("fechas", idiomaTabla)) + marco(tablaEjemplo("hora", idiomaTabla)), codigoEjemplo("fechas") + codigo(`<tabla-dinamica${atributos(EJEMPLOS.hora)}></tabla-dinamica>`, "HTML"))}
                ${funcionalidad("tipos", marco(tablaEjemplo("tipos", idiomaTabla)), codigoEjemplo("tipos") + codigo(FRAMEWORKS.campos, "JavaScript"))}
                ${funcionalidad("medidas", marco(tablaEjemplo("medidas", idiomaTabla)), codigoEjemplo("medidas"))}
                ${funcionalidad("mostrar-como", marco(tablaEjemplo("mostrar", idiomaTabla)), codigoEjemplo("mostrar"))}
                ${funcionalidad("filtros", marco(tablaEjemplo("filtros", idiomaTabla)), codigoEjemplo("filtros", `\n  tabla.filtrar([\n    { campo: "pago", valores: [${pagos}] },\n    { campo: "fecha", desde: "2026-01-01" },\n  ]);`))}
                ${funcionalidad("estado", marco(`<div class="fila-acciones">
                        <button type="button" data-accion-estado="guardar">${escapar(t.guardar)}</button>
                        <button type="button" data-accion-estado="cambiar">${escapar(t.cambiar)}</button>
                        <button type="button" data-accion-estado="restaurar" disabled>${escapar(t.restaurar)}</button>
                        <button type="button" data-accion-estado="datos">${escapar(t.datos_nuevos)}</button>
                    </div>${tablaEjemplo("estado", idiomaTabla)}${salida("estado", t.salida_estado)}`), codigoEjemplo("estado", `\n  const guardado = JSON.stringify(tabla.estado);   // localStorage, URL, base de datos…\n  tabla.restaurar(JSON.parse(guardado));\n  await tabla.actualizar(datosNuevos);              // conserva la vista`))}
                ${funcionalidad("eventos", marco(tablaEjemplo("eventos", idiomaTabla) + salida("eventos", t.salida_eventos)), codigoEjemplo("eventos", `\n  tabla.addEventListener("celda", (e) => {\n    const { filtros, medida, valor, nuevaVentana } = e.detail;\n  });`))}
                ${funcionalidad("exportar", marco(`<div class="fila-acciones"><button type="button" class="boton-principal" data-descargar>${escapar(t.descargar)}</button></div>${tablaEjemplo("exportar", idiomaTabla)}`), codigoEjemplo("exportar", `\n  tabla.descargar();   // o motor.xlsx() → Uint8Array`))}
                ${funcionalidad("estilos", marco(`<div class="controles">
                        ${segmentado("tema", [["", t.tema_auto], ["claro", t.tema_claro], ["oscuro", t.tema_oscuro], ["heredar", t.estilo_heredar]], "", t.tema)}
                        ${segmentado("densidad", [["compacta", t.compacta], ["", t.normal], ["amplia", t.amplia]], "", t.densidad)}
                    </div>${tablaEjemplo("estilos", idiomaTabla)}`), codigoEjemplo("estilos", `\n  // tema="auto | claro | oscuro | heredar" · densidad="compacta | normal | amplia"\n  // Variables CSS: --tdin-acento, --tdin-radio, --tdin-fuente…`))}
                ${funcionalidad("idiomas", marco(`<div class="controles">${segmentado("idioma", [["es-PY", "Español"], ["gn", "Avañeʼẽ"], ["jopara", "Jopara"], ["en-US", "English"], ["pt-BR", "Português"], ["zh-CN", "中文"]], idiomaTabla, t.idioma)}</div>${tablaEjemplo("idiomas", idiomaTabla)}`), codigoEjemplo("idiomas", `\n  // <tabla-dinamica idioma="en-US">  ·  agregarIdioma("fr", { … })`))}
            </section>`;

    const m = c.implementacion;
    const enLinea = (nombre) => editoresEnLinea(nombre, t, version);
    const frameworks = pestanas("frameworks", [
        ["JavaScript", `<p>${m.puro}</p>${codigo(FRAMEWORKS.puro, "JavaScript")}${enLinea("JavaScript")}`],
        ["React", `<p>${m.react}</p>${codigo(FRAMEWORKS.react, "JSX")}<p>${m.react_tipos}</p>${codigo(FRAMEWORKS.reactTipos, "TypeScript")}${enLinea("React")}`],
        ["Next.js", `<p>${m.next}</p>${codigo(FRAMEWORKS.next, "JSX")}`],
        ["Vue", `<p>${m.vue}</p>${codigo(FRAMEWORKS.vueConfig, "JavaScript")}${codigo(FRAMEWORKS.vue, "Vue")}${enLinea("Vue")}`],
        ["Angular", `<p>${m.angular}</p>${codigo(FRAMEWORKS.angular, "TypeScript")}${enLinea("Angular")}`],
        ["Svelte", `<p>${m.svelte}</p>${codigo(MAS_FRAMEWORKS.svelte, "Svelte")}${enLinea("Svelte")}`],
        ["Astro", `<p>${m.astro}</p>${codigo(MAS_FRAMEWORKS.astro, "Astro")}`],
        ["React Router", `<p>${m.react_router}</p>${codigo(MAS_FRAMEWORKS.reactRouter, "TSX")}`],
        ["Nuxt", `<p>${m.nuxt}</p>${codigo(MAS_FRAMEWORKS.nuxtConfig, "TypeScript")}${codigo(MAS_FRAMEWORKS.nuxtPlugin, "JavaScript")}${codigo(MAS_FRAMEWORKS.nuxt, "Vue")}`],
        ["Preact", `<p>${m.preact}</p>${codigo(MAS_FRAMEWORKS.preact, "JSX")}`],
        ["Solid", `<p>${m.solid}</p>${codigo(FRAMEWORKS.solid, "JSX")}${enLinea("Solid")}`],
        ["jQuery", `<p>${m.jquery}</p>${codigo(MAS_FRAMEWORKS.jquery, "HTML")}`],
        ["Lit", `<p>${m.lit}</p>${codigo(MAS_FRAMEWORKS.lit, "JavaScript")}`],
        ["htmx", `<p>${m.htmx}</p>${codigo(MAS_FRAMEWORKS.htmx, "HTML")}`],
        ["Alpine.js", `<p>${m.alpine}</p>${codigo(MAS_FRAMEWORKS.alpine, "HTML")}`],
        ["Electron · Tauri", `<p>${m.escritorio}</p>${codigo(MAS_FRAMEWORKS.escritorio, "JavaScript")}`],
        ["Node", `<p>${m.node}</p>${codigo(FRAMEWORKS.node, "JavaScript")}`],
    ], "Frameworks");
    const implementacion = `
            <section id="implementacion">
                <h2>${escapar(m.titulo)}</h2>
                <p class="bajada">${m.bajada}</p>
                <h3 id="instalar">${escapar(m.instalar.titulo)}</h3>
                <p>${m.instalar.texto} <a href="${NPM}" target="_blank" rel="noopener">npmjs.com/package/tabla-dinamica</a></p>
                ${pestanas("gestores", GESTORES.map(([nombre, comando]) => [nombre, codigo(comando, "Terminal")]), t.gestor)}
                <p>${m.instalar.cdn}</p>
                ${codigo(`<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tabla-dinamica/dist/tabla_dinamica.css">\n<script type="module" src="https://cdn.jsdelivr.net/npm/tabla-dinamica/dist/tabla_dinamica.js"></script>`, "HTML")}
                ${seccionEnLinea(t, version)}
                <h3 id="frameworks">Frameworks</h3>
                ${frameworks}
                <p class="nota">${m.nota}</p>
            </section>`;

    const r = c.referencia;
    const referencia = `
            <section id="referencia">
                <h2>${escapar(r.titulo)}</h2>
                <h3>${escapar(r.atributos_titulo)}</h3>
                ${tabla(r.atributos, r.columnas)}
                <h3>${escapar(r.metodos_titulo)}</h3>
                ${tabla(r.metodos, r.columnas)}
                <h3>${escapar(r.eventos_titulo)}</h3>
                ${tabla(r.eventos, r.columnas)}
                <h3>${escapar(r.motor_titulo)}</h3>
                ${tabla(r.motor, r.columnas)}
                <h3>${escapar(r.variables_titulo)}</h3>
                <p>${r.variables}</p>
            </section>`;

    const q = c.probar;
    const probar = `
            <section id="probar">
                <h2>${escapar(q.titulo)}</h2>
                <p class="bajada">${q.bajada}</p>
                <div class="disposicion-probar">
                    <div class="entrada-datos">
                        <textarea id="entrada" spellcheck="false" aria-label="${escapar(q.titulo)}" placeholder="${escapar(q.placeholder)}"></textarea>
                        <div class="fila-acciones">
                            <button type="button" class="boton-principal" id="usar">${escapar(q.armar)}</button>
                            <input type="file" id="archivo" accept=".csv,.json,.txt,text/csv,application/json">
                            <label class="boton" for="archivo">${escapar(q.elegir)}</label>
                            <button type="button" id="ejemplo-datos">${escapar(q.ejemplo)}</button>
                        </div>
                        <p class="estado-datos" id="estado-datos" role="status"></p>
                    </div>
                    <div class="campos-detectados">
                        <h3>${escapar(q.campos_titulo)}</h3>
                        <div id="campos"><p class="estado-datos">${escapar(q.campos_vacio)}</p></div>
                    </div>
                </div>
                <div class="ejemplo"><tabla-dinamica id="tabla-propia" idioma="${idiomaTabla}" titulo="${escapar(q.titulo_tabla)}"></tabla-dinamica></div>
            </section>`;

    const entrada = (href, texto, nivel = 1) => `<li class="nivel-${nivel}"><a href="#${href}">${escapar(texto)}</a></li>`;
    const lateral = `
            <aside class="lateral" id="indice" aria-label="${escapar(t.en_esta_pagina)}">
                <p class="lateral-titulo">${escapar(t.en_esta_pagina)}</p>
                <ul>
                    ${entrada("introduccion", nav.introduccion)}
                    ${entrada("proposito", nav.proposito)}
                    ${resultados ? entrada("rendimiento", nav.rendimiento) : ""}
                    ${entrada("funcionalidades", nav.funcionalidades)}
                    ${Object.keys(f).map((id) => entrada(id, f[id].titulo, 2)).join("\n                    ")}
                    ${entrada("implementacion", nav.implementacion)}
                    ${entrada("instalar", m.instalar.titulo, 2)}
                    ${entrada("en-linea", t.en_linea_titulo, 2)}
                    ${entrada("frameworks", "Frameworks", 2)}
                    ${entrada("referencia", nav.referencia)}
                    ${entrada("comparacion", nav.comparacion)}
                    ${entrada("probar", nav.probar)}
                    ${entrada("creditos", nav.creditos)}
                </ul>
            </aside>`;

    const textosSitio = { ui: t, probar: q, demo: c.demo, locale: c.locale, introduccion: { listo: i.listo } };

    return `<!doctype html>
<html lang="${c.html_lang}">
<head>
    <meta charset="utf-8">
    <script>
        // Antes de pintar: con movimiento solo si el sistema no pide reducirlo.
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("con-movimiento");
    </script>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapar(c.titulo)}</title>
    <meta name="description" content="${escapar(c.descripcion)}">
    <link rel="canonical" href="${SITIO}${idioma.carpeta}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="tabla-dinamica">
    <meta property="og:title" content="${escapar(c.titulo)}">
    <meta property="og:description" content="${escapar(c.descripcion)}">
    <meta property="og:url" content="${SITIO}${idioma.carpeta}">
    <meta property="og:image" content="${SITIO}recursos/vista_social.png">
    <meta property="og:image:width" content="1280">
    <meta property="og:image:height" content="640">
    <meta property="og:locale" content="${LOCALES_OG[idioma.codigo] ?? "es_PY"}">
    <meta name="twitter:card" content="summary_large_image">
    <script type="application/ld+json">${datosEstructurados}</script>
    <link rel="icon" href="${raiz}recursos/logo.svg" type="image/svg+xml">
    ${enlacesIdioma}
    <link rel="stylesheet" href="${raiz}recursos/base.css">
    <link rel="stylesheet" href="${raiz}recursos/fondo.css">
    <link rel="stylesheet" href="${raiz}recursos/codigo.css">
    <link rel="stylesheet" href="${raiz}recursos/portada.css">
    <link rel="stylesheet" href="${raiz}recursos/cierre.css">
    <link rel="stylesheet" href="${raiz}recursos/rendimiento.css">
    <link rel="stylesheet" href="${raiz}recursos/secciones.css">
    <link rel="stylesheet" href="${raiz}recursos/movimiento.css">
    <link rel="stylesheet" href="${raiz}lib/tabla_dinamica.css">
</head>
<body>
    <a class="saltar" href="#contenido">${escapar(t.saltar)}</a>
    ${cabecera}
    <main id="contenido">
    ${heroe}
        <div class="documento">
            <div class="contenido">
            ${proposito}
            ${seccionRendimiento(c.rendimiento, resultados, c.locale)}
            ${funcionalidades}
            ${implementacion}
            ${referencia}
            ${comparacion(c.comparacion)}
            ${probar}
            </div>
            ${lateral}
        </div>
    </main>

    ${pie(c, IDIOMAS, raiz)}
    ${cafeFlotante(c.creditos, t)}

    <script type="application/json" id="textos-sitio">${JSON.stringify(textosSitio).replaceAll("<", "\\u003c")}</script>
    <script type="module" src="${raiz}recursos/sitio.js"></script>
    <script type="module" src="${raiz}recursos/movimiento.js"></script>
    <script type="module" src="${raiz}recursos/senales.js"></script>
    <script type="module" src="${raiz}recursos/rendimiento.js"></script>
    <script type="module" src="${raiz}recursos/ejemplos.js"></script>
    <script type="module" src="${raiz}recursos/probar.js"></script>
</body>
</html>
`;
}
