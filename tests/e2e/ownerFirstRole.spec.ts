// RF-US-29 RF-US-32 (ADR-0047 §2, §8): right after the install the owner has only the two system roles. On the
// computer they make the business's role, give it to themselves and sell, never asked to confirm who acts: only
// what needs an exclusive permission asks for that proof.
import { expect, test, type Page, type Response } from "@playwright/test";
import { e2eOwnerOnlyEmail, e2eOwnerOnlyToken } from "./e2eSession";
import { signedIn } from "./signedIn";
import { chargeSale } from "./confirmCharge";
import { chooseMarkup } from "./markupSteps";

const roleName = "El negocio entero";

const answered = (page: Page, path: string): Promise<Response> =>
  page.waitForResponse((response) => response.url().endsWith(path));

// The row of an account in the list: the innermost block with its email and its avatar («U1»).
const rowOf = (page: Page, email: string): ReturnType<Page["locator"]> =>
  page
    .locator("div")
    .filter({ has: page.getByText(email, { exact: true }) })
    .filter({ has: page.getByText(/^U\d+$/) })
    .last();

test("RF-US-29 RF-US-32: el dueño arma el rol del negocio, se lo da y vende, sin que le pidan confirmar", async ({
  page,
}) => {
  await signedIn(page, "/roles", e2eOwnerOnlyToken);
  await page.getByRole("button", { name: "Nuevo rol" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill(roleName);
  await page.getByRole("checkbox", { name: /^\s*Vender/ }).click();
  await page.getByRole("checkbox", { name: /^\s*Ver productos/ }).click();
  const created = answered(page, "/api/roles/save");
  await page.getByRole("button", { name: "Crear el rol" }).click();
  expect((await created).status()).toBe(200);

  await page.goto("/users");
  await rowOf(page, e2eOwnerOnlyEmail).getByRole("button", { name: "Cambiar los roles" }).click();
  await page.getByRole("checkbox", { name: new RegExp(`^\\s*${roleName}`) }).click();
  const given = answered(page, "/api/admin/giveRole");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  expect((await given).status()).toBe(200);
  await expect(page.getByText(/confirmes que sos vos/)).toHaveCount(0);

  const menu = page.getByRole("navigation", { name: "Menú" });
  await expect(menu.getByRole("button", { name: "Vender" })).toBeVisible();
  await menu.getByRole("button", { name: "Vender" }).click();
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill("cable");
  await page.getByRole("option", { name: /Cable unipolar/ }).click();
  await chooseMarkup(page, 100);
  const charged = answered(page, "/api/sell/charge");
  await chargeSale(page);
  expect((await charged).status()).toBe(200);
});
