// RF-GE-05 RNF-29 (S11 NEW-7): a sale charged in one tab and «Salir» in another before its 5 s go by: the sale is sent first
// and only then the session closes; if it cannot go, whoever leaves is told, and it never goes in another account's name (S11
// NEW-13). The charge is answered here: the day's totals belong to other tests.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { e2eProcessesEditToken, e2eSaleLeaverToken, e2eToken, e2eUnsentLeaverToken } from "./e2eSession";
import { signedIn } from "./signedIn";

const CHARGE = "**/api/sell/charge";
const NOT_SAVED = /^No se pudo guardar el cobro de/;

test.slow();

const isCharge = (url: string): boolean => url.endsWith("/api/sell/charge");

// The charges and the sign-out, as they ended, in order.
const ended = (context: BrowserContext): string[] => {
  const paths: string[] = [];
  context.on("response", (response) => {
    const path = new URL(response.url()).pathname;
    if (isCharge(path) || path.endsWith("/signOut")) paths.push(path);
  });
  return paths;
};

// Vender with a sale just charged, and another tab.
const chargedIn = async (page: Page, token: string): Promise<Page> => {
  await signedIn(page, "/sell", token);
  const other = await page.context().newPage();
  await other.goto("/settings");
  await other.getByText("Cómo se ve").waitFor();
  await page.bringToFront();
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill("silicona");
  await page
    .getByRole("option", { name: /Silicona acética/ })
    .first()
    .click();
  await page.getByRole("radio", { name: /^100/ }).first().click();
  await page.getByRole("button", { name: /^Cobrar \$/ }).click();
  await expect(page.getByText(/^Cobrado ·/)).toBeVisible();
  return other;
};

const leave = async (page: Page): Promise<void> => {
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
};

const isOut = async (page: Page): Promise<void> =>
  expect(page.getByText("Entrá con tu celular")).toBeVisible({ timeout: 20_000 });

test("S11 NEW-7: la venta recién cobrada en otra pestaña se guarda antes de cerrar la sesión", async ({
  page,
  context,
}) => {
  await context.route(CHARGE, async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.fulfill({ json: {} });
  });
  const other = await chargedIn(page, e2eSaleLeaverToken);
  const order = ended(context);
  await leave(other);
  // Nothing of the person stays in sight meanwhile.
  await expect(page.getByPlaceholder("Buscá un producto para sumarlo")).toHaveCount(0);
  for (const tab of [page, other]) await isOut(tab);
  await expect.poll(() => order, { timeout: 20_000 }).toEqual(["/api/sell/charge", "/api/login/signOut"]);
  await expect(other.getByText(NOT_SAVED)).toHaveCount(0);
});

test("S11 NEW-7: si no se puede mandar, el que sale lo ve donde salió; nada queda en el navegador y la sesión se cierra", async ({
  page,
  context,
}) => {
  await context.route(CHARGE, (route) => route.abort("internetdisconnected"));
  const other = await chargedIn(page, e2eUnsentLeaverToken);
  await leave(other);
  for (const tab of [page, other]) await isOut(tab);
  await expect(other.getByText(NOT_SAVED)).toBeVisible({ timeout: 20_000 });
  // At once: it does not wait for another notice to come or go.
  expect(await other.getByRole("button", { name: "Reintentar" }).count()).toBe(0);
  await expect
    .poll(async () => (await other.request.get("/api/login/account")).status(), { timeout: 20_000 })
    .toBe(401);
  const kept = await other.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(kept).not.toMatch(/charge|cobro|unitPrice/);
});

test("S11 NEW-13: lo que quedó sin guardar de una cuenta no se guarda a nombre de la que entró después", async ({
  page,
  context,
}) => {
  await context.route(CHARGE, (route) => route.abort("internetdisconnected"));
  const other = await chargedIn(page, e2eToken);
  await expect(page.getByText(NOT_SAVED)).toBeVisible({ timeout: 20_000 });
  // Someone else comes in on another tab of the same browser.
  await signedIn(other, "/settings", e2eProcessesEditToken);
  await context.unroute(CHARGE);
  const answered = page.waitForResponse(CHARGE);
  await page.getByRole("button", { name: "Reintentar" }).click();
  const response = await answered;
  expect([response.status(), await response.json()]).toMatchObject([409, { code: "account_changed" }]);
  await expect(page.getByText(NOT_SAVED)).toBeVisible();
});
