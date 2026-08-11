/* Thinking Trace — an expandable panel that replays the agent's working
   trace. The tabs switch between four trace styles; lines stream in while
   the agent "thinks", the header settles on a summary, and the panel folds
   to that one line before moving on. The ptnTicker loop at the bottom is
   the demo driver — in production, call addLine() as your agent emits
   trace events and finish() with the real summary. */
document.querySelectorAll(".ptn-thinking-trace").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var label = root.querySelector(".ptn-thinking-trace__label");
  var list = root.querySelector(".ptn-thinking-trace__list");
  var drawer = root.querySelector(".ptn-thinking-trace__drawer");
  var toggle = root.querySelector(".ptn-thinking-trace__toggle");
  var toggleSr = toggle.querySelector(".ptn-thinking-trace__sr");
  var tabs = Array.prototype.slice.call(root.querySelectorAll(".ptn-thinking-trace__tab"));
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  var modes = [
    {
      done: "Thought for 6s · 4 steps",
      lines: [
        { kind: "step", text: "Pull roast logs for batches RB-2141 through RB-2148" },
        { kind: "step", text: "Flag any batch outside the 11:30 development window" },
        { kind: "step", text: "Cross-check degas days against café reorder dates" },
        { kind: "step", text: "Draft the wholesale restock plan" }
      ]
    },
    {
      done: "Thought for 9s",
      lines: [
        { kind: "note", text: "The Kolo Highlands lot cups brightest after a nine-day rest." },
        { kind: "note", text: "Three cafés reorder on a seven-day cycle, so their bags land two days early." },
        { kind: "note", text: "Shifting Tuesday dispatches to Thursday keeps every bag in its window." },
        { kind: "note", text: "Only batch RB-2144 still overlaps — worth a manual check." }
      ]
    },
    {
      done: "Thought for 7s · 1 search",
      lines: [
        { kind: "act", text: "Searching supplier directory" },
        { kind: "quote", text: "“washed Yirgacheffe lots, 86+ cup score, under $4.10/lb”" },
        { kind: "act", text: "Reading 3 matches — Adado washing station looks strongest" },
        { kind: "act", text: "Checking freight windows for a late-September arrival" }
      ]
    },
    {
      done: "Thought for 5s · 3 lines run",
      lines: [
        { kind: "code", text: "freshness = 1 - days_since_roast / degas_peak" },
        { kind: "code", text: "flags = batches.filter(function (b) { return freshness(b) < 0.6; })" },
        { kind: "code", text: "RB-2144 → 0.54" },
        { kind: "note", text: "One batch under threshold — flagged for the restock plan." }
      ]
    }
  ];

  var mode = 0;
  var at = 0;
  var phase = "stream";
  var wait = 0;

  function setExpanded(open) {
    drawer.hidden = !open;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggleSr.textContent = open ? "Collapse trace" : "Expand trace";
  }

  function addLine(entry) {
    var li = document.createElement("li");
    li.className = "ptn-thinking-trace__line";
    li.dataset.ptnKind = entry.kind;
    li.textContent = entry.text;
    list.appendChild(li);
  }

  function finish() {
    label.textContent = modes[mode].done;
    root.removeAttribute("data-ptn-thinking");
  }

  function setMode(i) {
    mode = i;
    at = 0;
    phase = "stream";
    list.textContent = "";
    label.textContent = "Thinking";
    root.setAttribute("data-ptn-thinking", "");
    tabs.forEach(function (btn, j) {
      btn.setAttribute("aria-pressed", j === i ? "true" : "false");
    });
    setExpanded(true);
  }

  function completeNow() {
    setMode(mode);
    modes[mode].lines.forEach(addLine);
    at = modes[mode].lines.length;
    phase = "settle";
    wait = 4;
    finish();
  }

  tabs.forEach(function (btn, i) {
    btn.addEventListener("click", function () {
      mode = i;
      if (reduced.matches) completeNow();
      else setMode(i);
    });
  });

  toggle.addEventListener("click", function () {
    setExpanded(drawer.hidden);
  });

  root.addEventListener("ptn:restart", function () {
    mode = 0;
    if (reduced.matches) completeNow();
    else setMode(0);
  });

  reduced.addEventListener("change", function () {
    if (reduced.matches) completeNow();
  });

  if (reduced.matches) completeNow();
  else setMode(0);

  /* Demo driver: stream a line per tick, hold on the summary, fold the
     panel, then move to the next trace style. Delete this in production. */
  ptnTicker(root, 620, function () {
    if (phase === "stream") {
      addLine(modes[mode].lines[at]);
      at += 1;
      if (at >= modes[mode].lines.length) {
        finish();
        phase = "settle";
        wait = 4;
      }
    } else if (phase === "settle") {
      wait -= 1;
      if (wait <= 0) {
        setExpanded(false);
        phase = "closed";
        wait = 3;
      }
    } else {
      wait -= 1;
      if (wait <= 0) setMode((mode + 1) % modes.length);
    }
  });
});
