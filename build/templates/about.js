"use strict";

function aboutPage() {
  return `<div class="wrap prose">
  <h1>About Refrain</h1>
  <p>A refrain is the part that returns, the line a song keeps coming back to. AI products have refrains too: the wait before the first token, text arriving mid-thought, a model explaining itself, a decision handed back to you. This library collects those moments as working patterns.</p>

  <h2>Copy, paste, own</h2>
  <p>Every pattern is self-contained HTML, CSS, and JavaScript. There is no package to install, no framework to adopt, no versions to track. Press copy, paste it into your project, and edit it like code you wrote. From that moment, it is.</p>
  <p>The trade-off is deliberate: you won't get updates. If a pattern improves here, your copy stays yours. For a pattern library we think that's the right deal. These are starting points to reshape, not dependencies to maintain.</p>

  <h2>Conventions</h2>
  <ul>
    <li>Speed: every animation reads <code>--ptn-tempo</code>, a duration multiplier. Set it to <code>0.667</code> on any ancestor for 1.5&times; speed. Unset, everything runs at 1&times;.</li>
    <li>Pause: put <code>data-ptn-paused</code> on any ancestor to freeze a pattern in place.</li>
    <li>Restart: dispatch a <code>ptn:restart</code> event on a pattern's root to run it from the top.</li>
    <li>Theme: patterns use <code>light-dark()</code> color tokens, so they follow your page's <code>color-scheme</code>. Both modes work out of the box.</li>
    <li>Motion: every pattern respects <code>prefers-reduced-motion</code> and renders a meaningful static state.</li>
    <li>Screen readers: streaming text exposes a polite live region; decorative loaders stay silent unless you label them.</li>
  </ul>

  <h2>Colophon</h2>
  <p>Built by <a href="https://agnimitrapathak.com">Agnimitra Pathak</a>. The site follows its own rules: static HTML from a dependency-free build script, system fonts, no analytics, no frameworks. The one exception is the thin bar at the very top, which is shared with the rest of agnimitrapathak.com and carries its typeface. Playwright tests check each pattern's animation timing against the contract it declares, in both color schemes.</p>
</div>`;
}

module.exports = { aboutPage };
