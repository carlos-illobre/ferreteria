// CU-15 RF-CO-04 RF-RE-03 RF-GE-07 RF-GE-09, ADR-0034 §9: the photo of an invoice and the one of a receipt, seen while they are read, with the AI
// invented and going on as the test says (aiPace.ts), on the computer and on the phone: its stages, done, cut, «Dejar de leer» and
// «Reintentar», and what the person types meanwhile, which is never written over. On the installation without the invented reader.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { useAiKey } from "./aiKey";
import { letAiWrite } from "./aiPace";
import { topOf } from "./deliveryNoteSteps";
import { e2eConfirmedPhoneToken, e2eConfirmedToken, e2ePreproductionPort } from "./e2eSession";

test.use({ baseURL: `http://localhost:${e2ePreproductionPort}` });
test.describe.configure({ mode: "serial" });

const photo = "src/frontend/features/login/assets/local.jpg";
// All that the AI writes of either.
const pieces = 6;
const number = "A 0001-00005679";

const openWith = async (
  page: Page,
  path: string,
  { key = "clave-paso", token = e2eConfirmedToken } = {},
): Promise<void> => {
  await useAiKey(page, { key, token });
  await page.goto(path);
};

const shootInvoice = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Fotografiar una factura" }).click();
  const camera = page.getByRole("dialog", { name: "Sacarle una foto a la factura" });
  await camera.locator("input[type=file]").setInputFiles(photo);
};

const openCost = async (page: Page): Promise<Locator> => {
  await page.getByRole("button", { name: "Anotar un costo fijo" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Anotar un costo fijo" });
  await expect(dialog).toBeVisible();
  // With its own letter, or a word may take another line when it comes.
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return dialog;
};
const nameOf = (dialog: Locator): Locator => dialog.getByRole("textbox", { name: "Qué fue" });

test("RF-CO-04: la factura dice en qué va, y al terminar llena el formulario", async ({ page }) => {
  await openWith(page, "/invoices");
  await shootInvoice(page);
  await expect(page.getByText("Mirando la factura…").last()).toBeVisible();
  await expect(page.getByRole("img", { name: "La foto" })).toBeVisible();
  await letAiWrite();
  await expect(page.getByText("Leyendo…").last()).toBeVisible();
  await letAiWrite(pieces);
  const review = page.getByRole("dialog", { name: "Revisá la factura" });
  await expect(review.getByRole("textbox", { name: "Número" })).toHaveValue(number);
});

test("RF-GE-09: «Dejar de leer» la factura abre el formulario, y «Reintentar» no pisa lo escrito", async ({
  page,
}) => {
  await openWith(page, "/invoices");
  let asked = 0;
  page.on("request", (request) => void (asked += Number(request.url().endsWith("/api/invoices/read"))));
  await shootInvoice(page);
  await page.getByRole("button", { name: "Dejar de leer" }).click();
  const byHand = page.getByRole("dialog", { name: "Cargar la factura a mano" });
  await expect(byHand.getByText("Dejaste de leer la foto: cargala a mano")).toBeVisible();
  await expect(page.locator(":focus")).toContainText("La factura no se leyó.");
  await byHand.getByRole("textbox", { name: "Total" }).fill("999");
  const top = await topOf(byHand.getByRole("textbox", { name: "Total" }));
  await byHand.getByRole("button", { name: "Reintentar" }).click();
  await expect(byHand.getByRole("button", { name: "Dejar de leer" })).toBeVisible();
  expect(await topOf(byHand.getByRole("textbox", { name: "Total" }))).toBe(top);
  await letAiWrite(pieces);
  const review = page.getByRole("dialog", { name: "Revisá la factura" });
  await expect(review.getByRole("textbox", { name: "Número" })).toHaveValue(number);
  await expect(review.getByRole("textbox", { name: "Total" })).toHaveValue("999");
  expect(asked).toBe(1);
});

test("RF-GE-09: cortada la factura, lo dice y «Reintentar» la lee", async ({ page }) => {
  await openWith(page, "/invoices", { key: "clave-cortada" });
  await shootInvoice(page);
  await expect(page.getByText("La lectura se cortó")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cargar a mano" })).toBeVisible();
  await useAiKey(page, { key: "clave-rapida" });
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByRole("textbox", { name: "Número" })).toHaveValue(number);
});

test("RF-RE-03: el comprobante dice en qué va, sin mover el formulario ni pisar lo que se escribe", async ({
  page,
}) => {
  await openWith(page, "/expenses");
  const dialog = await openCost(page);
  const top = await topOf(nameOf(dialog));
  await dialog.locator("input[type=file]").setInputFiles(photo);
  await expect(dialog.getByText("Mirando el comprobante…")).toBeVisible();
  await letAiWrite();
  await expect(dialog.getByText("Leyendo…")).toBeVisible();
  expect(await topOf(nameOf(dialog))).toBe(top);
  await nameOf(dialog).fill("Gas del local");
  await dialog.getByRole("button", { name: "Dejar de leer" }).click();
  await expect(dialog.getByText("Dejaste de leer la foto")).toBeVisible();
  await dialog.getByRole("button", { name: "Reintentar" }).click();
  await letAiWrite(pieces);
  await expect(dialog.getByText("Se leyó el comprobante. Revisá que esté bien.")).toBeVisible();
  expect(await topOf(nameOf(dialog))).toBe(top);
  await expect(nameOf(dialog)).toHaveValue("Gas del local");
  await expect(dialog.getByRole("textbox", { name: "Monto" })).toHaveValue("24.600");
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, permissions: ["camera"] });

  const fits = (page: Page): Promise<boolean> =>
    page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  test("RF-CO-04: en el celular, la factura igual, con su cámara", async ({ page }) => {
    await openWith(page, "/invoices", { token: e2eConfirmedPhoneToken });
    await page.getByRole("button", { name: "Fotografiar una factura" }).first().click();
    await page.waitForFunction(() => (document.querySelector("video")?.videoWidth ?? 0) > 0);
    await page.getByRole("button", { name: /Sacar la foto/ }).click();
    await expect(page.getByText("Mirando la factura…").last()).toBeVisible();
    await expect(page.getByRole("button", { name: "Dejar de leer" })).toBeInViewport({ ratio: 1 });
    expect(await fits(page)).toBe(true);
    await letAiWrite(pieces);
    await expect(page.getByRole("textbox", { name: "Número" })).toHaveValue(number);
  });

  test("RF-RE-03: en el celular, el comprobante igual", async ({ page }) => {
    await openWith(page, "/expenses", { token: e2eConfirmedPhoneToken });
    const dialog = await openCost(page);
    await dialog.locator("input[type=file]").first().setInputFiles(photo);
    await expect(dialog.getByText("Mirando el comprobante…")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Dejar de leer" })).toBeVisible();
    expect(await fits(page)).toBe(true);
    await letAiWrite(pieces);
    await expect(dialog.getByText("Se leyó el comprobante. Revisá que esté bien.")).toBeVisible();
    await useAiKey(page, { key: null });
  });
});
