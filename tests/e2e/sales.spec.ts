// CU-10 RF-VE-05 RF-VE-08 RF-VE-09 RF-VE-13 RF-GE-07: Ventas del día y caja against the real backend: a sale of the
// day voided, the cash register opened and closed, and a notebook page read from its photo and saved. Each change
// is sent once its «Deshacer» goes by. The cash registers that move by themselves: cashAlone.spec.ts.
import { expect, test, type Page, type Response } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { signedIn } from "./signedIn";

// Any photo will do: the invented reader reads a notebook page of the 15th.
const photo = "src/frontend/features/login/assets/local.jpg";

const saved = (page: Page, action: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(`/api/sales/${action}`) && response.ok());

test("RF-VE-08: anular una venta del día con su motivo", async ({ page }) => {
  await signedIn(page, "/sales");
  await page.getByRole("row").filter({ hasText: "11:30" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Anular" }).click();
  const dialog = page.getByRole("dialog", { name: "Anular la venta" });
  await expect(dialog.getByText("queda anotado en Actividad")).toBeVisible();
  await dialog.getByRole("radio", { name: "Se cobró mal" }).click();
  const voided = saved(page, "void");
  await dialog.getByRole("button", { name: "Anular la venta" }).click();
  await voided;
  await page.reload();
  await expect(page.getByRole("row").filter({ hasText: "11:30" })).toContainText("Anulada");
});

// Of a day no sale opened: today's may be, by another test's.
const ownDay = "2026-12-12";
const noteSale = async (page: Page): Promise<void> => {
  const line = { productId: "00000000-0000-7000-8000-000000000101", quantity: 1, price: 1000 };
  const sale = { lines: [line], paymentMethod: "cash", invoiceType: "B", customerId: null };
  const response = await page.request.post("/api/sales/paper", {
    data: { day: ownDay, sales: [sale], reading: null },
    headers: {
      "Idempotency-Key": crypto.randomUUID(),
      "X-Api-Version": String(apiVersion),
      Origin: String(test.info().project.use.baseURL),
    },
  });
  expect(response.status()).toBe(200);
};

test("RF-VE-13 RF-VE-09: abrir la caja con el cambio y cerrarla con lo contado", async ({ page }) => {
  await signedIn(page, "/sales");
  await noteSale(page);
  await page.goto(`/sales?day=${ownDay}`);
  await page.getByRole("button", { name: "Abrir la caja" }).click();
  const opening = page.getByRole("dialog", { name: "Abrir la caja" });
  await opening.getByRole("textbox", { name: "Hora" }).fill("08:30");
  await opening.getByRole("textbox", { name: "Cambio en el cajón" }).fill("10000");
  const opened = saved(page, "open");
  await opening.getByRole("button", { name: "Abrir la caja" }).click();
  await opened;

  await page.goto(`/sales?day=${ownDay}`);
  await page.getByRole("button", { name: "Cerrar la caja" }).click();
  const closing = page.getByRole("dialog");
  await closing.getByRole("textbox", { name: "Contado en Efectivo" }).fill("1000");
  const closed = saved(page, "close");
  await closing.getByRole("button", { name: "Cerrar la caja" }).click();
  await closed;
  await expect(page.getByText("Caja cerrada · la diferencia quedó en Anomalías")).toBeVisible();
  await page.goto(`/sales?day=${ownDay}`);
  await expect(page.getByText(/^Cerrada a las 12:00/)).toBeVisible();
});

test("RF-VE-05 RF-GE-07: cargar las ventas en papel con la foto del cuaderno", async ({ page }) => {
  await signedIn(page, "/sales");
  await page.getByRole("button", { name: "Cargar ventas en papel" }).click();
  await page.getByRole("button", { name: "Sacarle una foto al cuaderno" }).click();
  const camera = page.getByRole("dialog", { name: "Sacarle una foto al cuaderno" });
  await camera.locator("input[type=file]").setInputFiles(photo);
  const dialog = page.getByRole("dialog", { name: "Cargar ventas en papel" });
  await expect(dialog.getByText(/^Se leyeron/)).toBeVisible();
  // The disc is chosen by its likeness; the others are taken out: one is like two products, and the sandpaper, whose price was not read,
  // like none.
  await expect(dialog.getByRole("combobox", { name: "Buscá el producto" }).first()).toHaveValue(
    "Disco de corte Norton 115 x 1 mm metal",
  );
  await dialog.getByRole("button", { name: "Quitar la venta" }).last().click();
  await dialog.getByRole("button", { name: "Quitar la venta" }).last().click();
  const paper = saved(page, "paper");
  await dialog.getByRole("button", { name: "Guardar la venta" }).click();
  await expect(page.getByText("Se guardó la venta del 15/12 · quedan marcadas «En papel»")).toBeVisible();
  await paper;

  // RF-VE-08: loaded by mistake: voided on a later day, no money moves.
  await page.getByRole("button", { name: "Ver otro día" }).click();
  await page.getByRole("button", { name: "Ayer", exact: true }).click();
  await page
    .getByRole("row")
    .filter({ hasText: "Disco de corte Norton" })
    .filter({ hasText: "papel" })
    .first()
    .click();
  await page.getByRole("dialog").getByRole("button", { name: "Anular" }).click();
  const voiding = page.getByRole("dialog", { name: "Anular la venta" });
  await voiding.getByRole("button", { name: "Anular la venta" }).click();
  await expect(voiding.getByText("Falta decir si se devolvió la plata.")).toBeVisible();
  await voiding.getByRole("radio", { name: "No", exact: true }).click();
  const voided = saved(page, "void");
  await voiding.getByRole("button", { name: "Anular la venta" }).click();
  expect(((await (await voided).json()) as { voidNote: string }).voidNote).toContain(
    "No se devolvió la plata.",
  );
});
