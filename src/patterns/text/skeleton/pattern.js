/* Skeleton — the bars live on the text's own line grid and text replaces
   them line by line. One bar covers the remainder of the line being
   written (trailing the newest chunk), one holds the next line's slot;
   empty, they read as the classic two-line skeleton. When no chunk lands
   for ~900ms of running time, the bars retire. Call update() with the FULL
   accumulated response on every chunk. */
function createSkeleton(root) {
  var visual = root.querySelector(".ptn-skeleton__visual");
  var textEl = root.querySelector(".ptn-skeleton__text");
  var marker = root.querySelector(".ptn-skeleton__marker");
  var barLine = root.querySelector(".ptn-skeleton__bar--line");
  var barNext = root.querySelector(".ptn-skeleton__bar--next");
  var sr = root.querySelector(".ptn-skeleton__sr");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  var settledNode = null;
  var chunk = null;
  var shown = "";
  var quietBeats = 0;

  /* Bars snap to the line grid from the marker's position at the text end.
     Positions refresh on every chunk; the demo container is static, so
     resize handling is left to the host. */
  function layoutBars() {
    var fontPx = parseFloat(getComputedStyle(root).fontSize);
    var linePx = 1.6 * fontPx;
    var lineIndex = Math.round(marker.offsetTop / linePx);
    var x = marker.offsetLeft;
    var left = x > 0 ? x + 0.35 * fontPx : 0;

    if (visual.clientWidth - left >= 1.5 * fontPx) {
      barLine.hidden = false;
      barLine.style.top = lineIndex * linePx + 0.45 * fontPx + "px";
      barLine.style.left = left + "px";
      barLine.style.right = "0";
    } else {
      barLine.hidden = true;
    }
    barNext.hidden = false;
    barNext.style.top = (lineIndex + 1) * linePx + 0.45 * fontPx + "px";
    barNext.style.left = "0";
    barNext.style.width = "72%";
  }

  function setState() {
    var settled = root.classList.contains("ptn-skeleton--settled");
    root.classList.toggle("ptn-skeleton--empty", shown === "");
    root.classList.toggle("ptn-skeleton--streaming", shown !== "" && !settled);
    if (!settled) layoutBars();
  }

  function clear() {
    textEl.textContent = "";
    settledNode = null;
    chunk = null;
    shown = "";
    quietBeats = 0;
    root.classList.remove("ptn-skeleton--settled");
    setState();
  }

  /* Beat counter instead of wall-clock so pause/offscreen freeze the
     settle timer along with everything else. */
  ptnTicker(root, 150, function () {
    if (shown && !root.classList.contains("ptn-skeleton--settled")) {
      quietBeats++;
      if (quietBeats >= 6) {
        root.classList.add("ptn-skeleton--settled");
        setState();
      }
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
      if (reduced.matches && shown) {
        root.classList.add("ptn-skeleton--settled");
      }
      setState();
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
