/* Source Cards — the grounding panel behind an answer. Cards toggle their
   full chunk text on click. The demo replays the retrieval: cards fade up
   while the chunk tally counts to 28, holds, then starts over. Delete the
   ptnTicker block and render your real chunks to use it for real. */
document.querySelectorAll(".ptn-source-cards").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var tally = root.querySelector(".ptn-source-cards__tally");
  var sr = root.querySelector(".ptn-source-cards__sr");
  var cards = root.querySelectorAll(".ptn-source-cards__card");
  var toggles = root.querySelectorAll(".ptn-source-cards__toggle");
  var TOTAL = 28;
  var DONE_MSG = "Retrieved 28 chunks from 3 sources.";
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  var shown = 0;
  var holdUntil = 0;

  toggles.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var card = btn.closest(".ptn-source-cards__card");
      var open = card.toggleAttribute("data-ptn-open");
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function collapse() {
    cards.forEach(function (card) { card.removeAttribute("data-ptn-open"); });
    toggles.forEach(function (btn) { btn.setAttribute("aria-expanded", "false"); });
  }

  function settle() {
    shown = TOTAL;
    tally.textContent = String(TOTAL);
    sr.textContent = DONE_MSG;
  }

  function begin() {
    shown = 0;
    holdUntil = 0;
    tally.textContent = "0";
    sr.textContent = "";
  }

  if (reduced.matches) settle(); else begin();
  reduced.addEventListener("change", function () {
    if (reduced.matches) settle();
  });

  ptnTicker(root, 80, function (now) {
    if (now < holdUntil) return;
    if (shown < TOTAL) {
      shown = Math.min(TOTAL, shown + 2);
      tally.textContent = String(shown);
      if (shown === TOTAL) {
        sr.textContent = DONE_MSG;
        holdUntil = now + 4200 * tempo();
      }
      return;
    }
    if (root.querySelector("[data-ptn-open]")) {
      // someone is reading an expanded chunk — wait, check again shortly
      holdUntil = now + 1600 * tempo();
      return;
    }
    begin();
    root.getAnimations({ subtree: true }).forEach(function (a) {
      a.currentTime = 0;
    });
  });

  root.addEventListener("ptn:restart", function () {
    collapse();
    if (reduced.matches) settle(); else begin();
  });
});
