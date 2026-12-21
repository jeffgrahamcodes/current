// Copies the Pyodide runtime from node_modules/pyodide into game/pyodide/<version>/.
// Runs after npm install, so the runtime files never need to be committed.
import { cp, mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "node_modules", "pyodide");
const { version } = JSON.parse(await readFile(path.join(source, "package.json"), "utf8"));
const target = path.join(root, "game", "pyodide", version);

// The module worker loads pyodide.mjs, which loads the rest from the same folder.
const FILES = [
  "pyodide.mjs",
  "pyodide.mjs.map",
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
];

await rm(path.join(root, "game", "pyodide"), { recursive: true, force: true });
await mkdir(target, { recursive: true });
for (const name of FILES) {
  await cp(path.join(source, name), path.join(target, name));
}
console.log(`Copied Pyodide ${version} to game/pyodide/${version}/`);
