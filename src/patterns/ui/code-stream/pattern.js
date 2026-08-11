/* Code Stream — the agent writes a file into the block line by line. The
   demo loops over a canned Roastline staging function via ptnTicker, holds
   on the finished file, then replays. Replace the LINES array + ticker with
   your real stream: append one rendered line per chunk. */
document.querySelectorAll(".ptn-code-stream").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var code = root.querySelector(".ptn-code-stream__code");
  var caret = root.querySelector(".ptn-code-stream__caret");
  var status = root.querySelector(".ptn-code-stream__status");
  var copyBtn = root.querySelector(".ptn-code-stream__copy");
  var fileName = root.querySelector(".ptn-code-stream__file").textContent;

  function tok(cls, text) {
    return '<span class="ptn-code-stream__tok ptn-code-stream__tok--' + cls + '">' + text + "</span>";
  }
  function kw(t) { return tok("kw", t); }
  function fn(t) { return tok("fn", t); }
  function str(t) { return tok("str", t); }
  function num(t) { return tok("num", t); }

  var LINES = [
    tok("cmt", "// stage the approved lots for roaster 2"),
    kw("export") + " " + kw("async") + " " + kw("function") + " " + fn("stageRoastBatch") + "(runId: " + kw("string") + ") {",
    "  " + kw("const") + " lots = " + kw("await") + " db.lots.where({ status: " + str('"approved"') + " });",
    "  " + kw("const") + " batch = " + fn("buildBatch") + "(runId, lots, {",
    "    blend: " + str('"Copper Kettle"') + ",",
    "    targetKg: " + num("240") + ",",
    "    dropTempC: " + num("205") + ",",
    "  });",
    "  " + kw("await") + " queue." + fn("push") + "(" + str('"roaster-2"') + ", batch);",
    "  " + kw("return") + " { staged: batch.sku, lots: lots.length };",
    "}"
  ];

  var plainText = (function () {
    var tmp = document.createElement("div");
    return LINES.map(function (l) {
      tmp.innerHTML = l;
      return tmp.textContent;
    }).join("\n");
  })();

  var at = 0;
  var holdUntil = 0;
  var copyTimer = 0;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function renderLine(i) {
    var line = document.createElement("div");
    line.className = "ptn-code-stream__line";
    line.innerHTML = LINES[i];
    code.appendChild(line);
    line.appendChild(caret);
  }

  function finish() {
    root.setAttribute("data-ptn-done", "");
    status.textContent = fileName + " written, " + LINES.length + " lines.";
  }

  function reset() {
    code.textContent = "";
    code.appendChild(caret);
    at = 0;
    root.removeAttribute("data-ptn-done");
    status.textContent = "";
  }

  function completeNow() {
    while (at < LINES.length) {
      renderLine(at);
      at += 1;
    }
    finish();
  }

  if (reduced.matches) {
    completeNow();
  }
  reduced.addEventListener("change", function () {
    if (reduced.matches) completeNow();
  });

  ptnTicker(root, 220, function (now) {
    if (now < holdUntil) return;
    if (at >= LINES.length) {
      reset();
      return;
    }
    renderLine(at);
    at += 1;
    if (at === LINES.length) {
      finish();
      holdUntil = now + 2800 * tempo();
    }
  });

  copyBtn.addEventListener("click", function () {
    try {
      if (navigator.clipboard) navigator.clipboard.writeText(plainText);
    } catch (e) { /* clipboard unavailable; state still confirms intent */ }
    copyBtn.setAttribute("data-ptn-copied", "");
    copyBtn.textContent = "Copied";
    status.textContent = fileName + " copied to clipboard.";
    clearTimeout(copyTimer);
    copyTimer = setTimeout(function () {
      copyBtn.removeAttribute("data-ptn-copied");
      copyBtn.textContent = "Copy";
    }, 1500 * tempo());
  });

  root.addEventListener("ptn:restart", function () {
    holdUntil = 0;
    reset();
    if (reduced.matches) completeNow();
  });
});
