// Botones para abrir los ejemplos en editores en línea. StackBlitz abre los
// proyectos de ejemplos/editores/ tal cual están en GitHub e instala la librería
// desde npm; CodePen recibe el ejemplo de JavaScript y la carga desde el CDN.
// CodeSandbox queda apagado: su máquina virtual respondía «502 invalid HTTP
// version parsed» y no se pudo verificar (los proyectos ya traen .codesandbox/).

import { REPO } from "./iconos.mjs";
import { escapar } from "./partes.mjs";

const RUTA = "ejemplos/editores";
const REPO_CORTO = REPO.replace("https://github.com/", "");

/** Carpeta de cada proyecto y el archivo que se abre primero en el editor. */
export const PROYECTOS = {
    JavaScript: { carpeta: "javascript", archivo: "src/main.js" },
    React: { carpeta: "react", archivo: "src/App.jsx" },
    Vue: { carpeta: "vue", archivo: "src/App.vue" },
    Angular: { carpeta: "angular", archivo: "src/ventas.component.ts" },
    Svelte: { carpeta: "svelte", archivo: "src/App.svelte" },
    Solid: { carpeta: "solid", archivo: "src/App.jsx" },
};

export const urlStackBlitz = ({ carpeta, archivo }) =>
    `https://stackblitz.com/github/${REPO_CORTO}/tree/main/${RUTA}/${carpeta}?file=${archivo}`;

export const urlCodeSandbox = ({ carpeta, archivo }) =>
    `https://codesandbox.io/s/github/${REPO_CORTO}/tree/main/${RUTA}/${carpeta}?file=/${archivo}`;

/** El ejemplo de JavaScript armado para CodePen: todo en el navegador, desde jsDelivr. */
function datosCodePen(version) {
    // Sin versión (en desarrollo) se usa la última publicada.
    const cdn = `https://cdn.jsdelivr.net/npm/tabla-dinamica${version ? `@${version}` : ""}/dist`;
    return {
        title: "tabla-dinamica",
        html: `<tabla-dinamica filas="sucursal" columnas="fecha:anio" medidas="total,total:var_columna" abreviar></tabla-dinamica>\n<p id="salida">Tocá una celda.</p>`,
        css_external: `${cdn}/tabla_dinamica.css`,
        js: `import "${cdn}/tabla_dinamica.js";

// Ventas al azar; en tu proyecto, «datos» es la lista que trae tu API.
const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];
const desde = Date.UTC(2025, 0, 1);
const dias = Math.floor((Date.now() - desde) / 86400000);
const datos = Array.from({ length: 5000 }, () => ({
  sucursal: elegir(["Centro", "Norte", "Sur", "Este"]),
  categoria: elegir(["Bebidas", "Comidas", "Postres"]),
  fecha: new Date(desde + Math.floor(Math.random() * dias) * 86400000).toISOString().slice(0, 10),
  total: (1 + Math.floor(Math.random() * 4)) * (15000 + Math.floor(Math.random() * 40) * 1000),
}));

const campos = {
  sucursal: { etiqueta: "Sucursal" },
  categoria: { etiqueta: "Categoría" },
  fecha: { tipo: "fecha", etiqueta: "Fecha" },
  total: { tipo: "numero", etiqueta: "Total", decimales: 0, formato: "moneda", moneda: "PYG" },
};

const tabla = document.querySelector("tabla-dinamica");
await tabla.cargar({ datos, campos });
tabla.addEventListener("celda", (e) => {
  document.querySelector("#salida").textContent = JSON.stringify(e.detail.filtros);
});`,
    };
}

/**
 * Fila de botones debajo del ejemplo de un framework.
 * @param {string} framework nombre de la pestaña (clave de PROYECTOS)
 * @param {object} t textos de la interfaz del idioma
 * @param {string} version versión publicada del paquete, para CodePen
 * @returns {string} HTML, o vacío si el framework no tiene proyecto
 */
export function editoresEnLinea(framework, t, version) {
    const proyecto = PROYECTOS[framework];
    if (!proyecto) return "";
    const enlace = (url, nombre) => `<a class="editor-en-linea" href="${escapar(url)}" target="_blank" rel="noopener">${nombre}</a>`;
    // CodePen solo acepta el ejemplo por POST: un formulario sin JavaScript.
    const codepen = framework === "JavaScript"
        ? `<form action="https://codepen.io/pen/define" method="post" target="_blank"><input type="hidden" name="data" value="${escapar(JSON.stringify(datosCodePen(version)))}"><button type="submit" class="editor-en-linea">CodePen</button></form>`
        : "";
    return `<div class="editores-en-linea"><span>${escapar(t.editores_en_linea)}</span>${enlace(urlStackBlitz(proyecto), "StackBlitz")}${codepen}</div>`;
}

/**
 * Sección «Probala en línea»: una tarjeta por framework con sus editores.
 * @param {object} t textos de la interfaz del idioma
 * @param {string} version versión publicada del paquete, para CodePen
 * @returns {string} HTML de la sección
 */
export function seccionEnLinea(t, version) {
    const tarjetas = Object.keys(PROYECTOS).map((nombre) => {
        const botones = editoresEnLinea(nombre, t, version)
            .replace(/<span>[^<]*<\/span>/, "")
            .replace('class="editores-en-linea"', 'class="editores-en-linea editores-tarjeta"');
        return `<li class="tarjeta-en-linea"><strong>${escapar(nombre)}</strong>${botones}</li>`;
    }).join("");
    return `<h3 id="en-linea">${escapar(t.en_linea_titulo)}</h3>
                <p>${t.en_linea_texto}</p>
                <ul class="lista-en-linea">${tarjetas}</ul>`;
}
