// Tipos de campo con el comportamiento de Odoo: relaciones por id, booleanos,
// selección, varios valores, recuento distinto, fecha y hora, monedas.

import assert from "node:assert/strict";
import { test } from "node:test";

import { MEDIDA_RECUENTO, MotorTabla } from "../dist/tabla_dinamica.js";

const titulos = (vista) => vista.filas.map((f) => f.titulo);
const valores = (vista, columna = 0) => vista.filas.map((f) => f.valores[columna]);

test("relación: agrupa por id y numera homónimos como Odoo", async () => {
    const datos = [
        { cliente: [7, "Juan Pérez"], monto: 10 },
        { cliente: [3, "Juan Pérez"], monto: 20 },
        { cliente: { id: 7, etiqueta: "Juan Pérez" }, monto: 5 },
        { cliente: [9, "Ana"], monto: 1 },
        { cliente: false, monto: 2 },
    ];
    const motor = await MotorTabla.crear({
        datos,
        campos: { cliente: { tipo: "relacion", etiqueta: "Cliente" }, monto: { tipo: "numero" } },
    });
    motor.filas(["cliente"]);
    const vista = motor.medidas(["monto"]);
    // Dos «Juan Pérez» distintos no se suman: el de id 3 sale primero, el 7 es «(2)».
    assert.deepEqual(titulos(vista), ["Total", "Ana", "Juan Pérez", "Juan Pérez (2)", "Ninguno"]);
    assert.deepEqual(valores(vista), [38, 1, 20, 15, 2]);
    // El filtro devuelve el id, no el nombre.
    const segundo = vista.filas.find((f) => f.titulo === "Juan Pérez (2)");
    assert.deepEqual(motor.filtro(segundo.nodo, 0), [{ campo: "cliente", etiqueta: "Juan Pérez (2)", valor: 7 }]);
    const vacio = vista.filas.find((f) => f.titulo === "Ninguno");
    assert.deepEqual(motor.filtro(vacio.nodo, 0), [{ campo: "cliente", etiqueta: "Ninguno", valor: null }]);
});

test("booleano: false es «No» y no vacío; selección respeta orden y etiquetas", async () => {
    const datos = [
        { pagado: true, estado: "hecho" },
        { pagado: false, estado: "borrador" },
        { pagado: false, estado: "cancelado" },
        { pagado: null, estado: "otro" },
    ];
    const motor = await MotorTabla.crear({
        datos,
        campos: {
            pagado: { tipo: "booleano", etiqueta: "Pagado" },
            estado: {
                tipo: "seleccion",
                opciones: [["borrador", "Borrador"], ["hecho", "Hecho"], ["cancelado", "Cancelado"]],
            },
        },
    });
    let vista = motor.filas(["pagado"]);
    vista = motor.medidas([MEDIDA_RECUENTO]);
    assert.deepEqual(titulos(vista), ["Total", "No", "Sí", "Ninguno"]);
    assert.deepEqual(valores(vista), [4, 2, 1, 1]);
    const no = vista.filas.find((f) => f.titulo === "No");
    assert.equal(motor.filtro(no.nodo, 0)[0].valor, false);

    vista = motor.filas(["estado"]);
    // Orden de las opciones, no alfabético; lo desconocido al final con su valor.
    assert.deepEqual(titulos(vista), ["Total", "Borrador", "Hecho", "Cancelado", "otro"]);
});

test("etiquetas (many2many): cuenta en cada grupo y una vez en el total", async () => {
    const datos = [
        { etiquetas: [[1, "Urgente"], [2, "Delivery"]], monto: 100 },
        { etiquetas: [[2, "Delivery"]], monto: 50 },
        { etiquetas: [], monto: 10 },
        { etiquetas: [[1, "Urgente"], [1, "Urgente"]], monto: 5 },
    ];
    const motor = await MotorTabla.crear({
        datos,
        campos: { etiquetas: { tipo: "etiquetas" }, monto: { tipo: "numero" } },
    });
    motor.filas(["etiquetas"]);
    const vista = motor.medidas(["monto", MEDIDA_RECUENTO]);
    assert.deepEqual(titulos(vista), ["Total", "Delivery", "Urgente", "Ninguno"]);
    assert.deepEqual(valores(vista), [165, 150, 105, 10]);
    // Una etiqueta repetida en el mismo registro no lo cuenta dos veces.
    assert.deepEqual(valores(vista, 1), [4, 2, 2, 1]);

    // En columnas, el total de la fila tampoco duplica.
    motor.filas([]);
    const columnas = motor.columnas(["etiquetas"]);
    const total = columnas.filas[0].valores;
    assert.equal(total[total.length - 2], 165);
});

test("recuento distinto: relacional como medida, igual que count_distinct", async () => {
    const datos = [
        { sucursal: "Centro", cliente: [1, "Ana"] },
        { sucursal: "Centro", cliente: [1, "Ana"] },
        { sucursal: "Centro", cliente: [2, "Beto"] },
        { sucursal: "Norte", cliente: [1, "Ana"] },
        { sucursal: "Norte", cliente: false },
    ];
    const motor = await MotorTabla.crear({
        datos,
        campos: { sucursal: {}, cliente: { tipo: "relacion", etiqueta: "Cliente" } },
    });
    motor.filas(["sucursal"]);
    const vista = motor.medidas(["cliente", MEDIDA_RECUENTO]);
    assert.equal(vista.medidas[0].etiqueta, "Cliente");
    assert.deepEqual(valores(vista), [2, 2, 1]);
    assert.deepEqual(valores(vista, 1), [5, 3, 2]);
});

test("fecha y hora: UTC de Odoo pasado a la zona pedida, agrupado por hora y día", async () => {
    const datos = [
        // 2026-11-28 02:30 UTC = 27-nov 23:30 en Asunción (UTC−3).
        { momento: "2026-11-28 02:30:00" },
        { momento: "2026-11-28T12:10:00Z" },
        { momento: "2026-11-28T09:45:00-03:00" },
        { momento: new Date(Date.UTC(2026, 10, 28, 12, 59)) },
        { momento: false },
    ];
    const motor = await MotorTabla.crear({
        datos,
        campos: { momento: { tipo: "fechahora" } },
        zonaHoraria: "America/Asuncion",
    });
    let vista = motor.filas(["momento:dia"]);
    vista = motor.medidas([MEDIDA_RECUENTO]);
    assert.deepEqual(titulos(vista), ["Total", "27 nov 2026", "28 nov 2026", "Ninguno"]);
    assert.deepEqual(valores(vista), [5, 1, 3, 1]);

    vista = motor.filas(["momento:dia_hora"]);
    assert.deepEqual(titulos(vista), ["Total", "27 nov 2026 23:00", "28 nov 2026 09:00", "Ninguno"]);
    assert.deepEqual(valores(vista), [5, 1, 3, 1]);
    const nueve = vista.filas.find((f) => f.titulo === "28 nov 2026 09:00");
    assert.deepEqual(motor.filtro(nueve.nodo, 0), [
        { campo: "momento", etiqueta: "28 nov 2026 09:00", granularidad: "dia_hora", desde: "2026-11-28T09:00", antes: "2026-11-28T10:00" },
    ]);

    // «Hora» es la hora del día, sin fecha, como `hour_number` de Odoo.
    vista = motor.filas(["momento:hora"]);
    assert.deepEqual(titulos(vista), ["Total", "09:00", "23:00", "Ninguno"]);
    const lasNueve = vista.filas.find((f) => f.titulo === "09:00");
    assert.deepEqual(motor.filtro(lasNueve.nodo, 0), [
        { campo: "momento", etiqueta: "09:00", granularidad: "hora", valor: 9 },
    ]);

    // Sin zona en el texto y con utc: false, se toma como hora local ya hecha.
    // Partes de la fecha: el mismo mes de años distintos va junto.
    const anios = await MotorTabla.crear({
        datos: [{ f: "2025-11-03" }, { f: "2026-11-28" }, { f: "2026-01-15" }],
        campos: { f: { tipo: "fecha" } },
    });
    anios.medidas([MEDIDA_RECUENTO]);
    assert.deepEqual(titulos(anios.filas(["f:numero_mes"])), ["Total", "enero", "noviembre"]);
    assert.deepEqual(valores(anios.tabla()), [3, 1, 2]);
    assert.deepEqual(titulos(anios.filas(["f:mes"])), ["Total", "noviembre 2025", "enero 2026", "noviembre 2026"]);
    assert.deepEqual(titulos(anios.filas(["f:dia_semana"])), ["Total", "lunes", "jueves", "sábado"]);

    const local = await MotorTabla.crear({
        datos: [{ momento: "2026-11-28 02:30:00" }],
        campos: { momento: { tipo: "fechahora", utc: false } },
        zonaHoraria: "America/Asuncion",
    });
    assert.deepEqual(titulos(local.filas(["momento:dia_hora"])), ["Total", "28 nov 2026 02:00"]);
});

test("monedas: convierte con la tasa de cada registro; sin tasa, error claro", async () => {
    const datos = [
        { monto: 100, moneda: "USD" },
        { monto: 50000, moneda: "PYG" },
        { monto: 10, moneda: [2, "USD"] },
    ];
    const campos = {
        moneda: {},
        monto: { tipo: "numero", campoMoneda: "moneda", tasas: { USD: 7300, PYG: 1 }, formato: "moneda" },
    };
    const motor = await MotorTabla.crear({ datos, campos });
    assert.equal(motor.medidas(["monto"]).filas[0].valores[0], 100 * 7300 + 50000 + 10 * 7300);
    await assert.rejects(
        MotorTabla.crear({ datos: [{ monto: 1, moneda: "EUR" }], campos }),
        /Falta la tasa de «EUR»/,
    );
});

test("orden fijo y xlsx con título", async () => {
    const datos = [{ s: "A", m: 1 }, { s: "B", m: 3 }, { s: "C", m: 2 }];
    const motor = await MotorTabla.crear({ datos, campos: { s: {}, m: { tipo: "numero" } } });
    motor.filas(["s"]);
    motor.medidas(["m"]);
    motor.ordenar(0, "m", "desc");
    const vista = motor.ordenar(0, "m", "desc");
    assert.deepEqual(titulos(vista).slice(1), ["B", "C", "A"]);
    const bytes = motor.xlsx("Ventas: noviembre/2026");
    const texto = new TextDecoder().decode(bytes);
    assert.match(texto, /<sheet name="Ventas noviembre2026"/);
});
