"use strict";

const ICONS = {
  pause: `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" class="icon-pause"><rect x="3" y="2.5" width="3.5" height="11" rx="1"/><rect x="9.5" y="2.5" width="3.5" height="11" rx="1"/></svg>`,
  play: `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" class="icon-play"><path d="M4.5 2.8a1 1 0 0 1 1.5-.86l8 5.2a1 1 0 0 1 0 1.72l-8 5.2a1 1 0 0 1-1.5-.86z"/></svg>`,
  restart: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9"/><path d="M13.7 1.8v3h-3" stroke-linecap="round"/></svg>`,
  theme: `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 1.8a6.2 6.2 0 0 0 0 12.4z" fill="currentColor"/></svg>`,
};

function nav(current) {
  const items = [
    ["/", "Patterns"],
    ["/workbench/", "Workbench"],
    ["/about/", "About"],
  ];
  return items
    .map(([href, label]) => {
      const cur = current === href ? ' aria-current="page"' : "";
      return `<a href="${href}"${cur}>${label}</a>`;
    })
    .join("\n      ");
}

function playback() {
  return `<div class="playback" role="group" aria-label="Animation playback">
        <div class="seg" role="group" aria-label="Speed">
          <button type="button" data-speed="0.75" aria-pressed="false">0.75&times;</button>
          <button type="button" data-speed="1" aria-pressed="true">1&times;</button>
          <button type="button" data-speed="1.5" aria-pressed="false">1.5&times;</button>
        </div>
        <button type="button" class="icon-btn" id="playback-pause" aria-pressed="false" aria-label="Pause animations">${ICONS.pause}${ICONS.play}</button>
        <button type="button" class="icon-btn" id="playback-restart" aria-label="Restart animations">${ICONS.restart}</button>
        <button type="button" class="icon-btn" id="theme-toggle" aria-label="Toggle color theme">${ICONS.theme}</button>
      </div>`;
}

/** Full page shell. ctx: { assets: {tokensCss, siteCss, siteJs}, themeBoot, siteUrl }
 *  Per-page: { title, description, path, body, current, extraCss?, extraJs? } */
function page(ctx, { title, description, path, body, current, extraCss, extraJs }) {
  const fullTitle = title ? `${title} · Refrain` : "Refrain — interface patterns for AI products";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${fullTitle}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${ctx.siteUrl}${path}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='3' fill='%231b1b1f'/%3E%3Cpath d='M5 12V4h3.2a2.4 2.4 0 0 1 0 4.8H5m3.6 0L11 12' stroke='%23e8e8ec' stroke-width='1.4' fill='none'/%3E%3C/svg%3E">
<script>${ctx.themeBoot}</script>
<link rel="stylesheet" href="${ctx.assets.tokensCss}">
<link rel="stylesheet" href="${ctx.assets.siteCss}">
${(extraCss || []).map((href) => `<link rel="stylesheet" href="${href}">`).join("\n")}
</head>
<body>
<div data-site-bar></div>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="/"><span class="brand-mark">&#9670;</span>Refrain</a>
    <nav class="site-nav" aria-label="Site">
      ${nav(current)}
    </nav>
    ${playback()}
  </div>
</header>
<main>
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <span>Refrain &mdash; interface patterns for AI products.</span>
    <a href="https://agnimitrapathak.com" rel="author">Agnimitra Pathak</a>
    <a href="/about/">Colophon</a>
    <span class="micro">no frameworks &middot; copy &amp; paste</span>
  </div>
</footer>
<script src="${ctx.assets.siteJs}" defer></script>
${(extraJs || []).map((src) => `<script src="${src}" defer></script>`).join("\n")}
</body>
</html>
`;
}

module.exports = { page };
