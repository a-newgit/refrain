"use strict";

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { test, expect } = require("@playwright/test");

const DIST = path.join(__dirname, "..", "dist");

const BUDGETS_GZIP = {
  siteCss: 25 * 1024,
  siteJs: 20 * 1024,
  pageHtml: 60 * 1024,
  patternJs: 8 * 1024,
  patternCss: 8 * 1024,
};

function gzipSize(file) {
  return zlib.gzipSync(fs.readFileSync(file)).length;
}

function walk(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const abs = path.join(dir, name);
    if (fs.statSync(abs).isDirectory()) out.push(...walk(abs));
    else out.push(abs);
  }
  return out;
}

test("asset budgets (gzip)", () => {
  const files = walk(DIST);
  for (const f of files) {
    const rel = path.relative(DIST, f);
    const size = gzipSize(f);
    if (/^assets\/site\..*\.css$/.test(rel)) expect(size, rel).toBeLessThanOrEqual(BUDGETS_GZIP.siteCss);
    else if (/^assets\/site\..*\.js$/.test(rel)) expect(size, rel).toBeLessThanOrEqual(BUDGETS_GZIP.siteJs);
    else if (/^assets\/ptn\/.*\.js$/.test(rel)) expect(size, rel).toBeLessThanOrEqual(BUDGETS_GZIP.patternJs);
    else if (/^assets\/ptn\/.*\.css$/.test(rel)) expect(size, rel).toBeLessThanOrEqual(BUDGETS_GZIP.patternCss);
    else if (rel.endsWith(".html")) expect(size, rel).toBeLessThanOrEqual(BUDGETS_GZIP.pageHtml);
  }
});

test("offscreen demos pause", async ({ page }) => {
  await page.goto("/");
  // guarantee scroll room regardless of inventory size, then push every
  // card demo out of the (rootMargin-expanded) viewport
  await page.evaluate(() => {
    const spacer = document.createElement("div");
    spacer.style.height = "4000px";
    document.querySelector("main").appendChild(spacer);
    window.scrollTo(0, document.body.scrollHeight);
  });
  await page.waitForTimeout(500);
  const cards = await page.evaluate(() =>
    [...document.querySelectorAll(".card [data-ptn-demo]")].map((d) => ({
      offscreen: d.hasAttribute("data-ptn-offscreen"),
      running: d.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
    }))
  );
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    expect(card.offscreen).toBe(true);
    expect(card.running).toBe(0);
  }
});

test("hidden tab pauses everything", async ({ page }) => {
  await page.goto("/");
  const paused = await page.evaluate(async () => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((r) => setTimeout(r, 100));
    return document.documentElement.hasAttribute("data-ptn-offscreen");
  });
  expect(paused).toBe(true);
});
