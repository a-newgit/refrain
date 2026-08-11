/* Focus — newly streamed characters begin faint and softly blurred, then
   sharpen to full opacity like a lens pulling the words in. Call update()
   with the FULL accumulated response on every chunk; characters that have
   already sharpened never re-animate. */
function createFocus(root) {
  var textEl = root.querySelector(".ptn-focus__text");
  var sr = root.querySelector(".ptn-focus__sr");
  var shown = "";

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
        var ch = document.createElement("span");
        ch.className = "ptn-focus__ch";
        ch.textContent = tail[i];
        ch.style.animationDelay = "calc(" + Math.min(i * 5, 240) + "ms * var(--ptn-tempo, 1))";
        frag.appendChild(ch);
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

var ptnFocusSample =
  "The Kayanza lot sharpens at a lighter drop; pull it before second crack rolls.";

document.querySelectorAll(".ptn-focus").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var lens = createFocus(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnFocusSample;
  }, lens);
});
