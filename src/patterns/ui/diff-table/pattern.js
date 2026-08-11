/* Diff Table — an agent's staged edits sweep row by row through the table as
   del/ins diffs, then hold for review. Apply all keeps the new values, Revert
   restores the originals. The demo replays on a loop; dispatch ptn:restart on
   the root to reset it. */
document.querySelectorAll(".ptn-diff-table").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var rows = [].slice.call(root.querySelectorAll("tbody tr"));
  var status = root.querySelector(".ptn-diff-table__status");
  var applyBtn = root.querySelector(".ptn-diff-table__btn--apply");
  var revertBtn = root.querySelector(".ptn-diff-table__btn--revert");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  var EDITS = [
    [{ col: 1, to: "Medium-light" }],
    [{ col: 2, to: "los-robles-honey" }],
    [{ col: 1, to: "Dark" }, { col: 2, to: "las-brisas-ea" }],
    [{ col: 2, to: "mlima-kanzu-ab" }]
  ];
  var editCount = EDITS.reduce(function (n, r) { return n + r.length; }, 0);
  var originals = rows.map(function (tr) {
    return [].slice.call(tr.children).map(function (c) { return c.textContent; });
  });

  var phase = "sweep"; // sweep | review | applied | reverted
  var step = 0;

  function diffCell(tr, col, to) {
    var cell = tr.children[col];
    var oldText = cell.textContent;
    cell.textContent = "";
    var del = document.createElement("del");
    del.className = "ptn-diff-table__old";
    del.textContent = oldText;
    var ins = document.createElement("ins");
    ins.className = "ptn-diff-table__new";
    ins.textContent = to;
    cell.appendChild(del);
    cell.appendChild(document.createTextNode(" "));
    cell.appendChild(ins);
  }

  function applyRow(i) {
    if (rows[i].hasAttribute("data-ptn-edited")) return;
    EDITS[i].forEach(function (e) { diffCell(rows[i], e.col, e.to); });
    rows[i].setAttribute("data-ptn-edited", "");
  }

  function restoreRow(i) {
    [].slice.call(rows[i].children).forEach(function (c, j) {
      c.textContent = originals[i][j];
    });
    rows[i].removeAttribute("data-ptn-edited");
    rows[i].removeAttribute("data-ptn-editing");
  }

  function toReview() {
    phase = "review";
    step = 0;
    root.setAttribute("data-ptn-state", "review");
    status.textContent = editCount + " edits staged — apply or revert.";
  }

  function settle() {
    rows.forEach(function (tr, i) {
      tr.removeAttribute("data-ptn-editing");
      applyRow(i);
    });
    toReview();
  }

  function reset() {
    rows.forEach(function (_, i) { restoreRow(i); });
    root.removeAttribute("data-ptn-state");
    status.textContent = "";
    phase = "sweep";
    step = 0;
    if (reduced.matches) settle();
  }

  applyBtn.addEventListener("click", function () {
    if (phase === "applied") return;
    rows.forEach(function (tr, i) {
      tr.removeAttribute("data-ptn-editing");
      applyRow(i);
    });
    phase = "applied";
    step = 0;
    root.setAttribute("data-ptn-state", "applied");
    status.textContent = "Edits applied to the blend sheet.";
  });

  revertBtn.addEventListener("click", function () {
    if (phase === "reverted") return;
    rows.forEach(function (_, i) { restoreRow(i); });
    phase = "reverted";
    step = 0;
    root.setAttribute("data-ptn-state", "reverted");
    status.textContent = "Edits reverted — sheet unchanged.";
  });

  root.addEventListener("ptn:restart", reset);

  if (reduced.matches) settle();

  ptnTicker(root, 450, function () {
    if (phase === "sweep") {
      var r = step >> 1;
      if (step % 2 === 0) {
        if (r > 0) rows[r - 1].removeAttribute("data-ptn-editing");
        rows[r].setAttribute("data-ptn-editing", "");
        if (step === 0) {
          status.textContent = "Sweeping proposed edits through " + rows.length + " rows…";
        }
      } else {
        applyRow(r);
        if (r === rows.length - 1) {
          rows[r].removeAttribute("data-ptn-editing");
          toReview();
          return;
        }
      }
      step++;
    } else {
      step++;
      if (step >= 6) reset();
    }
  });
});
