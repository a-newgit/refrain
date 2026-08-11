/* Cascade — each newly streamed character starts invisible a small step
   below the line, then rises and fades into the baseline with a few
   milliseconds of per-character stagger. Call update() with the FULL
   accumulated response on every chunk; settled characters never
   re-animate. */
function createCascade(root) {
  var textEl = root.querySelector(".ptn-cascade__text");
  var sr = root.querySelector(".ptn-cascade__sr");
  var shown = "";
  var word = null;

  return {
    update: function (full) {
      if (full.indexOf(shown) !== 0) {
        textEl.textContent = "";
        shown = "";
        word = null;
      }
      var tail = full.slice(shown.length);
      if (!tail) return;
      for (var i = 0; i < tail.length; i++) {
        if (tail[i] === " ") {
          textEl.appendChild(document.createTextNode(" "));
          word = null;
          continue;
        }
        if (!word) {
          word = document.createElement("span");
          word.className = "ptn-cascade__word";
          textEl.appendChild(word);
        }
        var ch = document.createElement("span");
        ch.className = "ptn-cascade__ch";
        ch.textContent = tail[i];
        ch.style.animationDelay = "calc(" + Math.min(i * 5, 240) + "ms * var(--ptn-tempo, 1))";
        word.appendChild(ch);
      }
      shown = full;
      sr.textContent = full;
    },
    restart: function () {
      textEl.textContent = "";
      sr.textContent = "";
      shown = "";
      word = null;
    }
  };
}

var ptnCascadeSample =
  "Cupping the Huila batch at noon: dark honey, ripe plum, and a long quiet finish.";

document.querySelectorAll(".ptn-cascade").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var faller = createCascade(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnCascadeSample;
  }, faller);
});
