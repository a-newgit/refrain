/* Workspace Nav — a sidebar that stays live while an agent works: the
   active-item highlight moves, the task badge re-counts with a pop, and the
   Objects group collapses and reopens. The demo replays this scenario on a
   loop through ptnTicker; clicking anything hands control to you and stops
   the script. Dispatch ptn:restart on the nav to reset and resume. */
document.querySelectorAll(".ptn-workspace-nav").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var badge = root.querySelector(".ptn-workspace-nav__badge");
  var sr = root.querySelector(".ptn-workspace-nav__sr");
  var toggle = root.querySelector(".ptn-workspace-nav__group-toggle");
  var objects = root.querySelector(".ptn-workspace-nav__group-list--objects");
  var jump = root.querySelector(".ptn-workspace-nav__jump");
  var items = root.querySelectorAll(".ptn-workspace-nav__item");
  var driven = false;
  var step = 0;

  function setActive(key) {
    items.forEach(function (btn) {
      if (btn.dataset.ptnNav === key) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });
  }

  function setBadge(n) {
    badge.textContent = n;
    badge.style.animation = "none";
    void badge.offsetWidth;
    badge.style.animation = "";
    sr.textContent = n + " agent task" + (n === 1 ? "" : "s") + " running";
  }

  function setExpanded(open) {
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    objects.hidden = !open;
  }

  /* One pass of the scenario; ends back at the initial state, then holds. */
  var script = [
    function () { setActive("tasks"); },
    function () { setBadge(3); },
    function () { setBadge(2); },
    function () { setActive("inbox"); },
    function () { setExpanded(false); },
    function () { setExpanded(true); setActive("suppliers"); },
    function () { setActive("home"); setBadge(4); },
    null, null, null
  ];

  items.forEach(function (btn) {
    btn.addEventListener("click", function () {
      driven = true;
      setActive(btn.dataset.ptnNav);
    });
  });

  toggle.addEventListener("click", function () {
    driven = true;
    setExpanded(toggle.getAttribute("aria-expanded") !== "true");
  });

  jump.addEventListener("click", function () {
    driven = true;
    setBadge((parseInt(badge.textContent, 10) || 0) + 1);
  });

  ptnTicker(root, 1000, function () {
    if (driven) return;
    var fn = script[step];
    step = (step + 1) % script.length;
    if (fn) fn();
  });

  root.addEventListener("ptn:restart", function () {
    driven = false;
    step = 0;
    setActive("home");
    badge.textContent = "4";
    sr.textContent = "";
    setExpanded(true);
  });
});
