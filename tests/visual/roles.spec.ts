// CU-19 Roles (/roles): the approved look of the screen, its layers and its states.
import { expect, test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openRoles = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/roles", { mode, ready: "SuperAdministrador" });

// The phone's page of a role slides in a frame after it is drawn (ui-kit/client/ui Page, useEnter): until then it stands off
// the screen, still, so a click would scroll its list blindly and Playwright would retry with another scroll each
// time. Acting once it is all in sight keeps the list where the click leaves it.
const pageIn = async (page: Page, title: string): Promise<void> => {
  if (isPhone()) await expect(page.getByRole("dialog", { name: title })).toBeInViewport({ ratio: 1 });
};

// A role of the list: beside it on the computer, in its page on the phone.
const openRole = async (page: Page, name: string): Promise<void> => {
  await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
  await pageIn(page, name);
};

// «Nuevo rol»: beside the list on the computer, in its page on the phone.
const startNew = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Nuevo rol" }).click();
  await pageIn(page, "Nuevo rol");
};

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
    await startNew(page);
    await mark(page, "Cambiar clientes");
    await shot(page, "roles-new");
  });

  // RF-US-16: the name is not repeated.
  test("name repeated", async ({ page }) => {
    await startNew(page);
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

  // RF-US-36: who can be given the role, and taking it away, which asks first with what is lost.
  test("give", async ({ page }) => {
    await openRole(page, "Depósito");
    await page.getByRole("button", { name: "Dárselo a alguien" }).click();
    await page.getByRole("dialog", { name: "Dar el rol «Depósito»" }).waitFor();
    await shot(page, "roles-give");
  });

  test("take", async ({ page }) => {
    await openRole(page, "Mostrador");
    await page.getByRole("button", { name: /^US.*usuario2@ejemplo\.com/s }).click();
    await page.getByRole("dialog", { name: "¿Quitarle el rol?" }).waitFor();
    await shot(page, "roles-take");
  });

  // RF-US-36: a role nobody has.
  test("nobody", async ({ page }) => {
    await startNew(page);
    await page.getByLabel("Nombre", { exact: true }).fill("Turno noche");
    await page.getByRole("button", { name: "Crear el rol" }).click();
    await page.getByText("Nadie tiene este rol todavía.").waitFor();
    await page.getByText("Se guardó el rol «Turno noche»").waitFor({ state: "hidden" });
    await shot(page, "roles-nobody");
  });

  // RF-US-25: deleting a role says how many people lose it.
  test("delete", async ({ page }) => {
    await openRole(page, "Mostrador");
    await page.getByRole("button", { name: /^Borrar/ }).click();
    await page.getByRole("dialog", { name: "Borrar el rol «Mostrador»" }).waitFor();
    await shot(page, "roles-delete");
  });
});

// ADR-0047 §2 RF-US-32: an account with Administrador and Mostrador, without SuperAdministrador (the mocks' «mock-roles»).
test.describe("a smaller account", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem("/|mock-roles", '["admin","mostrador"]'));
    await openRoles(page);
  });

  // RF-US-32: what the account does not have shows locked, with why.
  test("out of reach", async ({ page }) => {
    await openRole(page, "Depósito");
    await page.getByText("Cambiar clientes").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await shot(page, "roles-out-of-reach");
  });

  // ADR-0047 §2: a role someone with Administrador has, only to read, with why.
  test("held by admin", async ({ page }) => {
    await openRole(page, "Mostrador");
    await page.getByText("Lo tiene alguien que es Administrador", { exact: false }).waitFor();
    await shot(page, "roles-held-by-admin");
  });
});

// One strong button at a time: with something to save, «Guardar cambios» is it and «Nuevo rol» steps back.
test("a role with unsaved changes", async ({ page }) => {
  await open(page, "/roles", { ready: "SuperAdministrador" });
  await page.getByRole("button", { name: /^Mostrador/ }).click();
  await page.getByLabel(/^Descripción/).fill("Texto de prueba");
  await shot(page, "roles-unsaved");
});
