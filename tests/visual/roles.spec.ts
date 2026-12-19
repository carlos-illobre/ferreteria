// CU-19 Roles (/roles): the approved look of the screen, its layers and its states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openRoles = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/roles", { mode, ready: "SuperAdministrador" });

// A role of the list: beside it on the computer, in its page on the phone.
const openRole = (page: Page, name: string): Promise<void> =>
  page.getByRole("button", { name: new RegExp(`^${name}`) }).click();

const mark = (page: Page, name: string): Promise<void> =>
  page.getByRole("checkbox", { name: new RegExp(`^\\s*${name}`) }).click();

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openRoles(page, mode);
    await shot(page, "roles-default");
  });
}

test.describe("fixed roles", () => {
  test.beforeEach(({ page }) => openRoles(page));

  // RF-US-17: the SuperAdministrador, only to read.
  test("superadmin", async ({ page }) => {
    await openRole(page, "SuperAdministrador");
    await shot(page, "roles-superadmin");
  });

  // RF-US-17: the Administrador, only its permissions.
  test("admin", async ({ page }) => {
    await openRole(page, "Administrador");
    await shot(page, "roles-admin");
  });
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openRoles(page));

  // RF-US-16: a new role; marking a permission marks what it needs, which stays marked.
  test("new with needs", async ({ page }) => {
    await page.getByRole("button", { name: "Nuevo rol" }).click();
    await mark(page, "Cambiar clientes");
    await shot(page, "roles-new");
  });

  // RF-US-16: the name is not repeated.
  test("name repeated", async ({ page }) => {
    await page.getByRole("button", { name: "Nuevo rol" }).click();
    await page.getByLabel("Nombre", { exact: true }).fill("mostrador");
    await page.getByRole("button", { name: "Crear el rol" }).click();
    await page.getByText("Ya hay un rol «Mostrador»: elegí otro nombre.").waitFor();
    await shot(page, "roles-name-repeated");
  });

  // RF-US-27: someone else changed «Depósito» while it was being edited.
  test("changed meanwhile", async ({ page }) => {
    if (isPhone()) await openRole(page, "Depósito");
    await mark(page, "Vender");
    await page.getByRole("button", { name: /^Guardar/ }).click();
    await page.getByText("Alguien cambió este rol mientras lo editabas.", { exact: false }).waitFor();
    await shot(page, "roles-changed");
  });

  // RF-US-25: deleting a role says how many people lose it.
  test("delete", async ({ page }) => {
    await openRole(page, "Mostrador");
    await page.getByRole("button", { name: /^Borrar/ }).click();
    await page.getByRole("dialog", { name: "Borrar el rol «Mostrador»" }).waitFor();
    await shot(page, "roles-delete");
  });
});
