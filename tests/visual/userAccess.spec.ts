// CU-19 RF-US-38 (/users): what one person can do and what not, beside the list on the computer and in its page on the phone.
import { expect, test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const choose = async (page: Page, email: string, mode: Mode = "light"): Promise<void> => {
  await open(page, "/users", { mode, ready: "Quién puede entrar" });
  await page.locator("[data-mark-main]").filter({ hasText: email }).click();
  await page.getByPlaceholder("Buscá un permiso").waitFor();
  // The phone's page slides in: until it is all in sight it is not still.
  if (isPhone()) await expect(page.getByRole("dialog")).toBeInViewport({ ratio: 1 });
};

for (const mode of ["light", "dark"] as const) {
  test(`somebody with two roles, ${mode}`, async ({ page }) => {
    await choose(page, "usuario3@ejemplo.com", mode);
    await shot(page, "user-access");
  });
}

test("what they cannot do", async ({ page }) => {
  await choose(page, "usuario3@ejemplo.com");
  await page.getByRole("radio", { name: /^No puede/ }).click();
  await shot(page, "user-access-cannot");
});

test("without roles", async ({ page }) => {
  await choose(page, "usuario-de-prueba-con-nombre-largo@ejemplo.com");
  await shot(page, "user-access-no-roles");
});

test("oneself", async ({ page }) => {
  await choose(page, "usuario1@ejemplo.com");
  await shot(page, "user-access-oneself");
});

test("nothing found", async ({ page }) => {
  await choose(page, "usuario3@ejemplo.com");
  await page.getByPlaceholder("Buscá un permiso").fill("helicóptero");
  await page.getByText("Nada con «helicóptero»").waitFor();
  await shot(page, "user-access-not-found");
});
