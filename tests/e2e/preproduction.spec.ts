// RF-CF-21 RF-CF-23 CU-23: a whole walk through preproduction against the real backend: the server of these tests
// started with BACKUP_ENVIRONMENT=preproduccion (playwright.config.ts) shows its band on every screen, and «Copias de
// seguridad» says it makes no copies, with only «Ver todo»; the usual server (no environment) shows no band.
import { expect, test, type Page } from "@playwright/test";
import { e2ePhoneToken, e2ePreproductionPort } from "./e2eSession";
import { signedIn } from "./signedIn";

const BAND = "Preproducción:";
const NO_COPIES = "Este ambiente no hace copias: sus datos se descartan.";

const pageErrors = (page: Page): string[] => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
};

// Vender, then Administración: the band on both; the copies' card and «Ver todo» say there are none.
const walk = async (page: Page, token?: string): Promise<void> => {
  const errors = pageErrors(page);
  await signedIn(page, "/sell", token);
  await expect(page.getByText(BAND)).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByText(BAND)).toBeVisible();
  await expect(page.getByText(NO_COPIES)).toBeVisible();
  await expect(page.getByText("Sin copias", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Conectar Google Drive" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Hacer una copia ahora" })).toHaveCount(0);
  await page.getByRole("button", { name: "Ver todo" }).click();
  const all = page.getByRole("dialog", { name: "Copias de seguridad" });
  await expect(all.getByText(NO_COPIES)).toBeVisible();
  expect(errors).toEqual([]);
};

test.describe("en preproducción", () => {
  test.use({ baseURL: `http://localhost:${e2ePreproductionPort}` });

  test("RF-CF-21 RF-CF-23: en la compu, la franja en cada pantalla y las copias sin botones", async ({
    page,
  }) => {
    await walk(page);
  });

  test.describe("en el celular", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("RF-CF-21 RF-CF-23: la franja en cada pantalla y las copias sin botones", async ({ page }) => {
      await walk(page, e2ePhoneToken);
    });
  });
});

test("RF-CF-21: fuera de preproducción no hay franja", async ({ page }) => {
  await signedIn(page, "/sell");
  await expect(page.getByRole("heading", { name: "Vender" })).toBeVisible();
  await expect(page.getByText(BAND)).toHaveCount(0);
});
