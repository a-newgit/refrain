/* Counter — a fixed-width number climbs 0→100, holds briefly at the top,
   then rolls back to zero. All timing runs through ptnTicker, so the shared
   tempo, pause, and reduced-motion contract applies with no CSS keyframes. */
function createCounter(root) {
  var value = root.querySelector(".ptn-counter__value");
  var HOLD_TICKS = 18; // ~810ms at the 45ms step; tempo scales it with the ticks
  var n = 0;
  var hold = 0;

  function show() {
    value.textContent = String(n);
  }

  return {
    tick: function () {
      if (n >= 100) {
        hold += 1;
        if (hold < HOLD_TICKS) return;
        n = 0;
        hold = 0;
      } else {
        n += 1;
      }
      show();
    },
    settle: function () { n = 100; hold = 0; show(); },
    restart: function () { n = 0; hold = 0; show(); }
  };
}

document.querySelectorAll(".ptn-counter").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var counter = createCounter(root);
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  if (reduced.matches) counter.settle();
  reduced.addEventListener("change", function () {
    if (reduced.matches) counter.settle();
  });

  ptnTicker(root, 45, function () { counter.tick(); });
  root.addEventListener("ptn:restart", function () { counter.restart(); });
});
