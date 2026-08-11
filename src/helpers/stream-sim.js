/* ptnStream(root, text, consumer) — demo driver that feeds a growing
   string to consumer.update(fullText) in small word chunks, holds on the
   finished text, then restarts. Replace this with your real stream: call
   consumer.update() with the accumulated response on every chunk.
   Requires ptnTicker. Honors ptn:restart events dispatched on root. */
function ptnStream(root, text, consumer) {
  var words = text.split(" ");
  var at = 0;
  var holdUntil = 0;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");

  if (reduced.matches) {
    consumer.update(text);
    return;
  }
  reduced.addEventListener("change", function () {
    if (reduced.matches) {
      at = words.length;
      consumer.update(text);
    }
  });

  function tempo() {
    var t = parseFloat(getComputedStyle(root).getPropertyValue("--ptn-tempo"));
    return isFinite(t) && t > 0 ? t : 1;
  }

  ptnTicker(root, 110, function (now) {
    if (now < holdUntil) return;
    if (at >= words.length) {
      at = 0;
      if (consumer.restart) consumer.restart();
      consumer.update("");
      return;
    }
    at += at === 0 ? 1 : 1 + Math.floor(Math.random() * 2);
    if (at > words.length) at = words.length;
    consumer.update(words.slice(0, at).join(" "));
    if (at === words.length) holdUntil = now + 2600 * tempo();
  });

  root.addEventListener("ptn:restart", function () {
    at = 0;
    holdUntil = 0;
    if (consumer.restart) consumer.restart();
    consumer.update("");
  });
}
