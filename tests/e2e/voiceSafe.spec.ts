// CU-06 RF-VE-21: what a microphone must never do on the computer: start by itself, lose what a barcode reader types, or be offered where
// the site forbids it. With a made-up dictation (fakeDictation.ts).
import { expect, type Locator, type Page, test } from "@playwright/test";
import { dictation } from "./fakeDictation";
import { scan, watchScans } from "./scanTyped";
import { lines } from "./shortcutsPage";
import { signedIn } from "./signedIn";

const sellBox = "Buscá un producto para sumarlo";
const mic = (page: Page): Locator => page.getByRole("button", { name: "Buscar por voz" });
const box = (page: Page): Locator => page.getByLabel(sellBox, { exact: true });

test.beforeEach(({ page }) => dictation.install(page));

test("RF-VE-21 RF-TE-13: un Enter que llega justo cuando termina no lo prende de nuevo ni suma nada", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await mic(page).click();
  await dictation.hears(page, "silicona acética");
  await box(page).focus();
  await page.evaluate(() => {
    const enter = (): unknown =>
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
      );
    e2eDictation.ends();
    enter();
    setTimeout(enter);
  });
  await expect(page.getByRole("option").first()).toContainText("Silicona acética");
  await expect(page.getByText("La venta está vacía")).toBeVisible();
  expect([await dictation.asked(page), await dictation.isOpen(page)]).toEqual([1, false]);
});

for (const isListening of [true, false])
  test(`RF-VE-21 RF-TE-14: un lector de códigos con el cursor en el micrófono, ${isListening ? "escuchando" : "apagado"}, suma el producto`, async ({
    page,
  }) => {
    await watchScans(page);
    await signedIn(page, "/sell");
    await box(page).fill("cinta");
    await expect(mic(page)).toBeVisible();
    if (isListening) await mic(page).click();
    else await mic(page).focus();
    if (isListening) await dictation.hears(page, "disco");
    await scan(page, "7798456777991");
    await expect(lines(page)).toHaveCount(1);
    expect(await dictation.isOpen(page)).toBe(false);
  });

test("RF-VE-21: si el propio sitio no deja usar el micrófono, no lo ofrece", async ({ page }) => {
  await page.route("**/sell", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), "permissions-policy": "camera=(self), microphone=()" },
    });
  });
  await signedIn(page, "/sell");
  await box(page).or(page.getByPlaceholder(sellBox)).first().fill("silicona");
  await expect(page.getByRole("option").first()).toBeVisible();
  await expect(mic(page)).toHaveCount(0);
});
