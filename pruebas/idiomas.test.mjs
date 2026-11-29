// La tabla en cuatro idiomas: el núcleo dibuja total, vacío, meses y modos en
// el idioma pedido, y el español por defecto queda igual.

import assert from "node:assert/strict";
import { test } from "node:test";

import { MotorTabla, agregarIdioma, idiomasDisponibles, textosPara } from "../dist/tabla_dinamica.js";

const DATOS = [
    { fecha: "2026-11-28", pagado: true, monto: 10 },
    { fecha: "2026-01-05", pagado: false, monto: 30 },
    { fecha: null, pagado: true, monto: 5 },
];
const CAMPOS = { fecha: { tipo: "fecha" }, pagado: { tipo: "booleano" }, monto: { tipo: "numero" } };

async function titulos(idioma, niveles, textos) {
    const motor = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS, idioma, textos });
    motor.medidas(["__recuento", "monto:pct_total"]);
    const vista = motor.filas(niveles);
    return { filas: vista.filas.map((f) => f.titulo), medidas: vista.medidas.map((m) => m.etiqueta), modo: vista.encabezados.at(-1)[1].titulo };
}

test("español por defecto y cada idioma incluido", async () => {
    assert.deepEqual(idiomasDisponibles(), ["es", "gn", "jopara", "en", "pt", "zh"]);
    // Guaraní y jopara: textos propios, números y orden como es-PY (Intl no los conoce).
    assert.equal(textosPara("gn").intl, "es-PY");
    assert.equal(textosPara("jopara").intl, "es-PY");
    assert.notEqual((await titulos("gn", ["fecha:mes"])).filas[1], "enero de 2026");
    assert.deepEqual(await titulos(undefined, ["fecha:dia"]), {
        filas: ["Total", "5 ene 2026", "28 nov 2026", "Ninguno"],
        medidas: ["Recuento", "monto"],
        modo: "monto (% del total)",
    });
    assert.deepEqual((await titulos("en-US", ["fecha:dia"])).filas, ["Total", "Jan 5, 2026", "Nov 28, 2026", "None"]);
    assert.deepEqual((await titulos("en", ["pagado"])).filas, ["Total", "No", "Yes"]);
    assert.equal((await titulos("en", ["pagado"])).modo, "monto (% of total)");
    assert.deepEqual((await titulos("pt-BR", ["fecha:mes"])).filas, ["Total", "janeiro de 2026", "novembro de 2026", "Nenhum"]);
    assert.deepEqual((await titulos("pt", ["pagado"])).filas, ["Total", "Não", "Sim"]);
    assert.deepEqual((await titulos("zh-CN", ["fecha:dia"])).filas, ["总计", "2026年1月5日", "2026年11月28日", "无"]);
    assert.deepEqual((await titulos("zh", ["fecha:dia_semana"])).filas, ["总计", "星期一", "星期六", "无"]);
    assert.deepEqual((await titulos("zh", ["fecha:trimestre"])).filas, ["总计", "2026年第1季度", "2026年第4季度", "无"]);
    assert.deepEqual((await titulos("zh", ["pagado"])).medidas, ["计数", "monto"]);
});

test("idioma desconocido cae en español; textos sueltos e idiomas nuevos", async () => {
    assert.deepEqual((await titulos("xx", ["pagado"])).filas, ["Total", "No", "Sí"]);
    const propios = await titulos("es", ["pagado"], { si: "Pagado", no: "Pendiente", nucleo: { total: "Todo" } });
    assert.deepEqual(propios.filas, ["Todo", "Pendiente", "Pagado"]);
    agregarIdioma("fr", { si: "Oui", nucleo: { total: "Total général", ninguno: "Aucun" } });
    assert.deepEqual((await titulos("fr-FR", ["pagado"])).filas, ["Total général", "No", "Oui"]);
    assert.equal(textosPara("fr").medidas, "Medidas");
});
