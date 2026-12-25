#!/usr/bin/env node
"use strict";

/* Site bar — the shared signpost above every experiment on agnimitrapathak.com.
   Zero dependencies, Node 18+.

   Run it after a site's own build:   node site-bar.cjs <built-folder> [current]

   What it does, for every .html file in the built folder:
     1. finds the empty slot   <div data-site-bar></div>
     2. fills it with the bar, drawn from the menu the main site publishes at
        https://agnimitrapathak.com/site-bar.json
     3. adds one stylesheet link, and copies that stylesheet and its one font
        into <built-folder>/site-bar/

   Nothing is fetched while a visitor is on the page. If the main site cannot
   be reached during a build, the saved copy next to this file
   (site-bar.fallback.json) is used, so a build never fails because of this.
   From another build script:  await require("./site-bar.cjs").apply(folder)

   [current] is the label of the menu item this site belongs under. It
   defaults to "Experiments" and is marked for screen readers.

   The site's security policy must allow:  font-src 'self'  */

const fs = require("fs");
const path = require("path");

const SOURCE = process.env.SITE_BAR_URL || "https://agnimitrapathak.com/site-bar.json";
const HERE = __dirname;
const FALLBACK = path.join(HERE, "site-bar.fallback.json");
const SLOT = /<div data-site-bar(?:="")?>\s*<\/div>/;
const OUT_DIR = "site-bar";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function valid(d) {
  const https = (u) => typeof u === "string" && /^https:\/\//.test(u);
  return (
    d && typeof d.name === "string" && https(d.home) && Array.isArray(d.links) &&
    d.links.length > 0 && d.links.every((l) => l && typeof l.label === "string" && https(l.url))
  );
}

async function loadMenu() {
  try {
    // SITE_BAR_OFFLINE=1 skips the network, for tests that must not depend on it.
    if (process.env.SITE_BAR_OFFLINE) throw new Error("offline mode");
    const res = await fetch(SOURCE, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!valid(data)) throw new Error("unexpected shape");
    return { data, from: SOURCE };
  } catch (err) {
    const data = JSON.parse(fs.readFileSync(FALLBACK, "utf8"));
    if (!valid(data)) throw new Error("site-bar.fallback.json is not usable");
    console.warn(`site-bar: could not read ${SOURCE} (${err.message}); using the saved copy`);
    return { data, from: "saved copy" };
  }
}

function render(data, current) {
  const links = data.links
    .map((l) => {
      const here = l.label === current ? ' aria-current="true"' : "";
      return `<li><a href="${esc(l.url)}"${here}>${esc(l.label)}</a></li>`;
    })
    .join("");
  return (
    `<nav class="ap-site-bar" data-site-bar aria-label="${esc(data.name)}">` +
    `<a class="ap-site-bar__name" href="${esc(data.home)}">${esc(data.name)}</a>` +
    `<ul class="ap-site-bar__links">${links}</ul></nav>`
  );
}

function htmlFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...htmlFiles(p));
    else if (e.name.endsWith(".html")) out.push(p);
  }
  return out;
}

/** Fill every page in a built folder. Returns how many pages were filled. */
async function apply(dist, current = "Experiments") {
  const { data, from } = await loadMenu();
  const bar = render(data, current);
  const cssPath = path.join(dist, OUT_DIR, "site-bar.css");

  let filled = 0;
  for (const file of htmlFiles(dist)) {
    const html = fs.readFileSync(file, "utf8");
    if (!SLOT.test(html)) continue;
    // Relative to each page, so the built folder also works under a sub-path.
    const href = path.relative(path.dirname(file), cssPath).split(path.sep).join("/");
    const link = `<link rel="stylesheet" href="${href}">`;
    let next = html.replace(SLOT, bar);
    if (!next.includes(link)) next = next.replace("</head>", `${link}\n</head>`);
    fs.writeFileSync(file, next);
    filled++;
  }

  fs.mkdirSync(path.join(dist, OUT_DIR), { recursive: true });
  for (const f of ["site-bar.css", "KodeMono-VariableFont_wght.woff2"]) {
    fs.copyFileSync(path.join(HERE, f), path.join(dist, OUT_DIR, f));
  }
  console.log(`site-bar: filled ${filled} page(s) from ${from}`);
  if (filled === 0) console.warn("site-bar: no page had the slot <div data-site-bar></div>");
  return filled;
}

async function main() {
  const dist = process.argv[2] && path.resolve(process.argv[2]);
  if (!dist || !fs.existsSync(dist)) {
    console.error("usage: node site-bar.cjs <built-folder> [current]");
    process.exit(1);
  }
  await apply(dist, process.argv[3] || "Experiments");
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { apply, render, loadMenu };
