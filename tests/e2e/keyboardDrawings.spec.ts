// RF-TE-37 (S11 NEW-10): what the keyboard draws comes in a file of its own with the first key pressed.
import { expect, type Page, test } from "@playwright/test";
import { openKeyboard } from "./shortcutsPage";

const diagnose = (page: Page): Promise<unknown> =>
  page.evaluate(async () => {
    const links = [...document.querySelectorAll<HTMLLinkElement>("link[href*=KeyboardDrawings]")];
    const js = links.find(({ href }) => href.endsWith(".js"))?.href ?? "";
    const tried = await Promise.race([
      import(js).then(
        () => "ok",
        (error: unknown) => String(error),
      ),
      new Promise((resolve) => setTimeout(() => resolve("PENDING"), 1500)),
    ]);
    const asked = performance.getEntriesByType("resource").filter(({ name }) => name.includes("Drawings"));
    return {
      links: links.map(({ rel, href, sheet }) => [rel, href.slice(-20), sheet !== null]),
      asked: asked.map(({ name, startTime, duration }) => [name.slice(-20), startTime, duration]),
      letters: document.querySelectorAll("[data-shortcut-letter]").length,
      tried,
      focus: document.activeElement?.outerHTML.slice(0, 80),
    };
  });

test("what the keyboard draws is asked for again if it could not be loaded", async ({ page }) => {
  let isDown = true;
  // It fails a moment later, as a connection does.
  await page.route("**/KeyboardDrawings-*.js", async (route) => {
    if (!isDown) return route.continue();
    await new Promise((resolve) => setTimeout(resolve, 20));
    return route.abort();
  });
  await openKeyboard(page, "/sell");
  await page.keyboard.press("Alt+b");
  await page.waitForTimeout(400);
  isDown = false;
  await page.keyboard.down("Alt");
  await page.waitForTimeout(1500);
  console.log("DIAG", JSON.stringify(await diagnose(page)));
  await expect(page.locator("[data-shortcut-letter]").first()).toBeVisible();
  await page.keyboard.up("Alt");
});
