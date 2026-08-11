/* Redact — each streamed chunk lands censored: a solid bar covers the new
   words, then pulls away sideways while the text beneath sharpens from a
   dim blur. Call update() with the FULL accumulated response on every
   chunk; settled words never re-animate. */
function createRedact(root) {
  var visual = root.querySelector(".ptn-redact__visual");
  var sr = root.querySelector(".ptn-redact__sr");
  var shown = "";

  return {
    update: function (full) {
      if (full.indexOf(shown) !== 0) {
        visual.textContent = "";
        shown = "";
      }
      var tail = full.slice(shown.length);
      if (!tail) return;
      var frag = document.createDocumentFragment();
      var tokens = tail.split(/(\s+)/);
      for (var i = 0; i < tokens.length; i++) {
        var token = tokens[i];
        if (!token) continue;
        if (/^\s+$/.test(token)) {
          frag.appendChild(document.createTextNode(token));
          continue;
        }
        var chunk = document.createElement("span");
        chunk.className = "ptn-redact__chunk";
        chunk.textContent = token;
        var bar = document.createElement("i");
        bar.className = "ptn-redact__bar";
        chunk.appendChild(bar);
        frag.appendChild(chunk);
      }
      visual.appendChild(frag);
      shown = full;
      sr.textContent = full;
    },
    restart: function () {
      visual.textContent = "";
      sr.textContent = "";
      shown = "";
    }
  };
}

var ptnRedactSample =
  "Keep the auction bids sealed until the Gesha lot clears its final cupping.";

document.querySelectorAll(".ptn-redact").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var redactor = createRedact(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnRedactSample;
  }, redactor);
});
