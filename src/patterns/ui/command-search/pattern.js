/* Command Search — a palette of agent commands that filters live as the
   query grows. Matching is a substring test over each row's name and hint;
   arrow keys move the highlight, Enter queues the highlighted command, and
   a miss shows an empty state with terms that do match. The demo types two
   queries on a loop; touching the input or a row hands control to you until
   ptn:restart resets the palette and resumes the loop. */
document.querySelectorAll(".ptn-command-search").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var input = root.querySelector(".ptn-command-search__input");
  var empty = root.querySelector(".ptn-command-search__empty");
  var emptyQ = root.querySelector(".ptn-command-search__empty-q");
  var count = root.querySelector(".ptn-command-search__count");
  var sr = root.querySelector(".ptn-command-search__sr");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  var auto = true;

  var entries = [];
  root.querySelectorAll(".ptn-command-search__item").forEach(function (li) {
    var row = li.querySelector(".ptn-command-search__row");
    entries.push({ li: li, row: row, text: row.textContent.replace(/\s+/g, " ").toLowerCase() });
  });
  var total = entries.length;

  function visible() {
    return entries.filter(function (e) { return !e.li.hidden; });
  }

  function activeRow() {
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].row.hasAttribute("data-ptn-active")) return entries[i].row;
    }
    return null;
  }

  function setActive(row) {
    entries.forEach(function (e) {
      if (e.row === row) e.row.setAttribute("data-ptn-active", "");
      else e.row.removeAttribute("data-ptn-active");
    });
  }

  function clearRun() {
    entries.forEach(function (e) { e.row.removeAttribute("data-ptn-run"); });
  }

  function filter(raw) {
    var q = raw.replace(/\s+/g, " ").trim().toLowerCase();
    var n = 0;
    entries.forEach(function (e) {
      var hit = !q || e.text.indexOf(q) !== -1;
      e.li.hidden = !hit;
      if (hit) n += 1;
    });
    if (n === 0) {
      emptyQ.textContent = q;
      empty.hidden = false;
    } else {
      empty.hidden = true;
    }
    var vis = visible();
    var keep = false;
    for (var i = 0; i < vis.length; i++) {
      if (vis[i].row.hasAttribute("data-ptn-active")) keep = true;
    }
    if (!keep) setActive(vis.length ? vis[0].row : null);
    count.textContent = n === 0 ? "No matches" :
      n === total ? total + " commands" :
      n === 1 ? "1 match" : n + " matches";
    if (!auto) sr.textContent = count.textContent;
    else if (n === 0) sr.textContent = "No commands for " + q;
  }

  function move(dir) {
    var vis = visible();
    if (!vis.length) return;
    var at = -1;
    for (var i = 0; i < vis.length; i++) {
      if (vis[i].row.hasAttribute("data-ptn-active")) { at = i; break; }
    }
    var next = at + dir;
    if (next < 0) next = vis.length - 1;
    if (next >= vis.length) next = 0;
    setActive(vis[next].row);
  }

  function run(row) {
    if (!row) return;
    clearRun();
    row.setAttribute("data-ptn-run", "");
    var name = row.querySelector(".ptn-command-search__name").textContent;
    count.textContent = "Queued — " + name;
    sr.textContent = "Queued — " + name;
  }

  input.addEventListener("input", function (e) {
    if (e.isTrusted) auto = false;
    clearRun();
    filter(input.value);
  });

  input.addEventListener("keydown", function (e) {
    if (e.isTrusted) auto = false;
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { e.preventDefault(); run(activeRow()); }
  });

  entries.forEach(function (e) {
    e.row.addEventListener("click", function (ev) {
      if (ev.isTrusted) auto = false;
      setActive(e.row);
      run(e.row);
    });
  });

  /* Demo loop: type, narrow, pick, miss, clear — then settle and repeat.
     In production delete the ops array and the ticker; keep everything above
     and dispatch your real command from run(). */
  var ops = [];
  [
    { hold: 1300 },
    { type: "roast" },
    { hold: 900 },
    { key: "down" },
    { hold: 700 },
    { key: "enter" },
    { hold: 1500 },
    { clear: true },
    { hold: 700 },
    { type: "decaf" },
    { hold: 1900 },
    { clear: true },
    { hold: 2600 }
  ].forEach(function (step) {
    if (step.type) step.type.split("").forEach(function (c) { ops.push({ ch: c }); });
    else ops.push(step);
  });

  var at = 0;
  var holdUntil = 0;

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function reset() {
    at = 0;
    holdUntil = 0;
    clearRun();
    input.value = "";
    filter("");
  }

  ptnTicker(root, 120, function (now) {
    if (!auto || now < holdUntil) return;
    if (at >= ops.length) at = 0;
    var op = ops[at++];
    if (op.hold) holdUntil = now + op.hold * tempo();
    else if (op.ch) { clearRun(); input.value += op.ch; filter(input.value); }
    else if (op.key === "down") move(1);
    else if (op.key === "enter") run(activeRow());
    else if (op.clear) { clearRun(); input.value = ""; filter(""); }
  });

  reduced.addEventListener("change", function () {
    if (reduced.matches && auto) reset();
  });

  root.addEventListener("ptn:restart", function () {
    auto = true;
    reset();
    sr.textContent = "";
  });

  filter("");
});
