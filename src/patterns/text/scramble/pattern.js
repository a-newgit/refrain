/* Scramble — decodes only the newly streamed tail of the text: each fresh
   character fades up while a random substitute glyph briefly overlays it
   and dissolves. Call update() with the FULL accumulated response on every
   chunk; characters that have settled never re-animate. */
function createScramble(root) {
  var textEl = root.querySelector(".ptn-scramble__text");
  var sr = root.querySelector(".ptn-scramble__sr");
  var pool = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@+=*[]{}";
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
        if (tail[i] === " ") {
          frag.appendChild(document.createTextNode(" "));
          continue;
        }
        var delay = "calc(" + Math.min(i * 5, 35) + "ms * var(--ptn-tempo, 1))";
        var ch = document.createElement("span");
        ch.className = "ptn-scramble__ch";
        ch.textContent = tail[i];
        ch.style.animationDelay = delay;
        var glyph = document.createElement("span");
        glyph.className = "ptn-scramble__glyph";
        glyph.textContent = pool[Math.floor(Math.random() * pool.length)];
        glyph.style.animationDelay = delay;
        ch.appendChild(glyph);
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

var ptnScrambleSample =
  "Cupping notes decoded: batch 47 shows cocoa, ripe fig, and a long molasses finish.";

document.querySelectorAll(".ptn-scramble").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var scrambler = createScramble(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnScrambleSample;
  }, scrambler);
});
