// Las optimizaciones de carga no cambian resultados: configurar() da lo mismo
// que los comandos sueltos, y el atajo de valores simples agrupa igual que antes.

import assert from "node:assert/strict";
import { test } from "node:test";
import { MotorTabla } from "../dist/tabla_dinamica.js";

const DATOS = [
    { zona: "Este", canal: "Local", fecha: "2025-03-01", monto: 5 },
    { zona: "Oeste", canal: "Web", fecha: "2026-03-01", monto: 7 },
    { zona: "Este", canal: "Web", fecha: "2026-04-10", monto: 11 },
    { zona: "Oeste", canal: "Local", fecha: "2025-12-31", monto: 2 },
    { zona: null, canal: "Web", fecha: null, monto: 3 },
];
const CAMPOS = { zona: {}, canal: {}, fecha: { tipo: "fecha" }, monto: { tipo: "numero", decimales: 0 } };

test("configurar() da la misma vista que filas, columnas, medidas y ordenar", async () => {
    const sueltos = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS });
    sueltos.filas(["zona", "canal"]);
    sueltos.columnas(["fecha:anio"]);
    sueltos.medidas(["monto", "__recuento"]);
    const esperado = sueltos.ordenar(0, "monto", "desc");

    const junto = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS });
    const vista = junto.configurar({ filas: ["zona", "canal"], columnas: ["fecha:anio"], medidas: ["monto", "__recuento"], orden: ["monto", "desc"] });
    assert.deepEqual(vista, esperado);
    assert.deepEqual(junto.estado(), sueltos.estado());
});

test("valores simples: número y texto iguales van juntos; vacíos y relaciones como antes", async () => {
    const datos = [
        { codigo: 5, cliente: [1, "Ana"], activo: true, monto: 1 },
        { codigo: "5", cliente: [2, "Ana"], activo: false, monto: 2 },
        { codigo: "", cliente: false, activo: null, monto: 4 },
        { codigo: 7, cliente: { id: 1, etiqueta: "Ana" }, activo: true, monto: 8 },
    ];
    const campos = { codigo: {}, cliente: { tipo: "relacion" }, activo: { tipo: "booleano" }, monto: { tipo: "numero", decimales: 0 } };
    const motor = await MotorTabla.crear({ datos, campos });
    const titulos = (vista) => vista.filas.map((f) => `${f.titulo}=${f.valores[0]}`);
    assert.deepEqual(titulos(motor.configurar({ filas: ["codigo"], medidas: ["monto"] })), ["Total=15", "5=3", "7=8", "Ninguno=4"]);
    assert.deepEqual(titulos(motor.configurar({ filas: ["cliente"], medidas: ["monto"] })), ["Total=15", "Ana=9", "Ana (2)=2", "Ninguno=4"]);
    assert.deepEqual(titulos(motor.configurar({ filas: ["activo"], medidas: ["monto"] })), ["Total=15", "No=2", "Sí=9", "Ninguno=4"]);
});
