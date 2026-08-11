"use strict";

const fs = require("fs");
const path = require("path");
const { test, expect } = require("@playwright/test");

const DIST = path.join(__dirname, "..", "dist");

function htmlPages(dir, base = "") {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const abs = path.join(dir, name);
    if (fs.statSync(abs).isDirectory()) out.push(...htmlPages(abs, `${base}/${name}`));
    else if (name.endsWith(".html") && name !== "snippet.html") out.push(`${base}/${name}`);
  }
  return out;
}

test.describe("every page loads clean", () => {
  // dist exists after global setup; enumerate at suite definition via a fixture-less trick:
  // pages are stable between build and test run.
  const pages = fs.existsSync(DIST) ? htmlPages(DIST) : [];

  test("dist contains pages", () => {
    expect(htmlPages(DIST).length).toBeGreaterThan(5);
  });

  for (const p of pages) {
    const url = p.replace(/index\.html$/, "");
    test(`loads: ${url}`, async ({ page }) => {
      const consoleErrors = [];
      const failedRequests = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("requestfailed", (req) => failedRequests.push(req.url()));
      page.on("response", (res) => {
        if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
      });
      await page.goto(url, { waitUntil: "networkidle" });
      expect(consoleErrors).toEqual([]);
      expect(failedRequests).toEqual([]);
    });
  }
});
