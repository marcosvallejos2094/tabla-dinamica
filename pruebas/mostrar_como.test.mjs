// «Mostrar valores como»: modos por medida, listas de columnas y formatos.

import assert from "node:assert/strict";
import { test } from "node:test";

import { crearFormato } from "../dist/componente/formatos.js";
import { alternarMedida, alternarModo, nombresActivos } from "../dist/componente/medidas.js";
import { MODOS, MotorTabla } from "../dist/tabla_dinamica.js";

const DATOS = [
    { sucursal: "Centro", anio: "2025-03-01", monto: 100 },
    { sucursal: "Centro", anio: "2026-03-01", monto: 150 },
    { sucursal: "Norte", anio: "2025-05-01", monto: 200 },
    { sucursal: "Norte", anio: "2026-05-01", monto: 100 },
];
const CAMPOS = { sucursal: {}, anio: { tipo: "fecha" }, monto: { tipo: "numero", decimales: 0 } };

test("año contra año anterior: variación por columna", async () => {
    const motor = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS });
    motor.filas(["sucursal"]);
    motor.columnas(["anio:anio"]);
    const vista = motor.medidas(["monto", "monto:var_columna"]);
    assert.deepEqual(vista.medidas.map((m) => [m.clave, m.porcentaje]), [["monto", false], ["monto:var_columna", true]]);
    assert.deepEqual(vista.encabezados.at(-1).map((c) => c.titulo).slice(0, 2), ["monto", "monto (var. % con columna anterior)"]);
    const centro = vista.filas.find((f) => f.titulo === "Centro").valores;
    // 2025: 100 (sin anterior) · 2026: 150, +50 % · Total: 250 (sin anterior).
    assert.deepEqual(centro, [100, null, 150, 0.5, 250, null]);
    const norte = vista.filas.find((f) => f.titulo === "Norte").valores;
    assert.deepEqual(norte.slice(2, 4), [100, -0.5]);
});

test("ordenar por una columna con modo y restaurar el estado", async () => {
    const motor = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS });
    motor.filas(["sucursal"]);
    motor.medidas(["monto", "monto:pct_total"]);
    const vista = motor.ordenar(0, "monto:pct_total", "desc");
    assert.deepEqual(vista.filas.slice(1).map((f) => f.titulo), ["Norte", "Centro"]);
    const estado = motor.estado();
    assert.deepEqual(estado.medidas, ["monto", "monto:pct_total"]);
    const otro = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS });
    const restaurada = otro.restaurar(estado);
    assert.deepEqual(restaurada.filas.map((f) => f.valores), vista.filas.map((f) => f.valores));
});

test("listas de columnas: activar, quitar y agregar modos junto a su medida", () => {
    let claves = ["venta", "unidades"];
    claves = alternarModo(claves, "venta", "pct_total");
    assert.deepEqual(claves, ["venta", "venta:pct_total", "unidades"]);
    claves = alternarModo(claves, "venta", "ranking");
    assert.deepEqual(claves, ["venta", "venta:pct_total", "venta:ranking", "unidades"]);
    assert.deepEqual(nombresActivos(claves), ["venta", "unidades"]);
    // Sacar el valor deja los otros modos.
    assert.deepEqual(alternarModo(claves, "venta", "valor"), ["venta:pct_total", "venta:ranking", "unidades"]);
    // Desde el menú de Medidas se quita la medida entera.
    assert.deepEqual(alternarMedida(claves, "venta"), ["unidades"]);
    assert.deepEqual(alternarMedida(["unidades"], "venta"), ["unidades", "venta"]);
    assert.equal(MODOS[0][0], "valor");
});

test("formatos: porcentaje con un decimal, variación con signo, ranking entero", () => {
    const moneda = { tipo: "numero", formato: "moneda", moneda: "PYG" };
    const fmt = (medida, valor) => crearFormato(moneda, { decimales: 0, ...medida }, "es-PY").format(valor);
    assert.match(fmt({ modo: "pct_total", porcentaje: true }, 0.254), /^25,4\s?%$/);
    assert.match(fmt({ modo: "var_columna", porcentaje: true }, 0.5), /^\+50,0\s?%$/);
    assert.match(fmt({ modo: "var_columna", porcentaje: true }, -0.125), /^[-−]12,5\s?%$/);
    assert.equal(fmt({ modo: "ranking" }, 3), "3");
    assert.match(fmt({ modo: "dif_fila" }, 15000), /^(\+Gs\.\s?|Gs\.\s?\+)15\.000$/);
    assert.match(fmt({ modo: "valor" }, 15000), /^Gs\.\s?15\.000$/);
});
