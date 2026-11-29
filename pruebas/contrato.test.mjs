// Contrato: lo que la librería ya hace no puede cambiar al agregar funciones.
// Compara la salida actual contra referencias guardadas en pruebas/contrato/.
// Se permite que la salida tenga claves NUEVAS; no que cambie o falte algo.
// Para regenerar a propósito: CONTRATO_REGENERAR=1 node --test pruebas/contrato.test.mjs

import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";

import { MEDIDA_RECUENTO, MotorTabla } from "../dist/tabla_dinamica.js";

const CARPETA = new URL("./contrato/", import.meta.url);
const REGENERAR = process.env.CONTRATO_REGENERAR === "1";

function aleatorio(semilla) {
    return () => {
        semilla = (semilla * 1664525 + 1013904223) >>> 0;
        return semilla / 2 ** 32;
    };
}

function datos() {
    const azar = aleatorio(2026);
    const elegir = (lista) => lista[Math.floor(azar() * lista.length)];
    const filas = [];
    for (let i = 0; i < 3000; i++) {
        const mes = 1 + Math.floor(azar() * 12);
        const dia = 1 + Math.floor(azar() * 28);
        const anio = azar() < 0.5 ? 2025 : 2026;
        const fecha = `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
        filas.push({
            sucursal: elegir(["Centro", "Norte", "Sur", "Puerto", null]),
            cliente: azar() < 0.1 ? false : elegir([[1, "Ana"], [2, "Beto"], [3, "Ana"], [4, "Carla"]]),
            pagado: azar() < 0.7,
            estado: elegir(["borrador", "hecho", "anulado"]),
            etiquetas: [[1, "Delivery"], [2, "Promo"]].filter(() => azar() < 0.4),
            fecha: azar() < 0.02 ? null : fecha,
            momento: `${fecha}T${String(Math.floor(azar() * 24)).padStart(2, "0")}:15:00Z`,
            monto: azar() < 0.05 ? null : Math.round(azar() * 100000),
            cantidad: 1 + Math.floor(azar() * 5),
        });
    }
    return filas;
}

const CAMPOS = {
    sucursal: { etiqueta: "Sucursal" },
    cliente: { tipo: "relacion", etiqueta: "Cliente" },
    pagado: { tipo: "booleano" },
    estado: { tipo: "seleccion", opciones: [["borrador", "Borrador"], ["hecho", "Hecho"], ["anulado", "Anulado"]] },
    etiquetas: { tipo: "etiquetas" },
    fecha: { tipo: "fecha" },
    momento: { tipo: "fechahora" },
    monto: { tipo: "numero", decimales: 0 },
    cantidad: { tipo: "numero", agregador: "promedio" },
};

/** Cada caso arma una vista con la API pública y devuelve lo que se compara. */
const CASOS = {
    basica: (m) => {
        m.filas(["sucursal"]);
        return m.medidas(["monto", MEDIDA_RECUENTO]);
    },
    dos_ejes_y_fechas: (m) => {
        m.filas(["sucursal", "fecha:trimestre"]);
        m.columnas(["fecha:anio"]);
        return m.medidas(["monto", "cantidad"]);
    },
    tipos_reales: (m) => {
        m.filas(["cliente", "estado"]);
        m.columnas(["pagado"]);
        return m.medidas(["cliente", MEDIDA_RECUENTO]);
    },
    etiquetas_y_hora: (m) => {
        m.filas(["etiquetas"]);
        m.columnas(["momento:hora"]);
        return m.medidas(["monto"]);
    },
    abrir_cerrar_ordenar: (m) => {
        let vista = m.filas(["sucursal", "cliente"]);
        m.medidas(["monto"]);
        const centro = vista.filas.find((f) => f.titulo === "Centro");
        m.cerrar("f", centro.nodo);
        vista = m.agrupar("c", 0, "fecha:numero_mes");
        vista = m.ordenar(0, "monto", "desc");
        return { vista: m.ordenar(0, "monto"), estado: m.estado() };
    },
    filtros_y_celda: (m) => {
        m.filas(["sucursal"]);
        m.columnas(["fecha:anio"]);
        m.medidas(["monto"]);
        const vista = m.filtrar([
            { campo: "fecha", desde: "2025-06-01", hasta: "2026-06-30" },
            { campo: "cliente", valores: [1, 4], incluirVacio: true },
        ]);
        const norte = vista.filas.find((f) => f.titulo === "Norte");
        return { vista, celda: m.filtro(norte.nodo, vista.columnas[0].nodo), estado: m.estado() };
    },
    invertir_y_expandir: (m) => {
        m.filas(["sucursal", "estado"]);
        m.columnas(["pagado"]);
        m.medidas(["monto"]);
        m.cerrar("f", 0);
        m.invertir();
        return m.expandirTodo();
    },
};

/** `esperado` tiene que estar contenido en `real`: mismas claves y valores; `real` puede tener de más. */
function contenido(real, esperado, ruta = "") {
    if (esperado === null || typeof esperado !== "object") {
        assert.deepEqual(real, esperado, `distinto en ${ruta || "raíz"}`);
        return;
    }
    assert.equal(Array.isArray(real), Array.isArray(esperado), `tipo distinto en ${ruta}`);
    if (Array.isArray(esperado)) {
        assert.equal(real.length, esperado.length, `largo distinto en ${ruta}`);
        esperado.forEach((valor, i) => contenido(real[i], valor, `${ruta}[${i}]`));
        return;
    }
    for (const [clave, valor] of Object.entries(esperado)) {
        assert.ok(clave in real, `falta ${ruta}.${clave}`);
        contenido(real[clave], valor, `${ruta}.${clave}`);
    }
}

const DATOS = datos();

for (const [nombre, caso] of Object.entries(CASOS)) {
    test(`contrato: ${nombre}`, async () => {
        const motor = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS, zonaHoraria: "America/Asuncion" });
        const real = JSON.parse(JSON.stringify(caso(motor)));
        const archivo = new URL(`${nombre}.json`, CARPETA);
        if (REGENERAR || !existsSync(archivo)) {
            mkdirSync(CARPETA, { recursive: true });
            writeFileSync(archivo, `${JSON.stringify(real, null, 1)}\n`);
            return;
        }
        contenido(real, JSON.parse(readFileSync(archivo, "utf8")));
    });
}

test("contrato: xlsx idéntico", async () => {
    const motor = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS });
    CASOS.dos_ejes_y_fechas(motor);
    const hoja = new TextDecoder().decode(motor.xlsx("Contrato"));
    const archivo = new URL("xlsx.txt", CARPETA);
    if (REGENERAR || !existsSync(archivo)) {
        writeFileSync(archivo, hoja);
        return;
    }
    assert.equal(hoja, readFileSync(archivo, "utf8"));
});
