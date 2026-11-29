<script setup>
import { onMounted, ref } from "vue";
import "tabla-dinamica";
import "tabla-dinamica/estilos.css";
import { campos, datos } from "./datos.js";

const tabla = ref(null);
const filtros = ref(null);

onMounted(() => tabla.value.cargar({ datos, campos }));
</script>

<template>
  <tabla-dinamica ref="tabla" filas="sucursal" columnas="fecha:anio" medidas="total,total:var_columna" abreviar
    @celda="(e) => (filtros = e.detail.filtros)" />
  <p>{{ filtros ? JSON.stringify(filtros) : "Tocá una celda." }}</p>
</template>
