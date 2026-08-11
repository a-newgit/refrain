/* Dissolve — each newly streamed character condenses out of a fine blur
   while six small motes scatter off it and fade. Call update() with the FULL
   accumulated response on every chunk; earlier characters never re-animate. */
function createDissolve(root) {
  var textEl = root.querySelector(".ptn-dissolve__text");
  var sr = root.querySelector(".ptn-dissolve__sr");
  var shown = "";
  var drift = [
    [0.45, -0.62], [-0.38, -0.48], [0.62, -0.12],
    [-0.52, 0.26], [0.4, 0.52], [-0.16, 0.6]
  ];

  return {
    update: function (full) {
      if (full.indexOf(shown) !== 0) {
        textEl.textContent = "";
        shown = "";
      }
      var tail = full.slice(shown.length);
      if (!tail) return;
      var frag = document.createDocumentFragment();
      for (var i = 0; i < tail.length; i++) {
        if (tail[i] === " ") {
          frag.appendChild(document.createTextNode(" "));
          continue;
        }
        var delay = Math.min(i * 18, 216);
        var cell = document.createElement("span");
        cell.className = "ptn-dissolve__cell";
        var ch = document.createElement("span");
        ch.className = "ptn-dissolve__ch";
        ch.textContent = tail[i];
        ch.style.animationDelay = "calc(" + delay + "ms * var(--ptn-tempo, 1))";
        cell.appendChild(ch);
        for (var j = 0; j < drift.length; j++) {
          var mote = document.createElement("i");
          mote.className = "ptn-dissolve__mote";
          mote.style.setProperty("--ptn-dissolve-dx", drift[j][0] + "em");
          mote.style.setProperty("--ptn-dissolve-dy", drift[j][1] + "em");
          mote.style.animationDelay = "calc(" + (delay + j * 12) + "ms * var(--ptn-tempo, 1))";
          cell.appendChild(mote);
        }
        frag.appendChild(cell);
      }
      textEl.appendChild(frag);
      shown = full;
      sr.textContent = full;
    },
    restart: function () {
      textEl.textContent = "";
      sr.textContent = "";
      shown = "";
    }
  };
}

var ptnDissolveSample =
  "Steam lifts off the cooling tray while the Huila batch sheds its last heat.";

document.querySelectorAll(".ptn-dissolve").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var writer = createDissolve(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnDissolveSample;
  }, writer);
});
