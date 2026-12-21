// Starts the Python worker when the page opens, runs one program at a time, and
// stops any run that goes past 4.5 seconds by ending the worker and starting a new one
// (R-01, R-02, R-05; spec 4.1). States: "loading", "ready", "running", "restarting", "broken".

export const TIME_LIMIT_MS = 4500;

const TIMEOUT_ERROR = { type: "Timeout", message: "", line: null, rule: "timeout", detail: {}, text: null };

export function createRunner({
  workerUrl,
  onState = () => {},
  createWorker = defaultWorker,
  timeLimit = TIME_LIMIT_MS,
} = {}) {
  let worker = null;
  let state = "loading";
  let current = null;
  let nextId = 1;

  function setState(next) {
    state = next;
    onState(next);
  }

  function start(loadingState) {
    setState(loadingState);
    worker = createWorker(workerUrl);
    worker.addEventListener("message", (event) => handle(event.data));
    worker.addEventListener("error", () => setState("broken"));
  }

  function handle(message) {
    const mine = current && message.id === current.id;
    if (message.type === "ready") setState("ready");
    else if (message.type === "load-error") setState("broken");
    else if (message.type === "started" && mine) current.timer = setTimeout(stop, timeLimit);
    else if (message.type === "result" && mine) finish(message.result);
    else if (message.type === "failed" && mine) finish(failedResult(current.kind, message.message));
  }

  function finish(result) {
    clearTimeout(current.timer);
    const { resolve } = current;
    current = null;
    setState("ready");
    resolve(result);
  }

  // The time limit covers a whole Check, across all its answer sets.
  function stop() {
    const { resolve, kind } = current;
    current = null;
    worker.terminate();
    start("restarting");
    resolve(
      kind === "check"
        ? { passed: false, timedOut: true, error: TIMEOUT_ERROR, sets: [] }
        : { lines: [], transcript: [], timedOut: true, error: TIMEOUT_ERROR },
    );
  }

  function send(kind, payload) {
    if (state !== "ready") return Promise.reject(new Error(`Python is ${state}`));
    const id = nextId++;
    return new Promise((resolve) => {
      current = { id, kind, resolve, timer: null };
      setState("running");
      worker.postMessage({ type: kind, id, ...payload });
    });
  }

  start("loading");

  return {
    run: (code, answers) => send("run", { code, answers }),
    check: (code, sets) => send("check", { code, sets }),
    get state() {
      return state;
    },
  };
}

function failedResult(kind, message) {
  const error = { type: "Error", message, line: null, rule: "debug-first", detail: {}, text: message };
  return kind === "check" ? { passed: false, error, sets: [] } : { lines: [], transcript: [], error };
}

function defaultWorker(url) {
  return new Worker(url, { type: "module" });
}
