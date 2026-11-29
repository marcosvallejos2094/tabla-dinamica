// Escenarios de ejemplo: datos simulados y la tabla que se arma con ellos.
// Cada función es autocontenida (no usa nada de afuera): el editor copia su
// código tal cual, así lo que se ve en la página es lo mismo que se edita.
// `v` son los valores en el idioma de la página, `e` las etiquetas de los
// campos y `azar` un generador con semilla fija (cada visita ve lo mismo).

/** Generador con semilla (mulberry32): mismos datos en cada visita y en el editor. */
export function crearAzar(semilla) {
    let estado = semilla >>> 0;
    return () => {
        estado = (estado + 0x6d2b79f5) >>> 0;
        let t = estado;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export const CASOS = [
    {
        id: "ventas",
        // Aplicación de ejemplo: íconos del menú (en orden) y su color propio.
        iconos: ["inicio", "grafico", "caja", "personas", "documento", "ajustes"],
        color: "verde",
        registros: 60000,
        atributos: { filas: "sucursal", columnas: "fecha:anio", medidas: "total,total:pct_total" },
        detalle: ["fecha", "sucursal", "categoria", "total"],
        indicadores(datos) {
            const total = datos.reduce((s, d) => s + d.total, 0);
            const porSucursal = new Map();
            for (const d of datos) porSucursal.set(d.sucursal, (porSucursal.get(d.sucursal) ?? 0) + d.total);
            const lider = [...porSucursal].sort((a, b) => b[1] - a[1])[0][0];
            return [["moneda", total], ["numero", datos.length], ["moneda", total / datos.length], ["texto", lider]];
        },
        campos: (e, v) => ({
            sucursal: { etiqueta: e.sucursal },
            canal: { etiqueta: e.canal },
            categoria: { etiqueta: e.categoria },
            fecha: { tipo: "fecha", etiqueta: e.fecha },
            total: { tipo: "numero", etiqueta: e.total, decimales: 0, formato: "moneda", moneda: v.moneda },
        }),
        generar(cantidad, v, azar) {
            const elegir = (lista) => lista[Math.floor(azar() * lista.length)];
            const desde = Date.UTC(2025, 0, 1);
            const datos = [];
            for (let i = 0; i < cantidad; i++) {
                const s = Math.floor(azar() * v.sucursales.length);
                // Las sucursales no venden igual y el último trimestre del año sube.
                const dia = Math.floor(azar() * 697);
                const mes = new Date(desde + dia * 86400000).getUTCMonth();
                const temporada = mes >= 9 ? 1.25 : 1;
                datos.push({
                    sucursal: v.sucursales[s],
                    canal: elegir(v.canales),
                    categoria: elegir(v.categorias),
                    fecha: new Date(desde + dia * 86400000).toISOString().slice(0, 10),
                    total: Math.round((20 + azar() * 180) * (0.6 + s * 0.15) * temporada) * 1000,
                });
            }
            return datos;
        },
    },
    {
        id: "inventario",
        // Aplicación de ejemplo: íconos del menú (en orden) y su color propio.
        iconos: ["inicio", "caja", "carrito", "camion", "flechas", "ajustes"],
        color: "ambar",
        registros: 6000,
        atributos: { filas: "deposito,categoria", columnas: "bajo_minimo", medidas: "valor" },
        detalle: ["categoria", "proveedor", "existencias", "valor"],
        indicadores(datos) {
            const valor = datos.reduce((s, d) => s + d.valor, 0);
            const bajos = datos.filter((d) => d.bajo_minimo).length;
            return [["moneda", valor], ["numero", datos.length], ["numero", bajos], ["numero", new Set(datos.map((d) => d.deposito)).size]];
        },
        campos: (e, v) => ({
            deposito: { etiqueta: e.deposito },
            categoria: { etiqueta: e.categoria },
            proveedor: { tipo: "relacion", etiqueta: e.proveedor },
            bajo_minimo: { tipo: "booleano", etiqueta: e.bajo_minimo },
            existencias: { tipo: "numero", etiqueta: e.existencias, decimales: 0 },
            valor: { tipo: "numero", etiqueta: e.valor, decimales: 0, formato: "moneda", moneda: v.moneda },
        }),
        generar(cantidad, v, azar) {
            const elegir = (lista) => lista[Math.floor(azar() * lista.length)];
            const proveedores = v.proveedores.map((nombre, i) => [i + 1, nombre]);
            const datos = [];
            // Un registro por producto y depósito.
            for (let i = 0; i < cantidad; i++) {
                const existencias = Math.floor(azar() ** 2 * 400);
                const minimo = 20 + Math.floor(azar() * 60);
                datos.push({
                    deposito: v.depositos[i % v.depositos.length],
                    categoria: elegir(v.categorias),
                    proveedor: elegir(proveedores),
                    bajo_minimo: existencias < minimo,
                    existencias,
                    valor: existencias * (5 + Math.floor(azar() * 95)) * 1000,
                });
            }
            return datos;
        },
    },
    {
        id: "asistencia",
        // Aplicación de ejemplo: íconos del menú (en orden) y su color propio.
        iconos: ["inicio", "reloj", "tarjeta", "sol", "documento", "ajustes"],
        color: "violeta",
        registros: 24000,
        atributos: { filas: "area", columnas: "entrada:dia_semana", medidas: "horas" },
        detalle: ["entrada", "empleado", "tarde", "horas"],
        indicadores(datos) {
            const horas = datos.reduce((s, d) => s + d.horas, 0) / datos.length;
            const tarde = datos.filter((d) => d.tarde).length / datos.length;
            return [["numero", new Set(datos.map((d) => d.empleado[0])).size], ["decimal", horas], ["porcentaje", tarde], ["numero", datos.length]];
        },
        campos: (e) => ({
            area: { etiqueta: e.area },
            empleado: { tipo: "relacion", etiqueta: e.empleado },
            entrada: { tipo: "fechahora", etiqueta: e.entrada },
            tarde: { tipo: "booleano", etiqueta: e.tarde },
            horas: { tipo: "numero", etiqueta: e.horas, decimales: 1, agregador: "promedio" },
        }),
        generar(cantidad, v, azar) {
            const desde = Date.UTC(2026, 0, 5);
            const datos = [];
            const personas = 120;
            for (let dia = 0; datos.length < cantidad; dia++) {
                const semana = dia % 7; // 0 = lunes
                if (semana === 6) continue; // domingo cerrado
                for (let p = 0; p < personas && datos.length < cantidad; p++) {
                    // El sábado trabajan cocina, caja y delivery, media jornada.
                    if (semana === 5 && p % v.areas.length > 2) continue;
                    if (azar() < 0.04) continue; // ausencias
                    const indice = p % v.areas.length;
                    const area = v.areas[indice];
                    // Cada área tiene su jornada; delivery hace más horas.
                    const base = [9.5, 8.5, 10.5, 9, 8, 8.5][indice] ?? 9;
                    // Los lunes se llega más tarde; hora de Asunción guardada en UTC (+3).
                    const atraso = Math.max(0, (azar() - (semana === 0 ? 0.45 : 0.8)) * 90);
                    const minutos = 7 * 60 + 50 + Math.floor(azar() * 15) + Math.floor(atraso);
                    const entrada = desde + dia * 86400000 + (minutos + 180) * 60000;
                    // El viernes se sale antes.
                    const jornada = semana === 5 ? 4.5 : base + azar() * 0.6 - atraso / 60 - (semana === 4 ? 0.8 : 0);
                    datos.push({
                        area,
                        empleado: [p + 1, `${v.nombres[p % v.nombres.length]} ${v.apellidos[(p * 7) % v.apellidos.length]}`],
                        entrada: new Date(entrada).toISOString(),
                        tarde: minutos > 8 * 60 + 10,
                        horas: Math.round(jornada * 10) / 10,
                    });
                }
            }
            return datos;
        },
    },
    {
        id: "gastos",
        // Aplicación de ejemplo: íconos del menú (en orden) y su color propio.
        iconos: ["inicio", "billetera", "torta", "camion", "documento", "ajustes"],
        color: "azul",
        registros: 25000,
        atributos: { filas: "centro", columnas: "fecha:trimestre", medidas: "monto,monto:var_columna" },
        detalle: ["fecha", "cuenta", "proveedor", "monto"],
        indicadores(datos) {
            const total = datos.reduce((s, d) => s + d.monto, 0);
            const anio = datos.filter((d) => d.fecha >= "2026").reduce((s, d) => s + d.monto, 0);
            const porCentro = new Map();
            for (const d of datos) porCentro.set(d.centro, (porCentro.get(d.centro) ?? 0) + d.monto);
            const mayor = [...porCentro].sort((a, b) => b[1] - a[1])[0][0];
            return [["moneda", total], ["moneda", anio], ["texto", mayor], ["numero", new Set(datos.map((d) => d.proveedor[0])).size]];
        },
        campos: (e, v) => ({
            centro: { etiqueta: e.centro },
            cuenta: { etiqueta: e.cuenta },
            proveedor: { tipo: "relacion", etiqueta: e.proveedor },
            fecha: { tipo: "fecha", etiqueta: e.fecha },
            monto: { tipo: "numero", etiqueta: e.monto, decimales: 0, formato: "moneda", moneda: v.moneda },
        }),
        generar(cantidad, v, azar) {
            const elegir = (lista) => lista[Math.floor(azar() * lista.length)];
            const proveedores = v.proveedores.map((nombre, i) => [i + 1, nombre]);
            const desde = Date.UTC(2025, 0, 1);
            const datos = [];
            for (let i = 0; i < cantidad; i++) {
                const c = Math.floor(azar() * v.centros.length);
                const dia = Math.floor(azar() * 697);
                // Un centro de costo se dispara a mitad de 2026: la variación lo muestra.
                const salto = c === 2 && dia > 540 ? 1.6 : 1;
                datos.push({
                    centro: v.centros[c],
                    cuenta: elegir(v.cuentas),
                    proveedor: elegir(proveedores),
                    fecha: new Date(desde + dia * 86400000).toISOString().slice(0, 10),
                    monto: Math.round((50 + azar() * 950) * (1 + c * 0.2) * salto) * 1000,
                });
            }
            return datos;
        },
    },
    {
        id: "delivery",
        // Aplicación de ejemplo: íconos del menú (en orden) y su color propio.
        iconos: ["inicio", "bolsa", "ruta", "lugar", "documento", "ajustes"],
        color: "naranja",
        registros: 80000,
        atributos: { filas: "zona", columnas: "pedido:hora", medidas: "minutos" },
        detalle: ["pedido", "zona", "minutos", "importe"],
        indicadores(datos) {
            const minutos = datos.reduce((s, d) => s + d.minutos, 0) / datos.length;
            // Hora local de Asunción (UTC−3): la misma que muestra la tabla.
            const porHora = new Map();
            for (const d of datos) {
                const hora = (new Date(d.pedido).getUTCHours() + 21) % 24;
                porHora.set(hora, (porHora.get(hora) ?? 0) + 1);
            }
            const pico = [...porHora].sort((a, b) => b[1] - a[1])[0][0];
            const porZona = new Map();
            for (const d of datos) {
                const [suma = 0, cantidad = 0] = porZona.get(d.zona) ?? [];
                porZona.set(d.zona, [suma + d.minutos, cantidad + 1]);
            }
            const lenta = [...porZona].sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1])[0][0];
            return [["numero", datos.length], ["numero", minutos], ["texto", `${String(pico).padStart(2, "0")}:00`], ["texto", lenta]];
        },
        campos: (e, v) => ({
            zona: { etiqueta: e.zona },
            canal: { etiqueta: e.canal },
            pedido: { tipo: "fechahora", etiqueta: e.pedido },
            minutos: { tipo: "numero", etiqueta: e.minutos, decimales: 0, agregador: "promedio" },
            importe: { tipo: "numero", etiqueta: e.importe, decimales: 0, formato: "moneda", moneda: v.moneda },
        }),
        generar(cantidad, v, azar) {
            const elegir = (lista) => lista[Math.floor(azar() * lista.length)];
            const horas = [11, 12, 12, 13, 13, 14, 18, 19, 20, 20, 21, 21, 21, 22, 22];
            const desde = Date.UTC(2026, 5, 1);
            const datos = [];
            for (let i = 0; i < cantidad; i++) {
                const z = Math.floor(azar() * v.zonas.length);
                const hora = elegir(horas);
                const dia = Math.floor(azar() * 180);
                // En las horas pico se tarda más, y más en las zonas lejanas.
                const pico = hora === 13 || hora === 21 ? 12 : 0;
                const momento = desde + dia * 86400000 + (hora + 3) * 3600000 + Math.floor(azar() * 3600000);
                datos.push({
                    zona: v.zonas[z],
                    canal: elegir(v.canales),
                    pedido: new Date(momento).toISOString(),
                    minutos: Math.round(22 + z * 3 + pico + azar() * 15),
                    importe: Math.round(40 + azar() * 160) * 1000,
                });
            }
            return datos;
        },
    },
    {
        id: "soporte",
        // Aplicación de ejemplo: íconos del menú (en orden) y su color propio.
        iconos: ["inicio", "ticket", "personas", "libro", "documento", "ajustes"],
        color: "celeste",
        registros: 15000,
        atributos: { filas: "etiquetas", columnas: "prioridad", medidas: "__recuento,horas" },
        detalle: ["abierto", "estado", "etiquetas", "horas"],
        indicadores(datos, v) {
            const resuelto = v.estados[2][0];
            const alta = v.prioridades[0][0];
            const horas = datos.reduce((s, d) => s + d.horas, 0) / datos.length;
            return [["numero", datos.length], ["numero", datos.filter((d) => d.estado !== resuelto).length], ["decimal", horas], ["numero", datos.filter((d) => d.prioridad === alta).length]];
        },
        campos: (e, v) => ({
            prioridad: { tipo: "seleccion", etiqueta: e.prioridad, opciones: v.prioridades },
            estado: { tipo: "seleccion", etiqueta: e.estado, opciones: v.estados },
            etiquetas: { tipo: "etiquetas", etiqueta: e.etiquetas },
            agente: { tipo: "relacion", etiqueta: e.agente },
            abierto: { tipo: "fecha", etiqueta: e.abierto },
            horas: { tipo: "numero", etiqueta: e.horas, decimales: 1, agregador: "promedio" },
        }),
        generar(cantidad, v, azar) {
            const elegir = (lista) => lista[Math.floor(azar() * lista.length)];
            const agentes = v.agentes.map((nombre, i) => [i + 1, nombre]);
            const etiquetas = v.etiquetas.map((nombre, i) => [i + 1, nombre]);
            const desde = Date.UTC(2026, 0, 1);
            const datos = [];
            for (let i = 0; i < cantidad; i++) {
                const prioridad = v.prioridades[azar() < 0.2 ? 0 : azar() < 0.6 ? 1 : 2][0];
                // Un ticket puede llevar varias etiquetas: cuenta en cada una y una vez en el total.
                const propias = etiquetas.filter(() => azar() < 0.28);
                const lento = propias.some(([id]) => id === 3) ? 2 : 1;
                datos.push({
                    prioridad,
                    // La mayoría ya se resolvió; quedan algunos abiertos y en curso.
                    estado: v.estados[azar() < 0.8 ? 2 : azar() < 0.5 ? 1 : 0][0],
                    etiquetas: propias,
                    agente: elegir(agentes),
                    abierto: new Date(desde + Math.floor(azar() * 330) * 86400000).toISOString().slice(0, 10),
                    horas: Math.round((prioridad === v.prioridades[0][0] ? 3 : 12 + azar() * 30) * lento * 10) / 10,
                });
            }
            return datos;
        },
    },
];
