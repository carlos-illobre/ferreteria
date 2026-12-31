// CU-27 RF-VP-01 RF-VP-06 RF-VP-31 RF-LP-18: a row of Planillas, on the computer and on the phone: the sheet's name opens
// it, with the mouse, the finger or the keyboard, and «Descargar» is a button at its right end.
import { expect, test, type Page } from "@playwright/test";
import { button, marked, markRow, openMore, press } from "./keyboardSteps";
import { signedIn } from "./signedIn";

// The seed keeps no files: one nobody can read, which adds no product. Each upload is another row, so each test has its name.
const upload = async (page: Page, file: string): Promise<void> => {
  await signedIn(page, "/lists");
  const chooser = page.waitForEvent("filechooser");
  await button(page, /^(Elegir|Importar) archivo$/).click();
  const sheet = { name: file, mimeType: "text/csv", buffer: Buffer.from("Remache,1\nPop,2") };
  await (await chooser).setFiles(sheet);
  await expect(page.getByRole("button", { name: `Descargar ${file}` })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: `Descargar ${file}` })).toBeVisible();
};
const sheetUrl = /\/lists\/sheet\/./;

test("RF-VP-01: el nombre abre la planilla, y el resto del renglón no", async ({ page }) => {
  const file = "remaches.csv";
  await upload(page, file);
  await expect(page.getByRole("button", { name: `Ver ${file}` })).toHaveCount(0);
  const row = page.getByRole("row").filter({ hasText: file });
  await row.getByRole("cell").nth(1).click();
  await expect(page.getByText(/^Avisado en Anomalías/)).toBeVisible();
  await expect(page).toHaveURL(/\/lists$/);

  await row.getByText(file).hover();
  await expect(page.getByText("Ver la planilla", { exact: true })).toBeVisible();
  await row.getByText(file).click();
  await expect(page).toHaveURL(sheetUrl);
  await expect(page.getByText(/^Avisado en Anomalías/)).toHaveCount(0);
});

test("RF-VP-01: también con las flechas, y desde «Otras cosas»", async ({ page }) => {
  const file = "clavos.csv";
  await upload(page, file);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await markRow(page, file);
  await press(page, "ArrowRight", "ArrowRight");
  await expect(marked(page)).toHaveAccessibleName(`Descargar ${file}`);
  await press(page, "ArrowLeft", "ArrowLeft");
  await openMore(page);
  await page.getByRole("menuitem", { name: "Ver la planilla" }).click();
  await expect(page).toHaveURL(sheetUrl);

  await page.goBack();
  await markRow(page, file);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(sheetUrl);
});

test("RF-LP-18: «Descargar» está entero en la punta derecha del renglón y baja el archivo", async ({
  page,
}) => {
  const file = "arandelas.csv";
  await upload(page, file);
  const row = page.getByRole("row").filter({ hasText: file });
  const download = row
    .getByRole("cell")
    .last()
    .getByRole("button", { name: `Descargar ${file}` });
  await download.scrollIntoViewIfNeeded();
  await expect(download).toBeInViewport({ ratio: 1 });
  const downloaded = page.waitForEvent("download");
  await download.click();
  expect((await downloaded).suggestedFilename()).toBe(file);
  await expect(page).toHaveURL(/\/lists$/);
});

// The server sends no file to whoever may not download it (listsPermissions.test.ts).
test("RF-VP-31: sin permiso para descargar no queda ni la columna", async ({ page }) => {
  const file = "tarugos.csv";
  await upload(page, file);
  await page.route("**/api/lists/lists", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace(/"fileUrl"/g, '"none"') });
  });
  await page.reload();
  await expect(button(page, file)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Descargar/ })).toHaveCount(0);
  await expect(page.getByRole("columnheader")).toHaveCount(5);
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("RF-VP-01: tocar el nombre abre la planilla; lo de abajo dice por qué espera", async ({ page }) => {
    const file = "bisagras.csv";
    await upload(page, file);
    const name = page.getByRole("button", { name: file, exact: true });
    await name.locator("xpath=following-sibling::button").click();
    await expect(page.getByText(/^Avisado en Anomalías/)).toBeVisible();
    await expect(page).toHaveURL(/\/lists$/);
    await name.click();
    await expect(page).toHaveURL(sheetUrl);
  });
});
