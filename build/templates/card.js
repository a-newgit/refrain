"use strict";

const { esc } = require("../lib/esc");

/** One grid card: live demo + meta row. `idx` is 1-based within its listing. */
function card(pattern, artifacts, idx) {
  const searchText = [pattern.name, pattern.family, pattern.summary, ...(pattern.tags || [])]
    .join(" ")
    .toLowerCase();
  return `<li class="card" data-search="${esc(searchText)}">
  <a href="/${pattern.family}/${pattern.slug}/" aria-label="${esc(pattern.name)} — ${esc(pattern.summary)}">
    <div class="card-demo" data-ptn-demo data-family="${pattern.family}">
${artifacts.demo}
    </div>
    <div class="card-meta">
      <span class="idx">${String(idx).padStart(2, "0")}</span>
      <span class="name">${esc(pattern.name)}</span>
      <span class="family">${pattern.family}</span>
    </div>
  </a>
</li>`;
}

module.exports = { card };
