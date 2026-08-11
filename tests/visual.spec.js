"use strict";

/* Visual regression, both themes. Reduced-motion emulation makes JS-driven
   demos deterministic (full text, static end states); Playwright's
   animations:"disabled" freezes CSS animation for the shot. */

const { test, expect } = require("@playwright/test");
const { inventory } = require("./helpers/inventory");

const PAGES = [
  { name: "home", url: "/" },
  { name: "about", url: "/about/" },
  ...inventory().map((p) => ({ name: p.id.replace("/", "-"), url: p.url })),
];

for (const { name, url } of PAGES) {
  for (const colorScheme of ["light", "dark"]) {
    test(`visual: ${name} ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce", colorScheme });
      await page.goto(url, { waitUntil: "networkidle" });
      await page.waitForTimeout(300);
      await expect(page).toHaveScreenshot(`${name}-${colorScheme}.png`, {
        fullPage: true,
      });
    });
  }
}
