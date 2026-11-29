// Íconos SVG del sitio, en línea para no hacer pedidos extra.
// Los de frameworks son dibujos simplificados de cada marca, solo para señalar compatibilidad.

export const GITHUB = "https://github.com/marcosvallejos2094";
export const REPO = `${GITHUB}/tabla-dinamica`;

export const ICONO_GITHUB = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';

// Marca propia: una grilla de 2×2 con una celda resaltada, como una tabla dinámica.
export const LOGO = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="1" y="1" width="8" height="8" rx="2" class="logo-acento"/><rect x="11" y="1" width="8" height="8" rx="2"/><rect x="1" y="11" width="8" height="8" rx="2"/><rect x="11" y="11" width="8" height="8" rx="2"/></svg>';

// Bandera de Paraguay: rojo, blanco y azul, con el escudo reducido a su círculo.
export const BANDERA_PARAGUAY = '<svg viewBox="0 0 20 12" class="bandera" aria-hidden="true"><rect width="20" height="4" fill="#D52B1E"/><rect y="4" width="20" height="4" fill="#FFFFFF"/><rect y="8" width="20" height="4" fill="#0038A8"/><circle cx="10" cy="6" r="1.45" fill="none" stroke="#0038A8" stroke-width=".45"/><circle cx="10" cy="6" r=".5" fill="#F2C500"/></svg>';

// Taza de café con vapor, en los colores del café.
export const ICONO_CAFE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path class="vapor" d="M11 3.5c-1.2 1.4 1.2 2.6 0 4M16 2.5c-1.2 1.4 1.2 2.6 0 4M21 3.5c-1.2 1.4 1.2 2.6 0 4" fill="none" stroke-width="1.6" stroke-linecap="round"/><path d="M24 13.5h1.5a4 4 0 0 1 0 8H23" fill="none" stroke="#6F4E37" stroke-width="2.2"/><path d="M5 11h20v8.5A8.5 8.5 0 0 1 16.5 28h-3A8.5 8.5 0 0 1 5 19.5z" fill="#8B5E3C"/><path d="M5 11h20v2.6H5z" fill="#4A2F1E"/><ellipse cx="15" cy="29.2" rx="11" ry="1.3" fill="#6F4E37" opacity=".35"/></svg>';

/** Frameworks con su ícono. */
export const FRAMEWORKS_ICONOS = [
    ["JavaScript", '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="3" fill="#F7DF1E"/><path d="M7.2 19.4c.5.9 1.3 1.6 2.6 1.6 1.4 0 2.4-.8 2.4-2.6v-7h-2.2v7c0 .7-.3 1-.8 1s-.8-.4-1.1-.9zM13.6 19.1c.7 1.3 2 2 3.6 2 1.8 0 3.1-.9 3.1-2.6 0-1.5-.9-2.2-2.5-2.9l-.5-.2c-.8-.3-1.1-.6-1.1-1.1 0-.4.3-.8.9-.8s.9.3 1.2.8l1.6-1.1c-.7-1.2-1.6-1.6-2.8-1.6-1.7 0-2.9 1.1-2.9 2.6 0 1.6.9 2.3 2.3 2.9l.5.2c.9.4 1.4.6 1.4 1.3 0 .5-.5.9-1.2.9-.9 0-1.4-.5-1.8-1.1z" fill="#1b1b1b"/></svg>'],
    ["React", '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="#149ECA" stroke-width="1.1"><ellipse cx="12" cy="12" rx="10.5" ry="4.1"/><ellipse cx="12" cy="12" rx="10.5" ry="4.1" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10.5" ry="4.1" transform="rotate(120 12 12)"/></g><circle cx="12" cy="12" r="2" fill="#149ECA"/></svg>'],
    ["Vue", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 3h4.2L12 13.9 18.3 3h4.2L12 21z" fill="#41B883"/><path d="M5.7 3h3.8L12 7.4 14.5 3h3.8L12 13.9z" fill="#35495E"/></svg>'],
    ["Angular", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5 2.3 5l1.5 12.6L12 22.5l8.2-4.9L21.7 5z" fill="#DD0031"/><path d="M12 1.5v21l8.2-4.9L21.7 5z" fill="#C3002F"/><path d="M12 4.3 6 17.6h2.2l1.2-3h5.2l1.2 3H18zm1.8 8.5h-3.6L12 8.5z" fill="#fff"/></svg>'],
    ["Next.js", '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M9 7.5v9h1.5v-6.6l6.4 8.5 1.2-.9-7.3-9.6V7.5zM14.6 7.5H16v6.2l-1.4-1.9z" class="calado"/></svg>'],
    ["Solid", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15.6 8.6 13l11.8 3.6-5.5 2.8z" fill="#2C4F7C"/><path d="M3.6 10.3 9.4 7.7l11 3.5-5.7 2.8z" fill="#446B9E"/><path d="M4.2 5.2 9.8 2.6l10.6 3.4-5.6 2.7z" fill="#76B3E1"/></svg>'],
];
