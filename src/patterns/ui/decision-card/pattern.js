/* Decision Card — the agent asks before acting. Picking an option marks it,
   quiets the others, and announces the confirmation. Dispatch ptn:restart on
   the card to reset it. */
document.querySelectorAll(".ptn-decision").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var done = root.querySelector(".ptn-decision__done");
  var opts = root.querySelectorAll(".ptn-decision__opt");

  opts.forEach(function (btn) {
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", function () {
      if (root.hasAttribute("data-ptn-decided")) return;
      root.setAttribute("data-ptn-decided", "");
      btn.setAttribute("aria-pressed", "true");
      done.textContent = btn.dataset.ptnConfirm || "Locked in.";
    });
  });

  root.addEventListener("ptn:restart", function () {
    root.removeAttribute("data-ptn-decided");
    done.textContent = "";
    opts.forEach(function (btn) { btn.setAttribute("aria-pressed", "false"); });
  });
});
