// Pruebas del motor contra el paquete ya construido (dist/), tal como lo
// recibiría quien lo instale desde npm. Correr antes: npm run construir.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { MEDIDA_RECUENTO, MotorTabla } from "../dist/tabla_dinamica.js";

/** Generador con semilla: los datos son iguales en cada corrida. */
function aleatorio(semilla) {
    return () => {
        semilla = (semilla * 1664525 + 1013904223) >>> 0;
        return semilla / 2 ** 32;
    };
}

function datosDePrueba(cantidad) {
    const azar = aleatorio(42);
    const sucursales = ["Centro", "Norte", "Sur", "Puerto", null];
    const productos = ["Café", "Té", "Jugo"];
    const datos = [];
    for (let i = 0; i < cantidad; i++) {
        const mes = 1 + Math.floor(azar() * 12);
        const dia = 1 + Math.floor(azar() * 28);
        datos.push({
            sucursal: sucursales[Math.floor(azar() * sucursales.length)],
            producto: productos[Math.floor(azar() * productos.length)],
            fecha: azar() < 0.02 ? null : `2026-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`,
            monto: azar() < 0.05 ? null : Math.round(azar() * 100000),
            cantidad: 1 + Math.floor(azar() * 5),
        });
    }
    return datos;
}

const CAMPOS = {
    sucursal: { etiqueta: "Sucursal" },
    producto: { etiqueta: "Producto" },
    fecha: { tipo: "fecha", etiqueta: "Fecha" },
    monto: { tipo: "numero", etiqueta: "Monto", decimales: 0 },
    cantidad: { tipo: "numero", etiqueta: "Cantidad", agregador: "promedio" },
};

test("los totales coinciden con un cálculo directo en JS", async () => {
    const datos = datosDePrueba(20000);
    const motor = await MotorTabla.crear({ datos, campos: CAMPOS });
    motor.filas(["sucursal"]);
    motor.columnas(["producto"]);
    const vista = motor.medidas(["monto", MEDIDA_RECUENTO]);

    const esperado = new Map();
    for (const r of datos) {
        for (const clave of [`${r.sucursal ?? "Ninguno"}|${r.producto}`, `${r.sucursal ?? "Ninguno"}|*`, `*|${r.producto}`, "*|*"]) {
            const actual = esperado.get(clave) ?? { monto: 0, recuento: 0 };
            actual.monto += r.monto ?? 0;
            actual.recuento += 1;
            esperado.set(clave, actual);
        }
    }

    // Columnas: Café, Jugo, Té (orden alfabético) y el total, cada una con 2 medidas.
    const productos = ["Café", "Jugo", "Té", "*"];
    for (const fila of vista.filas) {
        const sucursal = fila.nivel === 0 ? "*" : fila.titulo;
        productos.forEach((producto, i) => {
            const celda = esperado.get(`${sucursal}|${producto}`);
            assert.equal(fila.valores[i * 2], celda?.monto ?? null, `${sucursal} × ${producto}`);
            assert.equal(fila.valores[i * 2 + 1], celda?.recuento ?? null, `${sucursal} × ${producto}`);
        });
    }
    assert.deepEqual(
        vista.filas.map((f) => f.titulo),
        ["Total", "Centro", "Norte", "Puerto", "Sur", "Ninguno"],
    );
});

test("promedio ignora vacíos y fechas agrupan por mes en orden", async () => {
    const datos = datosDePrueba(5000);
    const motor = await MotorTabla.crear({ datos, campos: CAMPOS });
    const vista = motor.filas(["fecha:trimestre"]);
    motor.medidas(["cantidad"]);
    assert.deepEqual(
        vista.filas.map((f) => f.titulo),
        ["Total", "T1 2026", "T2 2026", "T3 2026", "T4 2026", "Ninguno"],
    );
    const promedio = datos.reduce((s, r) => s + r.cantidad, 0) / datos.length;
    const total = motor.tabla().filas[0].valores[0];
    assert.ok(Math.abs(total - promedio) < 1e-9);
});

test("flujo de clics como en la vista: agrupar, cerrar, invertir, ordenar", async () => {
    const motor = await MotorTabla.crear({ datos: datosDePrueba(3000), campos: CAMPOS });
    let vista = motor.medidas(["monto"]);
    // Sin niveles, el total es una hoja sin nivel siguiente: hay que elegir campo.
    assert.equal(vista.filas[0].hoja, true);
    assert.equal(vista.filas[0].plegado, false);

    vista = motor.agrupar("f", 0, "sucursal");
    assert.deepEqual(vista.niveles.filas, ["sucursal"]);
    const norte = vista.filas.find((f) => f.titulo === "Norte");
    vista = motor.agrupar("f", norte.nodo, "fecha:anio");
    assert.deepEqual(vista.niveles.filas, ["sucursal", "fecha:anio"]);

    // Las otras sucursales quedan plegadas: se abren solas con el nivel ya elegido.
    const sur = vista.filas.find((f) => f.titulo === "Sur");
    assert.equal(sur.plegado, true);
    vista = motor.expandir("f", sur.nodo);
    assert.ok(vista.filas.some((f) => f.titulo === "2026" && f.nivel === 2));

    vista = motor.cerrar("f", 0);
    assert.deepEqual(vista.niveles.filas, []);

    motor.filas(["sucursal"]);
    vista = motor.invertir();
    assert.deepEqual(vista.niveles.columnas, ["sucursal"]);
    assert.deepEqual(vista.niveles.filas, []);

    vista = motor.invertir();
    vista = motor.ordenar(0, "monto");
    const montos = vista.filas.slice(1).map((f) => f.valores[0]);
    assert.deepEqual(montos, [...montos].sort((a, b) => a - b));
    vista = motor.ordenar(0, "monto");
    const descendentes = vista.filas.slice(1).map((f) => f.valores[0]);
    assert.deepEqual(descendentes, [...descendentes].sort((a, b) => b - a));
});

test("filtro de una celda", async () => {
    const motor = await MotorTabla.crear({ datos: datosDePrueba(1000), campos: CAMPOS });
    motor.filas(["sucursal"]);
    const vista = motor.columnas(["fecha:mes"]);
    const centro = vista.filas.find((f) => f.titulo === "Centro");
    const marzo = vista.encabezados[1].find((c) => c.titulo === "marzo 2026");
    assert.deepEqual(motor.filtro(centro.nodo, marzo.nodo), [
        { campo: "sucursal", etiqueta: "Centro", valor: "Centro" },
        { campo: "fecha", etiqueta: "marzo 2026", granularidad: "mes", desde: "2026-03-01", hasta: "2026-03-31" },
    ]);
});

test("errores del núcleo llegan como excepciones con mensaje", async () => {
    const motor = await MotorTabla.crear({ datos: datosDePrueba(10), campos: CAMPOS });
    assert.throws(() => motor.filas(["monto"]), /No se puede agrupar por «monto»/);
    assert.throws(() => motor.medidas(["fecha"]), /no es una medida/);
    assert.throws(() => motor.expandir("f", 999), /no existe/);
    // Después de un error el motor sigue sano.
    assert.equal(motor.filas(["sucursal"]).filas[0].titulo, "Total");
});

test("tabla vacía y campos de texto con números y caracteres raros", async () => {
    const vacia = await MotorTabla.crear({ datos: [], campos: CAMPOS });
    assert.equal(vacia.medidas([MEDIDA_RECUENTO]).registros, 0);

    const datos = [{ codigo: 10 }, { codigo: 9 }, { codigo: "a\"b\n<c>" }, { codigo: 9 }];
    const motor = await MotorTabla.crear({ datos, campos: { codigo: {} } });
    motor.filas(["codigo"]);
    const vista = motor.medidas([MEDIDA_RECUENTO]);
    // Orden numérico natural: 9 antes que 10.
    assert.deepEqual(vista.filas.map((f) => f.titulo), ["Total", "9", "10", "a\"b\n<c>"]);
    assert.deepEqual(vista.filas.map((f) => f.valores[0]), [4, 2, 1, 1]);
});

test("el xlsx abre y tiene los encabezados combinados", async (contexto) => {
    const motor = await MotorTabla.crear({ datos: datosDePrueba(500), campos: CAMPOS });
    motor.filas(["sucursal"]);
    motor.columnas(["producto"]);
    motor.medidas(["monto", MEDIDA_RECUENTO]);
    const bytes = motor.xlsx();
    assert.equal(String.fromCharCode(bytes[0], bytes[1]), "PK");

    const carpeta = mkdtempSync(join(tmpdir(), "tabla_dinamica_"));
    contexto.after(() => rmSync(carpeta, { recursive: true, force: true }));
    const archivo = join(carpeta, "prueba.xlsx");
    writeFileSync(archivo, bytes);
    // zipfile de Python valida el CRC de cada parte sin instalar nada.
    const salida = execFileSync("python3", [
        "-I",
        "-c",
        "import sys, zipfile; z = zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print(z.read('xl/worksheets/sheet1.xml').decode())",
        archivo,
    ]).toString();
    // «Total» abarca 3 productos × 2 medidas; la columna de total va aparte, a la derecha.
    assert.match(salida, /<mergeCell ref="A1:A3"\/>/);
    assert.match(salida, /<mergeCell ref="B1:G1"\/>/);
    assert.match(salida, /<mergeCell ref="H1:I2"\/>/);
    assert.match(salida, /Centro/);
});

test("rendimiento: 200 000 registros en dos ejes", async () => {
    const datos = datosDePrueba(200000);
    const inicio = performance.now();
    const motor = await MotorTabla.crear({ datos, campos: CAMPOS });
    const carga = performance.now() - inicio;
    motor.filas(["sucursal", "producto"]);
    const inicioCalculo = performance.now();
    motor.columnas(["fecha:mes"]);
    motor.medidas(["monto", "cantidad", MEDIDA_RECUENTO]);
    const calculo = performance.now() - inicioCalculo;
    console.log(`    carga ${carga.toFixed(0)} ms · cálculo ${calculo.toFixed(0)} ms`);
    assert.ok(calculo < 2000);
});
