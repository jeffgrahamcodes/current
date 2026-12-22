// @ts-check
// The Python worker: loads Pyodide and checker.py from the game's own site and runs
// student code, so the page's main thread never runs Python (R-04). Messages: spec 4.1.
import { loadPyodide } from "../pyodide/0.26.4/pyodide.mjs";

const PYODIDE_URL = new URL("../pyodide/0.26.4/", import.meta.url).href;
const CHECKER_URL = new URL("../checker/checker.py", import.meta.url);
const CHECKER_DIR = "/home/pyodide/current";

async function start() {
  const [pyodide, source] = await Promise.all([
    loadPyodide({ indexURL: PYODIDE_URL }),
    fetch(CHECKER_URL).then((response) => {
      if (!response.ok) throw new Error(`checker.py: ${response.status}`);
      return response.text();
    }),
  ]);
  pyodide.FS.mkdirTree(CHECKER_DIR);
  pyodide.FS.writeFile(`${CHECKER_DIR}/checker.py`, source);
  pyodide.runPython(`import sys\nsys.path.insert(0, "${CHECKER_DIR}")`);
  return pyodide.pyimport("checker");
}

const ready = start();

ready.then(
  () => postMessage({ type: "ready" }),
  (error) => {
    console.error("Python didn't start:", error);
    postMessage({ type: "load-error", message: String(error) });
  },
);

addEventListener("message", async (event) => {
  const { type, id } = event.data;
  const checker = await ready;
  postMessage({ type: "started", id });
  try {
    let json;
    if (type === "run") json = checker.run_student(event.data.code, JSON.stringify(event.data.answers));
    else if (type === "check") json = checker.check_student(event.data.code, JSON.stringify(event.data.sets));
    else throw new Error(`Unknown message type: ${type}`);
    postMessage({ type: "result", id, result: JSON.parse(json) });
  } catch (error) {
    console.error("The checker stopped:", error);
    postMessage({ type: "failed", id, message: String(error) });
  }
});
