// Formato abreviado (como Power BI): opcional, por tabla o por campo, sin tocar
// porcentajes, ranking ni horas, y con el valor exacto a mano.

import assert from "node:assert/strict";
import { test } from "node:test";
import { crearFormato } from "../dist/componente/formatos.js";

const MONEDA = { tipo: "numero", formato: "moneda", moneda: "PYG", decimales: 0 };
const NUMERO = { tipo: "numero", decimales: 0 };
const valor = { nombre: "total", decimales: 0, modo: "valor" };

// Intl separa número y unidad con espacio duro: se normaliza para comparar.
const plano = (texto) => texto.replace(/\s/g, " ");

test("sin abreviar, todo queda como antes", () => {
    assert.equal(plano(crearFormato(MONEDA, valor, "es-PY").format(776000013000)), "Gs. 776.000.013.000");
    assert.equal(crearFormato(MONEDA, valor, "es-PY").completo, undefined);
});

test("abreviado por tabla, en cada idioma", () => {
    assert.equal(plano(crearFormato(MONEDA, valor, "es-PY", true).format(776000013000)), "Gs. 776 mil M");
    assert.equal(plano(crearFormato(NUMERO, valor, "es-PY", true).format(1234567)), "1,2 M");
    assert.equal(plano(crearFormato(NUMERO, valor, "en-US", true).format(776000013000)), "776B");
    assert.equal(plano(crearFormato(NUMERO, valor, "pt-BR", true).format(1234567)), "1,2 mi");
    assert.equal(crearFormato(NUMERO, valor, "zh-CN", true).format(776000013000), "7760亿");
});

test("en español la K va siempre en mayúscula", () => {
    const formato = crearFormato(NUMERO, valor, "es-PY", true);
    assert.equal(plano(formato.format(4200)), "4,2 K");
    assert.equal(plano(formato.format(15500)), "15,5 K");
});

test("abreviado por campo y valor exacto disponible", () => {
    const formato = crearFormato({ ...MONEDA, abreviar: true }, valor, "es-PY");
    assert.equal(plano(formato.format(4200)), "Gs. 4,2 K");
    assert.equal(plano(formato.completo(4200)), "Gs. 4.200");
});

test("porcentajes, ranking, variaciones y horas", () => {
    assert.equal(plano(crearFormato(MONEDA, { ...valor, porcentaje: true }, "es-PY", true).format(0.254)), "25,4%");
    assert.equal(crearFormato(MONEDA, { ...valor, modo: "ranking" }, "es-PY", true).format(3), "3");
    assert.equal(plano(crearFormato(MONEDA, { ...valor, modo: "dif_fila" }, "es-PY", true).format(1500000)), "+Gs. 1,5 M");
    assert.equal(crearFormato({ tipo: "numero", formato: "horas" }, valor, "es-PY", true).format(1.5), "01:30");
});
