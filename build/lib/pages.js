"use strict";

const fs = require("fs");
const { page } = require("../templates/layout");
const { gridPage, FAMILY_LABELS } = require("../templates/grid");
const { patternPage } = require("../templates/pattern");
const { aboutPage } = require("../templates/about");
const { workbenchPage } = require("../templates/workbench");
const { highlight } = require("./highlight");

const FAMILY_LEADS = {
  ui: "Primitives for AI-native interfaces: streaming answers, reasoning traces, approvals, live task state.",
  text: "Ways for streamed text to arrive. Each one animates only the newest characters, so long responses stay calm.",
  inline: "Glyph-scale loaders for buttons, status rows, and the wait before the first token.",
  image: "Square placeholders that hold the frame while an image generates.",
};

/** Render every page. Returns Map(outputPath → html). */
function renderPages({ patterns, artifacts, patternAssets, ctx }) {
  const pages = new Map();

  const counts = { all: patterns.length };
  for (const p of patterns) counts[p.family] = (counts[p.family] || 0) + 1;

  const gridCtxDeps = (list) => ({
    extraCss: [...new Set(list.map((p) => patternAssets.get(p).css).filter(Boolean))],
    extraJs: [...new Set(list.map((p) => patternAssets.get(p).js).filter(Boolean))],
  });

  pages.set(
    "index.html",
    page(ctx, {
      title: null,
      description: "Hand-built interface patterns for AI products in plain HTML, CSS, and JavaScript. Copy, paste, own.",
      path: "/",
      current: "/",
      ...gridCtxDeps(patterns),
      body: gridPage({
        patterns,
        artifacts,
        counts,
        family: null,
        heroTitle: "Interface patterns for AI products",
        heroLead: "Hand-built patterns for the moments AI products share: waiting, streaming, thinking, deciding. Every demo is plain HTML, CSS, and JavaScript. Copy it, paste it, own it.",
      }),
    })
  );

  for (const family of Object.keys(FAMILY_LABELS)) {
    const list = patterns.filter((p) => p.family === family);
    if (!list.length) continue;
    pages.set(
      `${family}/index.html`,
      page(ctx, {
        title: FAMILY_LABELS[family],
        description: FAMILY_LEADS[family],
        path: `/${family}/`,
        current: "/",
        ...gridCtxDeps(list),
        body: gridPage({
          patterns: list,
          artifacts,
          counts,
          family,
          heroTitle: FAMILY_LABELS[family],
          heroLead: FAMILY_LEADS[family],
        }),
      })
    );
  }

  patterns.forEach((p, i) => {
    const art = artifacts.get(p);
    const assets = patternAssets.get(p);
    pages.set(
      `${p.family}/${p.slug}/index.html`,
      page(ctx, {
        title: p.name,
        description: p.summary,
        path: `/${p.family}/${p.slug}/`,
        current: "/",
        extraCss: assets.css ? [assets.css] : [],
        extraJs: assets.js ? [assets.js] : [],
        body: patternPage({
          pattern: p,
          artifacts: art,
          highlighted: highlight(art.snippet, "html"),
          notes: fs.readFileSync(p.files.notes, "utf8").trim(),
          prev: patterns[i - 1] || null,
          next: patterns[i + 1] || null,
        }),
      })
    );
  });

  pages.set(
    "about/index.html",
    page(ctx, {
      title: "About",
      description: "What Refrain is, how the patterns are built, and how to use them.",
      path: "/about/",
      current: "/about/",
      body: aboutPage(),
    })
  );

  const WB_SLOTS = [
    ["nav", "ui/workspace-nav"],
    ["main", "ui/thread"],
    ["side-a", "ui/task-list"],
    ["side-b", "ui/decision-card"],
    ["wide-a", "ui/diff-table"],
    ["wide-b", "ui/insight-cards"],
  ];
  const bySlugKey = new Map(patterns.map((p) => [`${p.family}/${p.slug}`, p]));
  const wbPanels = WB_SLOTS.filter(([, key]) => bySlugKey.has(key)).map(([slot, key]) => {
    const p = bySlugKey.get(key);
    return { slot, pattern: { ...p, demo: artifacts.get(p).demo } };
  });
  const wbPatterns = wbPanels.map(({ pattern }) => bySlugKey.get(`${pattern.family}/${pattern.slug}`));
  pages.set(
    "workbench/index.html",
    page(ctx, {
      title: "Workbench",
      description: "The patterns composed into one working AI surface.",
      path: "/workbench/",
      current: "/workbench/",
      ...gridCtxDeps(wbPatterns),
      body: workbenchPage({ panels: wbPanels }),
    })
  );

  pages.set("404.html", page(ctx, {
    title: "Not found",
    description: "This page does not exist.",
    path: "/404.html",
    current: null,
    body: `<div class="wrap prose"><h1>404</h1><p>Nothing here. <a href="/">Back to the patterns.</a></p></div>`,
  }));

  return pages;
}

module.exports = { renderPages };
