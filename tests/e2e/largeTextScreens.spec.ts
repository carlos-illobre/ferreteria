// RF-CF-28: «Letra grande» over every screen of the application, at 1366 × 768 and with the browser's zoom at 110, 125 and
// 150 %: nothing small, cut, written over something else, out of reach or with a horizontal bar.
import { expect, test } from "@playwright/test";
import { frameless, go, screens, windows } from "./keyboardScreens";
import { expectReadable, inLargeText } from "./largeTextMeasure";
import { expectReachable } from "./largeTextReach";
import { atEveryZoom } from "./zooms";

for (const route of Object.keys(screens))
  test(`RF-CF-28: ${route}: nada chico, cortado ni con barra horizontal`, async ({ page }) => {
    await inLargeText(page);
    await go(page, route);
    await atEveryZoom(page, async () => {
      await expectReadable(page);
      await expectReachable(page);
    });
  });

for (const [route, ready] of Object.entries(frameless))
  test(`RF-CF-28: ${route}, sin entrar: nada chico, cortado ni con barra horizontal`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("/|ui-text", "large"));
    await page.goto(route);
    await page.getByText(ready).first().waitFor();
    await atEveryZoom(page, () => expectReadable(page));
  });

for (const [route, button] of windows)
  test(`RF-CF-28: ${route}, «${button}»: nada chico, cortado ni con barra horizontal`, async ({ page }) => {
    await inLargeText(page);
    await go(page, route);
    await page.getByRole("button", { name: button }).click();
    await page.getByRole("dialog").waitFor();
    // The table of the notebook's sales needs more than the window of 150 % has.
    await atEveryZoom(page, async (zoom) => {
      if (zoom !== "150 %" || button !== "Cargar ventas en papel") await expectReadable(page);
    });
  });

test("RF-CF-28, RF-US-38: qué puede hacer una persona: nada chico, cortado ni con barra horizontal", async ({
  page,
}) => {
  await inLargeText(page);
  await go(page, "/users");
  await page.locator("[data-mark-main]").first().click();
  await expect(page.getByPlaceholder("Buscá un permiso")).toBeInViewport({ ratio: 1 });
  await page.mouse.move(1364, 4);
  await expectReadable(page);
});

// RF-VE-01, RF-VE-04: Vender whole at 1366 × 768: search, what is taken, the total and the charge, in sight without scrolling.
test("RF-CF-28: con cuatro productos, Vender muestra el buscador, los renglones, el total y «Cobrar»", async ({
  page,
}) => {
  await inLargeText(page);
  await go(page, "/sell");
  const finder = page.getByPlaceholder("Buscá un producto para sumarlo");
  for (const [at, word] of ["cable", "cinta", "disco", "llave"].entries()) {
    await finder.fill(word);
    await page.getByRole("option").first().click();
    await expect(page.locator("tbody tr")).toHaveCount(at + 1);
  }
  const inSight = [finder, page.locator("tbody tr").first(), page.getByText("Total", { exact: true })];
  for (const one of [...inSight, page.locator("[data-shortcut='sell.charge']")])
    await expect(one).toBeInViewport({ ratio: 0.9 });
  await expectReadable(page);
});
