import { defineConfig, devices } from "@playwright/test"

// Runs against the production build, using the real TMDB API and the Chrome
// already installed on this machine. Run `bun run build` first, or set BASE_URL
// to test a deployed copy instead.
const baseURL = process.env.BASE_URL ?? "http://localhost:4398"

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  use: { baseURL, channel: "chrome" },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
    {
      name: "phone",
      use: {
        ...devices["Pixel 7"],
        channel: "chrome",
        viewport: { width: 375, height: 812 },
      },
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "bun run preview --port 4398",
        url: "http://localhost:4398/favicon.svg",
        reuseExistingServer: true,
      },
})
