// Gráficos de «Medido, no prometido»: elegir el tamaño (10 000, 100 000 o
// 500 000 registros) y hacer crecer las barras cuando la sección aparece.

const seccion = document.querySelector("[data-rendimiento]");

if (seccion) {
    const locale = seccion.dataset.locale;
    const grafico = seccion.querySelector("[data-grafico-tiempo]");
    const formato = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });

    grafico.querySelector(".selector-tamanio").addEventListener("click", (evento) => {
        const boton = evento.target.closest("[data-tamanio]");
        if (!boton) return;
        for (const otro of grafico.querySelectorAll("[data-tamanio]")) otro.setAttribute("aria-pressed", String(otro === boton));
        const barras = [...grafico.querySelectorAll(".barra")];
        const valores = barras.map((barra) => Number(barra.dataset[`v${boton.dataset.tamanio}`]));
        // La más lenta de ese tamaño ocupa todo el ancho.
        const maximo = Math.max(...valores);
        barras.forEach((barra, i) => {
            barra.querySelector(".barra-relleno").style.setProperty("--ancho", `${(valores[i] / maximo) * 100}%`);
            barra.querySelector(".barra-valor").textContent = `${formato.format(valores[i])} ms`;
        });
    });

    if ("IntersectionObserver" in window) {
        const observador = new IntersectionObserver(([entrada]) => {
            if (!entrada.isIntersecting) return;
            seccion.classList.add("a-la-vista");
            observador.disconnect();
        }, { threshold: 0.2 });
        observador.observe(seccion);
    } else {
        seccion.classList.add("a-la-vista");
    }
}
