"use strict";

const { FAMILY_LABELS } = require("./grid");
const { esc } = require("../lib/esc");

function optionControl(opt) {
  const key = opt.css || opt.attr;
  const kind = opt.css ? "css" : "attr";
  const id = "opt-" + key.replace(/[^a-z0-9]+/gi, "-");
  const common = `id="${id}" data-opt="${esc(key)}" data-opt-kind="${kind}" data-opt-default="${esc(opt.default ?? "")}"`;
  let control;
  if (opt.type === "enum" && Array.isArray(opt.values)) {
    control = `<select ${common}>` +
      opt.values.map((v) => `<option value="${v}"${v === opt.default ? " selected" : ""}>${v}</option>`).join("") +
      `</select>`;
  } else if (opt.type === "number") {
    control = `<input type="number" ${common} value="${opt.default ?? ""}" step="${opt.step ?? "any"}">`;
  } else if (opt.type === "boolean") {
    control = `<input type="checkbox" ${common}${opt.default === true ? " checked" : ""}>`;
  } else {
    control = `<input type="text" ${common} value="${opt.default ?? ""}" placeholder="${opt.default ?? ""}">`;
  }
  return `<div class="opt"><label for="${id}">${key}</label>${control}</div>`;
}

function optionsTable(options) {
  if (!options.length) return "";
  const rows = options
    .map((opt) => {
      const key = opt.css || opt.attr;
      const kind = opt.css ? "CSS property" : "attribute";
      return `<tr><td>${esc(key)}</td><td>${kind}</td><td>${esc(opt.type)}</td><td>${esc(opt.default ?? "—")}</td><td>${esc(opt.desc)}</td></tr>`;
    })
    .join("\n");
  return `<section class="section">
    <h2>Options</h2>
    <table class="props">
      <thead><tr><th>Name</th><th>Kind</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </section>`;
}

/** Detail page body for one pattern. */
function patternPage({ pattern, artifacts, highlighted, notes, prev, next }) {
  const familyLabel = FAMILY_LABELS[pattern.family];
  const options = pattern.options || [];
  const snippetUrl = `/${pattern.family}/${pattern.slug}/snippet.html`;

  const controls = options.length
    ? `<div class="options" role="group" aria-label="Pattern options">
${options.map(optionControl).join("\n")}
    </div>`
    : "";

  const pagenav = `<nav class="pagenav" aria-label="Adjacent patterns">
    ${prev ? `<a href="/${prev.family}/${prev.slug}/"><span class="dir">&larr; Previous</span>${esc(prev.name)}</a>` : "<span></span>"}
    ${next ? `<a href="/${next.family}/${next.slug}/" style="text-align:right"><span class="dir">Next &rarr;</span>${esc(next.name)}</a>` : "<span></span>"}
  </nav>`;

  return `<div class="wrap">
  <nav class="crumbs micro" aria-label="Breadcrumb">
    <a href="/">Patterns</a><span class="sep">/</span><a href="/${pattern.family}/">${familyLabel}</a><span class="sep">/</span><span aria-current="page">${esc(pattern.name)}</span>
  </nav>
  <header class="detail-head">
    <h1>${esc(pattern.name)}</h1>
    <p>${esc(pattern.summary)}</p>
  </header>
  <div class="stage" data-family="${pattern.family}"${pattern.stageHeight ? ` style="--stage-h: ${esc(pattern.stageHeight)}"` : ""}>
    <div data-ptn-demo data-family="${pattern.family}">
${artifacts.demo}
    </div>
  </div>
  ${controls}
  <section class="section notes">
    <h2>Usage</h2>
${notes}
  </section>
  ${optionsTable(options)}
  <section class="section">
    <h2>Code</h2>
    <div class="codeblock">
      <div class="codeblock-bar">
        <span class="micro">html &middot; css${artifacts.js ? " &middot; js" : ""} &mdash; self-contained</span>
        <button type="button" class="copy-btn" data-copy-url="${snippetUrl}"><span>copy</span></button>
      </div>
      <pre tabindex="0"><code>${highlighted}</code></pre>
    </div>
  </section>
  ${pagenav}
</div>`;
}

module.exports = { patternPage };
