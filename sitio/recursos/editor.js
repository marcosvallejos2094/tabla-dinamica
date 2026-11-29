// Editor en el navegador: el código de la izquierda corre a la derecha, en un
// iframe aislado (sin «allow-same-origin»: no puede leer ni tocar el sitio).
// La librería se toma de este mismo sitio con un import map, así el código se
// escribe igual que en un proyecto: `import "tabla-dinamica"`.

import { CASOS, crearAzar } from "./casos_datos.js";

const SEMILLA = 2026;
const ESPERA_AL_ESCRIBIR_MS = 700;
/** En el editor los escenarios corren con menos registros: responde al tipear. */
const REGISTROS_EDITOR = 20000;

const TEXTOS = JSON.parse(document.getElementById("textos-sitio").textContent);
const { editor: k, casos, idiomaTabla, zona } = TEXTOS;

const raiz = document.querySelector("[data-editor]");
const area = raiz.querySelector("[data-codigo]");
const vista = raiz.querySelector("[data-vista]");
const error = raiz.querySelector("[data-error]");
const plantilla = raiz.querySelector("[data-plantilla]");

const LIBRERIA = new URL("../lib/tabla_dinamica.js", import.meta.url).href;
const LIGERA = new URL("../lib/tabla_dinamica_ligera.js", import.meta.url).href;
const ESTILOS = new URL("../lib/tabla_dinamica.css", import.meta.url).href;

// --- Plantillas ----------------------------------------------------------------------------

/**
 * Una función copiada de su archivo (sangría de 4) pasa a sangría de 2, como
 * el resto del ejemplo, y se corre a `sangria`.
 */
function acomodar(fuente, sangria) {
    const lineas = fuente.split("\n");
    const resto = lineas.slice(1).filter((l) => l.trim());
    const comun = Math.min(...resto.map((l) => l.match(/^ */)[0].length));
    return lineas
        .map((l, i) => (i === 0 ? l : l.slice(comun)))
        .map((l) => {
            if (!l.trim()) return "";
            const espacios = l.match(/^ */)[0].length;
            return sangria + " ".repeat(Math.floor(espacios / 2)) + l.trimStart();
        })
        .join("\n");
}

/** Objeto JavaScript legible (mismo criterio que la página del escenario). */
function literal(valor, sangria = "") {
    if (Array.isArray(valor)) {
        if (valor.every((v) => typeof v !== "object" || v === null || (Array.isArray(v) && v.every((x) => typeof x !== "object")))) {
            return `[${valor.map((v) => literal(v)).join(", ")}]`;
        }
        const dentro = `${sangria}  `;
        return `[\n${valor.map((v) => `${dentro}${literal(v, dentro)}`).join(",\n")},\n${sangria}]`;
    }
    if (valor && typeof valor === "object") {
        const entradas = Object.entries(valor);
        const clave = (c) => (/^[A-Za-z_$][\w$]*$/.test(c) ? c : JSON.stringify(c));
        const corta = entradas.map(([c, v]) => `${clave(c)}: ${literal(v)}`).join(", ");
        if (corta.length < 70 && entradas.every(([, v]) => typeof v !== "object" || v === null)) return `{ ${corta} }`;
        const dentro = `${sangria}  `;
        return `{\n${entradas.map(([c, v]) => `${dentro}${clave(c)}: ${literal(v, dentro)}`).join(",\n")},\n${sangria}}`;
    }
    return JSON.stringify(valor);
}

function atributosHtml(mapa) {
    return Object.entries(mapa).map(([c, v]) => ` ${c}="${String(v).replaceAll('"', "&quot;")}"`).join("");
}

const MINIMO = `<tabla-dinamica filas="zona" columnas="mes" medidas="venta" idioma="${idiomaTabla}"></tabla-dinamica>

<script type="module">
  import "tabla-dinamica";

  const datos = [
    { zona: "Norte", mes: "2026-01-15", venta: 120 },
    { zona: "Norte", mes: "2026-02-10", venta: 90 },
    { zona: "Sur", mes: "2026-01-20", venta: 200 },
    { zona: "Sur", mes: "2026-02-03", venta: 150 },
  ];
  const campos = {
    zona: {},
    mes: { tipo: "fecha" },
    venta: { tipo: "numero", decimales: 0 },
  };

  await document.querySelector("tabla-dinamica").cargar({ datos, campos });
</script>`;

/** Código completo de un escenario: el mismo generador que usa su página. */
function codigoCaso(id) {
    const caso = CASOS.find((c) => c.id === id);
    const { campos: etiquetas, valores } = casos[id];
    const atributos = { ...caso.atributos, idioma: idiomaTabla };
    const definicion = caso.campos(etiquetas, valores);
    if (Object.values(definicion).some((d) => d.tipo === "fechahora")) atributos["zona-horaria"] = zona;
    // El método `generar(…) { … }` se escribe como función suelta.
    const generar = `function ${caso.generar.toString()}`;
    return `<tabla-dinamica${atributosHtml(atributos)} abreviar></tabla-dinamica>

<script type="module">
  import "tabla-dinamica";

  const campos = ${literal(definicion, "  ")};

  // Datos simulados, siempre los mismos. En tu proyecto vienen de tu API.
  const valores = ${literal(valores, "  ")};
${acomodar(crearAzar.toString(), "  ")}
${acomodar(generar, "  ")}
  const datos = generar(${REGISTROS_EDITOR}, valores, crearAzar(${SEMILLA}));

  await document.querySelector("tabla-dinamica").cargar({ datos, campos });
</script>`;
}

const codigoDe = (id) => (id === "minimo" ? MINIMO : codigoCaso(id));

// --- Ejecutar -------------------------------------------------------------------------------

/** Tema del sitio para la vista: claro u oscuro marcado, o el del sistema en «auto». */
function temaActual() {
    return document.documentElement.getAttribute("data-theme") ?? "";
}

function documentoDeVista(codigo) {
    const importaciones = JSON.stringify({ imports: { "tabla-dinamica": LIBRERIA, "tabla-dinamica/ligera": LIGERA } });
    const tema = temaActual();
    // Los errores del código se avisan al editor; el iframe no tiene otro canal.
    const avisos = `<script>
addEventListener("error", (e) => parent.postMessage({ tipo: "error", texto: String(e.message) }, "*"));
addEventListener("unhandledrejection", (e) => parent.postMessage({ tipo: "error", texto: String(e.reason?.message ?? e.reason) }, "*"));
<\/script>`;
    return `<!doctype html>
<html${tema ? ` data-theme="${tema}"` : ""}>
<head>
<meta charset="utf-8">
<meta name="color-scheme" content="${tema === "dark" ? "dark" : tema === "light" ? "light" : "light dark"}">
<script type="importmap">${importaciones}<\/script>
${avisos}
<link rel="stylesheet" href="${ESTILOS}">
<style>body { margin: 16px; font: 14px/1.5 system-ui, sans-serif; background: Canvas; color: CanvasText; }</style>
</head>
<body>
${codigo}
</body>
</html>`;
}

function ejecutar() {
    error.hidden = true;
    error.textContent = "";
    vista.srcdoc = documentoDeVista(area.value);
}

window.addEventListener("message", (evento) => {
    if (evento.source !== vista.contentWindow || evento.data?.tipo !== "error") return;
    error.textContent = evento.data.texto;
    error.hidden = false;
});

// --- Compartir: el código viaja comprimido en el enlace (#c=…), sin servidor. ---

async function comprimir(texto) {
    const flujo = new Blob([texto]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    const bytes = new Uint8Array(await new Response(flujo).arrayBuffer());
    let binario = "";
    for (const b of bytes) binario += String.fromCharCode(b);
    return btoa(binario).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

async function descomprimir(texto) {
    const binario = atob(texto.replaceAll("-", "+").replaceAll("_", "/"));
    const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0));
    const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(flujo).text();
}

raiz.querySelector("[data-compartir]").addEventListener("click", async (evento) => {
    const boton = evento.currentTarget;
    const enlace = new URL(location.href);
    enlace.search = "";
    enlace.hash = `c=${await comprimir(area.value)}`;
    history.replaceState(null, "", enlace);
    try {
        await navigator.clipboard.writeText(enlace.href);
        const original = boton.textContent;
        boton.textContent = k.copiado;
        setTimeout(() => { boton.textContent = original; }, 1600);
    } catch {
        // Sin permiso para copiar, el enlace igual quedó en la barra de direcciones.
    }
});

// --- Edición -------------------------------------------------------------------------------

let espera = 0;
area.addEventListener("input", () => {
    clearTimeout(espera);
    espera = setTimeout(ejecutar, ESPERA_AL_ESCRIBIR_MS);
});

area.addEventListener("keydown", (evento) => {
    if (evento.key === "Enter" && (evento.ctrlKey || evento.metaKey)) {
        evento.preventDefault();
        clearTimeout(espera);
        ejecutar();
        return;
    }
    // Tab escribe dos espacios en lugar de salir del área (Esc y luego Tab, para salir).
    if (evento.key === "Tab" && !evento.shiftKey && !evento.altKey && !evento.ctrlKey) {
        evento.preventDefault();
        area.setRangeText("  ", area.selectionStart, area.selectionEnd, "end");
        area.dispatchEvent(new Event("input"));
    }
});

function cargarPlantilla(id) {
    area.value = codigoDe(id);
    ejecutar();
}

plantilla.addEventListener("change", () => {
    history.replaceState(null, "", `?caso=${plantilla.value}`);
    cargarPlantilla(plantilla.value);
});
raiz.querySelector("[data-restaurar]").addEventListener("click", () => cargarPlantilla(plantilla.value));
raiz.querySelector("[data-ejecutar]").addEventListener("click", () => {
    clearTimeout(espera);
    ejecutar();
});

// Cambiar el tema del sitio vuelve a dibujar la vista con el tema nuevo.
new MutationObserver(ejecutar).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

// --- Al abrir: enlace compartido, escenario pedido o el ejemplo mínimo. ---

const compartido = location.hash.startsWith("#c=") ? location.hash.slice(3) : null;
const pedido = new URLSearchParams(location.search).get("caso");
if (pedido && (pedido === "minimo" || casos[pedido])) plantilla.value = pedido;
if (compartido) {
    try {
        area.value = await descomprimir(compartido);
        ejecutar();
    } catch {
        cargarPlantilla(plantilla.value);
    }
} else {
    cargarPlantilla(plantilla.value);
}
