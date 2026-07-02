import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import http from "node:http";

const root = resolve("dist");
const routes = [
  "/",
  "/login",
  "/register",
  "/blog",
  "/profile-complete",
  "/app/dashboard",
  "/app/path",
  "/app/tests",
  "/app/exams",
  "/app/exam/konukazan-lgs-smoke",
  "/app/exam/konukazan-lgs-smoke/result",
  "/app/exam/konukazan-lgs-smoke/leaderboard",
  "/app/videos",
  "/app/league",
  "/app/wrongs",
  "/app/notes",
  "/app/coach",
  "/app/profile",
  "/app/plus",
  "/app/stats",
  "/app/reports",
  "/app/shop",
];

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

function sendFile(response, filePath) {
  response.writeHead(200, { "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream" });
  createReadStream(filePath).pipe(response);
}

const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent((request.url || "/").split("?")[0]);
  let filePath = resolve(join(root, pathname));
  if (!filePath.startsWith(root)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) filePath = join(root, "index.html");
  sendFile(response, filePath);
});

function get(pathname) {
  return new Promise((resolveRequest, rejectRequest) => {
    const request = http.get({ hostname: "127.0.0.1", port: 4173, path: pathname, timeout: 5000 }, (response) => {
      let size = 0;
      response.on("data", (chunk) => {
        size += chunk.length;
      });
      response.on("end", () => resolveRequest({ status: response.statusCode, size }));
    });
    request.on("timeout", () => {
      request.destroy(new Error("Timeout"));
    });
    request.on("error", rejectRequest);
  });
}

server.listen(4173, "127.0.0.1", async () => {
  try {
    for (const route of routes) {
      const result = await get(route);
      console.log(`${route} => ${result.status} ${result.size}`);
      if (result.status !== 200 || result.size < 1000) process.exitCode = 1;
    }
  } finally {
    server.close();
  }
});
