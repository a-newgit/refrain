"use strict";

const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: __dirname,
  timeout: 30000,
  fullyParallel: true,
  retries: 0,
  workers: 4,
  globalSetup: require.resolve("./global-setup"),
  snapshotPathTemplate: "{testDir}/__screenshots__/{testFilePath}/{arg}{ext}",
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: "disabled" },
  },
  webServer: {
    command: "PORT=4177 node build/serve.js --no-watch",
    cwd: require("path").join(__dirname, ".."),
    url: "http://localhost:4177/",
    reuseExistingServer: true,
    timeout: 15000,
  },
  use: {
    baseURL: "http://localhost:4177",
    viewport: { width: 1280, height: 900 },
  },
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
      testIgnore: /snippets\.cross\./,
    },
    {
      name: "webkit-smoke",
      use: { browserName: "webkit" },
      testMatch: /snippets\.spec\.js/,
    },
    {
      name: "firefox-smoke",
      use: { browserName: "firefox" },
      testMatch: /snippets\.spec\.js/,
    },
  ],
});
