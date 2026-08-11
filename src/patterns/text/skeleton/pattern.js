/* Skeleton — shimmer bars stand in for the text that hasn't arrived yet.
   Empty: two placeholder lines. Streaming: each chunk rises in and sharpens
   while a shrinking remainder keeps shimmering below. Settled (no chunk for
   ~900ms of running time): the bars retire. Call update() with the FULL
   accumulated response on every chunk. */
function createSkeleton(root) {
  var textEl = root.querySelector(".ptn-skeleton__text");
  var sr = root.querySelector(".ptn-skeleton__sr");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  var settledNode = null;
  var chunk = null;
  var shown = "";
  var quietBeats = 0;

  function clear() {
    textEl.textContent = "";
    settledNode = null;
    chunk = null;
    shown = "";
    quietBeats = 0;
    root.classList.add("ptn-skeleton--empty");
    root.classList.remove("ptn-skeleton--settled");
  }

  /* Beat counter instead of wall-clock so pause/offscreen freeze the
     settle timer along with everything else. */
  ptnTicker(root, 150, function () {
    if (shown && !root.classList.contains("ptn-skeleton--settled")) {
      quietBeats++;
      if (quietBeats >= 6) root.classList.add("ptn-skeleton--settled");
    }
  });

  return {
    update: function (full) {
      if (full.indexOf(shown) !== 0) clear();
      var tail = full.slice(shown.length);
      if (tail) {
        if (!settledNode) {
          settledNode = document.createTextNode("");
          textEl.appendChild(settledNode);
        }
        if (chunk) {
          settledNode.data += chunk.textContent;
          textEl.removeChild(chunk);
          chunk = null;
        }
        var space = tail.match(/^\s+/);
        if (space) {
          settledNode.data += space[0];
          tail = tail.slice(space[0].length);
        }
        if (tail) {
          chunk = document.createElement("span");
          chunk.className = "ptn-skeleton__chunk";
          chunk.textContent = tail;
          textEl.appendChild(chunk);
        }
        shown = full;
        sr.textContent = full;
        quietBeats = 0;
        root.classList.remove("ptn-skeleton--settled");
      }
      root.classList.toggle("ptn-skeleton--empty", shown === "");
      if (reduced.matches && shown) {
        root.classList.add("ptn-skeleton--settled");
      }
    },
    restart: function () {
      clear();
      sr.textContent = "";
    }
  };
}

var ptnSkeletonSample =
  "The grinder burrs are due for a swap; dial the espresso two clicks finer until then.";

document.querySelectorAll(".ptn-skeleton").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var skeleton = createSkeleton(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnSkeletonSample;
  }, skeleton);
});
