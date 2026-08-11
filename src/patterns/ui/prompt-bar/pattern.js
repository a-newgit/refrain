/* Prompt Bar — a composer where @ opens a mention picker, / opens commands,
   and picks land as inline tokens. The demo types a Roastline query on a
   loop through ptnTicker; every control is also live for real clicks.
   Dispatch ptn:restart on the root to reset the loop. */
document.querySelectorAll(".ptn-prompt-bar").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var field = root.querySelector(".ptn-prompt-bar__field");
  var textEl = root.querySelector(".ptn-prompt-bar__text");
  var send = root.querySelector(".ptn-prompt-bar__send");
  var sr = root.querySelector(".ptn-prompt-bar__sr");
  var modelBtn = root.querySelector(".ptn-prompt-bar__model");
  var modelName = root.querySelector(".ptn-prompt-bar__model-name");
  var mic = root.querySelector(".ptn-prompt-bar__mic");
  var menus = {};
  root.querySelectorAll(".ptn-prompt-bar__menu").forEach(function (m) {
    menus[m.dataset.ptnMenu] = m;
  });

  var segs = [];      // [{ tok, cmd, v }] — plain text runs and inserted tokens
  var atPos = -1;     // index in the last text run where the live @/‌/ query starts
  var openMenu = null;

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function announce(msg) { sr.textContent = msg; }

  function seg() {
    var s = segs[segs.length - 1];
    if (!s || s.tok) { s = { tok: false, v: "" }; segs.push(s); }
    return s;
  }

  function render() {
    textEl.textContent = "";
    var has = false;
    segs.forEach(function (s) {
      if (!s.v) return;
      has = true;
      if (s.tok) {
        var t = document.createElement("span");
        t.className = "ptn-prompt-bar__token";
        t.textContent = s.v;
        textEl.appendChild(t);
      } else {
        textEl.appendChild(document.createTextNode(s.v));
      }
    });
    if (has) field.removeAttribute("data-empty");
    else field.setAttribute("data-empty", "");
    send.disabled = !has;
  }

  function filter() {
    if (!openMenu) return;
    var q = atPos > -1 ? seg().v.slice(atPos + 1).toLowerCase() : "";
    var first = null;
    openMenu.querySelectorAll(".ptn-prompt-bar__item").forEach(function (it) {
      var hit = it.textContent.toLowerCase().indexOf(q) > -1;
      it.toggleAttribute("data-off", !hit);
      it.removeAttribute("data-hot");
      if (hit && !first) first = it;
    });
    if (first) first.setAttribute("data-hot", "");
  }

  function close() {
    if (openMenu) openMenu.removeAttribute("data-open");
    openMenu = null;
    atPos = -1;
    modelBtn.setAttribute("aria-expanded", "false");
  }

  function show(name) {
    close();
    openMenu = menus[name];
    openMenu.setAttribute("data-open", "");
    if (name === "model") modelBtn.setAttribute("aria-expanded", "true");
    filter();
  }

  function openFromTrigger(ch, name) {
    var s = seg();
    atPos = s.v.length;
    s.v += ch;
    render();
    show(name);
    atPos = seg().v.length - 1;
  }

  function typeChar(c) {
    seg().v += c;
    render();
    if (openMenu && atPos > -1) filter();
  }

  function pick(it) {
    var kind = it.closest(".ptn-prompt-bar__menu").dataset.ptnMenu;
    var label = it.dataset.ptnInsert;
    if (kind === "model") {
      modelName.textContent = label;
      announce("Model set to " + label + ".");
      close();
      return;
    }
    if (atPos > -1) { var s = seg(); s.v = s.v.slice(0, atPos); }
    close();
    segs.push({ tok: true, cmd: kind === "command", v: label });
    segs.push({ tok: false, v: "" });
    render();
    announce((kind === "command" ? "Command " : "Mention ") + label + " added.");
  }

  function pickHot() {
    if (!openMenu) return;
    var hot = openMenu.querySelector("[data-hot]");
    if (hot) pick(hot);
  }

  function sendNow() {
    if (send.disabled) return;
    root.setAttribute("data-ptn-sent", "");
    announce("Prompt sent to " + modelName.textContent + ".");
    segs = [];
    close();
    render();
  }

  function reset() {
    segs = [];
    close();
    root.removeAttribute("data-ptn-sent");
    render();
  }

  /* ---- interactive wiring ---- */

  root.querySelectorAll(".ptn-prompt-bar__item").forEach(function (it) {
    it.addEventListener("click", function () { pick(it); });
  });

  root.querySelectorAll(".ptn-prompt-bar__trigger").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var name = btn.dataset.ptnTrigger;
      if (openMenu === menus[name]) close();
      else openFromTrigger(name === "mention" ? "@" : "/", name);
    });
  });

  modelBtn.addEventListener("click", function () {
    if (openMenu === menus.model) close();
    else show("model");
  });

  mic.addEventListener("click", function () {
    mic.setAttribute("aria-pressed", mic.getAttribute("aria-pressed") === "true" ? "false" : "true");
  });

  root.querySelectorAll(".ptn-prompt-bar__shape").forEach(function (btn) {
    btn.addEventListener("click", function () {
      root.setAttribute("data-ptn-shape", btn.dataset.ptnShapeBtn);
      root.querySelectorAll(".ptn-prompt-bar__shape").forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
    });
  });

  root.querySelectorAll(".ptn-prompt-bar__chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      reset();
      segs = [{ tok: false, v: chip.textContent }];
      render();
      announce("Prompt set: " + chip.textContent);
      scriptI = steps.length;
      waitUntil = performance.now() + 2800 * tempo();
    });
  });

  send.addEventListener("click", function () {
    sendNow();
    scriptI = 0;
    waitUntil = performance.now() + 1400 * tempo();
  });

  /* ---- self-driving demo script ---- */

  var steps = [];
  function st(d, fn) { steps.push({ d: d, fn: fn }); }
  function typeStr(str, per) {
    str.split("").forEach(function (c) {
      st(per, function () { typeChar(c); });
    });
  }

  st(750, reset);                                        // idle on placeholder
  typeStr("Freshness for ", 55);
  st(180, function () { openFromTrigger("@", "mention"); });
  typeStr("mar", 175);                                   // filter to the cafe
  st(560, function () {});                               // dwell on the match
  st(120, pickHot);                                      // token lands
  typeStr(" vs ", 60);
  st(180, function () { openFromTrigger("/", "command"); });
  st(480, function () {});                               // scan the commands
  st(120, pickHot);                                      // /compare lands
  typeStr(" 7d", 60);
  st(1600, function () {});                              // settle-hold, ready to send
  st(120, sendNow);
  st(1000, function () {});                              // hold on sent state

  var scriptI = 0;
  var waitUntil = 0;

  function finalState() {
    reset();
    segs = [
      { tok: false, v: "Freshness for " },
      { tok: true, v: "Marrow Street Café" },
      { tok: false, v: " vs " },
      { tok: true, cmd: true, v: "/compare" },
      { tok: false, v: " 7d" }
    ];
    render();
  }

  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches) finalState();
  reduced.addEventListener("change", function () {
    if (reduced.matches) finalState();
  });

  ptnTicker(root, 45, function (now) {
    if (now < waitUntil) return;
    if (scriptI >= steps.length) scriptI = 0;
    var s = steps[scriptI++];
    s.fn();
    waitUntil = now + s.d * tempo();
  });

  root.addEventListener("ptn:restart", function () {
    scriptI = 0;
    waitUntil = 0;
    if (reduced.matches) finalState();
    else reset();
  });
});
