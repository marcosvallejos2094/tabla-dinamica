/**
 * Banco de pruebas: peso descargado y tiempo para dibujar la misma tabla
 * dinámica con varias librerías web.
 *
 * Uso:
 *   node rendimiento/medir.mjs
 *   node rendimiento/medir.mjs --librerias=tabla_dinamica,pivottable --tamanos=10000 --corridas=3
 *
 * Con los valores por defecto (todas las librerías, 10.000/100.000/500.000
 * registros, 7 corridas) escribe rendimiento/resultados.json; con opciones
 * parciales escribe rendimiento/resultados_parcial.json.
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { cpus, totalmem, release, platform } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants as zlibConstantes, gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { abrirNavegador } from "./cdp.mjs";
import { RAIZ, servir } from "./servidor.mjs";

const AQUI = fileURLToPath(new URL(".", import.meta.url));

// Licencias: revisadas en el texto incluido en cada paquete y en la página
// oficial (ver README.md). Ninguna trae una cláusula que prohíba publicar
// benchmarks; las reservas se anotan igual.
const LIBRERIAS = [
    {
        id: "tabla_dinamica",
        nombre: "tabla-dinamica",
        pagina: "tabla_dinamica.html",
        paquetes: [],
        licencia: "Apache-2.0",
        publicable: true,
        reserva_licencia: null,
        notas: ["Empaquetado y minificado con esbuild desde ../dist (un JS con el núcleo WebAssembly embebido en base64 + un CSS)."],
    },
    {
        id: "tabla_dinamica_ligera",
        nombre: "tabla-dinamica (ligera)",
        pagina: "tabla_dinamica_ligera.html",
        paquetes: [],
        licencia: "Apache-2.0",
        publicable: true,
        reserva_licencia: null,
        notas: ["Versión «tabla-dinamica/ligera»: JS empaquetado y minificado con esbuild y el núcleo WebAssembly como archivo .wasm aparte."],
    },
    {
        id: "pivottable",
        nombre: "PivotTable.js ($.pivot)",
        pagina: "pivottable.html",
        paquetes: ["pivottable", "jquery"],
        licencia: "MIT",
        publicable: true,
        reserva_licencia: null,
        notas: ["$.pivot dibuja solo la tabla, sin la interfaz de arrastrar campos; no necesita jQuery UI.", "Año derivado por la librería con derivedAttributes (dentro del tiempo)."],
    },
    {
        id: "pivottable_ui",
        nombre: "PivotTable.js (pivotUI)",
        pagina: "pivottable_ui.html",
        paquetes: ["pivottable", "jquery", "jquery-ui"],
        licencia: "MIT",
        publicable: true,
        reserva_licencia: null,
        notas: ["pivotUI: la misma tabla con la interfaz de arrastrar campos (requiere jQuery UI)."],
    },
    {
        id: "perspective",
        nombre: "Perspective",
        pagina: "perspective.html",
        paquetes: ["@perspective-dev/viewer", "@perspective-dev/viewer-datagrid", "@perspective-dev/client", "@perspective-dev/server"],
        licencia: "Apache-2.0",
        publicable: true,
        reserva_licencia: null,
        notas: ["Bundles dist/cdn oficiales. El servidor WebAssembly arranca en un worker dentro del tiempo medido.", "Año derivado con la expresión bucket(\"fecha\", 'Y') (dentro del tiempo)."],
    },
];

// ---------------------------------------------------------------- opciones
const opciones = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => {
    const [clave, valor = "true"] = a.slice(2).split("=");
    return [clave, valor];
}));
const TAMANOS = (opciones.tamanos ?? "10000,100000,500000").split(",").map(Number);
const CORRIDAS = Number(opciones.corridas ?? 7);
const elegidas = opciones.librerias ? opciones.librerias.split(",") : LIBRERIAS.map((l) => l.id);
const completo = !opciones.librerias && !opciones.tamanos && !opciones.corridas;
const LIMITE_CORRIDA_MS = 240000;

// ---------------------------------------------------------------- utilidades
const mediana = (v) => {
    const o = [...v].sort((a, b) => a - b);
    const m = o.length >> 1;
    return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
};
const redondear = (x) => Math.round(x * 10) / 10;

function versionDe(paquete) {
    return JSON.parse(readFileSync(join(AQUI, "node_modules", paquete, "package.json"), "utf8")).version;
}

function comprimir(bytes) {
    return {
        crudo: bytes.length,
        gzip: gzipSync(bytes, { level: 9 }).length,
        brotli: brotliCompressSync(bytes, {
            params: { [zlibConstantes.BROTLI_PARAM_QUALITY]: 11, [zlibConstantes.BROTLI_PARAM_SIZE_HINT]: bytes.length },
        }).length,
    };
}

// Lo que es del banco y no de la librería no cuenta en el peso.
const esDelBanco = (ruta) => ruta.startsWith("rendimiento/paginas/") || ruta === "rendimiento/generador.mjs";

function datosMaquina(versionChrome) {
    const cpu = cpus();
    let modelo = cpu[0]?.model ?? "desconocido";
    try {
        modelo = execFileSync("lscpu", { encoding: "utf8" }).match(/Nombre del modelo:\s*(.+)|Model name:\s*(.+)/)?.slice(1).find(Boolean)?.trim() ?? modelo;
    } catch {}
    return {
        cpu: modelo,
        hilos: cpu.length,
        memoria_gb: Math.round(totalmem() / 1024 ** 3),
        sistema: `${platform()} ${release()}`,
        chrome: versionChrome,
        node: process.version,
        ventana: "1440x900, headless=new, --disable-gpu",
    };
}

/**
 * Peso de tabla-dinamica tal como está en dist/ (módulos sueltos sin
 * minificar), solo como referencia: el navegador del banco usa el bundle.
 */
function pesoDistSinEmpaquetar() {
    const dist = join(RAIZ, "dist");
    const archivos = readdirSync(dist, { recursive: true })
        .filter((f) => f.endsWith(".js") || f === "tabla_dinamica.css")
        .map((f) => ({ ruta: `dist/${f}`, ...comprimir(readFileSync(join(dist, f))) }));
    return archivos.reduce((t, a) => ({ crudo: t.crudo + a.crudo, gzip: t.gzip + a.gzip, brotli: t.brotli + a.brotli, archivos: t.archivos + 1 }), { crudo: 0, gzip: 0, brotli: 0, archivos: 0 });
}

// ---------------------------------------------------------------- una corrida
async function correrUna(navegador, base, libreria, n, registrarRed) {
    const pestana = await navegador.pestanaNueva();
    const pedidos = new Map();
    const errores = [];
    const dejar = pestana.escuchar((m) => {
        if (m.method === "Network.responseReceived") {
            pedidos.set(m.params.requestId, { url: m.params.response.url, estado: m.params.response.status, bytes: 0 });
        } else if (m.method === "Network.loadingFinished" && pedidos.has(m.params.requestId)) {
            pedidos.get(m.params.requestId).bytes = m.params.encodedDataLength;
        } else if (m.method === "Runtime.exceptionThrown") {
            errores.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
        }
    });
    try {
        await pestana.enviar("Network.enable");
        await pestana.enviar("Network.setCacheDisabled", { cacheDisabled: true });
        await pestana.enviar("Runtime.enable");
        await pestana.enviar("Page.enable");
        await pestana.enviar("Page.navigate", { url: `${base}/rendimiento/paginas/${libreria.pagina}` });
        await pestana.evaluar(`new Promise((ok, mal) => { const t0 = Date.now(); (function ver() { if (window.bancoListo) ok(true); else if (Date.now() - t0 > 60000) mal(new Error("la página no registró su adaptador")); else setTimeout(ver, 20); })(); })`, 70000);
        const preparado = await pestana.evaluar(`window.banco.preparar(${n})`);
        // Recolección de basura y un respiro antes de medir, para que no caiga adentro.
        await pestana.enviar("HeapProfiler.enable");
        await pestana.enviar("HeapProfiler.collectGarbage");
        await new Promise((r) => setTimeout(r, 300));
        const resultado = await pestana.evaluar("window.banco.correr()", LIMITE_CORRIDA_MS);
        if (registrarRed) {
            // Que terminen las descargas diferidas (fuentes, worker, wasm) antes de contar.
            await new Promise((r) => setTimeout(r, 1500));
            registrarRed([...pedidos.values()]);
        }
        return { ...resultado, bytesJson: preparado.bytesJson, erroresPagina: errores.slice(0, 5) };
    } catch (error) {
        return { error: String(error.message ?? error), erroresPagina: errores.slice(0, 5) };
    } finally {
        dejar();
        await pestana.cerrar();
    }
}

function calcularPeso(pedidos, base) {
    const archivos = [];
    const externos = [];
    const vistos = new Set();
    for (const p of pedidos) {
        if (p.url.startsWith("data:") || p.url.startsWith("blob:")) continue;
        if (!p.url.startsWith(base)) {
            externos.push({ url: p.url, estado: p.estado, bytes_transferidos: p.bytes });
            continue;
        }
        const ruta = decodeURIComponent(new URL(p.url).pathname).replace(/^\//, "");
        if (esDelBanco(ruta) || vistos.has(ruta) || p.estado !== 200) continue;
        vistos.add(ruta);
        archivos.push({ ruta, ...comprimir(readFileSync(join(RAIZ, ruta))) });
    }
    archivos.sort((a, b) => b.crudo - a.crudo);
    const total = archivos.reduce((t, a) => ({ crudo: t.crudo + a.crudo, gzip: t.gzip + a.gzip, brotli: t.brotli + a.brotli }), { crudo: 0, gzip: 0, brotli: 0 });
    return { total, archivos, externos };
}

// ---------------------------------------------------------------- principal
execFileSync(process.execPath, [join(AQUI, "construir.mjs")], { stdio: "inherit" });

const servidor = await servir(0);
const base = `http://127.0.0.1:${servidor.puerto}`;
const navegador = await abrirNavegador();
const versionChrome = navegador.version.Browser;
const versionPropia = JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8")).version;

const resultados = LIBRERIAS.filter((l) => elegidas.includes(l.id)).map((l) => ({
    id: l.id,
    nombre: l.nombre,
    versiones: l.id === "tabla_dinamica" ? { "tabla-dinamica": versionPropia } : Object.fromEntries(l.paquetes.map((p) => [p, versionDe(p)])),
    licencia: l.licencia,
    publicable: l.publicable,
    reserva_licencia: l.reserva_licencia,
    notas: l.notas,
    peso: null,
    tiempos: {},
}));

console.log(`Chrome ${versionChrome} · ${CORRIDAS} corridas · tamaños ${TAMANOS.join(", ")}`);
for (const n of TAMANOS) {
    const corridas = new Map(resultados.map((r) => [r.id, []]));
    // Rondas intercaladas: cada ronda pasa una vez por todas las librerías, así
    // la temperatura del equipo o un proceso de fondo no castiga a una sola.
    for (let ronda = 0; ronda < CORRIDAS; ronda++) {
        for (const r of resultados) {
            const libreria = LIBRERIAS.find((l) => l.id === r.id);
            const contarPeso = !r.peso;
            const resultado = await correrUna(navegador, base, libreria, n, contarPeso ? (pedidos) => { r.peso = calcularPeso(pedidos, base); } : null);
            corridas.get(r.id).push(resultado);
            const texto = resultado.error ? `ERROR ${resultado.error}` : `${resultado.ms.toFixed(1)} ms${resultado.valido ? "" : " (NO VÁLIDO)"}`;
            console.log(`n=${n} ronda ${ronda + 1} ${r.id}: ${texto}`);
        }
    }
    for (const r of resultados) {
        const lista = corridas.get(r.id);
        const buenas = lista.filter((c) => !c.error && c.valido).map((c) => c.ms);
        r.tiempos[n] = {
            corridas_ms: lista.map((c) => (c.error ? null : redondear(c.ms))),
            validas: buenas.length,
            mediana_ms: buenas.length ? redondear(mediana(buenas)) : null,
            min_ms: buenas.length ? redondear(Math.min(...buenas)) : null,
            max_ms: buenas.length ? redondear(Math.max(...buenas)) : null,
            bytes_json_datos: lista.find((c) => c.bytesJson)?.bytesJson ?? null,
            errores: [...new Set(lista.flatMap((c) => [c.error, ...(c.erroresPagina ?? [])]).filter(Boolean))].slice(0, 5),
            invalidas: lista.filter((c) => !c.error && !c.valido).length,
        };
    }
}

await navegador.cerrar();
servidor.cerrar();

for (const r of resultados) {
    const tiempos = Object.values(r.tiempos);
    r.tiempo_medido = tiempos.some((t) => t.validas > 0);
    r.motivo_sin_tiempo = r.tiempo_medido ? null : tiempos.flatMap((t) => t.errores)[0] ?? "sin corridas válidas";
    if (r.id === "tabla_dinamica") r.peso_dist_sin_empaquetar = pesoDistSinEmpaquetar();
}

const salida = {
    fecha: new Date().toISOString(),
    maquina: datosMaquina(versionChrome),
    metodo: {
        tamanos: TAMANOS,
        corridas: CORRIDAS,
        datos: "generador.mjs, semilla 20261128: { sucursal (7), categoria (5), pago (4), fecha AAAA-MM-DD 2025-01-01..2026-11-28, total entero 5000..250000 }",
        tabla: "filas sucursal > categoria (abiertas), columnas = año de la fecha, medida = suma de total",
        tiempo: "performance.now() desde que el arreglo de objetos ya está en memoria hasta que aparece en el DOM la celda con la suma de control (primera sucursal y categoría, 2025) y pasan dos requestAnimationFrame. Pestaña y contexto de navegación nuevos por corrida, caché desactivada, recolección de basura antes de medir. Reloj real (sin virtual time).",
        validacion: "Después de medir se comprueba también la celda de 2026; una corrida sin las dos celdas correctas no cuenta.",
        peso: "Archivos que el navegador pidió al servidor local durante la primera corrida (sin las páginas del banco ni el generador), comprimidos acá con gzip -9 y brotli calidad 11.",
    },
    librerias: resultados,
};

const archivo = join(AQUI, completo ? "resultados.json" : "resultados_parcial.json");
writeFileSync(archivo, JSON.stringify(salida, null, 2) + "\n");
console.log(`\nResultados en ${relative(process.cwd(), archivo)}`);
