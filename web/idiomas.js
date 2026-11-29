/**
 * Textos de la tabla por idioma: los de la interfaz (botones, menús, avisos)
 * y los del núcleo (total, vacío, meses, días, formato de períodos y modos).
 * El idioma sale del atributo `idioma` (`es-PY` → `es`); por defecto, español.
 * Un proyecto puede sumar el suyo con `agregarIdioma`, o pisar textos sueltos
 * con la opción `textos` de `cargar`.
 */

import { EN } from "./idiomas/en.js";
import { ES } from "./idiomas/es.js";
import { GN } from "./idiomas/gn.js";
import { JOPARA } from "./idiomas/jopara.js";
import { PT } from "./idiomas/pt.js";
import { ZH } from "./idiomas/zh.js";

const IDIOMAS = new Map([["es", ES], ["gn", GN], ["jopara", JOPARA], ["en", EN], ["pt", PT], ["zh", ZH]]);

/** Idiomas disponibles: `["es", "gn", "jopara", "en", "pt", "zh", …]`. */
export function idiomasDisponibles() {
    return [...IDIOMAS.keys()];
}

/**
 * Suma un idioma (o reemplaza uno). Lo que falte se toma del español.
 * @param {string} codigo p. ej. `"fr"`
 * @param {object} textos con la misma forma que los de este archivo
 */
export function agregarIdioma(codigo, textos) {
    IDIOMAS.set(codigo.toLowerCase(), combinar(ES, textos));
}

function combinar(base, encima = {}) {
    const resultado = { ...base };
    for (const [clave, valor] of Object.entries(encima ?? {})) {
        resultado[clave] = valor && typeof valor === "object" && !Array.isArray(valor)
            ? { ...base[clave], ...valor }
            : valor;
    }
    return resultado;
}

/**
 * Textos para un idioma (`es-PY`, `en`, `zh-CN`…), con los `personalizados`
 * encima. Sin coincidencia, español.
 */
export function textosPara(idioma = "es", personalizados) {
    const codigo = String(idioma).toLowerCase();
    const base = IDIOMAS.get(codigo) ?? IDIOMAS.get(codigo.split("-")[0]) ?? ES;
    return personalizados ? combinar(base, personalizados) : base;
}

/** Rellena `{clave}` en un texto. */
export function rellenar(texto, valores) {
    return texto.replace(/\{(\w+)\}/g, (entero, clave) => (clave in valores ? String(valores[clave]) : entero));
}

/** Pares `clave=valor` para el comando `textos` del núcleo. */
export function paresNucleo(nucleo) {
    const limpiar = (texto) => String(texto).replace(/[\t|]/g, " ");
    return Object.entries(nucleo).map(([clave, valor]) =>
        `${clave}=${Array.isArray(valor) ? valor.map(limpiar).join("|") : limpiar(valor)}`);
}
