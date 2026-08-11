/* Shards — every newly streamed character is rendered four times, each copy
   nudged off target in a different direction, and all four slide into
   register while fading up. Call update() with the FULL accumulated response
   on every chunk; settled characters never re-animate. */
function createShards(root) {
  var textEl = root.querySelector(".ptn-shards__text");
  var sr = root.querySelector(".ptn-shards__sr");
  var shown = "";
  var word = null;

  return {
    update: function (full) {
      if (full.indexOf(shown) !== 0) {
        textEl.textContent = "";
        shown = "";
        word = null;
      }
      var tail = full.slice(shown.length);
      if (!tail) return;
      for (var i = 0; i < tail.length; i++) {
        if (tail[i] === " ") {
          textEl.appendChild(document.createTextNode(" "));
          word = null;
          continue;
        }
        if (!word) {
          word = document.createElement("span");
          word.className = "ptn-shards__word";
          textEl.appendChild(word);
        }
        var ch = document.createElement("span");
        ch.className = "ptn-shards__ch";
        var base = Math.min(i * 9, 180);
        for (var s = 0; s < 4; s++) {
          var copy = document.createElement("i");
          copy.className = "ptn-shards__frag";
          copy.textContent = tail[i];
          copy.style.animationDelay = "calc(" + (base + s * 12) + "ms * var(--ptn-tempo, 1))";
          ch.appendChild(copy);
        }
        word.appendChild(ch);
      }
      shown = full;
      sr.textContent = full;
    },
    restart: function () {
      textEl.textContent = "";
      sr.textContent = "";
      shown = "";
      word = null;
    }
  };
}

var ptnShardsSample =
  "Second crack scattered early, so we dropped the Kenyan batch four degrees sooner.";

document.querySelectorAll(".ptn-shards").forEach(function (root) {
  if (root.dataset.ptnReady) return;
  root.dataset.ptnReady = "1";
  var writer = createShards(root);
  ptnStream(root, function () {
    return root.dataset.ptnSample || ptnShardsSample;
  }, writer);
});
