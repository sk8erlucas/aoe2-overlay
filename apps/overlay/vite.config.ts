import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const { version } = JSON.parse(readFileSync(new URL("package.json", import.meta.url), "utf8")) as {
  version: string;
};

// Configuración recomendada por Tauri: puerto fijo y sin limpiar la consola.
export default defineConfig({
  plugins: [react()],
  // Versión del overlay, para que la API cuente cuántos usan cada una (ver lib/sync.ts).
  define: { __APP_VERSION__: JSON.stringify(version) },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  build: {
    target: "es2022",
  },
});
