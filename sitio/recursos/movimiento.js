// Movimiento del sitio: cada bloque entra al aparecer en pantalla, las cifras
// cuentan desde cero y la ventana 3D de la portada se endereza al bajar.
// Solo corre con la clase «con-movimiento» (la pone la página si el sistema no
// pide reducir el movimiento). Sin este archivo, todo se ve igual, quieto.

const raiz = document.documentElement;

/** Bloques que entran solos; las grillas entran por elemento, no enteras. */
const SELECTORES = [
    ".contenido > section > :not(.funcionalidad, .puntos, .virtudes, [hidden])",
    ".contenido .funcionalidad",
    ".puntos > div",
    ".virtudes > li",
    ".cifras > div",
    ".pie-columnas > *",
    ".pie-licencia",
    ".pie-base",
];

/** Cuenta desde cero hasta el número del texto («≈ 145 KB» → 0…145). */
function contar(elemento) {
    const original = elemento.textContent;
    const numero = original.match(/\d+/);
    if (!numero || Number(numero[0]) === 0) return;
    const meta = Number(numero[0]);
    const inicio = performance.now();
    const duracion = 1100;
    const paso = (ahora) => {
        const avance = Math.min(1, (ahora - inicio) / duracion);
        // Sale rápido y frena al final, como algo que se detiene solo.
        const suavizado = 1 - (1 - avance) ** 3;
        elemento.textContent = original.replace(numero[0], String(Math.round(meta * suavizado)));
        if (avance < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
}

/** Al terminar de entrar, el bloque vuelve a su estado original: sin transformación
 *  que pueda desubicar los menús de una tabla que esté adentro. */
function limpiar(elemento) {
    elemento.classList.remove("revelar", "visto");
    elemento.style.removeProperty("--retraso");
}

function revelar() {
    const pendientes = new Set();

    const mostrar = (nuevos) => {
        nuevos.forEach((elemento, i) => {
            if (!pendientes.delete(elemento)) return;
            observador.unobserve(elemento);
            // Los que aparecen juntos entran escalonados, como una sola ola.
            elemento.style.setProperty("--retraso", `${Math.min(i, 6) * 70}ms`);
            elemento.classList.add("visto");
            // Solo su propia transición: las de adentro (botones, pestañas) también avisan.
            const alTerminar = (evento) => {
                if (evento.target !== elemento || evento.propertyName !== "transform") return;
                elemento.removeEventListener("transitionend", alTerminar);
                limpiar(elemento);
            };
            elemento.addEventListener("transitionend", alTerminar);
            // Por si la transición no llega a dispararse (pestaña oculta, por ejemplo).
            setTimeout(() => limpiar(elemento), 1800);
            const cifra = elemento.matches(".cifras > div") ? elemento.querySelector("dd:not(#cifra-tiempo)") : null;
            if (cifra) contar(cifra);
        });
    };

    const observador = new IntersectionObserver((entradas) => {
        mostrar(entradas.filter((e) => e.isIntersecting).map((e) => e.target));
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });

    for (const elemento of document.querySelectorAll(SELECTORES.join(","))) {
        elemento.classList.add("revelar");
        pendientes.add(elemento);
        observador.observe(elemento);
    }

    // Red de seguridad: si la página cambia de alto mientras se baja (una tabla que
    // termina de cargar), un bloque puede pasar sin que el observador lo vea.
    // En cada scroll aparece todo lo pendiente que ya esté a la vista o arriba.
    let revisando = false;
    const revisar = () => {
        revisando = false;
        const limite = window.innerHeight * 0.92;
        mostrar([...pendientes].filter((elemento) => elemento.getBoundingClientRect().top < limite));
        if (pendientes.size === 0) window.removeEventListener("scroll", alBajar);
    };
    const alBajar = () => {
        if (revisando) return;
        revisando = true;
        requestAnimationFrame(revisar);
    };
    window.addEventListener("scroll", alBajar, { passive: true });
}

/** La ventana 3D se endereza a medida que la portada sale de pantalla. */
function enderezarAlBajar() {
    const escena = document.querySelector("[data-escena]");
    const heroe = document.querySelector(".heroe");
    if (!escena || !heroe) return;
    let pendiente = false;
    const actualizar = () => {
        pendiente = false;
        const avance = Math.min(1, Math.max(0, window.scrollY / (heroe.offsetHeight * 0.8)));
        escena.style.setProperty("--avance", avance.toFixed(3));
    };
    window.addEventListener("scroll", () => {
        if (pendiente) return;
        pendiente = true;
        requestAnimationFrame(actualizar);
    }, { passive: true });
    actualizar();
}

if (raiz.classList.contains("con-movimiento") && "IntersectionObserver" in window) {
    revelar();
    enderezarAlBajar();
}

// La ventana 3D entra cuando su tabla está lista (lo marca ejemplos.js). Si en
// un equipo lento tarda más de 2 s, entra igual, con el esqueleto de carga.
setTimeout(() => document.querySelector("[data-escena]")?.classList.add("lista"), 2000);
