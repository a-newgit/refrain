"use strict";

const { esc } = require("../lib/esc");

/** The composition page: shipped primitives assembled into one working
 *  AI surface (the Roastline ops workspace). Each panel embeds a pattern's
 *  real demo artifact and links back to its detail page. */
function workbenchPage({ panels }) {
  const panel = (slot, p) => `<section class="wb-panel wb-${slot}">
    <header class="wb-panel-head">
      <span class="micro">${esc(p.name)}</span>
      <a class="micro wb-panel-link" href="/${p.family}/${p.slug}/">pattern &rarr;</a>
    </header>
    <div class="wb-panel-body" data-ptn-demo data-family="${p.family}">
${p.demo}
    </div>
  </section>`;

  return `<div class="wrap">
  <section class="hero">
    <span class="micro">composition</span>
    <h1>Workbench</h1>
    <p>The patterns, running together as one surface: Roastline, a fictional roastery ops workspace where an agent checks supply, reasons in the open, proposes edits, and hands the final call back to a person. Every panel below is a pattern from the library, unmodified.</p>
  </section>
  <div class="wb">
${panels.map(({ slot, pattern }) => panel(slot, pattern)).join("\n")}
  </div>
</div>`;
}

module.exports = { workbenchPage };
