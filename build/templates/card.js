"use strict";

const { esc } = require("../lib/esc");

/** One grid card: an inert live preview + a link row. The demo sits outside
 *  the link (and inert) so interactive patterns never nest controls inside
 *  an anchor; the detail page is where patterns are handled directly. */
function card(pattern, artifacts, idx) {
  const searchText = [pattern.name, pattern.family, pattern.summary, ...(pattern.tags || [])]
    .join(" ")
    .toLowerCase();
  return `<li class="card" data-search="${esc(searchText)}">
  <div class="card-demo" data-ptn-demo data-family="${pattern.family}" inert aria-hidden="true">
${artifacts.demo}
  </div>
  <a class="card-link" href="/${pattern.family}/${pattern.slug}/" aria-label="${esc(pattern.name)} — ${esc(pattern.summary)}">
    <span class="idx">${String(idx).padStart(2, "0")}</span>
    <span class="name">${esc(pattern.name)}</span>
    <span class="family">${pattern.family}</span>
  </a>
</li>`;
}

module.exports = { card };
