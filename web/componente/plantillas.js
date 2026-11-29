/**
 * HTML del componente como funciones puras: reciben datos y devuelven texto.
 * El estado y los eventos viven en `elemento.js`. `t` son los textos del
 * idioma en uso (ver `idiomas.js`).
 */

import {
    MEDIDA_RECUENTO, MODOS, PERIODOS, PERIODOS_CON_HORA, TIPOS_AGRUPABLES, TIPOS_CATEGORIA, esMedida, tipoDe,
} from "../motor/constantes.js";
import { rellenar } from "../idiomas.js";
import { claveDe } from "./medidas.js";
import { ICONOS, escapar } from "./utilidades.js";

/** A partir de cuántos valores el panel de filtro trae buscador. */
const VALORES_CON_BUSCADOR = 8;

/** Barra de acciones; se vuelve a dibujar si cambia el idioma. */
export function htmlBarra(t) {
    const icono = (accion, texto, svg) =>
        `<button type="button" class="tdin-boton tdin-icono" data-accion="${accion}" title="${escapar(texto)}" aria-label="${escapar(texto)}" disabled>${svg}</button>`;
    return `<div class="tdin-barra" role="toolbar" aria-label="${escapar(t.acciones)}">
            <button type="button" class="tdin-boton tdin-principal" data-accion="medidas" aria-haspopup="menu" aria-expanded="false">
                ${escapar(t.medidas)} ${ICONOS.flecha}
            </button>
            <button type="button" class="tdin-boton" data-accion="filtros" aria-haspopup="menu" aria-expanded="false">
                ${ICONOS.filtro} ${escapar(t.filtros)}
            </button>
            <div class="tdin-grupo">
                ${icono("invertir", t.invertir, ICONOS.invertir)}
                ${icono("expandir", t.expandir, ICONOS.expandir)}
                ${icono("descargar", t.descargar, ICONOS.descargar)}
            </div>
        </div>`;
}

export function htmlEsqueleto(t) {
    return `
        ${htmlBarra(t)}
        <div class="tdin-chips" hidden></div>
        <div class="tdin-contenedor"></div>
        <div class="tdin-menu" role="menu" hidden></div>
        <div class="tdin-menu tdin-submenu" role="menu" hidden></div>`;
}

function htmlCeldaGrupo(eje, datos, atributos = "") {
    const abierto = !datos.hoja;
    const clase = abierto ? "tdin-abierto" : "tdin-cerrado";
    const titulo = datos.campo ? ` title="${escapar(datos.campo)}"` : "";
    return `<th class="tdin-grupo-celda ${clase}" tabindex="0" data-eje="${eje}" data-nodo="${datos.nodo}" data-hoja="${datos.hoja}" data-plegado="${datos.plegado}" aria-expanded="${abierto}"${titulo}${atributos}>`
        + `<span class="tdin-signo">${abierto ? ICONOS.menos : ICONOS.mas}</span>${escapar(datos.titulo)}</th>`;
}

/**
 * Con un modo («Venta (% del total)»), el modo va en un segundo renglón chico
 * para que la columna no se ensanche. Sin modo, el título queda como siempre.
 */
function htmlTituloMedida(celda) {
    const corte = celda.titulo.lastIndexOf(" (");
    if (!celda.medida.includes(":") || corte < 0 || !celda.titulo.endsWith(")")) {
        return escapar(celda.titulo);
    }
    const nombre = celda.titulo.slice(0, corte);
    const modo = celda.titulo.slice(corte + 2, -1);
    return `${escapar(nombre)}<span class="tdin-modo">${escapar(modo)}</span>`;
}

/** Tabla completa. `formatos[i]` formatea la columna de valores `i`. */
export function htmlTabla(vista, formatos, enlazable) {
    let html = `<table class="tdin-tabla${enlazable ? " tdin-enlazable" : ""}"><thead>`;
    for (const fila of vista.encabezados) {
        html += "<tr>";
        for (const celda of fila) {
            const extension = ` colspan="${celda.ancho ?? 1}" rowspan="${celda.alto ?? 1}"`;
            if (celda.tipo === "vacia") {
                if (celda.ancho > 0) html += `<th class="tdin-vacia"${extension}></th>`;
            } else if (celda.tipo === "grupo") {
                if (celda.ancho > 0) html += htmlCeldaGrupo("c", celda, extension);
            } else {
                const orden = celda.orden ? ` tdin-orden-${celda.orden}` : "";
                const aria = celda.orden === "asc" ? "ascending" : celda.orden === "desc" ? "descending" : "none";
                html += `<th class="tdin-medida${orden}" tabindex="0" data-nodo="${celda.nodo}" data-medida="${escapar(celda.medida)}" aria-sort="${aria}">${htmlTituloMedida(celda)}</th>`;
            }
        }
        html += "</tr>";
    }
    html += "</thead><tbody>";
    for (const fila of vista.filas) {
        // La sangría sale de data-nivel y la hoja de estilos (no de un style=""),
        // para funcionar con políticas de seguridad (CSP) estrictas.
        html += `<tr>${htmlCeldaGrupo("f", fila, ` data-nivel="${fila.nivel}"`)}`;
        fila.valores.forEach((valor, i) => {
            const columna = vista.columnas[i];
            const clases = ["tdin-valor"];
            if (fila.nivel === 0 || columna.nodo === 0) clases.push("tdin-total");
            if (valor === null) clases.push("tdin-nada");
            const texto = valor === null ? "" : formatos[i].format(valor);
            // Abreviado: el valor exacto queda a mano al pasar el mouse.
            const exacto = valor !== null && formatos[i].completo ? ` title="${escapar(formatos[i].completo(valor))}"` : "";
            html += `<td class="${clases.join(" ")}" data-fila="${fila.nodo}" data-columna="${i}"${exacto}>${texto}</td>`;
        });
        html += "</tr>";
    }
    return `${html}</tbody></table>`;
}

/** Aviso cuando no hay tabla que mostrar, o `null` si sí la hay. */
export function textoSinTabla(vista, t) {
    if (vista.registros === 0) {
        return vista.totalRegistros > 0 ? t.sinCoincidencias : t.sinDatos;
    }
    return vista.medidas.length === 0 ? t.sinMedidas : null;
}

/** Texto corto de un filtro para su chip: «Centro, Norte y 2 más», «desde 2026-01-01». */
export function describirFiltro(filtro, valoresPosibles, t) {
    if (filtro.valores !== undefined || filtro.incluirVacio) {
        const nombres = (filtro.valores ?? []).map((valor) => {
            const encontrado = valoresPosibles.find((e) => String(e.valor) === String(valor));
            return encontrado ? encontrado.etiqueta : String(valor);
        });
        if (filtro.incluirVacio) nombres.push(t.ninguno);
        if (nombres.length <= 3) return nombres.join(", ");
        return rellenar(t.yMas, { lista: nombres.slice(0, 3).join(", "), n: nombres.length - 3 });
    }
    const desde = filtro.desde ?? "";
    const hasta = filtro.hasta ?? "";
    if (desde !== "" && hasta !== "") return `${desde} – ${hasta}`;
    return desde !== "" ? rellenar(t.desdeValor, { valor: desde }) : rellenar(t.hastaValor, { valor: hasta });
}

/** Chips de los filtros activos, con el botón para quitar cada uno. */
export function htmlChips(filtros, motor, t) {
    return filtros.map((filtro) => {
        const nombre = motor.campos[filtro.campo]?.etiqueta ?? filtro.campo;
        const etiqueta = escapar(nombre);
        const descripcion = escapar(describirFiltro(filtro, motor.valoresDe(filtro.campo), t));
        const quitar = escapar(rellenar(t.quitarFiltro, { campo: nombre }));
        return `<span class="tdin-chip"><span><b>${etiqueta}</b> ${descripcion}</span>`
            + `<button type="button" class="tdin-chip-quitar" data-filtro-quitar="${escapar(filtro.campo)}" aria-label="${quitar}">${ICONOS.cerrar}</button></span>`;
    }).join("");
}

function htmlCasilla(marcada, atributos, etiqueta) {
    return `<button type="button" class="tdin-opcion" role="menuitemcheckbox" aria-checked="${marcada}" ${atributos}>`
        + `<span class="tdin-tilde">${marcada ? ICONOS.tilde : ""}</span>${escapar(etiqueta)}</button>`;
}

function etiquetaMedida(campos, nombre, t) {
    return nombre === MEDIDA_RECUENTO ? t.recuento : campos[nombre]?.etiqueta ?? nombre;
}

/**
 * Menú de medidas: alfabético, con «Recuento» al final. Debajo,
 * «Mostrar como» con un submenú por cada medida activa (`activas`, en orden).
 */
export function htmlMenuMedidas(campos, activas, idioma, t) {
    const marcadas = new Set(activas);
    const medidas = Object.entries(campos)
        .filter(([, d]) => esMedida(d))
        .map(([nombre]) => [nombre, etiquetaMedida(campos, nombre, t)])
        .sort((a, b) => a[1].localeCompare(b[1], idioma));
    let html = medidas
        .map(([nombre, etiqueta]) => htmlCasilla(marcadas.has(nombre), `data-medida-alternar="${escapar(nombre)}"`, etiqueta))
        .join("");
    if (html) html += '<hr class="tdin-separador">';
    html += htmlCasilla(marcadas.has(MEDIDA_RECUENTO), `data-medida-alternar="${MEDIDA_RECUENTO}"`, t.recuento);
    if (activas.length === 0) return html;
    html += `<hr class="tdin-separador"><div class="tdin-subtitulo" role="presentation">${escapar(t.mostrarComo)}</div>`;
    for (const nombre of activas) {
        html += `<button type="button" class="tdin-opcion tdin-con-submenu" role="menuitem" aria-haspopup="menu" aria-expanded="false" data-submenu="medida:${escapar(nombre)}">`
            + `<span>${escapar(etiquetaMedida(campos, nombre, t))}</span>${ICONOS.submenu}</button>`;
    }
    return html;
}

/** Submenú de modos de una medida; `claves` son las columnas activas. Se pueden marcar varios. */
export function htmlSubmenuModos(nombre, claves, t) {
    const activas = new Set(claves);
    let html = "";
    let grupoAnterior = null;
    for (const [modo, texto, grupo] of MODOS) {
        if (grupoAnterior !== null && grupo !== grupoAnterior) html += '<hr class="tdin-separador">';
        grupoAnterior = grupo;
        const etiqueta = t.modos[modo] ?? texto;
        html += htmlCasilla(activas.has(claveDe(nombre, modo)), `data-modo-medida="${escapar(nombre)}" data-modo="${modo}"`, etiqueta);
    }
    return html;
}

/**
 * Campos para agrupar una hoja. Cada fecha es un solo ítem que
 * abre un submenú con sus períodos, en vez de una lista plana.
 */
export function htmlMenuAgrupar(campos, t) {
    let html = "";
    for (const [nombre, definicion] of Object.entries(campos)) {
        const tipo = tipoDe(definicion);
        if (!TIPOS_AGRUPABLES.has(tipo) || definicion.agrupable === false) continue;
        const etiqueta = escapar(definicion.etiqueta ?? nombre);
        if (tipo === "fecha" || tipo === "fechahora") {
            html += `<button type="button" class="tdin-opcion tdin-con-submenu" role="menuitem" aria-haspopup="menu" aria-expanded="false" data-submenu="${escapar(nombre)}">`
                + `<span>${etiqueta}</span>${ICONOS.submenu}</button>`;
        } else {
            html += `<button type="button" class="tdin-opcion" role="menuitem" data-agrupar="${escapar(nombre)}">${etiqueta}</button>`;
        }
    }
    return html || `<p class="tdin-aviso">${escapar(t.sinCamposAgrupar)}</p>`;
}

/** Submenú de períodos de una fecha, con una línea entre la línea de tiempo y las partes. */
export function htmlSubmenuPeriodos(nombre, tipo, t) {
    const periodos = tipo === "fechahora" ? PERIODOS_CON_HORA : PERIODOS;
    let html = "";
    let grupoAnterior = null;
    for (const [periodo, texto, grupo] of periodos) {
        if (grupoAnterior !== null && grupo !== grupoAnterior) html += '<hr class="tdin-separador">';
        grupoAnterior = grupo;
        const etiqueta = escapar(t.periodos[periodo] ?? texto);
        html += `<button type="button" class="tdin-opcion" role="menuitem" data-agrupar="${escapar(nombre)}:${periodo}">${etiqueta}</button>`;
    }
    return html;
}

/** Primer paso del menú de filtros: qué campo filtrar (con tilde si ya tiene filtro). */
export function htmlCamposFiltro(campos, filtros, t) {
    const activos = new Set(filtros.map((f) => f.campo));
    let html = "";
    for (const [nombre, definicion] of Object.entries(campos)) {
        const tipo = tipoDe(definicion);
        if (!TIPOS_AGRUPABLES.has(tipo) && tipo !== "numero") continue;
        html += `<button type="button" class="tdin-opcion" role="menuitem" data-filtro-campo="${escapar(nombre)}">`
            + `<span class="tdin-tilde">${activos.has(nombre) ? ICONOS.tilde : ""}</span>${escapar(definicion.etiqueta ?? nombre)}</button>`;
    }
    return html || `<p class="tdin-aviso">${escapar(t.sinCamposFiltrar)}</p>`;
}

/**
 * Panel de un campo: casillas con buscador para categorías, o desde/hasta
 * para fechas, fecha y hora y números.
 */
export function htmlPanelFiltro({ campo, definicion, actual, valores, busqueda, idioma, t }) {
    const tipo = tipoDe(definicion);
    let html = `<button type="button" class="tdin-opcion tdin-volver" data-filtro-volver>${ICONOS.volver}${escapar(definicion.etiqueta ?? campo)}</button><hr class="tdin-separador">`;
    if (TIPOS_CATEGORIA.has(tipo)) {
        const elegidos = new Set((actual?.valores ?? []).map(String));
        if (valores.length > VALORES_CON_BUSCADOR) {
            html += `<input type="search" class="tdin-buscador" placeholder="${escapar(t.buscar)}" aria-label="${escapar(t.buscarValores)}" value="${escapar(busqueda)}">`;
        }
        const texto = busqueda.trim().toLocaleLowerCase(idioma);
        valores.forEach(({ etiqueta, valor }, i) => {
            const oculto = texto && !etiqueta.toLocaleLowerCase(idioma).includes(texto) ? " hidden" : "";
            html += htmlCasilla(elegidos.has(String(valor)), `data-filtro-valor="${i}"${oculto}`, etiqueta);
        });
        return html + htmlCasilla(Boolean(actual?.incluirVacio), 'data-filtro-valor="vacio"', t.ninguno);
    }
    const tipoEntrada = tipo === "fecha" ? "date" : tipo === "fechahora" ? "datetime-local" : "number";
    const paso = tipoEntrada === "number" ? ' step="any"' : "";
    return `${html}<div class="tdin-rango">
        <label>${escapar(t.desde)}<input type="${tipoEntrada}"${paso} data-filtro-desde value="${escapar(actual?.desde ?? "")}"></label>
        <label>${escapar(t.hasta)}<input type="${tipoEntrada}"${paso} data-filtro-hasta value="${escapar(actual?.hasta ?? "")}"></label>
        <button type="button" class="tdin-boton tdin-principal" data-filtro-aplicar>${escapar(t.aplicar)}</button>
    </div>`;
}
