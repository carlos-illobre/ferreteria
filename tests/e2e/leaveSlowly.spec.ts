// RNF-29 CU-01 (S11 NEW-4): «Salir» with another tab open while the server takes its time, or cannot be reached: until the
// session is closed on the server nothing in this browser goes back in nor downloads the catalog with its costs; a
// session left without network is closed as soon as there is one. With a session of its own for each test: it really signs out.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import {
  e2eBackToken,
  e2eConfirmedToken,
  e2eOfflineLeaverToken,
  e2eSlowLeaverToken,
  e2eUnknownLeaverToken,
} from "./e2eSession";
import { signedIn } from "./signedIn";

const SIGN_OUT = "**/api/login/signOut";
const CATALOG = "ferrebress-catalog";

// Three tabs opened, each loading the whole app.
test.slow();

const isKept = (page: Page): Promise<boolean> =>
  page.evaluate(async ([catalog]) => (await indexedDB.databases()).some(({ name }) => name === catalog), [
    CATALOG,
  ] as const);

// Two tabs of a computer on Vender, caught up with the catalog.
const twoTabs = async (page: Page, token: string): Promise<Page> => {
  await signedIn(page, "/sell", token);
  const other = await page.context().newPage();
  // What it asks for on opening is not of the test.
  const caughtUp = other.waitForResponse((response) => response.url().includes("/api/catalog/changes?"));
  await other.goto("/sell");
  await caughtUp;
  for (const tab of [page, other]) await expect.poll(() => isKept(tab), { timeout: 15_000 }).toBe(true);
  return other;
};

const leave = async (page: Page): Promise<void> => {
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
};

// Every address the browser asked for a catalog from now on.
const downloads = (context: BrowserContext): string[] => {
  const asked: string[] = [];
  context.on("request", (request) => {
    if (request.url().includes("/api/catalog/")) asked.push(request.url());
  });
  return asked;
};

const isOut = async (tab: Page): Promise<void> => {
  await expect(tab.getByText("Entrá con tu celular")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => isKept(tab), { timeout: 15_000 }).toBe(false);
};

test("S11 NEW-4: con el servidor lento, la otra pestaña no vuelve a entrar ni baja el catálogo", async ({
  page,
  context,
}) => {
  const other = await twoTabs(page, e2eSlowLeaverToken);
  await context.route(SIGN_OUT, async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  });
  const asked = downloads(context);
  await leave(page);
  // A third one, opened meanwhile, does not go in either.
  const third = await context.newPage();
  await third.goto("/sell");
  await expect
    .poll(async () => (await context.request.get("/api/login/account")).status(), { timeout: 15_000 })
    .toBe(401);
  for (const tab of [page, other, third]) await isOut(tab);
  await other.waitForTimeout(1000);
  for (const tab of [page, other, third]) await isOut(tab);
  expect(asked).toEqual([]);
});

test("S11 NEW-4: sin poder cerrar la sesión en el servidor, nadie vuelve a entrar con ella; se cierra cuando se puede", async ({
  page,
  context,
}) => {
  const other = await twoTabs(page, e2eOfflineLeaverToken);
  await context.route(SIGN_OUT, (route) => route.abort("internetdisconnected"));
  const asked = downloads(context);
  await leave(page);
  for (const tab of [page, other]) await isOut(tab);
  await other.goto("/sell");
  await isOut(other);
  expect(asked).toEqual([]);
  await context.unroute(SIGN_OUT);
  const closed = other.waitForResponse((response) => response.url().endsWith("/signOut") && response.ok());
  await other.evaluate(() => dispatchEvent(new Event("online")));
  await closed;
  expect((await other.request.get("/api/login/account")).status()).toBe(401);
});

test("S11 NEW-6: «Salir» antes de saber quién está: la respuesta que llega tarde no vuelve a entrar, y la sesión se cierra", async ({
  page,
  context,
}) => {
  let answer = (): void => undefined;
  const isAnswered = new Promise<void>((resolve) => (answer = resolve));
  await context.route("**/api/login/account", async (route) => {
    await isAnswered;
    await route.continue();
  });
  const asked = downloads(context);
  await signedIn(page, "/sell", e2eUnknownLeaverToken);
  // It does not wait to know who is in (S11 NEW-17).
  const closed = page.waitForResponse(SIGN_OUT);
  await page.locator('button[aria-haspopup="menu"][data-tip]').first().click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
  await closed;
  await isOut(page);
  answer();
  await page.waitForTimeout(1000);
  await isOut(page);
  expect(asked).toEqual([]);
  expect((await page.request.get("/api/login/account")).status()).toBe(401);
});

test("S11 NEW-19: al volver a entrar en la misma página, nada se puede hacer ni se ve de quien salió hasta saber quién entró", async ({
  page,
  context,
}) => {
  await signedIn(page, "/sell", e2eBackToken);
  await leave(page);
  await isOut(page);
  let answer = (): void => undefined;
  const isAnswered = new Promise<void>((resolve) => (answer = resolve));
  await context.route("**/api/login/account", async (route) => {
    await isAnswered;
    await route.continue();
  });
  await context.addCookies([
    {
      ...{ name: "__Host-session", value: e2eConfirmedToken, domain: "localhost", path: "/" },
      ...{ secure: true, httpOnly: true, sameSite: "Lax" as const },
    },
  ]);
  // As Ingreso does once the phone let the computer in: without loading the page again.
  await page.evaluate(() => {
    history.pushState(null, "", "/sell");
    dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page.getByRole("heading", { name: "Vender", level: 1 })).toBeVisible();
  await expect(page.getByPlaceholder("Buscá un producto para sumarlo")).toHaveCount(0);
  await expect(page.getByText("usuario1@ejemplo.com")).toHaveCount(0);
  answer();
  await expect(page.getByPlaceholder("Buscá un producto para sumarlo")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("usuario1@ejemplo.com")).toBeVisible();
});
