"use strict";

const fs = require("fs");
const path = require("path");
const { cspHash } = require("./hash");

/** Post-render integrity checks. Throws with every problem found. */
function validate({ outputs, snippets, themeBoot, rootDir }) {
  const errors = [];
  const outputPaths = new Set(outputs.keys());

  const resolvable = (href) => {
    const clean = href.split("#")[0].split("?")[0];
    if (!clean) return true; // pure anchor
    let p = clean.replace(/^\//, "");
    if (p === "" || p.endsWith("/")) p += "index.html";
    return outputPaths.has(p);
  };

  // Internal link + asset integrity across all HTML outputs (both quote styles)
  const referenced = new Set();
  for (const [outPath, content] of outputs) {
    if (!outPath.endsWith(".html")) continue;
    const refs = [...content.matchAll(/(?:href|src|data-copy-url)=("([^"]+)"|'([^']+)')/g)].map(
      (m) => m[2] ?? m[3]
    );
    for (const ref of refs) {
      if (/^(https?:|mailto:|data:|#)/.test(ref)) continue;
      if (!ref.startsWith("/")) {
        errors.push(`${outPath}: non-absolute internal reference "${ref}"`);
        continue;
      }
      if (!resolvable(ref)) errors.push(`${outPath}: broken internal reference "${ref}"`);
      referenced.add(ref.split("#")[0].split("?")[0].replace(/^\//, ""));
    }
  }

  // CSS url() references also count as "referenced" (and must resolve)
  for (const [outPath, content] of outputs) {
    if (!outPath.endsWith(".css")) continue;
    for (const m of content.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
      const ref = m[1];
      if (/^(data:|#|https?:)/.test(ref)) continue;
      if (ref.startsWith("/")) {
        if (!resolvable(ref)) errors.push(`${outPath}: broken css url() "${ref}"`);
        referenced.add(ref.split("#")[0].split("?")[0].replace(/^\//, ""));
      }
    }
  }

  // Orphan assets: everything under assets/ must be referenced somewhere
  for (const outPath of outputPaths) {
    if (outPath.startsWith("assets/") && !referenced.has(outPath)) {
      errors.push(`orphan asset: ${outPath}`);
    }
  }

  // Snippet self-containment: nothing that reaches outside the fragment.
  // url(data:) and url(#…) are fine — they never leave the document.
  const FORBIDDEN = [
    [/\b(?:src|href|srcset|poster|xlink:href)\s*=/i, "external-reference attribute"],
    [/url\s*\(\s*['"]?(?!data:|#)/i, "non-inline css url()"],
    [/@import\b/i, "@import"],
    [/\bfetch\s*\(/, "fetch()"],
    [/\bXMLHttpRequest\b/, "XHR"],
    [/\bimport\s/, "module import"],
  ];
  for (const [key, snippet] of snippets) {
    const withoutComment = snippet.replace(/^<!--[\s\S]*?-->/, "");
    for (const [re, label] of FORBIDDEN) {
      if (re.test(withoutComment)) errors.push(`snippet ${key}: contains ${label} — must be self-contained`);
    }
  }

  // netlify.toml CSP hash must match the inlined theme-boot script
  const tomlPath = path.join(rootDir, "netlify.toml");
  if (fs.existsSync(tomlPath)) {
    const toml = fs.readFileSync(tomlPath, "utf8");
    const expected = cspHash(themeBoot);
    if (toml.includes("sha256-") && !toml.includes(expected)) {
      errors.push(`netlify.toml CSP hash out of date — theme-boot needs '${expected}'`);
    }
  }

  if (errors.length) {
    throw new Error("Validation failed:\n  " + errors.join("\n  "));
  }
}

module.exports = { validate };
