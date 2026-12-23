import { bindings, defineConfig } from "cf/config"
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" }

export default defineConfig({
  worker: {
    name: "stave",
    entrypoint,
    domains: ["stave.noahpham.me"],
    workersDev: true,
    compatibilityDate: "2026-12-16",
    compatibilityFlags: ["global_fetch_strictly_public"],
    observability: { enabled: true },
    env: {
      LESSONS: bindings.d1({ name: "stave-lessons" }),
      OAUTH_KV: bindings.kv(),
      SIGN_IN_LIMIT: bindings.rateLimit({ namespace: "1001", simple: { limit: 20, period: 60 } }),
      WRITE_LIMIT: bindings.rateLimit({ namespace: "1002", simple: { limit: 20, period: 60 } }),
      READ_LIMIT: bindings.rateLimit({ namespace: "1003", simple: { limit: 120, period: 60 } }),
      COUNT_LIMIT: bindings.rateLimit({ namespace: "1004", simple: { limit: 30, period: 60 } }),
      ADMINS: bindings.json<string[]>(["gh137921741"]),
      ...(process.env.STAVE_FAKE_GITHUB && {
        GITHUB_ORIGIN: bindings.text(process.env.STAVE_FAKE_GITHUB),
        GITHUB_CLIENT_ID: bindings.text("local"),
        GITHUB_CLIENT_SECRET: bindings.text("local"),
      }),
    },
    assets: {
      notFoundHandling: "404-page",
      runWorkerFirst: ["/api/*", "/mcp", "/mcp/*", "/authorize", "/auth/*", "/oauth/*", "/.well-known/*"],
    },
  },
})
