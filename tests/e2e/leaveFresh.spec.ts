// RNF-29 CU-01 (S11 NEW-22): code run from the browser's console lives as long as the page: leaving, in every way, and signing
// in load the page again, so none of it is there with the next person's session. The notices are seen all the same, and
// without network Ingreso opens, never the browser's error page.
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { e2eNoRolesToken, e2eToken } from "./e2eSession";
import { ownNetwork } from "./ownNetwork";
import { nextCode, phoneWithFingerprint } from "./phoneFingerprint";
import { signedIn, signedInAtRest } from "./signedIn";

test.slow();

const SIGN_OUT = "**/api/login/signOut";
const INGRESO = "Entrá con tu celular";

declare global {
  var e2ePlanted: string | undefined;
}

const plant = (page: Page): Promise<void> => page.evaluate(() => void (globalThis.e2ePlanted = "here"));
const isPlanted = (page: Page): Promise<boolean> => page.evaluate(() => globalThis.e2ePlanted !== undefined);

// The session stays on the server: the other tests sign in with it.
const keepSession = (context: BrowserContext): Promise<unknown> =>
  context.route(SIGN_OUT, (route) => route.fulfill({ json: {} }));

const leave = async (page: Page): Promise<void> => {
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
};

const isFreshIngreso = async (page: Page): Promise<void> => {
  await expect(page.getByText(INGRESO)).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => isPlanted(page).catch(() => true)).toBe(false);
};

const scan = async (browser: Browser, code: Promise<string>): Promise<void> => {
  const phone = await phoneWithFingerprint(browser);
  await phone.goto("/");
  const read = await code;
  await phone.evaluate((text) => (globalThis.e2eCode = text), read);
  await phone.getByRole("button", { name: /^Escanear código QR/ }).click();
  await expect(phone.getByText("Listo: la compu ya entró")).toBeVisible();
  // The phone goes in too, with its own notice.
  await expect(phone).toHaveURL(/\/sell$/);
  await phone.context().close();
};

test("S11 NEW-22: «Salir» carga la página de nuevo en todas las pestañas, con su aviso", async ({
  page,
  context,
}) => {
  await ownNetwork(context);
  await keepSession(context);
  await signedIn(page, "/sell", e2eToken);
  const other = await context.newPage();
  await other.goto("/settings");
  await other.getByText("Cómo se ve").waitFor();
  // One that shows no session, but had one.
  const privacy = await context.newPage();
  const known = privacy.waitForResponse("**/api/login/account");
  await privacy.goto("/privacidad");
  await known;
  await privacy.getByRole("heading", { name: "Privacidad" }).waitFor();
  for (const tab of [page, other, privacy]) await plant(tab);
  await leave(page);
  await expect.poll(() => isPlanted(page).catch(() => true), { timeout: 15_000 }).toBe(false);
  await expect(page.getByText("Saliste de Ferrebress")).toBeVisible();
  await isFreshIngreso(page);
  await isFreshIngreso(other);
  await expect.poll(() => isPlanted(privacy).catch(() => true)).toBe(false);
  await expect(privacy).toHaveURL(/\/privacidad$/);
});

test("S11 NEW-22: lo que se dejó escrito en el ingreso tampoco sigue cuando alguien entra", async ({
  page,
  browser,
}) => {
  await ownNetwork(page.context());
  const code = nextCode(page);
  await page.goto("/");
  await expect(page.getByRole("img", { name: "Código para entrar" })).toBeVisible();
  await plant(page);
  await scan(browser, code);
  await expect(page).toHaveURL(/\/sell$/);
  await expect(page.getByText("Listo: entraste con la huella del celular")).toBeVisible();
  await expect.poll(() => isPlanted(page).catch(() => true)).toBe(false);
});

test("S11 NEW-22: si entra otra cuenta sobre la sesión vencida, la página se carga de nuevo", async ({
  page,
  browser,
}) => {
  await ownNetwork(page.context());
  await signedInAtRest(page, "/settings", e2eNoRolesToken);
  await page.getByText("Cómo se ve").waitFor();
  await plant(page);
  const code = nextCode(page);
  await page.context().clearCookies();
  // Whatever asks first meets the closed session: this, or something the page asked by itself.
  await page.evaluate(() =>
    document.querySelector<HTMLElement>('[role="radio"][aria-checked="false"]')?.click(),
  );
  await expect(page.getByRole("dialog", { name: "Se cerró la sesión" })).toBeVisible();
  await scan(browser, code);
  await expect(page.getByRole("button", { name: "Usuario1" })).toBeVisible();
  await expect.poll(() => isPlanted(page).catch(() => true)).toBe(false);
  await expect(page).toHaveURL(/\/settings$/);
});

test("S11 NEW-22: sin conexión y sin la copia de la aplicación, el ingreso se abre igual", async ({
  page,
  context,
}) => {
  await signedIn(page, "/sell", e2eToken);
  await page.getByPlaceholder("Buscá un producto para sumarlo").waitFor();
  await context.setOffline(true);
  await leave(page);
  await expect(page.getByText(INGRESO)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Saliste de Ferrebress")).toBeVisible();
});

test.describe("con la copia de la aplicación", () => {
  test.use({ serviceWorkers: "allow" });

  test("S11 NEW-22: sin conexión, «Salir» también carga la página de nuevo", async ({ page, context }) => {
    await signedIn(page, "/sell", e2eToken);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.getByPlaceholder("Buscá un producto para sumarlo").waitFor();
    await plant(page);
    await context.setOffline(true);
    await leave(page);
    await isFreshIngreso(page);
    await expect(page.getByText("Saliste de Ferrebress")).toBeVisible();
  });
});
