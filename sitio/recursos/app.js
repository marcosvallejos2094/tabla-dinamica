// Ejemplo de un escenario dentro de su sistema: genera los datos simulados
// (siempre los mismos) y los carga en la tabla. «Qué se gana» y «Código» se
// abren en un panel lateral.

import "../lib/tabla_dinamica.js";
import { CASOS, crearAzar } from "./casos_datos.js";

const SEMILLA = 2026;

const { caso: textos } = JSON.parse(document.getElementById("textos-sitio").textContent);
const caso = CASOS.find((c) => c.id === textos.id);
const tabla = document.querySelector(`tabla-dinamica[data-caso="${caso.id}"]`);

// Las secciones del encabezado son de muestra: no navegan.
for (const enlace of document.querySelectorAll(".app-secciones a")) {
    enlace.addEventListener("click", (evento) => evento.preventDefault());
}

const explicacion = document.querySelector("dialog.explicacion");
for (const boton of document.querySelectorAll("[data-explicar]")) {
    boton.addEventListener("click", () => {
        explicacion.showModal();
        // «Qué se gana» empieza arriba; «Código» baja hasta su sección.
        if (boton.dataset.explicar === "ganas") explicacion.scrollTop = 0;
        else document.getElementById(`explicar-${boton.dataset.explicar}`)?.scrollIntoView({ block: "start" });
    });
}
explicacion.querySelector("[data-cerrar]").addEventListener("click", () => explicacion.close());
// Tocar fuera del panel lo cierra.
explicacion.addEventListener("click", (evento) => {
    if (evento.target === explicacion) explicacion.close();
});

const datos = caso.generar(caso.registros, textos.valores, crearAzar(SEMILLA));
await tabla.cargar({ datos, campos: caso.campos(textos.campos, textos.valores) });
