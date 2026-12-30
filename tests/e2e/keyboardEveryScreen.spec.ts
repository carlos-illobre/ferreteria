// RF-TE-02, RF-TE-08, RF-TE-38, CU-24: on every screen, every box is reached with Tab; everything, with the arrows
// (arrowsReach.spec.ts). Where there is no box, and without the arrows, Tab is the browser's and gets to everything. A new screen that is not here fails too.
import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { missedByTab, watchReach } from "./keyboardReach";
import { elsewhere, frameless, go, screens, windows } from "./keyboardScreens";
import { tabThrough, walkBoxes } from "./keyboardWalks";

test("every screen of the application is here", () => {
  const folder = "src/frontend/app/routes";
  const files = readdirSync(folder).map((file) => readFileSync(`${folder}/${file}`, "utf8"));
  const routes = files.flatMap((text) => /path: "([^"]+)"/.exec(text)?.[1] ?? []);
  const here = [...Object.keys(screens), ...Object.keys(frameless), ...elsewhere];
  expect(here.sort()).toEqual(routes.sort());
});

for (const route of Object.keys(screens)) {
  test(`${route}: Tab gets to every box`, async ({ page }) => {
    await go(page, route);
    // The computer's screen never goes past the window without scrolling somewhere: what is below would be out of reach.
    // Asked again until the cards have come in: while they do, they are a little bigger.
    const cut = (): Promise<number> =>
      page.locator("[data-screen]").evaluate((screen) => screen.scrollHeight - screen.clientHeight);
    await expect.poll(cut).toBeLessThanOrEqual(1);
    await walkBoxes(page);
  });
}

for (const [route, ready] of Object.entries(frameless)) {
  test(`${route}: Tab gets to everything that can be clicked`, async ({ page }) => {
    await watchReach(page);
    await page.goto(route);
    await page.getByText(ready).first().waitFor();
    await tabThrough(page);
    expect(await missedByTab(page)).toEqual([]);
  });
}

// RF-TE-08: a window of each kind, opened with the keyboard: Tab goes round inside.
for (const [route, button] of windows) {
  test(`${route}, «${button}»: Tab gets to every box of the window`, async ({ page }) => {
    await go(page, route);
    await page.getByRole("button", { name: button }).focus();
    await page.keyboard.press("Enter");
    const window = page.getByRole("dialog");
    await window.waitFor();
    // It puts the cursor in its place a moment after it opens.
    await page.waitForTimeout(300);
    await walkBoxes(page);
    expect(await window.evaluate((one) => one.contains(document.activeElement))).toBe(true);
  });
}
