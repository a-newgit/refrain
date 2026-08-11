"use strict";

/* The timing contract, in three links:
   1. implementation === meta.json  (exact, via getAnimations().getTiming())
   2. meta.json ≈ reference manifest (duration ±20%; iterations class exact)
   3. meta's refDuration values really exist in the committed manifest
   No wall-clock sampling anywhere — zero flake by construction. */

const { test, expect } = require("@playwright/test");
const { inventory, manifest } = require("./helpers/inventory");

for (const p of inventory()) {
  if (!(p.animations || []).length) continue;

  test(`timing: ${p.id}`, async ({ page }) => {
    await page.goto(p.url);

    for (const anim of p.animations) {
      const sel = `.stage [data-ptn-demo] ${anim.selector}`;
      await page.waitForSelector(sel, { state: "attached", timeout: anim.dynamic ? 15000 : 5000 });

      const timing = await page.$eval(sel, (el) => {
        const a = el.getAnimations()[0];
        if (!a) return null;
        const t = a.effect.getTiming();
        return {
          duration: t.duration,
          delay: t.delay,
          // CSS animations carry their timing function on the keyframes,
          // not the effect — computed style is the authoritative source
          easing: getComputedStyle(el).animationTimingFunction,
          iterations: t.iterations === Infinity ? "infinite" : t.iterations,
        };
      });

      expect(timing, `${anim.selector} has an animation`).toBeTruthy();
      // link 1: implementation matches its own declared contract exactly
      expect(Math.abs(timing.duration - anim.duration), `${anim.selector} duration`).toBeLessThanOrEqual(2);
      expect(timing.easing, `${anim.selector} easing`).toBe(anim.easing);
      expect(timing.iterations, `${anim.selector} iterations`).toBe(anim.iterations);

      // links 2+3: declared timing sits within the fidelity band of a real,
      // committed reference measurement
      if (anim.refDuration) {
        expect(p.reference, `${p.id} refDuration requires meta.reference`).toBeTruthy();
        const entry = manifest.entries[`${p.reference.site}/${p.reference.key}`];
        expect(entry, `manifest entry ${p.reference.site}/${p.reference.key}`).toBeTruthy();
        const grounded = (entry.animations || []).some(
          (a) => Math.abs(a.duration - anim.refDuration) <= 1
        );
        expect(grounded, `refDuration ${anim.refDuration} exists in manifest`).toBe(true);
        const drift = Math.abs(anim.duration - anim.refDuration) / anim.refDuration;
        expect(drift, `${anim.selector} within ±20% of reference`).toBeLessThanOrEqual(0.2);
      }
    }

    // cadence link 3: declared chars/sec grounded in the manifest measurement
    if (p.cadence && p.cadence.refCharsPerSec && p.reference) {
      const entry = manifest.entries[`${p.reference.site}/${p.reference.key}`];
      expect(entry && entry.cadence, `manifest cadence for ${p.id}`).toBeTruthy();
      const measured = (entry.cadence.approxChars / entry.cadence.spanMs) * 1000;
      expect(Math.abs(measured - p.cadence.refCharsPerSec)).toBeLessThanOrEqual(measured * 0.05);
    }
  });
}
