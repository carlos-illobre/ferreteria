// RF-US-18 RF-US-20 RF-US-22 (ADR-0047 §3, §5): Administración for someone with only part of its permissions, on the
// real backend. The first invented user makes a role with «Autorizar correos» and «Dar roles» and gives it to the
// account without roles; that account sees who may sign in without the parameters, may add an account, changes only
// the common roles of whoever has no Administrador and takes away only the accounts without a fixed role. The role is
// deleted at the end: the account is left without roles, as permissions.spec.ts needs it.
import { expect, test, type Page, type Response } from "@playwright/test";
import { e2eConfirmedToken, e2eNoRolesEmail, e2eNoRolesToken } from "./e2eSession";
import { sectionOf } from "./paramSections";
import { signedIn } from "./signedIn";

const roleName = "Correos de prueba";

const answered = (page: Page, path: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(path) && response.ok());

// The row of an account in the list: the innermost block with its email and its avatar («U1»).
const rowOf = (page: Page, email: string): ReturnType<Page["locator"]> =>
  page
    .locator("div")
    .filter({ has: page.getByText(email, { exact: true }) })
    .filter({ has: page.getByText(/^U\d+$/) })
    .last();

const makeRole = async (page: Page, permissions: RegExp[]): Promise<void> => {
  // RF-US-17: a role to manage people and roles, only a SuperAdministrador who confirmed who they are.
  await signedIn(page, "/roles", e2eConfirmedToken);
  await page.getByRole("button", { name: "Nuevo rol" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill(roleName);
  for (const name of permissions) await page.getByRole("checkbox", { name }).click();
  const isCreated = answered(page, "/api/roles/save");
  await page.getByRole("button", { name: "Crear el rol" }).click();
  await isCreated;
};

const giveRole = async (page: Page): Promise<void> => {
  await page.goto("/users");
  await rowOf(page, e2eNoRolesEmail).getByRole("button", { name: "Cambiar los roles" }).click();
  await page.getByRole("checkbox", { name: new RegExp(`^\\s*${roleName}`) }).click();
  const isGiven = answered(page, "/api/admin/giveRole");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await isGiven;
};

const deleteRole = async (page: Page): Promise<void> => {
  await page.goto("/roles");
  await page.getByRole("button", { name: new RegExp(`^${roleName}`) }).click();
  await page.getByRole("button", { name: /^Borrar/ }).click();
  const isDeleted = answered(page, "/api/roles/delete");
  await page.getByRole("button", { name: "Borrar el rol" }).click();
  await isDeleted;
};

test("RF-US-22: con «Autorizar correos» y «Dar roles», Administración muestra solo lo que esa persona puede hacer", async ({
  page,
  browser,
}) => {
  await makeRole(page, [/^\s*Autorizar correos/, /^\s*Dar roles/]);
  await giveRole(page);
  const other = await (
    await browser.newContext({ baseURL: String(test.info().project.use.baseURL) })
  ).newPage();
  // The address saved from when Administración was one screen takes to the part it may see.
  await signedIn(other, "/admin", e2eNoRolesToken);
  await expect(other).toHaveURL(/\/users$/);

  await expect(other.getByText("Quién puede entrar")).toBeVisible();
  // The only tab of its section: none is drawn, and the others do not open by their address.
  await expect(other.getByRole("tab")).toHaveCount(0);
  await expect(other.getByText("Porcentajes de ganancia")).toHaveCount(0);
  // ADR-0047 §9: the notice by permission for the SuperAdministradores does not reach it.
  await expect(other.getByText("Al arrancar, el sistema")).toHaveCount(0);
  await expect(other.getByPlaceholder("correo")).toBeVisible();
  // RF-US-20: the first invented user has the two protected roles: their access is not for this account, nor are those two;
  // any other role of theirs, yes (RF-US-18).
  const first = rowOf(other, "usuario1@ejemplo.com");
  await expect(first).toContainText("SuperAdministrador");
  await first.getByRole("button", { name: "Cambiar los roles" }).click();
  const theirs = other.getByRole("dialog", { name: "Roles de la persona" });
  await expect(theirs.getByRole("checkbox", { name: /^\s*Mostrador/ })).toBeVisible();
  await expect(theirs.getByRole("checkbox", { name: /^\s*(Super)?Administrador/ })).toHaveCount(0);
  await theirs.getByRole("button", { name: "Cancelar" }).click();
  await expect(first.getByRole("button", { name: "Quitar el acceso" })).toHaveCount(0);
  // Without «Darse roles», not one's own either.
  await expect(rowOf(other, e2eNoRolesEmail)).toContainText(roleName);
  await expect(rowOf(other, e2eNoRolesEmail).getByRole("button", { name: "Cambiar los roles" })).toHaveCount(
    0,
  );
  // RF-US-18: the second has only a common role: its common roles may change, never a fixed one.
  const second = rowOf(other, "usuario2@ejemplo.com");
  await expect(second.getByRole("button", { name: "Quitar el acceso" })).toBeVisible();
  await second.getByRole("button", { name: "Cambiar los roles" }).click();
  const sheet = other.getByRole("dialog", { name: "Roles de la persona" });
  await expect(sheet.getByRole("checkbox", { name: /^\s*Mostrador/ })).toBeVisible();
  await expect(sheet.getByRole("checkbox", { name: /^\s*Administrador/ })).toHaveCount(0);
  await expect(sheet.getByRole("checkbox", { name: /^\s*SuperAdministrador/ })).toHaveCount(0);
  await sheet.getByRole("button", { name: "Cancelar" }).click();

  // RF-US-01: and it may add an account and take it away again.
  await other.getByPlaceholder("correo").fill("usuario7@ejemplo.com");
  const isAdded = answered(other, "/api/admin/addUser");
  await other.getByRole("button", { name: "Agregar", exact: true }).click();
  await isAdded;
  const isRemoved = answered(other, "/api/admin/removeUser");
  await rowOf(other, "usuario7@ejemplo.com").getByRole("button", { name: "Quitar el acceso" }).click();
  await other
    .getByRole("dialog", { name: "¿Quitar el acceso?" })
    .getByRole("button", { name: "Quitar el acceso" })
    .click();
  await isRemoved;

  await other.goto("/shop-hours");
  await expect(other.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();

  await deleteRole(page);
  // A context of its own outlives the test: open, it would go on reacting to the next tests' changes.
  await other.context().close();
});

test("RF-US-22: con «Parámetros del negocio» solo, Administración tiene los parámetros y el horario, sin las copias, la actividad ni las personas", async ({
  page,
  browser,
}) => {
  await makeRole(page, [/^\s*Parámetros del negocio/]);
  await giveRole(page);
  const other = await (
    await browser.newContext({ baseURL: String(test.info().project.use.baseURL) })
  ).newPage();
  await signedIn(other, "/admin", e2eNoRolesToken);
  await expect(sectionOf(other, "Precios")).toBeVisible();
  await expect(sectionOf(other, "Datos públicos")).toHaveCount(0);
  await expect(other.getByRole("tab")).toHaveText(["Parámetros", "Horario del local"]);
  await expect(other.getByText("Correo de Privacidad")).toHaveCount(0);
  await expect(other.getByText("Versiones anteriores que se guardan")).toHaveCount(0);
  await expect(other.getByRole("heading", { name: "Copias de seguridad" })).toHaveCount(0);
  await expect(other.getByRole("heading", { name: "Actividad" })).toHaveCount(0);
  for (const path of ["/users", "/roles", "/audit", "/secrets", "/processes", "/feedback"]) {
    await other.goto(path);
    await expect(other.getByText("No tenés permiso para ver esta pantalla.")).toBeVisible();
  }
  await deleteRole(page);
  await other.context().close();
});
