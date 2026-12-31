// CU-03 RF-AN-04 RF-RE-02 RF-US-22 (ADR-0052 §1): Anomalías by permission, on the computer and on the phone, on the
// real backend. The account without roles gets a role made for the test: with «Anomalías del negocio» it sees the business's
// anomalies, without «Marcar revisada», and Reportes counts them; without it, neither the menu nor Reportes says there
// are any; and as SuperAdministrador, Anomalías has those of the
// copies (RF-CF-13), with nothing of the business, and reviewing one asks to confirm who acts (RF-US-29). It ends without
// roles again, as permissions.spec.ts needs it.
import { expect, test, type Browser, type Locator, type Page, type Response } from "@playwright/test";
import { e2eConfirmedToken, e2eNoRolesEmail, e2eNoRolesToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const ROLE = "Mira anomalías";
const BUSINESS = "El precio cambió mientras se cobraba";

const answered = (page: Page, path: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(path) && response.ok());

const menu = (page: Page): Locator => page.getByRole("navigation", { name: "Menú" });

const mark = (page: Page, name: string): Promise<void> =>
  page.getByRole("checkbox", { name: new RegExp(`^\\s*${name}`) }).click();

// The first invented user, confirmed a moment ago, gives a role to the account or takes it, in Administración.
const switchRole = async (page: Page, role: string, action: "giveRole" | "takeRole"): Promise<void> => {
  await page.goto("/users");
  const key = page.getByRole("button", { name: "Cambiar los roles" });
  await page
    .locator("div")
    .filter({ hasText: e2eNoRolesEmail })
    .filter({ has: key })
    .last()
    .locator(key)
    .click();
  await mark(page, role);
  const isSaved = answered(page, `/api/admin/${action}`);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await isSaved;
};

const makeRole = async (page: Page): Promise<void> => {
  await page.goto("/roles");
  await page.getByRole("button", { name: "Nuevo rol" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill(ROLE);
  await mark(page, "Anomalías del negocio");
  await mark(page, "Reportes");
  const isSaved = answered(page, "/api/roles/save");
  await page.getByRole("button", { name: "Crear el rol" }).click();
  await isSaved;
};

const dropSeeing = async (page: Page): Promise<void> => {
  await page.goto("/roles");
  await page.getByRole("button", { name: new RegExp(`^${ROLE}`) }).click();
  await mark(page, "Anomalías del negocio");
  const isSaved = answered(page, "/api/roles/save");
  await page.getByRole("button", { name: /^Guardar/ }).click();
  await isSaved;
};

// The account's own screen: the computer's, or the phone's.
const accountPage = async (browser: Browser, isPhone: boolean): Promise<Page> => {
  const context = isPhone
    ? await phoneContext(browser)
    : await browser.newContext({
        baseURL: String(test.info().project.use.baseURL),
        serviceWorkers: "block",
        viewport: { width: 1366, height: 768 },
        locale: "es-AR",
        timezoneId: "America/Argentina/Buenos_Aires",
      });
  return context.newPage();
};

// A screen of «Más»: already open on the computer (these screens are in it), a sheet on the phone.
const showMore = async (page: Page): Promise<(name: string) => Locator> => {
  const isPhone = page.viewportSize()?.width === 390;
  if (isPhone) await menu(page).getByRole("button", { name: "Más" }).click();
  return (name) =>
    isPhone
      ? page.getByRole("menuitem", { name: new RegExp(`^${name}`) })
      : menu(page).getByRole("button", { name: new RegExp(`^${name}`) });
};

// «El negocio» of Reportes: under its switch on the computer, a card more on the phone.
const openBusiness = async (page: Page): Promise<void> => {
  await page.goto("/reports");
  await expect(page.getByText("Lo más vendido")).toBeVisible();
  const business = page.getByRole("radio", { name: "El negocio" });
  if (await business.count()) await business.click();
};

const seesTheBusiness = async (page: Page): Promise<void> => {
  await signedIn(page, "/anomalies", e2eNoRolesToken);
  await page.getByText(BUSINESS).first().click();
  await expect(page.getByText(/^Podés verla\./).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Marcar revisada" })).toHaveCount(0);
  await openBusiness(page);
  await expect(page.getByText("Anomalías abiertas")).toBeVisible();
};

const knowsOfNone = async (page: Page): Promise<void> => {
  await openBusiness(page);
  await expect(page.getByText("Se debe a proveedores")).toBeVisible();
  await expect(page.getByText("Anomalías abiertas")).toHaveCount(0);
  const entry = await showMore(page);
  await expect(entry("Reportes")).toBeVisible();
  await expect(entry("Administración")).toHaveCount(0);
  await page.goto("/anomalies");
  await expect(page.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
};

// RF-CF-13 RF-US-29: as SuperAdministrador, those of the copies and none of the business; marking one reviewed asks to
// confirm who acts, and cancelled it stays open.
const seesTheCopies = async (page: Page): Promise<void> => {
  await page.goto("/settings");
  const entry = await showMore(page);
  // Its first tab, with how many are open also in the menu.
  await entry("Administración").click();
  await expect(page).toHaveURL(/\/anomalies$/);
  await page.getByText("Una copia achicó mucho").first().click();
  await expect(page.getByText(BUSINESS)).toHaveCount(0);
  const visible = (text: string | RegExp): Locator => page.getByText(text).filter({ visible: true });
  await expect(visible("48 MB")).toBeVisible();
  await expect(visible("Te vamos a pedir que confirmes que sos vos.")).toBeVisible();
  await page.getByPlaceholder(/^(Por ejemplo: qué se hizo|Comentario para)/).fill("Era esperado");
  await page.getByRole("button", { name: "Marcar revisada" }).click();
  const gate = page.getByRole("dialog", { name: "Confirmá que sos vos" });
  await expect(gate).toBeVisible({ timeout: 15_000 });
  await gate.getByRole("button", { name: "Cancelar" }).click();
  await expect(gate).toBeHidden();
  await page.goto("/anomalies");
  await expect(page.getByText("Una copia achicó mucho").first()).toBeVisible();
};

for (const isPhone of [false, true]) {
  test(`RF-AN-04 RF-RE-02: Anomalías según el permiso, en ${isPhone ? "el celular" : "la compu"}`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(90_000);
    await signedIn(page, "/roles", e2eConfirmedToken);
    await makeRole(page);
    await switchRole(page, ROLE, "giveRole");
    const other = await accountPage(browser, isPhone);
    await seesTheBusiness(other);

    await dropSeeing(page);
    await knowsOfNone(other);

    await switchRole(page, ROLE, "takeRole");
    await switchRole(page, "SuperAdministrador", "giveRole");
    await seesTheCopies(other);

    await switchRole(page, "SuperAdministrador", "takeRole");
    await page.goto("/roles");
    await page.getByRole("button", { name: new RegExp(`^${ROLE}`) }).click();
    await page.getByRole("button", { name: /^Borrar/ }).click();
    const isDeleted = answered(page, "/api/roles/delete");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^Borrar/ })
      .click();
    await isDeleted;
    await other.context().close();
  });
}
