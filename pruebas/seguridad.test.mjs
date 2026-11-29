// Seguridad: lo que viene de los datos (valores, nombres y etiquetas de campos)
// nunca se interpreta como HTML. Se prueban las mismas funciones que arman el
// HTML del componente, con datos maliciosos de verdad.

import assert from "node:assert/strict";
import { test } from "node:test";
import { crearFormato } from "../dist/componente/formatos.js";
import {
    htmlCamposFiltro,
    htmlChips,
    htmlMenuAgrupar,
    htmlMenuMedidas,
    htmlPanelFiltro,
    htmlTabla,
} from "../dist/componente/plantillas.js";
import { MotorTabla, textosPara } from "../dist/tabla_dinamica.js";

const ATAQUE = `<img src=x onerror="alert(1)">`;
const SCRIPT = "<script>alert(2)</script>";
const DATOS = [
    { zona: ATAQUE, canal: SCRIPT, cliente: [1, `"><svg onload=alert(3)>`], monto: 5 },
    { zona: "Norte", canal: "Web", cliente: [2, "Ana"], monto: 7 },
];
const CAMPOS = {
    zona: { etiqueta: `Zona ${ATAQUE}` },
    canal: { etiqueta: SCRIPT },
    cliente: { tipo: "relacion", etiqueta: "Cliente" },
    monto: { tipo: "numero", etiqueta: `Monto ${SCRIPT}`, decimales: 0 },
};

/**
 * Revisa cada etiqueta HTML real que se generó: ninguna puede ser <script> o
 * <img>, ni tener atributos de evento (onerror, onload…). Lo escapado
 * (&lt;img …&gt;) es texto y el navegador lo muestra tal cual.
 */
function sinEtiquetasPeligrosas(html) {
    const etiquetas = html.match(/<[a-z][^>]*>/gi) ?? [];
    for (const etiqueta of etiquetas) {
        assert.doesNotMatch(etiqueta, /^<(script|img|iframe|object|embed)\b/i, etiqueta);
        // Los valores entre comillas son texto (sus comillas internas van como
        // &quot;): se quitan y se miran solo los nombres de los atributos.
        const atributos = etiqueta.replace(/"[^"]*"/g, '""');
        assert.doesNotMatch(atributos, /\son[a-z]+\s*=/i, etiqueta);
    }
}

test("la tabla escapa valores, encabezados y medidas", async () => {
    const motor = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS });
    const vista = motor.configurar({ filas: ["zona", "cliente"], columnas: ["canal"], medidas: ["monto"] });
    const formatos = vista.columnas.map((c) => crearFormato(CAMPOS.monto, vista.medidas[c.medida], "es-PY"));
    const html = htmlTabla(vista, formatos, true);
    sinEtiquetasPeligrosas(html);
    assert.match(html, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
    assert.match(html, /&lt;script&gt;alert\(2\)&lt;\/script&gt;/);
});

test("menús y chips de filtros escapan nombres y valores", async () => {
    const t = textosPara("es");
    const motor = await MotorTabla.crear({ datos: DATOS, campos: CAMPOS });
    motor.configurar({ filas: ["zona"], medidas: ["monto"] });
    motor.filtrar([{ campo: "zona", valores: [ATAQUE] }]);

    sinEtiquetasPeligrosas(htmlMenuAgrupar(motor.campos, t));
    sinEtiquetasPeligrosas(htmlMenuMedidas(motor.campos, new Set(["monto"]), "es-PY", t));
    sinEtiquetasPeligrosas(htmlCamposFiltro(motor.campos, motor.filtros, t));
    sinEtiquetasPeligrosas(htmlChips(motor.filtros, motor, t));
    sinEtiquetasPeligrosas(htmlPanelFiltro({
        campo: "zona",
        definicion: motor.campos.zona,
        actual: motor.filtros[0],
        valores: motor.valoresDe("zona"),
        busqueda: `"><script>alert(4)</script>`,
        idioma: "es-PY",
        t,
    }));
});
