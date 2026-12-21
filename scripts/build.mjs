// Copies game/ to dist/ and prints a size report, raw and gzipped (INT-01).
import { cp, readdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const game = path.join(root, "game");
const dist = path.join(root, "dist");

try {
  await stat(path.join(game, "pyodide"));
} catch {
  console.error("game/pyodide/ is missing. Run npm install first, which copies it in.");
  process.exit(1);
}

await rm(dist, { recursive: true, force: true });
await cp(game, dist, { recursive: true });

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

const kb = (n) => (n / 1024).toFixed(1).padStart(9);
const rows = [];
for (const full of await walk(dist)) {
  const bytes = await readFile(full);
  rows.push({ name: path.relative(dist, full), raw: bytes.length, gzip: gzipSync(bytes, { level: 9 }).length });
}
rows.sort((a, b) => b.raw - a.raw);

const sum = (list, key) => list.reduce((total, row) => total + row[key], 0);
const pyodide = rows.filter((row) => row.name.startsWith("pyodide" + path.sep));
const game_files = rows.filter((row) => !row.name.startsWith("pyodide" + path.sep));

console.log("\nSize report for dist/ (KB)");
console.log("     raw     gzip  file");
for (const row of rows) console.log(`${kb(row.raw)}${kb(row.gzip)}  ${row.name}`);
console.log("");
console.log(`${kb(sum(pyodide, "raw"))}${kb(sum(pyodide, "gzip"))}  Pyodide total (${pyodide.length} files)`);
console.log(`${kb(sum(game_files, "raw"))}${kb(sum(game_files, "gzip"))}  Game total (${game_files.length} files)`);
console.log(`${kb(sum(rows, "raw"))}${kb(sum(rows, "gzip"))}  Everything`);
