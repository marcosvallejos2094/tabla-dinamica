// Página de un escenario: genera sus datos simulados (siempre los mismos) y
// los carga en la tabla. Los textos y valores vienen en el idioma de la página.

import "../lib/tabla_dinamica.js";
import { CASOS, crearAzar } from "./casos_datos.js";

/** Semilla fija: cada visita ve los mismos números, igual que el editor. */
export const SEMILLA = 2026;

const { caso: textos } = JSON.parse(document.getElementById("textos-sitio").textContent);
const caso = CASOS.find((c) => c.id === textos.id);
const tabla = document.querySelector(`tabla-dinamica[data-caso="${caso.id}"]`);

const datos = caso.generar(caso.registros, textos.valores, crearAzar(SEMILLA));
await tabla.cargar({ datos, campos: caso.campos(textos.campos, textos.valores) });
