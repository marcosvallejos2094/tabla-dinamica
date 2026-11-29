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
    #filtros = [];
    #textos = textosPara();
    #idioma = "es";

    /**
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

    #cargar(datos, zonaHoraria) {
        const exp = this.#exportes;
        const cantidad = datos.length;
        exp.iniciar(cantidad);

        for (const [nombre, definicion] of Object.entries(this.#campos)) {
            const etiqueta = definicion.etiqueta ?? nombre;
            const nombreBytes = codificador.encode(`${nombre}\0${etiqueta}`);
            const tipo = tipoDe(definicion);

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
                this.#relojLocal ??= crearRelojLocal(zonaHoraria);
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
            } else {
                throw new Error(`Tipo de campo desconocido en «${nombre}»: ${tipo}.`);
            }
        }
        // El núcleo dibuja total, vacío, meses y modos en el idioma pedido.
        this.ejecutar("textos", ...paresNucleo(this.#textos.nucleo));
    }

    /**
     * Ejecuta un comando del núcleo y devuelve sus bytes.
     * @param {...(string|number)} partes
     * @returns {Uint8Array}
     */
    ejecutar(...partes) {
        const comando = codificador.encode(partes.join("\t"));
        return this.#llamar((p) => this.#exportes.ejecutar(p, comando.byteLength), comando);
    }

    #vista(...partes) {
        return JSON.parse(decodificador.decode(this.ejecutar(...partes)));
    }

    /** @returns {Vista} */
    tabla() {
        return this.#vista("tabla");
    }

    /** Niveles de filas, p. ej. `["sucursal", "fecha:mes"]`. Abre todo. */
    filas(niveles = []) {
        return this.#vista("filas", niveles.join(","));
    }

    columnas(niveles = []) {
        return this.#vista("columnas", niveles.join(","));
    }

    /**
     * Medidas: campos numéricos, `__recuento` o campos de categoría (cuentan
     * distintos), con `:modo` opcional para «mostrar como» (`total:pct_total`).
     */
    medidas(nombres = []) {
        return this.#vista("medidas", nombres.join(","));
    }

    /**
     * Fija filas, columnas, medidas y (opcional) el orden inicial con un solo
     * cálculo. Da lo mismo que llamar a `filas`, `columnas`, `medidas` y
     * `ordenar(0, …)` seguidos, pero calcula la tabla una vez en vez de cuatro.
     * @param {{ filas?: string[], columnas?: string[], medidas?: string[], orden?: [string, ("asc"|"desc")?] }} configuracion
     */
    configurar({ filas = [], columnas = [], medidas = [], orden } = {}) {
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
        const filtros = JSON.parse(decodificador.decode(this.ejecutar("filtro", nodoFila, nodoColumna)));
        return filtros.map(({ codigo, ...filtro }) => {
            if (codigo === undefined) return filtro;
            const originales = this.#originales.get(filtro.campo);
            return { ...filtro, valor: codigo === null ? null : originales[codigo] };
        });
    }

    /** Bytes de un `.xlsx` con la tabla tal como se ve. */
    xlsx(titulo = "") {
        return this.ejecutar("xlsx", String(titulo).replaceAll("\t", " "));
    }

    /**
     * Valores posibles de un campo de categoría, en el orden de los grupos:
     * `[{ etiqueta, valor }]`, donde `valor` es el original.
     */
    valoresDe(campo) {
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
        return `${filtro.campo}|rango|${desde}|${hasta}`;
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
        const estado = JSON.parse(decodificador.decode(this.ejecutar("estado")));
        estado.filtros = this.#filtros.map((c) => ({ ...c }));
        return estado;
    }

    /** Aplica un estado guardado. Sirve también con datos nuevos: compara por etiqueta. */
    restaurar(estado) {
        this.filtrar(estado.filtros ?? []);
        for (const [eje, clave] of [["f", "filas"], ["c", "columnas"]]) {
            const parte = estado[clave];
            if (!parte) continue;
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
