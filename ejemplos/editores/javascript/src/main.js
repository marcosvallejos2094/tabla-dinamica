import "tabla-dinamica";
import "tabla-dinamica/estilos.css";
import { campos, datos } from "./datos.js";

const tabla = document.querySelector("tabla-dinamica");
await tabla.cargar({ datos, campos });

tabla.addEventListener("celda", (e) => {
  document.querySelector("#salida").textContent = JSON.stringify(e.detail.filtros);
});
