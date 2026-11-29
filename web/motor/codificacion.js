/**
 * Lleva los datos de entrada a los arreglos que entiende el núcleo:
 * categorías por diccionario (con su orden y sus etiquetas) y números.
 */

import { CODIGO_NULO, tipoDe } from "./constantes.js";


/**
 * Lleva un valor de categoría a `{ clave, etiqueta, original, orden }`, o null
 * si está vacío. Acepta texto, número, `[id, nombre]` (como lo entrega un ERP)
 * y `{ id, etiqueta }` (también `nombre`, `name` o `display_name`).
 */
function normalizarCategoria(valor, tipo, opciones, booleanos) {
    if (valor === null || valor === undefined) return null;
    if (tipo === "booleano") {
        const si = Boolean(valor);
        return { clave: si ? "s" : "n", etiqueta: si ? booleanos.si : booleanos.no, original: si, orden: si ? 1 : 0 };
    }
    // false es «vacío» en todo lo que no sea booleano (así lo entregan los ERP).
    if (valor === false || valor === "") return null;
    if (Array.isArray(valor) && valor.length === 2) {
        return { clave: `i:${valor[0]}`, etiqueta: String(valor[1] ?? valor[0]), original: valor[0] };
    }
    if (typeof valor === "object") {
        const etiqueta = valor.etiqueta ?? valor.nombre ?? valor.name ?? valor.display_name ?? valor.id;
        return { clave: `i:${valor.id}`, etiqueta: String(etiqueta), original: valor.id };
    }
    if (tipo === "seleccion" && opciones) {
        const posicion = opciones.indice.get(valor);
        return {
            clave: `s:${valor}`,
            etiqueta: posicion === undefined ? String(valor) : opciones.etiquetas[posicion],
            original: valor,
            orden: posicion ?? opciones.etiquetas.length,
        };
    }
    return { clave: `t:${valor}`, etiqueta: String(valor), original: valor };
}

/**
 * Comparador alfabético por idioma. Crear un Intl.Collator cuesta varios
 * milisegundos: se crea uno por idioma y se reusa en cada campo y cada tabla.
 */
const coladores = new Map();
export function coladorPara(idioma) {
    let colador = coladores.get(idioma);
    if (!colador) {
        colador = new Intl.Collator(idioma, { numeric: true, sensitivity: "base" });
        coladores.set(idioma, colador);
    }
    return colador;
}

/**
 * Codifica un campo de categoría por diccionario. Ordena los grupos así:
 * booleanos No/Sí, selección en el orden de sus opciones y lo demás
 * alfabético; dos registros distintos con el mismo nombre se numeran «(2)».
 */
export function codificarCategoria(datos, nombre, definicion, booleanos = { si: "Sí", no: "No" }, idioma = "es") {
    const tipo = tipoDe(definicion);
    const multiple = tipo === "etiquetas" || definicion.multiple === true;
    const opciones = definicion.opciones
        ? {
              indice: new Map(definicion.opciones.map(([valor], i) => [valor, i])),
              etiquetas: definicion.opciones.map(([, etiqueta]) => String(etiqueta)),
          }
        : null;
    const entradas = new Map();
    // Valores de una sola categoría: se guarda un número provisorio por registro
    // (-1 = vacío) en lugar de la clave, y cada valor simple (texto, número,
    // booleano) se normaliza una sola vez: con 100 000 registros y pocos valores
    // distintos, evita crear 100 000 objetos y claves de texto.
    const provisorios = multiple ? null : new Int32Array(datos.length);
    const porRegistro = multiple ? new Array(datos.length) : null;
    const listaEntradas = [];
    const numeroDeClave = new Map();
    const numeroDeValorSimple = new Map();

    const registrar = (valor) => {
        const normal = normalizarCategoria(valor, tipo, opciones, booleanos);
        if (!normal) return null;
        if (!entradas.has(normal.clave)) entradas.set(normal.clave, normal);
        return normal.clave;
    };
    const numerar = (valor) => {
        const clave = registrar(valor);
        if (clave === null) return -1;
        let numero = numeroDeClave.get(clave);
        if (numero === undefined) {
            numero = listaEntradas.length;
            listaEntradas.push(clave);
            numeroDeClave.set(clave, numero);
        }
        return numero;
    };

    for (let i = 0; i < datos.length; i++) {
        const valor = datos[i][nombre];
        if (multiple) {
            const lista = Array.isArray(valor) ? valor : valor === null || valor === undefined || valor === false ? [] : [valor];
            porRegistro[i] = [...new Set(lista.map(registrar).filter((c) => c !== null))];
        } else if (valor !== null && typeof valor === "object") {
            // Relaciones ([id, nombre] u objeto): cada registro trae su propio objeto.
            provisorios[i] = numerar(valor);
        } else {
            let numero = numeroDeValorSimple.get(valor);
            if (numero === undefined) {
                numero = numerar(valor);
                numeroDeValorSimple.set(valor, numero);
            }
            provisorios[i] = numero;
        }
    }

    // El orden alfabético depende del idioma (en chino, por pinyin).
    const colador = coladorPara(idioma);
    const ordenadas = [...entradas.values()].sort((a, b) =>
        (a.orden ?? 0) - (b.orden ?? 0)
        || colador.compare(a.etiqueta, b.etiqueta)
        || colador.compare(String(a.original), String(b.original)));

    // Numerar homónimos para no mezclar dos registros que se llaman igual.
    const vistos = new Map();
    const etiquetas = ordenadas.map((entrada) => {
        const veces = (vistos.get(entrada.etiqueta) ?? 0) + 1;
        vistos.set(entrada.etiqueta, veces);
        const etiqueta = veces > 1 ? `${entrada.etiqueta} (${veces})` : entrada.etiqueta;
        // Esos caracteres separan partes en el protocolo con el núcleo.
        return etiqueta.replace(/[\0\t\x1e\x1f]/g, " ");
    });
    const codigoDe = new Map(ordenadas.map((entrada, i) => [entrada.clave, i]));
    const originales = ordenadas.map((entrada) => entrada.original);

    let codigos;
    let inicios = null;
    if (multiple) {
        inicios = new Uint32Array(datos.length + 1);
        const lista = [];
        for (let i = 0; i < datos.length; i++) {
            const propios = porRegistro[i].map((clave) => codigoDe.get(clave)).sort((a, b) => a - b);
            lista.push(...propios);
            inicios[i + 1] = lista.length;
        }
        codigos = Uint32Array.from(lista);
    } else {
        // Del número provisorio al código final (el de la posición ordenada).
        const finalDe = new Uint32Array(listaEntradas.length);
        for (let numero = 0; numero < listaEntradas.length; numero++) finalDe[numero] = codigoDe.get(listaEntradas[numero]);
        codigos = new Uint32Array(datos.length);
        for (let i = 0; i < datos.length; i++) {
            const numero = provisorios[i];
            codigos[i] = numero < 0 ? CODIGO_NULO : finalDe[numero];
        }
    }
    return { codigos, inicios, etiquetas, originales };
}

export function leerNumeros(datos, nombre, definicion) {
    const valores = new Float64Array(datos.length);
    const { campoMoneda, tasas } = definicion;
    for (let i = 0; i < datos.length; i++) {
        const valor = datos[i][nombre];
        let numero = valor === null || valor === undefined || valor === false || valor === "" ? NaN : Number(valor);
        if (campoMoneda && !Number.isNaN(numero)) {
            // Conversión a una sola moneda con la tasa de cada registro.
            let moneda = datos[i][campoMoneda];
            if (Array.isArray(moneda)) moneda = moneda[1];
            else if (moneda && typeof moneda === "object") moneda = moneda.nombre ?? moneda.name ?? moneda.id;
            const tasa = moneda === null || moneda === undefined || moneda === false ? 1 : tasas?.[moneda];
            if (tasa === undefined) {
                throw new Error(`Falta la tasa de «${moneda}» para convertir «${nombre}».`);
            }
            numero *= tasa;
        }
        valores[i] = numero;
    }
    return valores;
}
