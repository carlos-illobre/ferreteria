// CU-24 (RF-TE-20 to RF-TE-28), with a browser's own keys and the real server: a whole sale without the mouse; a key
// changed on a computer and used on another; the person's keys without connection.
import { type Browser, expect, type Locator, type Page, test } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { e2eConfirmedToken, e2eToken } from "./e2eSession";
import { signedIn } from "./signedIn";
import { chargeWindow } from "./confirmCharge";

const quantity = (page: Page): Locator => page.getByRole("textbox", { name: "Cantidad" });

const keyboardOn = (page: Page): Promise<void> =>
  page.locator("[data-keyboard-said]").waitFor({ state: "attached" });

const press = async (page: Page, ...keys: string[]): Promise<void> => {
  for (const key of keys) await page.keyboard.press(key);
};

// The mouse is never used: any click of it would be seen here.
const watchMouse = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    addEventListener("mousedown", () => (document.documentElement.dataset["mouse"] = "used"), true);
  });
};

test("CU-24 CU-09: una venta entera sin el mouse: buscar, precio, cantidad, cliente, cómo paga, cobrar y deshacer", async ({
  page,
}) => {
  await watchMouse(page);
  await signedIn(page, "/sell");
  await keyboardOn(page);
  await press(page, "Alt+b");
  await page.keyboard.type("silicona ac");
  await expect(page.getByRole("option", { name: /Silicona acética/ })).toBeVisible();
  await press(page, "Enter");
  await expect(quantity(page)).toHaveValue("1");

  // A price by hand: its window saves with Alt + P, and the cursor comes back.
  await press(page, "Alt+o");
  const price = page.getByRole("dialog", { name: "Precio a mano" });
  await expect(price.getByRole("textbox")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("9000");
  await press(page, "Alt+p");
  await expect(price).toHaveCount(0);

  await press(page, "Alt+n");
  await expect(quantity(page)).toBeFocused();
  await press(page, "ArrowRight");
  await expect(quantity(page)).toHaveValue("2");

  await press(page, "Alt+c");
  const customers = page.getByRole("dialog", { name: "Cliente de la venta" });
  await expect(customers.getByRole("searchbox")).toBeFocused();
  await page.keyboard.type("gómez");
  await expect(customers.getByRole("button", { name: /Herrería Hermanos Gómez/ })).toHaveCount(1);
  // Slower than a barcode reader, whose Enter opens nothing (RF-TE-14).
  await press(page, "ArrowDown");
  await page.waitForTimeout(80);
  await press(page, "Enter");
  await expect(customers).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Herrería Hermanos Gómez/ })).toBeVisible();

  await press(page, "Alt+g");
  const methods = page.getByRole("radiogroup", { name: "Medio de pago" });
  await expect(methods).toBeVisible();
  await press(page, "ArrowDown", "Enter");
  await expect(methods).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Cobrar \$\s18\.000 · Mercado Pago/ })).toBeEnabled();

  await press(page, "Alt+p");
  await expect(chargeWindow(page)).toBeVisible();
  // Once it was read: in its first moments it takes nothing.
  await page.waitForTimeout(700);
  await press(page, "Alt+p");
  await expect(page.getByText(/^Cobrado ·/)).toBeVisible();
  await press(page, "Alt+z");
  await expect(page.getByText(/^Cobrado ·/)).toHaveCount(0);
  await expect(quantity(page)).toHaveValue("2");
  await expect(page.locator("html")).not.toHaveAttribute("data-mouse", "used");
});

const computer = async (browser: Browser, path: string, token: string): Promise<Page> => {
  const context = await browser.newContext({
    baseURL: String(test.info().project.use.baseURL),
    serviceWorkers: "allow",
  });
  const page = await context.newPage();
  await signedIn(page, path, token);
  await keyboardOn(page);
  return page;
};

// The keys of an action of the whole app, changed with the keyboard on «Atajos de teclado».
const changeAmounts = async (page: Page, key: string): Promise<void> => {
  await page.goto("/shortcuts");
  await page.getByRole("button", { name: "Toda la aplicación" }).click();
  await page.getByRole("button", { name: "Cambiar la tecla de «Ocultar o mostrar los importes»" }).click();
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/settings/shortcuts") && r.ok());
  await press(page, key);
  await saved;
};

// The factory's keys again, also when a test fails: the others press them.
test.afterEach(async ({ page }) => {
  await signedIn(page, "/customers");
  const reset = await page.request.post("/api/settings/shortcuts", {
    data: { choices: [] },
    headers: {
      "Idempotency-Key": crypto.randomUUID(),
      "X-Api-Version": String(apiVersion),
      Origin: String(test.info().project.use.baseURL),
    },
  });
  expect(reset.ok()).toBe(true);
});

const hidden = (page: Page): Locator =>
  page.getByRole("button", { name: "Mostrar los importes", exact: true });
const shown = (page: Page): Locator =>
  page.getByRole("button", { name: "Ocultar los importes", exact: true });

test("RF-TE-26: una tecla cambiada en una computadora vale en otra; sin conexión sigue", async ({
  browser,
}) => {
  const one = await computer(browser, "/customers", e2eToken);
  const other = await computer(browser, "/customers", e2eConfirmedToken);
  await changeAmounts(one, "Alt+m");
  await press(one, "Alt+m");
  await expect(hidden(one)).toBeVisible();

  // The other computer has it when its page loads.
  await other.reload();
  await keyboardOn(other);
  const kept = (): Promise<string | null> =>
    other.evaluate(() => localStorage.getItem("/|ferrebress-shortcuts"));
  await expect.poll(kept).toContain("Alt+M");
  await press(other, "Alt+m");
  await expect(hidden(other)).toBeVisible();
  await press(other, "Alt+i");
  await expect(hidden(other)).toBeVisible();

  // Without connection the page opens from the device, with the copy of the keys.
  await other.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await other.context().setOffline(true);
  await other.reload();
  await keyboardOn(other);
  await press(other, "Alt+m");
  await expect(shown(other)).toBeVisible();
  await other.context().setOffline(false);

  await one.context().close();
  await other.context().close();
});
