/* Typewriter — characters appear one at a time, instantly, with the caret
   trailing the newest visible character. Incoming chunks join a queue; a
   ticker reveals them at a steady per-character rhythm. Call update() with
   the FULL accumulated response on every chunk; revealed characters never
   re-render. */
function createTypewriter(root) {
  var textEl = root.querySelector(".ptn-typewriter__text");
  var sr = root.querySelector(".ptn-typewriter__sr");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  var target = "";
  var revealed = 0;

  ptnTicker(root, 26, function () {
    if (revealed < target.length) {
      revealed++;
      textEl.textContent = target.slice(0, revealed);
    }
  });

  return {
    update: function (full) {
      if (full.indexOf(target) !== 0) {
        target = "";
        revealed = 0;
        textEl.textContent = "";
      }
      target = full;
      sr.textContent = full;
      if (reduced.matches) {
        revealed = full.length;
        textEl.textContent = full;
      }
    },
    restart: function () {
      target = "";
      revealed = 0;
      textEl.textContent = "";
      sr.textContent = "";
    }
  };
}

var ptnTypewriterSample =
  "Monsoon Malabar holds its crema longer when the shot is pulled a shade cooler.";

document.querySelectorAll(".ptn-typewriter").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var writer = createTypewriter(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnTypewriterSample;
  }, writer);
});
