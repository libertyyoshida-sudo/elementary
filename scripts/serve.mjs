// Tiny static server for local testing (fetch does not work on file://). Usage: npm start [port]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = +(process.argv[2] || process.env.PORT || 3000);
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".md": "text/plain" };

http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let file = path.normalize(path.join(root, url.endsWith("/") ? url + "index.html" : url));
  if (!file.startsWith(path.normalize(root)) || /(^|[\\/])(\.|node_modules)/.test(path.relative(root, file))) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, { "Content-Type": (types[path.extname(file)] || "application/octet-stream") + "; charset=utf-8", "Cache-Control": "no-store" }).end(body);
  });
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}/  (spike: http://localhost:${port}/spike/neon.html)`));
