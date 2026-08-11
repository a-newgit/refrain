/* Terminal — streamed output behind a prompt chevron. Each new chunk fades
   in as a whole (no per-character stagger) and a block cursor blinks at the
   end while text is still arriving; once nothing new lands for a few ticks
   the cursor is hidden. Call update() with the FULL accumulated response on
   every chunk; earlier text never re-animates. */
function createTerminal(root) {
  var textEl = root.querySelector(".ptn-terminal__text");
  var sr = root.querySelector(".ptn-terminal__sr");
  var shown = "";
  var idleTicks = 0;

  ptnTicker(root, 240, function () {
    if (!shown) return;
    idleTicks += 1;
    if (idleTicks >= 3) root.dataset.ptnSettled = "1";
  });

  return {
    update: function (full) {
      idleTicks = 0;
      delete root.dataset.ptnSettled;
      if (full.indexOf(shown) !== 0) {
        textEl.textContent = "";
        shown = "";
      }
      var tail = full.slice(shown.length);
      if (!tail) return;
      var chunk = document.createElement("span");
      chunk.className = "ptn-terminal__chunk";
      chunk.textContent = tail;
      textEl.appendChild(chunk);
      shown = full;
      sr.textContent = full;
    },
    restart: function () {
      textEl.textContent = "";
      sr.textContent = "";
      shown = "";
      idleTicks = 0;
      delete root.dataset.ptnSettled;
    }
  };
}

var ptnTerminalSample =
  "Profiling batch 47: first crack at 198C, drum drop scheduled in 90 seconds.";

document.querySelectorAll(".ptn-terminal").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var term = createTerminal(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnTerminalSample;
  }, term);
});
