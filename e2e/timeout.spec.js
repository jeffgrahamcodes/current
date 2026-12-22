// INT-02: code that loops forever stops within 5 seconds, and the page stays usable.
import { expect, test } from "./fixtures.js";
import {
  answersBox,
  keeperBox,
  openCheckpoint,
  outputPanel,
  readStopwatch,
  startStopwatch,
  writeCode,
} from "./helpers.js";

const TIMEOUT_LINE = "I stopped your code after about 5 seconds.";

test.beforeEach(async ({ page }) => {
  await openCheckpoint(page);
  await writeCode(page, ["while True:", "    pass"]);
});

test("an endless loop through Try stops within 5 seconds (R-05)", async ({ page }) => {
  await startStopwatch(page, TIMEOUT_LINE);
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(keeperBox(page)).toContainText(TIMEOUT_LINE, { timeout: 6_000 });
  const ms = await readStopwatch(page);
  console.log(`Try: click to Keeper's timeout line in ${Math.round(ms)} ms`);
  expect(ms).toBeLessThan(5_000);
});

test("an endless loop through Check, with three answer sets, stops within 5 seconds (R-05)", async ({ page }) => {
  await startStopwatch(page, TIMEOUT_LINE);
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(keeperBox(page)).toContainText(TIMEOUT_LINE, { timeout: 6_000 });
  const ms = await readStopwatch(page);
  console.log(`Check: click to Keeper's timeout line in ${Math.round(ms)} ms`);
  expect(ms).toBeLessThan(5_000);
});

test("during the run, typing in the Answers box works and Tab moves focus (R-05)", async ({ page }) => {
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-python", "running");

  await answersBox(page).click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("typed during the run");
  await expect(answersBox(page)).toHaveValue("typed during the run");
  await page.keyboard.press("Tab");
  await expect(answersBox(page)).not.toBeFocused();
  expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);

  await expect(page.locator("html")).toHaveAttribute("data-python", "running");
  await expect(keeperBox(page)).toContainText(TIMEOUT_LINE, { timeout: 6_000 });
});

test("after the stop, buttons read Python is restarting, then a normal run works (R-05, risk 2)", async ({ page }) => {
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(keeperBox(page)).toContainText(TIMEOUT_LINE, { timeout: 6_000 });
  const stopped = Date.now();
  await expect(page.getByRole("button", { name: "Python is restarting" }).first()).toBeDisabled();

  await expect(page.getByRole("button", { name: "Try", exact: true })).toBeEnabled({ timeout: 60_000 });
  const restartMs = Date.now() - stopped;
  test.info().annotations.push({ type: "restart time", description: `${restartMs} ms` });
  console.log(`Python restart time after a timeout: ${restartMs} ms`);

  await writeCode(page, ['print("back again")']);
  await page.getByRole("button", { name: "Try", exact: true }).click();
  await expect(outputPanel(page)).toHaveText("back again");
});
