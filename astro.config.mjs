// @ts-check
import cloudflare from "@astrojs/cloudflare"
import preact from "@astrojs/preact"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig, fontProviders } from "astro/config"

export default defineConfig({
  site: "https://streamscout.pages.dev",
  output: "server",
  // Nothing here uses sessions or image transforms, so skip the KV namespace
  // and Images binding the adapter would otherwise create on deploy.
  session: false,
  adapter: cloudflare({ imageService: "passthrough" }),
  integrations: [preact()],
  vite: { plugins: [tailwindcss()] },
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Archivo",
      cssVariable: "--font-archivo",
      weights: ["400 800"],
      styles: ["normal"],
      subsets: ["latin", "latin-ext"],
      fallbacks: ["Arial", "sans-serif"],
      options: { experimental: { variableAxis: { wdth: [["75", "125"]] } } },
    },
  ],
})
