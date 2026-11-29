import { createSignal, onMount } from "solid-js";
import "tabla-dinamica";
import "tabla-dinamica/estilos.css";
import { campos, datos } from "./datos.js";

export function App() {
  let tabla;
  const [filtros, setFiltros] = createSignal(null);
  onMount(() => tabla.cargar({ datos, campos }));

  return (
    <>
      <tabla-dinamica ref={tabla} filas="sucursal" columnas="fecha:anio" medidas="total,total:var_columna" abreviar=""
        on:celda={(e) => setFiltros(e.detail.filtros)} />
      <p>{filtros() ? JSON.stringify(filtros()) : "Tocá una celda."}</p>
    </>
  );
}
