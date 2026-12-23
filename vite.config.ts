import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { cloudflare } from "@cloudflare/vite-plugin"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare()],
  build: { chunkSizeWarningLimit: 700 },
  resolve: {
    alias: {
      "@openpiano": path.resolve(import.meta.dirname, "./src/vendor/openpiano"),
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
})
