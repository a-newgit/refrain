/* Line by line — each newly streamed phrase slides in from ~3px left while
   fading, uncovered left-to-right by a clip. Words in one chunk sweep together
   with a small stagger, so it reads as phrases arriving, not letters. Call
   update() with the FULL accumulated response on every chunk; earlier text
   never re-animates. */
function createLines(root) {
  var textEl = root.querySelector(".ptn-lines__visual");
  var sr = root.querySelector(".ptn-lines__sr");
  var shown = "";

  return {
    update: function (full) {
      if (full.indexOf(shown) !== 0) {
        textEl.textContent = "";
        shown = "";
      }
      var tail = full.slice(shown.length);
      if (!tail) return;
      var parts = tail.split(/(\s+)/);
      var frag = document.createDocumentFragment();
      var w = 0;
      for (var i = 0; i < parts.length; i++) {
        if (!parts[i]) continue;
        if (/^\s+$/.test(parts[i])) {
          frag.appendChild(document.createTextNode(parts[i]));
          continue;
        }
        var chunk = document.createElement("span");
        chunk.className = "ptn-lines__chunk";
        chunk.textContent = parts[i];
        chunk.style.animationDelay = "calc(" + Math.min(w * 60, 300) + "ms * var(--ptn-tempo, 1))";
        frag.appendChild(chunk);
        w += 1;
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

var ptnLinesSample =
  "First crack came early on the Huila lot, so we stretched the development to balance it.";

document.querySelectorAll(".ptn-lines").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var writer = createLines(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnLinesSample;
  }, writer);
});
