/* Insight Cards — a paged deck of agent findings. The demo auto-advances
   through its three pages on a loop, holding on the last one before wrapping.
   Arrows page manually, the chart scrubs under the pointer, Snapshot and the
   follow-up pill announce through the status line; any interaction defers the
   autoplay for a while. Dispatch ptn:restart to rewind to page one. */
document.querySelectorAll(".ptn-insight-cards").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var pages = [].slice.call(root.querySelectorAll(".ptn-insight-cards__page"));
  var count = root.querySelector(".ptn-insight-cards__count");
  var status = root.querySelector(".ptn-insight-cards__status");
  var at = 0;
  var nextAt = 0;

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function defer() {
    nextAt = performance.now() + 9000 * tempo();
  }

  function retrigger(el) {
    if (!el) return;
    el.style.animationName = "none";
    void el.offsetWidth;
    el.style.animationName = "";
  }

  function show(i) {
    at = (i + pages.length) % pages.length;
    pages.forEach(function (pg, j) { pg.hidden = j !== at; });
    count.textContent = (at + 1) + " / " + pages.length;
    var pg = pages[at];
    retrigger(pg);
    retrigger(pg.querySelector(".ptn-insight-cards__line"));
    retrigger(pg.querySelector(".ptn-insight-cards__area"));
  }

  root.querySelectorAll(".ptn-insight-cards__arrow").forEach(function (btn) {
    btn.addEventListener("click", function () {
      show(at + (parseInt(btn.dataset.ptnDir, 10) || 1));
      status.textContent = "Insight " + (at + 1) + " of " + pages.length;
      defer();
    });
  });

  pages.forEach(function (pg) {
    var chart = pg.querySelector(".ptn-insight-cards__chart");
    var trend = pg.querySelector(".ptn-insight-cards__trend");
    var cursor = pg.querySelector(".ptn-insight-cards__cursor");
    var readout = pg.querySelector(".ptn-insight-cards__readout");
    var series = (pg.dataset.ptnSeries || "").split(",").map(Number);
    var unit = pg.dataset.ptnUnit || "";
    var rest = readout.textContent;

    chart.addEventListener("pointermove", function (e) {
      var r = chart.getBoundingClientRect();
      var f = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
      var idx = Math.round(f * (series.length - 1));
      var x = (260 / (series.length - 1)) * idx;
      cursor.setAttribute("transform", "translate(" + x.toFixed(1) + " 0)");
      readout.textContent = "Wk " + (idx + 1) + " · " + series[idx] + unit;
      trend.setAttribute("data-ptn-scrub", "");
      defer();
    });
    chart.addEventListener("pointerleave", function () {
      trend.removeAttribute("data-ptn-scrub");
      readout.textContent = rest;
    });

    pg.querySelector(".ptn-insight-cards__snap").addEventListener("click", function () {
      trend.setAttribute("data-ptn-flash", "");
      status.textContent = "Snapshot saved to the roast log.";
      defer();
    });
    trend.addEventListener("animationend", function (e) {
      if (e.animationName === "ptn-insight-cards-flash") trend.removeAttribute("data-ptn-flash");
    });

    var follow = pg.querySelector(".ptn-insight-cards__followup");
    follow.addEventListener("click", function () {
      status.textContent = "Queued: " + follow.textContent.trim();
      defer();
    });
  });

  ptnTicker(root, 200, function (now) {
    if (!nextAt) {
      nextAt = now + 3800 * tempo();
      return;
    }
    if (now < nextAt) return;
    show(at + 1);
    nextAt = now + (at === pages.length - 1 ? 6200 : 3800) * tempo();
  });

  root.addEventListener("ptn:restart", function () {
    status.textContent = "";
    nextAt = 0;
    show(0);
    retrigger(root);
  });
});
