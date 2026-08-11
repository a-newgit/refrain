/* Streamed Answer — the reply arrives in word chunks with citation chips
   pinned inline; when the stream settles, the action row and follow-up
   prompts fade up. Clicking a citation names its source, Rerun replays,
   and a follow-up seeds the next question. The ptnTicker loop below is the
   demo driver: replace it by appending __seg spans from your real stream
   and setting data-ptn-done on the last token. Dispatch ptn:restart to
   reset. Requires ptnTicker. */
document.querySelectorAll(".ptn-streamed-answer").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var qEl = root.querySelector(".ptn-streamed-answer__q");
  var body = root.querySelector(".ptn-streamed-answer__body");
  var countEl = root.querySelector(".ptn-streamed-answer__count");
  var sr = root.querySelector(".ptn-streamed-answer__sr");
  var copyBtn = root.querySelector('[data-ptn-act="copy"]');
  var rerunBtn = root.querySelector('[data-ptn-act="rerun"]');
  var followups = root.querySelectorAll(".ptn-streamed-answer__followup");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  var qas = [
    {
      q: "Why did Velvet Hammer drop out of this week's top sellers?",
      seg: [
        "Velvet Hammer ", "slipped after ", "batch R-214 ", "shipped nine ",
        "days past roast, ", "outside the ", "seven-day ", "freshness window ",
        { cite: "Freshness Board" }, ". ", "Two of the ", "four wholesale ",
        "cafés paused ", "reorders while ", "the replacement ",
        "Guji lot ", "cleared cupping ", { cite: "Cupping Log" },
        ", and Dockside ", "pulled it from ", "espresso rotation ",
        { cite: "Batch Ledger" }, "."
      ],
      followups: [1, 2]
    },
    {
      q: "Which fall blends carry the best margin?",
      seg: [
        "Harvest Ember ", "leads at a ", "58% margin ", "on the retail ",
        "250g bag ", { cite: "Blend Costing" }, ", with ", "Velvet Hammer ",
        "close behind ", "once batch ", "R-217 lands. ", "Wholesale margins ",
        "tighten to 41% ", "after the ", "Dockside discount ",
        { cite: "Batch Ledger" }, "."
      ],
      followups: [0, 2]
    },
    {
      q: "When does the next Guji lot land?",
      seg: [
        "Yirga Buna ", "confirmed the ", "Guji lot for ", "Thursday's van ",
        { cite: "Supplier Feed" }, ". ", "Cupping is ", "booked Friday ",
        "morning, so ", "first roasts ", "hit R-220 ", "early next week ",
        { cite: "Roast Planner" }, "."
      ],
      followups: [0, 1]
    }
  ];

  var active = 0;
  var at = 0;
  var holdUntil = 0;

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function fullText(idx) {
    return qas[idx].seg.map(function (s) {
      return typeof s === "string" ? s : s.cite;
    }).join("");
  }

  function onCite(e) {
    var btn = e.currentTarget;
    var wasOn = btn.getAttribute("aria-pressed") === "true";
    body.querySelectorAll(".ptn-streamed-answer__cite").forEach(function (b) {
      b.setAttribute("aria-pressed", "false");
    });
    if (wasOn) {
      countEl.textContent = "8 sources";
    } else {
      btn.setAttribute("aria-pressed", "true");
      countEl.textContent = "Source: " + btn.textContent;
    }
  }

  function segNode(s) {
    var span = document.createElement("span");
    span.className = "ptn-streamed-answer__seg";
    if (typeof s === "string") {
      span.textContent = s;
    } else {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ptn-streamed-answer__cite";
      b.textContent = s.cite;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", onCite);
      span.appendChild(b);
    }
    return span;
  }

  function finish(now) {
    root.setAttribute("data-ptn-done", "");
    sr.textContent = fullText(active);
    holdUntil = now + 3000 * tempo();
  }

  function reset(idx) {
    if (typeof idx === "number") active = idx;
    at = 0;
    holdUntil = 0;
    body.textContent = "";
    sr.textContent = "";
    root.removeAttribute("data-ptn-done");
    qEl.textContent = qas[active].q;
    countEl.textContent = "8 sources";
    copyBtn.textContent = "Copy";
    followups.forEach(function (btn, i) {
      var target = qas[active].followups[i];
      btn.dataset.ptnTarget = String(target);
      btn.textContent = qas[target].q;
    });
  }

  function renderAll() {
    reset();
    qas[active].seg.forEach(function (s) {
      body.appendChild(segNode(s));
    });
    at = qas[active].seg.length;
    finish(0);
  }

  copyBtn.addEventListener("click", function () {
    copyBtn.textContent = "Copied";
  });

  rerunBtn.addEventListener("click", function () {
    reset();
    if (reduced.matches) renderAll();
  });

  followups.forEach(function (btn) {
    btn.addEventListener("click", function () {
      reset(parseInt(btn.dataset.ptnTarget, 10) || 0);
      if (reduced.matches) renderAll();
    });
  });

  root.addEventListener("ptn:restart", function () {
    reset(0);
    if (reduced.matches) renderAll();
  });

  reset(0);
  if (reduced.matches) renderAll();
  reduced.addEventListener("change", function () {
    if (reduced.matches) renderAll();
  });

  ptnTicker(root, 110, function (now) {
    if (now < holdUntil) return;
    var seg = qas[active].seg;
    if (at >= seg.length) {
      reset();
      return;
    }
    body.appendChild(segNode(seg[at]));
    at += 1;
    if (at === seg.length) finish(now);
  });
});
