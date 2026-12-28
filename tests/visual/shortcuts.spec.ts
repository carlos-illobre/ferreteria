// CU-24 (P-25) Atajos de teclado (/shortcuts): the approved look of the screen and its states, on the computer; the
// phone only says it is for the computer (RF-TE-01).
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openShortcuts = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/shortcuts", { mode, ready: isPhone() ? "Los atajos son para la computadora" : "Cobrar" });

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openShortcuts(page, mode);
    await shot(page, "shortcuts-default");
  });
}

test.describe("states", () => {
  test.beforeEach(({ page }) => {
    test.skip(isPhone());
    return openShortcuts(page);
  });
  const ask = (page: Page): Promise<void> =>
    page.getByRole("button", { name: "Cambiar la tecla de «Cantidad del renglón»" }).click();

  test("waiting for the key, and why one does not stay", async ({ page }) => {
    await ask(page);
    await shot(page, "shortcuts-waiting");
    await page.keyboard.press("Alt+d");
    await shot(page, "shortcuts-browser-key");
  });

  test("another action's key, both changed, and back to how it comes", async ({ page }) => {
    await ask(page);
    await page.keyboard.press("Alt+g");
    await shot(page, "shortcuts-taken-key");
    await page.getByRole("button", { name: "Cambiarlas de lugar" }).click();
    await shot(page, "shortcuts-changed");
    await page.getByRole("button", { name: "Volver todo a como viene" }).click();
    await shot(page, "shortcuts-as-it-comes");
  });

  test("nothing found", async ({ page }) => {
    await page.getByRole("searchbox").fill("nada así");
    await shot(page, "shortcuts-nothing-found");
  });
});
