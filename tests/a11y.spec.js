"use strict";

const fs = require("fs");
const path = require("path");
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { inventory } = require("./helpers/inventory");

/* ---------- axe scans ---------- */

const STATIC_PAGES = ["/", "/about/", "/workbench/"];

for (const url of STATIC_PAGES) {
  test(`axe: ${url}`, async ({ page }) => {
    // audit the settled page: perpetual streaming demos otherwise put some
    // text mid-fade at the moment axe samples colors
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(url);
    await page.waitForTimeout(400);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter((v) => ["serious", "critical"].includes(v.impact));
    expect(serious.map((v) => `${v.id}: ${v.nodes.length} nodes`)).toEqual([]);
  });
}

/** Entrance animations settle before we audit — contrast mid-fade is noise. */
async function settleAnimations(page) {
  await page
    .evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect.getTiming().iterations !== Infinity)
          .map((a) => a.finished.catch(() => {}))
      )
    )
    .catch(() => {});
}

for (const p of inventory()) {
  test(`axe: ${p.id}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(p.url);
    await settleAnimations(page);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter((v) => ["serious", "critical"].includes(v.impact));
    expect(serious.map((v) => `${v.id}: ${v.nodes.length} nodes`)).toEqual([]);
  });

  test(`reduced motion: ${p.id}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(p.url);
    await page.waitForTimeout(600);
    // no infinite animation may keep running under reduced motion
    const running = await page.$eval(".stage [data-ptn-demo]", (demo) =>
      demo
        .getAnimations({ subtree: true })
        .filter((a) => a.playState === "running" && a.effect.getTiming().iterations === Infinity)
        .length
    );
    expect(running).toBe(0);
    // text patterns must still deliver the full message
    if (p.family === "text") {
      const text = await page.$eval(".stage [data-ptn-demo]", (d) => d.textContent.trim());
      expect(text.length).toBeGreaterThan(40);
    }
  });

  if (p.a11y && (p.a11y.live || p.a11y.status)) {
    test(`live region: ${p.id}`, async ({ page }) => {
      await page.goto(p.url);
      const found = await page
        .locator('.stage [data-ptn-demo] [aria-live], .stage [data-ptn-demo] [role="status"]')
        .count();
      expect(found).toBeGreaterThan(0);
    });
  }
}

/* ---------- token contrast, both themes ---------- */

function srgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
}

function luminance(hex) {
  const [r, g, b] = srgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("token contrast meets AA in both themes", () => {
  const tokens = fs.readFileSync(path.join(__dirname, "..", "src", "site", "tokens.css"), "utf8");
  const pick = (name) => {
    const m = tokens.match(new RegExp(`${name}: light-dark\\((#[0-9a-f]{6}), (#[0-9a-f]{6})\\)`));
    if (!m) throw new Error(`token ${name} not found as light-dark pair`);
    return { light: m[1], dark: m[2] };
  };
  const fg = pick("--ptn-fg");
  const muted = pick("--ptn-fg-muted");
  const faint = pick("--fg-faint");
  const bg = pick("--ptn-bg");
  const surface = pick("--ptn-surface");

  for (const theme of ["light", "dark"]) {
    for (const ground of [bg, surface]) {
      expect(ratio(fg[theme], ground[theme]), `fg on ${theme}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(muted[theme], ground[theme]), `muted on ${theme}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(faint[theme], ground[theme]), `faint on ${theme}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});
