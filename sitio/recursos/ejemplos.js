// Ejemplos en vivo del sitio. Cada <tabla-dinamica data-ejemplo="…"> se carga
// recién cuando aparece en pantalla, con datos al azar en el idioma de la página.

import "../lib/tabla_dinamica.js";

const TEXTOS = JSON.parse(document.getElementById("textos-sitio").textContent);
const { demo, ui } = TEXTOS;

// Dos clientes se llaman igual a propósito: la tabla los separa por id.
const CLIENTES = [[1, "Ana Benítez"], [2, "Carlos Duarte"], [3, "Ana Benítez"], [4, "Luis Giménez"], [5, "Marta Ruiz"], [6, "Sofía Acosta"]];
const DIA = 86400000;

const rellenar = (texto, valores) => texto.replace(/\{(\w+)\}/g, (entero, clave) => (clave in valores ? valores[clave] : entero));

export const CAMPOS = {
    sucursal: { etiqueta: demo.campos.sucursal },
    categoria: { etiqueta: demo.campos.categoria },
    pago: { etiqueta: demo.campos.pago },
    fecha: { tipo: "fecha", etiqueta: demo.campos.fecha },
    momento: { tipo: "fechahora", etiqueta: demo.campos.momento },
    cliente: { tipo: "relacion", etiqueta: demo.campos.cliente },
    pagado: { tipo: "booleano", etiqueta: demo.campos.pagado },
    estado: { tipo: "seleccion", etiqueta: demo.campos.estado, opciones: demo.valores.estados },
    etiquetas: { tipo: "etiquetas", etiqueta: demo.campos.etiquetas, medida: true },
    cantidad: { tipo: "numero", etiqueta: demo.campos.cantidad, decimales: 1, agregador: "promedio" },
    total: { tipo: "numero", etiqueta: demo.campos.total, decimales: 0, formato: "moneda", moneda: demo.valores.moneda },
};

// La facturación de la demo principal (50.000 ventas) nunca pasa de Gs. 800.000 millones:
// son cifras de juguete, que no se parecen a las de ningún negocio real.
const TOPE_FACTURACION = 800_000_000_000;
const PROMEDIO_VENTA = (TOPE_FACTURACION * 0.97) / 50000;

/** Ventas al azar (distintas en cada visita) de 2025 a hoy. */
export function generarVentas(cantidad) {
    const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];
    const { sucursales, categorias, pagos, estados, etiquetas } = demo.valores;
    const desde = Date.UTC(2025, 0, 1);
    const dias = Math.max(1, Math.floor((Date.now() - desde) / DIA));
    // Las sucursales y las horas no pesan igual: así los ejemplos muestran algo.
    const peso = sucursales.map((_, i) => 0.6 + i * 0.12);
    const horas = [11, 12, 12, 13, 13, 13, 14, 19, 20, 20, 21, 21, 21, 22, 22, 23];
    const datos = new Array(cantidad);
    for (let i = 0; i < cantidad; i++) {
        const s = Math.floor(Math.random() * sucursales.length);
        const dia = Math.floor(Math.random() * dias);
        const hora = Math.random() < 0.85 ? elegir(horas) : Math.floor(Math.random() * 24);
        const unidades = 1 + Math.floor(Math.random() * 4);
        datos[i] = {
            sucursal: sucursales[s],
            categoria: elegir(categorias),
            pago: elegir(pagos),
            fecha: new Date(desde + dia * DIA).toISOString().slice(0, 10),
            // Hora de Asunción (UTC−3) guardada como UTC, como la entrega un ERP.
            momento: new Date(desde + dia * DIA + (hora + 3) * 3600000 + Math.floor(Math.random() * 60) * 60000).toISOString(),
            cliente: Math.random() < 0.06 ? false : elegir(CLIENTES),
            pagado: Math.random() < 0.8,
            estado: elegir(estados)[0],
            etiquetas: etiquetas.map((nombre, id) => [id + 1, nombre]).filter(() => Math.random() < 0.3),
            cantidad: unidades,
            total: Math.round(unidades * (15000 + Math.round(Math.random() * 40) * 1000) * peso[s]),
        };
    }
    // Se escala para que cada venta promedie lo mismo en todos los ejemplos: así la demo
    // principal queda siempre por debajo del tope, sin importar el azar.
    const escala = PROMEDIO_VENTA / (datos.reduce((suma, d) => suma + d.total, 0) / cantidad);
    for (const venta of datos) venta.total = Math.round((venta.total * escala) / 1000) * 1000;
    return datos;
}

function pulsar(grupo, boton) {
    for (const otro of grupo.querySelectorAll("button")) otro.setAttribute("aria-pressed", String(otro === boton));
}

/** Controles segmentados dentro de un contenedor: llama a `alCambiar(control, valor)`. */
function conectarControles(contenedor, alCambiar) {
    for (const grupo of contenedor.querySelectorAll("[data-control]")) {
        grupo.addEventListener("click", (evento) => {
            const boton = evento.target.closest("button");
            if (!boton) return;
            pulsar(grupo, boton);
            alCambiar(grupo.dataset.control, boton.dataset.valor);
        });
    }
}

function salida(nombre) {
    return document.querySelector(`[data-salida="${nombre}"]`);
}

function atributo(tabla, nombre, valor) {
    if (valor) tabla.setAttribute(nombre, valor);
    else tabla.removeAttribute(nombre);
}

/** Lo propio de cada ejemplo, después de cargar sus datos. */
const PREPARAR = {
    principal(tabla) {
        const ventana = document.getElementById("marco-principal");
        conectarControles(ventana, (control, valor) => {
            if (control === "densidad") atributo(tabla, "densidad", valor === "normal" ? "" : valor);
            if (control === "estilo") {
                ventana.className = `ventana plana${valor === "base" ? "" : ` estilo-${valor}`}`;
                atributo(tabla, "tema", valor === "heredar" ? "heredar" : "");
            }
        });
        // La ventana está inclinada en 3D. Al usarla queda plana para siempre, y si
        // se toca mientras se endereza, se endereza al instante: los menús de la tabla
        // se ubican bien solo sobre una ventana sin transformación.
        const enderezar = () => {
            if (ventana.classList.contains("plana")) return;
            if (getComputedStyle(ventana).transform !== "none") {
                ventana.style.transition = "none";
                ventana.classList.add("plana");
                void ventana.offsetWidth;
                requestAnimationFrame(() => ventana.style.removeProperty("transition"));
            }
            ventana.classList.add("plana");
        };
        ventana.addEventListener("pointerdown", enderezar, true);
        ventana.addEventListener("focusin", enderezar);
    },
    agrupar(tabla) {
        // Solo la primera sucursal abierta: alcanza para ver el segundo nivel sin una tabla interminable.
        const estado = tabla.estado;
        const primera = tabla.vista.filas.find((f) => f.nivel === 1)?.titulo;
        tabla.restaurar({ ...estado, filas: { ...estado.filas, abiertos: [[], ...(primera ? [[primera]] : [])] } });
    },
    filtros(tabla) {
        const [, primero, segundo] = demo.valores.pagos;
        tabla.filtrar([{ campo: "pago", valores: [primero, segundo] }, { campo: "fecha", desde: "2026-01-01" }]);
    },
    estado(tabla) {
        const contenedor = tabla.closest(".funcionalidad");
        const pre = salida("estado");
        let guardado = null;
        contenedor.addEventListener("click", async (evento) => {
            const accion = evento.target.closest("[data-accion-estado]")?.dataset.accionEstado;
            if (!accion) return;
            if (accion === "guardar") {
                guardado = JSON.stringify(tabla.estado);
                pre.textContent = `${rellenar(ui.estado_guardado, { n: guardado.length })}\n${JSON.stringify(tabla.estado, null, 1)}`;
                contenedor.querySelector('[data-accion-estado="restaurar"]').disabled = false;
            } else if (accion === "cambiar") {
                tabla.invertir();
            } else if (accion === "restaurar" && guardado) {
                tabla.restaurar(JSON.parse(guardado));
                pre.textContent = ui.estado_restaurado;
            } else if (accion === "datos") {
                await tabla.actualizar(generarVentas(4000));
                pre.textContent = ui.datos_actualizados;
            }
        });
    },
    eventos(tabla) {
        tabla.addEventListener("celda", (evento) => {
            salida("eventos").textContent = JSON.stringify(evento.detail, null, 2);
        });
    },
    exportar(tabla) {
        tabla.closest(".funcionalidad").querySelector("[data-descargar]").addEventListener("click", () => tabla.descargar());
    },
    estilos(tabla) {
        conectarControles(tabla.closest(".ejemplo"), (control, valor) => atributo(tabla, control, valor));
    },
    idiomas(tabla, datos) {
        conectarControles(tabla.closest(".ejemplo"), (_, idioma) => tabla.cargar({ datos, campos: CAMPOS, idioma }));
    },
};

const CANTIDADES = { principal: 50000 };

async function cargarEjemplo(tabla) {
    const id = tabla.dataset.ejemplo;
    const cantidad = CANTIDADES[id] ?? 4000;
    const inicio = performance.now();
    const datos = generarVentas(cantidad);
    await tabla.cargar({ datos, campos: CAMPOS });
    if (id === "principal") {
        document.getElementById("cifra-tiempo").textContent = `${Math.round(performance.now() - inicio)} ms`;
        document.getElementById("pie-principal").textContent = rellenar(TEXTOS.introduccion.listo, {
            n: cantidad.toLocaleString(TEXTOS.locale),
        });
    }
    PREPARAR[id]?.(tabla, datos);
}

// Cada ejemplo se carga al acercarse a la pantalla: la página abre rápido aunque tenga muchos.
const pendientes = new IntersectionObserver((entradas) => {
    for (const entrada of entradas) {
        if (!entrada.isIntersecting) continue;
        pendientes.unobserve(entrada.target);
        cargarEjemplo(entrada.target).catch((error) => console.error(error));
    }
}, { rootMargin: "400px 0px" });

for (const tabla of document.querySelectorAll("tabla-dinamica[data-ejemplo]")) {
    pendientes.observe(tabla);
}
