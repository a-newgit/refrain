/* Records Grid — a sortable supplier table that demos itself. On a timer it
   tours the three sort orders (relationship, last delivery, supplier),
   restaggering rows each pass, then settles back to arrival order and holds
   before the next lap. Clicking a header sorts immediately and pauses the
   tour; the footer calc button cycles avg / min / max. Dispatch ptn:restart
   on the root to reset. For real use, delete the ptnTicker tour at the
   bottom and keep the click wiring. */
document.querySelectorAll(".ptn-records-grid").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var body = root.querySelector(".ptn-records-grid__body");
  var initial = Array.prototype.slice.call(body.children);
  var sorters = Array.prototype.slice.call(root.querySelectorAll(".ptn-records-grid__sort"));
  var calc = root.querySelector(".ptn-records-grid__calc");
  var live = root.querySelector(".ptn-records-grid__sr");

  var labels = {
    name: { asc: "supplier, A to Z", desc: "supplier, Z to A" },
    days: { asc: "last delivery, newest first", desc: "last delivery, oldest first" },
    strength: { asc: "relationship, weakest first", desc: "relationship, strongest first" }
  };

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function val(row, key) {
    if (key === "name") return row.dataset.ptnName;
    return parseFloat(key === "days" ? row.dataset.ptnDays : row.dataset.ptnStrength);
  }

  function place(rows) {
    rows.forEach(function (row, i) {
      row.style.setProperty("--ptn-records-grid-i", i);
      body.appendChild(row);
      row.style.animation = "none";
      void row.offsetWidth;
      row.style.animation = "";
    });
  }

  function mark(key, dir) {
    sorters.forEach(function (btn) {
      btn.closest("th").setAttribute("aria-sort",
        btn.dataset.ptnKey === key ? (dir === 1 ? "ascending" : "descending") : "none");
    });
  }

  function sortBy(key, dir) {
    var rows = initial.slice().sort(function (a, b) {
      var x = val(a, key);
      var y = val(b, key);
      return (x < y ? -1 : x > y ? 1 : 0) * dir;
    });
    place(rows);
    mark(key, dir);
    live.textContent = "Sorted by " + labels[key][dir === 1 ? "asc" : "desc"] + ".";
  }

  function resetOrder(announce) {
    place(initial.slice());
    mark(null, 0);
    live.textContent = announce ? "Back to arrival order." : "";
  }

  var modes = ["avg", "min", "max"];
  var modeAt = 0;

  function renderCalc() {
    var v = initial.map(function (row) { return parseFloat(row.dataset.ptnStrength); });
    var out;
    if (modes[modeAt] === "avg") {
      out = Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length);
    } else if (modes[modeAt] === "min") {
      out = Math.min.apply(null, v);
    } else {
      out = Math.max.apply(null, v);
    }
    calc.textContent = modes[modeAt] + " " + out + "%";
  }

  calc.addEventListener("click", function () {
    modeAt = (modeAt + 1) % modes.length;
    renderCalc();
  });

  sorters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.dataset.ptnKey;
      var cur = btn.closest("th").getAttribute("aria-sort");
      var dir;
      if (cur === "ascending") dir = -1;
      else if (cur === "descending") dir = 1;
      else dir = key === "strength" ? -1 : 1;
      sortBy(key, dir);
      holdUntil = performance.now() + 9000 * tempo();
    });
  });

  var tour = [["strength", -1], ["days", 1], ["name", 1], null];
  var at = 0;
  var holdUntil = 0;

  ptnTicker(root, 3400, function (now) {
    if (now < holdUntil) return;
    var step = tour[at];
    at = (at + 1) % tour.length;
    if (step) {
      sortBy(step[0], step[1]);
    } else {
      resetOrder(true);
      holdUntil = now + 2400 * tempo();
    }
  });

  root.addEventListener("ptn:restart", function () {
    at = 0;
    holdUntil = 0;
    modeAt = 0;
    renderCalc();
    resetOrder(false);
  });

  renderCalc();
});
