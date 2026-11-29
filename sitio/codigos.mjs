// Código de ejemplo del sitio: configuración de los ejemplos en vivo y los
// fragmentos de cada framework. Es igual para todos los idiomas.

/** Ejemplos en vivo: lo que se muestra y el código que lo arma, con los mismos atributos. */
export const EJEMPLOS = {
    principal: { filas: "sucursal", columnas: "fecha:anio", medidas: "total,total:var_columna", orden: "total desc", abreviar: true },
    agrupar: { filas: "sucursal,categoria", columnas: "pago", medidas: "total", abreviar: true },
    fechas: { filas: "fecha:numero_mes", columnas: "fecha:anio", medidas: "total", abreviar: true },
    hora: { filas: "momento:hora", columnas: "momento:dia_semana", medidas: "__recuento" },
    tipos: { filas: "cliente", columnas: "estado", medidas: "__recuento,etiquetas" },
    medidas: { filas: "categoria", medidas: "total,cantidad,__recuento,cliente", abreviar: true },
    mostrar: { filas: "sucursal", medidas: "total,total:pct_total,total:ranking,total:acumulado", abreviar: true },
    filtros: { filas: "sucursal", columnas: "pago", medidas: "total", abreviar: true },
    estado: { filas: "sucursal", columnas: "pago", medidas: "total", abreviar: true },
    eventos: { filas: "sucursal", columnas: "fecha:anio", medidas: "total", abreviar: true },
    exportar: { filas: "sucursal", columnas: "fecha:trimestre", medidas: "total", titulo: "Ventas", abreviar: true },
    estilos: { filas: "categoria", columnas: "pagado", medidas: "total", abreviar: true },
    idiomas: { filas: "fecha:mes", columnas: "pagado", medidas: "__recuento,total:pct_total" },
};

export const FRAMEWORKS = {
    puro: `npm install tabla-dinamica

// main.js (Vite, webpack, esbuild… o directo en el navegador)
import "tabla-dinamica";
import "tabla-dinamica/estilos.css";

const tabla = document.querySelector("tabla-dinamica");
await tabla.cargar({ datos, campos });

tabla.addEventListener("celda", (e) => console.log(e.detail.filtros));`,
    react: `import { useEffect, useRef } from "react";
import "tabla-dinamica";
import "tabla-dinamica/estilos.css";

export function TablaVentas({ datos, campos }) {
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.cargar({ datos, campos });
  }, [datos, campos]);

  useEffect(() => {
    const tabla = ref.current;
    const alTocar = (e) => console.log(e.detail.filtros);
    tabla.addEventListener("celda", alTocar);
    return () => tabla.removeEventListener("celda", alTocar);
  }, []);

  return <tabla-dinamica ref={ref} filas="sucursal" columnas="fecha:mes" medidas="total" />;
}`,
    reactTipos: `// tabla-dinamica.d.ts — para usar <tabla-dinamica> en TSX
import type { ElementoTablaDinamica } from "tabla-dinamica";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "tabla-dinamica": React.DetailedHTMLProps<React.HTMLAttributes<ElementoTablaDinamica>, ElementoTablaDinamica> & {
        filas?: string; columnas?: string; medidas?: string; orden?: string;
        idioma?: string; tema?: "auto" | "claro" | "oscuro" | "heredar"; densidad?: string;
      };
    }
  }
}`,
    next: `"use client";
// app/ventas/tabla-ventas.jsx — Next.js (App Router)
import { useEffect, useRef } from "react";
import "tabla-dinamica/estilos.css";

export default function TablaVentas({ datos, campos }) {
  const ref = useRef(null);

  useEffect(() => {
    let vigente = true;
    // Se carga solo en el navegador: en el servidor no hay elementos personalizados.
    import("tabla-dinamica").then(() => {
      if (vigente) ref.current?.cargar({ datos, campos });
    });
    return () => { vigente = false; };
  }, [datos, campos]);

  return <tabla-dinamica ref={ref} filas="sucursal" medidas="total" />;
}`,
    vueConfig: `// vite.config.js — que Vue no intente resolverlo como componente propio
import vue from "@vitejs/plugin-vue";

export default {
  plugins: [vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === "tabla-dinamica" } } })],
};`,
    vue: `<script setup>
import { onMounted, ref, watch } from "vue";
import "tabla-dinamica";
import "tabla-dinamica/estilos.css";

const props = defineProps({ datos: Array, campos: Object });
const tabla = ref(null);
const cargar = () => tabla.value?.cargar({ datos: props.datos, campos: props.campos });

onMounted(cargar);
watch(() => props.datos, cargar);
</script>

<template>
  <tabla-dinamica ref="tabla" filas="sucursal" medidas="total" @celda="(e) => console.log(e.detail)" />
</template>`,
    angular: `// ventas.component.ts — Angular (componente standalone)
import { AfterViewInit, Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, Input, ViewChild } from "@angular/core";
import type { ElementoTablaDinamica } from "tabla-dinamica";
import "tabla-dinamica";

@Component({
  selector: "app-ventas",
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`<tabla-dinamica #tabla filas="sucursal" medidas="total" (celda)="alTocar($event)"></tabla-dinamica>\`,
})
export class VentasComponent implements AfterViewInit {
  @ViewChild("tabla") tabla!: ElementRef<ElementoTablaDinamica>;
  @Input() datos: Record<string, unknown>[] = [];
  @Input() campos: Record<string, object> = {};

  ngAfterViewInit() {
    this.tabla.nativeElement.cargar({ datos: this.datos, campos: this.campos });
  }

  alTocar(evento: Event) {
    console.log((evento as CustomEvent).detail);
  }
}

// angular.json → "styles": ["node_modules/tabla-dinamica/dist/tabla_dinamica.css"]`,
    solid: `import { onMount } from "solid-js";
import "tabla-dinamica";
import "tabla-dinamica/estilos.css";

export function TablaVentas(props) {
  let tabla;
  onMount(() => tabla.cargar({ datos: props.datos, campos: props.campos }));

  return (
    <tabla-dinamica ref={tabla} filas="sucursal" medidas="total" on:celda={(e) => console.log(e.detail)} />
  );
}`,
    node: `import { MotorTabla } from "tabla-dinamica";
import { writeFileSync } from "node:fs";

const motor = await MotorTabla.crear({ datos, campos, idioma: "es", zonaHoraria: "America/Asuncion" });
motor.filas(["sucursal"]);
motor.columnas(["fecha:anio"]);
const vista = motor.medidas(["total", "total:pct_total"]);

console.log(vista.filas.map((f) => [f.titulo, ...f.valores]));
writeFileSync("ventas.xlsx", motor.xlsx("Ventas"));`,
    campos: `const campos = {
  sucursal: { etiqueta: "Sucursal" },
  cliente:  { tipo: "relacion", etiqueta: "Cliente" },       // [id, "nombre"]
  pagado:   { tipo: "booleano", etiqueta: "Pagado" },
  estado:   { tipo: "seleccion", opciones: [["borrador", "Borrador"], ["hecho", "Hecho"]] },
  etiquetas:{ tipo: "etiquetas" },                           // lista de valores
  fecha:    { tipo: "fecha" },                               // "2026-11-28"
  momento:  { tipo: "fechahora" },                           // ISO, o UTC sin zona
  total:    { tipo: "numero", decimales: 0, formato: "moneda", moneda: "PYG" },
};`,
};
