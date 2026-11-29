// Filtros, estado guardado y recarga de datos conservando la vista.

import assert from "node:assert/strict";
import { test } from "node:test";

import { MEDIDA_RECUENTO, MotorTabla } from "../dist/tabla_dinamica.js";

const CAMPOS = {
    sucursal: { etiqueta: "Sucursal" },
    cliente: { tipo: "relacion", etiqueta: "Cliente" },
    fecha: { tipo: "fecha" },
    momento: { tipo: "fechahora" },
    monto: { tipo: "numero" },
};

const DATOS = [
    { sucursal: "Centro", cliente: [1, "Ana"], fecha: "2026-01-10", momento: "2026-01-10T10:00:00Z", monto: 100 },
    { sucursal: "Centro", cliente: [2, "Beto"], fecha: "2026-02-10", momento: "2026-02-10T10:00:00Z", monto: 50 },
    { sucursal: "Norte", cliente: [1, "Ana"], fecha: "2026-02-20", momento: "2026-02-20T10:00:00Z", monto: 30 },
    { sucursal: "Sur", cliente: false, fecha: null, momento: null, monto: 7 },
];

const titulos = (vista) => vista.filas.map((f) => f.titulo);
const total = (vista) => vista.filas[0].valores[0];

test("filtrar por valores originales, vacío y rangos", async () => {
    const motor = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS, zonaHoraria: "UTC" });
    motor.filas(["sucursal"]);
    motor.medidas(["monto"]);

    // La relación se filtra por id, aunque venga como texto.
    let vista = motor.filtrar([{ campo: "cliente", valores: ["1"] }]);
    assert.equal(total(vista), 130);
    assert.deepEqual(titulos(vista), ["Total", "Centro", "Norte"]);

    vista = motor.filtrar([{ campo: "cliente", valores: [], incluirVacio: true }]);
    assert.equal(total(vista), 7);

    vista = motor.filtrar([{ campo: "fecha", desde: "2026-02-01", hasta: "2026-02-28" }]);
    assert.equal(total(vista), 80);

    vista = motor.filtrar([
        { campo: "fecha", desde: "2026-02-01" },
        { campo: "sucursal", valores: ["Centro"] },
    ]);
    assert.equal(total(vista), 50);

    vista = motor.filtrar([{ campo: "momento", hasta: "2026-02-10T10:00" }]);
    assert.equal(total(vista), 150);

    vista = motor.filtrar([{ campo: "monto", desde: 30, hasta: 60 }]);
    assert.equal(total(vista), 80);

    // Con decimales el límite llega exacto al núcleo, también escrito como texto.
    vista = motor.filtrar([{ campo: "monto", desde: 29.5, hasta: "50.000000001" }]);
    assert.equal(total(vista), 80);
    vista = motor.filtrar([{ campo: "monto", desde: 30.000000001, hasta: 1e300 }]);
    assert.equal(total(vista), 150);
    vista = motor.filtrar([{ campo: "monto", desde: -0.5, hasta: 49.999999999 }]);
    assert.equal(total(vista), 37);

    // Un valor que no existe no deja pasar nada; la vista lo dice con registros = 0.
    vista = motor.filtrar([{ campo: "sucursal", valores: ["Marte"] }]);
    assert.equal(vista.registros, 0);
    assert.equal(vista.totalRegistros, 4);

    vista = motor.filtrar([]);
    assert.equal(total(vista), 187);
    assert.throws(() => motor.filtrar([{ campo: "nada", valores: [1] }]), /No existe el campo «nada»/);
});

test("estado: se guarda, se restaura y sobrevive a datos nuevos", async () => {
    const motor = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS });
    motor.filas(["sucursal", "cliente"]);
    motor.columnas(["fecha:mes"]);
    let vista = motor.medidas(["monto", MEDIDA_RECUENTO]);
    const centro = vista.filas.find((f) => f.titulo === "Centro");
    motor.cerrar("f", centro.nodo);
    vista = motor.ordenar(0, "monto", "desc");
    motor.filtrar([{ campo: "monto", desde: 10 }]);
    const estado = motor.estado();
    assert.deepEqual(estado.filas.niveles, ["sucursal", "cliente"]);
    assert.deepEqual(estado.medidas, ["monto", MEDIDA_RECUENTO]);
    assert.deepEqual(estado.orden, { medida: "monto", sentido: "desc", columna: [] });
    assert.deepEqual(estado.filtros, [{ campo: "monto", desde: 10 }]);

    // Se puede guardar como JSON y restaurar con datos nuevos.
    const guardado = JSON.parse(JSON.stringify(estado));
    const nuevos = [...DATOS, { sucursal: "Norte", cliente: [3, "Carla"], fecha: "2026-03-01", momento: null, monto: 500 }];
    const otro = await MotorTabla.crear({ datos: nuevos, campos: CAMPOS });
    vista = otro.restaurar(guardado);
    assert.deepEqual(vista.niveles.filas, ["sucursal", "cliente"]);
    const filas = vista.filas.map((f) => [f.nivel, f.titulo, f.hoja]);
    // Norte con los datos nuevos queda primero (orden desc) y abierto; Centro sigue cerrado; Sur no pasa el filtro.
    assert.deepEqual(filas, [
        [0, "Total", false],
        [1, "Norte", false],
        [2, "Carla", true],
        [2, "Ana", true],
        [1, "Centro", true],
    ]);
    assert.ok(vista.encabezados[1].some((c) => c.titulo === "marzo 2026"));

    // Un estado sin orden quita el orden que hubiera.
    const sinOrden = otro.restaurar({ ...guardado, orden: null });
    assert.ok(sinOrden.encabezados.at(-1).every((c) => !c.orden));
    assert.deepEqual(sinOrden.filas.slice(1).map((f) => f.titulo), ["Centro", "Norte", "Ana", "Carla"]);
});
