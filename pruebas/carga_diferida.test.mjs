// Carga diferida: los campos de categoría y fecha que la primera vista no usa
// se pasan al núcleo recién cuando algo los pide. Por cualquier camino que se
// pidan, el resultado tiene que ser el mismo que con todo cargado de entrada.

import assert from "node:assert/strict";
import { test } from "node:test";
import { MotorTabla } from "../dist/tabla_dinamica.js";

const DATOS = [
    { zona: "Norte", canal: "Web", cliente: [1, "Ana"], fecha: "2026-01-10", monto: 10 },
    { zona: "Sur", canal: "Local", cliente: [2, "Beto"], fecha: "2026-02-10", monto: 20 },
    { zona: "Norte", canal: "Local", cliente: [1, "Ana"], fecha: "2026-02-20", monto: 30 },
    { zona: "Sur", canal: "Web", cliente: false, fecha: null, monto: 40 },
];
const CAMPOS = {
    zona: {},
    canal: {},
    cliente: { tipo: "relacion" },
    fecha: { tipo: "fecha" },
    monto: { tipo: "numero" },
};
const crear = () => MotorTabla.crear({ datos: DATOS, campos: CAMPOS });
const valores = (vista) => vista.filas.map((f) => [f.titulo, ...f.valores]);

/** Referencia: una tabla que usa todos los campos antes de mirar. */
async function referencia(accion) {
    const motor = await crear();
    motor.configurar({ filas: ["canal", "cliente", "fecha:mes"], medidas: ["monto"] });
    motor.configurar({ filas: ["zona"], medidas: ["monto"] });
    return accion(motor);
}

test("agrupar por un campo que no estaba a la vista", async () => {
    const motor = await crear();
    const vista = motor.configurar({ filas: ["zona"], medidas: ["monto"] });
    const norte = vista.filas.find((f) => f.titulo === "Norte").nodo;
    const agrupada = motor.agrupar("f", norte, "canal");
    const esperado = await referencia((m) => m.agrupar("f", norte, "canal"));
    assert.deepEqual(valores(agrupada), valores(esperado));
    assert.deepEqual(valores(agrupada).map((v) => v[0]), ["Total", "Norte", "Local", "Web", "Sur"]);
});

test("filtrar y listar valores de un campo pendiente", async () => {
    const motor = await crear();
    motor.configurar({ filas: ["zona"], medidas: ["monto"] });
    assert.deepEqual(motor.valoresDe("cliente").map((v) => v.valor), [1, 2]);
    const filtrada = motor.filtrar([{ campo: "canal", valores: ["Web"] }, { campo: "fecha", hasta: "2026-01-31" }]);
    assert.equal(filtrada.filas[0].valores[0], 10);
});

test("columnas, medidas de recuento distinto y comando a mano", async () => {
    const motor = await crear();
    motor.configurar({ filas: ["zona"], medidas: ["monto"] });
    const vista = motor.columnas(["fecha:mes"]);
    assert.deepEqual(vista.niveles.columnas, ["fecha:mes"]);
    const distintos = motor.medidas(["cliente"]);
    assert.deepEqual(valores(distintos), valores(await referencia((m) => {
        m.columnas(["fecha:mes"]);
        return m.medidas(["cliente"]);
    })));

    const otro = await crear();
    // `ejecutar` es de bajo nivel: carga todo antes, por si nombra algún campo.
    otro.ejecutar("filas", "canal");
    assert.deepEqual(otro.tabla().filas.map((f) => f.titulo), ["Total", "Local", "Web"]);
});

test("restaurar un estado con campos pendientes", async () => {
    const original = await crear();
    original.configurar({ filas: ["canal", "zona"], columnas: ["fecha:anio"], medidas: ["monto"] });
    original.filtrar([{ campo: "cliente", valores: [1] }]);
    const estado = original.estado();

    const motor = await crear();
    assert.deepEqual(valores(motor.restaurar(estado)), valores(original.tabla()));
});

test("los errores de definición siguen saltando al crear", async () => {
    await assert.rejects(
        MotorTabla.crear({ datos: DATOS, campos: { ...CAMPOS, rara: { tipo: "inventado" } } }),
        /Tipo de campo desconocido/,
    );
    await assert.rejects(
        MotorTabla.crear({ datos: DATOS, campos: { momento: { tipo: "fechahora" } }, zonaHoraria: "Marte/Olympus" }),
    );
});
