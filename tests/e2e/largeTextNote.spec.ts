// RF-CF-28, RF-CO-02, RF-CO-10: Recepción with «Letra grande» and the browser's zoom, with a delivery note read: its lines whole, nothing over
// something else nor cut, and the row that says how it went, in sight.
import { expect, test } from "@playwright/test";
import { upload } from "./deliveryNoteSteps";
import { go } from "./keyboardScreens";
import { expectReadable, inLargeText } from "./largeTextMeasure";
import { atEveryZoom } from "./zooms";

test("RF-CF-28: Recepción con el remito leído: cada renglón entero con cada zoom", async ({ page }) => {
  await inLargeText(page);
  await go(page, "/receive");
  await upload(page);
  await expect(page.getByText("Se leyeron 3 renglones · revisalos")).toBeVisible();
  await atEveryZoom(page, async () => {
    await expectReadable(page);
    const over = await page.locator("tbody tr").evaluateAll((rows) =>
      rows.flatMap((row) => {
        const [product, quantity] = [
          row.querySelector("td span span"),
          row.querySelector("[aria-label=Menos]"),
        ];
        const isOver =
          product &&
          quantity &&
          product.getBoundingClientRect().right > quantity.getBoundingClientRect().left;
        return isOver ? [product.textContent] : [];
      }),
    );
    expect(over).toEqual([]);
  });
});
