// CU-10 RF-VE-05 RF-GE-07 RF-GE-09, ADR-0034 §9: the notebook page read in sight, from the photo to the sheet, with the AI invented and
// slow (server.mjs), on the computer and on the phone: the sales come one by one, locked, and nothing over them moves; cut
// halfway they stay, and «Reintentar» or another photo replaces them, until «Dejar lo leído»; «Dejar de leer»; and the window closed
// meanwhile. On the installation without the invented
// reader, after aiModel.spec.ts, which wants it with nothing chosen.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { useAiKey } from "./aiKey";
import { e2eConfirmedPhoneToken, e2eConfirmedToken, e2ePreproductionPort } from "./e2eSession";

test.use({ baseURL: `http://localhost:${e2ePreproductionPort}` });
test.describe.configure({ mode: "serial" });

const photo = "src/frontend/features/login/assets/local.jpg";
const sheet = (page: Page): Locator => page.getByRole("dialog", { name: "Cargar ventas en papel" });
// Also the ones that cannot be changed yet, which no role finds.
const boxes = (page: Page): Locator => sheet(page).locator('[id^="paper-sale-"]');
const locked = (page: Page): Locator => sheet(page).locator('[id^="paper-sale-"][inert]');

const openSheet = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Cargar ventas en papel" }).first().click();
  await expect(sheet(page)).toBeVisible();
};
const takePhoto = async (page: Page, isPhone = false): Promise<void> => {
  const button = sheet(page).getByRole("button", { name: "Sacarle una foto al cuaderno" });
  if (isPhone) return sheet(page).locator("input[type=file]").setInputFiles(photo);
  await button.click();
  const camera = page.getByRole("dialog", { name: "Sacarle una foto al cuaderno" });
  await camera.locator("input[type=file]").setInputFiles(photo);
};
const topOf = async (box: Locator): Promise<number> => Math.round((await box.boundingBox())?.y ?? -1);

const seesItRead = async (page: Page, isPhone: boolean): Promise<void> => {
  await openSheet(page);
  // A sale the person had already begun: it stays over the ones of the page, and can be changed all the time.
  const own = sheet(page).getByRole("textbox", { name: "Cantidad" }).first();
  await own.fill("3");
  await takePhoto(page, isPhone);
  await expect(sheet(page).getByText("Mirando la hoja…").last()).toBeVisible();
  const top = await topOf(boxes(page).first());
  await expect(sheet(page).getByText("Leyendo… 1 venta", { exact: true })).toBeVisible();
  await expect(locked(page)).toHaveCount(1);
  await expect(sheet(page).getByRole("button", { name: /^Guardar/ })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await own.fill("4");
  await expect(sheet(page).getByText("Leyendo… 2 ventas", { exact: true })).toBeVisible();
  const second = await topOf(boxes(page).nth(1));
  expect(await topOf(boxes(page).first())).toBe(top);
  await expect(sheet(page).getByText("Se leyeron 3 ventas · revisalas")).toBeVisible();
  await expect(boxes(page)).toHaveCount(4);
  await expect(locked(page)).toHaveCount(0);
  expect([await topOf(boxes(page).first()), await topOf(boxes(page).nth(1))]).toEqual([top, second]);
  await expect(own).toHaveValue("4");
  await expect(own).toBeFocused();
};

test("RF-VE-05: en la compu, las ventas aparecen de a una y nada se corre de lugar", async ({ page }) => {
  await useAiKey(page, { key: "clave-despacio", token: e2eConfirmedToken });
  await seesItRead(page, false);
});

test("RF-GE-09: cortada, lo leído queda para corregir; «Reintentar» lo reemplaza sin tocar lo propio", async ({
  page,
}) => {
  await useAiKey(page, { key: "clave-cortada", token: e2eConfirmedToken });
  await openSheet(page);
  await sheet(page).getByRole("textbox", { name: "Cantidad" }).first().fill("3");
  await takePhoto(page);
  await expect(sheet(page).getByText("Se cortó: pueden faltar ventas")).toBeVisible();
  await expect(boxes(page)).toHaveCount(3);
  await expect(locked(page)).toHaveCount(0);
  const top = await topOf(boxes(page).first());
  // The person works on the first one read.
  await sheet(page).getByRole("textbox", { name: "Cantidad" }).nth(1).fill("9");
  await useAiKey(page, { key: "clave-rapida" });
  await sheet(page).getByRole("button", { name: "Reintentar" }).click();
  await expect(sheet(page).getByText("Se leyeron 3 ventas · revisalas")).toBeVisible();
  await expect(boxes(page)).toHaveCount(4);
  const quantities = sheet(page).getByRole("textbox", { name: "Cantidad" });
  await expect(quantities.nth(0)).toHaveValue("3");
  await expect(quantities.nth(1)).toHaveValue("9");
  expect(await topOf(boxes(page).first())).toBe(top);
  // The cursor never left the window.
  expect(await sheet(page).evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);
});

const cutHeight = async (page: Page): Promise<number> =>
  Math.round(
    (await sheet(page).getByText("Se cortó: pueden faltar ventas").locator("../../..").boundingBox())
      ?.height ?? 0,
  );

// Cut: another photo is of the same page until «Dejar lo leído»; from then on, of another one.
const seesItCut = async (page: Page, isPhone: boolean): Promise<void> => {
  await openSheet(page);
  await takePhoto(page, isPhone);
  await expect(sheet(page).getByText("Se cortó: pueden faltar ventas")).toBeVisible();
  await expect(boxes(page)).toHaveCount(2);
  // One row, its buttons whole and inside the window.
  expect(await cutHeight(page)).toBe(isPhone ? 40 : 32);
  const top = await topOf(boxes(page).first());
  for (const name of ["Dejar lo leído", "Reintentar"])
    await expect(sheet(page).getByRole("button", { name })).toBeInViewport({ ratio: 1 });
  const again = page.waitForResponse((answer) => answer.url().endsWith("/readNotebook"));
  await takePhoto(page, isPhone);
  await (await again).finished();
  await expect(sheet(page).getByText("Se cortó: pueden faltar ventas")).toBeVisible();
  await expect(boxes(page)).toHaveCount(2);
  await sheet(page).getByRole("button", { name: "Dejar lo leído" }).click();
  await expect(sheet(page).getByText("Se leyeron 2 ventas · revisalas")).toBeVisible();
  expect(await topOf(boxes(page).first())).toBe(top);
  await takePhoto(page, isPhone);
  await expect(boxes(page)).toHaveCount(4);
};

test("RF-VE-05: cortada, otra foto reemplaza lo leído; con «Dejar lo leído», suma", async ({ page }) => {
  await useAiKey(page, { key: "clave-cortada", token: e2eConfirmedToken });
  await seesItCut(page, false);
});

test("RF-GE-09: «Dejar de leer» deja lo leído para guardar, y «Reintentar» sigue con la misma lectura", async ({
  page,
}) => {
  await useAiKey(page, { key: "clave-despacio", token: e2eConfirmedToken });
  let asked = 0;
  page.on("request", (request) => void (asked += Number(request.url().endsWith("/readNotebook"))));
  await openSheet(page);
  await takePhoto(page);
  await expect(sheet(page).getByText("Leyendo… 1 venta", { exact: true })).toBeVisible();
  const top = await topOf(boxes(page).first());
  await sheet(page).getByRole("button", { name: "Dejar de leer" }).click();
  await expect(sheet(page).getByText("Se cortó: pueden faltar ventas")).toBeVisible();
  await expect(locked(page)).toHaveCount(0);
  await expect(sheet(page).getByRole("button", { name: /^Guardar/ })).not.toHaveAttribute("aria-disabled");
  expect(await topOf(boxes(page).first())).toBe(top);
  expect(await sheet(page).evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);
  await sheet(page).getByRole("button", { name: "Reintentar" }).click();
  await expect(sheet(page).getByText("Se leyeron 3 ventas · revisalas")).toBeVisible();
  await expect(boxes(page)).toHaveCount(3);
  expect(asked).toBe(1);
});

test("RF-GE-07: cerrada mientras se lee, la lectura se descarta sola y la próxima empieza de cero", async ({
  page,
}) => {
  await useAiKey(page, { key: "clave-despacio", token: e2eConfirmedToken });
  await openSheet(page);
  await takePhoto(page);
  await expect(sheet(page).getByText("Leyendo… 1 venta", { exact: true })).toBeVisible();
  const discarded = page.waitForRequest((request) => request.url().endsWith("/api/reading/discard"));
  await page.keyboard.press("Escape");
  await expect(sheet(page)).toHaveCount(0);
  await openSheet(page);
  await expect(boxes(page)).toHaveCount(1);
  await discarded;
  await expect(boxes(page)).toHaveCount(1);
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("RF-VE-05: en el celular, igual", async ({ page }) => {
    await useAiKey(page, { key: "clave-despacio", token: e2eConfirmedPhoneToken });
    await seesItRead(page, true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("RF-VE-05: en el celular, cortada, igual", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await useAiKey(page, { key: "clave-cortada", token: e2eConfirmedPhoneToken });
    await seesItCut(page, true);
    await useAiKey(page, { key: null });
  });
});
