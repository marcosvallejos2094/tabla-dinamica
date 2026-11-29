/**
 * `<tabla-dinamica>`: estado del componente y manejo de eventos. El HTML
 * sale de `plantillas.js` y el cálculo, de `MotorTabla`.
 *
 * Atributos: `filas`, `columnas`, `medidas` (listas con coma), `orden`
 * (p. ej. `total desc`), `recuento`, `titulo`, `idioma`, `zona-horaria`,
 * `fuente` (URL de un JSON `{ campos, datos }`), `sin-enlace` y
 * `nombre-archivo`. Eventos: `celda` al tocar un valor y `cambio` cuando
 * cambia la vista.
 */

import { MEDIDA_RECUENTO, tipoDe } from "../motor/constantes.js";
import { MotorTabla } from "../motor/motor.js";
import { crearFormato } from "./formatos.js";
import {
    htmlBarra, htmlCamposFiltro, htmlChips, htmlEsqueleto, htmlMenuAgrupar, htmlMenuMedidas, htmlPanelFiltro,
    htmlSubmenuModos, htmlSubmenuPeriodos, htmlTabla, textoSinTabla,
} from "./plantillas.js";
import { alternarMedida, alternarModo, nombresActivos } from "./medidas.js";
import { MenusFlotantes } from "./menus.js";
import { textosPara } from "../idiomas.js";
import { escapar, leerOrden, listaAtributo } from "./utilidades.js";

const ClaseBase = globalThis.HTMLElement ?? class {};

export class ElementoTablaDinamica extends ClaseBase {
    #motor = null;
    #vista = null;
    #idioma = "es-PY";
    // Locale para números, orden y búsqueda: el del idioma, o el que declare su paquete
    // (guaraní y jopara no existen en Intl y se formatean como es-PY).
    #locale = "es-PY";
    /** Textos del idioma en uso; `#textosPropios` son los que pasó el proyecto. */
    #textos = textosPara();
    #textosPropios;
    #titulo = "";
    #zonaHoraria;
    #formatos = new Map();
    /** Menús flotantes; el abierto guarda `destino` (agrupar) o `campoFiltro` y `busqueda`. */
    #menus = new MenusFlotantes(this);
    #cargaActual = 0;
    #armado = false;
    #alTocarAfuera = (evento) => {
        // Dentro de un Shadow DOM (Lit, Stencil…), el documento ve el toque sobre
        // el anfitrión: el recorrido real del evento dice dónde fue de verdad.
        const objetivo = evento.composedPath?.()[0] ?? evento.target;
        if (this.#menus.abierto && !this.#menus.contiene(objetivo)) {
            this.#menus.cerrar();
        }
    };

    static get observedAttributes() {
        return ["fuente", "abreviar"];
    }

    connectedCallback() {
        if (!this.#armado) {
            this.#armar();
            this.#armado = true;
        }
        document.addEventListener("pointerdown", this.#alTocarAfuera, true);
        if (this.hasAttribute("fuente") && !this.#motor) {
            this.#cargarFuente();
        }
    }

    disconnectedCallback() {
        document.removeEventListener("pointerdown", this.#alTocarAfuera, true);
        this.#menus.cerrar();
    }

    attributeChangedCallback(nombre, anterior, nuevo) {
        if (nombre === "fuente" && this.#armado && nuevo && nuevo !== anterior) {
            this.#cargarFuente();
        }
        // Prender o apagar «abreviar» redibuja con los formatos nuevos, sin recalcular.
        if (nombre === "abreviar" && (anterior === null) !== (nuevo === null)) {
            this.#formatos.clear();
            if (this.#motor && this.#vista) this.#pintar();
        }
    }

    // --- API pública -------------------------------------------------------

    /** El motor actual, para uso avanzado. */
    get motor() {
        return this.#motor;
    }

    /** La última vista dibujada. */
    get vista() {
        return this.#vista;
    }

    /** Estado actual para guardarlo (en la URL, en una base…). */
    get estado() {
        return this.#motor?.estado() ?? null;
    }

    /**
     * Carga datos y dibuja. Lo que no se pase sale de los atributos.
     * @param {OpcionesCarga} opciones
     */
    async cargar(opciones = {}) {
        const { datos, campos, filas, columnas, medidas, idioma, orden, recuento, titulo, zonaHoraria, textos } = opciones;
        const idiomaElegido = idioma ?? this.getAttribute("idioma") ?? "es-PY";
        await this.#conCarga(async () => {
            this.#zonaHoraria = zonaHoraria ?? this.getAttribute("zona-horaria") ?? undefined;
            const motor = await MotorTabla.crear({
                datos: datos ?? [],
                campos: campos ?? {},
                zonaHoraria: this.#zonaHoraria,
                idioma: idiomaElegido,
                textos,
            });
            return () => {
                this.#motor = motor;
                this.#idioma = idiomaElegido;
                this.#locale = motor.textos.intl ?? idiomaElegido;
                this.#textosPropios = textos;
                this.#usarTextos(motor.textos);
                this.#titulo = titulo ?? this.getAttribute("titulo") ?? "";
                this.#formatos.clear();
                const activas = [...(medidas ?? listaAtributo(this, "medidas") ?? [])];
                // El recuento va primero si se pide o si no hay otra medida.
                const conRecuento = recuento ?? this.hasAttribute("recuento");
                if ((conRecuento || activas.length === 0) && !activas.includes(MEDIDA_RECUENTO)) {
                    activas.unshift(MEDIDA_RECUENTO);
                }
                // Orden inicial: ordena las filas por la columna total.
                const ordenInicial = leerOrden(orden ?? this.getAttribute("orden"));
                // Todo en un solo cálculo (antes eran tres o cuatro).
                return motor.configurar({
                    filas: filas ?? listaAtributo(this, "filas") ?? [],
                    columnas: columnas ?? listaAtributo(this, "columnas") ?? [],
                    medidas: activas,
                    orden: ordenInicial && activas.includes(ordenInicial[0]) ? ordenInicial : undefined,
                });
            };
        });
    }

    /**
     * Reemplaza los datos y conserva la vista: niveles, grupos abiertos,
     * medidas, orden y filtros.
     */
    async actualizar(datos) {
        if (!this.#motor) {
            await this.cargar({ datos });
            return;
        }
        const estado = this.#motor.estado();
        const campos = this.#motor.campos;
        await this.#conCarga(async () => {
            const motor = await MotorTabla.crear({
                datos,
                campos,
                zonaHoraria: this.#zonaHoraria,
                idioma: this.#idioma,
                textos: this.#textosPropios,
            });
            return () => {
                this.#motor = motor;
                return motor.restaurar(estado);
            };
        });
    }

    restaurar(estado) {
        this.#aplicar((m) => m.restaurar(estado));
    }

    /** Ver `MotorTabla.filtrar`. */
    filtrar(condiciones) {
        this.#aplicar((m) => m.filtrar(condiciones));
    }

    invertir() {
        this.#aplicar((m) => m.invertir());
    }

    expandirTodo() {
        this.#aplicar((m) => m.expandirTodo());
    }

    descargar() {
        if (!this.#motor || !this.#hayDatos()) return;
        const bytes = this.#motor.xlsx(this.#titulo);
        const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        const enlace = document.createElement("a");
        enlace.href = URL.createObjectURL(blob);
        enlace.download = this.getAttribute("nombre-archivo")
            ?? `${(this.#titulo || "tabla_dinamica").replace(/[\\/:*?"<>|]+/g, " ").trim()}.xlsx`;
        enlace.click();
        setTimeout(() => URL.revokeObjectURL(enlace.href), 0);
    }

    // --- Carga y aplicación de cambios ---------------------------------------

    /**
     * Corre una carga asíncrona. `preparar` crea el motor y devuelve una
     * función que lo instala y da la vista; si mientras tanto llegó otra
     * carga, gana la última y esta se descarta.
     */
    async #conCarga(preparar) {
        const carga = ++this.#cargaActual;
        this.#ocupado(true);
        try {
            const instalar = await preparar();
            if (carga !== this.#cargaActual) return;
            this.#vista = instalar();
            this.#pintar();
            this.#avisarCambio();
        } catch (error) {
            if (carga === this.#cargaActual) this.#mostrarError(error);
        } finally {
            if (carga === this.#cargaActual) this.#ocupado(false);
        }
    }

    async #cargarFuente() {
        const url = this.getAttribute("fuente");
        try {
            const respuesta = await fetch(url);
            if (!respuesta.ok) throw new Error(`No se pudo leer ${url} (${respuesta.status}).`);
            await this.cargar(await respuesta.json());
        } catch (error) {
            this.#mostrarError(error);
        }
    }

    #aplicar(accion) {
        if (!this.#motor) return false;
        try {
            this.#vista = accion(this.#motor);
            this.#pintar();
            this.#avisarCambio();
            return true;
        } catch (error) {
            this.#mostrarError(error);
            return false;
        }
    }

    /** Para guardar el estado afuera: se escucha `cambio` y se lee `estado`. */
    #avisarCambio() {
        this.dispatchEvent(new CustomEvent("cambio", { bubbles: true }));
    }

    /** Cambia los textos en uso y redibuja la barra si son de otro idioma. */
    #usarTextos(textos) {
        if (textos === this.#textos) return;
        this.#textos = textos;
        this.querySelector(".tdin-barra")?.replaceWith(
            document.createRange().createContextualFragment(htmlBarra(textos)),
        );
    }

    #ocupado(estado) {
        this.toggleAttribute("aria-busy", estado);
    }

    #hayDatos() {
        return Boolean(this.#vista && this.#vista.registros > 0 && this.#vista.medidas.length > 0);
    }

    // --- Dibujo ------------------------------------------------------------

    #armar() {
        this.classList.add("tdin");
        this.#textos = textosPara(this.getAttribute("idioma") ?? "es-PY");
        this.innerHTML = htmlEsqueleto(this.#textos);
        this.addEventListener("click", (e) => this.#alHacerClic(e));
        this.addEventListener("auxclick", (e) => this.#alHacerClicAuxiliar(e));
        this.addEventListener("mousedown", (e) => {
            // Sin esto, el clic del medio activa el desplazamiento automático del navegador.
            if (e.button === 1 && e.target.closest?.(".tdin-valor")) e.preventDefault();
        });
        this.addEventListener("keydown", (e) => this.#alPresionarTecla(e));
        this.addEventListener("input", (e) => this.#alEscribir(e));
        this.addEventListener("mouseover", (e) => {
            this.#resaltarColumna(e, true);
            this.#menus.seguirMouse(e, (item) => this.#htmlSubmenu(item));
        });
        this.addEventListener("mouseout", (e) => this.#resaltarColumna(e, false));
    }

    #mostrarError(error) {
        console.error(error);
        const contenedor = this.querySelector(".tdin-contenedor");
        if (contenedor) {
            contenedor.innerHTML = `<p class="tdin-aviso tdin-error" role="alert">${escapar(error.message ?? error)}</p>`;
        }
    }

    #formato(medida) {
        const clave = medida.clave ?? medida.nombre;
        let formato = this.#formatos.get(clave);
        if (!formato) {
            formato = crearFormato(this.#motor?.campos[medida.nombre], medida, this.#locale, this.hasAttribute("abreviar"));
            this.#formatos.set(clave, formato);
        }
        return formato;
    }

    #pintar() {
        this.#menus.cerrar();
        const filtros = this.#motor?.filtros ?? [];
        const chips = this.querySelector(".tdin-chips");
        chips.hidden = filtros.length === 0;
        chips.innerHTML = this.#motor ? htmlChips(filtros, this.#motor, this.#textos) : "";
        // Sin datos ni medidas no hay nada que invertir, expandir ni descargar.
        const hayDatos = this.#hayDatos();
        for (const accion of ["invertir", "expandir", "descargar"]) {
            this.querySelector(`[data-accion="${accion}"]`).disabled = !hayDatos;
        }
        const vista = this.#vista;
        if (!vista) return;
        const contenedor = this.querySelector(".tdin-contenedor");
        const aviso = textoSinTabla(vista, this.#textos);
        if (aviso) {
            contenedor.innerHTML = `<p class="tdin-aviso">${escapar(aviso)}</p>`;
            return;
        }
        const formatos = vista.columnas.map((c) => this.#formato(vista.medidas[c.medida]));
        contenedor.innerHTML = htmlTabla(vista, formatos, !this.hasAttribute("sin-enlace"));
        // Niveles muy profundos (más de 15): la hoja de estilos no los cubre.
        for (const celda of contenedor.querySelectorAll("[data-nivel]")) {
            if (Number(celda.dataset.nivel) > 15) celda.style.setProperty("--tdin-nivel", celda.dataset.nivel);
        }
    }

    #resaltarColumna(evento, encender) {
        const celda = evento.target.closest?.("td.tdin-valor, th.tdin-medida");
        if (!celda) return;
        const tabla = celda.closest("table");
        if (!encender) {
            tabla.querySelectorAll(".tdin-resaltada").forEach((e) => e.classList.remove("tdin-resaltada"));
            return;
        }
        // La fila de medidas no tiene la columna de títulos de fila: se corre una posición.
        const indice = celda.tagName === "TH" ? celda.cellIndex + 2 : celda.cellIndex + 1;
        tabla.querySelectorAll(`tbody td:nth-child(${indice})`).forEach((e) => e.classList.add("tdin-resaltada"));
    }

    // --- Eventos -----------------------------------------------------------

    #alHacerClic(evento) {
        const objetivo = evento.target;
        const accion = objetivo.closest("[data-accion]");
        if (accion && this.contains(accion)) {
            this.#ejecutarAccion(accion);
            return;
        }
        if (objetivo.closest("[data-filtro-aplicar]")) {
            this.#aplicarRango();
            return;
        }
        const quitar = objetivo.closest("[data-filtro-quitar]");
        if (quitar) {
            this.#ponerFiltro(quitar.dataset.filtroQuitar, null);
            return;
        }
        const opcion = objetivo.closest(".tdin-opcion");
        if (opcion) {
            this.#elegirOpcion(opcion);
            return;
        }
        const grupo = objetivo.closest(".tdin-grupo-celda");
        if (grupo) {
            this.#alTocarGrupo(grupo);
            return;
        }
        const medida = objetivo.closest(".tdin-medida");
        if (medida) {
            this.#aplicar((m) => m.ordenar(Number(medida.dataset.nodo), medida.dataset.medida));
            return;
        }
        const valor = objetivo.closest(".tdin-valor");
        if (valor) {
            // Ctrl o Cmd + clic: pedir el detalle en otra ventana.
            this.#emitirCelda(valor, evento.ctrlKey || evento.metaKey);
        }
    }

    #ejecutarAccion(boton) {
        switch (boton.dataset.accion) {
            case "medidas":
                if (this.#motor) {
                    this.#menus.alternar(boton, () => this.#htmlMedidas());
                }
                break;
            case "filtros":
                if (this.#motor) {
                    this.#menus.alternar(boton, () => htmlCamposFiltro(this.#motor.campos, this.#motor.filtros, this.#textos));
                }
                break;
            case "invertir":
                this.invertir();
                break;
            case "expandir":
                this.expandirTodo();
                break;
            case "descargar":
                this.descargar();
                break;
        }
    }

    #alHacerClicAuxiliar(evento) {
        if (evento.button !== 1) return;
        const valor = evento.target.closest?.(".tdin-valor");
        if (valor) this.#emitirCelda(valor, true);
    }

    #alEscribir(evento) {
        const buscador = evento.target.closest?.(".tdin-buscador");
        if (!buscador || !this.#menus.abierto) return;
        // Filtra la lista sin volver a dibujar: el foco y el cursor no se pierden.
        const texto = buscador.value.trim().toLocaleLowerCase(this.#locale);
        this.#menus.abierto.busqueda = buscador.value;
        for (const opcion of this.#menus.abierto.elemento.querySelectorAll("[data-filtro-valor]")) {
            opcion.hidden = texto !== "" && !opcion.textContent.toLocaleLowerCase(this.#locale).includes(texto);
        }
    }

    #alPresionarTecla(evento) {
        if (this.#menus.alPresionarTecla(evento, (item) => this.#htmlSubmenu(item))) return;
        if (evento.key === "Enter" && evento.target.closest?.(".tdin-rango")) {
            evento.preventDefault();
            this.#aplicarRango();
            return;
        }
        const activable = evento.target.closest?.(".tdin-grupo-celda, .tdin-medida");
        if (activable && (evento.key === "Enter" || evento.key === " ")) {
            evento.preventDefault();
            activable.click();
        }
    }

    #alTocarGrupo(celda) {
        const eje = celda.dataset.eje;
        const nodo = Number(celda.dataset.nodo);
        const hoja = celda.dataset.hoja === "true";
        const plegado = celda.dataset.plegado === "true";
        if (hoja && !plegado) {
            // Hoja sin nivel siguiente: se elige el campo.
            const menu = this.#menus.alternar(celda, () => htmlMenuAgrupar(this.#motor.campos, this.#textos), eje === "f");
            if (menu) menu.destino = { eje, nodo };
        } else if (hoja) {
            this.#aplicar((m) => m.expandir(eje, nodo));
        } else {
            this.#aplicar((m) => m.cerrar(eje, nodo));
        }
    }

    #emitirCelda(celda, nuevaVentana) {
        if (celda.classList.contains("tdin-nada") || this.hasAttribute("sin-enlace")) return;
        const posicion = Number(celda.dataset.columna);
        const columna = this.#vista.columnas[posicion];
        const fila = this.#vista.filas.find((f) => f.nodo === Number(celda.dataset.fila));
        const detalle = {
            filtros: this.#motor.filtro(fila.nodo, columna.nodo),
            medida: this.#vista.medidas[columna.medida].nombre,
            valor: fila.valores[posicion],
            nuevaVentana,
        };
        this.dispatchEvent(new CustomEvent("celda", { detail: detalle, bubbles: true }));
    }

    // --- Menús -------------------------------------------------------------

    #elegirOpcion(opcion) {
        const datos = opcion.dataset;
        if (datos.submenu !== undefined) {
            this.#menus.alternarSubmenu(opcion, () => this.#htmlSubmenu(opcion));
        } else if (datos.filtroVolver !== undefined) {
            this.#menus.abrir(this.#botonFiltros(), htmlCamposFiltro(this.#motor.campos, this.#motor.filtros, this.#textos));
        } else if (datos.filtroCampo !== undefined) {
            this.#abrirPanelFiltro(datos.filtroCampo);
        } else if (datos.filtroValor !== undefined) {
            this.#alternarValorFiltro(datos.filtroValor);
        } else if (datos.medidaAlternar !== undefined) {
            this.#alternarMedida(datos.medidaAlternar);
        } else if (datos.modoMedida !== undefined) {
            this.#alternarModo(datos.modoMedida, datos.modo);
        } else if (datos.agrupar !== undefined && this.#menus.abierto?.destino) {
            const { eje, nodo } = this.#menus.abierto.destino;
            this.#aplicar((m) => m.agrupar(eje, nodo, datos.agrupar));
        }
    }

    /** Submenú de períodos del ítem de fecha. */
    /** Claves de las columnas de medida, en orden: `total`, `total:pct_total`… */
    #clavesActivas() {
        return this.#vista?.medidas.map((m) => m.clave ?? m.nombre) ?? [];
    }

    #htmlMedidas() {
        return htmlMenuMedidas(this.#motor.campos, nombresActivos(this.#clavesActivas()), this.#locale, this.#textos);
    }

    /** Submenú de un ítem: los períodos de una fecha o los modos de una medida. */
    #htmlSubmenu(item) {
        const destino = item.dataset.submenu;
        if (destino.startsWith("medida:")) {
            return htmlSubmenuModos(destino.slice("medida:".length), this.#clavesActivas(), this.#textos);
        }
        return htmlSubmenuPeriodos(destino, tipoDe(this.#motor.campos[destino]), this.#textos);
    }

    #alternarMedida(nombre) {
        const boton = this.#menus.abierto.ancla;
        this.#aplicar((m) => m.medidas(alternarMedida(this.#clavesActivas(), nombre)));
        // El menú de medidas queda abierto para tildar varias seguidas.
        this.#menus.abrir(boton, this.#htmlMedidas());
        this.querySelector(`[data-medida-alternar="${CSS.escape(nombre)}"]`)?.focus({ preventScroll: true });
    }

    #alternarModo(nombre, modo) {
        const boton = this.#menus.abierto.ancla;
        this.#aplicar((m) => m.medidas(alternarModo(this.#clavesActivas(), nombre, modo)));
        // Vuelve a abrir el menú y el submenú de esa medida para seguir marcando.
        this.#menus.abrir(boton, this.#htmlMedidas());
        const item = this.querySelector(`[data-submenu="medida:${CSS.escape(nombre)}"]`);
        if (!item) return;
        this.#menus.abrirSubmenu(item, this.#htmlSubmenu(item));
        this.querySelector(`[data-modo-medida="${CSS.escape(nombre)}"][data-modo="${modo}"]`)?.focus({ preventScroll: true });
    }

    // --- Filtros -----------------------------------------------------------

    #botonFiltros() {
        return this.querySelector('[data-accion="filtros"]');
    }

    #filtroDe(campo) {
        return this.#motor.filtros.find((f) => f.campo === campo);
    }

    /** Reemplaza (o quita, con `null`) la condición de un campo y aplica. */
    #ponerFiltro(campo, condicion) {
        const resto = this.#motor.filtros.filter((f) => f.campo !== campo);
        return this.#aplicar((m) => m.filtrar(condicion ? [...resto, condicion] : resto));
    }

    #abrirPanelFiltro(campo, busqueda = "") {
        const html = htmlPanelFiltro({
            campo,
            definicion: this.#motor.campos[campo],
            actual: this.#filtroDe(campo),
            valores: this.#motor.valoresDe(campo),
            busqueda,
            idioma: this.#locale,
            t: this.#textos,
        });
        const menu = this.#menus.abrir(this.#botonFiltros(), html);
        menu.campoFiltro = campo;
        menu.busqueda = busqueda;
        menu.elemento.querySelector(".tdin-buscador, [data-filtro-desde]")?.focus({ preventScroll: true });
    }

    #alternarValorFiltro(posicion) {
        const campo = this.#menus.abierto.campoFiltro;
        const busqueda = this.#menus.abierto.busqueda ?? "";
        let { valores = [], incluirVacio = false } = this.#filtroDe(campo) ?? {};
        if (posicion === "vacio") {
            incluirVacio = !incluirVacio;
        } else {
            const valor = this.#motor.valoresDe(campo)[Number(posicion)].valor;
            const marcado = valores.some((v) => String(v) === String(valor));
            valores = marcado ? valores.filter((v) => String(v) !== String(valor)) : [...valores, valor];
        }
        const sinNada = valores.length === 0 && !incluirVacio;
        this.#ponerFiltro(campo, sinNada ? null : { campo, valores, incluirVacio });
        // El panel queda abierto para marcar varios valores seguidos.
        this.#abrirPanelFiltro(campo, busqueda);
        this.querySelector(`[data-filtro-valor="${posicion}"]`)?.focus({ preventScroll: true });
    }

    #aplicarRango() {
        const campo = this.#menus.abierto?.campoFiltro;
        if (!campo) return;
        const leer = (atributo) => this.#menus.abierto.elemento.querySelector(`[${atributo}]`).value.trim();
        const desde = leer("data-filtro-desde");
        const hasta = leer("data-filtro-hasta");
        const condicion = desde === "" && hasta === ""
            ? null
            : { campo, ...(desde !== "" && { desde }), ...(hasta !== "" && { hasta }) };
        this.#ponerFiltro(campo, condicion);
    }
}
