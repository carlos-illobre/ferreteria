// CU-19 RF-US-38, on the real backend: in Usuarios, choosing a person shows their roles, everything they can do and by which role,
// and what they cannot; it follows what changes, here or on another device; and only the SuperAdministrador gets it. The account
// without roles is used, and ends without them again.
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { e2eConfirmedToken, e2eNoRolesEmail, e2eNoRolesToken } from "./e2eSession";
import { marked, markRow, press } from "./keyboardSteps";
import { signedIn } from "./signedIn";

const PERSON = "usuario2@ejemplo.com";
const path = `/api/admin/userAccess?email=${encodeURIComponent(PERSON)}`;

// The card beside the list: the innermost block with that heading.
const panel = (page: Page, title = "Qué puede hacer"): Locator =>
  page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) })
    .last();
const choose = async (page: Page, email: string): Promise<void> => {
  await page.locator("[data-mark-main]").filter({ hasText: email }).click();
};
const post = async (page: Page, action: "giveRole" | "takeRole", roleId: string): Promise<void> => {
  const answer = await page.request.post(`/api/admin/${action}`, {
    data: { email: e2eNoRolesEmail, roleId },
    headers: { "Idempotency-Key": crypto.randomUUID(), Origin: new URL(page.url()).origin },
  });
  expect(answer.status()).toBe(200);
};
const otherDevice = async (browser: Browser, token: string): Promise<Page> => {
  const baseURL = String(test.info().project.use.baseURL);
  const page = await (await browser.newContext({ baseURL, serviceWorkers: "block" })).newPage();
  await signedIn(page, "/users", token);
  return page;
};
const roleId = async (page: Page, name: string): Promise<string> => {
  const { roles } = (await (await page.request.get("/api/roles/roles")).json()) as {
    roles: { id: string; name: string }[];
  };
  return roles.find((role) => role.name === name)?.id ?? "";
};

test("RF-US-38: qué puede y qué no, qué rol se lo da, buscarlo, y de ahí al rol", async ({ page }) => {
  await signedIn(page, "/users");
  await choose(page, PERSON);
  const access = panel(page);
  await expect(access.getByRole("region", { name: "Sus roles" })).toContainText("Mostrador");
  const can = access.getByRole("region", { name: "Puede", exact: true });
  const cannot = access.getByRole("region", { name: "No puede" });
  await expect(can.getByRole("listitem").filter({ hasText: "Armar una venta" })).toContainText(
    "Puede · Se lo da Mostrador",
  );
  await expect(cannot.getByRole("listitem").filter({ hasText: "Anular una venta" })).toContainText(
    "No puede",
  );

  await access.getByRole("radio", { name: /^Puede/ }).click();
  await expect(cannot).toHaveCount(0);
  await access.getByRole("radio", { name: "Todos" }).click();
  await access.getByPlaceholder("Buscá un permiso").fill("sugerencias");
  await expect(access.getByRole("listitem")).toHaveCount(1);
  await access.getByPlaceholder("Buscá un permiso").fill("no existe");
  await expect(access.getByText("Nada con «no existe»")).toBeVisible();
  await access.getByRole("button", { name: "Ver todos" }).click();
  await expect(can).toBeVisible();

  // The list stays at hand to go on to another person.
  await choose(page, e2eNoRolesEmail);
  await expect(access.getByText("Ninguno todavía")).toBeVisible();
  await expect(can).toContainText("Solo lo que puede cualquiera que entra");

  await choose(page, PERSON);
  await access.getByRole("button", { name: "Mostrador", exact: true }).click();
  await expect(page).toHaveURL(/\/roles\?role=/);
  await expect(page.getByRole("heading", { name: "Mostrador" })).toBeVisible();
});

test("RF-US-38 RF-US-24: muestra cómo quedó al cambiarle los roles, acá o en otro dispositivo", async ({
  page,
  browser,
}) => {
  await signedIn(page, "/users");
  await choose(page, e2eNoRolesEmail);
  const access = panel(page);
  await access.getByRole("button", { name: "Cambiar sus roles" }).click();
  await page.getByRole("checkbox", { name: /^\s*Mostrador/ }).click();
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(access.getByText("Puede · Se lo da Mostrador").first()).toBeVisible();

  const other = await otherDevice(browser, e2eConfirmedToken);
  await post(other, "takeRole", await roleId(other, "Mostrador"));
  await expect(access.getByText("Ninguno todavía")).toBeVisible();
  await expect(page.locator("[data-mark]").filter({ hasText: e2eNoRolesEmail })).toContainText("Sin roles");
  await other.context().close();
});

test("RF-US-38 RF-US-17: solo un SuperAdministrador: a los demás no se les ofrece ni se les manda, y a quien se lo sacan se le va", async ({
  page,
  browser,
}) => {
  await signedIn(page, "/users", e2eConfirmedToken);
  await post(page, "giveRole", "admin");
  const other = await otherDevice(browser, e2eNoRolesToken);
  await expect(other.getByText(PERSON)).toBeVisible();
  await expect(other.locator("[data-mark-main]")).toHaveCount(0);
  await expect(other.getByText(/Tocá a una persona/)).toHaveCount(0);
  expect((await other.request.get(path)).status()).toBe(403);

  // Made SuperAdministrador, the open screen offers it; giving oneself a role opens it again with the same person.
  await post(page, "giveRole", "superAdmin");
  await choose(other, e2eNoRolesEmail);
  const own = panel(other, "Qué podés hacer");
  await own.getByRole("button", { name: "Cambiar tus roles" }).click();
  await other.getByRole("checkbox", { name: /^\s*Mostrador/ }).click();
  await other.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(own.getByText("Podés · Te lo da Mostrador").first()).toBeVisible();

  await choose(other, PERSON);
  await expect(panel(other)).toContainText("Puede · Se lo da Mostrador");
  await post(page, "takeRole", "superAdmin");
  await expect(panel(other)).toHaveCount(0);
  await expect(other.locator("[data-mark-main]")).toHaveCount(0);
  expect((await other.request.get(path)).status()).toBe(403);
  await other.context().close();
  await post(page, "takeRole", "admin");
  await post(page, "takeRole", await roleId(page, "Mostrador"));
});

test("RF-US-38 RF-TE-06 RF-TE-08: con las flechas y Enter se pasa de una persona a otra, y Tab va al buscador", async ({
  page,
}) => {
  await signedIn(page, "/users");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await markRow(page, PERSON);
  await press(page, "Enter");
  await expect(panel(page)).toContainText(PERSON);
  await press(page, "ArrowDown", "Enter");
  await expect(panel(page)).not.toContainText(PERSON);
  await expect(marked(page)).toHaveCount(1);
  await press(page, "Tab");
  await expect(page.getByPlaceholder("Buscá un permiso")).toBeFocused();
});

test.describe("el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("RF-US-38: se abre en su página y vuelve a la lista", async ({ page }) => {
    await signedIn(page, "/users");
    await choose(page, PERSON);
    const own = page.getByRole("dialog", { name: "Qué puede hacer" });
    await expect(own.getByText("Puede · Se lo da Mostrador").first()).toBeVisible();
    await own.getByRole("button", { name: "Usuarios" }).click();
    await expect(own).toHaveCount(0);
    await expect(page.getByText("Quién puede entrar")).toBeVisible();
  });
});
