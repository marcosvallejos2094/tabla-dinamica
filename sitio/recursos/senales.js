// Cifras en vivo de la portada: estrellas del repositorio (API de GitHub),
// descargas del último mes (API de npm) y visitas (GoatCounter: sin cookies ni
// datos personales). Cada una se muestra solo si su servicio responde; si no,
// queda oculta y la página sigue igual.

const REPOSITORIO = "marcosvallejos2094/tabla-dinamica";
const PAQUETE = "tabla-dinamica";
const CONTADOR = "https://tabla-dinamica.goatcounter.com";
// Las respuestas se guardan 10 minutos: la API de GitHub permite 60 consultas por hora.
const VIGENCIA = 10 * 60 * 1000;

const TEXTOS = JSON.parse(document.getElementById("textos-sitio")?.textContent ?? "{}");
const locale = TEXTOS.locale ?? "es-PY";

function mostrar(clave, numero) {
    const senal = document.querySelector(`[data-senal="${clave}"]`);
    if (!senal || !Number.isFinite(numero)) return;
    senal.querySelector("b").textContent = numero.toLocaleString(locale);
    senal.hidden = false;
}

async function consultar(url) {
    const clave = `tdin-senal:${url}`;
    try {
        const guardado = JSON.parse(sessionStorage.getItem(clave) ?? "null");
        if (guardado && Date.now() - guardado.cuando < VIGENCIA) return guardado.datos;
    } catch {
        // Un valor guardado roto se ignora y se vuelve a pedir.
    }
    const respuesta = await fetch(url);
    if (!respuesta.ok) throw new Error(`${respuesta.status}`);
    const datos = await respuesta.json();
    try {
        sessionStorage.setItem(clave, JSON.stringify({ cuando: Date.now(), datos }));
    } catch {
        // Sin almacenamiento (modo privado): se consulta cada vez.
    }
    return datos;
}

consultar(`https://api.github.com/repos/${REPOSITORIO}`)
    .then((datos) => mostrar("estrellas", datos.stargazers_count))
    .catch(() => {});

consultar(`https://api.npmjs.org/downloads/point/last-month/${PAQUETE}`)
    .then((datos) => mostrar("descargas", datos.downloads))
    .catch(() => {});

// Visitas: se cuentan solo en el sitio publicado, no al probar en la PC.
if (location.hostname.endsWith("github.io")) {
    const ruta = location.pathname.replace(/index\.html$/, "");
    const pixel = new Image();
    pixel.referrerPolicy = "no-referrer-when-downgrade";
    pixel.src = `${CONTADOR}/count?p=${encodeURIComponent(ruta)}&r=${encodeURIComponent(document.referrer)}&rnd=${Math.random().toString(36).slice(2)}`;
}

// El total que publica GoatCounter viene como texto con separadores («1,234»).
// Sin «start» GoatCounter usa un rango por defecto que deja afuera las visitas
// recientes y devuelve 0; se pide desde la publicación del sitio.
consultar(`${CONTADOR}/counter/TOTAL.json?start=2026-11-28`)
    .then((datos) => mostrar("visitas", Number(String(datos.count).replace(/\D/g, ""))))
    .catch(() => {});
