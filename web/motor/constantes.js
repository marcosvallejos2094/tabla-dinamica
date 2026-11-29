/** Constantes y reglas de tipos compartidas por el motor y el componente. */

/** Medida reservada que cuenta registros. */
export const MEDIDA_RECUENTO = "__recuento";

/**
 * Maneras de agrupar una fecha: `[clave, etiqueta, grupo]`. Siguen al pivot de
 * la hoja de cálculo de Odoo traducido: el grupo 1 es la línea de tiempo (cada
 * período con su año: `mes` = «noviembre 2026»); el grupo 2 son partes de la
 * fecha sin año, para comparar entre años (`numero_mes` = «noviembre» de todos
 * los años).
 */
export const PERIODOS = [
    ["anio", "Año", 1],
    ["trimestre", "Trimestre y año", 1],
    ["mes", "Mes y año", 1],
    ["semana", "Semana y año", 1],
    ["dia", "Día", 1],
    ["numero_trimestre", "Trimestre", 2],
    ["numero_mes", "Mes", 2],
    ["numero_semana", "Semana", 2],
    ["dia_mes", "Día del mes", 2],
    ["dia_semana", "Día de la semana", 2],
];

/** Una fecha con hora suma la hora del día (`hora`, como `hour_number` de Odoo) y día con hora. */
export const PERIODOS_CON_HORA = [...PERIODOS, ["dia_hora", "Día y hora", 3], ["hora", "Hora", 3]];

/**
 * «Mostrar valores como»: `[clave, texto, grupo]`. Una medida puede verse con
 * varios a la vez (columnas lado a lado). Odoo los tiene solo en su hoja de cálculo.
 */
export const MODOS = [
    ["valor", "Valor", 1],
    ["pct_total", "% del total", 2],
    ["pct_fila", "% de la fila", 2],
    ["pct_columna", "% de la columna", 2],
    ["pct_padre", "% del grupo", 2],
    ["acumulado", "Acumulado", 3],
    ["pct_acumulado", "% acumulado", 3],
    ["ranking", "Ranking", 3],
    ["dif_fila", "Diferencia con la fila anterior", 4],
    ["var_fila", "Variación con la fila anterior", 4],
    ["dif_columna", "Diferencia con la columna anterior", 4],
    ["var_columna", "Variación con la columna anterior", 4],
];

/** Tipos que sirven para agrupar. */
export const TIPOS_AGRUPABLES = new Set(["texto", "relacion", "booleano", "seleccion", "etiquetas", "fecha", "fechahora"]);
/** Tipos codificados por diccionario en el núcleo. */
export const TIPOS_CATEGORIA = new Set(["texto", "relacion", "booleano", "seleccion", "etiquetas"]);

export const ENTERO_NULO = -2147483648;
export const CODIGO_NULO = 0xffffffff;
export const MS_POR_MINUTO = 60000;
export const MINUTOS_POR_DIA = 1440;
export const AGREGADORES = { suma: 0, promedio: 1, minimo: 2, maximo: 3 };

export function tipoDe(definicion) {
    return definicion?.tipo ?? "texto";
}

/** Un relacional de Odoo usado como medida cuenta distintos, como en Odoo. */
export function esMedida(definicion) {
    const tipo = tipoDe(definicion);
    if (tipo === "numero") return true;
    if (!TIPOS_CATEGORIA.has(tipo)) return false;
    return definicion.medida ?? tipo === "relacion";
}
