/**
 * Fechas y horas a enteros: días desde 1970-01-01, o minutos de reloj local
 * en la zona pedida. Se resuelve acá para que el núcleo no dependa de zonas.
 */

import { ENTERO_NULO, MINUTOS_POR_DIA, MS_POR_MINUTO } from "./constantes.js";

export function diasDesdeCivil(anio, mes, dia) {
    return Math.floor(Date.UTC(anio, mes - 1, dia) / (MS_POR_MINUTO * MINUTOS_POR_DIA));
}

const PATRON_FECHA = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/;

/**
 * Convierte un valor de fecha en días desde 1970-01-01.
 * De un texto se toma solo `AAAA-MM-DD`, para no depender de la zona horaria.
 */
export function aDias(valor) {
    if (valor === null || valor === undefined || valor === false || valor === "") {
        return ENTERO_NULO;
    }
    if (valor instanceof Date) {
        if (Number.isNaN(valor.getTime())) return ENTERO_NULO;
        return diasDesdeCivil(valor.getFullYear(), valor.getMonth() + 1, valor.getDate());
    }
    const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(valor));
    if (!partes) return ENTERO_NULO;
    return diasDesdeCivil(+partes[1], +partes[2], +partes[3]);
}

/**
 * Devuelve una función que pasa un instante (ms UTC) a minutos de reloj local
 * en la zona pedida. Sin zona se usa la del entorno. La diferencia con UTC se
 * guarda por hora, porque los cambios de horario ocurren en horas en punto.
 */
export function crearRelojLocal(zonaHoraria) {
    if (!zonaHoraria) {
        return (ms) => Math.floor(ms / MS_POR_MINUTO) - new Date(ms).getTimezoneOffset();
    }
    const formato = new Intl.DateTimeFormat("en-US", {
        timeZone: zonaHoraria,
        hourCycle: "h23",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
    });
    const diferencias = new Map();
    return (ms) => {
        const hora = Math.floor(ms / 3600000);
        let diferencia = diferencias.get(hora);
        if (diferencia === undefined) {
            const partes = {};
            for (const { type, value } of formato.formatToParts(new Date(hora * 3600000))) {
                partes[type] = Number(value);
            }
            const local = diasDesdeCivil(partes.year, partes.month, partes.day) * MINUTOS_POR_DIA
                + partes.hour * 60 + partes.minute;
            diferencia = local - hora * 60;
            diferencias.set(hora, diferencia);
        }
        return Math.floor(ms / MS_POR_MINUTO) + diferencia;
    };
}

/**
 * Convierte un valor de fecha y hora en minutos de reloj local.
 * - `Date` o número (ms): instante exacto, se pasa a la zona.
 * - Texto con `Z` o con desplazamiento: instante exacto.
 * - Texto sin zona (`2026-11-28 14:30:00`): se toma como UTC, como lo entregan
 *   muchos ERP; con `utc: false` en el campo se toma como hora local ya hecha.
 * - Texto solo con fecha: medianoche de ese día.
 */
export function aMinutos(valor, relojLocal, sinZonaEsUtc) {
    if (valor === null || valor === undefined || valor === false || valor === "") {
        return ENTERO_NULO;
    }
    let ms;
    if (valor instanceof Date) {
        ms = valor.getTime();
    } else if (typeof valor === "number") {
        ms = valor;
    } else {
        const partes = PATRON_FECHA.exec(String(valor).trim());
        if (!partes) return ENTERO_NULO;
        const [, anio, mes, dia, hora, minuto, segundo, zona] = partes;
        if (hora === undefined) {
            return diasDesdeCivil(+anio, +mes, +dia) * MINUTOS_POR_DIA;
        }
        if (!zona && !sinZonaEsUtc) {
            return diasDesdeCivil(+anio, +mes, +dia) * MINUTOS_POR_DIA + +hora * 60 + +minuto;
        }
        ms = Date.UTC(+anio, +mes - 1, +dia, +hora, +minuto, +(segundo ?? 0));
        if (zona && zona !== "Z") {
            const signo = zona[0] === "-" ? -1 : 1;
            const digitos = zona.slice(1).replace(":", "");
            ms -= signo * (+digitos.slice(0, 2) * 60 + +digitos.slice(2)) * MS_POR_MINUTO;
        }
    }
    if (!Number.isFinite(ms)) return ENTERO_NULO;
    return relojLocal(ms);
}
