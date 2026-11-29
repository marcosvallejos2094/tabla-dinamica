/** Piezas chicas del componente: íconos propios, escape de HTML y lectura de atributos. */

export const ICONOS = {
    mas: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M5.5 8h5M8 5.5v5"/></svg>',
    menos: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M5.5 8h5"/></svg>',
    flecha: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>',
    invertir: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 5h10M10 2.5 12.5 5 10 7.5M13.5 11h-10M6 8.5 3.5 11 6 13.5"/></svg>',
    expandir: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12M6 4l2-2 2 2M6 12l2 2 2-2M4 6 2 8l2 2M12 6l2 2-2 2"/></svg>',
    descargar: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10"/></svg>',
    tilde: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg>',
    filtro: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11L9.5 8.5v4l-3 1.5v-5.5z"/></svg>',
    cerrar: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 4.5 7 7M11.5 4.5l-7 7"/></svg>',
    volver: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 3.5 5 8l4.5 4.5"/></svg>',
    submenu: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 3.5 11 8l-4.5 4.5"/></svg>',
};

/**
 * Reemplaza íconos por los del proyecto (SVG en texto). Se llama antes de
 * crear las tablas. Conviene usar `stroke="currentColor"` o `fill="currentColor"`
 * para que tomen el color del tema.
 * @param {Partial<typeof ICONOS>} iconos
 */
export function personalizarIconos(iconos) {
    for (const [nombre, svg] of Object.entries(iconos)) {
        if (!(nombre in ICONOS)) {
            throw new Error(`Ícono desconocido: «${nombre}». Disponibles: ${Object.keys(ICONOS).join(", ")}.`);
        }
        ICONOS[nombre] = String(svg);
    }
}

export function escapar(texto) {
    return String(texto)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

/** Lista separada por comas de un atributo, o `null` si no está. */
export function listaAtributo(elemento, nombre) {
    const valor = elemento.getAttribute(nombre);
    if (valor === null) return null;
    return valor.split(",").map((t) => t.trim()).filter(Boolean);
}

/** Medida de orden inicial, p. ej. `"total desc"` → `["total", "desc"]`. */
export function leerOrden(texto) {
    if (!texto) return null;
    const [medida, sentido = "asc"] = texto.trim().split(/\s+/);
    return medida ? [medida, sentido === "desc" ? "desc" : "asc"] : null;
}
