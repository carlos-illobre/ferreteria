// CU-19 RF-US-17 RF-US-18 RF-US-25 RF-US-32 RF-US-37 RF-RS-45, on the real backend: somebody with the Administrador alone
// sees Administración and nothing of the business nor the salaries; giving themselves RRHH asks for the fingerprint, and with it they see them; is
// offered neither Administrador nor SuperAdministrador; and deleting a role says who loses what. The account without roles
// is used, and ends without them again.
import { expect, test, type Locator, type Page, type Response } from "@playwright/test";
import { e2eConfirmedToken, e2eNoRolesEmail, e2eNoRolesToken } from "./e2eSession";
import { signedIn } from "./signedIn";

const ROLE = "Rol que se borra";

const answered = (page: Page, path: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(path) && response.ok());

const rowOf = (page: Page, email: string): Locator => {
  const key = page.getByRole("button", { name: "Cambiar los roles" });
  return page.locator("div").filter({ hasText: email }).filter({ has: key }).last();
};

const tick = async (page: Page, role: string, action: "giveRole" | "takeRole"): Promise<void> => {
  await page.goto("/users");
  await rowOf(page, e2eNoRolesEmail).getByRole("button", { name: "Cambiar los roles" }).click();
  await page.getByRole("checkbox", { name: new RegExp(`^\\s*${role}`) }).click();
  const isSaved = answered(page, `/api/admin/${action}`);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await isSaved;
};

test("RF-US-17 RF-US-32: quien solo administra se da RRHH y ve los sueldos, y borrar un rol dice quién pierde qué", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  await signedIn(page, "/users", e2eConfirmedToken);
  await tick(page, "Administrador", "giveRole");

  const other = await (
    await browser.newContext({ baseURL: String(test.info().project.use.baseURL), serviceWorkers: "block" })
  ).newPage();
  await signedIn(other, "/roles", e2eNoRolesToken);
  const menu = other.getByRole("navigation", { name: "Menú" });
  await expect(menu.getByRole("button", { name: /^Administración/ })).toBeVisible();
  for (const name of ["Vender", "Ventas del día y caja", "Costos", "RRHH", "Reportes"])
    await expect(menu.getByRole("button", { name, exact: true })).toHaveCount(0);
  await expect(other.getByRole("tab")).toHaveText([/^Anomalías/, "Parámetros", "Usuarios", "Roles"]);
  // The protected ones, only to read.
  for (const name of [/^SuperAdministrador/, /^Administrador/]) {
    await other.getByRole("button", { name }).click();
    await expect(other.getByRole("button", { name: /^(Borrar|Guardar cambios)$/ })).toHaveCount(0);
  }
  expect((await other.request.get("/api/payslips/people")).status()).toBe(403);

  // RF-US-29: giving oneself the salaries asks for the fingerprint; cancelled, nothing changes.
  await other.goto("/users");
  await rowOf(other, e2eNoRolesEmail).getByRole("button", { name: "Cambiar los roles" }).click();
  await other.getByRole("checkbox", { name: /^\s*RRHH/ }).click();
  await expect(other.getByText("Para hacer este cambio te pedimos que confirmes que sos vos.")).toBeVisible();
  await other.getByRole("button", { name: "Guardar", exact: true }).click();
  const gate = other.getByRole("dialog", { name: "Confirmá que sos vos" });
  await gate.getByRole("button", { name: "Cancelar" }).click();
  await expect(gate).toBeHidden();
  expect((await other.request.get("/api/payslips/people")).status()).toBe(403);
  await tick(page, "RRHH", "giveRole");
  await expect(menu.getByRole("button", { name: "RRHH" })).toBeVisible();
  expect((await other.request.get("/api/payslips/people")).status()).toBe(200);
  await other.goto("/users");
  await rowOf(other, e2eNoRolesEmail).getByRole("button", { name: "Cambiar los roles" }).click();
  await expect(other.getByRole("checkbox", { name: /^\s*(Super)?Administrador/ })).toHaveCount(0);
  await other.getByRole("button", { name: "Cancelar" }).click();
  await tick(other, "RRHH", "takeRole");

  await other.goto("/roles");
  await other.getByRole("button", { name: "Nuevo rol" }).click();
  await other.getByLabel("Nombre", { exact: true }).fill(ROLE);
  // RF-US-17: the ones that decide who administers are off, and say why.
  await expect(
    other.getByText("Decide quién administra: solo un SuperAdministrador puede sumarlo"),
  ).toHaveCount(4);
  await other.getByRole("checkbox", { name: /^\s*Contar stock/ }).click();
  const isMade = answered(other, "/api/roles/save");
  await other.getByRole("button", { name: "Crear el rol" }).click();
  await isMade;
  await tick(other, ROLE, "giveRole");
  await other.goto("/roles");
  await other.getByRole("button", { name: new RegExp(`^${ROLE}`) }).click();
  await other.getByRole("button", { name: /^Borrar/ }).click();
  const ask = other.getByRole("dialog", { name: `Borrar el rol «${ROLE}»` });
  await expect(ask).toContainText("1 persona tiene este rol: lo pierde.");
  await expect(ask).toContainText(`${e2eNoRolesEmail} (vos)`);
  await expect(ask).toContainText("Perdés este permiso, que ningún otro rol te da: Contar stock.");
  const isDeleted = answered(other, "/api/roles/delete");
  await ask.getByRole("button", { name: "Borrar el rol" }).click();
  await isDeleted;

  await tick(page, "Administrador", "takeRole");
  await other.context().close();
});
