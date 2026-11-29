/** Formato de los valores de cada medida: número, moneda, porcentaje u horas. */

import { tipoDe } from "../motor/constantes.js";

/**
 * Intl.NumberFormat por idioma y opciones, creado una sola vez: construirlo
 * cuesta milisegundos y una página puede tener varias tablas y medidas.
 */
const formatosNumericos = new Map();
function numeros(idioma, opciones) {
    const clave = `${idioma}|${JSON.stringify(opciones)}`;
    let formato = formatosNumericos.get(clave);
    if (!formato) {
        formato = new Intl.NumberFormat(idioma, opciones);
        formatosNumericos.set(clave, formato);
    }
    return formato;
}

/**
 * Deja listo el formato de números más usado de un idioma. Lo llama la
 * librería en segundo plano (ver tabla_dinamica.js) para que la primera tabla
 * no pague la carga de los datos del idioma.
 */
export function precalentarNumeros(idioma) {
    numeros(idioma, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

/** 1,5 → «01:30»: horas con decimales como hh:mm. */
export function formatearHoras(valor) {
    const signo = valor < 0 ? "-" : "";
    let horas = Math.floor(Math.abs(valor));
    let minutos = Math.round((Math.abs(valor) - horas) * 60);
    if (minutos === 60) {
        horas += 1;
        minutos = 0;
    }
    return `${signo}${String(horas).padStart(2, "0")}:${String(minutos).padStart(2, "0")}`;
}

/**
 * Formateador de una medida de la vista. Los recuentos (y los distintos)
 * van sin decimales; los números según su `formato` y `decimales`.
 * Con `abreviar` (de la tabla o del campo) los montos se acortan como en
 * Power BI (4,2 K · 1,2 M · 776 mil M) y `completo()` da el valor exacto.
 * @param {object} definicion definición del campo
 * @param {object} medida medida de la vista
 * @param {string} idioma locale para Intl
 * @param {boolean} [abreviar] abreviar todas las medidas de la tabla
 * @returns {{ format(valor: number): string, completo?(valor: number): string }}
 */
export function crearFormato(definicion, medida, idioma, abreviar = false) {
    const formato = crearFormatoSinAbreviar(definicion, medida, idioma);
    const corresponde = (abreviar || definicion?.abreviar === true) && !medida.porcentaje && (medida.modo ?? "valor") !== "ranking";
    return corresponde ? abreviado(formato, idioma) : formato;
}

/**
 * Versión corta de un formato numérico. Los porcentajes y las horas quedan
 * como están: abreviarlos no aporta nada.
 */
function abreviado(formato, idioma) {
    if (!(formato instanceof Intl.NumberFormat)) return formato;
    const { style, currency, currencyDisplay, signDisplay } = formato.resolvedOptions();
    if (style === "percent") return formato;
    const corto = numeros(idioma, {
        style,
        ...(currency ? { currency, currencyDisplay } : {}),
        signDisplay,
        notation: "compact",
        compactDisplay: "short",
        minimumFractionDigits: 0,
        maximumFractionDigits: 1,
    });
    // En español Intl escribe «4,2 K» pero «15,5 k»: se unifica en mayúscula.
    const espanol = String(idioma).toLowerCase().startsWith("es");
    return {
        format: (valor) => (espanol ? corto.format(valor).replace(/(\d)(\s?)k(?![\p{L}])/gu, "$1$2K") : corto.format(valor)),
        completo: (valor) => formato.format(valor),
    };
}

function crearFormatoSinAbreviar(definicion, medida, idioma) {
    const modo = medida.modo ?? "valor";
    // Las variaciones muestran el signo: +12,5 % / −3,0 %.
    const signo = modo.startsWith("dif_") || modo.startsWith("var_") ? { signDisplay: "exceptZero" } : {};
    if (medida.porcentaje) {
        return numeros(idioma, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, ...signo });
    }
    if (modo === "ranking") {
        return numeros(idioma, { maximumFractionDigits: 0 });
    }
    const formato = crearFormatoValor(definicion, medida, idioma);
    if (!signo.signDisplay || !(formato instanceof Intl.NumberFormat)) return formato;
    return numeros(idioma, { ...formato.resolvedOptions(), ...signo });
}

function crearFormatoValor(definicion, medida, idioma) {
    const decimales = medida.decimales;
    const base = { minimumFractionDigits: decimales, maximumFractionDigits: decimales };
    if (tipoDe(definicion) !== "numero") {
        return numeros(idioma, { maximumFractionDigits: 0 });
    }
    switch (definicion.formato) {
        case "moneda":
            return numeros(idioma, { ...base, style: "currency", currency: definicion.moneda ?? "PYG" });
        case "porcentaje":
            return numeros(idioma, { ...base, style: "percent" });
        case "horas":
            return { format: formatearHoras };
        default:
            return numeros(idioma, base);
    }
}
