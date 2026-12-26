import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
/** In development, sends /atelier/* pages to their own entry (vercel.json does it live). */
var atelier = {
    name: "atelier-entry",
    configureServer: function (server) {
        server.middlewares.use(function (req, _res, next) {
            var _a;
            if (/^\/atelier(\/[^.]*)?(\?.*)?$/.test((_a = req.url) !== null && _a !== void 0 ? _a : ""))
                req.url = "/atelier/index.html";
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
