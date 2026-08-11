/* Flip — each newly streamed character flips up into place in 3D, like a
   split-flap board settling. Call update() with the FULL accumulated
   response on every chunk; earlier characters never re-animate. */
function createFlip(root) {
  var textEl = root.querySelector(".ptn-flip__text");
  var sr = root.querySelector(".ptn-flip__sr");
  var shown = "";

  return {
    update: function (full) {
      if (full.indexOf(shown) !== 0) {
        textEl.textContent = "";
        shown = "";
      }
      var tail = full.slice(shown.length);
      if (!tail) return;
      var frag = document.createDocumentFragment();
      for (var i = 0; i < tail.length; i++) {
        var ch = document.createElement("span");
        ch.className = "ptn-flip__ch";
        ch.textContent = tail[i];
        ch.style.animationDelay = "calc(" + Math.min(i * 26, 260) + "ms * var(--ptn-tempo, 1))";
        frag.appendChild(ch);
      }
      textEl.appendChild(frag);
      shown = full;
      sr.textContent = full;
    },
    restart: function () {
      textEl.textContent = "";
      sr.textContent = "";
      shown = "";
    }
  };
}

var ptnFlipSample =
  "Second crack came early on the Huila lot, so we dropped the batch two degrees sooner.";

document.querySelectorAll(".ptn-flip").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var board = createFlip(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnFlipSample;
  }, board);
});
