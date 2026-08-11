/* ptnTicker(root, stepMs, fn) — rAF interval that respects the pattern
   contract: --ptn-tempo scales the interval, an ancestor [data-ptn-paused]
   or [data-ptn-offscreen] freezes it, prefers-reduced-motion stops it.
   Returns { stop() }. Fires fn(now) roughly every stepMs * tempo. */
function ptnTicker(root, stepMs, fn) {
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  var last = 0;
  var raf = 0;

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function held() {
    return reduced.matches ||
      root.closest("[data-ptn-paused]") !== null ||
      root.closest("[data-ptn-offscreen]") !== null;
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (held()) { last = now; return; }
    if (now - last >= stepMs * tempo()) {
      last = now;
      fn(now);
    }
  }

  raf = requestAnimationFrame(loop);
  return {
    stop: function () { cancelAnimationFrame(raf); }
  };
}
