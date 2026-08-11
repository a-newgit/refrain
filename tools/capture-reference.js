#!/usr/bin/env node
"use strict";

/* Reference-timing capture. Visits the two live reference sites and records
   observable animation facts — Web Animations timings, DOM-mutation cadence —
   into tests/reference/manifest.json. This is the ONLY code that ever touches
   the reference sites; it reads runtime numbers, never source. Run manually:
   npm run capture. The committed manifest keeps CI hermetic. */

const fs = require("fs");
const path = require("path");
const { chromium } = require("@playwright/test");

const OUT = path.join(__dirname, "..", "tests", "reference", "manifest.json");

/* Serializable per-scope animation sweep — runs in page context. */
function sweepAnimations(rootSelector) {
  const root = rootSelector ? document.querySelector(rootSelector) : document.body;
  if (!root) return null;
  const seen = [];
  for (const a of root.getAnimations({ subtree: true })) {
    try {
      const t = a.effect.getTiming();
      const el = a.effect.target;
      seen.push({
        name: a.animationName || a.constructor.name,
        duration: t.duration,
        delay: t.delay,
        iterations: t.iterations === Infinity ? "infinite" : t.iterations,
        easing: t.easing,
        direction: t.direction,
        tag: el ? el.tagName.toLowerCase() : null,
        // structural hint only — never persisted as code
        size: el && el.getBoundingClientRect ? Math.round(el.getBoundingClientRect().width) : null,
        playState: a.playState,
      });
    } catch (e) { /* detached effect */ }
  }
  return seen;
}

/* Record DOM mutation timestamps within a scope for windowMs. */
function recordCadence(rootSelector, windowMs) {
  return new Promise((resolve) => {
    const root = rootSelector ? document.querySelector(rootSelector) : document.body;
    if (!root) return resolve(null);
    const stamps = [];
    let chars = 0;
    const mo = new MutationObserver((muts) => {
      const now = performance.now();
      for (const m of muts) {
        stamps.push(now);
        if (m.type === "characterData") chars += (m.target.data || "").length;
        for (const n of m.addedNodes) chars += (n.textContent || "").length;
      }
    });
    mo.observe(root, { subtree: true, childList: true, characterData: true });
    setTimeout(() => {
      mo.disconnect();
      if (stamps.length < 2) return resolve({ mutations: stamps.length });
      const gaps = [];
      for (let i = 1; i < stamps.length; i++) gaps.push(stamps[i] - stamps[i - 1]);
      gaps.sort((a, b) => a - b);
      resolve({
        mutations: stamps.length,
        spanMs: Math.round(stamps[stamps.length - 1] - stamps[0]),
        medianGapMs: Math.round(gaps[Math.floor(gaps.length / 2)] * 10) / 10,
        p90GapMs: Math.round(gaps[Math.floor(gaps.length * 0.9)] * 10) / 10,
        approxChars: chars,
      });
    }, windowMs);
  });
}

async function withPage(browser, url, fn) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 2400 } });
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(3000);
  try {
    return await fn(page);
  } finally {
    await page.close();
  }
}

/* ---------------- generativeloaders.com ---------------- */

const GL_TABS = [
  ["text", /^Text loaders/],
  ["inline", /^Inline loaders/],
  ["image", /^Image loaders/],
];

async function captureGenerativeLoaders(browser, manifest) {
  await withPage(browser, "https://generativeloaders.com/", async (page) => {
    for (const [family, tabRe] of GL_TABS) {
      try {
        await page.getByRole("tab", { name: tabRe }).first().click({ timeout: 6000 });
        await page.waitForTimeout(1500);
      } catch (e) {
        console.log(`  [gl] tab ${family} not clickable:`, e.message.split("\n")[0]);
        continue;
      }

      // cards are article.{loader,inline,image}-card with a <strong> name
      const cards = await page.evaluate(() => {
        const out = [];
        document.querySelectorAll('article[class*="-card"]').forEach((card, i) => {
          const nameEl = card.querySelector("strong");
          const name = nameEl ? nameEl.textContent.trim() : `card-${i}`;
          const marker = "cap-" + i + "-" + name.toLowerCase().replace(/[^a-z]+/g, "");
          card.setAttribute("data-cap", marker);
          const rect = card.getBoundingClientRect();
          const anims = [];
          for (const a of card.getAnimations({ subtree: true })) {
            try {
              const t = a.effect.getTiming();
              anims.push({
                name: a.animationName || a.constructor.name,
                duration: t.duration,
                delay: t.delay,
                iterations: t.iterations === Infinity ? "infinite" : t.iterations,
                easing: t.easing,
                direction: t.direction,
              });
            } catch (e) {}
          }
          out.push({ name, marker, visible: rect.width > 0, animCount: anims.length, animations: anims });
        });
        return out;
      });

      let captured = 0;
      for (const card of cards) {
        if (!card.visible) continue;
        const key = card.name.toLowerCase().replace(/\s+/g, "-");
        const id = `generative-loaders/${family}/${key}`;
        if (manifest[id]) continue;
        // scroll the card into view so lazy/offscreen animations attach
        await page.locator(`[data-cap="${card.marker}"]`).scrollIntoViewIfNeeded();
        await page.waitForTimeout(600);
        const animations = await page.evaluate(`(${sweepAnimations})(${JSON.stringify(`[data-cap="${card.marker}"]`)})`);
        const entry = { url: "https://generativeloaders.com/#loaders", animations: animations || [] };
        if (family === "text" || family === "image") {
          const cadence = await page.evaluate(
            ([sel, src]) => new Function("return " + src)()(sel, 4000),
            [`[data-cap="${card.marker}"]`, recordCadence.toString()]
          );
          if (cadence && cadence.mutations > 1) entry.cadence = cadence;
        }
        manifest[id] = entry;
        captured++;
      }
      console.log(`  [gl] ${family}: ${captured} cards captured`);
    }

    // speed-multiplier semantics: read one loader at 1x, click 1.5x, re-read
    try {
      const before = await page.evaluate(sweepAnimations.toString() ? `(${sweepAnimations})(null)` : "null");
      await page.getByRole("button", { name: /1\.5/ }).first().click({ timeout: 4000 });
      await page.waitForTimeout(800);
      const after = await page.evaluate(`(${sweepAnimations})(null)`);
      const b = (before || []).filter((a) => a.iterations === "infinite" && a.duration > 0);
      const a = (after || []).filter((x) => x.iterations === "infinite" && x.duration > 0);
      if (b.length && a.length) {
        manifest["generative-loaders/__speed-check"] = {
          at1x: b.slice(0, 6).map((x) => x.duration),
          at15x: a.slice(0, 6).map((x) => x.duration),
        };
      }
    } catch (e) {
      console.log("  [gl] speed check skipped:", e.message.split("\n")[0]);
    }
  });
}

/* ---------------- beautiful-ui-five.vercel.app ---------------- */

const BUI_SECTIONS = [
  "loading-state", "thinking-state", "streaming-text", "approval-card",
  "tool-chips", "task-rows", "chat-composer", "prompt-bar",
  "recommendation-card", "context-cards", "diff-table", "records-table",
  "filter-table", "sidebar-nav", "search", "insight-cards",
  "code-block", "fine-tune-card", "selection-actions",
];

async function captureBeautifulUI(browser, manifest) {
  await withPage(browser, "https://beautiful-ui-five.vercel.app/", async (page) => {
    for (const section of BUI_SECTIONS) {
      const sel = `#${section}`;
      const exists = await page.locator(sel).count();
      if (!exists) {
        console.log(`  [bui] section ${sel} not found`);
        continue;
      }
      await page.locator(sel).scrollIntoViewIfNeeded();
      await page.waitForTimeout(1200);

      const anims = await page.evaluate(`(${sweepAnimations})(${JSON.stringify(sel)})`);
      const cadence = await page.evaluate(
        ([s, src]) => new Function("return " + src)()(s, 5000),
        [sel, recordCadence.toString()]
      );
      const transitions = await page.evaluate((s) => {
        const root = document.querySelector(s);
        const out = new Set();
        for (const el of root.querySelectorAll("button, a, [role='tab'], [role='button']")) {
          const cs = getComputedStyle(el);
          if (cs.transitionDuration !== "0s") {
            out.add(cs.transitionDuration + "|" + cs.transitionTimingFunction + "|" + cs.transitionProperty.slice(0, 60));
          }
        }
        return [...out].slice(0, 8);
      }, sel);

      manifest[`beautiful-ui/${section}`] = {
        url: `https://beautiful-ui-five.vercel.app/#${section}`,
        animations: anims || [],
        cadence,
        transitions,
      };
      console.log(`  [bui] ${section}: ${(anims || []).length} animations, ${cadence ? cadence.mutations : 0} mutations`);
    }
  });

  await withPage(browser, "https://beautiful-ui-five.vercel.app/chat", async (page) => {
    await page.waitForTimeout(2500);
    const anims = await page.evaluate(`(${sweepAnimations})(null)`);
    const cadence = await page.evaluate(
      ([s, src]) => new Function("return " + src)()(s, 8000),
      [null, recordCadence.toString()]
    );
    manifest["beautiful-ui/chat-page"] = {
      url: "https://beautiful-ui-five.vercel.app/chat",
      animations: anims || [],
      cadence,
    };
    console.log(`  [bui] /chat: ${(anims || []).length} animations, ${cadence ? cadence.mutations : 0} mutations`);
  });
}

/* ---------------- main ---------------- */

(async () => {
  const browser = await chromium.launch();
  const manifest = {};
  console.log("capturing generativeloaders.com …");
  await captureGenerativeLoaders(browser, manifest);
  console.log("capturing beautiful-ui-five.vercel.app …");
  await captureBeautifulUI(browser, manifest);
  await browser.close();

  const entries = Object.keys(manifest).length;
  const withAnims = Object.values(manifest).filter((e) => (e.animations || []).length).length;
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(
    OUT,
    JSON.stringify({ capturedAt: new Date().toISOString(), viewport: "1440x2400", entries: manifest }, null, 2)
  );
  console.log(`wrote ${OUT}: ${entries} entries (${withAnims} with animation timings)`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
