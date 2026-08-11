/* Typewriter — reveals only the newly streamed tail of the text, one
   character at a time, behind a blinking caret. Call update() with the FULL
   accumulated response on every chunk; earlier characters never re-animate. */
function createTypewriter(root) {
  var textEl = root.querySelector(".ptn-typewriter__text");
  var sr = root.querySelector(".ptn-typewriter__sr");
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
        ch.className = "ptn-typewriter__ch";
        ch.textContent = tail[i];
        ch.style.animationDelay = "calc(" + Math.min(i * 24, 240) + "ms * var(--ptn-tempo, 1))";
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
