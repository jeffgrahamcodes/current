// Shared guards for every end-to-end test.
// Each test fails on any console error (INT-08, R-40) and on any request that leaves
// the site or isn't a GET (INT-07, R-30). Each test starts in a fresh browser context,
// so storage starts clean, and storage is cleared again at the end.
import { test as base, expect } from "@playwright/test";

export { expect };

export const test = base.extend({
  guard: [
    async ({ context, baseURL }, use) => {
      const origin = new URL(baseURL).origin;
      const guard = { requests: [], badRequests: [], consoleErrors: [], contexts: [context] };

      // Puts the same guards on a second browser profile, such as one made for a restore test.
      guard.watch = (other) => {
        guard.contexts.push(other);
        watch(other);
        return other;
      };

      const watch = (target) => {
        target.on("request", (request) => {
          const url = new URL(request.url());
          guard.requests.push(request.url());
          if (url.protocol === "data:" || url.protocol === "blob:") return;
          if (url.origin !== origin || request.method() !== "GET") {
            guard.badRequests.push(`${request.method()} ${request.url()}`);
          }
        });
        target.on("console", (message) => {
          if (message.type() === "error") guard.consoleErrors.push(message.text());
        });
        target.on("weberror", (error) => {
          guard.consoleErrors.push(String(error.error()));
        });
      };
      watch(context);

      await use(guard);

      for (const page of guard.contexts.flatMap((c) => c.pages())) {
        try {
          if (new URL(page.url()).origin === origin) {
            await page.evaluate(() => window.localStorage.clear());
          }
        } catch {
          // The page may be closed or mid-navigation. A fresh context starts clean anyway.
        }
      }
      expect(guard.badRequests, "requests that left the site or were not GET").toEqual([]);
      expect(guard.consoleErrors, "console errors").toEqual([]);
    },
    { auto: true },
  ],
});
