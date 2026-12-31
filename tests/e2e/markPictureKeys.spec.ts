// RF-EM-04, RF-TE-04, RF-TE-10: the bar of drawing on a picture (MarkPicture) with the keyboard, and the window that changes size meanwhile.
import { expect, test } from "@playwright/test";
import { markSteps } from "./markSteps";
import { signedIn } from "./signedIn";

const { report, big, canvas, box, added, openReport, addPicture, colorsAt } = markSteps;

test("RF-EM-04, RF-TE-04, RF-TE-10: con el teclado se abre, se anda por la barra y se sale", async ({
  page,
}) => {
  await signedIn(page, "/customers");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await openReport(page);
  await addPicture(page);
  const thumbnail = report(page).getByRole("button", { name: added });
  await thumbnail.focus();
  await page.keyboard.press("Enter");
  await canvas(page).waitFor();
  const marked = page.locator("[data-marked]");
  await page.keyboard.press("ArrowDown");
  await expect(marked).toHaveText("Marcar");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(big(page).getByRole("radio", { name: "Flecha" })).toBeChecked();
  for (let n = 0; n < 8; n += 1) {
    await page.keyboard.press("Tab");
    await expect(big(page).locator(":focus")).toHaveCount(1);
  }
  await page.keyboard.press("Alt+P");
  await expect(big(page)).toHaveCount(0);
  await expect(thumbnail).toBeFocused();
});

test("RF-EM-04, ADR-0009: la ventana se achica hasta la vista del celular: sigue arriba, con sus marcas y lo escrito, y el reporte, atrás", async ({
  page,
}) => {
  await signedIn(page, "/customers");
  await openReport(page);
  await report(page).getByLabel("Qué pasó").fill("Esto está mal");
  await addPicture(page);
  await markSteps.openBig(page, added);
  await markSteps.drag(page, { x: 300, y: 100 }, { x: 700, y: 100 });
  await markSteps.choose(page, "Texto");
  await markSteps.tap(page, { x: 300, y: 300 });
  await page.keyboard.type("Acá");
  await expect(box(page)).toHaveValue("Acá");
  await page.setViewportSize({ width: 800, height: 700 });
  await expect(big(page).getByText("Deshacer")).toHaveCount(0);
  await expect.poll(() => colorsAt(canvas(page), [{ x: 500, y: 100 }])).toEqual(["pen"]);
  expect(await markSteps.penIn(canvas(page), { x: 290, y: 280 }, { x: 390, y: 320 })).toBeGreaterThan(30);
  // Nothing covers it.
  await markSteps.button(page, "Listo").click();
  await expect(big(page)).toHaveCount(0);
  await expect(report(page).getByLabel("Qué pasó")).toHaveValue("Esto está mal");
  await expect(report(page).locator("figure")).toHaveCount(2);
});
