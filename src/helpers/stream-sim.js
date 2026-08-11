/* ptnStream(root, text, consumer) — demo driver that feeds a growing
   string to consumer.update(fullText) in small word chunks, holds on the
   finished text, then restarts. `text` may be a string or a function
   (re-read on every cycle and on ptn:restart). Replace this with your real
   stream: call consumer.update() with the accumulated response per chunk.
   Requires ptnTicker. */
function ptnStream(root, text, consumer) {
  var textOf = typeof text === "function" ? text : function () { return text; };
  var words = textOf().split(" ");
  var at = 0;
  var holdUntil = 0;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  if (reduced.matches) {
    consumer.update(textOf());
    return;
  }
  reduced.addEventListener("change", function () {
    if (reduced.matches) {
      at = words.length;
      consumer.update(words.join(" "));
    }
  });

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  function reset() {
    words = textOf().split(" ");
    at = 0;
    holdUntil = 0;
    if (consumer.restart) consumer.restart();
    consumer.update("");
  }

  ptnTicker(root, 240, function (now) {
    if (now < holdUntil) return;
    if (at >= words.length) {
      reset();
      return;
    }
    at += 1;
    consumer.update(words.slice(0, at).join(" "));
    if (at === words.length) holdUntil = now + 2600 * tempo();
  });

  root.addEventListener("ptn:restart", reset);
}
