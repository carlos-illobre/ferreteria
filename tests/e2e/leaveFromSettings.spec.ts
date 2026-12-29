// RNF-29 CU-01 CU-02 (S11 UI-2): «Salir» in Configuración leaves the device as the person's menu does: without the sale in
// progress nor the catalog with its costs, on the computer and on the phone; the other tabs leave too, each without its
// own sale. RF-US-10 (S11 UI-11b): under «Se cerró la sesión» nothing can be used, nor a window that opens after it.
import { expect, test, type Page } from "@playwright/test";
import { e2ePhoneToken, e2eToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn, signedInAtRest } from "./signedIn";

const CATALOG = "ferrebress-catalog";
const SALE = "/|ferrebress-sale";
const SIGN_OUT = "**/api/login/signOut";

const keeps = (page: Page): Promise<[boolean, boolean]> =>
  page.evaluate(
    async ([catalog, sale]) => [
      (await indexedDB.databases()).some(({ name }) => name === catalog),
      sessionStorage.getItem(sale) !== null,
    ],
    [CATALOG, SALE] as const,
  );

const sellCable = async (page: Page, token: string): Promise<void> => {
  await signedIn(page, "/sell", token);
  await page.getByPlaceholder(/^Buscá un producto/).fill("cable");
  await page
    .getByRole("option", { name: /Cable unipolar/ })
    .first()
    .click();
  await expect.poll(() => keeps(page)).toEqual([true, true]);
};

// The session stays on the server, since the other tests sign in with it; this browser no longer has it once it is
// answered, as with the real one: before, what the page still asks for would find the session closed.
const leave = async (page: Page): Promise<void> => {
  await page.route(SIGN_OUT, async (route) => {
    await page.context().clearCookies();
    await route.fulfill({ json: {} });
  });
  await page.goto("/settings");
  const button = page.locator("section").getByRole("button", { name: "Salir" });
  const isAsked = page.waitForRequest(SIGN_OUT);
  await button.click();
  await isAsked;
};

test("S11 UI-2 RNF-29: «Salir» en Configuración borra la venta y el catálogo, y saca a la otra pestaña sin la suya", async ({
  page,
  context,
}) => {
  await sellCable(page, e2eToken);
  const other = await context.newPage();
  await sellCable(other, e2eToken);
  await leave(page);
  for (const tab of [page, other]) {
    await expect(tab.getByText("Entrá con tu celular")).toBeVisible();
    await expect.poll(() => keeps(tab)).toEqual([false, false]);
  }
});

test("S11 UI-2 RNF-29: en el celular, «Salir» en Configuración también", async ({ browser }) => {
  const phone = await (await phoneContext(browser)).newPage();
  await sellCable(phone, e2ePhoneToken);
  await leave(phone);
  await expect(phone.getByRole("heading", { name: "Iniciá sesión" })).toBeVisible();
  await expect.poll(() => keeps(phone)).toEqual([false, false]);
  await phone.context().close();
});

test("S11 UI-11b RF-US-10: una ventana que se abre después de «Se cerró la sesión» no se puede usar", async ({
  page,
}) => {
  // On a busy machine what slides in takes seconds to be still, and only then can it be clicked.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await signedInAtRest(page, "/settings");
  await page.getByText("Cómo se ve").waitFor();
  await page.context().clearCookies();
  // The change that finds the session closed, and «Reportar» an instant later: its window opens once the screen is drawn.
  await page.evaluate(() => {
    const click = (what: string): void => document.querySelector<HTMLElement>(what)?.click();
    click('[role="radio"][aria-checked="false"]');
    click('[aria-label^="Reportar"]');
  });
  const gate = page.getByRole("dialog", { name: "Se cerró la sesión" });
  // Drawing the screen for the report holds the page: on a busy machine, for seconds.
  await expect(gate).toBeVisible({ timeout: 20_000 });
  const report = page.locator('[role="dialog"][aria-label="Reportar un error o una mejora"]');
  await expect(report).toHaveCount(1, { timeout: 20_000 });
  await expect(report).toHaveJSProperty("inert", true);
  await expect(gate).toHaveJSProperty("inert", false);
  await page.keyboard.press("Escape");
  await expect(gate).toBeVisible();
  await expect(report).toHaveCount(1);
});
