"use strict";

/* Layout stability: while demos animate, nothing outside their fixed wells
   may move. Sampled geometry must hold to the pixel across each pattern's
   cycle — on detail stages, the home grid, and the workbench bento. */

const { test, expect } = require("@playwright/test");
const { inventory } = require("./helpers/inventory");

function spread(values) {
  return Math.max(...values) - Math.min(...values);
}

async function sampleRects(page, selectors, samples, intervalMs) {
  return page.evaluate(
    ([sels, n, iv]) =>
      new Promise((resolve) => {
        const els = sels.map((s) => document.querySelector(s));
        const out = sels.map(() => []);
        let i = 0;
        const timer = setInterval(() => {
          els.forEach((el, k) => {
            if (!el) return out[k].push(null);
            const r = el.getBoundingClientRect();
            out[k].push({ top: r.top, left: r.left, width: r.width, height: r.height });
          });
          if (++i >= n) {
            clearInterval(timer);
            resolve(out);
          }
        }, iv);
      }),
    [selectors, samples, intervalMs]
  );
}

function expectStill(rectSamples, label) {
  const clean = rectSamples.filter(Boolean);
  expect(clean.length, `${label} found`).toBeGreaterThan(0);
  for (const key of ["top", "left", "width", "height"]) {
    const values = clean.map((r) => r[key]);
    expect(spread(values), `${label} ${key} must not move (spread ${spread(values)}px)`).toBeLessThanOrEqual(1);
  }
}

for (const p of inventory()) {
  test(`stable stage: ${p.id}`, async ({ page }) => {
    await page.goto(p.url);
    await page.waitForTimeout(400);
    const [stage, usage] = await sampleRects(page, [".stage", ".section h2"], 12, 300);
    expectStill(stage, "stage");
    expectStill(usage, "content below stage");
  });
}

test("stable home grid", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(400);
  const selectors = [1, 2, 3, 4, 5, 6].map((n) => `.grid .card:nth-child(${n}) .card-link`);
  const results = await sampleRects(page, selectors, 10, 300);
  results.forEach((rects, i) => expectStill(rects, `card ${i + 1} link row`));
});

test("stable workbench bento", async ({ page }) => {
  await page.goto("/workbench/");
  await page.waitForTimeout(400);
  const selectors = ["nav", "main", "side-a", "side-b", "wide-a", "wide-b"].map(
    (slot) => `.wb-${slot}`
  );
  const results = await sampleRects(page, selectors, 14, 300);
  results.forEach((rects, i) => expectStill(rects, `panel ${selectors[i]}`));
});
