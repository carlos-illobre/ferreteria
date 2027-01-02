// CU-10 Ventas del día y caja (/sales): the approved look of the screen, its layers and its states.
import { expect, test, type Page } from "@playwright/test";
import { byComputer } from "../e2e/byComputer";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openSales = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/sales", { mode, ready: "Disco de corte Norton 115 mm" });

// A sale of the day opens its window (a row on the computer, an item on the phone).
const openSale = async (page: Page, summary: string): Promise<void> => {
  await page.getByText(summary, { exact: true }).click();
  await page.getByRole("dialog").waitFor();
};

const DISC = "Disco de corte Norton 115 mm · 10 un.";

// Closing with the sample count (2.000 short in cash); the toast leaves before the shot.
const closeCash = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Cerrar la caja" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cerrar la caja" }).click();
  const toast = page.getByText("Caja cerrada · la diferencia quedó en Anomalías");
  await toast.waitFor();
  await toast.waitFor({ state: "detached", timeout: 10_000 });
};

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openSales(page, mode);
    await shot(page, "sales-default");
  });
}

test.describe("layers", () => {
  test.beforeEach(({ page }) => openSales(page));

  test("sale", async ({ page }) => {
    await openSale(page, DISC);
    await shot(page, "sales-sale");
  });

  test("void", async ({ page }) => {
    await openSale(page, DISC);
    await page.getByRole("button", { name: "Anular" }).click();
    await shot(page, "sales-void");
  });

  test("void of a purchase on account already paid", async ({ page }) => {
    await openSale(page, "Cable unipolar 2,5 mm² · 25 m · y 1 más");
    await page.getByRole("button", { name: "Anular" }).click();
    await page.getByText(/^Hay que devolverle/).waitFor();
    await shot(page, "sales-void-paid");
  });

  test("return", async ({ page }) => {
    await openSale(page, "Cable unipolar 2,5 mm² · 25 m · y 1 más");
    await page.getByRole("button", { name: "Devolver productos" }).click();
    await page.getByText(/^No hay que devolverle plata/).waitFor();
    await shot(page, "sales-return");
  });

  test("close", async ({ page }) => {
    await page.getByRole("button", { name: "Cerrar la caja" }).click();
    await page.getByRole("dialog").waitFor();
    await shot(page, "sales-close");
  });

  test("paper", async ({ page }) => {
    await page.getByRole("button", { name: "Cargar ventas en papel" }).click();
    await page.getByRole("dialog").waitFor();
    await shot(page, "sales-paper");
  });

  test("other day", async ({ page }) => {
    await page.getByRole("button", { name: "Ver otro día" }).click();
    await page.getByRole("button", { name: "Hoy", exact: true }).waitFor();
    await shot(page, "sales-other-day");
  });

  test("by method and hour (phone)", async ({ page }) => {
    test.skip(!isPhone());
    await page.getByText("Por medio y por hora").click();
    await page.getByText(/^Por hora · más movimiento/).waitFor();
    await shot(page, "sales-more");
  });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openSales(page));

  test("voided sale", async ({ page }) => {
    await openSale(page, "Cinta aisladora 3M Temflex azul");
    await shot(page, "sales-voided");
  });

  test("past day", async ({ page }) => {
    await page.getByRole("button", { name: "Ver otro día" }).click();
    await page.getByRole("button", { name: "Ayer", exact: true }).click();
    await page.getByRole("button", { name: "Volver a hoy" }).waitFor();
    await shot(page, "sales-past-day");
  });

  // The computer's cash register card keeps its button in its foot, so its top (the closing note) stays in sight.
  test("closed with a difference", async ({ page }) => {
    await closeCash(page);
    if (!isPhone()) await expect(page.getByText(/^Cerrada a las 19:05/)).toBeInViewport({ ratio: 1 });
    await shot(page, "sales-closed");
  });

  test("paper read from the photo", async ({ page }) => {
    await page.getByRole("button", { name: "Cargar ventas en papel" }).click();
    // The phone opens its camera; the computer, its window (RF-GE-19).
    const chooser = isPhone() ? page.waitForEvent("filechooser") : null;
    await page.getByRole("button", { name: "Sacarle una foto al cuaderno" }).click();
    await (
      await chooser
    )?.setFiles({ name: "page.jpg", mimeType: "image/jpeg", buffer: Buffer.from("page") });
    if (!isPhone()) {
      await byComputer(page);
      await page.getByRole("button", { name: "Sacar la foto" }).click();
      await page.getByRole("button", { name: "Usar esta foto" }).click();
    }
    await page.getByText(/^Se leyeron/).waitFor({ timeout: 10_000 });
    // The phone's sheet scrolls down to the sale marked to fix.
    await page.getByText("Falta el precio").scrollIntoViewIfNeeded();
    await shot(page, "sales-paper-read");
  });
});
