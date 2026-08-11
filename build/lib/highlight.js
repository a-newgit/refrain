"use strict";

/* Build-time syntax highlighter for exactly the three languages our own
   snippets use: HTML (with embedded <style>/<script> regions), CSS, JS.
   Emits <span class="tok-*"> markup. Small on purpose — the corpus is our
   own uniformly-styled code, not arbitrary input. */

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function span(cls, text) {
  return `<span class="tok-${cls}">${escapeHtml(text)}</span>`;
}

const JS_KEYWORDS = new Set(
  ("var let const function return if else for while do switch case break continue new delete typeof instanceof in of " +
   "this null undefined true false class extends super try catch finally throw async await yield void default").split(" ")
);

function highlightJS(src) {
  let out = "";
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    const two = src.slice(i, i + 2);
    if (two === "//") {
      let j = src.indexOf("\n", i);
      if (j === -1) j = n;
      out += span("comment", src.slice(i, j));
      i = j;
    } else if (two === "/*") {
      let j = src.indexOf("*/", i + 2);
      j = j === -1 ? n : j + 2;
      out += span("comment", src.slice(i, j));
      i = j;
    } else if (ch === '"' || ch === "'" || ch === "`") {
      let j = i + 1;
      while (j < n && src[j] !== ch) {
        if (src[j] === "\\") j++;
        if (ch === "`" || src[j] !== "\n") j++;
        else break;
      }
      out += span("string", src.slice(i, Math.min(j + 1, n)));
      i = Math.min(j + 1, n);
    } else if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(src[i + 1] || ""))) {
      let j = i;
      while (j < n && /[0-9a-fA-FxX.eE+-]/.test(src[j])) {
        if ((src[j] === "+" || src[j] === "-") && !/[eE]/.test(src[j - 1])) break;
        j++;
      }
      out += span("number", src.slice(i, j));
      i = j;
    } else if (/[A-Za-z_$]/.test(ch)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_$]/.test(src[j])) j++;
      const word = src.slice(i, j);
      out += JS_KEYWORDS.has(word) ? span("keyword", word) : escapeHtml(word);
      i = j;
    } else if (/[{}()[\];,.:=<>!+\-*/%&|?^~]/.test(ch)) {
      out += span("punct", ch);
      i++;
    } else {
      out += escapeHtml(ch);
      i++;
    }
  }
  return out;
}

function highlightCSS(src) {
  let out = "";
  let i = 0;
  const n = src.length;
  let inBlock = false;
  while (i < n) {
    const ch = src[i];
    if (src.slice(i, i + 2) === "/*") {
      let j = src.indexOf("*/", i + 2);
      j = j === -1 ? n : j + 2;
      out += span("comment", src.slice(i, j));
      i = j;
    } else if (ch === '"' || ch === "'") {
      let j = src.indexOf(ch, i + 1);
      j = j === -1 ? n : j + 1;
      out += span("string", src.slice(i, j));
      i = j;
    } else if (ch === "@") {
      let j = i + 1;
      while (j < n && /[a-z-]/.test(src[j])) j++;
      out += span("keyword", src.slice(i, j));
      i = j;
    } else if (ch === "{") {
      inBlock = true;
      out += span("punct", ch);
      i++;
    } else if (ch === "}") {
      inBlock = false;
      out += span("punct", ch);
      i++;
    } else if (inBlock && /[a-zA-Z-]/.test(ch)) {
      let j = i;
      while (j < n && /[a-zA-Z0-9-]/.test(src[j])) j++;
      // property name if the next non-space char is ":"
      let k = j;
      while (k < n && src[k] === " ") k++;
      const word = src.slice(i, j);
      out += src[k] === ":" ? span("prop", word) : escapeHtml(word);
      i = j;
    } else if (!inBlock && /[a-zA-Z.#:\[\]*&>~^-]/.test(ch)) {
      let j = i;
      while (j < n && !/[{,\/\n]/.test(src[j])) j++;
      out += span("tag", src.slice(i, j));
      i = j;
    } else if (/[0-9]/.test(ch) || (ch === "-" && /[0-9.]/.test(src[i + 1] || ""))) {
      let j = i + 1;
      while (j < n && /[0-9a-z.%]/.test(src[j])) j++;
      out += span("number", src.slice(i, j));
      i = j;
    } else if (/[:;,()]/.test(ch)) {
      out += span("punct", ch);
      i++;
    } else {
      out += escapeHtml(ch);
      i++;
    }
  }
  return out;
}

function highlightHTML(src) {
  let out = "";
  let i = 0;
  const n = src.length;
  while (i < n) {
    if (src.slice(i, i + 4) === "<!--") {
      let j = src.indexOf("-->", i + 4);
      j = j === -1 ? n : j + 3;
      out += span("comment", src.slice(i, j));
      i = j;
    } else if (src[i] === "<") {
      const close = src.indexOf(">", i);
      if (close === -1) {
        out += escapeHtml(src.slice(i));
        break;
      }
      const rawTag = src.slice(i, close + 1);
      const nameMatch = rawTag.match(/^<\/?([a-zA-Z][a-zA-Z0-9-]*)/);
      const tagName = nameMatch ? nameMatch[1].toLowerCase() : "";
      out += highlightTag(rawTag);
      i = close + 1;

      if (tagName === "style" && !rawTag.startsWith("</")) {
        const end = src.indexOf("</style", i);
        const stop = end === -1 ? n : end;
        out += highlightCSS(src.slice(i, stop));
        i = stop;
      } else if (tagName === "script" && !rawTag.startsWith("</")) {
        const end = src.indexOf("</script", i);
        const stop = end === -1 ? n : end;
        out += highlightJS(src.slice(i, stop));
        i = stop;
      }
    } else {
      let j = src.indexOf("<", i);
      if (j === -1) j = n;
      out += escapeHtml(src.slice(i, j));
      i = j;
    }
  }
  return out;
}

function highlightTag(rawTag) {
  let out = "";
  const m = rawTag.match(/^(<\/?)([a-zA-Z][a-zA-Z0-9-]*)/);
  if (!m) return escapeHtml(rawTag);
  out += span("punct", m[1]) + span("tag", m[2]);
  let rest = rawTag.slice(m[0].length);
  const attrRe = /([a-zA-Z-:]+)(=("[^"]*"|'[^']*'|[^\s>]+))?|(\/?>)|(\s+)/g;
  let match;
  let last = 0;
  while ((match = attrRe.exec(rest)) !== null) {
    if (match.index > last) out += escapeHtml(rest.slice(last, match.index));
    last = attrRe.lastIndex;
    if (match[5]) out += match[5];
    else if (match[4]) out += span("punct", match[4]);
    else {
      out += span("attr", match[1]);
      if (match[2]) out += span("punct", "=") + span("string", match[3]);
    }
  }
  if (last < rest.length) out += escapeHtml(rest.slice(last));
  return out;
}

function highlight(src, lang) {
  if (lang === "css") return highlightCSS(src);
  if (lang === "js") return highlightJS(src);
  return highlightHTML(src);
}

module.exports = { highlight };
