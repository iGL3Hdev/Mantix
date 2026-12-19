import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

// Dónde está el backend. En desarrollo es el de la máquina; al construir la imagen de Docker se
// sustituye por el nombre del servicio (API_URL=http://backend:8080). Nitro lo fija al compilar.
const apiUrl = process.env["API_URL"] ?? "http://localhost:8080";

export default defineConfig({
  plugins: [
    tanstackStart({
      // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
      server: { entry: "server" },
    }),
    // Las llamadas a /api se reenvían al backend de Spring.
    nitro({ routeRules: { "/api/**": { proxy: `${apiUrl}/api/**` } } }),
    viteReact(),
    tailwindcss(),
  ],
  resolve: {
    tsconfigPaths: true,
    dedupe: ["react", "react-dom", "@tanstack/react-router", "@tanstack/react-start"],
  },
});
