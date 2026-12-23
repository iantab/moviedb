import { defineConfig, devices } from "@playwright/test"

// Runs against the production build, using the real TMDB API and the Chrome
// already installed on this machine. Run `bun run build` first.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  use: { baseURL: "http://localhost:4398", channel: "chrome" },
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
  webServer: {
    command: "bun run preview --port 4398",
    url: "http://localhost:4398/favicon.svg",
    reuseExistingServer: true,
  },
})
