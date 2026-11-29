/** Medida reservada que cuenta registros. */
export const MEDIDA_RECUENTO: "__recuento";

/**
 * Maneras de agrupar una fecha: `[clave, etiqueta, grupo]`. Grupo 1: línea de
 * tiempo (con año). Grupo 2: partes de la fecha, sin año, para comparar entre años.
 */
export const PERIODOS: ReadonlyArray<readonly [Periodo, string, 1 | 2]>;

/** Además: grupo 3, `dia_hora` y `hora` (hora del día, 0 a 23), solo para fecha y hora. */
export const PERIODOS_CON_HORA: ReadonlyArray<readonly [Periodo, string, 1 | 2 | 3]>;

/**
 * `mes` es «Mes y año» y `numero_mes` es «Mes»
 * (el mismo mes de todos los años). Igual con trimestre y semana.
 */
export type Periodo =
    | "anio" | "trimestre" | "mes" | "semana" | "dia" | "dia_hora"
    | "numero_trimestre" | "numero_mes" | "numero_semana" | "dia_mes" | "dia_semana" | "hora";
export type Eje = "f" | "c";

/**
 * «Mostrar valores como». Una medida se pide como `"total"` (valor) o
 * `"total:pct_total"`; puede ir varias veces con modos distintos.
 */
export type ModoMedida =
    | "valor" | "pct_total" | "pct_fila" | "pct_columna" | "pct_padre"
    | "acumulado" | "pct_acumulado" | "ranking"
    | "dif_fila" | "var_fila" | "dif_columna" | "var_columna";

/** Íconos del componente (SVG en texto). */
export const ICONOS: Readonly<Record<
    "mas" | "menos" | "flecha" | "invertir" | "expandir" | "descargar" | "tilde" | "filtro" | "cerrar" | "volver" | "submenu",
    string
>>;

/** Reemplaza íconos por los del proyecto. Llamar antes de crear las tablas. */
export function personalizarIconos(iconos: Partial<Record<keyof typeof ICONOS, string>>): void;

/** Textos de un idioma (interfaz y núcleo). Ver `web/idiomas.js` para la forma completa. */
export type TextosIdioma = Record<string, unknown> & {
    periodos?: Partial<Record<Periodo, string>>;
    modos?: Partial<Record<ModoMedida, string>>;
    nucleo?: Record<string, string | string[]>;
};

/** Idiomas incluidos: `es` (por defecto), `en`, `pt`, `zh`, más los agregados. */
export function idiomasDisponibles(): string[];
/** Suma un idioma; lo que falte se toma del español. */
export function agregarIdioma(codigo: string, textos: TextosIdioma): void;
/** Textos de un idioma (`es-PY`, `en`, `zh-CN`…) con los personalizados encima. */
export function textosPara(idioma?: string, personalizados?: TextosIdioma): TextosIdioma;

/** Modos: `[clave, texto del menú, grupo]`. */
export const MODOS: ReadonlyArray<readonly [ModoMedida, string, 1 | 2 | 3 | 4]>;

interface CampoBase {
    etiqueta?: string;
    /** `false` lo saca del menú de agrupar. */
    agrupable?: boolean;
}

interface CampoCategoria extends CampoBase {
    /** Mostrarlo en Medidas como recuento de distintos. Por defecto solo en `relacion`. */
    medida?: boolean;
    /** Varios valores por registro (como `etiquetas`). */
    multiple?: boolean;
}

export type DefinicionCampo =
    /** Texto o número usado como categoría. `false` cuenta como vacío. */
    | (CampoCategoria & { tipo?: "texto" })
    /** Valor `[id, nombre]` o `{ id, etiqueta }`: agrupa por id y numera homónimos «(2)». */
    | (CampoCategoria & { tipo: "relacion" })
    /** `true` → «Sí», `false` → «No». */
    | (CampoCategoria & { tipo: "booleano" })
    /** Muestra la etiqueta de cada opción y respeta su orden. */
    | (CampoCategoria & { tipo: "seleccion"; opciones: Array<[unknown, string]> })
    /** Lista de valores por registro (many2many): cuenta en cada grupo. */
    | (CampoCategoria & { tipo: "etiquetas" })
    | (CampoBase & { tipo: "fecha" })
    /**
     * Fecha y hora. Un texto sin zona se toma como UTC (como lo entregan muchos ERP);
     * con `utc: false`, como hora local ya hecha.
     */
    | (CampoBase & { tipo: "fechahora"; utc?: boolean })
    | {
          tipo: "numero";
          etiqueta?: string;
          /** Por defecto `suma`. */
          agregador?: "suma" | "promedio" | "minimo" | "maximo";
          /** Por defecto 2. */
          decimales?: number;
          formato?: "numero" | "moneda" | "porcentaje" | "horas";
          /** Código ISO para `formato: "moneda"`. Por defecto `PYG`. */
          moneda?: string;
          /**
           * Muestra el valor abreviado, como Power BI: `4,2 K`, `1,2 M`, `776 mil M`.
           * El exacto aparece al pasar el mouse; el xlsx lo guarda completo.
           * Para toda la tabla, el atributo `abreviar` del elemento.
           */
          abreviar?: boolean;
          /** Campo con la moneda de cada registro: el valor se multiplica por su tasa. */
          campoMoneda?: string;
          tasas?: Record<string, number>;
      };

export interface CeldaVacia {
    tipo: "vacia";
    ancho: number;
    alto: number;
}

export interface CeldaGrupo {
    tipo: "grupo";
    nodo: number;
    titulo: string;
    campo: string | null;
    ancho: number;
    alto: number;
    hoja: boolean;
    plegado: boolean;
}

export interface CeldaMedida {
    tipo: "medida";
    nodo: number;
    medida: string;
    titulo: string;
    orden: "asc" | "desc" | null;
}

export interface FilaVista {
    nodo: number;
    titulo: string;
    campo: string | null;
    nivel: number;
    hoja: boolean;
    plegado: boolean;
    valores: Array<number | null>;
}

export interface Vista {
    /** Registros que pasan los filtros. */
    registros: number;
    totalRegistros: number;
    niveles: { filas: string[]; columnas: string[] };
    medidas: Array<{
        nombre: string;
        etiqueta: string;
        decimales: number;
        modo: ModoMedida;
        /** `nombre` o `nombre:modo`: identifica la columna. */
        clave: string;
        /** El valor es un porcentaje (1 = 100 %). */
        porcentaje: boolean;
    }>;
    encabezados: Array<Array<CeldaVacia | CeldaGrupo | CeldaMedida>>;
    columnas: Array<{ nodo: number; medida: number }>;
    filas: FilaVista[];
}

export type Filtro =
    /** `valor` es el original: el id de una relación, el texto, el booleano… */
    | { campo: string; etiqueta: string; valor: unknown }
    /** Parte de la fecha (mes 1-12, día de la semana 1 = lunes, hora 0-23…): su número. */
    | { campo: string; etiqueta: string; granularidad: Periodo; valor: number | null }
    /** Fecha: `desde` y `hasta` incluidos (AAAA-MM-DD). */
    | { campo: string; etiqueta: string; granularidad: Periodo; desde: string | null; hasta: string | null }
    /** Fecha y hora: `desde` incluido y `antes` excluido (AAAA-MM-DDTHH:MM, hora local). */
    | { campo: string; etiqueta: string; granularidad: Periodo; desde: string | null; antes: string | null };

/**
 * Condición de filtro. Categorías: valores originales (id de una relación,
 * texto, booleano…). Fechas, fecha y hora (hora local) y números: rango con
 * ambos extremos incluidos.
 */
export type CondicionFiltro =
    | { campo: string; valores?: unknown[]; incluirVacio?: boolean }
    | { campo: string; desde?: string | number | Date; hasta?: string | number | Date };

export interface EstadoEje {
    niveles: string[];
    /** Rutas de etiquetas de los grupos abiertos; `[]` es el total. */
    abiertos: string[][];
}

/** Una vista guardada: niveles, medidas, orden, filtros y grupos abiertos. */
export interface EstadoTabla {
    filas: EstadoEje;
    columnas: EstadoEje;
    medidas: string[];
    orden: { medida: string; sentido: "asc" | "desc"; columna: string[] } | null;
    filtros: CondicionFiltro[];
}

export class MotorTabla {
    /**
     * Los campos de categoría y fecha que la vista todavía no usa se leen de
     * `datos` más tarde: no modifiques el arreglo después; para datos nuevos,
     * otro `crear` (o `cargar` en el elemento).
     */
    static crear(opciones: {
        datos: Array<Record<string, unknown>>;
        campos: Record<string, DefinicionCampo>;
        /** Zona IANA para fecha y hora, p. ej. `America/Asuncion`. Por defecto, la del entorno. */
        zonaHoraria?: string;
        /** Idioma de lo que muestra la tabla (`es`, `en`, `pt`, `zh`…). Por defecto, español. */
        idioma?: string;
        textos?: TextosIdioma;
    }): Promise<MotorTabla>;
    readonly textos: TextosIdioma;
    readonly campos: Record<string, DefinicionCampo>;
    tabla(): Vista;
    /**
     * Filas, columnas, medidas y orden inicial con un solo cálculo (lo mismo que
     * llamar a `filas`, `columnas`, `medidas` y `ordenar(0, …)` seguidos).
     */
    configurar(configuracion?: {
        filas?: string[];
        columnas?: string[];
        medidas?: string[];
        orden?: [medida: string, sentido?: "asc" | "desc"];
    }): Vista;
    filas(niveles?: string[]): Vista;
    columnas(niveles?: string[]): Vista;
    medidas(nombres?: string[]): Vista;
    expandir(eje: Eje, nodo: number): Vista;
    agrupar(eje: Eje, nodo: number, campo: string): Vista;
    cerrar(eje: Eje, nodo: number): Vista;
    invertir(): Vista;
    expandirTodo(): Vista;
    /** Sin `sentido`, repetir alterna asc/desc. */
    ordenar(nodoColumna: number, medida: string, sentido?: "asc" | "desc"): Vista;
    filtro(nodoFila: number, nodoColumna: number): Filtro[];
    xlsx(titulo?: string): Uint8Array;
    valoresDe(campo: string): Array<{ etiqueta: string; valor: unknown }>;
    readonly filtros: CondicionFiltro[];
    /** Todas las condiciones a la vez; una lista vacía quita el filtro. Conserva lo abierto. */
    filtrar(condiciones?: CondicionFiltro[]): Vista;
    estado(): EstadoTabla;
    /** Sirve también con datos nuevos: compara por etiqueta. */
    restaurar(estado: EstadoTabla): Vista;
}

export interface OpcionesCarga {
    datos?: Array<Record<string, unknown>>;
    campos?: Record<string, DefinicionCampo>;
    filas?: string[];
    columnas?: string[];
    medidas?: string[];
    /** Idioma de textos y números (`es-PY`, `en-US`, `pt-BR`, `zh-CN`…). Por defecto `es-PY`. */
    idioma?: string;
    /** Textos sueltos que pisan los del idioma. */
    textos?: TextosIdioma;
    /** Orden inicial de filas por la columna total, p. ej. `"total desc"` (`default_order`). */
    orden?: string;
    /** Mostrar el recuento además de las medidas (`display_quantity`). */
    recuento?: boolean;
    /** Título de la hoja y del archivo xlsx. */
    titulo?: string;
    zonaHoraria?: string;
}

export interface DetalleCelda {
    filtros: Filtro[];
    medida: string;
    valor: number | null;
    /** Clic del medio o con Ctrl/Cmd: abrir el detalle en otra ventana. */
    nuevaVentana: boolean;
}

export class ElementoTablaDinamica extends HTMLElement {
    readonly motor: MotorTabla | null;
    readonly vista: Vista | null;
    /** Para datos nuevos, otro `cargar` con el arreglo nuevo (no modifiques el anterior). */
    cargar(opciones?: OpcionesCarga): Promise<void>;
    /** Datos nuevos conservando niveles, abiertos, medidas, orden y filtros. */
    actualizar(datos: Array<Record<string, unknown>>): Promise<void>;
    readonly estado: EstadoTabla | null;
    restaurar(estado: EstadoTabla): void;
    filtrar(condiciones: CondicionFiltro[]): void;
    invertir(): void;
    expandirTodo(): void;
    descargar(): void;
}

declare global {
    interface HTMLElementTagNameMap {
        "tabla-dinamica": ElementoTablaDinamica;
    }
    interface HTMLElementEventMap {
        celda: CustomEvent<DetalleCelda>;
        /** Cambió la vista (para guardar `estado`). */
        cambio: CustomEvent<void>;
    }
}
