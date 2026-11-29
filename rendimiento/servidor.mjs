// Servidor estático mínimo para el banco de pruebas. Sirve la raíz del
// proyecto (para llegar a ../dist y a rendimiento/node_modules), sin caché y
// sin comprimir: el peso comprimido se calcula aparte sobre los archivos.
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = resolve(fileURLToPath(new URL("../", import.meta.url)));

const TIPOS = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".wasm": "application/wasm",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
};

/**
 * Levanta el servidor en 127.0.0.1.
 * @param {number} puerto 0 = cualquiera libre
 * @returns {Promise<{puerto: number, cerrar: () => void}>}
 */
export function servir(puerto = 0) {
    const servidor = createServer((pedido, respuesta) => {
        const ruta = decodeURIComponent(new URL(pedido.url, "http://local").pathname);
        const archivo = normalize(join(RAIZ, ruta));
        if (archivo !== RAIZ && !archivo.startsWith(RAIZ + sep)) {
            respuesta.writeHead(403).end();
            return;
        }
        try {
            if (!statSync(archivo).isFile()) throw new Error("no es archivo");
        } catch {
            respuesta.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("No existe.");
            return;
        }
        respuesta.writeHead(200, {
            "Content-Type": TIPOS[extname(archivo)] ?? "application/octet-stream",
            "Cache-Control": "no-store",
            // Perspective usa SharedArrayBuffer si el documento está aislado; se
            // deja sin aislar, igual que en una página común.
        });
        createReadStream(archivo).pipe(respuesta);
    });
    return new Promise((resolver) => {
        servidor.listen(puerto, "127.0.0.1", () => resolver({ puerto: servidor.address().port, cerrar: () => servidor.close() }));
    });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const { puerto } = await servir(Number(process.argv[2] ?? 8010));
    console.log(`Páginas en http://127.0.0.1:${puerto}/rendimiento/paginas/<libreria>.html (Ctrl+C para cortar)`);
}
