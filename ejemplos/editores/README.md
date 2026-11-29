# Ejemplos para editores en línea

Un proyecto mínimo por framework, listo para abrir en StackBlitz o CodeSandbox
(los botones están en el [README](../../README.md#probala-en-línea) y en la
[documentación](https://marcosvallejos2094.github.io/tabla-dinamica/#implementacion)).

Cada uno instala `tabla-dinamica` desde npm, carga ventas de ejemplo
(`src/datos.js`, igual en todos) y muestra los filtros de la celda que se toca.

| Carpeta | Framework | Archivo principal |
|---|---|---|
| `javascript/` | JavaScript con Vite | `src/main.js` |
| `react/` | React 19 con Vite | `src/App.jsx` |
| `vue/` | Vue 3 con Vite | `src/App.vue` |
| `angular/` | Angular 22 (Node 22.22 o más nuevo) | `src/ventas.component.ts` |
| `svelte/` | Svelte 5 con Vite | `src/App.svelte` |
| `solid/` | Solid con Vite | `src/App.jsx` |

Para correr uno en tu máquina:

```sh
cd ejemplos/editores/react
npm install
npm run dev
```
