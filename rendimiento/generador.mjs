/**
 * Generador determinista de los registros del banco de pruebas.
 * Con la misma semilla y la misma cantidad devuelve exactamente los mismos
 * datos en Node y en cualquier navegador, para que todas las librerías
 * reciban el mismo arreglo.
 */

export const SEMILLA = 20261128;

export const SUCURSALES = ["Asuncion", "Ciudad del Este", "Encarnacion", "Luque", "San Lorenzo", "Fernando de la Mora", "Lambare"];
export const CATEGORIAS = ["Bebidas", "Hamburguesas", "Postres", "Acompanamientos", "Combos"];
export const PAGOS = ["Efectivo", "Tarjeta", "Transferencia", "Billetera"];

// 2025-01-01 a 2026-11-28 inclusive, en días UTC (sin husos: la fecha es texto).
const INICIO_MS = Date.UTC(2025, 0, 1);
const DIAS = Math.round((Date.UTC(2026, 10, 28) - INICIO_MS) / 86400000) + 1;

/**
 * Mulberry32: PRNG de 32 bits, chico y reproducible.
 * @param {number} semilla
 * @returns {() => number} números en [0, 1)
 */
function crearAzar(semilla) {
    let estado = semilla >>> 0;
    return () => {
        estado = (estado + 0x6d2b79f5) >>> 0;
        let t = estado;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Las fechas posibles se arman una sola vez como texto «AAAA-MM-DD».
const FECHAS = Array.from({ length: DIAS }, (_, i) => new Date(INICIO_MS + i * 86400000).toISOString().slice(0, 10));

/**
 * Genera `cantidad` registros `{ sucursal, categoria, pago, fecha, total }`.
 * @param {number} cantidad
 * @param {number} [semilla]
 * @returns {Array<{sucursal: string, categoria: string, pago: string, fecha: string, total: number}>}
 */
export function generarDatos(cantidad, semilla = SEMILLA) {
    const azar = crearAzar(semilla);
    const elegir = (lista) => lista[Math.floor(azar() * lista.length)];
    const datos = new Array(cantidad);
    for (let i = 0; i < cantidad; i++) {
        datos[i] = {
            sucursal: elegir(SUCURSALES),
            categoria: elegir(CATEGORIAS),
            pago: elegir(PAGOS),
            fecha: FECHAS[Math.floor(azar() * DIAS)],
            // Entero entre 5.000 y 250.000 (guaraníes, sin decimales).
            total: 5000 + Math.floor(azar() * 245001),
        };
    }
    return datos;
}

/**
 * Suma de `total` por sucursal, categoría y año: sirve para comprobar que la
 * tabla dibujada muestra los números correctos.
 * @param {ReturnType<typeof generarDatos>} datos
 * @returns {Map<string, number>} clave «sucursal|categoria|anio»
 */
export function sumasEsperadas(datos) {
    const sumas = new Map();
    for (const r of datos) {
        const clave = `${r.sucursal}|${r.categoria}|${r.fecha.slice(0, 4)}`;
        sumas.set(clave, (sumas.get(clave) ?? 0) + r.total);
    }
    return sumas;
}
