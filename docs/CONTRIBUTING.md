# Authoring a Refrain pattern

Every pattern is a folder: `src/patterns/<family>/<slug>/` with exactly these files:

- `meta.json` — the contract (see schema below)
- `demo.html` — the markup fragment; root element classed `ptn-<slug>`
- `pattern.css` — all styling and CSS animation
- `pattern.js` — only if CSS can't express the behavior (`meta.js: true`)
- `notes.html` — 2–3 short `<p>` of usage guidance (plain HTML, no headings)

The build assembles one canonical snippet (demo + `<style>` + IIFE-wrapped
`<script>`) that is simultaneously the live demo's source and the copy
payload. Snippets must be fully standalone.

## Hard rules

1. **Vanilla only.** No libraries, no imports, no external references of any
   kind (`src=`, `href=`, `url(...)` other than `url(data:...)`/`url(#...)`,
   `fetch`, `XMLHttpRequest` all fail the build).
2. **Class prefix.** Every class starts `ptn-<slug>` (BEM-ish:
   `ptn-<slug>__part`). Keyframes are named `ptn-<slug>-<what>`. No generic
   names that could collide when pasted into someone's page.
3. **Tempo.** Every CSS animation duration is written
   `calc(<base> * var(--ptn-tempo, 1))`. JS timing goes through `ptnTicker`
   (or reads `--ptn-tempo` the same way). Never a bare duration.
4. **Pause + offscreen.** Include exactly this rule shape:
   `:where([data-ptn-paused], [data-ptn-offscreen]) .ptn-<slug> <animated parts> { animation-play-state: paused; }`
   JS loops must bail when `root.closest("[data-ptn-paused], [data-ptn-offscreen]")`
   (ptnTicker does this for you).
5. **Reduced motion.** `@media (prefers-reduced-motion: reduce)` must stop
   all animation and leave a meaningful static state (final text visible,
   placeholder steady, loader legible as a static mark).
6. **Restart.** Root listens for `ptn:restart` if the pattern holds state
   (JS patterns). CSS-only patterns need nothing — the site resets their
   animations directly.
7. **Color.** Loaders (text/inline/image) use `currentColor` (tints via
   `color-mix(in srgb, currentColor N%, transparent)`). UI primitives set
   `color-scheme: light dark` on the root and define private fallback tokens:
   `var(--ptn-fg, light-dark(#1b1b1f, #e8e8ec))` etc. Both themes must work
   standalone.
8. **Accessibility.**
   - text: visuals `aria-hidden="true"`, plus a visually-hidden polite live
     region carrying the real text (`role="status" aria-live="polite"`).
   - inline: `aria-hidden="true"` by default (assumes adjacent visible label).
   - image: root `role="status" aria-label="Generating image"`.
   - ui: semantic HTML, real buttons, `aria-pressed`/`role="status"` where
     state changes.
9. **Performance.** Animate only `transform`, `opacity`, `translate`,
   `rotate`, `scale`, `background-position`, `clip-path`. No layout
   properties, no `filter: blur()` above 6px, no more than ~40 animated
   elements per demo.
10. **Multiple instances.** JS init:
    `document.querySelectorAll(".ptn-<slug>").forEach(...)` guarded by
    `data-ptnReady`. A snippet pasted twice must just work.
11. **No `</script`** anywhere in pattern JS (breaks snippet assembly —
    build rejects it).
12. **Clean room.** Never look at the reference sites or their source. Work
    only from the brief. All demo copy uses the Roastline scenario (a
    specialty coffee roastery ops workspace) — never creameries, ice cream,
    or any text from the reference sites.

## meta.json schema

```json
{
  "slug": "example",
  "name": "Example",
  "family": "text | inline | image | ui",
  "summary": "One sentence, plain and concrete. No hype words.",
  "tags": ["lowercase", "search", "terms"],
  "complexity": "simple | medium | complex",
  "js": false,
  "helpers": ["ticker", "stream-sim"],
  "options": [
    { "css": "--ptn-example-size", "type": "string", "default": "1.15em", "desc": "..." },
    { "attr": "data-ptn-sample", "type": "string", "default": "", "desc": "..." }
  ],
  "animations": [
    { "selector": ".ptn-example__part", "role": "spin", "duration": 1200,
      "easing": "linear", "iterations": "infinite", "refDuration": 1200 }
  ],
  "cadence": { "stepMs": 240, "refCharsPerSec": 21.6 },
  "reference": { "site": "generative-loaders", "key": "inline/orbit" },
  "a11y": { "decorative": true },
  "order": 3
}
```

Rules enforced by the test suite (do not fight them):

- Every `animations` entry must exist in the live demo and match EXACTLY
  (duration ±2ms, easing string, iterations). `easing` is compared against
  computed `animation-timing-function` — write it exactly as the browser
  serializes it (`linear`, `ease-in-out`, `cubic-bezier(0.2, 0.6, 0.2, 1)`,
  `steps(4, jump-none)`).
- Entries whose element only exists mid-demo (streamed chars etc.) must set
  `"dynamic": true`.
- `refDuration` must be a real duration from `tests/reference/manifest.json`
  for this pattern's `reference.key`, and your `duration` must sit within
  ±20% of it — but do NOT copy it exactly; offset it a little (clean-room
  adjustment) unless the value is a generic round number like 1200.
- text loaders: `cadence.stepMs` is your ptnStream tick; `refCharsPerSec`
  must equal the manifest measurement (chars/spanMs×1000, one decimal).
- Declared `options` are exercised generically: `css` options must apply as
  computed custom properties on the root; `data-ptn-sample` must take effect
  after a `ptn:restart`.

## Text-loader factory contract

Text loaders export this shape (see `text/typewriter` for the canonical
example): a `create<Name>(root)` factory returning
`{ update(fullAccumulatedText), restart() }` with suffix diffing — if the new
value extends the shown one, animate only the tail; otherwise reset and
re-animate. Demo wiring uses `ptnStream(root, sampleOrFn, consumer)` below the
factory. Notes must tell readers to delete the demo loop and call
`update()` from their real stream.

## Voice for summaries and notes

Plain, specific, quietly confident. Say what it does and when to use it.
Never "stunning", "seamless", "elevate", "delightful", never "simply" or
"just", no exclamation marks, no "perfect for". Read `src/patterns/*/
*/notes.html` of the pilots for register.
