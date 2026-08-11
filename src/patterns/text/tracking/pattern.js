/* Tracking — each newly streamed character slides in from a few pixels to
   the right, slightly stretched, and settles into its slot. Call update()
   with the FULL accumulated response on every chunk; characters that have
   already settled never move again. */
function createTracking(root) {
  var textEl = root.querySelector(".ptn-tracking__text");
  var sr = root.querySelector(".ptn-tracking__sr");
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
          word.className = "ptn-tracking__w";
          textEl.appendChild(word);
        }
        var ch = document.createElement("span");
        ch.className = "ptn-tracking__ch";
        ch.textContent = tail[i];
        ch.style.animationDelay = "calc(" + Math.min(i * 20, 200) + "ms * var(--ptn-tempo, 1))";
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

var ptnTrackingSample =
  "Cupping notes for the Huila lot: dark cherry up front, cocoa on the finish.";

document.querySelectorAll(".ptn-tracking").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var settler = createTracking(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnTrackingSample;
  }, settler);
});
