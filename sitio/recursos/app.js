// Ejemplo de un escenario dentro de su sistema: genera los datos simulados
// (siempre los mismos) y los carga en la tabla. «Qué se gana» y «Código» se
// abren en un panel lateral.

import "../lib/tabla_dinamica.js";
import { CASOS, crearAzar } from "./casos_datos.js";

const SEMILLA = 2026;

const { caso: textos } = JSON.parse(document.getElementById("textos-sitio").textContent);
const caso = CASOS.find((c) => c.id === textos.id);
const tabla = document.querySelector(`tabla-dinamica[data-caso="${caso.id}"]`);

// --- Guía lateral: abierta en pantallas grandes, y se recuerda si se la cierra. ---

const CLAVE_GUIA = "tdin-demo-guia";
const ANCHO_GUIA_FIJA = "(min-width: 1100px)";
const cuerpo = document.body;

function mostrarGuia(visible) {
    cuerpo.classList.toggle("guia-oculta", !visible);
    for (const boton of document.querySelectorAll("[data-alternar-guia]")) boton.setAttribute("aria-expanded", String(visible));
}

const guardada = localStorage.getItem(CLAVE_GUIA);
mostrarGuia(matchMedia(ANCHO_GUIA_FIJA).matches ? guardada !== "oculta" : false);
for (const boton of document.querySelectorAll("[data-alternar-guia]")) {
    boton.addEventListener("click", () => {
        const visible = cuerpo.classList.contains("guia-oculta");
        mostrarGuia(visible);
        // En pantallas chicas la guía se abre encima: no cambia la preferencia.
        if (matchMedia(ANCHO_GUIA_FIJA).matches) localStorage.setItem(CLAVE_GUIA, visible ? "visible" : "oculta");
    });
}

const explicacion = document.querySelector("dialog.explicacion");
for (const boton of document.querySelectorAll("[data-explicar]")) {
    boton.addEventListener("click", () => {
        if (!matchMedia(ANCHO_GUIA_FIJA).matches) mostrarGuia(false);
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
