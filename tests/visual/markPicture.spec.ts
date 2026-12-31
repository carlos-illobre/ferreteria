// CU-17 RF-EM-04: the report with a capture to mark, and the capture big with one mark of each kind. The capture is an invented one: the one of
// the screen changes with it.
import { test, type Locator, type Page } from "@playwright/test";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const report = (page: Page): Locator => page.getByRole("dialog", { name: /^Reportar/ });
const big = (page: Page): Locator => page.getByRole("dialog", { name: /^Marcar la captura/ });

// Half light and half dark, as a screen of each mode.
const invented = async (page: Page): Promise<Buffer> => {
  const data = await page.evaluate(() => {
    const [width, height] = innerWidth < 900 ? [390, 844] : [1366, 768];
    const canvas = Object.assign(document.createElement("canvas"), { width, height });
    const pen = canvas.getContext("2d") as CanvasRenderingContext2D;
    pen.fillStyle = "#f5f2fc";
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = "#27262c";
    pen.fillRect(width / 2, 0, width / 2, height);
    return canvas.toDataURL("image/png");
  });
  return Buffer.from(data.replace(/^.*,/, ""), "base64");
};

const openReport = async (page: Page, mode: Mode): Promise<void> => {
  await open(page, "/feedback", { mode, ready: "Pendientes" });
  await page.getByRole("button", { name: "Reportar un error o una mejora" }).click();
  await report(page).waitFor();
  const chooser = page.waitForEvent("filechooser");
  await report(page).getByRole("button", { name: "Sumar" }).click();
  const buffer = await invented(page);
  await (await chooser).setFiles({ name: "captura.png", mimeType: "image/png", buffer });
  await report(page).locator("figure").nth(1).waitFor();
  await report(page).getByRole("button", { name: "Quitar la captura" }).first().click();
};

// Parts of the picture's box, from 0 to 1.
const drag = async (page: Page, ...places: [number, number][]): Promise<void> => {
  const { x, y, width, height } = (await big(page).locator("canvas").boundingBox()) ?? {
    ...{ x: 0, y: 0, width: 0, height: 0 },
  };
  const [first = [0, 0], ...rest] = places.map(
    ([left, top]) => [x + left * width, y + top * height] as const,
  );
  await page.mouse.move(first[0], first[1]);
  await page.mouse.down();
  for (const [left, top] of rest) await page.mouse.move(left, top);
  await page.mouse.up();
};

const markAll = async (page: Page): Promise<void> => {
  await report(page)
    .getByRole("button", { name: /^Agrandar y marcar/ })
    .click();
  await big(page).locator("canvas").waitFor();
  await drag(page, [0.3, 0.2], [0.45, 0.14], [0.7, 0.16], [0.75, 0.25], [0.6, 0.32], [0.35, 0.3], [0.3, 0.2]);
  await big(page).getByRole("radio", { name: "Flecha" }).click();
  await drag(page, [0.3, 0.7], [0.65, 0.45]);
  await big(page).getByRole("radio", { name: "Texto" }).click();
  await drag(page, [0.35, 0.8]);
  await page.keyboard.type("Este total no suma");
};

for (const mode of ["light", "dark"] as const) {
  test(`report with a capture, ${mode}`, async ({ page }) => {
    await openReport(page, mode);
    await shot(page, "report-capture");
  });

  test(`capture being marked, ${mode}`, async ({ page }) => {
    await openReport(page, mode);
    await markAll(page);
    await shot(page, "mark-picture");
  });
}

test("report with its capture marked", async ({ page }) => {
  await openReport(page, "light");
  await markAll(page);
  await big(page).getByRole("button", { name: "Listo" }).click();
  await big(page).waitFor({ state: "hidden" });
  await shot(page, "report-capture-marked");
});
