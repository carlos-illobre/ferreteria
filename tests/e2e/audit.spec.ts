// CU-21 RF-AU-01 RF-AU-19: an action appears in Actividad against the real backend, with who did it, and opened it
// says why; on the computer and on the phone. S4 UI-2: one the server refused reads «No se hizo», with why.
import { expect, test, type Page } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { signedIn } from "./signedIn";

// A role made in Roles: an action of the invented user, recorded.
const makeRole = async (page: Page, name: string): Promise<void> => {
  await signedIn(page, "/roles");
  await page.getByRole("button", { name: "Nuevo rol" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByRole("checkbox", { name: /^\s*Caja/ }).click();
  const isCreated = page.waitForResponse(
    (response) => response.url().endsWith("/api/roles/save") && response.ok(),
  );
  await page.getByRole("button", { name: "Crear el rol" }).click();
  await isCreated;
};

test("RF-AU-19: una acción aparece en Actividad, con quién y por qué", async ({ page }) => {
  await makeRole(page, "Rol de Actividad");
  await page.goto("/audit");
  await page.getByRole("button", { name: /^Guardó el rol Rol de Actividad/ }).click();
  await expect(page.getByRole("complementary").getByText("usuario1@ejemplo.com")).toBeVisible();
  await expect(page.getByText(/Con el permiso «Roles»/)).toBeVisible();
});

// A role with the name of one that is there: the server refuses it (409 role_name_taken). The screen never sends it
// (it says so itself), so the request goes as the screen's would.
const repeatedRole = async (page: Page): Promise<number> => {
  const { baseURL } = test.info().project.use;
  const response = await page.request.post("/api/roles/save", {
    data: { id: null, version: 0, name: "Mostrador", description: "", permissions: ["sales.view"] },
    headers: {
      "Idempotency-Key": crypto.randomUUID(),
      "X-Api-Version": String(apiVersion),
      Origin: String(baseURL),
    },
  });
  return response.status();
};

test("S4 UI-2 RF-AU-10: lo que el servidor rechazó dice «No se hizo» y por qué, abierto también", async ({
  page,
}) => {
  await signedIn(page, "/audit");
  expect(await repeatedRole(page)).toBe(409);
  await page.reload();
  // Nothing was saved, so it touched no role: the row says only what it tried, and that it was not done.
  const row = page.getByRole("button", { name: /^Guardó el rol .*No se hizo/ }).first();
  await expect(row).toBeVisible();
  await row.click();
  await expect(page.getByText("Ya había otro rol con ese nombre.")).toBeVisible();
  await expect(page.getByRole("complementary").getByText("No se hizo.", { exact: true })).toBeVisible();
});

test.describe("en el celular", () => {
  test("RF-AU-19: una acción aparece en Actividad y se abre en su página", async ({ page }) => {
    await makeRole(page, "Rol del celular");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/audit");
    await page.getByText("Guardó el rol Rol del celular", { exact: true }).click();
    await expect(page.getByText("Qué se hizo", { exact: true })).toBeVisible();
    await expect(page.getByText(/Con el permiso «Roles»/)).toBeVisible();
  });
});
