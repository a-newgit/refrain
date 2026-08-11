/* Slice — each new character arrives as three horizontal bands (top,
   middle, bottom) that slide into register, so streamed text reassembles
   from cut strips. Call update() with the FULL accumulated response on
   every chunk; settled characters never re-animate. */
function createSlice(root) {
  var textEl = root.querySelector(".ptn-slice__text");
  var sr = root.querySelector(".ptn-slice__sr");
  var shown = "";

  function buildChar(ch, delayMs) {
    var wrap = document.createElement("span");
    wrap.className = "ptn-slice__ch";
    for (var s = 0; s < 3; s++) {
      var slice = document.createElement("i");
      slice.className = "ptn-slice__slice";
      slice.textContent = ch;
      slice.style.animationDelay =
        "calc(" + (delayMs + s * 12) + "ms * var(--ptn-tempo, 1))";
      wrap.appendChild(slice);
    }
    return wrap;
  }

  return {
    update: function (full) {
      if (full.indexOf(shown) !== 0) {
        textEl.textContent = "";
        shown = "";
      }
      var tail = full.slice(shown.length);
      if (!tail) return;
      var frag = document.createDocumentFragment();
      var tokens = tail.split(/(\s+)/);
      var i = 0;
      for (var t = 0; t < tokens.length; t++) {
        var token = tokens[t];
        if (!token) continue;
        if (/^\s+$/.test(token)) {
          frag.appendChild(document.createTextNode(token));
          continue;
        }
        var word = document.createElement("span");
        word.className = "ptn-slice__word";
        for (var c = 0; c < token.length; c++) {
          word.appendChild(buildChar(token[c], Math.min(i * 5, 150)));
          i += 1;
        }
        frag.appendChild(word);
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

var ptnSliceSample =
  "Drum four holds steady at 402F while the Huila lot waits on second crack.";

document.querySelectorAll(".ptn-slice").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var reader = createSlice(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnSliceSample;
  }, reader);
});
