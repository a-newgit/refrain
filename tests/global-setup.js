"use strict";

const { execFileSync } = require("child_process");
const path = require("path");

/* Build once before the suite; the webServer only serves dist/. */
module.exports = async () => {
  execFileSync("node", [path.join(__dirname, "..", "build", "build.js")], { stdio: "inherit" });
};
