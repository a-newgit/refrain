/* Wipe — each streamed chunk sweeps into view behind a clip that opens
   left to right. Chunk-level, not per-character. Call update() with the
   FULL accumulated response on every chunk; settled text never
   re-animates. */
function createWipe(root) {
  var visual = root.querySelector(".ptn-wipe__visual");
  var sr = root.querySelector(".ptn-wipe__sr");
  var shown = "";

  return {
    update: function (full) {
      if (full.indexOf(shown) !== 0) {
        visual.textContent = "";
        shown = "";
      }
      var tail = full.slice(shown.length);
      if (!tail) return;
      var chunk = document.createElement("span");
      chunk.className = "ptn-wipe__chunk";
      chunk.textContent = tail;
      visual.appendChild(chunk);
      shown = full;
      sr.textContent = full;
    },
    restart: function () {
      visual.textContent = "";
      sr.textContent = "";
      shown = "";
    }
  };
}

var ptnWipeSample =
  "First crack came early on the Guji lot, so we eased the drum to hold the sweetness.";

document.querySelectorAll(".ptn-wipe").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var wiper = createWipe(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnWipeSample;
  }, wiper);
});
