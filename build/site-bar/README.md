# Site bar kit

The slim bar shown above every experiment on agnimitrapathak.com: the name on
the left, the main site's menu on the right. The menu is written once, in the
main site (`src/_data/nav.json` in `a-newgit/website`), which publishes it at
`https://agnimitrapathak.com/site-bar.json`. Experiments read it when they build.

## Add it to a site

1. Copy this folder into the site's repo, for example as `build/site-bar/`.
2. Put an empty slot as the first thing inside `<body>` on every page:
   `<div data-site-bar></div>`
3. Run it after the site's own build:
   `node build/site-bar/site-bar.cjs <built-folder>`
4. Allow `font-src 'self'` in the site's content security policy.

To line the bar up with the site's own content, set `--site-bar-inset` (side
padding) and `--site-bar-maxw` (content width) on `[data-site-bar]` in the
site's own stylesheet.

The bar is 44px tall and takes its text colour from the page, so it works on
light and dark pages. Do not edit `site-bar.css` per site; change it here and
copy it out, so every experiment stays identical.
