// CU-14 RF-CC-01 RF-CC-02 RF-CC-03 RF-CC-05 RF-VE-04: Clientes against the real backend. Cobrar a un cliente: Vender
// shows what the customer owes, Clientes shows the same, a part is charged from the oldest purchase and then the
// rest, each payment sent once its «Deshacer» goes by. A purchase already paid and voided gives the money back (RF-VE-08).
// And a new customer with its logo (ADR-0026).
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";
import { chargeSale } from "./confirmCharge";
import { chooseMarkup } from "./markupSteps";

const charged = (page: Page): Promise<unknown> =>
  page.waitForResponse((response) => response.url().endsWith("/api/customers/charge") && response.ok());

// «debe $ 78.745» as Vender writes it beside the chosen customer, without the space it keeps together.
const debtInSell = async (page: Page): Promise<string> => {
  await signedIn(page, "/sell");
  await page.getByRole("button", { name: /Sin cliente/ }).click();
  await page.getByRole("dialog", { name: "Cliente de la venta" }).getByText("Plomería Ruiz").click();
  const box = page.getByRole("button", { name: /Plomería Ruiz/ });
  await expect(box).toContainText(/debe \$\s\d/);
  return ((await box.textContent()) ?? "").replace(/.*debe \$\s/, "").trim();
};

// The notice comes at «Cobrar» and the payment is sent once its «Deshacer» goes by: both awaited at once, since on a
// busy machine the notice was gone by the time the payment went out.
const charge = async (page: Page, amount: string | null, notice: string | RegExp): Promise<void> => {
  if (amount) await page.getByRole("textbox", { name: "Cuánto paga" }).fill(amount);
  await page.getByRole("radio", { name: "Transferencia" }).click();
  const sent = charged(page);
  await page.getByRole("button", { name: "Cobrar", exact: true }).click();
  await Promise.all([expect(page.getByText(notice)).toBeVisible(), sent]);
};

test("CU-14: cobrar a un cliente una parte de lo que debe y después el resto", async ({ page }) => {
  const debt = await debtInSell(page);
  await signedIn(page, "/customers");
  const row = page.getByRole("row").filter({ hasText: "Plomería Ruiz" });
  await expect(row).toContainText(`$ ${debt}`);
  await row.click();
  await expect(page).toHaveURL(/\/customer\//);

  // RF-CC-05: a part goes to the oldest purchase (01/11), paid in part a week ago.
  await charge(page, "30000", /Se cobró \$ 30\.000 · le queda debiendo/);
  await page.reload();
  await page.getByRole("radio", { name: "Pagos" }).click();
  await expect(page.getByRole("row").filter({ hasText: "Transferencia" }).first()).toContainText(
    "Compra del 01/11 (en parte)",
  );

  // RF-CC-03: the rest, all it owes today.
  await page.getByRole("radio", { name: "Lo que debe" }).click();
  await charge(page, null, "Se cobró · está al día");
  await page.reload();
  await expect(page.getByText("No hay nada para cobrar")).toBeVisible();
});

test("RF-VE-08: anular una compra a cuenta ya pagada dice cuánto devolver y queda en sus pagos", async ({
  page,
}) => {
  // Three «Deshacer» go by.
  test.slow();
  await signedIn(page, "/sell");
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill("cable");
  await page.getByRole("option", { name: /Cable unipolar/ }).click();
  await chooseMarkup(page, 100);
  await page.getByRole("button", { name: /Sin cliente/ }).click();
  await page.getByRole("dialog", { name: "Cliente de la venta" }).getByText("Plomería Ruiz").click();
  await page.getByRole("button", { name: /^Efectivo/ }).click();
  await page.getByRole("radio", { name: /^Cuenta corriente/ }).click();
  const sold = page.waitForResponse((response) => response.url().endsWith("/api/sell/charge"));
  await chargeSale(page, /^Cobrar \$.*Cuenta corriente/);
  expect((await sold).ok()).toBe(true);

  await signedIn(page, "/customers");
  await page.getByRole("row").filter({ hasText: "Plomería Ruiz" }).click();
  await charge(page, null, "Se cobró · está al día");

  await signedIn(page, "/sales");
  await page.getByRole("row").filter({ hasText: "Plomería Ruiz" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Anular" }).click();
  const dialog = page.getByRole("dialog", { name: "Anular la venta" });
  await expect(dialog.getByText(/^Hay que devolverle \$\s[\d.]+ por transferencia/)).toBeVisible();
  const voided = page.waitForResponse((response) => response.url().endsWith("/api/sales/void"));
  await dialog.getByRole("button", { name: "Anular la venta" }).click();
  expect((await voided).ok()).toBe(true);

  await signedIn(page, "/customers");
  await page.getByRole("row").filter({ hasText: "Plomería Ruiz" }).click();
  await page.getByRole("radio", { name: "Pagos" }).click();
  // The clock is fixed: the payments of the same instant come in any order.
  await expect(page.getByRole("row").filter({ hasText: /Se devolvieron \$\s[\d.]+ el 16\/12/ })).toHaveCount(
    1,
  );
});

// Any image will do: it is shrunk to WebP before it goes up.
const image = "src/frontend/features/login/assets/local.jpg";

test("RF-CC-01: cargar un cliente con su logo", async ({ page }) => {
  await signedIn(page, "/customers");
  await page.getByRole("button", { name: "Agregar un cliente" }).click();
  const dialog = page.getByRole("dialog", { name: "Nuevo cliente" });
  await dialog.getByRole("textbox", { name: "Nombre" }).fill("Vidriería Norte");
  const chooser = page.waitForEvent("filechooser");
  await dialog.getByRole("button", { name: "Subir una imagen" }).click();
  await (await chooser).setFiles(image);
  const added = page.waitForResponse(
    (response) => response.url().endsWith("/api/customers/add") && response.ok(),
  );
  await dialog.getByRole("button", { name: "Guardar" }).click();
  await added;
  await page.reload();
  const row = page.getByRole("row").filter({ hasText: "Vidriería Norte" });
  await expect(row.locator("img")).toHaveAttribute("src", /^\/api\/files\/[0-9a-f]{64}\.webp$/);
});
