// RF-GE-05 RNF-29 (S11 NEW-7): a sale charged in one tab and «Salir» in another before its 5 s go by: the sale is sent first
// and only then the session closes; if it cannot go, whoever leaves sees its notice and the same account sends it, once,
// when it comes back. The charge is answered here: the day's totals belong to other tests.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { e2eConfirmedToken, e2eSaleLeaverToken, e2eUnsentLeaverToken } from "./e2eSession";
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
  await page.reload();
  await expect(page.getByText(NOT_SAVED)).toHaveCount(0);
});

test("S11 NEW-7: si no se puede mandar, el que sale lo ve y la venta se guarda una sola vez cuando esa cuenta vuelve", async ({
  page,
  context,
}) => {
  await context.route(CHARGE, (route) => route.abort("internetdisconnected"));
  const other = await chargedIn(page, e2eUnsentLeaverToken);
  const keys = new Set<string | undefined>();
  context.on("request", (request) => {
    if (isCharge(request.url())) keys.add(request.headers()["idempotency-key"]);
  });
  await leave(other);
  for (const tab of [page, other]) await isOut(tab);
  await expect(other.getByText(NOT_SAVED)).toBeVisible({ timeout: 20_000 });
  await expect(other.getByRole("button", { name: "Reintentar" })).toBeVisible();
  await expect
    .poll(async () => (await other.request.get("/api/login/account")).status(), { timeout: 20_000 })
    .toBe(401);
  await context.unroute(CHARGE);
  await context.route(CHARGE, (route) => route.fulfill({ json: {} }));
  await page.close();
  const saved = other.waitForResponse(CHARGE);
  await signedIn(other, "/settings", e2eConfirmedToken);
  await saved;
  await expect(other.getByText(/^Se guardó el cobro de/)).toBeVisible();
  // The same one every time: the server does it once.
  expect(keys.size).toBe(1);
  let again = 0;
  other.on("request", (request) => void (isCharge(request.url()) && (again += 1)));
  await other.reload();
  await other.getByText("Cómo se ve").waitFor();
  expect(again).toBe(0);
});
