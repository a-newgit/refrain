"use strict";

const fs = require("fs");
const path = require("path");

const FAMILIES = ["ui", "text", "inline", "image"];

const REQUIRED_META = ["slug", "name", "family", "summary", "complexity", "order"];
const COMPLEXITIES = ["simple", "medium", "complex"];
const ARRAY_FIELDS = ["tags", "helpers", "options", "animations"];

/* Helpers that depend on other helpers: dependency must be listed FIRST
   in meta.helpers so it's concatenated ahead of its dependent. */
const HELPER_DEPS = { "stream-sim": ["ticker"] };

/** Discover pattern folders under srcDir/patterns, parse and validate meta.json.
 *  Returns patterns sorted by family (FAMILIES order) then meta.order. */
function scanPatterns(srcDir) {
  const errors = [];
  const patterns = [];

  for (const family of FAMILIES) {
    const familyDir = path.join(srcDir, "patterns", family);
    if (!fs.existsSync(familyDir)) continue;

    for (const slug of fs.readdirSync(familyDir).sort()) {
      const dir = path.join(familyDir, slug);
      if (!fs.statSync(dir).isDirectory()) continue;

      const metaPath = path.join(dir, "meta.json");
      if (!fs.existsSync(metaPath)) {
        errors.push(`${family}/${slug}: missing meta.json`);
        continue;
      }

      let meta;
      try {
        meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      } catch (e) {
        errors.push(`${family}/${slug}: meta.json parse error — ${e.message}`);
        continue;
      }

      for (const field of REQUIRED_META) {
        if (meta[field] === undefined) errors.push(`${family}/${slug}: meta.${field} missing`);
      }
      if (meta.slug !== slug) errors.push(`${family}/${slug}: meta.slug "${meta.slug}" != folder name`);
      if (meta.family !== family) errors.push(`${family}/${slug}: meta.family "${meta.family}" != folder family`);
      if (meta.complexity && !COMPLEXITIES.includes(meta.complexity)) {
        errors.push(`${family}/${slug}: meta.complexity "${meta.complexity}" invalid`);
      }
      for (const field of ARRAY_FIELDS) {
        if (meta[field] !== undefined && !Array.isArray(meta[field])) {
          errors.push(`${family}/${slug}: meta.${field} must be an array`);
        }
      }
      if (typeof meta.name !== "string" || typeof meta.summary !== "string") {
        errors.push(`${family}/${slug}: meta.name and meta.summary must be strings`);
      }
      if (meta.stageHeight !== undefined && !/^[0-9.]+(rem|em|px)$/.test(meta.stageHeight)) {
        errors.push(`${family}/${slug}: meta.stageHeight must be a CSS length like "22rem"`);
      }
      const helpers = Array.isArray(meta.helpers) ? meta.helpers : [];
      for (const h of helpers) {
        for (const dep of HELPER_DEPS[h] || []) {
          if (helpers.indexOf(dep) === -1 || helpers.indexOf(dep) > helpers.indexOf(h)) {
            errors.push(`${family}/${slug}: helper "${h}" needs "${dep}" listed before it in meta.helpers`);
          }
        }
      }
      for (const anim of meta.animations || []) {
        if (!anim.selector || typeof anim.duration !== "number") {
          errors.push(`${family}/${slug}: animations entries need selector + numeric duration (ms)`);
          break;
        }
      }
      for (const opt of meta.options || []) {
        if (!opt.css && !opt.attr) {
          errors.push(`${family}/${slug}: options entries need css or attr`);
          break;
        }
      }

      const files = {
        demo: path.join(dir, "demo.html"),
        css: path.join(dir, "pattern.css"),
        js: path.join(dir, "pattern.js"),
        notes: path.join(dir, "notes.html"),
      };
      for (const key of ["demo", "css", "notes"]) {
        if (!fs.existsSync(files[key])) errors.push(`${family}/${slug}: missing ${path.basename(files[key])}`);
      }
      const hasJs = fs.existsSync(files.js);
      if (meta.js && !hasJs) errors.push(`${family}/${slug}: meta.js true but pattern.js missing`);
      if (!meta.js && hasJs) errors.push(`${family}/${slug}: pattern.js present but meta.js not set`);
      if ((meta.helpers || []).length && !hasJs) {
        errors.push(`${family}/${slug}: helpers declared but no pattern.js`);
      }

      patterns.push({ ...meta, dir, files });
    }
  }

  const slugsSeen = new Map();
  for (const p of patterns) {
    const key = `${p.family}/${p.slug}`;
    if (slugsSeen.has(key)) errors.push(`duplicate pattern ${key}`);
    slugsSeen.set(key, true);
  }

  if (errors.length) {
    throw new Error("Pattern scan failed:\n  " + errors.join("\n  "));
  }

  patterns.sort((a, b) => {
    const fam = FAMILIES.indexOf(a.family) - FAMILIES.indexOf(b.family);
    return fam !== 0 ? fam : a.order - b.order;
  });

  return patterns;
}

module.exports = { scanPatterns, FAMILIES };
