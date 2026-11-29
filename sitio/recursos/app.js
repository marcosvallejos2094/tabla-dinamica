// Aplicación de ejemplo de un escenario: genera sus datos (siempre los mismos),
// carga la tabla, calcula los indicadores y, al tocar una celda, muestra los
// registros que la forman, como lo haría el sistema de quien usa la librería.

import "../lib/tabla_dinamica.js";
import { CASOS, crearAzar } from "./casos_datos.js";

const SEMILLA = 2026;
/** Los datos con hora se simulan en hora de Asunción (UTC−3, sin horario de verano). */
const DESFASE_MS = -3 * 3600000;
const FILAS_DETALLE = 8;

const TEXTOS = JSON.parse(document.getElementById("textos-sitio").textContent);
const { caso: textos, app: a } = TEXTOS;
// Guaraní y jopara no tienen formato propio en Intl: se usa el de Paraguay.
const locale = ["gn", "jopara"].includes(document.documentElement.lang) ? "es-PY" : TEXTOS.locale;

const caso = CASOS.find((c) => c.id === textos.id);
const campos = caso.campos(textos.campos, textos.valores);
const datos = caso.generar(caso.registros, textos.valores, crearAzar(SEMILLA));
const tabla = document.querySelector(`tabla-dinamica[data-caso="${caso.id}"]`);

// --- Formatos -------------------------------------------------------------------------------

const moneda = textos.valores.moneda ?? "PYG";
const FORMATOS = {
    moneda: new Intl.NumberFormat(locale, { style: "currency", currency: moneda, notation: "compact", maximumFractionDigits: 1 }),
    numero: new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }),
    decimal: new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    porcentaje: new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }),
};
const fechaCorta = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
const fechaHora = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });
const formatoMedida = new Map();

/** Texto de un valor del registro según la definición de su campo. */
function mostrar(nombre, valor) {
    const definicion = campos[nombre];
    if (valor === null || valor === undefined || valor === "") return "—";
    switch (definicion.tipo) {
        case "numero": {
            if (!formatoMedida.has(nombre)) {
                const opciones = definicion.formato === "moneda"
                    ? { style: "currency", currency: definicion.moneda ?? moneda, maximumFractionDigits: definicion.decimales ?? 0 }
                    : { maximumFractionDigits: definicion.decimales ?? 2 };
                formatoMedida.set(nombre, new Intl.NumberFormat(locale, opciones));
            }
            return formatoMedida.get(nombre).format(valor);
        }
        case "fecha":
            return fechaCorta.format(new Date(`${valor}T00:00:00Z`));
        case "fechahora":
            return fechaHora.format(new Date(Date.parse(valor) + DESFASE_MS));
        case "booleano":
            return valor ? a.si : a.no;
        case "relacion":
            return Array.isArray(valor) ? String(valor[1]) : String(valor);
        case "etiquetas":
            return valor.length ? valor.map((v) => (Array.isArray(v) ? v[1] : v)).join(", ") : "—";
        case "seleccion":
            return definicion.opciones.find(([clave]) => clave === valor)?.[1] ?? String(valor);
        default:
            return valor === false ? "—" : String(valor);
    }
}

// --- Indicadores ---------------------------------------------------------------------------

for (const [i, [tipo, valor]] of caso.indicadores(datos, textos.valores).entries()) {
    const destino = document.querySelector(`[data-indicador="${i}"]`);
    if (destino) destino.textContent = tipo === "texto" ? valor : FORMATOS[tipo].format(valor);
}

// --- La tabla ------------------------------------------------------------------------------

await tabla.cargar({ datos, campos });

// --- Detalle de la celda: los registros que cumplen sus filtros ---------------------------

/** Hora local simulada como texto ISO sin zona («AAAA-MM-DDTHH:MM»), igual que los filtros. */
function local(iso) {
    return new Date(Date.parse(iso) + DESFASE_MS).toISOString().slice(0, 16);
}

/** Número de la parte de una fecha (mes 1-12, día de la semana 1 = lunes, hora…). */
function parte(fecha, granularidad) {
    const dia = (fecha.getUTCDay() + 6) % 7;
    switch (granularidad) {
        case "numero_mes": return fecha.getUTCMonth() + 1;
        case "numero_trimestre": return Math.floor(fecha.getUTCMonth() / 3) + 1;
        case "dia_mes": return fecha.getUTCDate();
        case "dia_semana": return dia + 1;
        case "hora": return fecha.getUTCHours();
        case "numero_semana": {
            const jueves = new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate() + 3 - dia));
            const enero = new Date(Date.UTC(jueves.getUTCFullYear(), 0, 4));
            return 1 + Math.round(((jueves - enero) / 86400000 - 3 + ((enero.getUTCDay() + 6) % 7)) / 7);
        }
        default: return null;
    }
}

/** ¿El registro cumple el filtro que define la celda? (los tipos de `Filtro` de la librería). */
function cumple(registro, filtro) {
    const definicion = campos[filtro.campo];
    const tipo = definicion.tipo ?? "texto";
    const valor = registro[filtro.campo];
    const vacio = valor === null || valor === undefined || valor === "" || (valor === false && tipo !== "booleano");
    if ("desde" in filtro) {
        if (vacio) return filtro.desde === null;
        if (tipo === "fecha") return (!filtro.desde || valor >= filtro.desde) && (!filtro.hasta || valor <= filtro.hasta);
        const hora = local(valor);
        return (!filtro.desde || hora >= filtro.desde) && (!filtro.antes || hora < filtro.antes);
    }
    if ("granularidad" in filtro) {
        if (vacio) return filtro.valor === null;
        const fecha = tipo === "fecha" ? new Date(`${valor}T00:00:00Z`) : new Date(Date.parse(valor) + DESFASE_MS);
        return parte(fecha, filtro.granularidad) === filtro.valor;
    }
    if (tipo === "etiquetas") {
        const ids = (valor ?? []).map((v) => (Array.isArray(v) ? v[0] : v));
        return filtro.valor === null ? ids.length === 0 : ids.some((id) => String(id) === String(filtro.valor));
    }
    if (tipo === "booleano") return filtro.valor === null ? vacio : Boolean(valor) === filtro.valor;
    if (filtro.valor === null) return vacio;
    const original = Array.isArray(valor) ? valor[0] : valor;
    return String(original) === String(filtro.valor);
}

function celda(etiqueta, texto, numero = false) {
    const td = document.createElement(etiqueta);
    td.textContent = texto;
    if (numero) td.className = "numero";
    return td;
}

const detalle = document.querySelector("[data-detalle]");

tabla.addEventListener("celda", (evento) => {
    const { filtros } = evento.detail;
    const encontrados = datos.filter((registro) => filtros.every((f) => cumple(registro, f)));
    const fragmento = document.createDocumentFragment();

    // Qué celda es: cada filtro como «Campo: valor».
    const condiciones = document.createElement("ul");
    condiciones.className = "app-condiciones";
    for (const filtro of filtros) {
        const li = document.createElement("li");
        li.append(celda("span", `${campos[filtro.campo]?.etiqueta ?? filtro.campo}: `), celda("b", filtro.etiqueta));
        condiciones.append(li);
    }
    const cantidad = document.createElement("p");
    cantidad.className = "app-cantidad";
    cantidad.textContent = a.detalle_registros.replace("{n}", FORMATOS.numero.format(encontrados.length));
    fragmento.append(condiciones, cantidad);

    // Los primeros registros, con las columnas que importan en este rubro.
    const tablaDetalle = document.createElement("table");
    const encabezado = document.createElement("tr");
    for (const nombre of caso.detalle) encabezado.append(celda("th", campos[nombre].etiqueta, campos[nombre].tipo === "numero"));
    tablaDetalle.createTHead().append(encabezado);
    const cuerpo = tablaDetalle.createTBody();
    for (const registro of encontrados.slice(0, FILAS_DETALLE)) {
        const fila = document.createElement("tr");
        for (const nombre of caso.detalle) fila.append(celda("td", mostrar(nombre, registro[nombre]), campos[nombre].tipo === "numero"));
        cuerpo.append(fila);
    }
    const marco = document.createElement("div");
    marco.className = "app-detalle-tabla";
    marco.append(tablaDetalle);
    fragmento.append(marco);
    if (encontrados.length > FILAS_DETALLE) {
        const mas = document.createElement("p");
        mas.className = "app-mas";
        mas.textContent = a.detalle_mas.replace("{n}", FORMATOS.numero.format(encontrados.length - FILAS_DETALLE));
        fragmento.append(mas);
    }
    detalle.replaceChildren(fragmento);
});

// --- Tema: el mismo que elige el sitio (y que guarda para todas sus páginas) ---------------

const CLAVE_TEMA = "tdin-docs-tema";
document.querySelector("[data-cambiar-tema]").addEventListener("click", () => {
    const raiz = document.documentElement;
    const oscuroAhora = raiz.dataset.theme
        ? raiz.dataset.theme === "dark"
        : matchMedia("(prefers-color-scheme: dark)").matches;
    const nuevo = oscuroAhora ? "light" : "dark";
    raiz.dataset.theme = nuevo;
    localStorage.setItem(CLAVE_TEMA, nuevo);
});

// --- Menú lateral en pantallas chicas ------------------------------------------------------

const lateral = document.getElementById("app-lateral");
const abrirMenu = document.querySelector(".app-abrir-menu");
abrirMenu.addEventListener("click", () => {
    const abierto = lateral.classList.toggle("abierto");
    abrirMenu.setAttribute("aria-expanded", String(abierto));
});
// El menú de ejemplo no navega: solo muestra cómo se vería la aplicación.
for (const enlace of document.querySelectorAll(".app-menu a")) {
    enlace.addEventListener("click", (evento) => evento.preventDefault());
}

// --- «Qué se gana» y «Código» --------------------------------------------------------------

const explicacion = document.querySelector("dialog.explicacion");
for (const boton of document.querySelectorAll("[data-explicar]")) {
    boton.addEventListener("click", () => {
        explicacion.showModal();
        // «Qué se gana» empieza arriba; «Código» baja hasta su sección.
        if (boton.dataset.explicar === "ganas") explicacion.scrollTop = 0;
        else document.getElementById(`explicar-${boton.dataset.explicar}`)?.scrollIntoView({ block: "start" });
    });
}
explicacion.querySelector("[data-cerrar]").addEventListener("click", () => explicacion.close());
// Tocar fuera del panel lo cierra.
explicacion.addEventListener("click", (evento) => {
    if (evento.target === explicacion) explicacion.close();
});
