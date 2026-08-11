/* Highlight Actions — a floating toolbar over a highlighted passage offers
   agent commands; choosing one rewrites the passage in place. The demo tours
   the flow on its own (sweep, toolbar, Shorten); selecting text in the
   paragraph or clicking any command takes over. Dispatch ptn:restart on the
   root to reset and resume the tour. */
document.querySelectorAll(".ptn-highlight-actions").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var copy = root.querySelector(".ptn-highlight-actions__copy");
  var mark = root.querySelector(".ptn-highlight-actions__mark");
  var bar = root.querySelector(".ptn-highlight-actions__bar");
  var status = root.querySelector(".ptn-highlight-actions__status");
  var more = root.querySelector(".ptn-highlight-actions__more");
  var menu = root.querySelector(".ptn-highlight-actions__menu");
  var acts = Array.prototype.slice.call(root.querySelectorAll("[data-ptn-done]"));
  var tourBtn = root.querySelector("[data-ptn-tour]");
  var original = mark.textContent;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  var touring = true;
  var step = 0;
  var nextAt = 0;

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function setStage(stage) {
    root.dataset.ptnStage = stage;
  }

  function placeBar(anchorRect) {
    var a = anchorRect || mark.getClientRects()[0] || mark.getBoundingClientRect();
    var rootRect = root.getBoundingClientRect();
    var left = a.left - rootRect.left;
    var maxLeft = root.clientWidth - bar.offsetWidth - 8;
    if (maxLeft < 8) maxLeft = 8;
    if (left > maxLeft) left = maxLeft;
    if (left < 8) left = 8;
    var top = a.top - rootRect.top - bar.offsetHeight - 8;
    if (top < 4) top = 4;
    bar.style.left = left + "px";
    bar.style.top = top + "px";
  }

  function clearPressed() {
    acts.forEach(function (btn) { btn.setAttribute("aria-pressed", "false"); });
  }

  function closeMenu() {
    menu.classList.remove("ptn-highlight-actions__menu--open");
    more.setAttribute("aria-expanded", "false");
  }

  function applyAction(btn) {
    clearPressed();
    btn.setAttribute("aria-pressed", "true");
    closeMenu();
    if (btn.dataset.ptnOut) {
      mark.classList.remove("ptn-highlight-actions__mark--swap");
      void mark.offsetWidth;
      mark.textContent = btn.dataset.ptnOut;
      if (!reduced.matches) mark.classList.add("ptn-highlight-actions__mark--swap");
    }
    status.textContent = btn.dataset.ptnDone || "Done.";
    setStage("applied");
  }

  function resetState() {
    mark.textContent = original;
    mark.classList.remove("ptn-highlight-actions__mark--swap");
    status.textContent = "";
    clearPressed();
    closeMenu();
    setStage("idle");
  }

  /* Static completed state: rewritten text, toolbar up, command pressed. */
  function composeDone() {
    resetState();
    tourBtn.setAttribute("aria-pressed", "true");
    mark.textContent = tourBtn.dataset.ptnOut;
    status.textContent = tourBtn.dataset.ptnDone;
    setStage("press");
    placeBar();
  }

  acts.forEach(function (btn) {
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", function () {
      touring = false;
      applyAction(btn);
    });
  });

  more.addEventListener("click", function () {
    touring = false;
    var open = menu.classList.toggle("ptn-highlight-actions__menu--open");
    more.setAttribute("aria-expanded", open ? "true" : "false");
  });

  bar.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMenu();
  });

  function maybeSummon() {
    var sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    if (!copy.contains(sel.anchorNode)) return;
    touring = false;
    clearPressed();
    closeMenu();
    placeBar(sel.getRangeAt(0).getClientRects()[0]);
    setStage("bar");
  }
  copy.addEventListener("pointerup", maybeSummon);
  copy.addEventListener("keyup", maybeSummon);

  window.addEventListener("resize", function () {
    var stage = root.dataset.ptnStage;
    if (stage === "bar" || stage === "press") placeBar();
  });

  var steps = [
    function () { resetState(); return 900; },
    function () { setStage("select"); return 800; },
    function () { placeBar(); setStage("bar"); return 1250; },
    function () { tourBtn.setAttribute("aria-pressed", "true"); setStage("press"); return 700; },
    function () { applyAction(tourBtn); return 3200; }
  ];

  resetState();
  if (reduced.matches) {
    touring = false;
    composeDone();
  }
  reduced.addEventListener("change", function () {
    if (reduced.matches) {
      touring = false;
      composeDone();
    }
  });

  ptnTicker(root, 120, function (now) {
    if (!touring || now < nextAt) return;
    var dwell = steps[step]();
    nextAt = now + dwell * tempo();
    step = (step + 1) % steps.length;
  });

  root.addEventListener("ptn:restart", function () {
    step = 0;
    nextAt = 0;
    if (reduced.matches) {
      touring = false;
      composeDone();
    } else {
      touring = true;
      resetState();
    }
  });
});
