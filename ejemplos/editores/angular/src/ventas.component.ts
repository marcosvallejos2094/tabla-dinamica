import { AfterViewInit, Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, signal, ViewChild } from "@angular/core";
import type { ElementoTablaDinamica } from "tabla-dinamica";
import "tabla-dinamica";
import { campos, datos } from "./datos.js";

@Component({
  selector: "app-ventas",
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <tabla-dinamica #tabla filas="sucursal" columnas="fecha:anio" medidas="total,total:var_columna" abreviar
      (celda)="alTocar($event)"></tabla-dinamica>
    <p>{{ filtros() ?? "Tocá una celda." }}</p>
  `,
})
export class VentasComponent implements AfterViewInit {
  @ViewChild("tabla") tabla!: ElementRef<ElementoTablaDinamica>;
  filtros = signal<string | null>(null);

  ngAfterViewInit() {
    this.tabla.nativeElement.cargar({ datos, campos });
  }

  alTocar(evento: Event) {
    this.filtros.set(JSON.stringify((evento as CustomEvent).detail.filtros));
  }
}
