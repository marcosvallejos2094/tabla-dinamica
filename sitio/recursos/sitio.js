// Comportamiento compartido del sitio de documentación. Sin dependencias.

const raiz = document.documentElement;
const TEXTOS = JSON.parse(document.getElementById("textos-sitio")?.textContent ?? "{}");
const UI = TEXTOS.ui ?? { copiar: "Copiar", copiado: "Copiado", no_copiado: "No se pudo copiar" };

// --- Tema: lo marca la página (data-theme); las tablas en «auto» lo siguen solas. ---

const CLAVE_TEMA = "tdin-docs-tema";

function aplicarTema(valor) {
    if (valor === "auto") raiz.removeAttribute("data-theme");
    else raiz.setAttribute("data-theme", valor);
    for (const boton of document.querySelectorAll(".selector-tema button")) {
        boton.setAttribute("aria-pressed", String(boton.dataset.tema === valor));
    }
}

aplicarTema(localStorage.getItem(CLAVE_TEMA) ?? "auto");
document.addEventListener("click", (evento) => {
    const boton = evento.target.closest(".selector-tema button");
    if (!boton) return;
    aplicarTema(boton.dataset.tema);
    localStorage.setItem(CLAVE_TEMA, boton.dataset.tema);
});

// --- Menús desplegables (<details data-menu>): se cierran al tocar afuera o con Esc. ---

document.addEventListener("click", (evento) => {
    for (const menu of document.querySelectorAll("details[data-menu][open]")) {
        if (!menu.contains(evento.target)) menu.open = false;
    }
});
document.addEventListener("keydown", (evento) => {
    if (evento.key !== "Escape") return;
    for (const menu of document.querySelectorAll("details[data-menu][open]")) {
        menu.open = false;
        menu.querySelector("summary")?.focus();
    }
});

// --- Año actual del pie, calculado al abrir la página (el de publicación es fijo). ---

for (const anio of document.querySelectorAll("[data-anio-actual]")) {
    anio.textContent = String(new Date().getFullYear());
}

// --- Donación: el botón «Sponsor» de GitHub enlaza a #donacion y abre el panel. ---

function abrirDonacionSiCorresponde() {
    if (location.hash === "#donacion") document.getElementById("cafe")?.showPopover?.();
}
abrirDonacionSiCorresponde();
window.addEventListener("hashchange", abrirDonacionSiCorresponde);

// --- Idioma: cada idioma es su propia página; se conserva la sección. ---

document.querySelector("[data-selector-idioma]")?.addEventListener("change", (evento) => {
    location.href = evento.target.value + location.hash;
});

// --- Copiar ---

async function copiar(texto, boton, restaurar = boton.textContent) {
    try {
        await navigator.clipboard.writeText(texto);
        boton.dataset.estado = UI.copiado;
    } catch {
        boton.dataset.estado = UI.no_copiado;
    }
    if (boton.classList.contains("boton-copiar")) boton.textContent = boton.dataset.estado;
    setTimeout(() => {
        delete boton.dataset.estado;
        if (boton.classList.contains("boton-copiar")) boton.textContent = restaurar;
    }, 1500);
}

for (const boton of document.querySelectorAll("[data-copiar]")) {
    boton.addEventListener("click", () => copiar(document.querySelector(boton.dataset.copiar).textContent.trim(), boton));
}

// El «npm install» de la portada se copia con un clic; el aviso va en el título.
for (const boton of document.querySelectorAll("[data-copiar-texto]")) {
    boton.addEventListener("click", async () => {
        await copiar(boton.dataset.copiarTexto, boton);
        boton.title = boton.dataset.estado ?? UI.copiar;
        setTimeout(() => (boton.title = UI.copiar), 1500);
    });
}

// --- Gestor de paquetes: se recuerda, y la portada y la sección de instalación van juntas. ---

const CLAVE_GESTOR = "tdin-docs-gestor";

function elegirGestor(nombre) {
    for (const instalador of document.querySelectorAll("[data-instalador]")) {
        const elegido = instalador.querySelector(`[data-gestor="${nombre}"]`);
        if (!elegido) continue;
        for (const boton of instalador.querySelectorAll("[data-gestor]")) boton.setAttribute("aria-pressed", String(boton === elegido));
        instalador.querySelector("[data-copiar-texto]").dataset.copiarTexto = elegido.dataset.comando;
        instalador.querySelector(".instalar-linea code").textContent = elegido.dataset.comando;
    }
    const pestana = [...document.querySelectorAll('[id^="pt-gestores-"]')].find((p) => p.textContent === nombre);
    if (pestana) elegirPestana(pestana.closest('[role="tablist"]'), pestana);
}

document.addEventListener("click", (evento) => {
    const gestor = evento.target.closest("[data-gestor]")?.dataset.gestor
        ?? evento.target.closest('[id^="pt-gestores-"]')?.textContent;
    if (!gestor) return;
    elegirGestor(gestor);
    localStorage.setItem(CLAVE_GESTOR, gestor);
});

// --- Barra fija de abajo: se esconde cuando el pie real entra en pantalla. ---

const pieReal = document.querySelector(".pie");
if (pieReal && "IntersectionObserver" in window) {
    new IntersectionObserver(([entrada]) => raiz.classList.toggle("pie-a-la-vista", entrada.isIntersecting)).observe(pieReal);
}

// --- Bloques de código: barra de editor con el lenguaje, resaltado y «Copiar». ---

const PALABRAS = new Set([
    "import", "from", "export", "default", "const", "let", "await", "async", "function", "return", "new",
    "if", "else", "for", "of", "true", "false", "null", "undefined", "class", "implements", "type", "declare",
    "module", "namespace", "interface",
]);

function escapar(texto) {
    return texto.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function resaltar(codigo) {
    const patron = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d[\d_.]*\b)|([A-Za-z_$][\w$]*)/g;
    let html = "";
    let ultimo = 0;
    for (const coincidencia of codigo.matchAll(patron)) {
        const [texto, comentario, cadena, numero, palabra] = coincidencia;
        html += escapar(codigo.slice(ultimo, coincidencia.index));
        ultimo = coincidencia.index + texto.length;
        if (comentario) html += `<span class="tk-comentario">${escapar(texto)}</span>`;
        else if (cadena) html += `<span class="tk-texto">${escapar(texto)}</span>`;
        else if (numero) html += `<span class="tk-numero">${escapar(texto)}</span>`;
        else if (palabra && PALABRAS.has(palabra)) html += `<span class="tk-clave">${escapar(texto)}</span>`;
        else html += escapar(texto);
    }
    return html + escapar(codigo.slice(ultimo));
}

for (const pre of document.querySelectorAll("pre[data-lenguaje]")) {
    const codigo = pre.querySelector("code");
    const texto = codigo.textContent;
    if (pre.dataset.lenguaje !== "Terminal") codigo.innerHTML = resaltar(texto);
    const bloque = document.createElement("div");
    bloque.className = "bloque-codigo";
    const barra = document.createElement("div");
    barra.className = "bloque-barra";
    const lenguaje = document.createElement("span");
    lenguaje.textContent = pre.dataset.lenguaje;
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "boton-copiar";
    boton.textContent = UI.copiar;
    boton.addEventListener("click", () => copiar(texto, boton, UI.copiar));
    barra.append(lenguaje, boton);
    pre.replaceWith(bloque);
    bloque.append(barra, pre);
}

// --- Pestañas (patrón WAI-ARIA: flechas, Inicio y Fin) ---

function elegirPestana(lista, pestana) {
    for (const otra of lista.querySelectorAll('[role="tab"]')) {
        const elegida = otra === pestana;
        otra.setAttribute("aria-selected", String(elegida));
        otra.tabIndex = elegida ? 0 : -1;
        document.getElementById(otra.getAttribute("aria-controls")).hidden = !elegida;
    }
}

for (const lista of document.querySelectorAll('[role="tablist"]')) {
    lista.addEventListener("click", (evento) => {
        const pestana = evento.target.closest('[role="tab"]');
        if (pestana) elegirPestana(lista, pestana);
    });
    lista.addEventListener("keydown", (evento) => {
        const pestanas = [...lista.querySelectorAll('[role="tab"]')];
        const actual = pestanas.indexOf(document.activeElement);
        if (actual < 0) return;
        const destino = { ArrowRight: actual + 1, ArrowLeft: actual - 1, Home: 0, End: pestanas.length - 1 }[evento.key];
        if (destino === undefined) return;
        evento.preventDefault();
        const pestana = pestanas[(destino + pestanas.length) % pestanas.length];
        pestana.focus();
        elegirPestana(lista, pestana);
    });
}

// --- Índice: panel en pantallas chicas; marca la sección que se está leyendo. ---

const lateral = document.querySelector(".lateral");
const botonMenu = document.querySelector(".boton-menu");

function abrirIndice(abierto) {
    lateral?.classList.toggle("abierta", abierto);
    botonMenu?.setAttribute("aria-expanded", String(abierto));
}

botonMenu?.addEventListener("click", () => abrirIndice(!lateral.classList.contains("abierta")));
lateral?.addEventListener("click", (evento) => {
    if (evento.target.closest("a")) abrirIndice(false);
});
document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && lateral?.classList.contains("abierta")) {
        abrirIndice(false);
        botonMenu?.focus();
    }
});

const enlaces = new Map(
    [...document.querySelectorAll('.lateral a[href^="#"]')].map((a) => [a.getAttribute("href").slice(1), a]),
);
if (enlaces.size > 0 && "IntersectionObserver" in window) {
    const visibles = new Set();
    const observador = new IntersectionObserver((entradas) => {
        for (const entrada of entradas) {
            const id = entrada.target.dataset.seccion;
            if (entrada.isIntersecting) visibles.add(id);
            else visibles.delete(id);
        }
        const primero = [...enlaces.keys()].find((id) => visibles.has(id));
        if (!primero) return;
        for (const [id, enlace] of enlaces) enlace.classList.toggle("activo", id === primero);
    }, { rootMargin: "-80px 0px -55% 0px" });
    // Se observa el título de cada sección: así marca la que se está leyendo.
    for (const id of enlaces.keys()) {
        const seccion = document.getElementById(id);
        const titulo = seccion?.matches("h1, h2, h3") ? seccion : seccion?.querySelector("h1, h2, h3");
        if (!titulo) continue;
        titulo.dataset.seccion = id;
        observador.observe(titulo);
    }
}

// Al final, con las pestañas ya armadas: el gestor que la persona eligió la otra vez.
const gestorGuardado = localStorage.getItem(CLAVE_GESTOR);
if (gestorGuardado) elegirGestor(gestorGuardado);
