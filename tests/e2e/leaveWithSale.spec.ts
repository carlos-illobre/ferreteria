// RF-GE-05 RNF-29 (S11 NEW-7): a sale charged in one tab and «Salir» in another before its 5 s go by: the sale is sent first
// and only then the session closes; if it cannot go, whoever leaves is asked, and it never goes in another account's name (S11
// NEW-13). The charge is answered here: the day's totals belong to other tests.
import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";
import {
  e2eLoserToken,
  e2eProcessesEditToken,
  e2eSaleLeaverToken,
  e2eToken,
  e2eUnsentLeaverToken,
} from "./e2eSession";
import { signedIn } from "./signedIn";
import { chargeSale } from "./confirmCharge";
import { chooseMarkup } from "./markupSteps";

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
  await chooseMarkup(page, 100);
  await chargeSale(page);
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
  // It takes a moment, and says so.
  await expect(other.getByRole("dialog", { name: "Guardando antes de salir" })).toBeVisible();
  for (const tab of [page, other]) await isOut(tab);
  await expect.poll(() => order, { timeout: 20_000 }).toEqual(["/api/sell/charge", "/api/login/signOut"]);
  await expect(other.getByText(NOT_SAVED)).toHaveCount(0);
});

const windowOf = (page: Page): Locator =>
  page.getByRole("dialog", { name: "Falta guardar algo antes de salir" });

const NAME = /^Guardar el cobro de \$ /;

test("S11 NEW-7 NEW-18: lo que no se guardó en otra pestaña se pregunta: quedarse, reintentar uno por uno y salir solo", async ({
  page,
  context,
}) => {
  const sent: string[] = [];
  await context.route(CHARGE, async (route) => {
    sent.push(String(route.request().headers()["idempotency-key"]));
    await route.fulfill({ status: 500, json: { code: "x", message: "x" } });
  });
  const other = await chargedIn(page, e2eUnsentLeaverToken);
  await other.bringToFront();
  await leave(other);
  const asked = windowOf(other);
  await expect(asked.getByText(NAME)).toBeVisible({ timeout: 20_000 });
  await expect(asked.getByText("No se guardó.")).toBeVisible();
  await expect(asked.getByText(/«Cargar ventas en papel»/)).toBeVisible();
  await asked.getByRole("button", { name: "Quedarme" }).last().click();
  await expect(asked).toHaveCount(0);
  await expect(other).toHaveURL(/\/settings$/);
  await expect(page.getByText(NOT_SAVED)).toBeVisible();
  // Leaving again does not send what had failed: they may have charged it again by hand.
  await leave(other);
  await expect(asked.getByText(NAME)).toBeVisible({ timeout: 20_000 });
  expect(sent).toHaveLength(1);
  await asked.getByRole("button", { name: "Reintentar" }).click();
  await expect(asked.getByText("Sigue sin guardarse.")).toBeVisible({ timeout: 20_000 });
  await context.unroute(CHARGE);
  await context.route(CHARGE, async (route) => {
    sent.push(String(route.request().headers()["idempotency-key"]));
    await route.fulfill({ json: {} });
  });
  await asked.getByRole("button", { name: "Reintentar" }).click();
  for (const tab of [page, other]) await isOut(tab);
  expect([sent.length, new Set(sent).size]).toEqual([3, 1]);
});

test("S11 NEW-20: si el servidor no contesta no dice que no se guardó; con el teclado, Enter nunca pierde nada; salir igual no deja nada", async ({
  page,
  context,
}) => {
  await context.route(CHARGE, () => undefined);
  const other = await chargedIn(page, e2eLoserToken);
  await other.close();
  // With the keys, from the menu to the window.
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .press("Enter");
  await page.getByRole("menuitem", { name: "Salir" }).press("Enter");
  const asked = windowOf(page);
  await expect(asked.getByText("Esperando la respuesta del servidor…")).toBeVisible({ timeout: 20_000 });
  // The cursor is on staying.
  await page.keyboard.press("Enter");
  await expect(asked).toHaveCount(0);
  await expect(page).toHaveURL(/\/sell$/);
  // It still has no answer.
  await leave(page);
  await expect(asked.getByText(NAME)).toBeVisible({ timeout: 20_000 });
  await asked.getByRole("button", { name: "Salir igual" }).click();
  await isOut(page);
  await expect
    .poll(async () => (await page.request.get("/api/login/account")).status(), { timeout: 20_000 })
    .toBe(401);
  const kept = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(kept).not.toMatch(/charge|cobro|unitPrice/);
  await expect(page.getByText(NOT_SAVED)).toHaveCount(0);
});

test("S11 NEW-13: lo que quedó sin guardar de una cuenta no se guarda a nombre de la que entró después", async ({
  page,
  context,
}) => {
  await context.route(CHARGE, (route) => route.abort("internetdisconnected"));
  const other = await chargedIn(page, e2eToken);
  // Cut on its way: nobody knows (S11 NEW-20).
  await expect(page.getByText(/^Guardar el cobro de \$ .*No sabemos si se guardó/)).toBeVisible({
    timeout: 20_000,
  });
  // Someone else comes in on another tab of the same browser.
  await signedIn(other, "/settings", e2eProcessesEditToken);
  await context.unroute(CHARGE);
  const answered = page.waitForResponse(CHARGE);
  await page.getByRole("button", { name: "Reintentar" }).click();
  const response = await answered;
  expect([response.status(), await response.json()]).toMatchObject([409, { code: "account_changed" }]);
  // This try did nothing; of the first one still nobody knows (ADR-0028 §6).
  await expect(page.getByText(/^Guardar el cobro de \$ .*No sabemos si se guardó/)).toBeVisible();
  await expect(page.getByText(NOT_SAVED)).toHaveCount(0);
});
