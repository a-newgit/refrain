/* Skeleton — gray placeholder bars shimmer while the response is still
   empty; once text arrives, each streamed chunk rises into place and
   sharpens from a slight blur. Only the newest chunk animates — settled
   text is folded back into a plain text node. Call update() with the FULL
   accumulated response on every chunk. */
function createSkeleton(root) {
  var textEl = root.querySelector(".ptn-skeleton__text");
  var sr = root.querySelector(".ptn-skeleton__sr");
  var settled = null;
  var chunk = null;
  var shown = "";

  function clear() {
    textEl.textContent = "";
    settled = null;
    chunk = null;
    shown = "";
  }

  return {
    update: function (full) {
      if (full.indexOf(shown) !== 0) clear();
      var tail = full.slice(shown.length);
      if (tail) {
        if (!settled) {
          settled = document.createTextNode("");
          textEl.appendChild(settled);
        }
        if (chunk) {
          settled.data += chunk.textContent;
          textEl.removeChild(chunk);
          chunk = null;
        }
        var space = tail.match(/^\s+/);
        if (space) {
          settled.data += space[0];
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
      }
      root.classList.toggle("ptn-skeleton--empty", shown === "");
    },
    restart: function () {
      clear();
      sr.textContent = "";
      root.classList.add("ptn-skeleton--empty");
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
