"use strict";

const { card } = require("./card");

const FAMILY_LABELS = {
  ui: "Primitives",
  text: "Text loaders",
  inline: "Inline loaders",
  image: "Image loaders",
};

function chips(counts, activeFamily) {
  const all = [["/", "All", counts.all]].concat(
    Object.keys(FAMILY_LABELS)
      .filter((f) => counts[f])
      .map((f) => [`/${f}/`, FAMILY_LABELS[f], counts[f]])
  );
  return all
    .map(([href, label, count]) => {
      const active = (activeFamily === null && href === "/") || href === `/${activeFamily}/`;
      return `<a class="chip" href="${href}"${active ? ' aria-current="page"' : ""}>${label}<span class="count">${count}</span></a>`;
    })
    .join("\n      ");
}

/** Grid listing page body (home when family === null). */
function gridPage({ patterns, artifacts, counts, family, heroTitle, heroLead }) {
  const cards = patterns
    .map((p, i) => card(p, artifacts.get(p), i + 1))
    .join("\n");

  return `<div class="wrap">
  <section class="hero">
    <span class="micro">${family === null ? "pattern library" : FAMILY_LABELS[family]}</span>
    <h1>${heroTitle}</h1>
    <p>${heroLead}</p>
  </section>
  <div class="toolbar">
    <nav class="chips" aria-label="Families">
      ${chips(counts, family)}
    </nav>
    <div class="search">
      <input type="search" id="pattern-search" placeholder="Search patterns" aria-label="Search patterns">
      <kbd>/</kbd>
    </div>
    <span class="micro" id="search-count" aria-live="polite"></span>
  </div>
  <ul class="grid" data-grid>
${cards}
  </ul>
</div>`;
}

module.exports = { gridPage, FAMILY_LABELS };
