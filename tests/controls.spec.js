"use strict";

/* Configurability: the global tempo/pause/restart bus and every declared
   per-pattern option must actually change behavior. */

const { test, expect } = require("@playwright/test");
const { inventory } = require("./helpers/inventory");

const TEMPO = 2 / 3; // the site's 1.5× speed setting

// The manual theme toggle must cascade into embedded demos even when it
// disagrees with the OS preference (light-dark() re-resolution bug guard).
test("site theme toggle cascades into ui demos", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/ui/decision-card/");
  const bg = () =>
    page.$eval(".stage [data-ptn-demo] > *", (el) => getComputedStyle(el).backgroundColor);
  await page.evaluate(() => (document.documentElement.dataset.theme = "dark"));
  expect(await bg()).not.toBe("rgb(255, 255, 255)");
  await page.evaluate(() => (document.documentElement.dataset.theme = "light"));
  expect(await bg()).toBe("rgb(255, 255, 255)");
});

for (const p of inventory()) {
  test(`controls: ${p.id}`, async ({ page }) => {
    await page.goto(p.url);
    const staticAnims = (p.animations || []).filter((a) => !a.dynamic);

    // --- tempo scales every declared static animation ---
    for (const anim of staticAnims) {
      const sel = `.stage [data-ptn-demo] ${anim.selector}`;
      await page.waitForSelector(sel, { state: "attached" });
    }
    await page.evaluate((t) => {
      document.documentElement.style.setProperty("--ptn-tempo", String(t));
    }, TEMPO);
    for (const anim of staticAnims) {
      const sel = `.stage [data-ptn-demo] ${anim.selector}`;
      const duration = await page.$eval(sel, (el) => {
        const a = el.getAnimations()[0];
        return a ? a.effect.getTiming().duration : null;
      });
      expect(duration, `${anim.selector} scaled by tempo`).toBeTruthy();
      expect(Math.abs(duration - anim.duration * TEMPO)).toBeLessThanOrEqual(3);
    }
    await page.evaluate(() => {
      document.documentElement.style.removeProperty("--ptn-tempo");
    });

    // --- pause freezes CSS animations and stops JS mutations ---
    await page.evaluate(() => document.documentElement.setAttribute("data-ptn-paused", ""));
    if (staticAnims.length) {
      const states = await page.$eval(".stage [data-ptn-demo]", (demo) =>
        demo.getAnimations({ subtree: true }).map((a) => a.playState)
      );
      expect(states.every((s) => s !== "running"), `paused states: ${states}`).toBe(true);
    }
    if (p.js) {
      const mutations = await page.evaluate(
        () =>
          new Promise((resolve) => {
            const demo = document.querySelector(".stage [data-ptn-demo]");
            let count = 0;
            const mo = new MutationObserver((m) => (count += m.length));
            mo.observe(demo, { subtree: true, childList: true, characterData: true });
            setTimeout(() => {
              mo.disconnect();
              resolve(count);
            }, 1200);
          })
      );
      expect(mutations, "no DOM mutations while paused").toBe(0);
    }
    await page.evaluate(() => document.documentElement.removeAttribute("data-ptn-paused"));

    // --- restart resets ---
    if (staticAnims.length) {
      // let animations advance, then restart and read currentTime immediately
      await page.waitForTimeout(400);
      const reset = await page.evaluate(() => {
        document.getElementById("playback-restart").click();
        const demo = document.querySelector(".stage [data-ptn-demo]");
        return demo.getAnimations({ subtree: true }).map((a) => a.currentTime);
      });
      for (const t of reset) expect(t).toBeLessThanOrEqual(120);
    }

    // --- declared options actually apply ---
    for (const opt of p.options || []) {
      if (opt.css) {
        const probe = "7rem";
        await page.evaluate(
          ([prop, value]) => {
            const root = document.querySelector(".stage [data-ptn-demo] > *");
            root.style.setProperty(prop, value);
          },
          [opt.css, probe]
        );
        const applied = await page.evaluate(
          (prop) =>
            getComputedStyle(document.querySelector(".stage [data-ptn-demo] > *"))
              .getPropertyValue(prop)
              .trim(),
          opt.css
        );
        expect(applied, `${opt.css} applies`).toBe(probe);
      }
      if (opt.attr === "data-ptn-sample") {
        const sample = "Cascara syrup, batch nine.";
        await page.evaluate(
          ([attr, value]) => {
            const root = document.querySelector(".stage [data-ptn-demo] > *");
            root.setAttribute(attr, value);
            root.dispatchEvent(new CustomEvent("ptn:restart", { bubbles: true }));
          },
          [opt.attr, sample]
        );
        // the demo driver reads the sample at init; a full re-init happens on
        // restart only if the pattern supports it — assert via live region text
        await expect
          .poll(
            async () =>
              page.$eval(".stage [data-ptn-demo]", (d) => d.textContent),
            { timeout: 10000 }
          )
          .toContain("Cascara");
      }
    }
  });
}
