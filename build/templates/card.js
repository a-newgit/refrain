"use strict";

/** One grid card: live demo + meta row. `idx` is 1-based within its listing. */
function card(pattern, artifacts, idx) {
  const searchText = [pattern.name, pattern.family, pattern.summary, ...(pattern.tags || [])]
    .join(" ")
    .toLowerCase()
    .replace(/"/g, "");
  return `<li class="card" data-search="${searchText}">
  <a href="/${pattern.family}/${pattern.slug}/" aria-label="${pattern.name} — ${pattern.summary}">
    <div class="card-demo" data-ptn-demo data-family="${pattern.family}">
${artifacts.demo}
    </div>
    <div class="card-meta">
      <span class="idx">${String(idx).padStart(2, "0")}</span>
      <span class="name">${pattern.name}</span>
      <span class="family">${pattern.family}</span>
    </div>
  </a>
</li>`;
}

module.exports = { card };
