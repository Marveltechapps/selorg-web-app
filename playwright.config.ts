import { defineConfig, devices } from "@playwright/test";

const API_BASE = process.env.API_BASE_URL || "http://127.0.0.1:3333";
const WEB_BASE = process.env.WEB_BASE_URL || "http://127.0.0.1:3000";

/**
 * Automation audit suite — hits the real selorg-service + Next.js webapp.
 * Does not start servers; expects both to already be running.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [
    ["list"],
    ["json", { outputFile: "test-results/playwright-report.json" }],
    ["html", { open: "never", outputFolder: "playwright-report" }],
  ],
  outputDir: "test-results/artifacts",
  use: {
    baseURL: WEB_BASE,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    extraHTTPHeaders: {
      Accept: "application/json",
    },
  },
  projects: [
    {
      name: "api",
      testMatch: /api\/.*\.spec\.ts/,
      use: {
        baseURL: API_BASE,
      },
    },
    {
      name: "e2e-chromium",
      testMatch: /flows\/.*\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        baseURL: WEB_BASE,
      },
    },
    {
      // Cross-system: Admin Dashboard → Backend → DB → Customer Web App.
      // API-level tests run without a browser; UI tests drive BOTH frontends.
      name: "cross-system",
      testDir: "./e2e/cross",
      testMatch: /.*\.cross\.spec\.ts/,
      timeout: 300_000,
      use: {
        ...devices["Desktop Chrome"],
        baseURL: WEB_BASE,
        headless: true,
      },
    },
  ],
  metadata: {
    apiBaseUrl: API_BASE,
    webBaseUrl: WEB_BASE,
    adminWebBaseUrl: process.env.ADMIN_WEB_BASE_URL || "http://localhost:5174",
    customerPrefix: "/api/v1/customer",
  },
});
