// «Probá con tus datos»: lee JSON o CSV, adivina el tipo de cada campo y arma
// la tabla. Todo pasa en el navegador: los datos no se envían a ningún lado.

import "../lib/tabla_dinamica.js";

const TEXTOS = JSON.parse(document.getElementById("textos-sitio").textContent).probar;
const rellenarTexto = (texto, valores) => texto.replace(/\{(\w+)\}/g, (entero, clave) => (clave in valores ? valores[clave] : entero));

const TIPOS = ["texto", "relacion", "booleano", "etiquetas", "fecha", "fechahora", "numero"];
const MUESTRA = 1000;

const PATRON_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const PATRON_FECHAHORA = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/;
const PATRON_NUMERO = /^-?\d+(\.\d+)?$/;
// 1.234.567,89 (formato de Paraguay y gran parte de Latinoamérica).
const PATRON_NUMERO_COMA = /^-?\d{1,3}(\.\d{3})*(,\d+)?$|^-?\d+,\d+$/;
const BOOLEANOS = new Map([["true", true], ["false", false], ["si", true], ["sí", true], ["no", false]]);

/** CSV con comillas; el separador (coma, punto y coma o tabulador) se detecta solo. */
export function leerCsv(texto) {
    const primera = texto.split(/\r?\n/, 1)[0];
    const separador = [",", ";", "\t"].sort((a, b) => primera.split(b).length - primera.split(a).length)[0];
    const filas = [];
    let fila = [];
    let campo = "";
    let entreComillas = false;
    for (let i = 0; i < texto.length; i++) {
        const c = texto[i];
        if (entreComillas) {
            if (c === '"' && texto[i + 1] === '"') {
                campo += '"';
                i++;
            } else if (c === '"') {
                entreComillas = false;
            } else {
                campo += c;
            }
        } else if (c === '"') {
            entreComillas = true;
        } else if (c === separador) {
            fila.push(campo);
            campo = "";
        } else if (c === "\n" || c === "\r") {
            if (c === "\r" && texto[i + 1] === "\n") i++;
            fila.push(campo);
            filas.push(fila);
            fila = [];
            campo = "";
        } else {
            campo += c;
        }
    }
    if (campo !== "" || fila.length > 0) {
        fila.push(campo);
        filas.push(fila);
    }
    const [encabezados, ...resto] = filas.filter((f) => f.some((v) => v.trim() !== ""));
    if (!encabezados) throw new Error(TEXTOS.csv_vacio);
    const nombres = encabezados.map((n, i) => n.trim() || `columna_${i + 1}`);
    return resto.map((valores) => Object.fromEntries(nombres.map((n, i) => [n, (valores[i] ?? "").trim()])));
}

const PATRON_MILES_PUNTO = /^-?\d{1,3}(\.\d{3})+$/;

/**
 * `puntoEsMiles`: en esa columna el punto separa miles (70.000 = setenta mil),
 * como se escribe en Paraguay; si no, el punto es decimal.
 */
function aNumero(valor, puntoEsMiles = false) {
    if (typeof valor === "number") return valor;
    const texto = String(valor).trim();
    if (puntoEsMiles && PATRON_NUMERO_COMA.test(texto)) return Number(texto.replaceAll(".", "").replace(",", "."));
    if (PATRON_NUMERO.test(texto)) return Number(texto);
    if (PATRON_NUMERO_COMA.test(texto)) return Number(texto.replaceAll(".", "").replace(",", "."));
    return NaN;
}

/** Decide por columna: hay coma decimal, o todo número con punto tiene grupos de tres dígitos. */
function puntoEsMilesEn(valores) {
    const textos = valores.filter((v) => typeof v === "string").map((v) => v.trim());
    if (textos.some((t) => /,\d+$/.test(t))) return true;
    const conPunto = textos.filter((t) => t.includes("."));
    return conPunto.length > 0 && conPunto.every((t) => PATRON_MILES_PUNTO.test(t));
}

function tipoDeValor(valor) {
    if (Array.isArray(valor)) {
        return valor.length === 2 && typeof valor[0] === "number" && typeof valor[1] === "string" ? "relacion" : "etiquetas";
    }
    if (valor && typeof valor === "object") return "relacion";
    if (typeof valor === "boolean") return "booleano";
    if (typeof valor === "number") return "numero";
    const texto = String(valor).trim();
    if (PATRON_FECHA.test(texto)) return "fecha";
    if (PATRON_FECHAHORA.test(texto)) return "fechahora";
    if (BOOLEANOS.has(texto.toLowerCase())) return "booleano";
    if (!Number.isNaN(aNumero(texto))) return "numero";
    return "texto";
}

/** Adivina el tipo de cada campo con una muestra de los datos. */
export function detectarCampos(datos) {
    const nombres = [...new Set(datos.slice(0, MUESTRA).flatMap((r) => Object.keys(r)))];
    const campos = {};
    for (const nombre of nombres) {
        const tipos = new Set();
        for (const registro of datos.slice(0, MUESTRA)) {
            const valor = registro[nombre];
            if (valor === null || valor === undefined || valor === "" || valor === false) continue;
            tipos.add(tipoDeValor(valor));
        }
        let tipo = tipos.size === 1 ? [...tipos][0] : "texto";
        if (tipos.size === 2 && tipos.has("fecha") && tipos.has("fechahora")) tipo = "fechahora";
        campos[nombre] = { tipo, etiqueta: nombre };
        if (tipo === "numero") {
            const muestra = datos.slice(0, MUESTRA).map((r) => r[nombre]);
            campos[nombre].puntoEsMiles = puntoEsMilesEn(muestra);
            campos[nombre].decimales = muestra.some((v) => !Number.isInteger(aNumero(v ?? 0, campos[nombre].puntoEsMiles))) ? 2 : 0;
        }
    }
    return campos;
}

/** Deja los datos como los espera la tabla: números y booleanos de verdad. */
export function normalizar(datos, campos) {
    return datos.map((registro) => {
        const copia = { ...registro };
        for (const [nombre, { tipo }] of Object.entries(campos)) {
            const valor = copia[nombre];
            if (valor === undefined || valor === null || valor === "") continue;
            if (tipo === "numero") copia[nombre] = aNumero(valor, campos[nombre].puntoEsMiles);
            else if (tipo === "booleano" && typeof valor === "string") copia[nombre] = BOOLEANOS.get(valor.trim().toLowerCase()) ?? null;
        }
        return copia;
    });
}

/** Una primera vista razonable: un texto en filas, una fecha por año en columnas, un número medido. */
export function vistaInicial(datos, campos) {
    const entradas = Object.entries(campos);
    const distintos = (nombre) => new Set(datos.slice(0, MUESTRA).map((r) => r[nombre])).size;
    const filas = entradas.find(([n, c]) => ["texto", "relacion", "booleano"].includes(c.tipo) && distintos(n) <= 60)?.[0];
    const fecha = entradas.find(([, c]) => c.tipo === "fecha" || c.tipo === "fechahora")?.[0];
    // Mejor medir un importe que una cantidad, si hay alguno con nombre de importe.
    const numericos = entradas.filter(([, c]) => c.tipo === "numero").map(([n]) => n);
    const medida = numericos.find((n) => /total|monto|importe|venta|precio/i.test(n)) ?? numericos[0];
    return {
        filas: filas ? [filas] : [],
        columnas: fecha ? [`${fecha}:anio`] : [],
        medidas: medida ? [medida] : ["__recuento"],
    };
}

// --- Página --------------------------------------------------------------------

const entrada = document.getElementById("entrada");
const archivo = document.getElementById("archivo");
const estado = document.getElementById("estado-datos");
const listaCampos = document.getElementById("campos");
const tabla = document.getElementById("tabla-propia");
let crudos = null;
let campos = null;

const EJEMPLO_CSV = TEXTOS.csv_ejemplo;

function avisar(texto, esError = false) {
    estado.textContent = texto;
    estado.classList.toggle("error", esError);
}

function pintarCampos() {
    listaCampos.innerHTML = "";
    for (const [nombre, definicion] of Object.entries(campos)) {
        const fila = document.createElement("label");
        fila.className = "campo-detectado";
        const texto = document.createElement("span");
        texto.textContent = nombre;
        const selector = document.createElement("select");
        selector.setAttribute("aria-label", rellenarTexto(TEXTOS.tipo_de, { campo: nombre }));
        for (const tipo of TIPOS) selector.add(new Option(tipo, tipo, false, tipo === definicion.tipo));
        selector.addEventListener("change", () => {
            const nuevo = { tipo: selector.value, etiqueta: nombre };
            if (nuevo.tipo === "numero") {
                const muestra = crudos.slice(0, MUESTRA).map((r) => r[nombre]);
                nuevo.puntoEsMiles = puntoEsMilesEn(muestra);
            }
            campos[nombre] = nuevo;
            dibujar();
        });
        fila.append(texto, selector);
        listaCampos.append(fila);
    }
}

async function dibujar() {
    try {
        const datos = normalizar(crudos, campos);
        await tabla.cargar({ datos, campos, ...vistaInicial(datos, campos) });
        avisar(rellenarTexto(TEXTOS.listo, { n: datos.length.toLocaleString(tabla.getAttribute("idioma") ?? "es-PY"), c: Object.keys(campos).length }));
    } catch (error) {
        avisar(error.message, true);
    }
}

function usar(texto) {
    try {
        const limpio = texto.trim();
        if (!limpio) throw new Error(TEXTOS.vacio);
        if (limpio.startsWith("[") || limpio.startsWith("{")) {
            const leido = JSON.parse(limpio);
            crudos = Array.isArray(leido) ? leido : leido.datos;
            if (!Array.isArray(crudos)) throw new Error(TEXTOS.json_lista);
            campos = leido.campos ?? detectarCampos(crudos);
        } else {
            crudos = leerCsv(limpio);
            campos = detectarCampos(crudos);
        }
        if (crudos.length === 0) throw new Error(TEXTOS.sin_registros);
        pintarCampos();
        dibujar();
    } catch (error) {
        avisar(error instanceof SyntaxError ? rellenarTexto(TEXTOS.json_invalido, { error: error.message }) : error.message, true);
    }
}

document.getElementById("usar").addEventListener("click", () => usar(entrada.value));
document.getElementById("ejemplo-datos").addEventListener("click", () => {
    entrada.value = EJEMPLO_CSV;
    usar(EJEMPLO_CSV);
});
archivo.addEventListener("change", async () => {
    const elegido = archivo.files?.[0];
    if (!elegido) return;
    const texto = await elegido.text();
    entrada.value = texto.length > 20000 ? `${texto.slice(0, 20000)}\n…` : texto;
    usar(texto);
});
