/* Refrain — site chrome behavior: theme, playback bus, offscreen pausing,
   copy buttons, search, detail-page option controls. Never part of snippets. */

(function () {
  "use strict";

  var root = document.documentElement;

  /* ---------- theme ---------- */

  function currentTheme() {
    if (root.dataset.theme) return root.dataset.theme;
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  var themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("refrain-theme", next); } catch (e) {}
    });
  }

  /* ---------- playback bus ---------- */

  var SPEEDS = { "0.75": 4 / 3, "1": 1, "1.5": 2 / 3 };

  document.querySelectorAll("[data-speed]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tempo = SPEEDS[btn.dataset.speed] || 1;
      root.style.setProperty("--ptn-tempo", String(tempo));
      document.querySelectorAll("[data-speed]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
    });
  });

  var pauseBtn = document.getElementById("playback-pause");
  if (pauseBtn) {
    pauseBtn.addEventListener("click", function () {
      var paused = root.toggleAttribute("data-ptn-paused");
      pauseBtn.setAttribute("aria-pressed", String(paused));
      pauseBtn.setAttribute("aria-label", paused ? "Resume animations" : "Pause animations");
    });
  }

  function restartDemos() {
    document.querySelectorAll("[data-ptn-demo]").forEach(function (demo) {
      if (demo.getAnimations) {
        demo.getAnimations({ subtree: true }).forEach(function (a) {
          a.currentTime = 0;
        });
      }
      // dispatch on each pattern root (wrapper children) — bubbling goes up,
      // so an event on the wrapper would never reach root-level listeners
      Array.prototype.forEach.call(demo.children, function (el) {
        el.dispatchEvent(new CustomEvent("ptn:restart", { bubbles: true }));
      });
    });
  }

  var restartBtn = document.getElementById("playback-restart");
  if (restartBtn) restartBtn.addEventListener("click", restartDemos);

  /* ---------- offscreen + hidden-tab pausing ---------- */

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.toggleAttribute("data-ptn-offscreen", !entry.isIntersecting);
      });
    }, { rootMargin: "100px" });
    document.querySelectorAll("[data-ptn-demo]").forEach(function (demo) {
      io.observe(demo);
    });
  }

  document.addEventListener("visibilitychange", function () {
    root.toggleAttribute("data-ptn-offscreen", document.hidden);
  });

  /* ---------- copy buttons ---------- */

  document.querySelectorAll("[data-copy-url]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      fetch(btn.dataset.copyUrl)
        .then(function (res) {
          if (!res.ok) throw new Error(String(res.status));
          return res.text();
        })
        .then(function (text) { return navigator.clipboard.writeText(text); })
        .then(function () {
          btn.setAttribute("data-copied", "");
          var label = btn.querySelector("span");
          var prev = label ? label.textContent : null;
          if (label) label.textContent = "copied";
          setTimeout(function () {
            btn.removeAttribute("data-copied");
            if (label && prev) label.textContent = prev;
          }, 1600);
        })
        .catch(function () {
          var label = btn.querySelector("span");
          if (label) label.textContent = "copy failed";
        });
    });
  });

  /* ---------- search / filter ---------- */

  var search = document.getElementById("pattern-search");
  var grid = document.querySelector("[data-grid]");
  if (search && grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
    var counter = document.getElementById("search-count");

    search.addEventListener("input", function () {
      var q = search.value.trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (card) {
        var hit = !q || (card.dataset.search || "").indexOf(q) !== -1;
        card.hidden = !hit;
        if (hit) shown++;
      });
      if (counter) {
        counter.textContent = q ? shown + " of " + cards.length : "";
      }
    });

    search.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        var first = cards.find(function (c) { return !c.hidden; });
        var link = first && first.querySelector("a");
        if (link) link.click();
      }
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && search && document.activeElement !== search &&
        !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
      e.preventDefault();
      search.focus();
    }
  });

  /* ---------- detail-page option controls ---------- */

  document.querySelectorAll("[data-opt]").forEach(function (input) {
    var stage = document.querySelector(".stage [data-ptn-demo] > *");
    if (!stage) return;
    var apply = function () {
      var value = input.type === "checkbox" ? (input.checked ? "true" : "") : input.value;
      if (input.dataset.optKind === "css") {
        if (value === "" || value === input.dataset.optDefault) {
          stage.style.removeProperty(input.dataset.opt);
        } else {
          stage.style.setProperty(input.dataset.opt, value);
        }
      } else {
        if (value === "" || value === input.dataset.optDefault) {
          stage.removeAttribute(input.dataset.opt);
        } else {
          stage.setAttribute(input.dataset.opt, value);
        }
        stage.dispatchEvent(new CustomEvent("ptn:restart", { bubbles: true }));
      }
    };
    input.addEventListener("input", apply);
    input.addEventListener("change", apply);
  });
})();
