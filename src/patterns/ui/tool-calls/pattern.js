/* Tool Calls — the agent's tool activity condensed into inline chips.
   Chips pop in as calls start, tick their elapsed time, then settle with
   a check and final duration; click a chip to expand its trace. The demo
   replays a fixed scenario through ptnTicker — in production, append a
   chip when a call starts and settle it when the result lands. Dispatch
   ptn:restart on the root to replay. */
document.querySelectorAll(".ptn-tool-calls").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var summary = root.querySelector(".ptn-tool-calls__summary");
  var list = root.querySelector(".ptn-tool-calls__list");
  var closing = root.querySelector(".ptn-tool-calls__msg--close");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  var TOOLS = [
    { name: "batch_lookup", ticks: 4, trace: "12 active batches — newest roast Aug 9, two past day ten." },
    { name: "order_feed", ticks: 12, trace: "Friday standing orders: 7 cafés, 84 kg across 5 blends." },
    { name: "freshness_scan", ticks: 7, trace: "Past peak: Kettle Drum 14 at day 12, Marra Dawn 07 at day 11." },
    { name: "sheet_update", ticks: 5, trace: "friday-dispatch.toml — both lines now draw from batch 18." }
  ];

  var stage = "lead";
  var wait = 4;
  var callIdx = -1;
  var elapsed = 0;
  var current = null;

  function tally(calls, msgs) {
    return calls + (calls === 1 ? " tool call" : " tool calls") + " · " +
      msgs + (msgs === 1 ? " message" : " messages");
  }

  function makeChip(tool) {
    var li = document.createElement("li");
    li.className = "ptn-tool-calls__item";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ptn-tool-calls__chip";
    btn.setAttribute("aria-expanded", "false");
    var dot = document.createElement("span");
    dot.className = "ptn-tool-calls__dot";
    dot.setAttribute("aria-hidden", "true");
    var name = document.createElement("span");
    name.className = "ptn-tool-calls__name";
    name.textContent = tool.name;
    var time = document.createElement("span");
    time.className = "ptn-tool-calls__time";
    time.textContent = "0.0s";
    btn.appendChild(dot);
    btn.appendChild(name);
    btn.appendChild(time);
    var trace = document.createElement("p");
    trace.className = "ptn-tool-calls__detail";
    trace.textContent = tool.trace;
    trace.hidden = true;
    li.appendChild(btn);
    li.appendChild(trace);
    list.appendChild(li);
    return { li: li, btn: btn, time: time, trace: trace };
  }

  function settle(chip, tool) {
    chip.li.classList.remove("ptn-tool-calls__item--run");
    chip.li.classList.add("ptn-tool-calls__item--done");
    chip.time.textContent = (tool.ticks / 10).toFixed(1) + "s";
  }

  function reset() {
    list.textContent = "";
    closing.hidden = true;
    summary.textContent = tally(0, 1);
    stage = "lead";
    wait = 4;
    callIdx = -1;
    elapsed = 0;
    current = null;
  }

  /* Reduced motion: the finished run, statically — every call settled,
     every trace expanded, the closing message shown. */
  function completed() {
    list.textContent = "";
    TOOLS.forEach(function (tool) {
      var chip = makeChip(tool);
      settle(chip, tool);
      chip.btn.setAttribute("aria-expanded", "true");
      chip.trace.hidden = false;
    });
    closing.hidden = false;
    summary.textContent = tally(TOOLS.length, 2);
    stage = "hold";
    wait = 9999;
  }

  function tick() {
    if (stage === "lead" || stage === "gap") {
      wait -= 1;
      if (wait > 0) return;
      callIdx += 1;
      if (callIdx >= TOOLS.length) {
        closing.hidden = false;
        summary.textContent = tally(TOOLS.length, 2);
        stage = "hold";
        wait = 26;
        return;
      }
      current = makeChip(TOOLS[callIdx]);
      current.li.classList.add("ptn-tool-calls__item--run");
      elapsed = 0;
      summary.textContent = tally(callIdx + 1, 1);
      stage = "run";
      return;
    }
    if (stage === "run") {
      elapsed += 1;
      current.time.textContent = (elapsed / 10).toFixed(1) + "s";
      if (elapsed >= TOOLS[callIdx].ticks) {
        settle(current, TOOLS[callIdx]);
        stage = "gap";
        wait = 3;
      }
      return;
    }
    if (stage === "hold") {
      wait -= 1;
      if (wait <= 0) reset();
    }
  }

  list.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest(".ptn-tool-calls__chip") : null;
    if (!btn) return;
    var trace = btn.nextElementSibling;
    var open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    if (trace) trace.hidden = open;
  });

  root.addEventListener("ptn:restart", function () {
    if (reduced.matches) completed();
    else reset();
  });

  reduced.addEventListener("change", function () {
    if (reduced.matches) completed();
    else reset();
  });

  if (reduced.matches) completed();
  else reset();
  ptnTicker(root, 100, tick);
});
