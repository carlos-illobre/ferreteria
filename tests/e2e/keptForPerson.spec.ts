// RNF-29 RF-GE-04 RF-US-10 (S6 UI-2, UI-4): what a tab keeps for a person is that person's (personValue; here the
// unsaved drawing; the sale in progress goes the same way, in keptSale.test.ts). With two tabs, one account leaves and another comes in through the other tab: the old tab,
// reloaded, opens nothing of the one before. The same account gets its work back. After «Salir», what is touched in
// the moment before Ingreso is not kept again.
import { expect, test, type Page } from "@playwright/test";
import { e2eProcessesEditToken, e2eToken } from "./e2eSession";
import { signedIn } from "./signedIn";

const keptKeys = (page: Page): Promise<string[]> => page.evaluate(() => Object.keys(sessionStorage));

// A diagram just created, with a lane drawn and not saved.
const unsavedDrawing = async (page: Page, name: string, token?: string): Promise<void> => {
  await signedIn(page, "/processes", token);
  await page.getByRole("button", { name: "Nuevo diagrama" }).click();
  await page.getByRole("textbox", { name: "Nombre" }).fill(name);
  await page.getByRole("button", { name: "Crear el diagrama" }).click();
  await page
    .getByRole("navigation", { name: "Agregar" })
    .getByRole("button", { name: /^Agregar carril/ })
    .click();
  await expect(page.getByText("Sin guardar")).toBeVisible();
};

test("S6 UI-2 RF-GE-04: con dos pestañas, otra cuenta no ve el dibujo sin guardar de la anterior; la misma, sí", async ({
  context,
}) => {
  const old = await context.newPage();
  await unsavedDrawing(old, "Dibujo de la cuenta 9", e2eProcessesEditToken);
  await old.reload();
  await expect(old.getByText("Sin guardar")).toBeVisible();
  // The ninth account leaves; the first one comes in through the other tab.
  const other = await context.newPage();
  await signedIn(other, "/processes", e2eToken);
  await expect(other.getByRole("button", { name: "Nuevo diagrama" })).toBeVisible();
  await old.reload();
  await expect(old.getByRole("button", { name: "Nuevo diagrama" })).toBeVisible();
  await expect(old.getByText("Sin guardar")).toHaveCount(0);
  await expect(old.getByRole("button", { name: "Guardar", exact: true })).toHaveCount(0);
  expect(await keptKeys(old)).not.toContain("/|ferrebress-diagram");
});

test("S6 UI-4 RNF-29: justo después de «Salir» no queda nada que tocar, ni nada guardado", async ({
  page,
}) => {
  // The session stays on the server: the other tests sign in with it.
  await page.route("**/api/login/signOut", (route) => route.fulfill({ json: {} }));
  await unsavedDrawing(page, "Dibujo antes de salir");
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
  // At once there is nothing left to touch (S11 NEW-19).
  await expect(page.getByRole("navigation", { name: "Agregar" })).toHaveCount(0, { timeout: 700 });
  await expect(page.getByText("Entrá con tu celular")).toBeVisible();
  expect(await keptKeys(page)).not.toContain("/|ferrebress-diagram");
});
