/* Suggestion Card — the agent proposes one concrete move with its parameters
   in tokens and a confidence meter that sweeps to level. Alternatives sits
   behind a toggle; selecting a fallback swaps it into the proposal and
   re-sweeps the meter, Accept commits and announces. Dispatch ptn:restart on
   the card to reset it. */
document.querySelectorAll(".ptn-suggestion-card").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var move = root.querySelector(".ptn-suggestion-card__move");
  var params = root.querySelectorAll(".ptn-suggestion-card__param");
  var conf = root.querySelector(".ptn-suggestion-card__conf-label");
  var fill = root.querySelector(".ptn-suggestion-card__meter-fill");
  var alts = root.querySelector(".ptn-suggestion-card__alts");
  var toggle = root.querySelector(".ptn-suggestion-card__toggle");
  var accept = root.querySelector(".ptn-suggestion-card__accept");
  var done = root.querySelector(".ptn-suggestion-card__done");
  var opts = root.querySelectorAll(".ptn-suggestion-card__opt");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  var primary = {
    ptnMove: move.textContent,
    ptnVendor: params[0].textContent,
    ptnLead: params[1].textContent,
    ptnConf: conf.textContent,
    ptnConfirm: accept.dataset.ptnConfirm || "Accepted."
  };
  var current = primary;

  if (!alts.id) {
    alts.id = "ptn-suggestion-card-alts-" + Math.random().toString(36).slice(2, 8);
  }
  toggle.setAttribute("aria-controls", alts.id);
  accept.setAttribute("aria-pressed", "false");

  function setOpen(open) {
    root.toggleAttribute("data-ptn-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    alts.hidden = !open;
  }

  function propose(d) {
    current = d || primary;
    move.textContent = current.ptnMove;
    params[0].textContent = current.ptnVendor;
    params[1].textContent = current.ptnLead;
    conf.textContent = current.ptnConf;
    if (d) root.style.setProperty("--ptn-suggestion-card-level", d.ptnLevel);
    else root.style.removeProperty("--ptn-suggestion-card-level");
  }

  /* Re-run the meter sweep from zero. Restores the stylesheet animation, so
     under prefers-reduced-motion this stays a no-op. */
  function resweep(immediate) {
    fill.style.animation = "none";
    void fill.offsetWidth;
    fill.style.animation = "";
    fill.style.animationDelay = immediate ? "0s" : "";
  }

  toggle.addEventListener("click", function () {
    if (root.hasAttribute("data-ptn-accepted")) return;
    setOpen(!root.hasAttribute("data-ptn-open"));
  });

  opts.forEach(function (btn) {
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", function () {
      if (root.hasAttribute("data-ptn-accepted")) return;
      var on = btn.getAttribute("aria-pressed") !== "true";
      opts.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      btn.setAttribute("aria-pressed", String(on));
      propose(on ? btn.dataset : null);
      resweep(true);
    });
  });

  accept.addEventListener("click", function () {
    if (root.hasAttribute("data-ptn-accepted")) return;
    root.setAttribute("data-ptn-accepted", "");
    accept.setAttribute("aria-pressed", "true");
    done.textContent = current.ptnConfirm;
  });

  root.addEventListener("ptn:restart", function () {
    root.removeAttribute("data-ptn-accepted");
    accept.setAttribute("aria-pressed", "false");
    done.textContent = "";
    opts.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    propose(null);
    resweep(false);
    setOpen(reduced.matches);
  });

  /* Reduced motion renders the settled state: meter at level, list open. */
  if (reduced.matches) setOpen(true);
});
