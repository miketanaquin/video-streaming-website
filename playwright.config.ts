import { defineConfig, devices } from "@playwright/test";

const port = 3100;
export default defineConfig({
  testDir: "./tests",
  timeout: 40_000,
  use: { baseURL: "http://127.0.0.1:" + port, trace: "retain-on-failure" },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) },
    },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "webkit" },
    },
  ],
  webServer: {
    command: "node ./tests/start-test-server.mjs --hostname 127.0.0.1 --port " + port,
    env: { MILOCINEMA_PLAYWRIGHT: "1" },
    url: "http://127.0.0.1:" + port,
    timeout: 120_000,
  },
});
