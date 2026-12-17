import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 210000,
  expect: { timeout: 25000 },
  use: {
    baseURL: process.env.TEST_URL || "http://localhost:3000",
    viewport: { width: 1440, height: 900 },
    actionTimeout: 25000,
    screenshot: "only-on-failure",
  },
});
