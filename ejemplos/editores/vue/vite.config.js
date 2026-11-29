import vue from "@vitejs/plugin-vue";

// Que Vue no intente resolver <tabla-dinamica> como un componente propio.
export default {
  plugins: [vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === "tabla-dinamica" } } })],
};
