<script>
  import "tabla-dinamica";
  import "tabla-dinamica/estilos.css";
  import { campos, datos } from "./datos.js";

  let tabla;
  let filtros = $state(null);

  $effect(() => {
    tabla.cargar({ datos, campos });
  });
</script>

<tabla-dinamica bind:this={tabla} filas="sucursal" columnas="fecha:anio" medidas="total,total:var_columna" abreviar
  oncelda={(e) => (filtros = e.detail.filtros)}></tabla-dinamica>
<p>{filtros ? JSON.stringify(filtros) : "Tocá una celda."}</p>
