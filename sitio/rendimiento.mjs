// Sección «Medido, no prometido»: peso y tiempo de dibujo contra otras tablas
// dinámicas de código abierto. Los números salen tal cual de
// rendimiento/resultados.json (los genera `node rendimiento/medir.mjs`).

import { REPO } from "./iconos.mjs";
import { escapar } from "./partes.mjs";

const TAMANIOS = ["10000", "100000", "500000"];
const TAMANIO_INICIAL = "100000";

/** Nombre visible de cada librería; la variante de PivotTable.js va aclarada abajo. */
function nombreDe(libreria, k) {
    if (libreria.id === "tabla_dinamica") return ["tabla-dinamica", k.incluido];
    if (libreria.id === "tabla_dinamica_ligera") return ["tabla-dinamica", k.ligera];
    if (libreria.id === "pivottable") return ["PivotTable.js", k.solo_tabla];
    if (libreria.id === "pivottable_ui") return ["PivotTable.js", k.con_interfaz];
    return [libreria.nombre, ""];
}

/** Cada paquete medido, una sola vez («pivottable 2.23.0 · jquery 3.8.0 · …»). */
function versionesDe(librerias) {
    const unicas = new Map();
    for (const libreria of librerias) {
        for (const [paquete, version] of Object.entries(libreria.versiones)) unicas.set(paquete, version);
    }
    return [...unicas].map(([paquete, version]) => `${paquete} ${version}`).join(" · ");
}

/**
 * Una barra por librería. `valores` es `{ clave: número }`; la barra arranca con
 * el de `inicial` y sitio.js la cambia al elegir otro tamaño.
 */
function barra(libreria, k, valores, inicial, formatear, maximo) {
    const [nombre, aclaracion] = nombreDe(libreria, k);
    const propia = libreria.id.startsWith("tabla_dinamica");
    const datos = Object.entries(valores).map(([clave, valor]) => ` data-v${clave}="${valor}"`).join("");
    const ancho = (valores[inicial] / maximo[inicial]) * 100;
    return `<li class="barra${propia ? " propia" : ""}"${datos}>
                        <span class="barra-nombre"><b>${escapar(nombre)}</b>${aclaracion ? ` <small>${escapar(aclaracion)}</small>` : ""}</span>
                        <span class="barra-pista"><span class="barra-relleno" style="--ancho:${ancho.toFixed(2)}%"></span></span>
                        <span class="barra-valor">${escapar(formatear(valores[inicial]))}</span>
                    </li>`;
}

export function seccionRendimiento(k, resultados, locale) {
    if (!resultados) return "";
    const librerias = resultados.librerias.filter((l) => l.publicable && l.tiempo_medido);
    const kb = (bytes) => `${(bytes / 1000).toLocaleString(locale, { maximumFractionDigits: bytes < 100000 ? 1 : 0 })} KB`;
    const ms = (valor) => `${valor.toLocaleString(locale, { maximumFractionDigits: 0 })} ms`;
    const fila = (n) => escapar(k.registros.replace("{n}", Number(n).toLocaleString(locale)));

    // Escala por gráfico: la barra más larga es la librería más pesada o más lenta.
    const maximoPeso = { peso: Math.max(...librerias.map((l) => l.peso.total.gzip)) };
    const maximoTiempo = Object.fromEntries(TAMANIOS.map((n) => [n, Math.max(...librerias.map((l) => l.tiempos[n].mediana_ms))]));

    const barrasPeso = librerias.map((l) => barra(l, k, { peso: l.peso.total.gzip }, "peso", kb, maximoPeso)).join("");
    const barrasTiempo = librerias.map((l) =>
        barra(l, k, Object.fromEntries(TAMANIOS.map((n) => [n, l.tiempos[n].mediana_ms])), TAMANIO_INICIAL, ms, maximoTiempo)).join("");
    const selector = TAMANIOS.map((n) =>
        `<button type="button" data-tamanio="${n}" aria-pressed="${n === TAMANIO_INICIAL}">${fila(n)}</button>`).join("");

    const fecha = new Date(resultados.fecha).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "America/Asuncion" });
    const cpu = resultados.maquina.cpu.replace(/^\d+th Gen /, "").replace(/\(R\)|\(TM\)/g, "").replace(/\s+/g, " ").trim();
    const navegador = resultados.maquina.chrome.replace("/", " ").replace(/^(Chrome \d+)\..*$/, "$1");
    const nota = k.nota.replace("{fecha}", fecha).replace("{cpu}", cpu).replace("{navegador}", navegador)
        .replace("{corridas}", resultados.metodo.corridas);
    const versiones = versionesDe(librerias);

    return `
            <section id="rendimiento" data-rendimiento data-locale="${escapar(locale)}">
                <h2>${escapar(k.titulo)}</h2>
                <p class="bajada">${escapar(k.bajada)}</p>
                <div class="graficos">
                    <figure class="grafico">
                        <figcaption>${escapar(k.peso)} <small>${escapar(k.menos)}</small></figcaption>
                        <ul class="barras">${barrasPeso}</ul>
                    </figure>
                    <figure class="grafico" data-grafico-tiempo>
                        <figcaption>${escapar(k.tiempo)} <small>${escapar(k.menos)}</small></figcaption>
                        <div class="segmentado selector-tamanio" role="group" aria-label="${escapar(k.tiempo)}">${selector}</div>
                        <ul class="barras">${barrasTiempo}</ul>
                    </figure>
                </div>
                <p class="texto-suave nota-chica">${escapar(nota)} <span class="versiones">${escapar(versiones)}</span></p>
                <p class="nota-chica"><a href="${REPO}/tree/main/rendimiento" target="_blank" rel="noopener">${escapar(k.como)}</a></p>
            </section>`;
}
