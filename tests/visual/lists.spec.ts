// CU-04 RF-LP-02 RF-LP-04 RF-LP-18 Planillas (/lists): the approved look of the screen, its layers and its states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openLists = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/lists", { mode, ready: "Importaciones anteriores" });

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openLists(page, mode);
    await shot(page, "lists-default");
  });
}

// RF-LP-02, RF-LP-04, RF-LP-18: the files waiting for a parser, at the end of the lists (they scroll).
test("files waiting for a parser", async ({ page }) => {
  await openLists(page);
  const last = isPhone() ? "Precios Bulonera Oeste.xls" : "El lector nuevo no la reconoce";
  await page.getByText(last).first().scrollIntoViewIfNeeded();
  await shot(page, "lists-waiting");
});

test.describe("layers", () => {
  // The import moves a step every 650 ms (listsActions): the page's clock is paused here and moved by
  // hand, so the window is caught always at the same step (3 of 4 done). open() fixes the time; install()
  // before it gives the timers to the test too.
  test("importing", async ({ page }) => {
    await page.clock.install();
    await openLists(page);
    await page.clock.pauseAt(new Date("2026-12-11T10:00:05-03:00"));
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: isPhone() ? "Importar archivo" : "Elegir archivo" }).click();
    await (
      await chooser
    ).setFiles({ name: "lista.xlsx", mimeType: "application/vnd.ms-excel", buffer: Buffer.from("") });
    await page.getByRole("dialog", { name: "Importando" }).waitFor();
    await page.clock.runFor(120 + 650 * 2);
    await page.getByText("1.635 de 2.180").waitFor();
    await shot(page, "lists-importing");
  });

  // On the phone the last import's facts fold under «Última importación».
  test("last import (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await openLists(page);
    await page.getByText(/^Última importación/).click();
    await page.getByText("Los que más subieron").waitFor();
    await shot(page, "lists-last-import");
  });
});

// RF-VP-31: whoever only has «Ver las planillas»: the lists, and nothing to import, download nor compare.
for (const mode of ["light", "dark"] as const) {
  test(`only seeing, ${mode}`, async ({ page }) => {
    await page.addInitScript(() =>
      sessionStorage.setItem(
        "/|mock-permissions",
        JSON.stringify(["lists.view", "sell.charge", "products.view"]),
      ),
    );
    await open(page, "/lists", { mode, ready: "3GE" });
    await shot(page, "lists-only-seeing");
  });
}
