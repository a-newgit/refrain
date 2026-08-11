"use strict";

const path = require("path");
const { scanPatterns } = require("../../build/lib/scan");
const { assemble } = require("../../build/lib/assemble");

const SRC = path.join(__dirname, "..", "..", "src");
const SITE_URL = "https://patterns.agnimitrapathak.com";

let cached = null;

/** Every pattern with its assembled artifacts and site URLs. */
function inventory() {
  if (!cached) {
    cached = scanPatterns(SRC).map((p) => ({
      ...p,
      art: assemble(p, path.join(SRC, "helpers"), SITE_URL),
      url: `/${p.family}/${p.slug}/`,
      snippetUrl: `/${p.family}/${p.slug}/snippet.html`,
      id: `${p.family}/${p.slug}`,
    }));
  }
  return cached;
}

const manifest = require("../reference/manifest.json");

module.exports = { inventory, manifest };
