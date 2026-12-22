// Serves dist/ with the headers from vercel.json, so local tests see the real CSP.
// Vite's dev server doesn't send these headers (plan risk 5), so Playwright uses this.
// Usage: node scripts/serve.mjs [folder]   (PORT sets the port, default 4173)
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const folder = path.resolve(root, process.argv[2] ?? "dist");
const port = Number(process.env.PORT ?? 4173);
const host = process.env.HOST ?? "127.0.0.1";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".py": "text/x-python; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
  ".zip": "application/zip",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

// vercel.json "source" patterns here are plain regular expressions over the path,
// such as "/(.*)" and "/pyodide/(.*)", so they are anchored and used as they are.
async function loadRules() {
  try {
    const config = JSON.parse(await readFile(path.join(root, "vercel.json"), "utf8"));
    return (config.headers ?? []).map((rule) => ({
      pattern: new RegExp("^" + rule.source + "$"),
      headers: rule.headers,
    }));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

const rules = await loadRules();

function headersFor(pathname) {
  const out = {};
  for (const rule of rules) {
    if (rule.pattern.test(pathname)) {
      for (const { key, value } of rule.headers) out[key] = value;
    }
  }
  return out;
}

async function resolveFile(pathname) {
  const clean = path.normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, "");
  let full = path.join(folder, clean);
  if (!full.startsWith(folder)) return null;
  try {
    const info = await stat(full);
    if (info.isDirectory()) full = path.join(full, "index.html");
    await stat(full);
    return full;
  } catch {
    return null;
  }
}

const server = http.createServer(async (request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  const headers = headersFor(pathname);
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { ...headers, Allow: "GET, HEAD" }).end();
    return;
  }
  const full = await resolveFile(pathname);
  if (!full) {
    response.writeHead(404, { ...headers, "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
    return;
  }
  const info = await stat(full);
  response.writeHead(200, {
    ...headers,
    "Content-Type": TYPES[path.extname(full)] ?? "application/octet-stream",
    "Content-Length": info.size,
  });
  if (request.method === "HEAD") response.end();
  else createReadStream(full).pipe(response);
});

server.listen(port, host, () => {
  console.log(
    `Serving ${path.relative(root, folder) || "."} at http://${host}:${port}/ with ${rules.length} header rules`,
  );
});
