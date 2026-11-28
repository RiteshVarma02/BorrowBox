import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
    plugins: [react(), tailwindcss()],
    server: {
        port: 5173,
        // Same-origin API in development, mirroring the Vercel rewrite in production.
        proxy: {
            "/api": {
                target: " https://borrowbox-hdz4.onrender.com",
                changeOrigin: true,
            },
        },
    },
});
