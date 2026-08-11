/* Working — a pixel-grid pulse, a status verb, and a stopwatch counting in
   tenths while the agent runs. The demo drives itself: verbs advance, the
   run settles at 7.2s, holds, then starts over. The motif buttons swap the
   pixel delay map (sweep / pulse / orbit) and restart the run. Dispatch
   ptn:restart on the root to reset it. */
document.querySelectorAll(".ptn-working").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var verb = root.querySelector(".ptn-working__verb");
  var time = root.querySelector(".ptn-working__time");
  var pixels = root.querySelectorAll(".ptn-working__px");
  var motifs = root.querySelectorAll(".ptn-working__motif");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  var VERBS = ["Sourcing", "Roasting", "Cupping"];
  var DONE_VERB = "Batch ready";
  var RUN_TENTHS = 72;
  var COLS = 5;
  var tenths = 0;
  var holdUntil = 0;

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function delayFor(motif, i) {
    var x = (i % COLS) - 2;
    var y = Math.floor(i / COLS) - 2;
    if (motif === "pulse") return Math.round(Math.hypot(x, y) * 150);
    if (motif === "orbit") return Math.round(((Math.atan2(y, x) + Math.PI) / (Math.PI * 2)) * 630);
    return (x + 2) * 90 + (y + 2) * 25;
  }

  function applyMotif(motif) {
    pixels.forEach(function (px, i) {
      px.style.animationDelay = "calc(" + delayFor(motif, i) + "ms * var(--ptn-tempo, 1))";
    });
  }

  function retrigger() {
    pixels.forEach(function (px) { px.style.animationName = "none"; });
    void root.offsetWidth;
    pixels.forEach(function (px) { px.style.animationName = ""; });
  }

  function paint() {
    time.textContent = (tenths / 10).toFixed(1) + "s";
    var v = VERBS[Math.min(Math.floor(tenths / 24), VERBS.length - 1)];
    if (verb.textContent !== v) verb.textContent = v;
  }

  function finish() {
    root.setAttribute("data-ptn-done", "");
    tenths = RUN_TENTHS;
    time.textContent = (RUN_TENTHS / 10).toFixed(1) + "s";
    verb.textContent = DONE_VERB;
  }

  function reset() {
    root.removeAttribute("data-ptn-done");
    tenths = 0;
    holdUntil = 0;
    paint();
    retrigger();
  }

  motifs.forEach(function (btn) {
    btn.addEventListener("click", function () {
      motifs.forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      applyMotif(btn.dataset.ptnMotif);
      if (!reduced.matches) reset();
    });
  });

  applyMotif("sweep");

  if (reduced.matches) finish();
  reduced.addEventListener("change", function () {
    if (reduced.matches) finish();
  });

  ptnTicker(root, 100, function (now) {
    if (now < holdUntil) return;
    if (root.hasAttribute("data-ptn-done")) {
      reset();
      return;
    }
    tenths += 1;
    if (tenths >= RUN_TENTHS) {
      finish();
      holdUntil = now + 2600 * tempo();
    } else {
      paint();
    }
  });

  root.addEventListener("ptn:restart", function () {
    if (reduced.matches) {
      finish();
      return;
    }
    reset();
  });
});
