/* Task List — the agent works a checklist in place: queued badges become
   spinners, metrics tick upward, checks land, drafts surface under their
   task. The demo replays a fixed run on a ticker with a settle-hold; wire
   set()/reveal() to your real task events instead. Dispatch ptn:restart on
   the root to replay. */
document.querySelectorAll(".ptn-task-list").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var rows = root.querySelectorAll(".ptn-task-list__row");
  var subsList = root.querySelector(".ptn-task-list__subs");
  var subs = root.querySelectorAll(".ptn-task-list__sub");
  var sr = root.querySelector(".ptn-task-list__sr");
  var views = root.querySelectorAll(".ptn-task-list__view");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  var at = 0;
  var holdUntil = 0;

  views.forEach(function (btn) {
    btn.addEventListener("click", function () {
      root.setAttribute("data-view", btn.dataset.ptnView);
      views.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
    });
  });

  function set(i, state, metric) {
    rows[i].setAttribute("data-state", state);
    rows[i].querySelector(".ptn-task-list__metric").textContent = metric;
  }

  function reveal(i) {
    subsList.hidden = false;
    subs[i].hidden = false;
  }

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  /* Each frame updates rows in place: [rowIndex, state, metric]. */
  var script = [
    { rows: [[0, "running", "9/14 lots"]] },
    { rows: [[0, "running", "14/14 lots"]] },
    { rows: [[0, "done", "14/14 matched"], [1, "running", "scoring 34%"]],
      say: "Green-lot intake verified — 14 of 14 lots matched." },
    { rows: [[1, "running", "scoring 68%"]] },
    { rows: [[1, "running", "scoring 91%"]] },
    { rows: [[1, "done", "2 flagged"], [2, "running", "3/7 SKUs"]],
      say: "Freshness risk scored — 2 batches flagged." },
    { rows: [[2, "running", "6/7 SKUs"]] },
    { rows: [[2, "done", "7 SKUs"], [3, "running", "draft 1/2"]],
      say: "Reorder queue rebuilt — 7 SKUs.", sub: 0 },
    { rows: [[3, "running", "draft 2/2"]], sub: 1 },
    { rows: [[3, "done", "2 drafts"]],
      say: "Run settled — two supplier follow-ups drafted." }
  ];

  function reset(replay) {
    set(0, "running", "4/14 lots");
    set(1, "queued", "queued");
    set(2, "queued", "queued");
    set(3, "queued", "queued");
    subsList.hidden = true;
    subs.forEach(function (li) { li.hidden = true; });
    sr.textContent = "";
    at = 0;
    holdUntil = 0;
    if (replay) {
      rows.forEach(function (li) {
        li.style.animation = "none";
        void li.offsetWidth;
        li.style.animation = "";
      });
    }
  }

  function settle() {
    set(0, "done", "14/14 matched");
    set(1, "done", "2 flagged");
    set(2, "done", "7 SKUs");
    set(3, "done", "2 drafts");
    reveal(0);
    reveal(1);
    sr.textContent = "Run settled — two supplier follow-ups drafted.";
    at = script.length;
    holdUntil = 0;
  }

  if (reduced.matches) settle();
  reduced.addEventListener("change", function () {
    if (reduced.matches) settle();
  });

  ptnTicker(root, 640, function (now) {
    if (now < holdUntil) return;
    if (at >= script.length) {
      reset(true);
      return;
    }
    var frame = script[at];
    at += 1;
    frame.rows.forEach(function (op) { set(op[0], op[1], op[2]); });
    if (frame.sub !== undefined) reveal(frame.sub);
    if (frame.say) sr.textContent = frame.say;
    if (at === script.length) holdUntil = now + 2800 * tempo();
  });

  root.addEventListener("ptn:restart", function () {
    if (reduced.matches) settle();
    else reset(true);
  });
});
