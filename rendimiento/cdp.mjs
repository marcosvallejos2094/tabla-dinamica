// Cliente mínimo del protocolo de depuración de Chrome (CDP) por WebSocket.
// Usa el WebSocket global de Node 22. Chrome corre sin pantalla y con reloj
// REAL (sin --virtual-time-budget, que simula el tiempo).
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Abre Chrome y se conecta al endpoint del navegador.
 * @returns {Promise<Navegador>}
 */
export async function abrirNavegador({ binario = process.env.CHROME ?? "google-chrome", ancho = 1440, alto = 900 } = {}) {
    const perfil = mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "banco-cdp-"));
    const proceso = spawn(binario, [
        "--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run", "--no-default-browser-check",
        "--remote-debugging-port=0", `--user-data-dir=${perfil}`, `--window-size=${ancho},${alto}`, "--hide-scrollbars",
        // Que las pestañas nuevas no queden frenadas como si estuvieran de fondo.
        "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
        "--disable-extensions", "--disable-component-update", "--disable-sync", "about:blank",
    ], { stdio: "ignore" });
    let puerto;
    for (let i = 0; i < 100 && !puerto; i++) {
        await espera(100);
        try { puerto = readFileSync(join(perfil, "DevToolsActivePort"), "utf8").split("\n")[0].trim(); } catch {}
    }
    if (!puerto) throw new Error("Chrome no abrió el puerto de depuración");
    const version = await (await fetch(`http://127.0.0.1:${puerto}/json/version`)).json();
    const ws = new WebSocket(version.webSocketDebuggerUrl);
    await new Promise((r, x) => { ws.addEventListener("open", r); ws.addEventListener("error", x); });
    return new Navegador(ws, proceso, perfil, version);
}

export class Navegador {
    constructor(ws, proceso, perfil, version) {
        this.ws = ws;
        this.proceso = proceso;
        this.perfil = perfil;
        this.version = version;
        this.siguiente = 1;
        this.pendientes = new Map();
        this.oyentes = new Set();
        ws.addEventListener("message", (e) => {
            const m = JSON.parse(e.data);
            if (m.id && this.pendientes.has(m.id)) {
                const { resolver, rechazar } = this.pendientes.get(m.id);
                this.pendientes.delete(m.id);
                if (m.error) rechazar(new Error(`${m.error.message} ${m.error.data ?? ""}`));
                else resolver(m.result);
            } else if (m.method) {
                for (const oyente of this.oyentes) oyente(m);
            }
        });
    }

    /** Manda un comando; `sesion` apunta a una pestaña (modo «flatten»). */
    enviar(method, params = {}, sesion) {
        return new Promise((resolver, rechazar) => {
            const id = this.siguiente++;
            this.pendientes.set(id, { resolver, rechazar });
            this.ws.send(JSON.stringify(sesion ? { id, method, params, sessionId: sesion } : { id, method, params }));
        });
    }

    escuchar(oyente) {
        this.oyentes.add(oyente);
        return () => this.oyentes.delete(oyente);
    }

    /**
     * Pestaña nueva en un contexto de navegación nuevo (sin caché, cookies ni
     * código compilado de corridas anteriores).
     */
    async pestanaNueva() {
        const { browserContextId } = await this.enviar("Target.createBrowserContext", { disposeOnDetach: true });
        const { targetId } = await this.enviar("Target.createTarget", { url: "about:blank", browserContextId });
        const { sessionId } = await this.enviar("Target.attachToTarget", { targetId, flatten: true });
        const navegador = this;
        return {
            sesion: sessionId,
            enviar: (method, params) => navegador.enviar(method, params, sessionId),
            escuchar: (oyente) => navegador.escuchar((m) => { if (m.sessionId === sessionId) oyente(m); }),
            async evaluar(expresion, limiteMs = 300000) {
                const r = await Promise.race([
                    navegador.enviar("Runtime.evaluate", { expression: expresion, awaitPromise: true, returnByValue: true }, sessionId),
                    espera(limiteMs).then(() => ({ tiempoAgotado: true })),
                ]);
                if (r.tiempoAgotado) throw new Error(`evaluación sin respuesta en ${limiteMs} ms`);
                if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
                return r.result.value;
            },
            async cerrar() {
                await navegador.enviar("Target.closeTarget", { targetId }).catch(() => {});
                await navegador.enviar("Target.disposeBrowserContext", { browserContextId }).catch(() => {});
            },
        };
    }

    async cerrar() {
        try { await this.enviar("Browser.close"); } catch {}
        this.ws.close();
        await espera(300);
        this.proceso.kill();
        try { rmSync(this.perfil, { recursive: true, force: true }); } catch {}
    }
}
