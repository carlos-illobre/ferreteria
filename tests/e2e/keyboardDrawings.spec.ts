// RF-TE-37 (S11 NEW-10): what the keyboard draws comes in a file of its own with the first key pressed.
import { expect, test } from "@playwright/test";
import { openKeyboard } from "./shortcutsPage";

test("what the keyboard draws is asked for again if it could not be loaded", async ({ page }) => {
  let isDown = true;
  // Some browsers never ask again for an address that failed, CI's among them: here it goes on failing in all of them.
  await page.route("**/KeyboardDrawings-*.js*", async (route) => {
    if (!isDown && route.request().url().includes("?")) return route.continue();
    await new Promise((resolve) => setTimeout(resolve, 20));
    return route.abort();
  });
  await openKeyboard(page, "/sell");
  await page.keyboard.press("Alt+b");
  await page.waitForTimeout(400);
  isDown = false;
  await page.keyboard.down("Alt");
  await expect(page.locator("[data-shortcut-letter]").first()).toBeVisible();
  await page.keyboard.up("Alt");
});
