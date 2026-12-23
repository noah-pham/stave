import path from "node:path"
import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: {
      "@openpiano": path.resolve(import.meta.dirname, "./src/vendor/openpiano"),
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  test: { include: ["{src,worker}/**/*.test.ts"], environment: "node" },
})
