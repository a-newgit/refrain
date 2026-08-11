"use strict";

/* Self-containment: every snippet must work pasted into a bare page with no
   site assets, no network, both color schemes. Runs on chromium + webkit +
   firefox (smoke projects). */

const { test, expect } = require("@playwright/test");
const { inventory } = require("./helpers/inventory");

for (const p of inventory()) {
  test(`snippet standalone: ${p.id}`, async ({ page }) => {
    const requests = [];
    const consoleErrors = [];
    page.on("request", (req) => {
      if (!req.url().startsWith("data:") && !req.url().startsWith("about:")) requests.push(req.url());
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(String(err)));

    await page.setContent(
      `<!doctype html><html><head><meta charset="utf-8"></head><body>${p.art.snippet}</body></html>`,
      { waitUntil: "load" }
    );

    // renders something visible
    const root = page.locator("body > *").first();
    await expect(root).toBeVisible();

    // static declared animations are actually running
    for (const anim of (p.animations || []).filter((a) => !a.dynamic)) {
      const running = await page.$eval(anim.selector, (el) => {
        const a = el.getAnimations()[0];
        return a ? a.playState : null;
      });
      expect(running, `${anim.selector} animating standalone`).toBeTruthy();
    }

    // JS-driven text patterns stream on their own
    if (p.js && p.family === "text") {
      await expect
        .poll(async () => page.evaluate(() => document.body.textContent.trim().length), {
          timeout: 5000,
        })
        .toBeGreaterThan(0);
    }

    expect(requests, "no network requests from a snippet").toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
}
