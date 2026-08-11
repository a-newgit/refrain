/* Live Filters — a single-select chip bar filters the task table. The demo
   tours the filters on its own; clicking a chip takes over and stops the
   tour. Dispatch ptn:restart on the root to reset and resume it. */
document.querySelectorAll(".ptn-live-filters").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var chips = Array.prototype.slice.call(root.querySelectorAll(".ptn-live-filters__chip"));
  var rows = Array.prototype.slice.call(root.querySelectorAll(".ptn-live-filters__row"));
  var status = root.querySelector(".ptn-live-filters__status");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  var order = chips.map(function (chip) { return chip.dataset.ptnFilter; });
  var at = 0;
  var touring = true;
  var holdUntil = 0;

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function countFor(filter) {
    if (filter === "all") return rows.length;
    return rows.filter(function (row) {
      return row.dataset.ptnStatus === filter;
    }).length;
  }

  chips.forEach(function (chip) {
    var count = chip.querySelector(".ptn-live-filters__count");
    if (count) count.textContent = countFor(chip.dataset.ptnFilter);
  });

  function apply(filter, animate) {
    var shown = 0;
    rows.forEach(function (row) {
      var match = filter === "all" || row.dataset.ptnStatus === filter;
      row.hidden = !match;
      if (!match) return;
      if (animate && !reduced.matches) {
        row.style.animation = "none";
        void row.offsetWidth;
        row.style.animation = "";
      }
      row.style.animationDelay = "calc(" + shown * 70 + "ms * var(--ptn-tempo, 1))";
      shown += 1;
    });
    chips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", chip.dataset.ptnFilter === filter ? "true" : "false");
    });
    status.textContent = "Showing " + shown + " of " + rows.length + " tasks";
  }

  apply(order[0], false);

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      touring = false;
      at = order.indexOf(chip.dataset.ptnFilter);
      apply(chip.dataset.ptnFilter, true);
    });
  });

  ptnTicker(root, 2600, function (now) {
    if (!touring || now < holdUntil) return;
    at = (at + 1) % order.length;
    apply(order[at], true);
    if (at === 0) holdUntil = now + 5200 * tempo();
  });

  reduced.addEventListener("change", function () {
    if (reduced.matches) {
      at = 0;
      apply("all", false);
    }
  });

  root.addEventListener("ptn:restart", function () {
    touring = true;
    at = 0;
    holdUntil = 0;
    apply("all", !reduced.matches);
  });
});
