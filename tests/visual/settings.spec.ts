// CU-02 Configuración (/settings): the approved look of the screen and its states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openSettings = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/settings", { mode, ready: "Cómo se ve" });

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openSettings(page, mode);
    await shot(page, "settings-default");
  });
}

test.describe("states", () => {
  test.beforeEach(({ page }) => {
    test.skip(isPhone());
    return openSettings(page);
  });

  // The whole app takes the chosen palette at once.
  test("another palette", async ({ page }) => {
    await page.getByRole("radio", { name: /Bosque/ }).click();
    await shot(page, "settings-palette");
  });
});
