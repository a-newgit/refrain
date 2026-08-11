/* Inspector — the agent runs a pass over the card's controls (width, height,
   radius, opacity, then a type choice) and the preview re-renders on every
   step. Editing any field applies immediately and stops the tour; the adjust
   button hands control back to the agent. Dispatch ptn:restart to reset. */
document.querySelectorAll(".ptn-inspector").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";

  var card = root.querySelector(".ptn-inspector__card");
  var title = root.querySelector(".ptn-inspector__title");
  var adjust = root.querySelector(".ptn-inspector__adjust");
  var status = root.querySelector(".ptn-inspector__status");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  var ORDER = ["w", "h", "r", "o", "t"];
  var INITIAL = { w: 168, h: 96, r: 0, o: 72, t: "" };
  var TARGET = { w: 192, h: 116, r: 14, o: 100, t: "serif" };
  var STEP = { w: 4, h: 4, r: 2, o: 4 };
  var DONE = "Card at spec — 192 × 116, radius 14, full opacity, Batch Serif.";

  var fields = {};
  root.querySelectorAll("[data-ptn-prop]").forEach(function (el) {
    fields[el.dataset.ptnProp] = { box: el, input: el.querySelector("input, select") };
  });

  var state = {};
  var phase = -1;
  var pending = "start";
  var holdUntil = 0;
  var dot = null;

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function apply() {
    card.style.width = state.w + "px";
    card.style.height = state.h + "px";
    card.style.borderRadius = state.r + "px";
    card.style.opacity = String(state.o / 100);
    if (state.t) card.setAttribute("data-ptn-type", state.t);
    else card.removeAttribute("data-ptn-type");
  }

  function load(values) {
    ORDER.forEach(function (k) {
      state[k] = values[k];
      fields[k].input.value = values[k];
    });
    apply();
  }

  function setActive(prop) {
    ORDER.forEach(function (k) {
      fields[k].box.toggleAttribute("data-ptn-live", k === prop);
    });
  }

  function beginPass() {
    phase = 0;
    root.setAttribute("data-ptn-adjusting", "");
    card.classList.remove("ptn-inspector__card--set");
    if (!dot) {
      dot = document.createElement("span");
      dot.className = "ptn-inspector__working";
      dot.setAttribute("aria-hidden", "true");
      title.appendChild(dot);
    }
    status.textContent = "Adjusting card to spec…";
  }

  function stopPass() {
    phase = -1;
    pending = null;
    setActive(null);
    root.removeAttribute("data-ptn-adjusting");
    if (dot) {
      dot.remove();
      dot = null;
    }
  }

  ptnTicker(root, 120, function (now) {
    if (now < holdUntil) return;
    if (pending === "start") {
      pending = null;
      beginPass();
      holdUntil = now + 500 * tempo();
      return;
    }
    if (pending === "reset") {
      pending = "start";
      card.classList.remove("ptn-inspector__card--set");
      status.textContent = "";
      load(INITIAL);
      holdUntil = now + 900 * tempo();
      return;
    }
    if (pending === "finish") {
      stopPass();
      card.classList.add("ptn-inspector__card--set");
      status.textContent = DONE;
      pending = "reset";
      holdUntil = now + 3200 * tempo();
      return;
    }
    if (phase < 0 || phase >= ORDER.length) return;
    var key = ORDER[phase];
    setActive(key);
    if (key === "t") {
      state.t = TARGET.t;
      fields.t.input.value = TARGET.t;
    } else {
      var left = TARGET[key] - state[key];
      var step = Math.min(Math.abs(left), STEP[key]);
      state[key] += left < 0 ? -step : step;
      fields[key].input.value = state[key];
    }
    apply();
    if (state[key] === TARGET[key]) {
      phase += 1;
      holdUntil = now + 420 * tempo();
      if (phase >= ORDER.length) {
        pending = "finish";
        holdUntil = now + 500 * tempo();
      }
    }
  });

  ORDER.forEach(function (k) {
    fields[k].input.addEventListener("input", function () {
      stopPass();
      card.classList.remove("ptn-inspector__card--set");
      status.textContent = "";
      if (k === "t") {
        state.t = fields.t.input.value;
      } else {
        var n = parseInt(fields[k].input.value, 10);
        if (!isFinite(n)) return;
        var lo = parseInt(fields[k].input.min, 10);
        var hi = parseInt(fields[k].input.max, 10);
        state[k] = Math.min(Math.max(n, lo), hi);
      }
      apply();
    });
  });

  adjust.addEventListener("click", function () {
    stopPass();
    if (reduced.matches) {
      load(TARGET);
      status.textContent = DONE;
      return;
    }
    beginPass();
    holdUntil = 0;
  });

  load(INITIAL);
  if (reduced.matches) {
    pending = null;
    load(TARGET);
    status.textContent = DONE;
  }
  reduced.addEventListener("change", function () {
    if (reduced.matches) {
      stopPass();
      load(TARGET);
      status.textContent = DONE;
    }
  });

  root.addEventListener("ptn:restart", function () {
    stopPass();
    card.classList.remove("ptn-inspector__card--set");
    if (reduced.matches) {
      load(TARGET);
      status.textContent = DONE;
      return;
    }
    load(INITIAL);
    status.textContent = "";
    pending = "start";
    holdUntil = 0;
  });
});
