/**
 * Listas de medidas activas. Cada columna se identifica por su clave:
 * `total` (el valor) o `total:pct_total` (la misma medida con otro modo).
 * Funciones puras: reciben la lista actual y devuelven la siguiente.
 */

export function nombreDeClave(clave) {
    return clave.split(":")[0];
}

export function claveDe(nombre, modo) {
    return modo === "valor" ? nombre : `${nombre}:${modo}`;
}

/** Nombres de medida activos, sin repetir, en el orden de las columnas. */
export function nombresActivos(claves) {
    return [...new Set(claves.map(nombreDeClave))];
}

/** Desde el menú de Medidas: si la medida está (con cualquier modo) se quita entera; si no, se agrega su valor. */
export function alternarMedida(claves, nombre) {
    const esta = claves.some((c) => nombreDeClave(c) === nombre);
    return esta ? claves.filter((c) => nombreDeClave(c) !== nombre) : [...claves, nombre];
}

/** Agrega o quita un modo de una medida; lo agregado va junto a sus otras columnas. */
export function alternarModo(claves, nombre, modo) {
    const clave = claveDe(nombre, modo);
    if (claves.includes(clave)) return claves.filter((c) => c !== clave);
    const ultima = claves.findLastIndex((c) => nombreDeClave(c) === nombre);
    const siguientes = [...claves];
    siguientes.splice(ultima + 1, 0, clave);
    return siguientes;
}
