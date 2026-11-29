/**
 * `MotorTabla`: la tabla dinámica sin interfaz. Guarda el estado en el núcleo
 * (qué está abierto, el orden, las medidas, los filtros) y devuelve la vista
 * lista para dibujar. Sirve también en Node.
 */

import { obtenerModulo } from "../nucleo_wasm.js";
import { codificarCategoria, leerNumeros } from "./codificacion.js";
import { AGREGADORES, ENTERO_NULO, TIPOS_CATEGORIA, tipoDe } from "./constantes.js";
import { aDias, aMinutos, crearRelojLocal } from "./fechas.js";
import { paresNucleo, textosPara } from "../idiomas.js";

const codificador = new TextEncoder();
const decodificador = new TextDecoder();
const bitsDeNumero = new DataView(new ArrayBuffer(8));
/** Margen para que la primera tabla se pinte antes de seguir con los campos pendientes. */
const ESPERA_ANTES_DE_LIBRE_MS = 300;

/**
 * Límite de un filtro de rango para el núcleo: los enteros van tal cual y el
 * resto como los bits del número en hexadecimal («x…»), exactos. El núcleo no
 * lee decimales escritos: ese código de Rust pesaba más de 10 KB.
 * @param {number|""} valor
 * @returns {string}
 */
function textoDeLimite(valor) {
    if (valor === "" || Number.isSafeInteger(valor)) return String(valor);
    bitsDeNumero.setFloat64(0, valor);
    const alto = bitsDeNumero.getUint32(0).toString(16).padStart(8, "0");
    const bajo = bitsDeNumero.getUint32(4).toString(16).padStart(8, "0");
    return `x${alto}${bajo}`;
}

/**
 * Arma la vista con lo que devuelve el núcleo: un JSON con la estructura y,
 * detrás, los valores de las filas como `f64` crudos (`NaN` es vacío). Leerlos
 * directo de los bytes es más rápido que pasarlos por texto.
 * Formato: [largo del JSON: u32][valores por fila: u32][JSON][relleno][f64…].
 * @param {Uint8Array} bytes copia propia, empieza en el byte 0 de su búfer
 * @returns {Vista}
 */
function leerVista(bytes) {
    const cabecera = new DataView(bytes.buffer, bytes.byteOffset, 8);
    const largo = cabecera.getUint32(0, true);
    const ancho = cabecera.getUint32(4, true);
    const vista = JSON.parse(decodificador.decode(bytes.subarray(8, 8 + largo)));
    const inicio = Math.ceil((8 + largo) / 8) * 8;
    const numeros = new Float64Array(bytes.buffer, bytes.byteOffset + inicio, vista.filas.length * ancho);
    let k = 0;
    for (const fila of vista.filas) {
        const valores = new Array(ancho);
        for (let j = 0; j < ancho; j++) {
            const valor = numeros[k++];
            valores[j] = Number.isFinite(valor) ? valor : null;
        }
        fila.valores = valores;
    }
    return vista;
}

/**
 * Tabla dinámica sin interfaz. Guarda el estado (qué está abierto, el orden,
 * las medidas) y devuelve la vista lista para dibujar.
 */
export class MotorTabla {
    #exportes;
    #campos;
    #originales = new Map();
    #etiquetas = new Map();
    #relojLocal = null;
    #zonaHoraria;
    /** Campos de categoría y fecha que todavía no se pasaron al núcleo. */
    #pendientes = new Map();
    /** Los datos, solo mientras quede algún campo pendiente. */
    #datos = null;
    #cantidad = 0;
    #filtros = [];
    #textos = textosPara();
    #idioma = "es";

    /**
     * Los campos de categoría y fecha que la vista no usa todavía se leen de
     * `datos` más tarde (cuando se piden o, en el navegador, cuando queda
     * libre): no modifiques el arreglo después; para datos nuevos, otro `crear`.
     * @param {{ datos: object[], campos: Record<string, DefinicionCampo>, zonaHoraria?: string }} opciones
     * @returns {Promise<MotorTabla>}
     */
    static async crear({ datos, campos, zonaHoraria, idioma, textos }) {
        const modulo = await obtenerModulo();
        const instancia = await WebAssembly.instantiate(modulo, {});
        const motor = new MotorTabla(instancia.exports, campos);
        motor.#textos = textosPara(idioma, textos);
        // Locale para ordenar: el del paquete si lo declara (guaraní y jopara → es-PY).
        motor.#idioma = motor.#textos.intl ?? idioma ?? "es";
        motor.#cargar(datos, zonaHoraria);
        return motor;
    }

    constructor(exportes, campos) {
        this.#exportes = exportes;
        this.#campos = campos;
    }

    /** Definición de los campos tal como se recibió. */
    get campos() {
        return this.#campos;
    }

    #escribir(bytes) {
        const ptr = this.#exportes.reservar(bytes.byteLength);
        new Uint8Array(this.#exportes.memory.buffer, ptr, bytes.byteLength).set(
            new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength),
        );
        return ptr;
    }

    /**
     * Copia los arreglos a la memoria del núcleo, llama y libera siempre.
     * `funcion` recibe un puntero por arreglo, en el mismo orden.
     */
    #llamar(funcion, ...arreglos) {
        const reservas = arreglos.map((a) => [this.#escribir(a), a.byteLength]);
        try {
            const estado = funcion(...reservas.map(([ptr]) => ptr));
            const salida = this.#salida();
            if (estado !== 0) {
                throw new Error(decodificador.decode(salida));
            }
            return salida;
        } finally {
            for (const [ptr, largo] of reservas) {
                this.#exportes.liberar(ptr, largo);
            }
        }
    }

    #salida() {
        const ptr = this.#exportes.salida_ptr();
        const largo = this.#exportes.salida_len();
        // Copia: la memoria del núcleo puede crecer y dejar inválida la vista.
        return new Uint8Array(this.#exportes.memory.buffer, ptr, largo).slice();
    }

    /** Textos del idioma en uso (interfaz y núcleo). */
    get textos() {
        return this.#textos;
    }

    /**
     * Pasa los números al núcleo y deja anotados los campos de categoría y de
     * fecha: esos se codifican recién cuando una vista los usa, o cuando el
     * navegador queda libre. Con muchos campos y pocos a la vista, la primera
     * tabla sale mucho antes. Los errores de definición saltan acá igual.
     */
    #cargar(datos, zonaHoraria) {
        this.#cantidad = datos.length;
        this.#zonaHoraria = zonaHoraria;
        this.#exportes.iniciar(this.#cantidad);
        for (const [nombre, definicion] of Object.entries(this.#campos)) {
            const tipo = tipoDe(definicion);
            if (TIPOS_CATEGORIA.has(tipo) || tipo === "fecha" || tipo === "fechahora") {
                // La zona horaria inválida tiene que fallar al crear, no después.
                if (tipo === "fechahora") this.#relojLocal ??= crearRelojLocal(zonaHoraria);
                this.#pendientes.set(nombre, definicion);
            } else if (tipo === "numero") {
                this.#cargarCampo(nombre, definicion, datos);
            } else {
                throw new Error(`Tipo de campo desconocido en «${nombre}»: ${tipo}.`);
            }
        }
        if (this.#pendientes.size > 0) {
            this.#datos = datos;
            this.#cargarCuandoEsteLibre();
        }
        // El núcleo dibuja total, vacío, meses y modos en el idioma pedido.
        this.#ejecutar("textos", ...paresNucleo(this.#textos.nucleo));
    }

    /**
     * Asegura que los campos nombrados estén en el núcleo. Acepta las formas
     * de los niveles y medidas (`fecha:mes`, `total:pct_total`).
     * @param {Iterable<string>} nombres
     */
    #asegurar(nombres) {
        if (this.#pendientes.size === 0) return;
        for (const texto of [...nombres]) {
            const nombre = String(texto).split(":")[0];
            const definicion = this.#pendientes.get(nombre);
            if (definicion) this.#cargarPendiente(nombre, definicion);
        }
    }

    #cargarPendiente(nombre, definicion) {
        this.#pendientes.delete(nombre);
        const datos = this.#datos;
        if (this.#pendientes.size === 0) this.#datos = null;
        this.#cargarCampo(nombre, definicion, datos);
    }

    /**
     * En el navegador, los campos pendientes se codifican de a uno en los ratos
     * libres, después de que la primera tabla ya se pintó (los ratos libres
     * entre cuadros llegan antes, y un campo grande demoraría ese cuadro).
     */
    #cargarCuandoEsteLibre() {
        if (typeof window === "undefined") return;
        const programar = window.requestIdleCallback ?? ((tarea) => setTimeout(tarea, 50));
        const siguiente = () => {
            const [primero] = this.#pendientes;
            if (!primero) return;
            this.#cargarPendiente(...primero);
            if (this.#pendientes.size > 0) programar(siguiente);
        };
        setTimeout(() => programar(siguiente), ESPERA_ANTES_DE_LIBRE_MS);
    }

    #cargarCampo(nombre, definicion, datos) {
        const exp = this.#exportes;
        const cantidad = this.#cantidad;
        const etiqueta = definicion.etiqueta ?? nombre;
        const nombreBytes = codificador.encode(`${nombre}\0${etiqueta}`);
        const tipo = tipoDe(definicion);
        {
            if (TIPOS_CATEGORIA.has(tipo)) {
                const { codigos, inicios, etiquetas, originales } = codificarCategoria(datos, nombre, definicion, this.#textos, this.#idioma);
                this.#originales.set(nombre, originales);
                this.#etiquetas.set(nombre, etiquetas);
                const diccionario = codificador.encode(etiquetas.map((t) => `${t}\0`).join(""));
                const arreglos = [nombreBytes, codigos, diccionario, inicios ?? new Uint32Array(0)];
                this.#llamar(
                    (n, c, d, i) => exp.agregar_texto(
                        n, nombreBytes.byteLength, c, codigos.length, i, inicios ? 1 : 0, d, diccionario.byteLength,
                    ),
                    ...arreglos,
                );
            } else if (tipo === "fecha") {
                const dias = new Int32Array(cantidad);
                // Cada texto de fecha distinto se convierte una sola vez: en
                // 100 000 ventas suele haber apenas unos cientos de días.
                const diasDeTexto = new Map();
                for (let i = 0; i < cantidad; i++) {
                    const valor = datos[i][nombre];
                    if (typeof valor === "string") {
                        let convertido = diasDeTexto.get(valor);
                        if (convertido === undefined) {
                            convertido = aDias(valor);
                            diasDeTexto.set(valor, convertido);
                        }
                        dias[i] = convertido;
                    } else {
                        dias[i] = aDias(valor);
                    }
                }
                this.#llamar((n, d) => exp.agregar_fecha(n, nombreBytes.byteLength, d), nombreBytes, dias);
            } else if (tipo === "fechahora") {
                this.#relojLocal ??= crearRelojLocal(this.#zonaHoraria);
                const sinZonaEsUtc = definicion.utc ?? true;
                const minutos = new Int32Array(cantidad);
                for (let i = 0; i < cantidad; i++) {
                    minutos[i] = aMinutos(datos[i][nombre], this.#relojLocal, sinZonaEsUtc);
                }
                this.#llamar((n, m) => exp.agregar_fechahora(n, nombreBytes.byteLength, m), nombreBytes, minutos);
            } else if (tipo === "numero") {
                const valores = leerNumeros(datos, nombre, definicion);
                const agregador = AGREGADORES[definicion.agregador ?? "suma"];
                if (agregador === undefined) {
                    throw new Error(`Agregador desconocido en «${nombre}»: ${definicion.agregador}.`);
                }
                const decimales = definicion.decimales ?? 2;
                this.#llamar(
                    (n, v) => exp.agregar_medida(n, nombreBytes.byteLength, v, agregador, decimales),
                    nombreBytes,
                    valores,
                );
            }
        }
    }

    /**
     * Ejecuta un comando del núcleo y devuelve sus bytes.
     * @param {...(string|number)} partes
     * @returns {Uint8Array}
     */
    ejecutar(...partes) {
        // Comando a mano: puede nombrar cualquier campo, así que van todos.
        this.#asegurar(this.#pendientes.keys());
        return this.#ejecutar(...partes);
    }

    #ejecutar(...partes) {
        const comando = codificador.encode(partes.join("\t"));
        return this.#llamar((p) => this.#exportes.ejecutar(p, comando.byteLength), comando);
    }

    #vista(...partes) {
        return leerVista(this.#ejecutar(...partes));
    }

    /** @returns {Vista} */
    tabla() {
        return this.#vista("tabla");
    }

    /** Niveles de filas, p. ej. `["sucursal", "fecha:mes"]`. Abre todo. */
    filas(niveles = []) {
        this.#asegurar(niveles);
        return this.#vista("filas", niveles.join(","));
    }

    columnas(niveles = []) {
        this.#asegurar(niveles);
        return this.#vista("columnas", niveles.join(","));
    }

    /**
     * Medidas: campos numéricos, `__recuento` o campos de categoría (cuentan
     * distintos), con `:modo` opcional para «mostrar como» (`total:pct_total`).
     */
    medidas(nombres = []) {
        this.#asegurar(nombres);
        return this.#vista("medidas", nombres.join(","));
    }

    /**
     * Fija filas, columnas, medidas y (opcional) el orden inicial con un solo
     * cálculo. Da lo mismo que llamar a `filas`, `columnas`, `medidas` y
     * `ordenar(0, …)` seguidos, pero calcula la tabla una vez en vez de cuatro.
     * @param {{ filas?: string[], columnas?: string[], medidas?: string[], orden?: [string, ("asc"|"desc")?] }} configuracion
     */
    configurar({ filas = [], columnas = [], medidas = [], orden } = {}) {
        this.#asegurar([...filas, ...columnas, ...medidas]);
        const partes = ["configurar", filas.join(","), columnas.join(","), medidas.join(",")];
        if (orden) partes.push(orden[0], orden[1] ?? "");
        return this.#vista(...partes);
    }

    /** Abre un grupo plegado con el campo que ya tiene su nivel. */
    expandir(eje, nodo) {
        return this.#vista("expandir", eje, nodo);
    }

    /** Abre una hoja agregando un nivel con `campo` (admite `fecha:mes`). */
    agrupar(eje, nodo, campo) {
        this.#asegurar([campo]);
        return this.#vista("agrupar", eje, nodo, campo);
    }

    cerrar(eje, nodo) {
        return this.#vista("cerrar", eje, nodo);
    }

    invertir() {
        return this.#vista("invertir");
    }

    expandirTodo() {
        return this.#vista("expandir_todo");
    }

    /**
     * Ordena las filas por esa columna y medida. Sin `sentido`, repetir alterna;
     * con `"asc"` o `"desc"` queda fijo.
     */
    ordenar(nodoColumna, medida, sentido = "") {
        return this.#vista("ordenar", nodoColumna, medida, sentido);
    }

    /**
     * Condiciones que definen la celda (fila × columna). En los campos de
     * categoría, `valor` es el original: el id de una relación, el texto, el booleano…
     */
    filtro(nodoFila, nodoColumna) {
        const filtros = JSON.parse(decodificador.decode(this.#ejecutar("filtro", nodoFila, nodoColumna)));
        return filtros.map(({ codigo, ...filtro }) => {
            if (codigo === undefined) return filtro;
            const originales = this.#originales.get(filtro.campo);
            return { ...filtro, valor: codigo === null ? null : originales[codigo] };
        });
    }

    /** Bytes de un `.xlsx` con la tabla tal como se ve. */
    xlsx(titulo = "") {
        return this.#ejecutar("xlsx", String(titulo).replaceAll("\t", " "));
    }

    /**
     * Valores posibles de un campo de categoría, en el orden de los grupos:
     * `[{ etiqueta, valor }]`, donde `valor` es el original.
     */
    valoresDe(campo) {
        this.#asegurar([campo]);
        const etiquetas = this.#etiquetas.get(campo);
        if (!etiquetas) return [];
        const originales = this.#originales.get(campo);
        return etiquetas.map((etiqueta, i) => ({ etiqueta, valor: originales[i] }));
    }

    /** Filtros aplicados, tal como se pasaron a `filtrar`. */
    get filtros() {
        return this.#filtros;
    }

    #condicion(filtro) {
        const definicion = this.#campos[filtro.campo];
        if (!definicion) throw new Error(`No existe el campo «${filtro.campo}».`);
        this.#asegurar([filtro.campo]);
        const tipo = tipoDe(definicion);
        if (TIPOS_CATEGORIA.has(tipo)) {
            const originales = this.#originales.get(filtro.campo);
            const codigos = [];
            for (const valor of filtro.valores ?? []) {
                if (valor === null || valor === undefined) {
                    codigos.push("n");
                    continue;
                }
                // Se compara como texto para que 7 y "7" sean el mismo id.
                const codigo = originales.findIndex((o) => o === valor || String(o) === String(valor));
                if (codigo >= 0) codigos.push(codigo);
            }
            if (filtro.incluirVacio) codigos.push("n");
            // Sin ningún valor conocido, la condición no deja pasar nada.
            return `${filtro.campo}|valores|${codigos.join(",")}`;
        }
        let desde = filtro.desde;
        let hasta = filtro.hasta;
        if (tipo === "fecha") {
            desde = desde === undefined || desde === null ? "" : aDias(desde);
            hasta = hasta === undefined || hasta === null ? "" : aDias(hasta);
        } else if (tipo === "fechahora") {
            this.#relojLocal ??= crearRelojLocal();
            const aLocal = (v) => (v === undefined || v === null || v === "" ? "" : aMinutos(v, this.#relojLocal, false));
            desde = aLocal(desde);
            hasta = aLocal(hasta);
        } else if (tipo === "numero") {
            desde = desde === undefined || desde === null || desde === "" ? "" : Number(desde);
            hasta = hasta === undefined || hasta === null || hasta === "" ? "" : Number(hasta);
        } else {
            throw new Error(`No se puede filtrar por «${filtro.campo}».`);
        }
        if (desde === ENTERO_NULO || hasta === ENTERO_NULO) {
            throw new Error(`Fecha inválida en el filtro de «${filtro.campo}».`);
        }
        return `${filtro.campo}|rango|${textoDeLimite(desde)}|${textoDeLimite(hasta)}`;
    }

    /**
     * Filtra los registros con todas las condiciones a la vez, conservando lo
     * abierto y lo cerrado. Cada condición es una de:
     * - `{ campo, valores: [...], incluirVacio? }` para categorías (valores originales);
     * - `{ campo, desde?, hasta? }` para fechas, fecha y hora (hora local) y números, ambos incluidos.
     * Una lista vacía quita el filtro.
     */
    filtrar(condiciones = []) {
        const textos = condiciones.map((c) => this.#condicion(c));
        const vista = this.#vista("filtrar", ...textos);
        this.#filtros = condiciones.map((c) => ({ ...c }));
        return vista;
    }

    /**
     * Estado para guardar y restaurar (una vista favorita): niveles,
     * grupos abiertos, medidas, orden y filtros.
     */
    estado() {
        const estado = JSON.parse(decodificador.decode(this.#ejecutar("estado")));
        estado.filtros = this.#filtros.map((c) => ({ ...c }));
        return estado;
    }

    /** Aplica un estado guardado. Sirve también con datos nuevos: compara por etiqueta. */
    restaurar(estado) {
        this.filtrar(estado.filtros ?? []);
        for (const [eje, clave] of [["f", "filas"], ["c", "columnas"]]) {
            const parte = estado[clave];
            if (!parte) continue;
            this.#asegurar(parte.niveles);
            this.#vista(clave, parte.niveles.join(","));
            const rutas = parte.abiertos.map((ruta) => ruta.join("\x1f"));
            this.#vista("podar", eje, rutas.length, ...rutas);
        }
        this.medidas(estado.medidas ?? []);
        // Restaurar deja la tabla como el estado: sin orden guardado, sin orden.
        const orden = estado.orden;
        if (orden) {
            try {
                return this.#vista("ordenar_ruta", orden.medida, orden.sentido, ...orden.columna);
            } catch {
                // La columna del orden ya no existe con estos datos: queda sin ordenar.
            }
        }
        return this.#vista("sin_orden");
    }
}
