// INT-07 and R-31: the site sends the CSP and headers in spec section 8.
import { expect, test } from "./fixtures.js";

const CSP =
  "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; " +
  "style-src 'self'; font-src 'self'; img-src 'self'; object-src 'none'; base-uri 'none'; " +
  "form-action 'none'; frame-ancestors 'none'";

const PATHS = ["/", "/worker/python-worker.js", "/pyodide/0.26.4/pyodide.asm.js"];

for (const path of PATHS) {
  test(`${path} carries the security headers`, async ({ request }) => {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers["content-security-policy"]).toBe(CSP);
    expect(headers["referrer-policy"]).toBe("no-referrer");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=()");
  });
}

test("Pyodide files are cached for a year, and the page is not cached", async ({ request }) => {
  for (const name of ["pyodide.mjs", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
    const response = await request.get(`/pyodide/0.26.4/${name}`);
    expect(response.status(), name).toBe(200);
    expect(response.headers()["cache-control"], name).toBe("public, max-age=31536000, immutable");
  }
  const page = await request.get("/");
  expect(page.headers()["cache-control"]).toBe("no-cache");
});

test(".wasm files are served as application/wasm", async ({ request }) => {
  const response = await request.get("/pyodide/0.26.4/pyodide.asm.wasm");
  expect(response.headers()["content-type"]).toBe("application/wasm");
});
