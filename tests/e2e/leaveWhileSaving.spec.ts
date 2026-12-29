// RF-GE-05 RNF-29 (S11 S-1, S-2): «Salir» while something is still on its way to be saved: a sale whose prices are being
// checked, and a change that has no «Deshacer» and goes at once. Each ends before the session does, from the same tab and from
// another; and a sale never goes on once nobody is in.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { e2eToken } from "./e2eSession";
import { signedIn } from "./signedIn";

test.slow();

const PLACE = "Buscá un producto para sumarlo";

// Each save the browser saw answered, and the end of the session, in order. All made up: the session and the day's
// totals are the other tests'.
const answered = async (context: BrowserContext, slow: string, ms: number): Promise<string[]> => {
  const paths: string[] = [];
  const answers: Record<string, unknown> = { checkPrices: { newPrices: [], approval: "approved" } };
  await context.route(/\/api\/(sell\/(checkPrices|charge)|orders\/draft|login\/signOut)$/, async (route) => {
    const name = new URL(route.request().url()).pathname.split("/").at(-1) ?? "";
    if (name === slow) await new Promise((done) => setTimeout(done, ms));
    await route.fulfill({ json: answers[name] ?? {} });
    paths.push(name);
  });
  return paths;
};

const addSale = async (page: Page): Promise<void> => {
  await page.getByPlaceholder(PLACE).fill("silicona");
  await page
    .getByRole("option", { name: /Silicona acética/ })
    .first()
    .click();
  await page.getByRole("radio", { name: /^100/ }).first().click();
};

const leave = async (page: Page): Promise<void> => {
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
};
const isOut = (page: Page): Promise<void> =>
  expect(page.getByText("Entrá con tu celular")).toBeVisible({ timeout: 20_000 });

// The tab that leaves: the same one, or another opened before.
const tabFor = async (page: Page, isSame: boolean): Promise<Page> => {
  if (isSame) return page;
  const other = await page.context().newPage();
  await other.goto("/settings");
  await other.getByText("Cómo se ve").waitFor();
  await page.bringToFront();
  return other;
};

for (const isSame of [true, false]) {
  const where = isSame ? "la misma pestaña" : "otra pestaña";

  test(`S11 S-1: una venta que todavía comprueba sus precios se guarda antes de salir, desde ${where}`, async ({
    page,
    context,
  }) => {
    const order = await answered(context, "checkPrices", 3000);
    await signedIn(page, "/sell", e2eToken);
    const leaver = await tabFor(page, isSame);
    await addSale(page);
    await page.getByRole("button", { name: /^Cobrar \$/ }).click();
    await leave(leaver);
    await expect(leaver.getByRole("dialog", { name: "Guardando antes de salir" })).toBeVisible();
    await isOut(leaver);
    expect(order.slice(0, 3)).toEqual(["checkPrices", "charge", "signOut"]);
  });

  test(`S11 S-2: un cambio sin «Deshacer» que se está guardando termina antes de salir, desde ${where}`, async ({
    page,
    context,
  }) => {
    const order = await answered(context, "draft", 2500);
    await signedIn(page, "/order/P-0043", e2eToken);
    const discount = page.locator('tbody input[aria-label="Descuento"]').first();
    await discount.waitFor();
    const leaver = await tabFor(page, isSame);
    await discount.fill("31");
    await discount.press("Tab");
    await leave(leaver);
    await isOut(leaver);
    expect(order.slice(0, 2)).toEqual(["draft", "signOut"]);
  });
}

test("S11 S-1: «Salir igual» mientras comprueba los precios: la venta no sigue cuando ya no hay nadie", async ({
  page,
  context,
}) => {
  const order = await answered(context, "checkPrices", 8000);
  await signedIn(page, "/sell", e2eToken);
  await addSale(page);
  await page.getByRole("button", { name: /^Cobrar \$/ }).click();
  await leave(page);
  const asked = page.getByRole("dialog", { name: "Falta guardar algo antes de salir" });
  await expect(asked.getByText(/^Guardar el cobro de \$ /)).toBeVisible({ timeout: 15_000 });
  await expect(asked.getByText("Esperando la respuesta del servidor…")).toBeVisible();
  await asked.getByRole("button", { name: "Salir igual" }).click();
  await isOut(page);
  await page.waitForTimeout(5000);
  await expect(page.getByText(/^Cobrado ·/)).toHaveCount(0);
  expect(order).not.toContain("charge");
});
