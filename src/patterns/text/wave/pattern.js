/* Wave — each newly streamed character rises a few pixels, scales up, and
   fades in; a small per-character delay lets the motion roll through the new
   text like a wave. Call update() with the FULL accumulated response on every
   chunk; settled characters never re-animate. */
function createWave(root) {
  var textEl = root.querySelector(".ptn-wave__text");
  var sr = root.querySelector(".ptn-wave__sr");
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
          word.className = "ptn-wave__w";
          textEl.appendChild(word);
        }
        var ch = document.createElement("span");
        ch.className = "ptn-wave__ch";
        ch.textContent = tail[i];
        ch.style.animationDelay = "calc(" + Math.min(i * 26, 260) + "ms * var(--ptn-tempo, 1))";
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

var ptnWaveSample =
  "Steam off the Guji lot carries stone fruit two minutes into first crack.";

document.querySelectorAll(".ptn-wave").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var wave = createWave(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnWaveSample;
  }, wave);
});
