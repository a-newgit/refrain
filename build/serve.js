#!/usr/bin/env node
"use strict";

/* Refrain dev server — stdlib only. Serves dist/, watches src/ + build/,
   rebuilds on change, live-reloads via SSE. `--no-watch` = plain static
   server (used by tests). */

const http = require("http");
const fs = require("fs");
const path = require("path");
const { fork } = require("child_process");

const ROOT = path.join(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const PORT = Number(process.env.PORT || 4173);
const WATCH = !process.argv.includes("--no-watch");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};

const RELOAD_CLIENT = `<script>new EventSource("/__reload").onmessage=function(){location.reload()};</script>`;

const sseClients = new Set();

const server = http.createServer((req, res) => {
  let url;
  try {
    url = decodeURIComponent(req.url.split("?")[0]);
  } catch (e) {
    res.writeHead(400).end("bad request");
    return;
  }

  if (WATCH && url === "/__reload") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.write("\n");
    sseClients.add(res);
    req.on("close", () => sseClients.delete(res));
    return;
  }

  let filePath = path.normalize(path.join(DIST, url));
  if (filePath !== DIST && !filePath.startsWith(DIST + path.sep)) {
    res.writeHead(403).end("forbidden");
    return;
  }
  if (url.endsWith("/")) filePath = path.join(filePath, "index.html");

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    const notFound = path.join(DIST, "404.html");
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end(fs.existsSync(notFound) ? fs.readFileSync(notFound, "utf8") : "not found");
    return;
  }

  const ext = path.extname(filePath);
  let body = fs.readFileSync(filePath);
  if (WATCH && ext === ".html") {
    body = Buffer.from(body.toString("utf8").replace("</body>", RELOAD_CLIENT + "</body>"));
  }
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  res.end(body);
});

function rebuild(onDone) {
  const child = fork(path.join(__dirname, "build.js"), [], { stdio: "inherit" });
  child.on("exit", (code) => onDone(code === 0));
}

server.listen(PORT, () => {
  console.log(`refrain: serving dist/ at http://localhost:${PORT}${WATCH ? " (watching)" : ""}`);
  if (!WATCH) return;

  rebuild(() => {});

  let timer = null;
  const trigger = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      rebuild((ok) => {
        if (ok) for (const client of sseClients) client.write("data: reload\n\n");
      });
    }, 120);
  };

  for (const dir of ["src", "build"]) {
    fs.watch(path.join(ROOT, dir), { recursive: true }, trigger);
  }
});
