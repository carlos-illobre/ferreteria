// RF-US-31 (RNF-29, ADR-0029 §4, ADR-0031 §5): a device whose account is taken away while it is open forgets the
// catalog (costs and stock) and the sale in progress and ends at Ingreso, the computer and the phone alike; a session
// that only ended (Chrome closed, the phone's new day) keeps the catalog, so the next one does not download it again.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { e2eExpiredToken, e2eRemovedPhoneToken, e2eRemovedToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const CATALOG = "ferrebress-catalog";
const SALE = "/|ferrebress-sale";

const catalogDbs = (page: Page): Promise<string[]> =>
  page.evaluate(async () => (await indexedDB.databases()).map(({ name }) => String(name)));

const keptKeys = (page: Page): Promise<string[]> => page.evaluate(() => Object.keys(sessionStorage));

// Vender with a product in the sale: the device keeps the sale and the catalog.
const selling = async (page: Page, token?: string): Promise<void> => {
  await signedIn(page, "/sell", token);
  await page.getByPlaceholder(/^Buscá un producto/).fill("cable");
  await page
    .getByRole("option", { name: /Cable unipolar/ })
    .first()
    .click();
  await expect.poll(() => keptKeys(page)).toContain(SALE);
  await expect.poll(() => catalogDbs(page)).toContain(CATALOG);
};

const phoneSelling = async (browser: Browser): Promise<Page> => {
  const phone = await (await phoneContext(browser)).newPage();
  await selling(phone, e2eRemovedPhoneToken);
  return phone;
};

// The first user, on another computer, takes the third user's access away in Administración.
const removeThirdUser = async (browser: Browser): Promise<void> => {
  const admin = await (await browser.newContext({ baseURL: test.info().project.use.baseURL })).newPage();
  await signedIn(admin, "/users");
  const row = admin
    .locator("div")
    .filter({ hasText: "usuario3@ejemplo.com" })
    .filter({ has: admin.getByRole("button", { name: "Quitar el acceso" }) })
    .last();
  const removed = admin.waitForResponse((r) => r.url().endsWith("/api/admin/removeUser") && r.ok());
  await row.getByRole("button", { name: "Quitar el acceso" }).click();
  await admin
    .getByRole("dialog", { name: "¿Quitar el acceso?" })
    .getByRole("button", { name: "Quitar el acceso" })
    .click();
  await removed;
  // A context of its own outlives the test: open, it would go on reacting to the next tests' changes.
  await admin.context().close();
};

// How many times Ingreso is opened from here on; it takes a moment, as with a bad signal.
const entrances = async (page: Page): Promise<() => number> => {
  let count = 0;
  await page.route(
    (url) => url.pathname === "/",
    async (route) => {
      await new Promise((done) => setTimeout(done, 400));
      // One that another navigation cut has nobody to answer.
      await route.continue().catch(() => undefined);
    },
  );
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) count += 1;
  });
  return () => count;
};

// The browser takes 3 s to open again the channel the server closed, and hears it there.
const heard = { timeout: 10_000 };

const isOut = async (page: Page): Promise<void> => {
  await expect(page).toHaveURL((url) => url.pathname === "/", heard);
  await expect.poll(() => catalogDbs(page)).not.toContain(CATALOG);
  expect(await keptKeys(page)).not.toContain(SALE);
};

test("RF-US-31: al quitar el correo de una cuenta, su compu y su celular abiertos van al ingreso sin el catálogo ni la venta", async ({
  page,
  browser,
}) => {
  await selling(page, e2eRemovedToken);
  const phone = await phoneSelling(browser);
  const opened = await Promise.all([page, phone].map(entrances));
  await removeThirdUser(browser);
  await isOut(page);
  await expect(page.getByText("Entrá con tu celular")).toBeVisible();
  await isOut(phone);
  // The channel and every refused request say it: it leaves once, or a navigation would cut the one before.
  expect(opened.map((count) => count())).toEqual([1, 1]);
  await phone.context().close();
});

test("RF-US-31: una sesión que solo venció abre el ingreso y el dispositivo guarda el catálogo", async ({
  page,
}) => {
  await selling(page);
  await signedIn(page, "/sell", e2eExpiredToken);
  await expect(page.getByText("Entrá con tu celular")).toBeVisible();
  expect(await catalogDbs(page)).toContain(CATALOG);
});
