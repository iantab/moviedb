import { defineConfig, devices } from "@playwright/test"

// Runs against the production build, using the real TMDB API and the Chrome
// already installed on this machine. Run `bun run build` first, or set BASE_URL
// to test a deployed copy instead.
const baseURL = process.env.BASE_URL ?? "http://localhost:4398"
const onCI = !!process.env.CI

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: onCI ? 2 : 4,
  // The live site and TMDB can be slow to answer. "github" adds annotations,
  // including for tests that only passed on a retry.
  retries: onCI ? 2 : 0,
  reporter: onCI ? [["list"], ["github"]] : undefined,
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
