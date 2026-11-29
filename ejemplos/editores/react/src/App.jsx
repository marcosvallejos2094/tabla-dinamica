import { useEffect, useRef, useState } from "react";
import "tabla-dinamica";
import "tabla-dinamica/estilos.css";
import { campos, datos } from "./datos.js";

export function App() {
  const ref = useRef(null);
  const [filtros, setFiltros] = useState(null);

  useEffect(() => {
    ref.current?.cargar({ datos, campos });
  }, []);

  useEffect(() => {
    const tabla = ref.current;
    const alTocar = (e) => setFiltros(e.detail.filtros);
    tabla.addEventListener("celda", alTocar);
    return () => tabla.removeEventListener("celda", alTocar);
  }, []);

  return (
    <>
      <tabla-dinamica ref={ref} filas="sucursal" columnas="fecha:anio" medidas="total,total:var_columna" abreviar="" />
      <p>{filtros ? JSON.stringify(filtros) : "Tocá una celda."}</p>
    </>
  );
}
