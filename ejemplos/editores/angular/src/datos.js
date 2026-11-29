// Ventas de ejemplo, al azar, para ver la tabla funcionando sin backend.
// En tu proyecto, «datos» es la lista que ya trae tu API o tu base de datos.

const SUCURSALES = ["Centro", "Norte", "Sur", "Este"];
const CATEGORIAS = ["Bebidas", "Comidas", "Postres"];
const PAGOS = ["Efectivo", "Tarjeta", "Transferencia"];
const DIA = 86400000;

/**
 * Qué es cada propiedad de los registros: la tabla agrupa y formatea según el tipo.
 * @type {Record<string, import("tabla-dinamica").DefinicionCampo>}
 */
export const campos = {
  sucursal: { etiqueta: "Sucursal" },
  categoria: { etiqueta: "Categoría" },
  pago: { etiqueta: "Pago" },
  fecha: { tipo: "fecha", etiqueta: "Fecha" },
  cantidad: { tipo: "numero", etiqueta: "Cantidad", decimales: 0 },
  total: { tipo: "numero", etiqueta: "Total", decimales: 0, formato: "moneda", moneda: "PYG" },
};

/**
 * Arma ventas al azar desde enero de 2025 hasta hoy.
 * @param {number} cantidad cuántas ventas generar
 * @returns {Record<string, unknown>[]} registros con las propiedades de `campos`
 */
export function generarDatos(cantidad = 5000) {
  const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];
  const desde = Date.UTC(2025, 0, 1);
  const dias = Math.max(1, Math.floor((Date.now() - desde) / DIA));
  return Array.from({ length: cantidad }, () => {
    const cantidad = 1 + Math.floor(Math.random() * 4);
    return {
      sucursal: elegir(SUCURSALES),
      categoria: elegir(CATEGORIAS),
      pago: elegir(PAGOS),
      fecha: new Date(desde + Math.floor(Math.random() * dias) * DIA).toISOString().slice(0, 10),
      cantidad,
      total: cantidad * (15000 + Math.floor(Math.random() * 40) * 1000),
    };
  });
}

export const datos = generarDatos();
