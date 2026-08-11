"use strict";

const fs = require("fs");
const path = require("path");

/** Build the canonical artifacts for one pattern. The snippet string is the
 *  single source of truth: the same css/js strings that hydrate on-site
 *  demos are the ones composed into the copyable snippet. */
function assemble(pattern, helpersDir, siteUrl) {
  const demo = fs.readFileSync(pattern.files.demo, "utf8").trim();
  const css = fs.readFileSync(pattern.files.css, "utf8").trim();

  let js = null;
  if (pattern.js) {
    const helperSrc = (pattern.helpers || []).map((name) => {
      const file = path.join(helpersDir, name + ".js");
      if (!fs.existsSync(file)) {
        throw new Error(`${pattern.family}/${pattern.slug}: unknown helper "${name}"`);
      }
      return fs.readFileSync(file, "utf8").trim();
    });
    const body = helperSrc.concat(fs.readFileSync(pattern.files.js, "utf8").trim()).join("\n\n");
    js = `(function () {\n"use strict";\n\n${body}\n})();`;
    if (js.includes("</script")) {
      throw new Error(
        `${pattern.family}/${pattern.slug}: pattern JS contains the literal "</script" — ` +
        `it would truncate the copyable snippet; rewrite it (e.g. "<\\/script")`
      );
    }
  }

  const header = `<!-- ${pattern.name} · Refrain — ${siteUrl}/${pattern.family}/${pattern.slug}/ -->`;
  const parts = [header, demo, `<style>\n${css}\n</style>`];
  if (js) parts.push(`<script>\n${js}\n</script>`);
  const snippet = parts.join("\n\n") + "\n";

  return { demo, css, js, snippet };
}

module.exports = { assemble };
