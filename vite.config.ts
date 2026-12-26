import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

/** In development, sends /atelier/* pages to their own entry (vercel.json does it live). */
const atelier: Plugin = {
  name: "atelier-entry",
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/atelier(\/[^.]*)?(\?.*)?$/.test(req.url ?? "")) req.url = "/atelier/index.html";
      next();
    });
  },
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [atelier, react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
        atelier: path.resolve(__dirname, "atelier/index.html"),
      },
    },
  },
});
