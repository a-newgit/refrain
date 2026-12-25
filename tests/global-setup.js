"use strict";

const { execFileSync } = require("child_process");
const path = require("path");

/* Build once before the suite; the webServer only serves dist/. */
module.exports = async () => {
  execFileSync("node", [path.join(__dirname, "..", "build", "build.js")], {
    stdio: "inherit",
    // The shared site bar is drawn from its saved copy, not the network, so
    // screenshots do not change when the main site's menu does.
    env: { ...process.env, SITE_BAR_OFFLINE: "1" },
  });
};
