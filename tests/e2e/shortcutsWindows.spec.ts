// CU-24 part A, «Una ventana» (RF-TE-24, RF-TE-25): in every window Alt + P is its main button; where that button is the
// only protection of what it does, the key only takes the cursor there and Enter does it.
import { expect, type Page, test } from "@playwright/test";
import { e2eProcessesViewToken } from "./e2eSession";
import { openKeyboard, pressAfter } from "./shortcutsPage";
import { keysInUse, signedIn } from "./signedIn";

const open = async (page: Page, path: string): Promise<void> => {
  await openKeyboard(page, path);
  await keysInUse(page);
};

test("RF-TE-25: Alt + P saves the form of a window, off while it cannot", async ({ page }) => {
  await open(page, "/customers");
  await page.keyboard.press("Alt+p");
  const window = page.getByRole("dialog", { name: "Nuevo cliente" });
  await expect(window).toBeVisible();
  await pressAfter(page, 700, "Alt+p");
  await expect(window).toBeVisible();
  await window.getByLabel(/^Nombre/).fill("Cliente del teclado");
  await page.keyboard.down("Alt");
  await expect(page.locator("[data-shortcut-letter]")).toHaveText(["P"]);
  await pressAfter(page, 700, "p");
  await page.keyboard.up("Alt");
  await expect(window).toHaveCount(0);
  await expect(page.getByText("Cliente del teclado").first()).toBeVisible();
});

test("RF-TE-24: deleting a role: Alt + P, though repeated, only takes the cursor to «Borrar el rol»", async ({
  page,
}) => {
  await open(page, "/roles");
  await page.keyboard.press("Alt+n");
  await page.getByLabel("Nombre", { exact: true }).fill("Rol para borrar");
  await page.getByRole("button", { name: "Crear el rol" }).click();
  await expect(page.getByText("Se guardó el rol «Rol para borrar»")).toBeVisible();
  await page.keyboard.press("Alt+x");
  const window = page.getByRole("dialog", { name: "Borrar el rol «Rol para borrar»" });
  await expect(window).toBeVisible();
  await pressAfter(page, 700, "Alt+p");
  await page.keyboard.press("Alt+p");
  await expect(window.getByRole("button", { name: "Borrar el rol" })).toBeFocused();
  await expect(window).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(window).toHaveCount(0);
});

test("RF-TE-24 RF-TE-27 RF-US-29: a change of power by keyboard asks for the fingerprint, as its button does", async ({
  page,
}) => {
  // Usuarios has no letter of its own to wait for.
  await signedIn(page, "/users");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await keysInUse(page);
  await page.getByRole("button", { name: "Cambiar los roles" }).nth(1).click();
  const window = page.getByRole("dialog", { name: "Roles de la persona" });
  await window.getByRole("checkbox", { name: /^\s*Administrador/ }).click();
  await page.keyboard.press("Alt+p");
  await expect(window.getByRole("button", { name: "Guardar", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  const gate = page.getByRole("dialog", { name: "Confirmá que sos vos" });
  await expect(gate).toBeVisible();
  await gate.getByRole("button", { name: "Cancelar" }).click();
  await expect(gate).toBeHidden();
});

test("RF-TE-27: without the permission there is no letter, and the key does nothing", async ({ page }) => {
  await signedIn(page, "/processes", e2eProcessesViewToken);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await keysInUse(page);
  await page.keyboard.down("Alt");
  await expect(page.locator("[data-shortcut-letter]")).toHaveText(["I"]);
  await page.keyboard.up("Alt");
  for (const key of ["Alt+n", "Alt+p", "Alt+x"]) await page.keyboard.press(key);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
