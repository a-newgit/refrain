/* Converge — each newly streamed character unblurs into place while three
   small motes converge on the glyph and shrink away. Call update() with the
   FULL accumulated response on every chunk; settled characters never
   re-animate. */
function createConverge(root) {
  var textEl = root.querySelector(".ptn-converge__visual");
  var sr = root.querySelector(".ptn-converge__sr");
  var shown = "";
  var word = null;

  function delayOf(ms) {
    return "calc(" + ms + "ms * var(--ptn-tempo, 1))";
  }

  return {
    update: function (full) {
      if (full.indexOf(shown) !== 0) {
        textEl.textContent = "";
        shown = "";
        word = null;
      }
      var tail = full.slice(shown.length);
      if (!tail) return;
      var glyphs = 0;
      for (var i = 0; i < tail.length; i++) {
        var c = tail[i];
        if (/\s/.test(c)) {
          textEl.appendChild(document.createTextNode(c));
          word = null;
          continue;
        }
        if (!word) {
          word = document.createElement("span");
          word.className = "ptn-converge__word";
          textEl.appendChild(word);
        }
        var base = Math.min(glyphs * 20, 200);
        glyphs += 1;
        var ch = document.createElement("span");
        ch.className = "ptn-converge__ch";
        ch.textContent = c;
        ch.style.animationDelay = delayOf(base);
        for (var k = 0; k < 3; k++) {
          var dot = document.createElement("i");
          dot.className = "ptn-converge__dot";
          dot.style.animationDelay = delayOf(base + k * 12);
          ch.appendChild(dot);
        }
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

var ptnConvergeSample =
  "Cooling tray sensors flag the Kenyan lot two degrees shy of its target curve.";

document.querySelectorAll(".ptn-converge").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var loader = createConverge(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnConvergeSample;
  }, loader);
});
