// RF-CF-16 RF-GE-10 RF-GE-11 RF-US-13 ADR-0034 §1 and §7: the AI that reads the photos, from Claves de servicios to a notebook
// page read, against the real backend with Google invented (server.mjs), on the installation where no invented reader
// takes its place (playwright.config.ts): off, the photo stays in sight; the model, with the warning of a free account only
// where it is chosen; a key Google does not take and one it does; the page read; the attempt counted; what Privacidad says; and off
// again without the key.
import { expect, test, type Page } from "@playwright/test";
import { e2eConfirmedPhoneToken, e2eConfirmedToken, e2ePreproductionPort } from "./e2eSession";
import { deviceHolds, tryKey } from "./secretsPage";
import { signedIn } from "./signedIn";

test.use({ baseURL: `http://localhost:${e2ePreproductionPort}` });
test.describe.configure({ mode: "serial" });

const KEY = "clave-inventada-de-google";
const ending = "Termina en ogle · cargada el 16/12/2026";
const photo = "src/frontend/features/login/assets/local.jpg";
const warning = "Si la cuenta de Google es gratis, puede usar las fotos para mejorar sus productos.";

const photographNotebook = async (page: Page): Promise<void> => {
  await page.goto("/sales");
  await page.getByRole("button", { name: "Cargar ventas en papel" }).first().click();
  await page.getByRole("button", { name: "Sacarle una foto al cuaderno" }).click();
  const camera = page.getByRole("dialog", { name: "Sacarle una foto al cuaderno" });
  await camera.locator("input[type=file]").setInputFiles(photo);
};

const loadKey = async (page: Page, provider: string, key: string): Promise<void> => {
  await page.getByRole("button", { name: `Cargar la clave de ${provider}` }).click();
  await expect(page.getByRole("dialog", { name: `Cargar la clave de ${provider}` })).toBeVisible();
  await tryKey(page, key);
};

const isFlat = (page: Page): Promise<boolean> =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test("ADR-0034 §1: apagada, la foto del cuaderno queda a la vista y se carga a mano", async ({ page }) => {
  await signedIn(page, "/privacidad", e2eConfirmedToken);
  await expect(page.getByText(/no se mandan a ningún servicio de inteligencia artificial/)).toBeVisible();
  await photographNotebook(page);
  await expect(page.getByText(/Las fotos todavía no se leen solas/)).toBeVisible();
});

test("ADR-0034 §1 y §7: se elige el modelo, se carga la clave y el cuaderno se lee", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await signedIn(page, "/secrets", e2eConfirmedToken);
  await expect(page.getByRole("button", { name: "Elegir el modelo" }).first()).toBeVisible();
  await expect(page.getByText(/^La clave de (Google|Anthropic)$/)).toHaveCount(0);
  await page.getByRole("button", { name: "Elegir el modelo" }).first().click();
  const model = page.getByRole("dialog", { name: "Elegir el modelo que lee las fotos" });
  await expect(model.getByText(warning)).toBeVisible();
  await model.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Modelo guardado.")).toBeVisible();
  await expect(page.getByText(warning)).toHaveCount(0);
  await expect(page.getByText("La clave de Google", { exact: true })).toBeVisible();
  await expect(page.getByText("La clave de Anthropic", { exact: true })).toHaveCount(0);

  await loadKey(page, "Google", "clave-mala");
  await expect(page.getByText(/Google no aceptó esta clave/)).toBeVisible();
  await tryKey(page, KEY);
  await expect(page.getByText("Clave de Google cargada.")).toBeVisible();
  await expect(page.getByText(ending)).toBeVisible();
  expect(await deviceHolds(page, KEY)).toBe(false);
  await expect(page.getByText(/eligió Gemini 3.5 Flash-Lite para leer/).first()).toBeVisible();

  await photographNotebook(page);
  await expect(page.getByText(/Se leyeron 3 ventas/)).toBeVisible();
  await page.goto("/privacidad");
  await expect(page.getByText(/^Con Google, las fotos .*puede haber personas que las vean/)).toBeVisible();
  await page.goto("/secrets");
  await expect(page.getByText("Todavía son pocos intentos para decidir.")).toBeVisible();
  expect([await isFlat(page), errors]).toEqual([true, []]);
});

test("ADR-0034 §1: con Claude se ve su clave; la de Google, que no se usa, se puede borrar, y el cuaderno se lee", async ({
  page,
}) => {
  await signedIn(page, "/secrets", e2eConfirmedToken);
  await page.getByRole("button", { name: "Cambiar el modelo" }).first().click();
  const model = page.getByRole("dialog", { name: "Cambiar el modelo que lee las fotos" });
  await model.getByRole("button", { name: "El modelo" }).click();
  await page.getByText("Claude Haiku 5.5", { exact: true }).click();
  await expect(model.getByText("Cada foto cuesta hasta US$ 0,01.")).toBeVisible();
  await expect(model.getByText(warning)).toHaveCount(0);
  await model.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Modelo guardado.")).toBeVisible();
  await expect(page.getByText("La clave de Google", { exact: true })).toHaveCount(0);
  await loadKey(page, "Anthropic", KEY);
  await expect(page.getByText("Clave de Anthropic cargada.")).toBeVisible();
  await expect(page.getByText(ending)).toHaveCount(1);
  const unused = page.getByText("Quedó cargada la clave de Google (termina en ogle), que no se usa.");
  await unused.getByRole("button", { name: "Borrar" }).click();
  await expect(page.getByText("No se usa: todo sigue andando igual.")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Borrar", exact: true }).click();
  await expect(page.getByText("Clave de Google borrada.")).toBeVisible();
  await expect(unused).toHaveCount(0);
  await photographNotebook(page);
  await expect(page.getByText(/Se leyeron 3 ventas/)).toBeVisible();
  await page.goto("/privacidad");
  await expect(page.getByText(/^Con Anthropic, las fotos .*no las usa para entrenar/)).toBeVisible();
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("ADR-0034 §7 RF-CF-29: el modelo y las fallas se ven igual; sin la clave se apaga", async ({
    page,
  }) => {
    await signedIn(page, "/secrets", e2eConfirmedPhoneToken);
    await expect(page.getByText("Claude Haiku 5.5", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Cómo anda la lectura" })).toBeVisible();
    expect(await isFlat(page)).toBe(true);
    await page.getByRole("button", { name: "Borrar", exact: true }).last().click();
    await page.getByRole("dialog").getByRole("button", { name: "Borrar", exact: true }).click();
    await expect(page.getByText("Clave de Anthropic borrada.")).toBeVisible();
    await page.goto("/privacidad");
    await expect(page.getByText(/no se mandan a ningún servicio de inteligencia artificial/)).toBeVisible();
  });
});
