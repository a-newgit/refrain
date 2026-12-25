#!/usr/bin/env node
"use strict";

/* Refrain build — zero dependencies, Node stdlib only.
   clean → scan → assemble → write assets → render pages → validate → dist/ */

const fs = require("fs");
const path = require("path");
const { scanPatterns } = require("./lib/scan");
const { assemble } = require("./lib/assemble");
const { hashedName } = require("./lib/hash");
const { renderPages } = require("./lib/pages");
const { validate } = require("./lib/validate");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");
const DIST = path.join(ROOT, "dist");
const SITE_URL = "https://refrain.agnimitrapathak.com";

function build() {
  const started = process.hrtime.bigint();

  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  // outputs: Map(dist-relative path → content). Written in one pass at the end.
  const outputs = new Map();

  // --- site assets (content-hashed) ---
  const themeBoot = fs.readFileSync(path.join(SRC, "site/theme-boot.js"), "utf8").trim();
  const siteAssets = {};
  for (const [key, file] of [
    ["tokensCss", "site/tokens.css"],
    ["siteCss", "site/site.css"],
    ["siteJs", "site/site.js"],
  ]) {
    const content = fs.readFileSync(path.join(SRC, file), "utf8");
    const name = hashedName(path.basename(file), content);
    outputs.set(`assets/${name}`, content);
    siteAssets[key] = `/assets/${name}`;
  }

  // --- patterns ---
  const patterns = scanPatterns(SRC);
  const artifacts = new Map();     // pattern → {demo, css, js, snippet}
  const patternAssets = new Map(); // pattern → {css: url, js: url|null}
  const snippets = new Map();      // "family/slug" → snippet string

  for (const p of patterns) {
    const art = assemble(p, path.join(SRC, "helpers"), SITE_URL);
    artifacts.set(p, art);
    snippets.set(`${p.family}/${p.slug}`, art.snippet);

    const cssName = hashedName(`${p.family}-${p.slug}.css`, art.css);
    outputs.set(`assets/ptn/${cssName}`, art.css);
    const assets = { css: `/assets/ptn/${cssName}`, js: null };
    if (art.js) {
      const jsName = hashedName(`${p.family}-${p.slug}.js`, art.js);
      outputs.set(`assets/ptn/${jsName}`, art.js);
      assets.js = `/assets/ptn/${jsName}`;
    }
    patternAssets.set(p, assets);
    outputs.set(`${p.family}/${p.slug}/snippet.html`, art.snippet);
  }

  // --- pages ---
  const ctx = { assets: siteAssets, themeBoot, siteUrl: SITE_URL };
  const pages = renderPages({ patterns, artifacts, patternAssets, ctx });
  for (const [outPath, html] of pages) outputs.set(outPath, html);

  // --- validate before writing anything ---
  validate({ outputs, snippets, themeBoot, rootDir: ROOT });

  // --- write ---
  for (const [outPath, content] of outputs) {
    const abs = path.join(DIST, outPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  }

  const ms = Number(process.hrtime.bigint() - started) / 1e6;
  const bytes = [...outputs.values()].reduce((n, c) => n + Buffer.byteLength(c), 0);
  console.log(
    `refrain: built ${patterns.length} pattern${patterns.length === 1 ? "" : "s"}, ` +
    `${outputs.size} files, ${(bytes / 1024).toFixed(0)} KB in ${ms.toFixed(0)}ms`
  );
  return { patterns: patterns.length, files: outputs.size, ms };
}

if (require.main === module) {
  // The bar above the header is shared with agnimitrapathak.com and filled in
  // after the build proper — see build/site-bar/README.md.
  (async () => {
    build();
    await require("./site-bar/site-bar.cjs").apply(DIST);
  })().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}

module.exports = { build };
