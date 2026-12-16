// CU-02 Administración (/admin): the approved look of the screen, its views, layers and states.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openAdmin = (page: Page, mode: Mode = "light"): Promise<void> =>
  open(page, "/admin", { mode, ready: "Quién puede entrar" });

// The first parameter, in sight on both devices.
const first = (page: Page): Promise<void> => page.getByLabel("Primero", { exact: true }).click();

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openAdmin(page, mode);
    await shot(page, "admin-default");
  });
}

// The computer shows one group of parameters at a time; the phone has them all, one under the other.
// Stock, Compras, Avisos and Ingreso are the same grid of single values as the foot of Precios: only
// the groups with a look of their own (sets of values, the categories), and Compras for the AI cap (RF-CF-04).
for (const group of ["Ventas", "Compras", "Costos fijos"]) {
  test(`group ${group}`, async ({ page }) => {
    test.skip(isPhone());
    await openAdmin(page);
    await page.getByRole("radio", { name: group }).click();
    await shot(page, `admin-group-${group.toLowerCase().replace(" ", "-")}`);
  });
}

test("add an account (phone: a sheet)", async ({ page }) => {
  test.skip(!isPhone());
  await openAdmin(page);
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await page.getByRole("dialog", { name: "Autorizar un correo" }).waitFor();
  await shot(page, "admin-add-user");
});

test.describe("states", () => {
  test.beforeEach(({ page }) => openAdmin(page));

  test("changed", async ({ page }) => {
    await first(page);
    await page.getByLabel("Primero", { exact: true }).fill("350");
    await shot(page, "admin-changed");
  });

  test("invalid", async ({ page }) => {
    await first(page);
    await page.getByLabel("Primero", { exact: true }).fill("-5");
    await shot(page, "admin-invalid");
  });

  test("email not valid", async ({ page }) => {
    if (isPhone()) {
      await page.getByRole("button", { name: "Agregar", exact: true }).click();
      await page.getByPlaceholder("correo@gmail.com").fill("juan");
      await page.getByRole("button", { name: "Autorizar" }).click();
    } else {
      await page.getByPlaceholder("correo@gmail.com").fill("juan");
      await page.getByRole("button", { name: "Agregar", exact: true }).click();
    }
    await shot(page, "admin-email-invalid");
  });
});
