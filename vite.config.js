import { defineConfig } from "vite";

// base = "./" gjør at appen kan ligge hvor som helst (GitHub Pages, undermappe, lokal fil-server)
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    target: "es2020",
  },
  server: {
    port: 5173,
    open: false,
  },
});
