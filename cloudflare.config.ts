import { bindings, defineConfig } from "cf/config"

export default defineConfig({
  worker: {
    name: "streamscout-web",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    observability: { enabled: true },
    env: {
      TMDB_API_KEY: bindings.secret(),
    },
  },
})
