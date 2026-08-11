#!/usr/bin/env node
"use strict";

/* Structural observation of the reference loader demos: for every card,
   record element GEOMETRY and MOTION facts only — tag, size, radius,
   opacity, gradient-ness, animation timing per element. Class names, ids,
   and code are deliberately never recorded (clean-room rule). Output:
   docs/observations.json */

const fs = require("fs");
const path = require("path");
const { chromium } = require("@playwright/test");

const OUT = path.join(__dirname, "..", "docs", "observations.json");

const TABS = [
  ["text", /^Text loaders/],
  ["inline", /^Inline loaders/],
  ["image", /^Image loaders/],
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 2400 } });
  await page.goto("https://generativeloaders.com/", { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(3000);

  const out = {};
  for (const [family, tabRe] of TABS) {
    await page.getByRole("tab", { name: tabRe }).first().click({ timeout: 6000 });
    await page.waitForTimeout(1500);

    const cards = await page.evaluate(() => {
      const results = [];
      document.querySelectorAll('article[class*="-card"]').forEach((card) => {
        if (card.getBoundingClientRect().width === 0) return;
        const nameEl = card.querySelector("strong");
        const name = nameEl ? nameEl.textContent.trim() : "?";
        // the demo area: the largest child region that isn't the title/footer row
        const nodes = [];
        let total = 0;
        for (const el of card.querySelectorAll("*")) {
          total++;
          if (nodes.length >= 60) continue;
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          const anims = el.getAnimations().map((a) => {
            const t = a.effect.getTiming();
            return {
              duration: t.duration,
              delay: t.delay,
              iterations: t.iterations === Infinity ? "infinite" : t.iterations,
              easing: cs.animationTimingFunction,
              direction: t.direction,
            };
          });
          const interesting =
            anims.length ||
            cs.backgroundImage !== "none" ||
            (cs.borderRadius !== "0px" && r.width > 0 && r.width < 80);
          if (!interesting) continue;
          nodes.push({
            tag: el.tagName.toLowerCase(),
            w: Math.round(r.width * 10) / 10,
            h: Math.round(r.height * 10) / 10,
            radius: cs.borderRadius,
            opacity: cs.opacity,
            gradient: cs.backgroundImage.startsWith("linear") ? "linear" :
                      cs.backgroundImage.startsWith("radial") ? "radial" :
                      cs.backgroundImage !== "none" ? "other" : null,
            bgAlpha: cs.backgroundColor,
            transform: cs.transform !== "none" ? cs.transform.slice(0, 60) : null,
            text: el.children.length === 0 && el.textContent.trim().length < 12
              ? el.textContent.trim() || null : null,
            anims,
          });
        }
        results.push({ name, totalElements: total, nodes });
      });
      return results;
    });

    for (const card of cards) {
      out[`${family}/${card.name.toLowerCase().replace(/\s+/g, "-")}`] = card;
    }
    console.log(`${family}: ${cards.length} cards observed`);
  }

  await browser.close();
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(`wrote ${OUT}`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
