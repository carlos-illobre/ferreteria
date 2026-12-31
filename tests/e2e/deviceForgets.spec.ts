// RNF-29 RF-US-24 RNF-13 (ADR-0047 §4; S1 UI-1, UI-2): the device forgets what the person may no longer see, on the
// real backend: a role taken away takes the device's catalog (costs and stock) with it, also after reloading; the
// same account signing in again keeps its catalog, another one finds neither the catalog nor the sale of the one
// before; and a permission taken away while a screen is open loads that screen again without what it showed.
import { expect, test, type Browser, type Page, type Response } from "@playwright/test";
import {
  e2eBarePhoneToken,
  e2eNoRolesEmail,
  e2eConfirmedToken,
  e2eNoRolesToken,
  e2ePhoneToken,
} from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const CATALOG = "ferrebress-catalog";
const SALE = "/|ferrebress-sale";

const answered = (page: Page, path: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(path) && response.ok());

const catalogDbs = (page: Page): Promise<string[]> =>
  page.evaluate(async () => (await indexedDB.databases()).map(({ name }) => String(name)));

const keptLines = (page: Page): Promise<number | null> =>
  page.evaluate((key) => {
    // Kept with whose it is (personValue, S6 UI-2): { who, value }.
    const kept = sessionStorage.getItem(key);
    if (kept === null) return null;
    const { value } = JSON.parse(kept) as { value: string };
    return (JSON.parse(value) as { lines: unknown[] }).lines.length;
  }, SALE);

const newPage = async (browser: Browser): Promise<Page> =>
  (await browser.newContext({ baseURL: String(test.info().project.use.baseURL) })).newPage();

// The row of an account in Administración: the innermost block with its email and its key.
const rowOf = (page: Page, email: string): ReturnType<Page["locator"]> =>
  page
    .locator("div")
    .filter({ hasText: email })
    .filter({ has: page.getByRole("button", { name: "Cambiar los roles" }) })
    .last();

// The first invented user gives or takes a role from the account without roles, in Administración.
const switchRole = async (page: Page, role: RegExp, path: string): Promise<void> => {
  await page.goto("/users");
  await rowOf(page, e2eNoRolesEmail).getByRole("button", { name: "Cambiar los roles" }).click();
  await page.getByRole("checkbox", { name: role }).click();
  const isSaved = answered(page, path);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await isSaved;
};

test("S1 UI-1 RNF-29: a quien le quitan el rol se le borra el catálogo del dispositivo, también al recargar", async ({
  page,
  browser,
}) => {
  await signedIn(page, "/users");
  await switchRole(page, /^\s*Mostrador/, "/api/admin/giveRole");
  const other = await newPage(browser);
  await signedIn(other, "/catalog", e2eNoRolesToken);
  await expect(other.getByText("Cable unipolar").first()).toBeVisible();
  await expect.poll(() => catalogDbs(other)).toContain(CATALOG);
  await switchRole(page, /^\s*Mostrador/, "/api/admin/takeRole");
  await expect(other.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
  await expect.poll(() => catalogDbs(other)).not.toContain(CATALOG);
  const asked: string[] = [];
  other.on("request", (request) => {
    if (request.url().includes("/api/catalog/")) asked.push(request.url());
  });
  await other.reload();
  await expect(other.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
  expect(await catalogDbs(other)).not.toContain(CATALOG);
  expect(asked).toEqual([]);
  // A context of its own outlives the test: open, it would go on reacting to the next tests' changes.
  await other.context().close();
});

test("S1 UI-1 RNF-29 RNF-13: la misma cuenta vuelve a entrar con su catálogo; otra no encuentra ni el catálogo ni la venta", async ({
  browser,
}) => {
  const phone = await (await phoneContext(browser)).newPage();
  await signedIn(phone, "/sell", e2ePhoneToken);
  await phone.getByPlaceholder(/^Buscá un producto/).fill("cable");
  await phone
    .getByRole("option", { name: /Cable unipolar/ })
    .first()
    .click();
  await expect.poll(() => keptLines(phone)).toBe(1);
  await expect.poll(() => catalogDbs(phone)).toContain(CATALOG);
  // That session ends (the phone's new day): the same account signs in again and only asks what changed.
  await phone.context().clearCookies();
  const full: string[] = [];
  phone.on(
    "request",
    (request) => void (request.url().endsWith("/api/catalog/full") && full.push(request.url())),
  );
  const caughtUp = phone.waitForResponse((response) => response.url().includes("/api/catalog/changes?"));
  await signedIn(phone, "/sell", e2ePhoneToken);
  await caughtUp;
  expect([full, await keptLines(phone)]).toEqual([[], 1]);
  // Someone else signs in on the same phone.
  await phone.context().clearCookies();
  const downloaded = phone.waitForResponse((response) => response.url().endsWith("/api/catalog/full"));
  await signedIn(phone, "/sell", e2eBarePhoneToken);
  expect((await downloaded).ok()).toBe(true);
  await expect.poll(() => keptLines(phone)).toBe(0);
  await phone.context().close();
});

const roleName = "Correos y roles de prueba";

const makeRole = async (page: Page): Promise<void> => {
  await page.goto("/roles");
  await page.getByRole("button", { name: "Nuevo rol" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill(roleName);
  await page.getByRole("checkbox", { name: /^\s*Dar roles/ }).click();
  await page.getByRole("checkbox", { name: /^\s*Autorizar correos/ }).click();
  const isCreated = answered(page, "/api/roles/save");
  await page.getByRole("button", { name: "Crear el rol" }).click();
  await isCreated;
};

const openRole = async (page: Page): Promise<void> => {
  await page.goto("/roles");
  await page.getByRole("button", { name: new RegExp(`^${roleName}`) }).click();
};

const takePermission = async (page: Page, name: RegExp): Promise<void> => {
  await openRole(page);
  await page.getByRole("checkbox", { name }).click();
  const isSaved = answered(page, "/api/roles/save");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await isSaved;
};

const deleteRole = async (page: Page): Promise<void> => {
  await openRole(page);
  await page.getByRole("button", { name: /^Borrar/ }).click();
  const isDeleted = answered(page, "/api/roles/delete");
  await page.getByRole("button", { name: "Borrar el rol" }).click();
  await isDeleted;
};

// The role is deleted at the end: the account is left without roles, as permissions.spec.ts needs it.
test("S1 UI-2 RF-US-24: un permiso que le quitan con la pantalla abierta se va de la pantalla, que carga de nuevo", async ({
  page,
  browser,
}) => {
  // RF-US-17: a role that manages people, only a SuperAdministrador who just confirmed who they are.
  await signedIn(page, "/roles", e2eConfirmedToken);
  await makeRole(page);
  await switchRole(page, new RegExp(`^\\s*${roleName}`), "/api/admin/giveRole");
  const other = await newPage(browser);
  await signedIn(other, "/users", e2eNoRolesToken);
  await expect(other.getByText("Quién puede entrar")).toBeVisible();
  await expect(other.getByText("usuario2@ejemplo.com")).toBeVisible();
  const reloaded = answered(other, "/api/admin/admin");
  await takePermission(page, /^\s*Dar roles/);
  await reloaded;
  await expect(other.getByRole("button", { name: "Cambiar los roles" })).toHaveCount(0);
  await expect(other.getByPlaceholder("correo")).toBeVisible();
  await takePermission(page, /^\s*Autorizar correos/);
  await expect(other.getByText("Quién puede entrar")).toHaveCount(0);
  await expect(other.getByText("usuario2@ejemplo.com")).toHaveCount(0);
  await expect(other.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
  await deleteRole(page);
  await other.context().close();
});
