// Ejemplos de más frameworks para «Cómo implementar». Cada uno se probó en un
// proyecto real compilado para producción y abierto en Chrome (la tabla dibuja,
// el menú «Medidas» abre y el evento «celda» llega). `datos` y `campos` son los
// mismos de los demás ejemplos.

export const MAS_FRAMEWORKS = {
    svelte: `<!-- App.svelte (Svelte 5) o +page.svelte (SvelteKit) -->
<script>
  import "tabla-dinamica";
  import "tabla-dinamica/estilos.css";

  let tabla;
  $effect(() => {
    tabla.cargar({ datos, campos });
  });
</script>

<tabla-dinamica bind:this={tabla} filas="sucursal" columnas="fecha:anio" medidas="total"
  oncelda={(e) => console.log(e.detail.filtros)}></tabla-dinamica>`,

    astro: `---
// src/pages/ventas.astro
---
<tabla-dinamica filas="sucursal" columnas="fecha:anio" medidas="total"></tabla-dinamica>

<script>
  import "tabla-dinamica";
  import "tabla-dinamica/estilos.css";

  const tabla = document.querySelector("tabla-dinamica");
  tabla.addEventListener("celda", (e) => console.log(e.detail.filtros));
  tabla.cargar({ datos, campos });
</script>`,

    reactRouter: `// app/routes/ventas.tsx (React Router 7 en modo framework)
import { useEffect, useRef } from "react";
import "tabla-dinamica/estilos.css";
import type { ElementoTablaDinamica } from "tabla-dinamica";

export default function Ventas() {
  const ref = useRef<ElementoTablaDinamica>(null);

  useEffect(() => {
    const tabla = ref.current!;
    const alTocar = (e: Event) => console.log((e as CustomEvent).detail.filtros);
    tabla.addEventListener("celda", alTocar);
    import("tabla-dinamica").then(() => tabla.cargar({ datos, campos }));
    return () => tabla.removeEventListener("celda", alTocar);
  }, []);

  return <tabla-dinamica ref={ref} filas="sucursal" columnas="fecha:anio" medidas="total" />;
}`,

    nuxtConfig: `// nuxt.config.ts
export default defineNuxtConfig({
  css: ["tabla-dinamica/estilos.css"],
  vue: { compilerOptions: { isCustomElement: (tag) => tag === "tabla-dinamica" } },
});`,

    nuxtPlugin: `// app/plugins/tabla-dinamica.client.js
import "tabla-dinamica";
export default defineNuxtPlugin(() => {});`,

    nuxt: `<!-- app/app.vue -->
<script setup>
const tabla = ref(null);
onMounted(() => tabla.value.cargar({ datos, campos }));
</script>

<template>
  <tabla-dinamica ref="tabla" filas="sucursal" columnas="fecha:anio" medidas="total"
    @celda="(e) => console.log(e.detail.filtros)" />
</template>`,

    preact: `import { useEffect, useRef } from "preact/hooks";
import "tabla-dinamica";
import "tabla-dinamica/estilos.css";

export function TablaVentas() {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.cargar({ datos, campos });
  }, []);

  return <tabla-dinamica ref={ref} filas="sucursal" columnas="fecha:anio" medidas="total"
    oncelda={(e) => console.log(e.detail.filtros)} />;
}`,

    jquery: `<link rel="stylesheet" href="node_modules/tabla-dinamica/dist/tabla_dinamica.css">
<script src="node_modules/jquery/dist/jquery.min.js"></script>

<tabla-dinamica id="ventas" filas="sucursal" columnas="fecha:anio" medidas="total"></tabla-dinamica>

<script type="module">
  import "./node_modules/tabla-dinamica/dist/tabla_dinamica.js";

  $("#ventas")
    .on("celda", (e) => console.log(e.detail.filtros))
    .get(0)
    .cargar({ datos, campos });
</script>`,

    lit: `import { LitElement, html } from "lit";
import "tabla-dinamica";
import "tabla-dinamica/estilos.css";

class TablaVentas extends LitElement {
  createRenderRoot() {
    return this;
  }

  firstUpdated() {
    this.querySelector("tabla-dinamica").cargar({ datos, campos });
  }

  render() {
    return html\`<tabla-dinamica filas="sucursal" columnas="fecha:anio" medidas="total"
      @celda=\${(e) => console.log(e.detail.filtros)}></tabla-dinamica>\`;
  }
}
customElements.define("tabla-ventas", TablaVentas);`,

    htmx: `<link rel="stylesheet" href="node_modules/tabla-dinamica/dist/tabla_dinamica.css">
<script src="node_modules/htmx.org/dist/htmx.min.js"></script>
<script type="module" src="node_modules/tabla-dinamica/dist/tabla_dinamica.js"></script>

<button hx-get="/tabla" hx-target="#destino">Ver ventas</button>
<div id="destino"></div>

<!-- Lo que devuelve /tabla: «fuente» es un JSON con { datos, campos } -->
<tabla-dinamica fuente="/ventas.json" filas="sucursal" columnas="fecha:anio" medidas="total"></tabla-dinamica>`,

    alpine: `<script type="module">
  import "./node_modules/tabla-dinamica/dist/tabla_dinamica.js";
  import Alpine from "./node_modules/alpinejs/dist/module.esm.js";
  Alpine.start();
</script>

<div x-data="{ datos: [...], campos: {...} }">
  <tabla-dinamica filas="sucursal" columnas="fecha:anio" medidas="total"
    x-init="$el.cargar({ datos, campos })"
    @celda="console.log($event.detail.filtros)"></tabla-dinamica>
</div>`,

    escritorio: `// Electron: main.js
const { app, BrowserWindow } = require("electron");

app.whenReady().then(() => {
  const ventana = new BrowserWindow({ width: 1200, height: 800 });
  ventana.loadFile("index.html");   // el mismo HTML que en JavaScript puro
});

// Tauri: el mismo HTML, servido desde frontendDist (tauri.conf.json)`,
};
