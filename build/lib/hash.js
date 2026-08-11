"use strict";

const crypto = require("crypto");

function contentHash(content) {
  return crypto.createHash("sha256").update(content).digest("hex").slice(0, 8);
}

/** "site.css" + content → "site.3fa09c12.css" */
function hashedName(name, content) {
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return `${name}.${contentHash(content)}`;
  return `${name.slice(0, dot)}.${contentHash(content)}${name.slice(dot)}`;
}

function cspHash(content) {
  return "sha256-" + crypto.createHash("sha256").update(content).digest("base64");
}

module.exports = { contentHash, hashedName, cspHash };
