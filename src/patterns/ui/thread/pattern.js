/* Thread — a tabbed conversation panel. Each tab replays its thread: the
   user's question posts, reasoning phases run with source chips and settle
   into "for Ns" summaries, then the answer streams in word by word. Replace
   the scripts below with your agent's real events; dispatch ptn:restart on
   the root to replay the active tab. */
var ptnThreadScripts = [
  {
    user: "How does Harvest Moon compare to Cinder Peak on weekend café volume?",
    phases: [
      { title: "Gathering batch data", chips: ["roast logs", "café orders", "freshness scores"], label: "for 4s", ticks: 12 },
      { title: "Comparing pull-through", chips: ["weekday vs weekend", "days off roast"], label: "for 2s", ticks: 7 }
    ],
    answer: "Pulled three months of café orders. Harvest Moon moves 12% faster on weekends, with Saturday peaks near double its weekday rate. Cinder Peak holds steadier all week but drops off past day 14 from roast — schedule its batches closer to delivery."
  },
  {
    user: "Which supplier lots landed under our freshness target last month?",
    phases: [
      { title: "Checking arrival logs", chips: ["transit dates", "moisture readings", "cupping notes"], label: "for 3s", ticks: 10 }
    ],
    answer: "Two lots missed the 21-day transit target: Finca La Loma at 24 days and Gitwe Hill at 26. Both still cupped at 86 or better, so quality held — the flag is logistics, not sourcing."
  }
];

document.querySelectorAll(".ptn-thread").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var tabs = root.querySelectorAll(".ptn-thread__tab");
  var tablist = root.querySelector(".ptn-thread__tabs");
  var msgs = root.querySelector(".ptn-thread__msgs");
  var scroll = root.querySelector(".ptn-thread__scroll");
  var sr = root.querySelector(".ptn-thread__sr");
  var input = root.querySelector(".ptn-thread__input");
  var send = root.querySelector(".ptn-thread__send");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  var active = 0;
  var queue = [];
  var at = 0;
  var wait = 0;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function pin() {
    scroll.scrollTop = scroll.scrollHeight;
  }

  function addMsg(kind) {
    var li = el("li", "ptn-thread__msg ptn-thread__msg--" + kind);
    msgs.appendChild(li);
    pin();
    return li;
  }

  function addUser(text) {
    addMsg("user").appendChild(el("p", "ptn-thread__bubble", text));
    pin();
  }

  function addTrace(phase, done) {
    var li = addMsg("trace");
    var head = el("button", "ptn-thread__trace-head");
    head.type = "button";
    head.setAttribute("aria-expanded", "true");
    head.appendChild(el("span", "ptn-thread__caret"));
    head.appendChild(el("span", "ptn-thread__trace-title", phase.title));
    var time = el("span", "ptn-thread__trace-time");
    if (done) {
      time.textContent = phase.label;
    } else {
      time.setAttribute("aria-hidden", "true");
      for (var i = 0; i < 3; i++) time.appendChild(el("span", "ptn-thread__dot"));
    }
    head.appendChild(time);
    var body = el("div", "ptn-thread__trace-body");
    phase.chips.forEach(function (c) {
      body.appendChild(el("span", "ptn-thread__chip", c));
    });
    head.addEventListener("click", function () {
      var open = head.getAttribute("aria-expanded") === "true";
      head.setAttribute("aria-expanded", open ? "false" : "true");
    });
    li.appendChild(head);
    li.appendChild(body);
    pin();
    return { head: head, time: time };
  }

  function settleTrace(trace, label) {
    trace.time.removeAttribute("aria-hidden");
    trace.time.textContent = label;
    trace.head.setAttribute("aria-expanded", "false");
  }

  function addAnswer() {
    var p = el("p", "ptn-thread__bubble");
    addMsg("bot").appendChild(p);
    pin();
    return p;
  }

  function buildQueue(script) {
    var traces = [];
    var answerEl = null;
    queue = [];
    queue.push({ d: 2, fn: function () { addUser(script.user); } });
    script.phases.forEach(function (phase, i) {
      queue.push({ d: phase.ticks, fn: function () { traces[i] = addTrace(phase, false); } });
      queue.push({ d: 3, fn: function () { settleTrace(traces[i], phase.label); } });
    });
    queue.push({ d: 1, fn: function () { answerEl = addAnswer(); } });
    var words = script.answer.split(" ");
    for (var w = 0; w < words.length; w += 2) {
      (function (chunk, first) {
        queue.push({ d: 0, fn: function () {
          answerEl.textContent += (first ? "" : " ") + chunk;
          pin();
        } });
      })(words.slice(w, w + 2).join(" "), w === 0);
    }
    queue.push({ d: 14, fn: function () { sr.textContent = script.answer; } });
  }

  function start(i) {
    msgs.textContent = "";
    sr.textContent = "";
    buildQueue(ptnThreadScripts[i]);
    at = 0;
    wait = 1;
  }

  function renderComplete(i) {
    var script = ptnThreadScripts[i];
    msgs.textContent = "";
    queue = [];
    at = 0;
    wait = 0;
    addUser(script.user);
    script.phases.forEach(function (phase) { addTrace(phase, true); });
    addAnswer().textContent = script.answer;
    sr.textContent = script.answer;
  }

  function selectTab(i) {
    active = i;
    tabs.forEach(function (t, j) {
      t.setAttribute("aria-selected", j === i ? "true" : "false");
    });
    if (reduced.matches) renderComplete(i);
    else start(i);
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () {
      if (i !== active) selectTab(i);
    });
  });

  tablist.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    var next = (active + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
    selectTab(next);
    tabs[next].focus();
  });

  function sendMessage() {
    var text = input.value.trim();
    if (!text) return;
    addUser(text);
    input.value = "";
  }
  send.addEventListener("click", sendMessage);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") sendMessage();
  });

  root.addEventListener("ptn:restart", function () {
    selectTab(active);
  });
  reduced.addEventListener("change", function () {
    selectTab(active);
  });

  ptnTicker(root, 200, function () {
    if (wait > 0) { wait -= 1; return; }
    if (at >= queue.length) start(active);
    var step = queue[at];
    at += 1;
    wait = step.d;
    step.fn();
  });

  if (reduced.matches) renderComplete(0);
  else start(0);
});
